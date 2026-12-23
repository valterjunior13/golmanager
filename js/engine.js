/* ==========================================================================
   MOTOR DE SIMULAÇÃO PURA (ZERO DEPENDÊNCIA DE DOM / WINDOW)
   Suporta universo padrão de 80 clubes (4x20, 38 rodadas, Copa 7 fases)
   e mantém retrocompatibilidade total com saves legados de 32 clubes (4x8).
   ========================================================================== */

import {
  DIVISIONS_CONFIG,
  CUP_STAGE_NAMES,
  LEGACY_CUP_STAGE_NAMES,
  ENGINE_CONFIG,
  SCORER_NAMES
} from './config.js';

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

  // 1º ano (ou fallback): os 16 de maior força/ranking inicial da Série A entram na 3ª Fase;
  // os 4 de menor força/ranking inicial simulam os recém-promovidos na 1ª Fase.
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

/**
 * Gera o calendário dinâmico da temporada conforme as competições ativas.
 * - Universo padrão (80 clubes, 38 rodadas, 7 fases de Copa + Supercopa): 46 datas,
 *   encerrando o ano com Grande Final da Copa → Supercopa Nacional.
 * - Universo legado (32 clubes, 14 rodadas, 5 fases de Copa + Supercopa): 20 datas.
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

  // Layout oficial de 46 datas (80 clubes: 38 rodadas + 7 fases da Copa + Supercopa)
  // Encerramento: 38ª Rodada → Grande Final da Copa → Supercopa Nacional
  if (totalLeagueRounds === 38 && cupStageCount === 7) {
    const cupAfterRound = new Map([
      [3, 0],   // Após 4ª rodada  -> 1ª Fase (64 clubes)
      [8, 1],   // Após 9ª rodada  -> 2ª Fase (32 clubes)
      [14, 2],  // Após 15ª rodada -> 3ª Fase (entrada dos 16 da Série A)
      [20, 3],  // Após 21ª rodada -> Oitavas de Final
      [26, 4],  // Após 27ª rodada -> Quartas de Final
      [32, 5]   // Após 33ª rodada -> Semifinais
    ]);

    const calendar = [];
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

    return calendar;
  }

  // Layout clássico de 20 datas (saves legados de 32 clubes: 14 rodadas + 5 fases de Copa)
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

  // Fallback dinâmico genérico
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
 * Gera tabela de pontos corridos turno e returno (método do círculo).
 * Garante exatamente (n - 1) jogos em casa e (n - 1) fora por clube.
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
      const swap = (i === 0) ? (r % 2 === 1) : ((r + i) % 2 === 1);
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

    // Rotaciona mantendo o índice 0 fixo
    const last = rotating.pop();
    rotating.splice(1, 0, last);
  }

  // Returno: espelho com mandos invertidos
  const secondHalf = firstHalf.map(roundMatches =>
    roundMatches.map(m => ({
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
 * Regra oficial de mando na Copa Nacional:
 * - Grande Final: campo neutro (sem vantagem de mando).
 * - Fase 3 (formato 80 clubes): tratada explicitamente (16 remanescentes da Série A em casa).
 * - Demais fases (Fases 1, 2, Oitavas, Quartas e Semifinais): clube de menor divisão (div maior)
 *   joga em casa; mesma divisão: melhor colocado no Ranking Nacional joga em casa.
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

  // Clube de divisão inferior (número de div maior) joga em casa
  if (clubA.div > clubB.div) {
    return { homeId: idA, awayId: idB, isNeutral: false };
  }
  if (clubB.div > clubA.div) {
    return { homeId: idB, awayId: idA, isNeutral: false };
  }

  // Mesma divisão: melhor colocado no Ranking Nacional joga em casa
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

    // Fase 1: 64 clubes = 4 recém-promovidos da Série A + 60 clubes de B, C e D (32 confrontos)
    // Sorteio em 2 potes equilibrados de 32 clubes para confrontos variados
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
      clubProgress[id] = cupFormat.stageNames[2]; // Entram direto na 3ª Fase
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
    // Formato legado de 32 clubes em 5 fases (compatibilidade com saves v1–v3)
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

  // 3. Supercopa Nacional (definida após encerramento da Série A e da Copa)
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
      scorer: SCORER_NAMES[Math.floor(Math.random() * SCORER_NAMES.length)]
    });
  }
  for (let i = 0; i < ag; i++) {
    events.push({
      side: 'away',
      min: 1 + Math.floor(Math.random() * 90),
      scorer: SCORER_NAMES[Math.floor(Math.random() * SCORER_NAMES.length)]
    });
  }
  events.sort((a, b) => a.min - b.min);
  return events;
}

/**
 * Disputa de pênaltis (5 cobranças com encerramento matemático antecipado + alternadas).
 */
export function simulatePenalties() {
  let ph = 0;
  let pa = 0;

  for (let i = 0; i < 5; i++) {
    const remH = 5 - i;
    const remA = 5 - i;
    if (Math.random() < ENGINE_CONFIG.penaltyRegularProb) ph++;
    if (ph > pa + remA || pa > ph + (remH - 1)) break;

    if (Math.random() < ENGINE_CONFIG.penaltyRegularProb) pa++;
    if (ph > pa + (remA - 1) || pa > ph + (remH - 1)) break;
  }

  while (ph === pa) {
    const scoredH = Math.random() < ENGINE_CONFIG.penaltySuddenDeathProb;
    const scoredA = Math.random() < ENGINE_CONFIG.penaltySuddenDeathProb;
    if (scoredH) ph++;
    if (scoredA) pa++;
  }

  return { ph, pa, winnerSide: ph > pa ? 'home' : 'away' };
}

/**
 * Simula uma única partida respeitando:
 * - Força atual e fase recente dos clubes sempre ativas.
 * - Mando de campo (+homeAdvantage e base 1.32 vs 1.15) desligado em campo neutro
 *   (Final da Copa e Supercopa usam 1.23 vs 1.23 totalmente simétrico).
 */
export function simulateMatchResult(homeClub, awayClub, isNeutral = false, isKnockout = false, homeLeague = null, awayLeague = null) {
  const formH = getClubFormBonus(homeClub.id, homeLeague);
  const formA = getClubFormBonus(awayClub.id, awayLeague || homeLeague);

  const effH = homeClub.str + formH + (isNeutral ? 0 : ENGINE_CONFIG.homeAdvantage);
  const effA = awayClub.str + formA;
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
      const pens = simulatePenalties();
      ph = pens.ph;
      pa = pens.pa;
      winnerId = pens.winnerSide === 'home' ? homeClub.id : awayClub.id;
    }
  }

  return { hg, ag, ph, pa, winnerId, events };
}

/**
 * Classificação ordenada pelos critérios oficiais: Pontos, Vitórias, SG, GP, Nome.
 */
export function getSortedStandings(league, clubs) {
  const clubMap = new Map();
  for (let i = 0; i < clubs.length; i++) {
    clubMap.set(clubs[i].id, clubs[i]);
  }
  return Object.values(league.table).sort((a, b) => {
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

  // Mantém apenas os últimos 8 jogos em form (motor usa últimos 5; reduz tamanho no localStorage)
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
 * Executa a data atual do calendário (liga, copa ou supercopa).
 * Aceita resultados pré-simulados (usado pelo Modo Ao Vivo) para manter 100% de fidelidade.
 */
export function executeCurrentDate(state, precomputedResults = null) {
  if (state.dateIndex >= state.calendar.length) return null;
  const dateObj = state.calendar[state.dateIndex];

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
          : simulateMatchResult(clubH, clubA, false, false, league, league);

        m.hg = res.hg;
        m.ag = res.ag;
        m.events = res.events;
        m.played = true;

        applyLeagueMatchToTable(state, league, m);

        if (league.div === 0 && Math.abs(m.hg - m.ag) >= 4) {
          const w = m.hg > m.ag ? clubH : clubA;
          const l = m.hg > m.ag ? clubA : clubH;
          pushHeadline(state, `Goleada na Série A! ${w.name} aplica ${Math.max(m.hg, m.ag)}x${Math.min(m.hg, m.ag)} sobre o ${l.name}.`, 'default');
        }

        resultsSummary.push({ div: league.div, match: m });
      });

      // Atualiza histórico de posição rodada a rodada
      const sorted = getSortedStandings(league, state.clubs);
      sorted.forEach((row, posIdx) => {
        league.table[row.clubId].posHistory.push(posIdx + 1);
      });

      // Manchetes da última rodada da liga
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
        : simulateMatchResult(clubH, clubA, m.isNeutral, true, leagueH, leagueA);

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

      if (m.hg > m.ag) checkBiggestWinRecord(state, m.homeId, m.awayId, m.hg, m.ag, `Copa (${stage.name})`);
      else if (m.ag > m.hg) checkBiggestWinRecord(state, m.awayId, m.homeId, m.ag, m.hg, `Copa (${stage.name})`);

      const winnerClub = getClubById(state, m.winnerId);
      const loserClub = m.winnerId === clubH.id ? clubA : clubH;
      winners.push(m.winnerId);

      // Zebra de copa (clube de 2+ divisões abaixo eliminando favorito)
      if (winnerClub.div - loserClub.div >= 2) {
        const divShort = divisions[winnerClub.div]?.shortName || 'D';
        pushHeadline(state, `⚡ ZEBRA NA COPA! ${winnerClub.name} (Série ${divShort}) elimina o ${loserClub.name}!`, 'red');
      }
    });

    if (sIdx < state.cup.stages.length - 1) {
      const nextStageIdx = sIdx + 1;
      const nextStageName = state.cup.stages[nextStageIdx].name;
      const nextMatches = [];

      // Regra exclusiva da Fase 3 (formato 80 clubes):
      // Os 16 vencedores da Fase 2 enfrentam os 16 remanescentes da Série A,
      // e os 16 remanescentes da Série A jogam EM CASA.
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
      : simulateMatchResult(clubH, clubA, true, true, leagueH, leagueA);

    sc.hg = res.hg;
    sc.ag = res.ag;
    sc.ph = res.ph;
    sc.pa = res.pa;
    sc.winnerId = res.winnerId;
    sc.events = res.events;
    sc.played = true;

    addStats(clubH.allTime, sc.hg, sc.ag);
    addStats(clubA.allTime, sc.ag, sc.hg);

    const winner = getClubById(state, sc.winnerId);
    pushHeadline(state, `🏆 ${winner.name} levanta a SUPERCOPA NACIONAL ${state.year}!`, 'gold');

    state.dateIndex += 1;
    return { type: 'supercup' };
  }

  return null;
}

/**
 * Simula todas as datas restantes da temporada atual sem avançar para o próximo ano.
 */
export function simulateRemainingSeason(state) {
  while (state.dateIndex < state.calendar.length) {
    executeCurrentDate(state);
  }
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

  // Salva posição anterior no Ranking Nacional antes do recálculo
  const prevRanking = getNationalRanking(state);
  prevRanking.forEach((c, idx) => {
    c.prevRankPos = idx + 1;
  });

  const standingsByDiv = state.leagues.map(lg => getSortedStandings(lg, state.clubs));
  const championsByDiv = [];
  const promotedIds = new Set();
  const relegatedIds = new Set();
  const championIds = new Set();

  // 1. Títulos de Liga, estatísticas de temporada e definição de acessos/rebaixamentos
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
        str: club.str,
        cup: state.cup.clubProgress[club.id] || cupFormat.stageNames[0]
      });

      // Atualiza pontos do Ranking Nacional (decaimento + pontuação da temporada)
      club.rankPoints = Math.round(
        club.rankPoints * ENGINE_CONFIG.rankDecayFactor +
        divCfg.rankDivBonus +
        row.pts * (4 - divIdx) * 1.4
      );
    });

    // Marca promovidos (exceto Série A)
    if (divIdx > 0 && divCfg.promoteCount > 0) {
      for (let i = 0; i < divCfg.promoteCount; i++) {
        if (sorted[i]) promotedIds.add(sorted[i].clubId);
      }
    }

    // Marca rebaixados (exceto última divisão)
    if (divIdx < divisions.length - 1 && divCfg.relegateCount > 0) {
      for (let i = sorted.length - divCfg.relegateCount; i < sorted.length; i++) {
        if (sorted[i]) relegatedIds.add(sorted[i].clubId);
      }
    }
  });

  // 2. Define qualificação da Copa para o próximo ano (formato 80 clubes):
  // - 16 remanescentes da Série A (1º ao 16º) entram na 3ª Fase jogando em casa.
  // - 4 recém-promovidos da Série B (1º ao 4º da Série B) entram na 1ª Fase.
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

  // 3. Títulos de Copa e Supercopa + bônus no Ranking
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

  // 4. Registra resumo anual no histórico global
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

  // 5. Aplica acessos e rebaixamentos simultaneamente
  for (const club of state.clubs) {
    if (promotedIds.has(club.id)) {
      club.div = Math.max(0, club.div - 1);
    } else if (relegatedIds.has(club.id)) {
      club.div = Math.min(divisions.length - 1, club.div + 1);
    }
  }

  // 6. Evolução de força entre temporadas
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
    club.str = Math.max(
      ENGINE_CONFIG.minStrength,
      Math.min(ENGINE_CONFIG.maxStrength, Math.round(nextStr))
    );
  }

  // 7. Inicia nova temporada
  state.year += 1;
  state.dateIndex = 0;
  state.headlines = [
    `Nova temporada ${state.year} aberta! ${serieAChamp.name} entra como atual campeão nacional.`
  ];
  initSeasonCompetitions(state);
}

/**
 * Simula múltiplas temporadas completas em sequência (botão +5 Temporadas).
 */
export function simulateMultipleSeasons(state, count = 5) {
  for (let i = 0; i < count; i++) {
    simulateRemainingSeason(state);
    advanceToNextSeason(state);
  }
}