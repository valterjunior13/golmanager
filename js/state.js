/* ==========================================================================
   GESTÃO DO ESTADO (UNIVERSO, SAVES, VERSIONAMENTO E MIGRAÇÕES)
   ========================================================================== */

import {
  STORAGE_KEY,
  CURRENT_SAVE_VERSION,
  INITIAL_YEAR,
  DIVISIONS_CONFIG,
  CUP_STAGE_NAMES,
  INITIAL_CLUBS_DATA
} from './config.js';
import { normalizeCrestConfig } from './crests.js';
import { buildSeasonCalendar, initSeasonCompetitions } from './engine.js';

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
 * Cria um universo limpo seguindo o contrato de estado em camadas (v3).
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
    leagues: null,
    cup: null,
    supercup: null,
    headlines: [`Bem-vindo ao GolManager! A temporada ${INITIAL_YEAR} está pronta para começar.`],
    history: [],
    records: {
      maxPoints: null,
      biggestWin: null
    }
  };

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
 * Migra saves antigos em cadeia (v0.1 -> v2 -> v3) sem corromper histórico.
 */
export function migrateState(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const migrated = structuredClone(raw);
  let version = typeof migrated.saveVersion === 'number' ? migrated.saveVersion : 1;

  // Migração v1 (v0.1 monolítico) -> v2 (Sprint 0 modular)
  if (version < 2) {
    if (!migrated.config) {
      migrated.config = createDefaultConfigSnapshot();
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
        const divCfg = migrated.config.divisions[lg.div ?? idx] || DIVISIONS_CONFIG[idx];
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
        const isFinal = sIdx === CUP_STAGE_NAMES.length - 1;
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
          name: (!Array.isArray(stg) && stg.name) ? stg.name : (CUP_STAGE_NAMES[sIdx] || `Fase ${sIdx + 1}`),
          matches
        };
      });

      const clubProgress = migrated.cup.clubProgress || {};
      if (Object.keys(clubProgress).length === 0 && Array.isArray(migrated.clubs)) {
        migrated.clubs.forEach(c => {
          clubProgress[c.id] = CUP_STAGE_NAMES[0];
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

    // 5. Histórico anual (champA/cupChamp -> serieA/cup)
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

    // 6. Recorde de maior goleada (homeId/awayId/hg/ag -> winnerId/loserId/gf/ga)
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
    const defaultClubMap = new Map(INITIAL_CLUBS_DATA.map(c => [c.id, c]));

    if (Array.isArray(migrated.clubs)) {
      migrated.clubs = migrated.clubs.map(c => {
        const ref = defaultClubMap.get(c.id);
        const hasV3Fields = c.crest && (c.crest.symbol !== undefined || c.crest.textMode !== undefined || c.crest.c3 !== undefined);

        // Se o clube pertence ao catálogo original e ainda tem o escudo básico v2, aplica a versão enriquecida
        const nextCrest = (!hasV3Fields && ref && ref.name === c.name)
          ? normalizeCrestConfig(ref.crest)
          : normalizeCrestConfig(c.crest);

        return { ...c, crest: nextCrest };
      });
    }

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

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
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