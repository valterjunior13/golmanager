/* ==========================================================================
   GESTÃO DO ESTADO (UNIVERSO, SAVES, VERSIONAMENTO, MIGRAÇÕES E QUOTA)
   ========================================================================== */

import {
  STORAGE_KEY,
  CURRENT_SAVE_VERSION,
  INITIAL_YEAR,
  DIVISIONS_CONFIG,
  LEGACY_CUP_STAGE_NAMES,
  INITIAL_CLUBS_DATA
} from './config.js';
import { normalizeCrestConfig } from './crests.js';
import {
  buildSeasonCalendar,
  initSeasonCompetitions,
  resolveSerieACupGroups
} from './engine.js';

export function createEmptyStats() {
  return {
    seasons: 0,
    j: 0,
    v: 0,
    e: 0,
    d: 0,
    gp: 0,
    gc: 0,
    bestDiv: DIVISIONS_CONFIG.length - 1,
    bestPos: DIVISIONS_CONFIG[DIVISIONS_CONFIG.length - 1].clubCount
  };
}

export function createDefaultConfigSnapshot() {
  return {
    divisions: DIVISIONS_CONFIG.map(d => ({ ...d })),
    hasCup: true,
    hasSupercup: true
  };
}

/**
 * Indica se o save atual pertence ao formato legado de 32 clubes (4x8).
 */
export function isLegacyUniverse(state) {
  return Boolean(state && Array.isArray(state.clubs) && state.clubs.length < 80);
}

/**
 * Cria um universo limpo de 80 clubes seguindo o contrato de estado em camadas (v4).
 */
export function createNewUniverse() {
  const config = createDefaultConfigSnapshot();
  const clubs = INITIAL_CLUBS_DATA.map(c => ({
    // Camada 1: Identidade
    id: c.id,
    name: c.name,
    abbr: c.abbr,
    city: c.city,
    crest: normalizeCrestConfig(c.crest),

    // Camada 2: Desempenho e Ranking
    div: c.div,
    str: c.str,
    baseStr: c.str,
    rankPoints: (DIVISIONS_CONFIG.length - 1 - c.div) * 180 + (c.str - 45) * 4,
    prevRankPos: c.id + 1,

    // Camada 3: Histórico e Troféus
    titles: { serieA: 0, serieB: 0, serieC: 0, serieD: 0, cup: 0, supercup: 0 },
    titleYears: { serieA: [], serieB: [], serieC: [], serieD: [], cup: [], supercup: [] },
    allTime: createEmptyStats(),
    serieAStats: createEmptyStats(),
    cupStats: createEmptyStats(),
    seasonHistory: []
  }));

  const newState = {
    saveVersion: CURRENT_SAVE_VERSION,
    year: INITIAL_YEAR,
    dateIndex: 0,
    followedClubId: null,
    config,
    calendar: [],
    clubs,
    cupQualification: null,
    leagues: null,
    cup: null,
    supercup: null,
    headlines: [`Bem-vindo ao GolManager! 80 clubes nas Séries A–D prontos para a temporada ${INITIAL_YEAR}.`],
    history: [],
    records: {
      maxPoints: null,
      biggestWin: null
    }
  };

  // Define a divisão inicial da Copa (16 maiores força/ranking da Série A na 3ª Fase, 4 menores na 1ª Fase)
  newState.cupQualification = resolveSerieACupGroups(newState);
  initSeasonCompetitions(newState);
  return newState;
}

function normalizeEvents(events) {
  if (!Array.isArray(events)) return [];
  return events.map(ev => ({
    ...ev,
    side: ev.side === 'H' ? 'home' : ev.side === 'A' ? 'away' : ev.side
  }));
}

/**
 * Compacta campos redundantes antes de serializar no localStorage (sem perder nenhum dado).
 */
function compactStateForStorage(state) {
  if (!state || typeof state !== 'object') return state;
  if (Array.isArray(state.headlines) && state.headlines.length > 14) {
    state.headlines.length = 14;
  }
  if (Array.isArray(state.leagues)) {
    for (const lg of state.leagues) {
      if (lg && lg.table) {
        const rows = Object.values(lg.table);
        for (const row of rows) {
          if (Array.isArray(row.form) && row.form.length > 8) {
            row.form = row.form.slice(-8);
          }
        }
      }
    }
  }
  return state;
}

/**
 * Calcula estatísticas de consumo do estado serializado no localStorage.
 */
export function getStateStorageStats(state) {
  try {
    const serialized = JSON.stringify(state);
    const bytes = serialized.length * 2; // UTF-16 no localStorage (estimativa conservadora)
    const jsonKB = Number((serialized.length / 1024).toFixed(1));
    const utf16KB = Number((bytes / 1024).toFixed(1));
    const pctOf5MB = Math.min(100, Number(((bytes / (5 * 1024 * 1024)) * 100).toFixed(1)));
    return { bytes, jsonKB, utf16KB, pctOf5MB };
  } catch (e) {
    return { bytes: 0, jsonKB: 0, utf16KB: 0, pctOf5MB: 0 };
  }
}

/**
 * Migra saves antigos em cadeia (v0.1 -> v2 -> v3 -> v4) sem corromper histórico.
 * Saves legados de 32 clubes são preservados integralmente (jogáveis no formato 4x8),
 * enquanto o usuário pode iniciar um novo universo de 80 clubes quando desejar.
 */
export function migrateState(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const migrated = structuredClone(raw);
  let version = typeof migrated.saveVersion === 'number' ? migrated.saveVersion : 1;

  // Migração v1 (v0.1 monolítico) -> v2 (Sprint 0 modular)
  if (version < 2) {
    if (!migrated.config) {
      migrated.config = {
        divisions: [
          { id: 0, key: 'serieA', name: 'Série A', shortName: 'A', clubCount: 8, promoteCount: 0, relegateCount: 2, targetStr: 80, rankDivBonus: 400 },
          { id: 1, key: 'serieB', name: 'Série B', shortName: 'B', clubCount: 8, promoteCount: 2, relegateCount: 2, targetStr: 71, rankDivBonus: 220 },
          { id: 2, key: 'serieC', name: 'Série C', shortName: 'C', clubCount: 8, promoteCount: 2, relegateCount: 2, targetStr: 62, rankDivBonus: 110 },
          { id: 3, key: 'serieD', name: 'Série D', shortName: 'D', clubCount: 8, promoteCount: 2, relegateCount: 0, targetStr: 53, rankDivBonus: 50 }
        ],
        hasCup: true,
        hasSupercup: true
      };
    }

    // 1. Clubes (identidade visual em crest + campos de histórico)
    if (Array.isArray(migrated.clubs)) {
      migrated.clubs = migrated.clubs.map(c => {
        const crest = c.crest
          ? { shape: c.crest.shape || 'shield', c1: c.crest.c1, c2: c.crest.c2, pat: c.crest.pat }
          : { shape: 'shield', c1: c.c1 || '#1e293b', c2: c.c2 || '#f8fafc', pat: c.pat || 'solid' };

        const seasonHistory = Array.isArray(c.seasonHistory)
          ? c.seasonHistory.map(h => ({
              ...h,
              str: h.str ?? c.str,
              cup: h.cup || '—'
            }))
          : [];

        const club = { ...c, crest, seasonHistory };
        delete club.c1;
        delete club.c2;
        delete club.pat;
        return club;
      });
    }

    // 2. Ligas (teamIds -> clubIds, standings -> table, p -> pts, roundPos -> posHistory)
    if (Array.isArray(migrated.leagues)) {
      migrated.leagues = migrated.leagues.map((lg, idx) => {
        const divCfg = migrated.config.divisions[lg.div ?? idx];
        const clubIds = Array.isArray(lg.clubIds) ? lg.clubIds : (lg.teamIds || []);

        let table = lg.table;
        if (!table && lg.standings) {
          table = {};
          Object.entries(lg.standings).forEach(([key, row]) => {
            const clubId = row.clubId ?? row.id ?? Number(key);
            table[clubId] = {
              clubId,
              j: row.j ?? 0,
              v: row.v ?? 0,
              e: row.e ?? 0,
              d: row.d ?? 0,
              gp: row.gp ?? 0,
              gc: row.gc ?? 0,
              pts: row.pts ?? row.p ?? 0,
              form: Array.isArray(row.form) ? row.form : [],
              posHistory: Array.isArray(row.posHistory) ? row.posHistory : (row.roundPos || [])
            };
          });
        }

        const rounds = Array.isArray(lg.rounds)
          ? lg.rounds.map(rnd =>
              rnd.map(m => ({
                ...m,
                events: normalizeEvents(m.events)
              }))
            )
          : [];

        return {
          div: lg.div ?? idx,
          name: lg.name || (divCfg ? divCfg.name : `Série ${idx + 1}`),
          clubIds,
          rounds,
          table: table || {}
        };
      });
    }

    // 3. Copa (stages: Array<Array> -> Array<{name, matches}>, penH/penA -> ph/pa)
    if (migrated.cup && Array.isArray(migrated.cup.stages)) {
      const stages = migrated.cup.stages.map((stg, sIdx) => {
        const rawMatches = Array.isArray(stg) ? stg : (stg.matches || []);
        const isFinal = sIdx === LEGACY_CUP_STAGE_NAMES.length - 1;
        const matches = rawMatches.map(m => ({
          homeId: m.homeId,
          awayId: m.awayId,
          isNeutral: m.isNeutral ?? isFinal,
          hg: m.hg ?? null,
          ag: m.ag ?? null,
          ph: m.ph ?? m.penH ?? null,
          pa: m.pa ?? m.penA ?? null,
          winnerId: m.winnerId ?? null,
          played: Boolean(m.played),
          events: normalizeEvents(m.events)
        }));
        return {
          name: (!Array.isArray(stg) && stg.name) ? stg.name : (LEGACY_CUP_STAGE_NAMES[sIdx] || `Fase ${sIdx + 1}`),
          matches
        };
      });

      const clubProgress = migrated.cup.clubProgress || {};
      if (Object.keys(clubProgress).length === 0 && Array.isArray(migrated.clubs)) {
        migrated.clubs.forEach(c => {
          clubProgress[c.id] = LEGACY_CUP_STAGE_NAMES[0];
        });
        stages.forEach(stg => {
          stg.matches.forEach(m => {
            if (m.homeId != null) clubProgress[m.homeId] = stg.name;
            if (m.awayId != null) clubProgress[m.awayId] = stg.name;
          });
        });
        if (migrated.cup.championId != null) clubProgress[migrated.cup.championId] = 'Campeão';
        if (migrated.cup.runnerUpId != null) clubProgress[migrated.cup.runnerUpId] = 'Vice-Campeão';
      }

      migrated.cup = {
        ...migrated.cup,
        stages,
        clubProgress
      };
    }

    // 4. Supercopa (penH/penA -> ph/pa, labels, isNeutral)
    if (migrated.supercup) {
      const sc = migrated.supercup;
      migrated.supercup = {
        homeId: sc.homeId ?? null,
        awayId: sc.awayId ?? null,
        homeLabel: sc.homeLabel || 'Campeão Série A',
        awayLabel: sc.awayLabel || 'Campeão da Copa',
        isNeutral: true,
        hg: sc.hg ?? null,
        ag: sc.ag ?? null,
        ph: sc.ph ?? sc.penH ?? null,
        pa: sc.pa ?? sc.penA ?? null,
        winnerId: sc.winnerId ?? null,
        played: Boolean(sc.played),
        events: normalizeEvents(sc.events)
      };
    }

    // 5. Histórico anual
    if (Array.isArray(migrated.history)) {
      migrated.history = migrated.history.map(h => ({
        year: h.year,
        serieA: h.serieA ?? h.champA ?? null,
        serieARunnerUp: h.serieARunnerUp ?? h.viceA ?? null,
        serieB: h.serieB ?? h.champB ?? null,
        serieC: h.serieC ?? h.champC ?? null,
        serieD: h.serieD ?? h.champD ?? null,
        cup: h.cup ?? h.cupChamp ?? null,
        cupRunnerUp: h.cupRunnerUp ?? h.cupVice ?? null,
        supercup: h.supercup ?? h.supercupChamp ?? null,
        promoted: Array.isArray(h.promoted) ? h.promoted.map(p => (typeof p === 'object' ? p.id : p)) : [],
        relegated: Array.isArray(h.relegated) ? h.relegated.map(r => (typeof r === 'object' ? r.id : r)) : []
      }));
    }

    // 6. Recorde de maior goleada
    if (migrated.records && migrated.records.biggestWin) {
      const bw = migrated.records.biggestWin;
      if (bw.winnerId == null && bw.homeId != null && bw.awayId != null) {
        const homeWon = (bw.hg ?? 0) >= (bw.ag ?? 0);
        migrated.records.biggestWin = {
          winnerId: homeWon ? bw.homeId : bw.awayId,
          loserId: homeWon ? bw.awayId : bw.homeId,
          gf: homeWon ? bw.hg : bw.ag,
          ga: homeWon ? bw.ag : bw.hg,
          diff: bw.diff ?? Math.abs((bw.hg ?? 0) - (bw.ag ?? 0)),
          year: bw.year,
          comp: bw.comp
        };
      }
    }

    // 7. Calendário dinâmico
    if (!Array.isArray(migrated.calendar) || migrated.calendar.length === 0) {
      migrated.calendar = buildSeasonCalendar(migrated.config);
    }

    version = 2;
    migrated.saveVersion = 2;
  }

  // Migração v2 -> v3 (Sprint 2: motor de escudos evoluído com 3 cores, formatos, símbolos e textMode)
  if (version < 3) {
    const defaultByName = new Map(INITIAL_CLUBS_DATA.map(c => [c.name, c]));

    if (Array.isArray(migrated.clubs)) {
      migrated.clubs = migrated.clubs.map(c => {
        const ref = defaultByName.get(c.name);
        const hasV3Fields = c.crest && (c.crest.symbol !== undefined || c.crest.textMode !== undefined || c.crest.c3 !== undefined);

        const nextCrest = (!hasV3Fields && ref)
          ? normalizeCrestConfig(ref.crest)
          : normalizeCrestConfig(c.crest);

        return { ...c, crest: nextCrest };
      });
    }

    version = 3;
    migrated.saveVersion = 3;
  }

  // Migração v3 -> v4 (Sprint 3: contrato de qualificação da Copa de 80 clubes + compactação)
  if (version < 4) {
    const is80 = Array.isArray(migrated.clubs) && migrated.clubs.length === 80;
    if (is80) {
      migrated.cupQualification = migrated.cupQualification || resolveSerieACupGroups(migrated);
      if (migrated.cup) {
        migrated.cup.format = migrated.cup.format || '80-7';
        migrated.cup.seededSerieAIds = Array.isArray(migrated.cup.seededSerieAIds)
          ? migrated.cup.seededSerieAIds
          : [...migrated.cupQualification.serieASeededIds];
        migrated.cup.promotedSerieAIds = Array.isArray(migrated.cup.promotedSerieAIds)
          ? migrated.cup.promotedSerieAIds
          : [...migrated.cupQualification.serieAPromotedIds];
      }
    } else {
      // Save legado de 32 clubes permanece 100% jogável em seu formato original
      migrated.cupQualification = null;
      if (migrated.cup) {
        migrated.cup.format = migrated.cup.format || '32-5';
        migrated.cup.seededSerieAIds = migrated.cup.seededSerieAIds || [];
        migrated.cup.promotedSerieAIds = migrated.cup.promotedSerieAIds || [];
      }
    }

    compactStateForStorage(migrated);
    migrated.saveVersion = CURRENT_SAVE_VERSION;
  }

  return migrated;
}

export function isValidStateShape(st) {
  if (!st || typeof st !== 'object') return false;
  if (!Array.isArray(st.clubs) || st.clubs.length === 0) return false;
  if (!Array.isArray(st.leagues) || st.leagues.length === 0) return false;
  if (!st.cup || !Array.isArray(st.cup.stages)) return false;
  if (!st.supercup || !Array.isArray(st.calendar)) return false;
  return true;
}

/**
 * Salva o estado no localStorage com compactação e detecção de QuotaExceededError.
 */
export function saveState(state) {
  try {
    compactStateForStorage(state);
    const payload = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, payload);
    return { ok: true, quotaExceeded: false, jsonKB: Number((payload.length / 1024).toFixed(1)) };
  } catch (e) {
    const quotaExceeded = Boolean(
      e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22)
    );
    return { ok: false, quotaExceeded, error: e?.message || 'Erro ao gravar localStorage.' };
  }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const migrated = migrateState(parsed);
      if (isValidStateShape(migrated)) {
        if (parsed.saveVersion !== migrated.saveVersion) {
          saveState(migrated);
        }
        return migrated;
      }
    }
  } catch (e) {
    // Fallback para universo novo se o storage estiver corrompido
  }
  return createNewUniverse();
}

export function parseImportedSave(jsonText) {
  const parsed = JSON.parse(jsonText);
  const migrated = migrateState(parsed);
  if (!isValidStateShape(migrated)) {
    throw new Error('Estrutura de save inválida.');
  }
  return migrated;
}