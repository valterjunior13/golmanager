/* ==========================================================================
   GESTÃO DO ESTADO (UNIVERSO, SAVES, VERSIONAMENTO & PACKS)
   ========================================================================== */

import {
  STORAGE_KEY,
  OLD_FULL_STORAGE_KEY,
  CURRENT_SAVE_VERSION,
  INITIAL_YEAR,
  DIVISIONS_CONFIG,
  LEGACY_CUP_STAGE_NAMES,
  INITIAL_CLUBS_DATA
} from './config.js';
import { normalizeCrestConfig } from './crests.js';
import { normalizeClubKits } from './kits.js';
import { sanitizeCustomSvg } from './svg-utils.js';
import {
  buildSeasonCalendar,
  initSeasonCompetitions,
  resolveSerieACupGroups,
  skipWeeksWithoutGames
} from './engine.js';
import { pickTransfers } from './club-market.js';
import { addMissingFinance, pickFinance } from './finance.js';
import { pickMeetings } from './head-to-head.js';
import { pickReports, startReports } from './match-report.js';
import { pickRivalries, startRivalries } from './rivals.js';
import { changeClubNature, createAttributes, normalizeAttributes, pickClubNature, pickStartTactic, pickTacticUse, setClubStrength } from './attributes.js';

export const UNREADABLE_SAVE_KEY = 'golmanager_save_danificado_v1';
let unreadableSaveDetected = false;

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
 * Sanitiza um objeto crest completo (incluindo re-sanitização segura de customSvg).
 */
export function sanitizeCrestObject(rawCrest) {
  const norm = normalizeCrestConfig(rawCrest);
  if (rawCrest && typeof rawCrest.customSvg === 'string' && rawCrest.customSvg.trim()) {
    const res = sanitizeCustomSvg(rawCrest.customSvg);
    if (res.ok && res.svg) {
      norm.customSvg = res.svg;
    } else {
      delete norm.customSvg;
    }
  } else {
    delete norm.customSvg;
  }
  return norm;
}

/** { kits } com as camisas editadas e validadas, ou {} se o clube usa as tiradas do escudo. */
function pickClubKits(raw) {
  const kits = normalizeClubKits(raw?.kits);
  return kits ? { kits } : {};
}

/**
 * Normaliza e sanitiza os dados de entrada de um clube (Editor ou JSON externo).
 */
export function sanitizeClubPayload(raw, fallbackId = 0) {
  const div = Number.isInteger(Number(raw?.div)) && Number(raw.div) >= 0 && Number(raw.div) <= 3
    ? Number(raw.div)
    : 3;
  const str = Number.isFinite(Number(raw?.str))
    ? Math.max(44, Math.min(92, Math.round(Number(raw.str))))
    : 65;

  const cleanAbbr = String(raw?.abbr || `C${String(fallbackId + 1).padStart(2, '0')}`)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4) || 'CLB';

  return {
    id: Number.isInteger(raw?.id) ? raw.id : fallbackId,
    name: String(raw?.name || `Clube ${fallbackId + 1}`).trim().slice(0, 36) || `Clube ${fallbackId + 1}`,
    abbr: cleanAbbr,
    city: String(raw?.city || 'Brasil/BR').trim().slice(0, 32) || 'Brasil/BR',
    div,
    str,
    crest: sanitizeCrestObject(raw?.crest || raw),
    ...pickClubNature(raw),
    ...pickClubKits(raw)
  };
}

function ensureUniqueAbbrInList(desiredAbbr, existingClubs, ignoreId = -1) {
  const used = new Set(
    existingClubs
      .filter(c => c.id !== ignoreId)
      .map(c => (c.abbr || '').toUpperCase())
  );
  const base = (desiredAbbr || 'CLB').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'CLB';
  if (!used.has(base)) return base;

  const prefix = base.slice(0, 3);
  for (let i = 1; i <= 9; i++) {
    const cand = `${prefix}${i}`.slice(0, 4);
    if (!used.has(cand)) return cand;
  }
  for (let i = 10; i <= 99; i++) {
    const cand = `${base.slice(0, 2)}${i}`;
    if (!used.has(cand)) return cand;
  }
  return base;
}

/**
 * Cria um universo limpo de 80 clubes seguindo o contrato de estado em camadas (v8).
 * Aceita opcionalmente um catálogo customizado de 80 clubes (20 por divisão).
 */
export function createNewUniverse(customClubsData = null, options = {}) {
  const config = createDefaultConfigSnapshot();
  const sourceList = Array.isArray(customClubsData) && customClubsData.length === 80
    ? customClubsData
    : INITIAL_CLUBS_DATA;

  const clubs = sourceList.map((raw, idx) => {
    const c = sanitizeClubPayload(raw, idx);
    return {
      // Camada 1: Identidade
      id: idx,
      name: c.name,
      abbr: c.abbr,
      city: c.city,
      crest: c.crest,
      ...pickClubKits(c),

      // Camada 2: Desempenho e Ranking
      div: c.div,
      str: c.str,
      baseStr: c.str,
      ...pickClubNature(c),
      attrs: createAttributes({ ...c, id: idx }),
      rankPoints: (DIVISIONS_CONFIG.length - 1 - c.div) * 180 + (c.str - 45) * 4,
      prevRankPos: idx + 1,

      // Camada 3: Histórico e Troféus
      titles: { serieA: 0, serieB: 0, serieC: 0, serieD: 0, cup: 0, supercup: 0 },
      titleYears: { serieA: [], serieB: [], serieC: [], serieD: [], cup: [], supercup: [] },
      allTime: createEmptyStats(),
      serieAStats: createEmptyStats(),
      cupStats: createEmptyStats(),
      seasonHistory: []
    };
  });

  const newState = {
    saveVersion: CURRENT_SAVE_VERSION,
    year: INITIAL_YEAR,
    dateIndex: 0,
    followedClubId: null,
    needsClubSelection: options.needsClubSelection !== undefined ? Boolean(options.needsClubSelection) : true,
    config,
    calendar: [],
    clubs,
    cupQualification: null,
    leagues: null,
    cup: null,
    supercup: null,
    transfers: null,
    gazette: null,
    gazetteStories: { current: null, log: [] },
    headlines: [`Bem-vindo ao GolManager! 80 clubes nas Séries A–D prontos para a temporada ${INITIAL_YEAR}.`],
    history: [],
    records: {
      maxPoints: null,
      biggestWin: null
    },
    rivalries: [],
    meetings: [],
    reports: []
  };

  newState.cupQualification = resolveSerieACupGroups(newState);
  initSeasonCompetitions(newState);
  startRivalries(newState);
  return newState;
}

/**
 * Cria um novo universo de 80 clubes substituindo um slot específico pelo clube customizado.
 * Mantém exatamente 20 clubes por divisão (o clube assume a divisão do slot escolhido).
 */
export function createUniverseWithCustomClub(clubPayload, targetSlotId, baseCatalog = null) {
  const base = Array.isArray(baseCatalog) && baseCatalog.length === 80
    ? baseCatalog.map((c, idx) => sanitizeClubPayload(c, idx))
    : INITIAL_CLUBS_DATA.map((c, idx) => sanitizeClubPayload(c, idx));

  const slotIndex = base.findIndex(c => c.id === targetSlotId);
  const resolvedIdx = slotIndex >= 0 ? slotIndex : 0;
  const targetSlot = base[resolvedIdx];

  const cleanClub = sanitizeClubPayload(clubPayload, resolvedIdx);
  const uniqueAbbr = ensureUniqueAbbrInList(cleanClub.abbr, base, targetSlot.id);

  base[resolvedIdx] = {
    ...cleanClub,
    id: resolvedIdx,
    div: targetSlot.div,
    abbr: uniqueAbbr
  };

  const state = createNewUniverse(base, { needsClubSelection: true });
  return {
    state,
    injectedClubId: resolvedIdx,
    adjustedAbbr: uniqueAbbr !== cleanClub.abbr ? uniqueAbbr : null
  };
}

/**
 * Atualiza a identidade (nome, sigla, cidade, escudo e camisas) de um clube dentro de um save já
 * existente, preservando o ID interno, tabelas, calendário e histórico. A força só muda
 * se options.newStrength for um número. O estilo vai junto, se o clube o trouxer.
 */
export function injectClubIntoExistingState(state, clubPayload, targetClubId, options = {}) {
  if (!state || !Array.isArray(state.clubs)) {
    return { ok: false, error: 'Estado do jogo inválido.' };
  }
  const target = state.clubs.find(c => c.id === Number(targetClubId));
  if (!target) {
    return { ok: false, error: 'Clube alvo não encontrado no save atual.' };
  }

  const hasNewStrength = Number.isFinite(options.newStrength);
  const clean = sanitizeClubPayload(hasNewStrength ? { ...clubPayload, str: options.newStrength } : clubPayload, target.id);
  const uniqueAbbr = ensureUniqueAbbrInList(clean.abbr, state.clubs, target.id);

  target.name = clean.name;
  target.abbr = uniqueAbbr;
  target.city = clean.city;
  target.crest = clean.crest;
  if (clean.kits) target.kits = clean.kits;
  else delete target.kits;

  if (hasNewStrength) {
    setClubStrength(target, clean.str);
    target.baseStr = clean.str;
  }
  if (clean.nature) changeClubNature(target, clean.nature);

  return {
    ok: true,
    club: target,
    adjustedAbbr: uniqueAbbr !== clean.abbr ? uniqueAbbr : null
  };
}

/**
 * Valida um Pack de Liga de 80 clubes (20 por divisão A–D) antes de criar um universo.
 */
export function validateLeaguePack80(rawClubs) {
  if (!Array.isArray(rawClubs)) {
    return { ok: false, errors: ['Arquivo não contém uma lista de clubes.'], normalizedClubs: [] };
  }

  const errors = [];
  if (rawClubs.length !== 80) {
    errors.push(`O pack precisa ter exatamente 80 clubes (encontrados: ${rawClubs.length}).`);
  }

  const divCounts = [0, 0, 0, 0];
  const normalized = rawClubs.map((raw, idx) => {
    const c = sanitizeClubPayload(raw, idx);
    divCounts[c.div] += 1;
    return c;
  });

  divCounts.forEach((count, idx) => {
    if (count !== 20) {
      errors.push(`${DIVISIONS_CONFIG[idx].name} tem ${count} clube(s) (necessário: 20).`);
    }
  });

  if (errors.length > 0) {
    return { ok: false, errors, normalizedClubs: [] };
  }

  normalized.sort((a, b) =>
    a.div !== b.div ? a.div - b.div : b.str - a.str || a.name.localeCompare(b.name, 'pt-BR')
  );

  const usedAbbrs = new Set();
  const finalClubs = normalized.map((c, idx) => {
    let abbr = c.abbr;
    if (usedAbbrs.has(abbr)) {
      const prefix = abbr.slice(0, 3);
      for (let n = 1; n <= 99; n++) {
        const cand = `${prefix.slice(0, n >= 10 ? 2 : 3)}${n}`;
        if (!usedAbbrs.has(cand)) {
          abbr = cand;
          break;
        }
      }
    }
    usedAbbrs.add(abbr);
    return { ...c, id: idx, abbr };
  });

  return { ok: true, errors: [], normalizedClubs: finalClubs };
}

export function buildSingleClubExport(club) {
  const clean = sanitizeClubPayload(club, club?.id ?? 0);
  return {
    type: 'golmanager_club',
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    club: {
      name: clean.name,
      abbr: clean.abbr,
      city: clean.city,
      div: clean.div,
      str: clean.str,
      crest: clean.crest,
      ...pickClubNature(clean),
      ...pickClubKits(clean)
    }
  };
}

export function buildLeaguePackExport(clubsList) {
  const list = Array.isArray(clubsList) ? clubsList.map((c, idx) => sanitizeClubPayload(c, idx)) : [];
  return {
    type: 'golmanager_league_pack',
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    count: list.length,
    clubs: list
  };
}

// Campos escapados em toda a interface ou que têm sanitização própria (customSvg)
const MARKUP_SAFE_KEYS = new Set(['name', 'abbr', 'city', 'customSvg']);

/**
 * Remove marcação HTML dos textos de um save vindo de fora (rótulos do
 * calendário, nomes de fases, manchetes), que a interface insere como HTML.
 */
function stripExternalMarkup(node) {
  for (const key of Object.keys(node)) {
    const value = node[key];
    if (typeof value === 'string') {
      if (!MARKUP_SAFE_KEYS.has(key) || (key === 'name' && !('abbr' in node))) {
        node[key] = value.replace(/[<>]/g, '');
      }
    } else if (value && typeof value === 'object') {
      stripExternalMarkup(value);
    }
  }
}

/** Valida, limpa e migra um save importado de arquivo. */
function migrateExternalSave(parsed) {
  if (parsed && typeof parsed === 'object') stripExternalMarkup(parsed);
  const migrated = migrateState(parsed);
  const idsOk = isValidStateShape(migrated) &&
    Number.isInteger(migrated.year) &&
    migrated.clubs.every(c => Number.isInteger(c.id) && Number.isFinite(c.str) && Number.isInteger(c.div));
  if (!idsOk) throw new Error('Estrutura de save inválida.');
  return migrated;
}

/**
 * Identifica automaticamente se um JSON importado é Clube Único, Pack de Liga ou Save Completo.
 */
export function parseClubOrPackJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('JSON inválido.');
  }

  if (Array.isArray(parsed.leagues) && parsed.cup && Array.isArray(parsed.calendar)) {
    return { kind: 'save', state: migrateExternalSave(parsed) };
  }

  if (parsed.type === 'golmanager_club' && parsed.club) {
    return { kind: 'club', club: sanitizeClubPayload(parsed.club, 0) };
  }

  if (parsed.type === 'golmanager_league_pack' && Array.isArray(parsed.clubs)) {
    return { kind: 'pack', clubs: parsed.clubs.map((c, idx) => sanitizeClubPayload(c, idx)) };
  }

  if (Array.isArray(parsed) && parsed.length > 0) {
    if (parsed.length === 1) {
      return { kind: 'club', club: sanitizeClubPayload(parsed[0], 0) };
    }
    return { kind: 'pack', clubs: parsed.map((c, idx) => sanitizeClubPayload(c, idx)) };
  }

  if (parsed.name && (parsed.crest || parsed.c1)) {
    return { kind: 'club', club: sanitizeClubPayload(parsed, 0) };
  }

  throw new Error('Formato JSON não reconhecido (esperado Clube Único ou Pack de Liga).');
}

function normalizeEvents(events) {
  if (!Array.isArray(events)) return [];
  return events.map(ev => ({
    ...ev,
    side: ev.side === 'H' ? 'home' : ev.side === 'A' ? 'away' : ev.side
  }));
}

/**
 * Compacta campos redundantes antes de serializar no localStorage (sem perder dados).
 * O log detalhado da Tela de Partida fica apenas em memória; apenas state.gazette
 * (~1 KB) é persistido.
 */
function compactStateForStorage(state) {
  if (!state || typeof state !== 'object') return state;
  if (Array.isArray(state.headlines) && state.headlines.length > 14) {
    state.headlines.length = 14;
  }
  if (state.gazette && Array.isArray(state.gazette.stories) && state.gazette.stories.length > 4) {
    state.gazette.stories.length = 4;
  }
  if (Array.isArray(state.clubs)) {
    for (const c of state.clubs) {
      if (c && c.crest && !c.crest.customSvg) {
        delete c.crest.customSvg;
      }
    }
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
    const bytes = serialized.length * 2;
    const jsonKB = Number((serialized.length / 1024).toFixed(1));
    const utf16KB = Number((bytes / 1024).toFixed(1));
    const pctOf5MB = Math.min(100, Number(((bytes / (5 * 1024 * 1024)) * 100).toFixed(1)));
    return { bytes, jsonKB, utf16KB, pctOf5MB };
  } catch (e) {
    return { bytes: 0, jsonKB: 0, utf16KB: 0, pctOf5MB: 0 };
  }
}

/** Rivalidades, confronto direto e súmulas do save; o que faltar é montado com o que ele guarda. */
function restoreMemory(state) {
  const { rivalries, reports, clubs } = state;
  state.meetings = pickMeetings(state.meetings);
  state.rivalries = pickRivalries(rivalries, clubs);
  if (!state.rivalries) startRivalries(state);
  state.reports = pickReports(reports, clubs);
  if (!state.reports) startReports(state);
}

/**
 * Migra saves antigos em cadeia (v0.1 -> v2 -> v3 -> v4 -> v5 -> v6 -> v7 -> v8) sem corromper histórico.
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

    if (!Array.isArray(migrated.calendar) || migrated.calendar.length === 0) {
      migrated.calendar = buildSeasonCalendar(migrated.config);
    }

    version = 2;
    migrated.saveVersion = 2;
  }

  // Migração v2 -> v3 (Sprint 2: motor de escudos evoluído)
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

  // Migração v3 -> v4 (Sprint 3: qualificação da Copa de 80 clubes + compactação)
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
      migrated.cupQualification = null;
      if (migrated.cup) {
        migrated.cup.format = migrated.cup.format || '32-5';
        migrated.cup.seededSerieAIds = migrated.cup.seededSerieAIds || [];
        migrated.cup.promotedSerieAIds = migrated.cup.promotedSerieAIds || [];
      }
    }

    version = 4;
    migrated.saveVersion = 4;
  }

  // Migração v4 -> v5 (Sprint 4: suporte híbrido a customSvg sanitizado + flag de seleção inicial)
  if (version < 5) {
    if (Array.isArray(migrated.clubs)) {
      migrated.clubs = migrated.clubs.map(c => ({
        ...c,
        crest: sanitizeCrestObject(c.crest)
      }));
    }
    if (migrated.needsClubSelection === undefined) {
      migrated.needsClubSelection = false;
    }

    version = 5;
    migrated.saveVersion = 5;
  }

  // Migração v5 -> v6 (Sprint 5: Gazeta do Gol / Jogada! compacta no estado)
  if (version < 6) {
    if (migrated.gazette === undefined) {
      migrated.gazette = null;
    }
    version = 6;
    migrated.saveVersion = 6;
  }

  // Migração v6 -> v7 (Sprint 8 — v1.0: Modo Carreira — Diretoria, Eventos, Cartas e Mercado)
  if (version < 7) {
    // Nada a converter: a carreira saiu na v22
    version = 7;
    migrated.saveVersion = 7;
  }

  // Migração v7 -> v8 (Sprint 13.3 — v1.6.2: camisas editadas em club.kits, opcional)
  if (version < 8) {
    // Nada a converter: sem club.kits, as camisas saem do escudo
    version = 8;
    migrated.saveVersion = 8;
  }

  // Migração v8 -> v9 (Sprint 14.1 — v1.7.0: calendário de 52 semanas, com semanas sem jogo)
  if (version < 9) {
    // A temporada em andamento termina com as 46 datas dela; a próxima já nasce com 52 semanas
    version = 9;
    migrated.saveVersion = 9;
  }

  // Migração v9 -> v10 (Sprint 14.2a — v1.8.0: escolha de carta em career.cardChoice)
  if (version < 10) {
    // Nada a converter: a carreira saiu na v22
    version = 10;
    migrated.saveVersion = 10;
  }

  // Migração v10 -> v11 (Sprint 14.2b — v1.9.0: novelas e surpresas em career.storyPlan, story e storyLog)
  if (version < 11) {
    // Nada a converter: a carreira saiu na v22
    version = 11;
    migrated.saveVersion = 11;
  }

  // Migração v11 -> v12 (v1.10.0: modo Só Futebol em state.pureMode)
  if (version < 12) {
    // Nada a converter: os modos saíram na v22
    version = 12;
    migrated.saveVersion = 12;
  }

  // Migração v12 -> v13 (Sprint 14.3 — v1.12.0: metas extras em career.goals e pedido em career.yearRequest)
  if (version < 13) {
    // Nada a converter: a carreira saiu na v22
    version = 13;
    migrated.saveVersion = 13;
  }

  // Migração v13 -> v14 (Sprint 14.4 — v1.13.0: livro-caixa por mês, preço do ingresso e público)
  if (version < 14) {
    // Nada a converter: a carreira saiu na v22
    version = 14;
    migrated.saveVersion = 14;
  }

  // Migração v14 -> v15 (Sprint 14.5 — v1.14.0: bolso e equipamento de transmissão do técnico)
  if (version < 15) {
    // Nada a converter: desde a v22, a TV é uma preferência (js/prefs.js)
    version = 15;
    migrated.saveVersion = 15;
  }

  // Migração v15 -> v16 (v1.15.1: o Rádio saiu, e a transmissão passou de quatro para cinco TVs)
  if (version < 16) {
    // Nada a converter: desde a v22, a TV é uma preferência (js/prefs.js)
    version = 16;
    migrated.saveVersion = 16;
  }

  // Migração v16 -> v17 (Sprint 15.3 — v1.18.0: entrevistas e cartas já vistas, em gazette.tunnel)
  if (version < 17) {
    // Nada a converter: a próxima edição do jornal já sai com a escolha dela
    version = 17;
    migrated.saveVersion = 17;
  }

  // Migração v17 -> v18 (Sprint 15.4 — v1.19.0: história em andamento e histórias já vistas)
  if (version < 18) {
    migrated.gazetteStories = { current: null, log: [] };
    version = 18;
    migrated.saveVersion = 18;
  }

  // Migração v18 -> v19 (Sprint 20.1 — v1.38.0: cinco atributos por clube, com média igual à força)
  if (version < 19) {
    // Nada a converter aqui: normalizeAttributes, logo abaixo, dá a cada clube os atributos do estilo dele
    version = 19;
    migrated.saveVersion = 19;
  }

  // Migração v19 -> v20 (Sprint 20.2 — v1.39.0: posturas que o jogador usa em cada clube, em tacticUse)
  if (version < 20) {
    // Nada a converter: o campo aparece no primeiro jogo ao vivo
    version = 20;
    migrated.saveVersion = 20;
  }

  // Migração v20 -> v21 (Sprint 20.3 — v1.40.0: estilo escolhido no Editor, em nature)
  if (version < 21) {
    // Nada a converter: clube sem o campo segue com o estilo do id dele
    version = 21;
    migrated.saveVersion = 21;
  }

  // Migração v21 -> v22 (Sprint 22.1 — v1.42.0: um jogo só, sem os modos Completo e Só Futebol)
  if (version < 22) {
    delete migrated.career;
    delete migrated.pureMode;
    version = 22;
    migrated.saveVersion = 22;
  }

  // Migração v22 -> v23 (Sprint 24.1 — v1.49.0: dinheiro dos clubes que o jogador comanda, em finance)
  if (version < 23) {
    // Nada a converter: o clube começa com o caixa inicial da série na próxima data
    version = 23;
    migrated.saveVersion = 23;
  }

  // Migração v23 -> v24 (Sprint 24.2 — v1.50.0: negócios do mercado, em finance.deals)
  if (version < 24) {
    // Nada a converter: pickFinance, logo abaixo, começa a lista vazia
    version = 24;
    migrated.saveVersion = 24;
  }

  // Migração v24 -> v25 (Sprint 24.3 — v1.51.0: negócios dos clubes do computador, em transfers)
  if (version < 25) {
    // Nada a converter: a próxima janela que abrir já traz os negócios dela
    version = 25;
    migrated.saveVersion = 25;
  }

  // Migração v25 -> v26 (Sprint 24.4 — v1.52.0: obras e ingresso, em finance.works e finance.ticket)
  if (version < 26) {
    // Nada a converter: pickFinance, logo abaixo, começa sem obra e com o ingresso normal
    version = 26;
    migrated.saveVersion = 26;
  }

  // Migração v26 -> v27 (Sprint 24.5 — v1.53.0: quem assume um clube encontra o estádio que ele já tem)
  if (version < 27) {
    // O clube comandado antes disso segue com as obras que fez
    addMissingFinance(migrated.clubs?.find(({ id }) => id === migrated.followedClubId));
    version = 27;
    migrated.saveVersion = 27;
  }

  // Migração v27 -> v28 (Sprint 25.3 — v1.56.0: postura de saída do clube, em startTactic, opcional)
  if (version < 28) {
    version = 28;
    migrated.saveVersion = 28;
  }

  // Migração v28 -> v29 (Sprint 26.1 — v1.57.0: rivalidades, confronto direto e súmulas, em rivalries, meetings e reports)
  if (version < 29) {
    // O retrospecto começa pelo ano em curso: os jogos dos anos anteriores não ficavam no save
    version = 29;
    migrated.saveVersion = 29;
  }

  // Migração v29 -> v30 (Sprint 27.2 — v1.60.0: fim do rival escolhido pelo jogador; rivalId sai dos clubes, logo abaixo)
  if (version < 30) {
    version = 30;
    migrated.saveVersion = CURRENT_SAVE_VERSION;
  }

  // Defesa em profundidade: re-sanitiza customSvg e camisas e normaliza atributos em qualquer importação
  if (Array.isArray(migrated.clubs) && migrated.clubs.length > 0) {
    migrated.clubs = migrated.clubs.map(({ kits, tacticUse, startTactic, nature, finance, rivalId, ...c }) => ({
      ...c,
      ...pickFinance({ finance }),
      ...pickClubNature({ nature }),
      attrs: normalizeAttributes({ ...c, ...pickClubNature({ nature }) }),
      ...pickTacticUse({ tacticUse }),
      ...pickStartTactic({ startTactic }),
      crest: sanitizeCrestObject(c.crest),
      ...pickClubKits({ kits })
    }));
    migrated.transfers = pickTransfers(migrated.transfers, migrated.clubs);
    restoreMemory(migrated);
    skipWeeksWithoutGames(migrated);
  }

  compactStateForStorage(migrated);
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

/** Salva o estado, com compactação e detecção de QuotaExceededError. */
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

/**
 * Guarda o texto original de um save que não pôde ser aberto, antes que o
 * autosave do universo novo grave por cima dele.
 */
function backupUnreadableSave(raw) {
  unreadableSaveDetected = true;
  try {
    localStorage.setItem(UNREADABLE_SAVE_KEY, raw);
  } catch (e) {
    console.warn('[GolManager] Sem espaço para guardar a cópia do save danificado.', e);
  }
}

/** Informa (uma única vez) se o último loadState() encontrou um save ilegível. */
export function consumeUnreadableSaveFlag() {
  const detected = unreadableSaveDetected;
  unreadableSaveDetected = false;
  return detected;
}

/** O save do jogo ou, sem ele, o do antigo modo Completo, que segue sem a carreira. */
const readSavedText = () => localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(OLD_FULL_STORAGE_KEY);

/** O campeonato guardado, ou null se não houver nenhum que abra. */
export function loadExistingStateOrNull() {
  try {
    const raw = readSavedText();
    const migrated = raw && migrateState(JSON.parse(raw));
    return migrated && isValidStateShape(migrated) ? migrated : null;
  } catch (e) {
    return null;
  }
}

export function loadState() {
  let raw = null;
  try {
    raw = readSavedText();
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
  if (raw) backupUnreadableSave(raw);
  return createNewUniverse();
}

export function parseImportedSave(jsonText) {
  return migrateExternalSave(JSON.parse(jsonText));
}