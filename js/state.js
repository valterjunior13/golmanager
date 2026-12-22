/* ==========================================================================
   GESTÃO DO ESTADO (UNIVERSO, SAVES, VERSIONAMENTO E MIGRAÇÕES)
   ========================================================================== */

import {
  STORAGE_KEY,
  CURRENT_SAVE_VERSION,
  INITIAL_YEAR,
  DIVISIONS_CONFIG,
  INITIAL_CLUBS_DATA
} from './config.js';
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
 * Cria um universo limpo seguindo o contrato de estado em camadas.
 */
export function createNewUniverse() {
  const config = createDefaultConfigSnapshot();
  const clubs = INITIAL_CLUBS_DATA.map(c => ({
    // Camada 1: Identidade
    id: c.id,
    name: c.name,
    abbr: c.abbr,
    city: c.city,
    crest: { ...c.crest },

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

/**
 * Migra saves antigos (incluindo v0.1 sem saveVersion) para o contrato atual.
 */
export function migrateState(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const migrated = structuredClone(raw);
  const version = typeof migrated.saveVersion === 'number' ? migrated.saveVersion : 1;

  // Migração v1 (v0.1 monolítico) -> v2 (Sprint 0 modular)
  if (version < 2) {
    if (!migrated.config) {
      migrated.config = createDefaultConfigSnapshot();
    }

    if (Array.isArray(migrated.clubs)) {
      migrated.clubs = migrated.clubs.map(c => {
        const crest = c.crest
          ? { shape: c.crest.shape || 'shield', c1: c.crest.c1, c2: c.crest.c2, pat: c.crest.pat }
          : { shape: 'shield', c1: c.c1 || '#1e293b', c2: c.c2 || '#f8fafc', pat: c.pat || 'solid' };

        const club = { ...c, crest };
        delete club.c1;
        delete club.c2;
        delete club.pat;
        return club;
      });
    }

    if (!Array.isArray(migrated.calendar) || migrated.calendar.length === 0) {
      migrated.calendar = buildSeasonCalendar(migrated.config);
    }

    migrated.saveVersion = 2;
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
