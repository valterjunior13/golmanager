/* ==========================================================================
   MOTOR DE SIMULAÇÃO PURA (ZERO DEPENDÊNCIA DE DOM / WINDOW)
   - Universo padrão de 80 clubes (4x20, 38 rodadas, Copa 7 fases) + legado 32.
   - Sprint 5: Motor Híbrido minuto a minuto (Poisson fracionado + táticas +
     desgaste + expulsões), regra oficial de mando na Copa e Berger (<= 2).
   - Sprint 7: Sequência detalhada de pênaltis cobrança a cobrança (apenas em
     memória / snapshot da partida, sem inflar o localStorage).
   - Sprint 8 (v1.0): Hook puro opcional `careerMods` apenas para o clube
     comandado (força limitada, cartas, fadiga reduzida e veto tático).
   ========================================================================== */

import {
  DIVISIONS_CONFIG,
  CUP_STAGE_NAMES,
  LEGACY_CUP_STAGE_NAMES,
  ENGINE_CONFIG,
  TACTICS_CONFIG,
  SCORER_NAMES,
  SPECIAL_WEEKS
} from './config.js';
import { ALL_IN, getAllInEffect, isAllInSpent, updateAllIn } from './all-in.js';
import { getBenchEffect, getOrderFatigue } from './bench.js';
import { getShownStrength, startClubYear, trainClub } from './attributes.js';
import { runClubMarket } from './club-market.js';
import { closeFinanceYear, openDate, settleDate } from './finance.js';
import { closeMeetings } from './head-to-head.js';
import { openReport, saveReport } from './match-report.js';
import {
  getCounterBonus, getGritGap, getPenaltyChance, getSideTraits, getTacticFatigue, getTraitGaps, getTraits
} from './match-traits.js';
import { isOpenTactic, thinkRival } from './rival-brain.js';
import { closeRivalryYear } from './rivals.js';

// Cache O(1) para busca de clube por ID (sem mutar o objeto state)
const clubMapCache = new WeakMap();

function getClubMap(state) {
  let entry = clubMapCache.get(state);
  if (!entry || entry.clubsRef !== state.clubs || entry.len !== state.clubs.length) {
    const map = new Map();
    for (let i = 0; i < state.clubs.length; i++) {
      map.set(state.clubs[i].id, state.clubs[i]);
    }
    entry = { clubsRef: state.clubs, len: state.clubs.length, map };
    clubMapCache.set(state, entry);
  }
  return entry.map;
}

export function getDivisionsConfig(state) {
  if (state && state.config && Array.isArray(state.config.divisions) && state.config.divisions.length > 0) {
    return state.config.divisions;
  }
  return DIVISIONS_CONFIG;
}

export function getCupFormat(stateOrConfig) {
  const divisions = (stateOrConfig && stateOrConfig.config && Array.isArray(stateOrConfig.config.divisions))
    ? stateOrConfig.config.divisions
    : (stateOrConfig && Array.isArray(stateOrConfig.divisions))
      ? stateOrConfig.divisions
      : DIVISIONS_CONFIG;

  const totalClubs = divisions.reduce((sum, d) => sum + d.clubCount, 0);
  if (totalClubs === 80) {
    return {
      mode: '80-7',
      stageNames: CUP_STAGE_NAMES,
      stageCount: CUP_STAGE_NAMES.length
    };
  }
  return {
    mode: '32-5',
    stageNames: LEGACY_CUP_STAGE_NAMES,
    stageCount: LEGACY_CUP_STAGE_NAMES.length
  };
}

export function getClubById(state, id) {
  if (!state || !Array.isArray(state.clubs)) return null;
  return getClubMap(state).get(id) || null;
}

/**
 * Comparador determinístico do Ranking Nacional (usado no ranking e no mando da Copa).
 * Ordem: maior rankPoints -> maior força atual -> menor id.
 */
export function compareClubRanking(a, b) {
  if (b.rankPoints !== a.rankPoints) return b.rankPoints - a.rankPoints;
  if (b.str !== a.str) return b.str - a.str;
  return a.id - b.id;
}

export function getNationalRanking(state) {
  return [...state.clubs].sort(compareClubRanking);
}

/**
 * Calcula os 16 remanescentes da Série A (entram na 3ª Fase jogando em casa)
 * e os 4 recém-promovidos (entram na 1ª Fase) com fallback determinístico.
 */
export function resolveSerieACupGroups(state) {
  const serieAClubs = state.clubs.filter(c => c.div === 0);
  const serieASet = new Set(serieAClubs.map(c => c.id));

  const qual = state.cupQualification;
  if (
    qual &&
    Array.isArray(qual.serieASeededIds) &&
    Array.isArray(qual.serieAPromotedIds) &&
    qual.serieASeededIds.length === 16 &&
    qual.serieAPromotedIds.length === 4
  ) {
    const combined = new Set([...qual.serieASeededIds, ...qual.serieAPromotedIds]);
    const allValid = combined.size === 20 && [...combined].every(id => serieASet.has(id));
    if (allValid) {
      return {
        serieASeededIds: [...qual.serieASeededIds],
        serieAPromotedIds: [...qual.serieAPromotedIds]
      };
    }
  }

  const ordered = [...serieAClubs].sort((a, b) => {
    if (b.str !== a.str) return b.str - a.str;
    if (b.rankPoints !== a.rankPoints) return b.rankPoints - a.rankPoints;
    return a.id - b.id;
  });

  return {
    serieASeededIds: ordered.slice(0, 16).map(c => c.id),
    serieAPromotedIds: ordered.slice(16, 20).map(c => c.id)
  };
}

function createSpecialWeek(special) {
  return { type: 'special', special, label: SPECIAL_WEEKS[special].label };
}

/** Falso só nas semanas sem jogo. Saves antigos, de 46 datas, têm jogo em todas. */
export function isMatchDate(dateObj) {
  return Boolean(dateObj) && dateObj.type !== 'special';
}

/** O calendário é contado em semanas? (saves antigos terminam a temporada contando em datas) */
export function usesWeekCalendar(state) {
  return state.calendar.some(date => !isMatchDate(date));
}

/** "Semana 25/52" ou, em temporadas começadas antes da v1.7.0, "Data 25/46". */
export function getDateTag(state, dateIdx) {
  return `${usesWeekCalendar(state) ? 'Semana' : 'Data'} ${dateIdx + 1}/${state.calendar.length}`;
}

/** Índice da última data com jogo já disputada, ou -1 se a bola ainda não rolou no ano. */
export function getLastPlayedDateIndex(state) {
  for (let i = Math.min(state.dateIndex, state.calendar.length) - 1; i >= 0; i--) {
    if (isMatchDate(state.calendar[i])) return i;
  }
  return -1;
}

/**
 * Gera o calendário dinâmico da temporada conforme as competições ativas.
 * Com 80 clubes: 52 semanas, sendo 46 com jogo e 6 sem (1, 2, 25, 26, 51 e 52).
 */
export function buildSeasonCalendar(config) {
  const divisions = (config && Array.isArray(config.divisions) && config.divisions.length > 0)
    ? config.divisions
    : DIVISIONS_CONFIG;

  const maxClubCount = Math.max(...divisions.map(d => d.clubCount));
  const totalLeagueRounds = (maxClubCount - 1) * 2;
  const hasCup = !config || config.hasCup !== false;
  const hasSupercup = !config || config.hasSupercup !== false;
  const cupFormat = getCupFormat(config);
  const cupStageNames = cupFormat.stageNames;
  const cupStageCount = hasCup ? cupFormat.stageCount : 0;

  if (totalLeagueRounds === 38 && cupStageCount === 7) {
    const cupAfterRound = new Map([
      [3, 0],
      [8, 1],
      [14, 2],
      [20, 3],
      [26, 4],
      [32, 5]
    ]);

    const calendar = [createSpecialWeek('reapresentacao'), createSpecialWeek('janela_inicio')];
    for (let r = 0; r < 38; r++) {
      let suffix = '';
      if (r === 18) suffix = ' (Fim do 1º Turno)';
      else if (r === 19) suffix = ' (Início do Returno)';
      else if (r === 36) suffix = ' (Penúltima Rodada)';
      else if (r === 37) suffix = ' (Rodada Final)';

      calendar.push({
        type: 'league',
        round: r,
        label: `${r + 1}ª Rodada — Ligas Nacionais${suffix}`
      });

      if (cupAfterRound.has(r)) {
        const sIdx = cupAfterRound.get(r);
        calendar.push({
          type: 'cup',
          stage: sIdx,
          label: `Copa Nacional — ${cupStageNames[sIdx]}`
        });
      }

      if (r === 18) {
        calendar.push(createSpecialWeek('pausa'), createSpecialWeek('janela_meio'));
      }
    }

    calendar.push({
      type: 'cup',
      stage: 6,
      label: 'Copa Nacional — GRANDE FINAL'
    });

    if (hasSupercup) {
      calendar.push({
        type: 'supercup',
        label: 'Supercopa Nacional — Decisão da Temporada'
      });
    }

    calendar.push(createSpecialWeek('gala'), createSpecialWeek('balanco'));
    return calendar;
  }

  if (totalLeagueRounds === 14 && cupStageCount === 5) {
    const calendar = [
      { type: 'league', round: 0,  label: '1ª Rodada — Ligas Nacionais' },
      { type: 'league', round: 1,  label: '2ª Rodada — Ligas Nacionais' },
      { type: 'cup',    stage: 0,  label: 'Copa Nacional — 16-avos de Final' },
      { type: 'league', round: 2,  label: '3ª Rodada — Ligas Nacionais' },
      { type: 'league', round: 3,  label: '4ª Rodada — Ligas Nacionais' },
      { type: 'league', round: 4,  label: '5ª Rodada — Ligas Nacionais' },
      { type: 'cup',    stage: 1,  label: 'Copa Nacional — Oitavas de Final' },
      { type: 'league', round: 5,  label: '6ª Rodada — Ligas Nacionais' },
      { type: 'league', round: 6,  label: '7ª Rodada — Ligas Nacionais (Fim do 1º Turno)' },
      { type: 'league', round: 7,  label: '8ª Rodada — Ligas Nacionais (Início do Returno)' },
      { type: 'cup',    stage: 2,  label: 'Copa Nacional — Quartas de Final' },
      { type: 'league', round: 8,  label: '9ª Rodada — Ligas Nacionais' },
      { type: 'league', round: 9,  label: '10ª Rodada — Ligas Nacionais' },
      { type: 'league', round: 10, label: '11ª Rodada — Ligas Nacionais' },
      { type: 'cup',    stage: 3,  label: 'Copa Nacional — Semifinais' },
      { type: 'league', round: 11, label: '12ª Rodada — Ligas Nacionais' },
      { type: 'league', round: 12, label: '13ª Rodada — Ligas Nacionais (Penúltima Rodada)' },
      { type: 'league', round: 13, label: '14ª Rodada — Ligas Nacionais (Rodada Final)' },
      { type: 'cup',    stage: 4,  label: 'Copa Nacional — GRANDE FINAL' }
    ];
    if (hasSupercup) {
      calendar.push({ type: 'supercup', label: 'Supercopa Nacional — Decisão da Temporada' });
    }
    return calendar;
  }

  const calendar = [];
  const preFinalCupStages = Math.max(0, cupStageCount - 1);
  const cupInsertAfterRound = new Map();

  if (preFinalCupStages > 0) {
    const step = totalLeagueRounds / (preFinalCupStages + 1);
    for (let s = 0; s < preFinalCupStages; s++) {
      let targetRound = Math.min(totalLeagueRounds - 2, Math.max(1, Math.round((s + 1) * step) - 1));
      while (cupInsertAfterRound.has(targetRound) && targetRound < totalLeagueRounds - 2) {
        targetRound += 1;
      }
      cupInsertAfterRound.set(targetRound, s);
    }
  }

  const midRound = Math.floor(totalLeagueRounds / 2) - 1;
  for (let r = 0; r < totalLeagueRounds; r++) {
    let suffix = '';
    if (r === midRound) suffix = ' (Fim do 1º Turno)';
    else if (r === midRound + 1) suffix = ' (Início do Returno)';
    else if (r === totalLeagueRounds - 2) suffix = ' (Penúltima Rodada)';
    else if (r === totalLeagueRounds - 1) suffix = ' (Rodada Final)';

    calendar.push({
      type: 'league',
      round: r,
      label: `${r + 1}ª Rodada — Ligas Nacionais${suffix}`
    });

    if (cupInsertAfterRound.has(r)) {
      const s = cupInsertAfterRound.get(r);
      calendar.push({
        type: 'cup',
        stage: s,
        label: `Copa Nacional — ${cupStageNames[s] || `Fase ${s + 1}`}`
      });
    }
  }

  if (hasCup && cupStageCount > 0) {
    calendar.push({
      type: 'cup',
      stage: cupStageCount - 1,
      label: 'Copa Nacional — GRANDE FINAL'
    });
  }
  if (hasSupercup) {
    calendar.push({
      type: 'supercup',
      label: 'Supercopa Nacional — Decisão da Temporada'
    });
  }

  return calendar;
}

/**
 * Embaralhamento Fisher-Yates puro.
 */
export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Gera tabela de pontos corridos turno e returno (algoritmo de Berger).
 * Garante exatamente (n - 1) jogos em casa e (n - 1) fora por clube,
 * e revezamento estrito casa/fora com no máximo 2 jogos consecutivos
 * na mesma condição ao longo de toda a temporada (para n = 20 e n = 8).
 */
export function generateRoundRobin(clubIds) {
  const list = shuffleArray(clubIds);
  const n = list.length;
  const half = n / 2;
  const firstHalf = [];

  const rotating = [...list];
  for (let r = 0; r < n - 1; r++) {
    const matches = [];
    for (let i = 0; i < half; i++) {
      const t1 = rotating[i];
      const t2 = rotating[n - 1 - i];
      const swap = (i === 0) ? (r % 2 === 0) : (i % 2 === 0);
      matches.push({
        homeId: swap ? t2 : t1,
        awayId: swap ? t1 : t2,
        hg: null,
        ag: null,
        played: false,
        events: []
      });
    }
    firstHalf.push(matches);

    const last = rotating.pop();
    rotating.splice(1, 0, last);
  }

  const orderedSecondIndices = [];
  for (let r = 1; r < firstHalf.length; r++) orderedSecondIndices.push(r);
  if (firstHalf.length > 0) orderedSecondIndices.push(0);

  const secondHalf = orderedSecondIndices.map(srcIdx =>
    firstHalf[srcIdx].map(m => ({
      homeId: m.awayId,
      awayId: m.homeId,
      hg: null,
      ag: null,
      played: false,
      events: []
    }))
  );

  return [...firstHalf, ...secondHalf];
}

/**
 * Regra oficial de mando na Copa Nacional (atualizada no Sprint 5):
 * - Grande Final: campo neutro (sem vantagem de mando).
 * - Fase 3 (formato 80 clubes): os 16 remanescentes da Série A jogam em casa.
 * - Demais fases: clube de DIVISÃO SUPERIOR (div menor) joga em casa;
 *   mesma divisão: melhor colocado no Ranking Nacional joga em casa.
 */
export function resolveCupHomeAway(idA, idB, stageIndex, state) {
  const cupFormat = getCupFormat(state);
  const isFinal = stageIndex === cupFormat.stageCount - 1;
  if (isFinal) {
    return { homeId: idA, awayId: idB, isNeutral: true };
  }

  const clubA = getClubById(state, idA);
  const clubB = getClubById(state, idB);

  if (!clubA || !clubB) {
    return { homeId: idA, awayId: idB, isNeutral: false };
  }

  if (clubA.div < clubB.div) {
    return { homeId: idA, awayId: idB, isNeutral: false };
  }
  if (clubB.div < clubA.div) {
    return { homeId: idB, awayId: idA, isNeutral: false };
  }

  const cmp = compareClubRanking(clubA, clubB);
  if (cmp <= 0) {
    return { homeId: idA, awayId: idB, isNeutral: false };
  }
  return { homeId: idB, awayId: idA, isNeutral: false };
}

function createEmptyCupMatch(homeId, awayId, isNeutral) {
  return {
    homeId,
    awayId,
    isNeutral,
    hg: null,
    ag: null,
    ph: null,
    pa: null,
    winnerId: null,
    played: false,
    events: []
  };
}

/**
 * Inicializa ligas, Copa (80 clubes em 7 fases ou legado 32 em 5 fases), Supercopa e calendário.
 */
export function initSeasonCompetitions(state) {
  const divisions = getDivisionsConfig(state);
  const cupFormat = getCupFormat(state);
  state.calendar = buildSeasonCalendar(state.config);

  // 1. Ligas A–D
  state.leagues = divisions.map(divCfg => {
    const clubIds = state.clubs.filter(c => c.div === divCfg.id).map(c => c.id);
    const table = {};
    clubIds.forEach(id => {
      table[id] = {
        clubId: id,
        j: 0,
        v: 0,
        e: 0,
        d: 0,
        gp: 0,
        gc: 0,
        pts: 0,
        form: [],
        posHistory: []
      };
    });
    return {
      div: divCfg.id,
      name: divCfg.name,
      clubIds,
      rounds: generateRoundRobin(clubIds),
      table
    };
  });

  // 2. Copa Nacional
  if (cupFormat.mode === '80-7') {
    const { serieASeededIds, serieAPromotedIds } = resolveSerieACupGroups(state);
    state.cupQualification = {
      serieASeededIds: [...serieASeededIds],
      serieAPromotedIds: [...serieAPromotedIds]
    };

    const serieBIds = state.clubs.filter(c => c.div === 1).map(c => c.id);
    const serieCOrdered = state.clubs.filter(c => c.div === 2).sort(compareClubRanking).map(c => c.id);
    const serieDIds = state.clubs.filter(c => c.div === 3).map(c => c.id);

    const potTop = shuffleArray([...serieAPromotedIds, ...serieBIds, ...serieCOrdered.slice(0, 8)]);
    const potBot = shuffleArray([...serieCOrdered.slice(8), ...serieDIds]);
    const stage0Matches = [];

    for (let i = 0; i < potTop.length; i++) {
      const pair = resolveCupHomeAway(potTop[i], potBot[i], 0, state);
      stage0Matches.push(createEmptyCupMatch(pair.homeId, pair.awayId, pair.isNeutral));
    }

    const stages = cupFormat.stageNames.map((name, idx) => ({
      name,
      matches: idx === 0 ? stage0Matches : []
    }));

    const clubProgress = {};
    state.clubs.forEach(c => {
      clubProgress[c.id] = cupFormat.stageNames[0];
    });
    serieASeededIds.forEach(id => {
      clubProgress[id] = cupFormat.stageNames[2];
    });

    state.cup = {
      format: '80-7',
      seededSerieAIds: [...serieASeededIds],
      promotedSerieAIds: [...serieAPromotedIds],
      stages,
      championId: null,
      runnerUpId: null,
      clubProgress
    };
  } else {
    const potTop = shuffleArray(state.clubs.filter(c => c.div <= 1).map(c => c.id));
    const potBot = shuffleArray(state.clubs.filter(c => c.div >= 2).map(c => c.id));
    const stage0Matches = [];

    for (let i = 0; i < potTop.length; i++) {
      const pair = resolveCupHomeAway(potTop[i], potBot[i], 0, state);
      stage0Matches.push(createEmptyCupMatch(pair.homeId, pair.awayId, pair.isNeutral));
    }

    const stages = cupFormat.stageNames.map((name, idx) => ({
      name,
      matches: idx === 0 ? stage0Matches : []
    }));

    const clubProgress = {};
    state.clubs.forEach(c => {
      clubProgress[c.id] = cupFormat.stageNames[0];
    });

    state.cup = {
      format: '32-5',
      seededSerieAIds: [],
      promotedSerieAIds: [],
      stages,
      championId: null,
      runnerUpId: null,
      clubProgress
    };
  }

  // 3. Supercopa Nacional
  state.supercup = {
    homeId: null,
    awayId: null,
    homeLabel: 'Campeão Série A',
    awayLabel: 'Campeão da Copa',
    isNeutral: true,
    hg: null,
    ag: null,
    ph: null,
    pa: null,
    winnerId: null,
    played: false,
    events: []
  };
}

/**
 * Bônus de fase recente (últimos 5 jogos na liga).
 */
export function getClubFormBonus(clubId, league) {
  if (!league || !league.table || !league.table[clubId]) return 0;
  const recent = league.table[clubId].form.slice(-ENGINE_CONFIG.formWindow);
  let bonus = 0;
  for (const res of recent) {
    if (res === 'V') bonus += ENGINE_CONFIG.formWinBonus;
    else if (res === 'D') bonus -= ENGINE_CONFIG.formLossPenalty;
  }
  return bonus;
}

/**
 * Amostragem de Poisson truncada em ENGINE_CONFIG.maxGoalsPerTeam.
 */
export function samplePoisson(lambda) {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > L && k <= ENGINE_CONFIG.maxGoalsPerTeam);
  return Math.min(k - 1, ENGINE_CONFIG.maxGoalsPerTeam);
}

function randomScorerName() {
  return SCORER_NAMES[Math.floor(Math.random() * SCORER_NAMES.length)];
}

/**
 * Gera eventos de gol (minuto e autor fictício) para o placar simulado.
 */
export function generateMatchEvents(hg, ag) {
  if (hg === 0 && ag === 0) return [];
  const events = [];
  for (let i = 0; i < hg; i++) {
    events.push({
      side: 'home',
      min: 1 + Math.floor(Math.random() * 90),
      scorer: randomScorerName()
    });
  }
  for (let i = 0; i < ag; i++) {
    events.push({
      side: 'away',
      min: 1 + Math.floor(Math.random() * 90),
      scorer: randomScorerName()
    });
  }
  events.sort((a, b) => a.min - b.min);
  return events;
}

const PENALTY_CORNERS = ['left', 'center', 'right'];

function buildPenaltyKickDetail(index, round, isSuddenDeath, side, scored, phAfter, paAfter) {
  const targetCorner = PENALTY_CORNERS[Math.floor(Math.random() * PENALTY_CORNERS.length)];
  let keeperDive;
  let outcome;

  if (scored) {
    outcome = 'goal';
    const otherCorners = PENALTY_CORNERS.filter(c => c !== targetCorner);
    keeperDive = Math.random() < 0.78
      ? otherCorners[Math.floor(Math.random() * otherCorners.length)]
      : targetCorner;
  } else {
    const missRoll = Math.random();
    if (missRoll < 0.56) {
      outcome = 'save';
      keeperDive = targetCorner;
    } else if (missRoll < 0.80) {
      outcome = 'post';
      keeperDive = PENALTY_CORNERS[Math.floor(Math.random() * PENALTY_CORNERS.length)];
    } else {
      outcome = 'miss';
      keeperDive = PENALTY_CORNERS[Math.floor(Math.random() * PENALTY_CORNERS.length)];
    }
  }

  return {
    index,
    round,
    isSuddenDeath,
    side,
    scorer: randomScorerName(),
    scored,
    outcome,
    targetCorner,
    keeperDive,
    phAfter,
    paAfter
  };
}

/**
 * Disputa de pênaltis (5 cobranças com encerramento matemático antecipado + alternadas).
 * Mantém exatamente a calibração 76% regulares / 75% alternadas e retorna a sequência
 * cobrança a cobrança em `kicks` para reprodução no visor retrô (sem gravar no state).
 * `traits`: atributos de cada lado; a Garra muda um pouco o acerto.
 */
export function simulatePenalties(traits = null) {
  const getChance = (side, chance) => (traits ? getPenaltyChance(traits[side], chance) : chance);
  let ph = 0;
  let pa = 0;
  const kicks = [];
  let kickIndex = 0;

  for (let i = 0; i < 5; i++) {
    const remH = 5 - i;
    const remA = 5 - i;

    const scoredH = Math.random() < getChance('home', ENGINE_CONFIG.penaltyRegularProb);
    if (scoredH) ph++;
    kicks.push(buildPenaltyKickDetail(kickIndex++, i + 1, false, 'home', scoredH, ph, pa));
    if (ph > pa + remA || pa > ph + (remH - 1)) break;

    const scoredA = Math.random() < getChance('away', ENGINE_CONFIG.penaltyRegularProb);
    if (scoredA) pa++;
    kicks.push(buildPenaltyKickDetail(kickIndex++, i + 1, false, 'away', scoredA, ph, pa));
    if (ph > pa + (remA - 1) || pa > ph + (remH - 1)) break;
  }

  let round = 6;
  while (ph === pa) {
    const scoredH = Math.random() < getChance('home', ENGINE_CONFIG.penaltySuddenDeathProb);
    if (scoredH) ph++;
    kicks.push(buildPenaltyKickDetail(kickIndex++, round, true, 'home', scoredH, ph, pa));

    const scoredA = Math.random() < getChance('away', ENGINE_CONFIG.penaltySuddenDeathProb);
    if (scoredA) pa++;
    kicks.push(buildPenaltyKickDetail(kickIndex++, round, true, 'away', scoredA, ph, pa));
    round++;
  }

  return { ph, pa, winnerSide: ph > pa ? 'home' : 'away', kicks };
}

/** Gols por ponto de força de cada lado, em casa e fora ou em campo neutro. */
const getGoalsPerPoint = isNeutral => (isNeutral
  ? { home: ENGINE_CONFIG.diffMultiplierNeutral, away: ENGINE_CONFIG.diffMultiplierNeutral }
  : { home: ENGINE_CONFIG.diffMultiplierHome, away: ENGINE_CONFIG.diffMultiplierAway });

/** Gols a mais ou a menos que os atributos dão a cada lado. `hasGrit`: a Garra média; ao vivo, ela entra minuto a minuto. */
function getTraitGoals(home, away, isNeutral, hasGrit) {
  const perPoint = getGoalsPerPoint(isNeutral);
  const gaps = getTraitGaps(home, away, isNeutral);
  const grit = hasGrit ? getGritGap(home, away) : 0;
  return { home: (gaps.home + grit) * perPoint.home, away: (gaps.away - grit) * perPoint.away };
}

/**
 * Calcula as expectativas base de gols (lambdaH, lambdaA) para uma partida.
 * Compartilhado entre simulação instantânea e motor minuto a minuto.
 * Aceita `careerMods` opcional (aplicado exclusivamente ao clube comandado). `isLive`: a Garra fica para depois.
 */
export function computeMatchBaseLambdas(
  homeClub,
  awayClub,
  isNeutral = false,
  homeLeague = null,
  awayLeague = null,
  careerMods = null,
  isLive = false
) {
  const formH = getClubFormBonus(homeClub.id, homeLeague);
  const formA = getClubFormBonus(awayClub.id, awayLeague || homeLeague);

  const modH = careerMods && careerMods.clubId === homeClub.id ? careerMods : null;
  const modA = careerMods && careerMods.clubId === awayClub.id ? careerMods : null;

  const effH = homeClub.str + formH + (isNeutral ? 0 : ENGINE_CONFIG.homeAdvantage) + (modH ? (Number(modH.strDelta) || 0) : 0);
  const effA = awayClub.str + formA + (modA ? (Number(modA.strDelta) || 0) : 0);
  const diff = effH - effA;

  const randNoise = (Math.random() - 0.5) * ENGINE_CONFIG.noiseAmplitude;

  let lambdaH;
  let lambdaA;

  if (isNeutral) {
    lambdaH = Math.max(
      ENGINE_CONFIG.minLambdaNeutral,
      ENGINE_CONFIG.neutralBaseLambda + diff * ENGINE_CONFIG.diffMultiplierNeutral + randNoise
    );
    lambdaA = Math.max(
      ENGINE_CONFIG.minLambdaNeutral,
      ENGINE_CONFIG.neutralBaseLambda - diff * ENGINE_CONFIG.diffMultiplierNeutral - randNoise
    );
  } else {
    lambdaH = Math.max(
      ENGINE_CONFIG.minLambdaHome,
      ENGINE_CONFIG.homeBaseLambda + diff * ENGINE_CONFIG.diffMultiplierHome + randNoise
    );
    lambdaA = Math.max(
      ENGINE_CONFIG.minLambdaAway,
      ENGINE_CONFIG.awayBaseLambda - diff * ENGINE_CONFIG.diffMultiplierAway - randNoise * ENGINE_CONFIG.awayNoiseFactor
    );
  }

  const traitGoals = getTraitGoals(getTraits(homeClub), getTraits(awayClub), isNeutral, !isLive);
  lambdaH = Math.max(ENGINE_CONFIG.minLambdaAway, lambdaH + traitGoals.home);
  lambdaA = Math.max(ENGINE_CONFIG.minLambdaAway, lambdaA + traitGoals.away);

  if (modH) {
    lambdaH = Math.max(0.18, lambdaH * (Number(modH.atkMult) || 1));
    lambdaA = Math.max(0.18, lambdaA * (Number(modH.oppAtkMult) || 1));
  }
  if (modA) {
    lambdaA = Math.max(0.18, lambdaA * (Number(modA.atkMult) || 1));
    lambdaH = Math.max(0.18, lambdaH * (Number(modA.oppAtkMult) || 1));
  }

  return { lambdaH, lambdaA, effH, effA };
}

/**
 * Simula uma única partida instantaneamente (usada nos 39 jogos paralelos e simulação rápida).
 */
export function simulateMatchResult(
  homeClub,
  awayClub,
  isNeutral = false,
  isKnockout = false,
  homeLeague = null,
  awayLeague = null,
  careerMods = null
) {
  const { lambdaH, lambdaA } = computeMatchBaseLambdas(
    homeClub,
    awayClub,
    isNeutral,
    homeLeague,
    awayLeague,
    careerMods
  );

  const hg = samplePoisson(lambdaH);
  const ag = samplePoisson(lambdaA);
  const events = generateMatchEvents(hg, ag);

  let ph = null;
  let pa = null;
  let winnerId = null;

  if (isKnockout) {
    if (hg > ag) {
      winnerId = homeClub.id;
    } else if (ag > hg) {
      winnerId = awayClub.id;
    } else {
      const pens = simulatePenalties({ home: getTraits(homeClub), away: getTraits(awayClub) });
      ph = pens.ph;
      pa = pens.pa;
      winnerId = pens.winnerSide === 'home' ? homeClub.id : awayClub.id;
    }
  }

  return { hg, ag, ph, pa, winnerId, events };
}

/* ==========================================================================
   MOTOR HÍBRIDO MINUTO A MINUTO (APENAS PARA A PARTIDA DO CLUBE ACOMPANHADO)
   100% puro, zero DOM, com táticas ao vivo, desgaste, expulsões e quase-gols.
   ========================================================================== */
export function createLiveMatchSession(homeClub, awayClub, options = {}) {
  const isNeutral = Boolean(options.isNeutral);
  const isKnockout = Boolean(options.isKnockout);
  const careerMods = options.careerMods || null;

  const { lambdaH, lambdaA, effH, effA } = computeMatchBaseLambdas(
    homeClub,
    awayClub,
    isNeutral,
    options.homeLeague || null,
    options.awayLeague || null,
    careerMods,
    true
  );

  const vetoedTactic = careerMods &&
    careerMods.vetoedTactic &&
    careerMods.vetoedTactic !== 'equilibrado' &&
    TACTICS_CONFIG[careerMods.vetoedTactic]
    ? careerMods.vetoedTactic
    : null;

  let initialTactic = TACTICS_CONFIG[options.initialTactic] ? options.initialTactic : 'equilibrado';
  if (vetoedTactic && initialTactic === vetoedTactic) {
    initialTactic = 'equilibrado';
  }

  return {
    matchKey: options.matchKey || null,
    compLabel: options.compLabel || 'Campeonato Nacional',
    homeId: homeClub.id,
    awayId: awayClub.id,
    homeName: homeClub.name || 'Mandante',
    awayName: awayClub.name || 'Visitante',
    homeAbbr: homeClub.abbr || 'MAN',
    awayAbbr: awayClub.abbr || 'VIS',
    homeStr: homeClub.str,
    awayStr: awayClub.str,
    homeDiv: homeClub.div ?? 0,
    awayDiv: awayClub.div ?? 0,
    isNeutral,
    isKnockout,
    userSide: options.userSide === 'home' || options.userSide === 'away' ? options.userSide : null,
    traits: { home: getTraits(homeClub), away: getTraits(awayClub) },
    baseLambdaH: lambdaH,
    baseLambdaA: lambdaA,
    effH,
    effA,
    minute: 0,
    finished: false,
    hg: 0,
    ag: 0,
    ph: null,
    pa: null,
    winnerId: null,
    inPenalties: false,
    penaltyKicks: null,
    penaltyKickIndex: 0,
    tactic: initialTactic,
    vetoedTactic,
    fatigueMult: careerMods && Number.isFinite(Number(careerMods.fatigueMult)) ? Number(careerMods.fatigueMult) : 1.0,
    redCardMult: careerMods && Number.isFinite(Number(careerMods.redCardMult)) ? Number(careerMods.redCardMult) : 1.0,
    careerStrDelta: careerMods && Number.isFinite(Number(careerMods.strDelta)) ? Number(careerMods.strDelta) : 0,
    activeCardId: careerMods?.activeCardId || null,
    activeCardName: careerMods?.activeCardName || null,
    lastTacticChangeMinute: -10,
    tacticMinutes: {
      retranca: 0,
      contra_ataque: 0,
      equilibrado: 0,
      ofensivo: 0,
      tudo_ou_nada: 0
    },
    orders: [], // as ordens do banco, { id, from } (js/bench.js)
    teamTalk: null, // a conversa de intervalo, { id, mood }
    allIn: { home: null, away: null }, // a aposta de cada lado no Tudo ou Nada (js/all-in.js)
    fatigue: 0,
    redHome: 0,
    redAway: 0,
    yellowHome: 0,
    yellowAway: 0,
    chancesHome: 0,
    chancesAway: 0,
    woodworkHome: 0,
    woodworkAway: 0,
    savesHome: 0,
    savesAway: 0,
    momentum: 50,
    events: [],
    tacticalHintsGiven: {},
    lastHintMinute: -15,
    anomaly: null
  };
}

/**
 * Altera a postura tática da sessão ao vivo.
 * Respeita eventual veto tático de evento de temporada e evita spam no log.
 */
export function setLiveMatchTactic(session, tacticId) {
  if (!session || session.finished || session.inPenalties || !TACTICS_CONFIG[tacticId]) {
    return { changed: false, shouldLog: false };
  }
  if (session.vetoedTactic && session.vetoedTactic === tacticId) {
    return {
      changed: false,
      shouldLog: false,
      blocked: true,
      reason: `Postura "${TACTICS_CONFIG[tacticId].name}" vetada temporariamente por evento da temporada.`
    };
  }
  if (tacticId === ALL_IN && isAllInSpent(session, session.userSide)) {
    return { changed: false, shouldLog: false, blocked: true, reason: 'O Tudo ou Nada só vale uma vez por jogo.' };
  }
  const prevTactic = session.tactic;
  if (prevTactic === tacticId) {
    return { changed: false, shouldLog: false };
  }
  session.tactic = tacticId;
  const shouldLog = session.minute > 0 && (session.minute - session.lastTacticChangeMinute) >= 2;
  if (shouldLog) {
    session.lastTacticChangeMinute = session.minute;
  }
  return { changed: true, prevTactic, nextTactic: tacticId, shouldLog };
}

function pickGoalKind(session, side) {
  const isUser = session.userSide === side;
  const r = Math.random();
  if (isUser && session.tactic === 'contra_ataque' && r < 0.42) return 'counter';
  if (r < 0.16) return 'long_shot';
  if (r < 0.34) return 'header';
  if (r < 0.50) return 'counter';
  if (r < 0.60) return 'keeper_error';
  if (r < 0.68) return 'penalty';
  return 'placed';
}

function pickChanceKind() {
  const r = Math.random();
  if (r < 0.22) return 'woodwork';
  if (r < 0.64) return 'save';
  return 'wide';
}

/** Quanto a postura, a aposta do Tudo ou Nada e o cansaço de um time mudam o ataque dele (`own`) e o do adversário (`other`). */
function getTacticEffect(session, side, tacticId, fatigue, isCounterTime) {
  // A aposta tem números próprios. Antes de o minuto virar, ela ainda não começou
  const tactic = TACTICS_CONFIG[tacticId === ALL_IN ? 'equilibrado' : tacticId] || TACTICS_CONFIG.equilibrado;
  const bet = getAllInEffect(session, side);
  const bonus = isCounterTime ? getCounterBonus(getSideTraits(session, side), tactic.counterBonus) : 0;
  let own = (tactic.atkMult + bonus) * (bet?.own ?? 1);
  let other = tactic.oppAtkMult * (bet?.other ?? 1);
  if (fatigue > ENGINE_CONFIG.liveFatigueThreshold) {
    const excess = (fatigue - ENGINE_CONFIG.liveFatigueThreshold) / (100 - ENGINE_CONFIG.liveFatigueThreshold);
    own *= 1 - excess * ENGINE_CONFIG.liveFatigueAtkPenaltyMax;
    other *= 1 + excess * ENGINE_CONFIG.liveFatigueDefPenaltyMax;
  }
  return { own, other };
}

/** Gols por partida que cada lado faria no ritmo de agora: força, atributos, postura, cansaço e expulsões. */
export function computeMinuteLambdas(session) {
  const perPoint = getGoalsPerPoint(session.isNeutral);
  const grit = getGritGap(getSideTraits(session, 'home'), getSideTraits(session, 'away'), session);
  let lH = session.baseLambdaH + grit * perPoint.home;
  let lA = session.baseLambdaA - grit * perPoint.away;

  const { userSide } = session;

  if (userSide) {
    const isHome = userSide === 'home';
    const userGoals = isHome ? session.hg : session.ag;
    const oppGoals = isHome ? session.ag : session.hg;
    const userStr = isHome ? session.homeStr : session.awayStr;
    const oppStr = isHome ? session.awayStr : session.homeStr;

    const { rival } = session;
    const user = getTacticEffect(
      session, userSide, session.tactic, session.fatigue, oppStr >= userStr + 3 || userGoals > oppGoals || isOpenTactic(rival?.tactic)
    );
    const bench = getBenchEffect(session);
    let userAtkMult = user.own * bench.own;
    let oppAtkMult = user.other * bench.other;

    if (rival) {
      const isCounterTime = userStr >= oppStr + 3 || oppGoals > userGoals || isOpenTactic(session.tactic);
      const opp = getTacticEffect(session, isHome ? 'away' : 'home', rival.tactic, rival.fatigue, isCounterTime);
      userAtkMult *= opp.other * (1 + rival.compensation);
      oppAtkMult *= opp.own * (1 - rival.compensation);
    }

    if (isHome) {
      lH *= userAtkMult;
      lA *= oppAtkMult;
    } else {
      lA *= userAtkMult;
      lH *= oppAtkMult;
    }
  }

  if (session.redHome > 0) {
    lH *= ENGINE_CONFIG.liveRedCardAtkMult;
    lA *= ENGINE_CONFIG.liveRedCardOppAtkMult;
  }
  if (session.redAway > 0) {
    lA *= ENGINE_CONFIG.liveRedCardAtkMult;
    lH *= ENGINE_CONFIG.liveRedCardOppAtkMult;
  }

  return {
    lH: Math.max(0.12, lH),
    lA: Math.max(0.12, lA)
  };
}

export function maybeEmitTacticalHint(session) {
  if (!session.userSide) return null;
  if (session.minute - session.lastHintMinute < 12) return null;

  const isHome = session.userSide === 'home';
  const userGoals = isHome ? session.hg : session.ag;
  const oppGoals = isHome ? session.ag : session.hg;
  const userStr = isHome ? session.homeStr : session.awayStr;
  const oppStr = isHome ? session.awayStr : session.homeStr;
  const tac = session.tactic;
  const given = session.tacticalHintsGiven;

  let code = null;
  if (tac === 'tudo_ou_nada' && session.minute <= 40 && userGoals >= oppGoals && !given.early_all_out) {
    code = 'early_all_out';
  } else if (tac === 'retranca' && userGoals < oppGoals && session.minute >= 25 && !given.losing_retranca) {
    code = 'losing_retranca';
  } else if (tac === 'retranca' && session.minute <= 38 && userGoals <= oppGoals + 1 && (session.tacticMinutes.retranca || 0) >= 12 && !given.early_retranca) {
    code = 'early_retranca';
  } else if (session.fatigue >= 62 && !given.high_fatigue) {
    code = 'high_fatigue';
  } else if (tac === 'contra_ataque' && (oppStr >= userStr + 3 || userGoals > oppGoals) && (session.tacticMinutes.contra_ataque || 0) >= 14 && !given.counter_working) {
    code = 'counter_working';
  }

  if (!code) return null;
  given[code] = true;
  session.lastHintMinute = session.minute;
  return {
    type: 'tactical_hint',
    min: session.minute,
    side: session.userSide,
    code
  };
}

/** Um minuto a mais no relógio da sessão, com o desgaste das posturas. Devolve os eventos dos bancos: aposta e troca do rival. */
export function advanceSessionMinute(session) {
  session.minute += 1;
  if (!session.userSide) return [];
  const { id, fatiguePerMin } = TACTICS_CONFIG[session.tactic] || TACTICS_CONFIG.equilibrado;
  session.tacticMinutes[id] = (session.tacticMinutes[id] || 0) + 1;
  const fatigueDelta = getTacticFatigue(getSideTraits(session, session.userSide), id, fatiguePerMin) * (session.fatigueMult ?? 1) + getOrderFatigue(session);
  session.fatigue = Math.max(0, Math.min(100, session.fatigue + fatigueDelta));
  const events = updateAllIn(session);
  const tacticId = session.rival && thinkRival(session);
  if (tacticId) events.push({ type: 'rival_tactic', side: session.userSide === 'home' ? 'away' : 'home', min: session.minute, tacticId });
  return events;
}

/**
 * Avança 1 minuto só com os números do motor (1' até 90') e retorna os eventos do minuto. A partida do jogador
 * é decidida em campo, em js/match-field.js; esta conta é a régua que calibra o campo e que o diagnóstico mede.
 */
export function stepLiveMatchMinute(session) {
  if (!session || session.finished || session.inPenalties || session.minute >= 90) return [];

  const minuteEvents = advanceSessionMinute(session);
  const min = session.minute;

  const { lH, lA } = computeMinuteLambdas(session);
  const pGoalH = 1 - Math.exp(-lH / 90);
  const pGoalA = 1 - Math.exp(-lA / 90);

  const shareH = (lH / (lH + lA)) * 100;
  session.momentum = Math.round(session.momentum * 0.85 + shareH * 0.15);

  let homeScored = false;
  if (session.hg < ENGINE_CONFIG.maxGoalsPerTeam && Math.random() < pGoalH) {
    session.hg += 1;
    homeScored = true;
    const scorer = randomScorerName();
    session.events.push({ side: 'home', min, scorer });
    minuteEvents.push({
      type: 'goal',
      side: 'home',
      min,
      scorer,
      kind: pickGoalKind(session, 'home')
    });
  }

  let awayScored = false;
  if (session.ag < ENGINE_CONFIG.maxGoalsPerTeam && Math.random() < pGoalA) {
    session.ag += 1;
    awayScored = true;
    const scorer = randomScorerName();
    session.events.push({ side: 'away', min, scorer });
    minuteEvents.push({
      type: 'goal',
      side: 'away',
      min,
      scorer,
      kind: pickGoalKind(session, 'away')
    });
  }

  if (!homeScored && Math.random() < pGoalH * ENGINE_CONFIG.liveChanceMultiplier) {
    const kind = pickChanceKind();
    session.chancesHome += 1;
    if (kind === 'woodwork') session.woodworkHome += 1;
    else if (kind === 'save') session.savesHome += 1;
    minuteEvents.push({
      type: 'chance',
      side: 'home',
      min,
      actor: randomScorerName(),
      kind
    });
  } else if (!awayScored && Math.random() < pGoalA * ENGINE_CONFIG.liveChanceMultiplier) {
    const kind = pickChanceKind();
    session.chancesAway += 1;
    if (kind === 'woodwork') session.woodworkAway += 1;
    else if (kind === 'save') session.savesAway += 1;
    minuteEvents.push({
      type: 'chance',
      side: 'away',
      min,
      actor: randomScorerName(),
      kind
    });
  }

  if (minuteEvents.length === 0) {
    const rDisc = Math.random();
    if (rDisc < ENGINE_CONFIG.liveRedCardProbPerMin * 2) {
      const side = Math.random() < 0.5 ? 'home' : 'away';
      const userRedMult = (side === session.userSide) ? (session.redCardMult ?? 1) : 1;
      const allowRed = userRedMult >= 1 || Math.random() <= userRedMult;
      if (allowRed && ((side === 'home' && session.redHome === 0) || (side === 'away' && session.redAway === 0))) {
        if (side === 'home') session.redHome += 1;
        else session.redAway += 1;
        minuteEvents.push({
          type: 'red_card',
          side,
          min,
          actor: randomScorerName()
        });
      }
    } else if (rDisc < ENGINE_CONFIG.liveRedCardProbPerMin * 2 + ENGINE_CONFIG.liveYellowCardProbPerMin) {
      const side = Math.random() < 0.5 ? 'home' : 'away';
      if (side === 'home') session.yellowHome += 1;
      else session.yellowAway += 1;
      minuteEvents.push({
        type: 'yellow_card',
        side,
        min,
        actor: randomScorerName()
      });
    }
  }

  const hint = maybeEmitTacticalHint(session);
  if (hint) {
    minuteEvents.push(hint);
  }

  if (min === 45) {
    minuteEvents.push({ type: 'halftime', min: 45 });
  }

  return minuteEvents;
}

/**
 * Sorteia (uma única vez) a sequência completa de pênaltis para uma partida
 * ao vivo empatada aos 90' em mata-mata, preservando integridade contra F5.
 */
export function resolveLiveMatchPenalties(session) {
  if (!session || !session.isKnockout || session.hg !== session.ag) {
    return null;
  }

  if (!Array.isArray(session.penaltyKicks) || session.penaltyKicks.length === 0) {
    const pens = simulatePenalties(session.traits);
    session.ph = pens.ph;
    session.pa = pens.pa;
    session.winnerId = pens.winnerSide === 'home' ? session.homeId : session.awayId;
    session.penaltyKicks = pens.kicks;
    session.penaltyKickIndex = 0;
  }

  session.inPenalties = true;
  return {
    ph: session.ph,
    pa: session.pa,
    winnerId: session.winnerId,
    kicks: session.penaltyKicks
  };
}

/**
 * Conclui a sessão ao vivo até os 90 minutos (preservando placar atual e sequência
 * de pênaltis já sorteada, caso exista) e define o resultado final da partida.
 */
export function finalizeLiveMatch(session) {
  if (!session) return null;

  const extraEvents = [];
  if (!session.inPenalties) {
    while (session.minute < 90) {
      const stepEvs = stepLiveMatchMinute(session);
      if (stepEvs.length > 0) extraEvents.push(...stepEvs);
    }
  }

  if (!session.finished) {
    if (session.isKnockout) {
      if (session.hg > session.ag) {
        session.winnerId = session.homeId;
      } else if (session.ag > session.hg) {
        session.winnerId = session.awayId;
      } else {
        if (!Array.isArray(session.penaltyKicks) || session.penaltyKicks.length === 0) {
          resolveLiveMatchPenalties(session);
        }
        session.penaltyKickIndex = session.penaltyKicks.length;
        session.inPenalties = false;
        extraEvents.push({ type: 'penalties', min: 90 });
      }
    }
    session.finished = true;
    extraEvents.push({ type: 'fulltime', min: 90 });
  }

  return {
    hg: session.hg,
    ag: session.ag,
    ph: session.ph,
    pa: session.pa,
    winnerId: session.winnerId,
    tacticMinutes: session.userSide ? { ...session.tacticMinutes } : null,
    penaltyKicks: session.penaltyKicks ? session.penaltyKicks.map(k => ({ ...k })) : null,
    events: session.events.map(e => ({ ...e })),
    extraEvents
  };
}

/**
 * Helper puro para simular uma partida completa pelo motor minuto a minuto (usado no diagnóstico).
 */
export function simulateLiveMatchFull(homeClub, awayClub, options = {}) {
  const session = createLiveMatchSession(homeClub, awayClub, options);
  const res = finalizeLiveMatch(session);
  return { session, result: res };
}

/**
 * Classificação ordenada pelos critérios oficiais: Pontos, Vitórias, SG, GP, Nome.
 */
export function getSortedStandings(league, clubs) {
  return sortStandingRows(Object.values(league.table), clubs);
}

function sortStandingRows(rows, clubs) {
  const clubMap = new Map(clubs.map(c => [c.id, c]));
  return rows.sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.v !== a.v) return b.v - a.v;
    const sgA = a.gp - a.gc;
    const sgB = b.gp - b.gc;
    if (sgB !== sgA) return sgB - sgA;
    if (b.gp !== a.gp) return b.gp - a.gp;
    const nameA = clubMap.get(a.clubId)?.name || '';
    const nameB = clubMap.get(b.clubId)?.name || '';
    return nameA.localeCompare(nameB, 'pt-BR');
  });
}

function addStats(statObj, gf, ga) {
  statObj.j += 1;
  statObj.gp += gf;
  statObj.gc += ga;
  if (gf > ga) statObj.v += 1;
  else if (gf === ga) statObj.e += 1;
  else statObj.d += 1;
}

/**
 * Classificação "como está agora": soma à tabela placares ainda não encerrados.
 * Trabalha em cópias; a tabela oficial não é alterada.
 * `games`: [{ homeId, awayId, hg, ag }]
 */
export function getProvisionalStandings(league, clubs, games) {
  const rows = new Map(Object.values(league.table).map(row => [row.clubId, { ...row }]));
  const add = (clubId, gf, ga) => {
    const row = rows.get(clubId);
    if (!row) return;
    addStats(row, gf, ga);
    row.pts += gf > ga ? 3 : gf === ga ? 1 : 0;
  };
  games.forEach(g => {
    add(g.homeId, g.hg, g.ag);
    add(g.awayId, g.ag, g.hg);
  });
  return sortStandingRows([...rows.values()], clubs);
}

/** Campanha do clube na Copa da temporada atual (decisão por pênaltis conta como empate). */
export function getCupCampaign(state, clubId) {
  const campaign = { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
  state.cup.stages.forEach(stage => {
    stage.matches.forEach(m => {
      if (!m.played) return;
      if (m.homeId === clubId) addStats(campaign, m.hg, m.ag);
      else if (m.awayId === clubId) addStats(campaign, m.ag, m.hg);
    });
  });
  return campaign;
}

/** Fase em que o clube foi eliminado da Copa desta temporada, ou null se não foi. */
export function getCupEliminationStage(state, clubId) {
  const lost = state.cup.stages.find(stage => stage.matches.some(m =>
    m.played && m.winnerId !== clubId && (m.homeId === clubId || m.awayId === clubId)
  ));
  return lost ? lost.name : null;
}

/**
 * Jogos do clube na temporada, na ordem do calendário:
 * [{ dateIdx, kind: 'league' | 'cup' | 'supercup', label, match }].
 * `match` é null só na próxima fase da Copa ainda sem sorteio, e apenas para quem segue vivo nela.
 */
export function getClubSeasonGames(state, clubId) {
  const club = getClubById(state, clubId);
  const findMatch = matches => matches.find(m => m.homeId === clubId || m.awayId === clubId);
  const entryStage = state.cup.seededSerieAIds.includes(clubId) ? 2 : 0;
  let cupPending = getCupEliminationStage(state, clubId) === null;
  const games = [];

  state.calendar.forEach((date, dateIdx) => {
    if (date.type === 'league') {
      const match = findMatch(state.leagues[club.div].rounds[date.round]);
      if (match) games.push({ dateIdx, kind: 'league', label: `R${date.round + 1}`, match });
    } else if (date.type === 'cup') {
      const stage = state.cup.stages[date.stage];
      const match = findMatch(stage.matches);
      if (match) {
        games.push({ dateIdx, kind: 'cup', label: stage.name, match });
      } else if (cupPending && stage.matches.length === 0 && date.stage >= entryStage) {
        games.push({ dateIdx, kind: 'cup', label: stage.name, match: null });
        cupPending = false;
      }
    } else if (date.type === 'supercup') {
      const match = findMatch([state.supercup]);
      if (match) games.push({ dateIdx, kind: 'supercup', label: 'Supercopa', match });
    }
  });
  return games;
}

/** Soma os jogos disputados da lista (decisão por pênaltis conta como empate). */
export function summarizeClubGames(games, clubId) {
  const stats = { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
  games.forEach(({ match }) => {
    if (!match || !match.played) return;
    if (match.homeId === clubId) addStats(stats, match.hg, match.ag);
    else addStats(stats, match.ag, match.hg);
  });
  return stats;
}

/**
 * Clubes que são os atuais campeões de cada competição. Vale o título desta temporada
 * quando a competição já terminou; até lá, o da temporada anterior.
 */
export function getReigningChampions(state) {
  const last = state.history[0] || {};
  const champions = {};
  getDivisionsConfig(state).forEach((divCfg, divIdx) => {
    const league = state.leagues[divIdx];
    const isOver = league.rounds.length > 0 &&
      Object.values(league.table).every(row => row.j === league.rounds.length);
    champions[divCfg.key] = isOver ? getSortedStandings(league, state.clubs)[0].clubId : last[divCfg.key] ?? null;
  });
  champions.cup = state.cup.championId ?? last.cup ?? null;
  champions.supercup = state.supercup.winnerId ?? last.supercup ?? null;
  return champions;
}

/**
 * Selos do Perfil do Clube: títulos em vigor e acesso recente.
 * `climb`: 'first' (inédito na série), 'back' (já jogou nela) ou null (não subiu).
 */
export function getClubBadges(state, club) {
  const champions = getReigningChampions(state);
  const titleKeys = Object.keys(champions).filter(key => champions[key] === club.id);
  const lastSeason = club.seasonHistory[club.seasonHistory.length - 1];
  let climb = null;
  if (lastSeason && club.div < lastSeason.div) {
    climb = club.seasonHistory.some(h => h.div === club.div) ? 'back' : 'first';
  }
  return { titleKeys, climb };
}

function checkBiggestWinRecord(state, winnerId, loserId, gf, ga, compLabel) {
  const diff = gf - ga;
  if (diff < 3) return;
  const cur = state.records.biggestWin;
  if (!cur || diff > cur.diff || (diff === cur.diff && gf > cur.gf)) {
    state.records.biggestWin = {
      winnerId,
      loserId,
      gf,
      ga,
      diff,
      year: state.year,
      comp: compLabel
    };
  }
}

function pushHeadline(state, text, tone = 'default') {
  state.headlines.unshift({ text, tone, year: state.year });
  if (state.headlines.length > 14) {
    state.headlines.length = 14;
  }
}

function applyLeagueMatchToTable(state, league, match) {
  const rowH = league.table[match.homeId];
  const rowA = league.table[match.awayId];
  const clubH = getClubById(state, match.homeId);
  const clubA = getClubById(state, match.awayId);

  rowH.j += 1;
  rowA.j += 1;
  rowH.gp += match.hg;
  rowH.gc += match.ag;
  rowA.gp += match.ag;
  rowA.gc += match.hg;

  if (match.hg > match.ag) {
    rowH.v += 1;
    rowH.pts += 3;
    rowH.form.push('V');
    rowA.d += 1;
    rowA.form.push('D');
    checkBiggestWinRecord(state, match.homeId, match.awayId, match.hg, match.ag, league.name);
  } else if (match.ag > match.hg) {
    rowA.v += 1;
    rowA.pts += 3;
    rowA.form.push('V');
    rowH.d += 1;
    rowH.form.push('D');
    checkBiggestWinRecord(state, match.awayId, match.homeId, match.ag, match.hg, league.name);
  } else {
    rowH.e += 1;
    rowH.pts += 1;
    rowH.form.push('E');
    rowA.e += 1;
    rowA.pts += 1;
    rowA.form.push('E');
  }

  if (rowH.form.length > 8) rowH.form.shift();
  if (rowA.form.length > 8) rowA.form.shift();

  addStats(clubH.allTime, match.hg, match.ag);
  addStats(clubA.allTime, match.ag, match.hg);
  if (league.div === 0) {
    addStats(clubH.serieAStats, match.hg, match.ag);
    addStats(clubA.serieAStats, match.ag, match.hg);
  }
}

function prepareSupercup(state) {
  const standingsA = getSortedStandings(state.leagues[0], state.clubs);
  const serieAChampId = standingsA[0].clubId;
  const serieARunnerUpId = standingsA[1].clubId;
  const cupChampId = state.cup.championId;

  state.supercup.homeId = serieAChampId;
  state.supercup.homeLabel = 'Campeão Série A';
  state.supercup.isNeutral = true;

  if (cupChampId === serieAChampId) {
    state.supercup.awayId = serieARunnerUpId;
    state.supercup.awayLabel = 'Vice Série A';
  } else {
    state.supercup.awayId = cupChampId;
    state.supercup.awayLabel = 'Campeão da Copa';
  }
}

/**
 * Executa a data atual do calendário (liga, copa, supercopa ou semana sem jogo).
 * Aceita resultados pré-simulados (Modo Ao Vivo) e `careerMods` opcional do clube comandado.
 */
export function executeCurrentDate(state, precomputedResults = null, careerMods = null) {
  if (state.dateIndex >= state.calendar.length) return null;
  // A torcida, e com ela a bilheteria, depende da tabela de antes dos jogos
  const opening = openDate(state);
  const report = openReport(state);
  const result = playCurrentDate(state, precomputedResults, careerMods);
  settleDate(state, opening);
  saveReport(state, report, precomputedResults?.report);
  if (isLastOfHalf(state, opening.date) && openClubMarket(state)) {
    pushHeadline(state, 'Mercado aberto! Os clubes correm atrás de reforços para o returno.', 'default');
  }
  return result;
}

/** A última rodada do primeiro turno abre o mercado do meio do ano. */
const isLastOfHalf = (state, { type, round }) => type === 'league' && round + 1 === state.leagues[0].rounds.length / 2;

/** Os clubes do computador negociam. Diz se houve negócio. */
function openClubMarket(state) {
  runClubMarket(state);
  return Boolean(state.transfers?.deals.length);
}

function playCurrentDate(state, precomputedResults, careerMods) {
  const dateObj = state.calendar[state.dateIndex];

  if (!isMatchDate(dateObj)) {
    state.dateIndex += 1;
    return { type: 'special', special: dateObj.special };
  }

  if (dateObj.type === 'league') {
    const r = dateObj.round;
    const resultsSummary = [];

    for (const league of state.leagues) {
      const roundMatches = league.rounds[r];
      if (!roundMatches) continue;

      roundMatches.forEach((m, idx) => {
        const clubH = getClubById(state, m.homeId);
        const clubA = getClubById(state, m.awayId);
        const key = `L_${league.div}_${idx}`;
        const res = precomputedResults && precomputedResults[key]
          ? precomputedResults[key]
          : simulateMatchResult(clubH, clubA, false, false, league, league, careerMods);

        m.hg = res.hg;
        m.ag = res.ag;
        m.events = res.events;
        m.played = true;

        applyLeagueMatchToTable(state, league, m);
        trainClubs(state, [clubH, clubA], res);

        if (league.div === 0 && Math.abs(m.hg - m.ag) >= 4) {
          const w = m.hg > m.ag ? clubH : clubA;
          const l = m.hg > m.ag ? clubA : clubH;
          pushHeadline(state, `Goleada na Série A! ${w.name} aplica ${Math.max(m.hg, m.ag)}x${Math.min(m.hg, m.ag)} sobre o ${l.name}.`, 'default');
        }

        resultsSummary.push({ div: league.div, match: m });
      });

      const sorted = getSortedStandings(league, state.clubs);
      sorted.forEach((row, posIdx) => {
        league.table[row.clubId].posHistory.push(posIdx + 1);
      });

      if (r === league.rounds.length - 1) {
        const champ = getClubById(state, sorted[0].clubId);
        if (league.div === 0) {
          pushHeadline(state, `🥇 ${champ.name} é CAMPEÃO da Série A ${state.year} com ${sorted[0].pts} pontos!`, 'gold');
          const curMax = state.records.maxPoints;
          if (!curMax || sorted[0].pts > curMax.pts) {
            state.records.maxPoints = {
              clubId: champ.id,
              pts: sorted[0].pts,
              year: state.year
            };
          }
        } else {
          const divEmoji = ['🥇', '🥈', '🥉', '📈'][league.div] || '🎉';
          pushHeadline(state, `${divEmoji} ${champ.name} conquista o título da ${league.name} ${state.year}!`, 'gold');
        }
      }
    }

    state.dateIndex += 1;
    return { type: 'league', round: r, resultsSummary };
  }

  if (dateObj.type === 'cup') {
    const sIdx = dateObj.stage;
    const stage = state.cup.stages[sIdx];
    const cupFormat = getCupFormat(state);
    const divisions = getDivisionsConfig(state);
    const winners = [];

    stage.matches.forEach((m, idx) => {
      const clubH = getClubById(state, m.homeId);
      const clubA = getClubById(state, m.awayId);
      const leagueH = state.leagues[clubH.div] || null;
      const leagueA = state.leagues[clubA.div] || null;
      const key = `C_${sIdx}_${idx}`;

      const res = precomputedResults && precomputedResults[key]
        ? precomputedResults[key]
        : simulateMatchResult(clubH, clubA, m.isNeutral, true, leagueH, leagueA, careerMods);

      m.hg = res.hg;
      m.ag = res.ag;
      m.ph = res.ph;
      m.pa = res.pa;
      m.winnerId = res.winnerId;
      m.events = res.events;
      m.played = true;

      addStats(clubH.allTime, m.hg, m.ag);
      addStats(clubA.allTime, m.ag, m.hg);
      addStats(clubH.cupStats, m.hg, m.ag);
      addStats(clubA.cupStats, m.ag, m.hg);
      trainClubs(state, [clubH, clubA], res);

      if (m.hg > m.ag) checkBiggestWinRecord(state, m.homeId, m.awayId, m.hg, m.ag, `Copa (${stage.name})`);
      else if (m.ag > m.hg) checkBiggestWinRecord(state, m.awayId, m.homeId, m.ag, m.hg, `Copa (${stage.name})`);

      const winnerClub = getClubById(state, m.winnerId);
      const loserClub = m.winnerId === clubH.id ? clubA : clubH;
      winners.push(m.winnerId);

      if (winnerClub.div - loserClub.div >= 2) {
        const divShort = divisions[winnerClub.div]?.shortName || 'D';
        pushHeadline(state, `⚡ ZEBRA NA COPA! ${winnerClub.name} (Série ${divShort}) elimina o ${loserClub.name}!`, 'red');
      }
    });

    if (sIdx < state.cup.stages.length - 1) {
      const nextStageIdx = sIdx + 1;
      const nextStageName = state.cup.stages[nextStageIdx].name;
      const nextMatches = [];

      if (cupFormat.mode === '80-7' && nextStageIdx === 2) {
        const seededPool = shuffleArray(state.cup.seededSerieAIds || []);
        const qualifiers = shuffleArray(winners);
        for (let i = 0; i < seededPool.length; i++) {
          const homeId = seededPool[i];
          const awayId = qualifiers[i];
          nextMatches.push(createEmptyCupMatch(homeId, awayId, false));
          state.cup.clubProgress[homeId] = nextStageName;
          state.cup.clubProgress[awayId] = nextStageName;
        }
      } else {
        for (let i = 0; i < winners.length; i += 2) {
          const pair = resolveCupHomeAway(winners[i], winners[i + 1], nextStageIdx, state);
          nextMatches.push(createEmptyCupMatch(pair.homeId, pair.awayId, pair.isNeutral));
          state.cup.clubProgress[winners[i]] = nextStageName;
          state.cup.clubProgress[winners[i + 1]] = nextStageName;
        }
      }

      state.cup.stages[nextStageIdx].matches = nextMatches;
    } else {
      const finalMatch = stage.matches[0];
      state.cup.championId = finalMatch.winnerId;
      state.cup.runnerUpId = finalMatch.winnerId === finalMatch.homeId ? finalMatch.awayId : finalMatch.homeId;
      state.cup.clubProgress[state.cup.championId] = 'Campeão';
      state.cup.clubProgress[state.cup.runnerUpId] = 'Vice-Campeão';

      const champ = getClubById(state, state.cup.championId);
      pushHeadline(state, `🏅 ${champ.name} conquista a COPA NACIONAL ${state.year}!`, 'gold');
      prepareSupercup(state);
    }

    state.dateIndex += 1;
    return { type: 'cup', stage: sIdx };
  }

  if (dateObj.type === 'supercup') {
    const sc = state.supercup;
    if (sc.homeId === null || sc.awayId === null) {
      prepareSupercup(state);
    }

    const clubH = getClubById(state, sc.homeId);
    const clubA = getClubById(state, sc.awayId);
    const leagueH = state.leagues[clubH.div] || null;
    const leagueA = state.leagues[clubA.div] || null;
    const key = 'SC_0';

    const res = precomputedResults && precomputedResults[key]
      ? precomputedResults[key]
      : simulateMatchResult(clubH, clubA, true, true, leagueH, leagueA, careerMods);

    sc.hg = res.hg;
    sc.ag = res.ag;
    sc.ph = res.ph;
    sc.pa = res.pa;
    sc.winnerId = res.winnerId;
    sc.events = res.events;
    sc.played = true;

    addStats(clubH.allTime, sc.hg, sc.ag);
    addStats(clubA.allTime, sc.ag, sc.hg);
    trainClubs(state, [clubH, clubA], res);

    const winner = getClubById(state, sc.winnerId);
    pushHeadline(state, `🏆 ${winner.name} levanta a SUPERCOPA NACIONAL ${state.year}!`, 'gold');

    state.dateIndex += 1;
    return { type: 'supercup' };
  }

  return null;
}

/** As semanas sem jogo passam sozinhas, desde que o jogador já tenha um clube. */
export function skipWeeksWithoutGames(state) {
  if (state.followedClubId === null) return;
  while (state.dateIndex < state.calendar.length && !isMatchDate(state.calendar[state.dateIndex])) executeCurrentDate(state);
}

/** O jogo muda um pouco os atributos dos dois times. `result.tacticMinutes`: posturas do clube do jogador, se foi ao vivo. */
function trainClubs(state, clubs, result) {
  for (const club of clubs) {
    const isUser = club.id === state.followedClubId;
    trainClub(club, { isUser, minutes: isUser ? result.tacticMinutes : null });
  }
}

/**
 * Simula todas as datas restantes da temporada atual sem avançar para o próximo ano.
 */
export function simulateRemainingSeason(state) {
  let lastRes = null;
  while (state.dateIndex < state.calendar.length) {
    lastRes = executeCurrentDate(state);
  }
  return lastRes;
}

/** O Plantão conta as rivalidades que nasceram ou esfriaram para o clube do jogador. */
function announceRivalries(state, { born, gone }) {
  const clubId = state.followedClubId;
  const nameOf = pair => getClubById(state, pair[0] === clubId ? pair[1] : pair[0]).name;
  const own = pairs => pairs.filter(pair => pair.includes(clubId)).map(nameOf);
  own(gone).forEach(name => pushHeadline(state, `A rivalidade com o ${name} esfriou. Por enquanto, é só mais um jogo.`));
  own(born).forEach(name => pushHeadline(state, `Nasce um clássico: o ${name} agora é rival do seu clube.`, 'red'));
}

/**
 * Consolida títulos, histórico, ranking, acessos/rebaixamentos, qualificação da Copa
 * e evolução de força, iniciando a próxima temporada.
 */
export function advanceToNextSeason(state) {
  if (state.dateIndex < state.calendar.length) {
    simulateRemainingSeason(state);
  }

  const divisions = getDivisionsConfig(state);
  const cupFormat = getCupFormat(state);
  const year = state.year;
  const rivalries = closeRivalryYear(state);

  const prevRanking = getNationalRanking(state);
  prevRanking.forEach((c, idx) => {
    c.prevRankPos = idx + 1;
  });

  const standingsByDiv = state.leagues.map(lg => getSortedStandings(lg, state.clubs));
  const championsByDiv = [];
  const promotedIds = new Set();
  const relegatedIds = new Set();
  const championIds = new Set();

  standingsByDiv.forEach((sorted, divIdx) => {
    const divCfg = divisions[divIdx];
    const champId = sorted[0].clubId;
    const champClub = getClubById(state, champId);
    championsByDiv.push(champId);
    championIds.add(champId);

    const titleKey = divCfg.key;
    if (champClub.titles[titleKey] !== undefined) {
      champClub.titles[titleKey] += 1;
      champClub.titleYears[titleKey].push(year);
    }

    sorted.forEach((row, posIdx) => {
      const pos = posIdx + 1;
      const club = getClubById(state, row.clubId);

      club.allTime.seasons += 1;
      if (divIdx < club.allTime.bestDiv || (divIdx === club.allTime.bestDiv && pos < club.allTime.bestPos)) {
        club.allTime.bestDiv = divIdx;
        club.allTime.bestPos = pos;
      }
      if (divIdx === 0) {
        club.serieAStats.seasons += 1;
        if (pos < club.serieAStats.bestPos) club.serieAStats.bestPos = pos;
      }

      club.seasonHistory.push({
        year,
        div: divIdx,
        pos,
        pts: row.pts,
        str: getShownStrength(club),
        cup: state.cup.clubProgress[club.id] || cupFormat.stageNames[0]
      });

      club.rankPoints = Math.round(
        club.rankPoints * ENGINE_CONFIG.rankDecayFactor +
        divCfg.rankDivBonus +
        row.pts * (4 - divIdx) * 1.4
      );
    });

    if (divIdx > 0 && divCfg.promoteCount > 0) {
      for (let i = 0; i < divCfg.promoteCount; i++) {
        if (sorted[i]) promotedIds.add(sorted[i].clubId);
      }
    }

    if (divIdx < divisions.length - 1 && divCfg.relegateCount > 0) {
      for (let i = sorted.length - divCfg.relegateCount; i < sorted.length; i++) {
        if (sorted[i]) relegatedIds.add(sorted[i].clubId);
      }
    }
  });

  if (cupFormat.mode === '80-7') {
    const serieARemainingIds = standingsByDiv[0]
      .slice(0, divisions[0].clubCount - divisions[0].relegateCount)
      .map(row => row.clubId);
    const serieBPromotedIds = standingsByDiv[1]
      .slice(0, divisions[1].promoteCount)
      .map(row => row.clubId);

    state.cupQualification = {
      serieASeededIds: serieARemainingIds,
      serieAPromotedIds: serieBPromotedIds
    };
  } else {
    state.cupQualification = null;
  }

  const serieAChamp = getClubById(state, championsByDiv[0]);
  if (serieAChamp) serieAChamp.rankPoints += ENGINE_CONFIG.rankSerieAChampBonus;

  const cupChamp = getClubById(state, state.cup.championId);
  if (cupChamp) {
    cupChamp.titles.cup += 1;
    cupChamp.titleYears.cup.push(year);
    cupChamp.rankPoints += ENGINE_CONFIG.rankCupChampBonus;
  }

  const cupRunnerUp = getClubById(state, state.cup.runnerUpId);
  if (cupRunnerUp) {
    cupRunnerUp.rankPoints += ENGINE_CONFIG.rankCupRunnerUpBonus;
  }

  const supercupChamp = getClubById(state, state.supercup.winnerId);
  if (supercupChamp) {
    supercupChamp.titles.supercup += 1;
    supercupChamp.titleYears.supercup.push(year);
    supercupChamp.rankPoints += ENGINE_CONFIG.rankSupercupChampBonus;
  }

  state.history.unshift({
    year,
    serieA: championsByDiv[0],
    serieARunnerUp: standingsByDiv[0][1].clubId,
    serieB: championsByDiv[1],
    serieC: championsByDiv[2],
    serieD: championsByDiv[3],
    cup: state.cup.championId,
    cupRunnerUp: state.cup.runnerUpId,
    supercup: state.supercup.winnerId,
    promoted: [...promotedIds],
    relegated: [...relegatedIds]
  });

  for (const club of state.clubs) {
    if (promotedIds.has(club.id)) {
      club.div = Math.max(0, club.div - 1);
    } else if (relegatedIds.has(club.id)) {
      club.div = Math.min(divisions.length - 1, club.div + 1);
    }
  }

  for (const club of state.clubs) {
    const target = divisions[club.div].targetStr;
    let nextStr = club.str + (target - club.str) * ENGINE_CONFIG.meanReversionFactor;

    if (championIds.has(club.id) || club.id === state.cup.championId) {
      nextStr += ENGINE_CONFIG.titleStrBonus;
    } else if (promotedIds.has(club.id)) {
      nextStr += ENGINE_CONFIG.promotionStrBonus;
    } else if (relegatedIds.has(club.id)) {
      nextStr -= ENGINE_CONFIG.relegationStrPenalty;
    }

    nextStr += (Math.random() - ENGINE_CONFIG.annualNoiseOffset) * ENGINE_CONFIG.annualNoiseSpread;
    startClubYear(club, Math.max(
      ENGINE_CONFIG.minStrength,
      Math.min(ENGINE_CONFIG.maxStrength, Math.round(nextStr))
    ));
  }

  closeFinanceYear(state);
  closeMeetings(state);
  state.year += 1;
  state.dateIndex = 0;
  state.gazette = null;
  state.headlines = [
    `Nova temporada ${state.year} aberta! ${serieAChamp.name} entra como atual campeão nacional.`
  ];
  announceRivalries(state, rivalries);
  initSeasonCompetitions(state);
  openClubMarket(state);
}

/* ==========================================================================
   INSPEÇÃO ANALÍTICA DE PROBABILIDADES E INDICADORES (MODO DEV & CALIBRAÇÃO)
   Usa exatamente as mesmas fórmulas e constantes de computeMatchBaseLambdas,
   computeMinuteLambdas e samplePoisson, integrando o ruído aleatório.
   ========================================================================== */
function computeTruncatedPoissonProbs(lambda, maxGoals) {
  const probs = new Array(maxGoals + 1).fill(0);
  const safeLambda = Math.max(0.05, Number(lambda) || 0.05);
  let p = Math.exp(-safeLambda);
  let sum = 0;
  for (let k = 0; k < maxGoals; k++) {
    probs[k] = p;
    sum += p;
    p = (p * safeLambda) / (k + 1);
  }
  probs[maxGoals] = Math.max(0, 1 - sum);
  return probs;
}

export function inspectMatchProbabilities(homeClub, awayClub, options = {}) {
  if (!homeClub || !awayClub) return null;

  const isNeutral = Boolean(options.isNeutral);
  const homeLeague = options.homeLeague || null;
  const awayLeague = options.awayLeague || homeLeague;
  const formH = options.homeFormOverride != null
    ? Number(options.homeFormOverride)
    : getClubFormBonus(homeClub.id, homeLeague);
  const formA = options.awayFormOverride != null
    ? Number(options.awayFormOverride)
    : getClubFormBonus(awayClub.id, awayLeague);

  const careerDeltaH = Number(options.homeCareerDelta) || 0;
  const careerDeltaA = Number(options.awayCareerDelta) || 0;
  const homeAdv = isNeutral ? 0 : ENGINE_CONFIG.homeAdvantage;

  const effH = homeClub.str + formH + homeAdv + careerDeltaH;
  const effA = awayClub.str + formA + careerDeltaA;
  const diff = effH - effA;

  const tacticSide = options.tacticSide === 'home' || options.tacticSide === 'away'
    ? options.tacticSide
    : 'none';
  const tacticId = TACTICS_CONFIG[options.tacticId] ? options.tacticId : 'equilibrado';
  const tac = TACTICS_CONFIG[tacticId];
  const fatigue = Math.max(0, Math.min(100, Number(options.fatigue) || 0));

  let multH = 1.0;
  let multA = 1.0;
  let counterBonusApplied = false;
  let fatigueAtkPenaltyPct = 0;
  let fatigueDefPenaltyPct = 0;

  if (tacticSide !== 'none') {
    const isHomeTac = tacticSide === 'home';
    const userStr = isHomeTac ? homeClub.str : awayClub.str;
    const oppStr = isHomeTac ? awayClub.str : homeClub.str;

    let userAtkMult = tac.atkMult;
    let oppAtkMult = tac.oppAtkMult;

    if (tac.counterBonus > 0 && oppStr >= userStr + 3) {
      userAtkMult += getCounterBonus(getTraits(isHomeTac ? homeClub : awayClub), tac.counterBonus);
      counterBonusApplied = true;
    }

    if (fatigue > ENGINE_CONFIG.liveFatigueThreshold) {
      const excess = (fatigue - ENGINE_CONFIG.liveFatigueThreshold) / (100 - ENGINE_CONFIG.liveFatigueThreshold);
      fatigueAtkPenaltyPct = Number((excess * ENGINE_CONFIG.liveFatigueAtkPenaltyMax * 100).toFixed(1));
      fatigueDefPenaltyPct = Number((excess * ENGINE_CONFIG.liveFatigueDefPenaltyMax * 100).toFixed(1));
      userAtkMult *= (1 - excess * ENGINE_CONFIG.liveFatigueAtkPenaltyMax);
      oppAtkMult *= (1 + excess * ENGINE_CONFIG.liveFatigueDefPenaltyMax);
    }

    if (isHomeTac) {
      multH = userAtkMult;
      multA = oppAtkMult;
    } else {
      multA = userAtkMult;
      multH = oppAtkMult;
    }
  }

  const traitGoals = getTraitGoals(getTraits(homeClub), getTraits(awayClub), isNeutral, true);

  const evalLambdasForU = u => {
    const noise = u * ENGINE_CONFIG.noiseAmplitude;
    let baseH;
    let baseA;
    if (isNeutral) {
      baseH = Math.max(ENGINE_CONFIG.minLambdaNeutral, ENGINE_CONFIG.neutralBaseLambda + diff * ENGINE_CONFIG.diffMultiplierNeutral + noise);
      baseA = Math.max(ENGINE_CONFIG.minLambdaNeutral, ENGINE_CONFIG.neutralBaseLambda - diff * ENGINE_CONFIG.diffMultiplierNeutral - noise);
    } else {
      baseH = Math.max(ENGINE_CONFIG.minLambdaHome, ENGINE_CONFIG.homeBaseLambda + diff * ENGINE_CONFIG.diffMultiplierHome + noise);
      baseA = Math.max(ENGINE_CONFIG.minLambdaAway, ENGINE_CONFIG.awayBaseLambda - diff * ENGINE_CONFIG.diffMultiplierAway - noise * ENGINE_CONFIG.awayNoiseFactor);
    }
    baseH = Math.max(ENGINE_CONFIG.minLambdaAway, baseH + traitGoals.home);
    baseA = Math.max(ENGINE_CONFIG.minLambdaAway, baseA + traitGoals.away);
    return {
      baseH,
      baseA,
      finalH: Math.max(0.12, baseH * multH),
      finalA: Math.max(0.12, baseA * multA)
    };
  };

  const center = evalLambdasForU(0);
  const lowNoise = evalLambdasForU(-0.5);
  const highNoise = evalLambdasForU(0.5);

  // Integração por 5 pontos sobre o ruído uniforme [-0.5, +0.5]
  const uPoints = [-0.4, -0.2, 0, 0.2, 0.4];
  const weight = 1 / uPoints.length;
  const maxG = ENGINE_CONFIG.maxGoalsPerTeam;

  let pHomeWin = 0;
  let pDraw = 0;
  let pAwayWin = 0;
  let pOver25 = 0;
  let pBtts = 0;
  let pCleanH = 0;
  let pCleanA = 0;
  const scoreGrid = Array.from({ length: maxG + 1 }, () => new Array(maxG + 1).fill(0));

  for (const u of uPoints) {
    const { finalH, finalA } = evalLambdasForU(u);
    const distH = computeTruncatedPoissonProbs(finalH, maxG);
    const distA = computeTruncatedPoissonProbs(finalA, maxG);

    for (let hg = 0; hg <= maxG; hg++) {
      for (let ag = 0; ag <= maxG; ag++) {
        const p = weight * distH[hg] * distA[ag];
        scoreGrid[hg][ag] += p;
        if (hg > ag) pHomeWin += p;
        else if (hg === ag) pDraw += p;
        else pAwayWin += p;
        if (hg + ag >= 3) pOver25 += p;
        if (hg > 0 && ag > 0) pBtts += p;
        if (ag === 0) pCleanH += p;
        if (hg === 0) pCleanA += p;
      }
    }
  }

  const allScores = [];
  for (let hg = 0; hg <= maxG; hg++) {
    for (let ag = 0; ag <= maxG; ag++) {
      allScores.push({ hg, ag, probPct: Number((scoreGrid[hg][ag] * 100).toFixed(1)) });
    }
  }
  allScores.sort((a, b) => b.probPct - a.probPct);

  const totalLambda = center.finalH + center.finalA;

  return {
    isNeutral,
    tacticSide,
    tacticId,
    tacticName: tac.name,
    fatigue,
    counterBonusApplied,
    fatigueAtkPenaltyPct,
    fatigueDefPenaltyPct,
    home: {
      id: homeClub.id,
      name: homeClub.name,
      abbr: homeClub.abbr,
      baseStr: homeClub.str,
      formBonus: Number(formH.toFixed(2)),
      homeAdvantage: homeAdv,
      careerDelta: Number(careerDeltaH.toFixed(2)),
      effectiveStr: Number(effH.toFixed(2)),
      tacticMult: Number(multH.toFixed(3)),
      baseLambda: Number(center.baseH.toFixed(3)),
      finalLambda: Number(center.finalH.toFixed(3)),
      lambdaRange: [Number(Math.min(lowNoise.finalH, highNoise.finalH).toFixed(2)), Number(Math.max(lowNoise.finalH, highNoise.finalH).toFixed(2))],
      sharePct: Number(((center.finalH / Math.max(0.01, totalLambda)) * 100).toFixed(1))
    },
    away: {
      id: awayClub.id,
      name: awayClub.name,
      abbr: awayClub.abbr,
      baseStr: awayClub.str,
      formBonus: Number(formA.toFixed(2)),
      homeAdvantage: 0,
      careerDelta: Number(careerDeltaA.toFixed(2)),
      effectiveStr: Number(effA.toFixed(2)),
      tacticMult: Number(multA.toFixed(3)),
      baseLambda: Number(center.baseA.toFixed(3)),
      finalLambda: Number(center.finalA.toFixed(3)),
      lambdaRange: [Number(Math.min(lowNoise.finalA, highNoise.finalA).toFixed(2)), Number(Math.max(lowNoise.finalA, highNoise.finalA).toFixed(2))],
      sharePct: Number(((center.finalA / Math.max(0.01, totalLambda)) * 100).toFixed(1))
    },
    diff: {
      baseStr: homeClub.str - awayClub.str,
      effectiveStr: Number(diff.toFixed(2)),
      lambda: Number((center.finalH - center.finalA).toFixed(3))
    },
    probs: {
      homeWinPct: Number((pHomeWin * 100).toFixed(1)),
      drawPct: Number((pDraw * 100).toFixed(1)),
      awayWinPct: Number((pAwayWin * 100).toFixed(1))
    },
    goalLines: {
      totalExpectedGoals: Number(totalLambda.toFixed(2)),
      over25Pct: Number((pOver25 * 100).toFixed(1)),
      bttsPct: Number((pBtts * 100).toFixed(1)),
      cleanSheetHomePct: Number((pCleanH * 100).toFixed(1)),
      cleanSheetAwayPct: Number((pCleanA * 100).toFixed(1))
    },
    topScores: allScores.slice(0, 6)
  };
}