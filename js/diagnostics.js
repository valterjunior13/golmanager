/* ==========================================================================
   SUÍTE DE VALIDAÇÃO AUTOMÁTICA DO MOTOR, TÁTICAS, ÍCONES & VISOR
   Executa em universo isolado sem alterar o save ativo do jogador.
   ========================================================================== */

import {
  INITIAL_CLUBS_DATA,
  INITIAL_YEAR,
  CUP_STAGE_NAMES,
  LEGACY_CUP_STAGE_NAMES,
  CURRENT_SAVE_VERSION,
  TACTICS_ORDER,
  TACTICS_CONFIG,
  ENGINE_CONFIG
} from './config.js';
import { BUILD_INFO } from './build-info.js';
import {
  prepareLiveSimulation,
  refreshPreMatchIntro,
  setMatchKitChoice,
  getFatigueDisplay,
  splitOtherGames,
  getClubStanding,
  findFollowedMatchOnDate
} from './match-ui.js';
import {
  CREST_SHAPES,
  CREST_PATTERNS,
  CREST_SYMBOLS,
  CREST_TEXT_MODES,
  RETIRED_CREST_OPTIONS,
  normalizeCrestConfig,
  isValidHexColor,
  extractColorsFromCustomSvg,
  getContrastRatio,
  renderCrest
} from './crests.js';
import { isPixelCrestSupported } from './crest-pixel.js';
import { CREST_STYLES, DEFAULT_PREFS, sanitizePrefs } from './prefs.js';
import {
  ICON_GRID_SIZE,
  ICON_KEYS,
  TROPHY_ICON_MAP,
  TACTIC_ICON_MAP,
  CHANNEL_ICON_MAP,
  renderIcon
} from './icons.js';
import { sanitizeCustomSvg } from './svg-utils.js';
import {
  KIT_DESIGNS,
  REFEREE_COLORS,
  SIMILAR_KIT_DISTANCE,
  SIMILAR_KIT_OVERLAP,
  getClubKits,
  getKitColorShares,
  getKitDistance,
  getKitOverlap,
  normalizeClubKits,
  normalizeKit,
  getKitToneDistance,
  resolveMatchKits,
  renderShirtSvg,
  renderShortsSvg
} from './kits.js';
import { MIN_LINE_DIFFERENCE, assignClubLines, getAccessibleClubColor, getLineDifference, getClubBannerColors } from './club-colors.js';
import { renderPositionEvolutionChart, CHART_NEUTRAL_COLORS } from './charts.js';
import { BRAZIL_STATES, getClubUf, getClubGeography, renderStateHighlightMap } from './brazil-map.js';
import {
  COMMENTATOR_STYLES,
  COMMENTATOR_ORDER,
  getVisorSponsorBoards,
  getHalftimeTalk,
  getPreMatchVisorCaption,
  generatePreMatchIntro,
  narrateMatchEvent,
  narratePenaltyKick,
  evaluateMatchAnomaly,
  buildRoundGazette
} from './commentary.js';
import { BROADCAST_TEXTS, HALFTIME_TALKS, PHRASE_CONDITIONS } from './broadcast-texts.js';
import { ALL_IN, ALL_IN_RULES, isAllInSpent } from './all-in.js';
import {
  getActiveOrder, getBenchEffect, getOrderBlock, getTalkReaction, giveOrder, giveTeamTalk, ORDER_IDS, ORDER_MINUTES, ORDERS, readHalftime,
  TALK_IDS
} from './bench.js';
import { createMatchSim } from './match-sim.js';
import { EVEN_FLOW } from './match-flow.js';
import {
  ATTRIBUTES, STYLE_TACTICS, TACTIC_PULL, createAttributes, getClubNature, getFavoriteTactic, getShownAttributes, getStartTactic,
  getTrainingTactic, startClubYear, trainClub, withClubNature
} from './attributes.js';
import { TACTIC_TRAIT, getFireChance, getTacticFatigue } from './match-traits.js';
import { addRival, getRivalStyle, MIN_BETWEEN_CHANGES, RIVAL_STYLES } from './rival-brain.js';
import { describeRival, getRivalContext } from './rival-context.js';
import { renderPanelHtml, renderTopbarHtml } from './panel-ui.js';
import { SECTION_IDS, renderSectionHtml } from './sections.js';
import { getLeaguePosition } from './standings-ui.js';
import { uiState } from './ui-state.js';
import { getClubReport, getGazetteResults, getGazetteTables, getMarketNews, getNextGame } from './gazette-pages.js';
import { buildTunnel, getTunnelPage } from './gazette-tunnel.js';
import { INTERVIEWS } from './gazette-tunnel-texts.js';
import { getStoryPart, publishStory } from './gazette-stories.js';
import { STORIES } from './gazette-stories-texts.js';
import { cleanAscii, resolveMatchKitColors } from './visor-draw.js';
import { FIELD, findMissingGlyphs, GROUND_TILT, WALL_LEFT, WALL_RIGHT } from './visor-ground.js';
import { getCrowdReaction, getKickReaction } from './crowd-sound.js';
import { isSeatTaken } from './visor-crowd.js';
import { CROWD_LEVELS, CROWD_SCENES, FULL_HOUSE, getCrowd } from './attendance.js';
import { FINANCE_RULES, getFinance, getGate, getPayroll, moveCash, sumCashMonths } from './finance.js';
import { buyPlayer, getBuyBlock, getDealsLeft, getMarketWindow, getPrice, getSaleBlock, getSalePrice, MARKET_RULES, ROLES, sellPlayer, TIERS } from './market.js';
import { CLUB_MARKET } from './club-market.js';
import { buildNextWork, getShownWorks, getWorkCost, getWorksDone, previewTicket, setTicket, TICKETS, WORKS } from './stadium.js';
import { splitName } from './visor-letters.js';
import { createMatchField, restoreMatchField } from './match-field.js';
import { findSheetProblems } from './visor-sprites.js';
import { KICK_TIMES } from './visor-shootout.js';
import { getGloves, getKick, PENALTY_GOAL } from './visor-penalty.js';
import {
  createNewUniverse,
  injectClubIntoExistingState,
  createUniverseWithCustomClub,
  migrateState,
  buildLeaguePackExport,
  buildSingleClubExport,
  parseClubOrPackJson,
  validateLeaguePack80
} from './state.js';
import {
  getDivisionsConfig,
  getCupFormat,
  getClubById,
  getCupCampaign,
  getClubBadges,
  getClubSeasonGames,
  summarizeClubGames,
  simulateMatchResult,
  simulatePenalties,
  advanceSessionMinute,
  computeMinuteLambdas,
  createLiveMatchSession,
  setLiveMatchTactic,
  stepLiveMatchMinute,
  resolveLiveMatchPenalties,
  finalizeLiveMatch,
  simulateLiveMatchFull,
  inspectMatchProbabilities,
  executeCurrentDate,
  advanceToNextSeason,
  isMatchDate,
  skipWeeksWithoutGames,
  getSortedStandings
} from './engine.js';
import { BROADCAST_LEVELS, MODERN_TV_LEVEL } from './broadcast.js';
import { closeMeetings, getDuel, getDuels, judgeDuel } from './head-to-head.js';
import { getReportsBetween, readReport } from './match-report.js';
import { renderReportHtml } from './match-report-ui.js';
import { canChooseRival, chooseRival, getRivalry, getRivals, isDerby, needsRival, suggestRivals } from './rivals.js';

function validateBuildAndProbabilityCalc(state, errors) {
  if (INITIAL_YEAR !== 2027 || state.year !== 2027) {
    errors.push(`[Build/Ano] INITIAL_YEAR esperado = 2027 (atual: ${INITIAL_YEAR}, state.year: ${state.year}).`);
  }
  if (!BUILD_INFO || !BUILD_INFO.version || !BUILD_INFO.updatedAt || !BUILD_INFO.label) {
    errors.push('[Build/Ano] BUILD_INFO incompleto em js/build-info.js.');
  }

  const cA = { id: 951, name: 'Teste A', abbr: 'TSA', str: 75, div: 0 };
  const cB = { id: 952, name: 'Teste B', abbr: 'TSB', str: 75, div: 0 };

  const pHome = inspectMatchProbabilities(cA, cB, { isNeutral: false, tacticSide: 'none' });
  const sumHome = pHome ? pHome.probs.homeWinPct + pHome.probs.drawPct + pHome.probs.awayWinPct : 0;
  if (!pHome || sumHome < 99.5 || sumHome > 100.5 || pHome.probs.homeWinPct <= pHome.probs.awayWinPct || pHome.topScores.length === 0) {
    errors.push(`[Calc Dev] Probabilidades Casa vs Fora inconsistentes (soma=${sumHome.toFixed(1)}%).`);
  }

  const pNeut = inspectMatchProbabilities(cA, cB, { isNeutral: true, tacticSide: 'none' });
  if (!pNeut || Math.abs(pNeut.probs.homeWinPct - pNeut.probs.awayWinPct) > 0.2) {
    errors.push('[Calc Dev] Campo neutro não retornou probabilidades simétricas.');
  }

  const pFat = inspectMatchProbabilities(cA, cB, {
    isNeutral: false,
    tacticSide: 'home',
    tacticId: 'tudo_ou_nada',
    fatigue: 80
  });
  if (!pFat || pFat.fatigueAtkPenaltyPct <= 0 || pFat.fatigueDefPenaltyPct <= 0) {
    errors.push('[Calc Dev] Penalidade de desgaste não refletida em inspectMatchProbabilities.');
  }

  return {
    ok: Boolean(pHome && pNeut && pFat),
    buildLabel: BUILD_INFO?.label || '—'
  };
}

function validateIconsCatalog(errors) {
  const requiredKeys = [
    ...Object.values(TROPHY_ICON_MAP),
    ...Object.values(TACTIC_ICON_MAP),
    ...Object.values(CHANNEL_ICON_MAP),
    'star-full', 'star-empty',
    'home', 'stadium', 'table', 'bracket', 'chart', 'ranking', 'history', 'studio',
    'play', 'live', 'fast-forward', 'pause', 'speed', 'settings', 'manual',
    'sound-on', 'sound-off', 'sun', 'moon',
    'goal', 'whistle', 'card-yellow', 'card-red', 'penalty', 'warning',
    'newspaper', 'search', 'backup',
    'briefcase', 'coin', 'card', 'contract', 'upgrade', 'morale', 'handshake'
  ];

  const keySet = new Set(ICON_KEYS);
  for (const req of requiredKeys) {
    if (!keySet.has(req)) {
      errors.push(`[Ícones] Chave obrigatória ausente em js/icons.js: "${req}".`);
    }
  }

  if (ICON_GRID_SIZE !== 100) {
    errors.push(`[Ícones] Resolução base esperada = 100x100 vetorial (encontrado: ${ICON_GRID_SIZE}).`);
  }

  for (const key of ICON_KEYS) {
    const svg = renderIcon(key, { size: 32 });
    if (
      !svg ||
      !svg.startsWith('<svg') ||
      !svg.endsWith('</svg>') ||
      !svg.includes('viewBox="0 0 100 100"') ||
      !svg.includes('gm-icon-halo') ||
      svg.includes('undefined') ||
      svg.includes('NaN')
    ) {
      errors.push(`[Ícones] SVG 100x100 inválido ou sem halo na chave "${key}".`);
    }
    if (/\bid\s*=/i.test(svg)) {
      errors.push(`[Ícones] Atributo id interno proibido encontrado na chave "${key}" (risco de colisão).`);
    }
  }

  const trophySvgs = Object.values(TROPHY_ICON_MAP).map(k => renderIcon(k, { size: 32 }));
  if (new Set(trophySvgs).size !== trophySvgs.length) {
    errors.push('[Ícones] Os 6 troféus oficiais precisam ser visualmente distintos entre si.');
  }

  return ICON_KEYS.length;
}

function validateCrestsAndCatalogIntegrity(state, errors) {
  const validShapes = new Set(CREST_SHAPES.map(s => s.id));
  const validPatterns = new Set(CREST_PATTERNS.map(p => p.id));
  const validSymbols = new Set(CREST_SYMBOLS.map(s => s.id));
  const validTextModes = new Set(CREST_TEXT_MODES.map(t => t.id));

  const seenAbbrs = new Set();
  const seenNames = new Set();
  let checkedCount = 0;

  if (state.clubs.length !== 80) {
    errors.push(`[Catálogo] Esperado 80 clubes no universo padrão, encontrado ${state.clubs.length}.`);
  }

  for (const club of state.clubs) {
    checkedCount += 1;

    const abbrKey = (club.abbr || '').trim().toUpperCase();
    const nameKey = (club.name || '').trim().toLowerCase();
    if (!abbrKey || seenAbbrs.has(abbrKey)) {
      errors.push(`[Catálogo] Sigla inválida ou duplicada: "${club.abbr}" (${club.name}).`);
    }
    seenAbbrs.add(abbrKey);

    if (!nameKey || seenNames.has(nameKey)) {
      errors.push(`[Catálogo] Nome inválido ou duplicado: "${club.name}".`);
    }
    seenNames.add(nameKey);

    const cr = club.crest;
    if (!cr || typeof cr !== 'object') {
      errors.push(`[Escudos] Clube id=${club.id} sem objeto crest.`);
      continue;
    }

    if (!validShapes.has(cr.shape)) {
      errors.push(`[Escudos] Clube ${club.name}: shape inválido (${cr.shape}).`);
    }
    if (!validPatterns.has(cr.pat)) {
      errors.push(`[Escudos] Clube ${club.name}: padrão inválido (${cr.pat}).`);
    }
    if (!validSymbols.has(cr.symbol)) {
      errors.push(`[Escudos] Clube ${club.name}: símbolo inválido (${cr.symbol}).`);
    }
    if (!validTextModes.has(cr.textMode)) {
      errors.push(`[Escudos] Clube ${club.name}: textMode inválido (${cr.textMode}).`);
    }

    ['c1', 'c2', 'c3', 'symbolColor', 'borderColor'].forEach(field => {
      if (!isValidHexColor(cr[field])) {
        errors.push(`[Escudos] Clube ${club.name}: cor ${field} inválida (${cr[field]}).`);
      }
    });

    for (const styleId of Object.keys(CREST_STYLES)) {
      [24, 18].forEach(sz => {
        const svg = renderCrest(club, sz, styleId);
        if (!svg || !svg.includes('<svg') || !svg.includes('</svg>') || svg.includes('undefined') || svg.includes('NaN')) {
          errors.push(`[Escudos] Renderização SVG corrompida para ${club.name} em ${sz}px (${styleId}).`);
        }
        const isPixel = styleId === 'pixel' || styleId === 'chunky';
        if (isPixel && !cr.customSvg && isPixelCrestSupported() && !svg.includes('gm-crest--pixel')) {
          errors.push(`[Escudos] Estilo ${styleId} não desenhou ${club.name} em ${sz}px.`);
        }
      });
    }

    const darkColor = getAccessibleClubColor(club, 'dark');
    const lightColor = getAccessibleClubColor(club, 'light');
    if (getContrastRatio(darkColor, '#111923') < 3.0) {
      errors.push(`[Escudos] Contraste insuficiente no tema escuro para ${club.name} (${darkColor}).`);
    }
    if (getContrastRatio(lightColor, '#ffffff') < 3.0) {
      errors.push(`[Escudos] Contraste insuficiente no tema claro para ${club.name} (${lightColor}).`);
    }
  }

  return checkedCount;
}

/** Opção de escudo apagada vira a substituta, que precisa existir; valor desconhecido vira o padrão. */
function validateRetiredCrestOptions(errors) {
  const current = { shape: CREST_SHAPES, pat: CREST_PATTERNS, symbol: CREST_SYMBOLS, textMode: CREST_TEXT_MODES };
  const defaults = normalizeCrestConfig({});
  for (const [field, list] of Object.entries(current)) {
    const ids = new Set(list.map(o => o.id));
    for (const [oldId, newId] of Object.entries(RETIRED_CREST_OPTIONS[field])) {
      const got = normalizeCrestConfig({ [field]: oldId })[field];
      if (ids.has(oldId) || !ids.has(newId) || got !== newId) {
        errors.push(`[Escudos] Opção apagada ${field}="${oldId}" deveria virar "${newId}", mas virou "${got}".`);
      }
    }
    ['toString', 'opcao-inexistente'].forEach(value => {
      if (normalizeCrestConfig({ [field]: value })[field] !== defaults[field]) {
        errors.push(`[Escudos] Valor desconhecido em ${field} ("${value}") não voltou ao padrão.`);
      }
    });
  }
}

const MIN_TONE_DISTANCE = 60; // abaixo disso, duas camisas parecem a mesma de longe

/**
 * Todos os confrontos possíveis dos 80 clubes: Uniforme 1 dos dois sempre que as camisas não se
 * confundem, visitante trocando primeiro, e goleiros e juiz com cores só deles.
 */
function validateMatchUniforms(errors) {
  const isSimilar = (a, b) => getKitDistance(a, b) < SIMILAR_KIT_DISTANCE || getKitOverlap(a, b) >= SIMILAR_KIT_OVERLAP;
  const clubs = createNewUniverse(null, { needsClubSelection: false }).clubs;
  const refereeHexes = REFEREE_COLORS.map(r => r.hex);
  for (const home of clubs) {
    for (const away of clubs) {
      if (home.id === away.id) continue;
      const m = resolveMatchKits(home, away);
      const label = `${home.abbr} x ${away.abbr}`;
      const [homeKits, awayKits] = [getClubKits(home), getClubKits(away)];
      const areFirstKitsSimilar = isSimilar(homeKits.k1, awayKits.k1);
      // Só fica parecido quem não tem saída: nenhuma das quatro combinações de uniforme separa os dois
      const hasWayOut = [homeKits.k1, homeKits.k2].some(h => [awayKits.k1, awayKits.k2].some(a => !isSimilar(h, a)));
      if (hasWayOut && areFirstKitsSimilar === (m.home.uniform === 1 && m.away.uniform === 1)) errors.push(`[Uniformes] ${label}: escolha errada entre Uniforme 1 e 2.`);
      if (hasWayOut && isSimilar(m.home.kit, m.away.kit)) errors.push(`[Uniformes] ${label}: camisas parecidas em campo.`);
      if (!hasWayOut && getKitToneDistance(m.home.kit, m.away.kit) < MIN_TONE_DISTANCE) errors.push(`[Uniformes] ${label}: camisas do mesmo tom em campo.`);
      const keepers = [m.home.keeperHex, m.away.keeperHex];
      const refereeKit = normalizeKit({ d: 's', c: [m.refereeHex] });
      const swapped = resolveMatchKits(home, away, null, 1);
      if (keepers[0] === keepers[1] || swapped.home.keeperHex !== keepers[1] || swapped.away.keeperHex !== keepers[0]) errors.push(`[Uniformes] ${label}: goleiros sem laranja e roxo.`);
      // Com as três cores do juiz em campo, basta que a camisa inteira não seja parecida
      const isRefereeOk = refereeHexes.includes(m.refereeHex) && !keepers.includes(m.refereeHex) &&
        [m.home.kit, m.away.kit].every(k => getKitDistance(k, refereeKit) >= 45);
      if (!isRefereeOk) errors.push(`[Uniformes] ${label}: juiz com camisa parecida (${m.refereeHex}).`);
    }
  }
}

/**
 * Camisas: as dos 80 clubes (próprias ou tiradas do escudo) não se confundem entre si, dados externos são
 * validados e as editadas passam por universo novo, exportação, importação e migração.
 */
function validateClubKits(state, errors) {
  const isSvgOk = svg => svg.startsWith('<svg') && svg.endsWith('</svg>') && !/undefined|NaN|null/.test(svg);
  const checkKits = (name, kits) => {
    [kits.k1, kits.k2].forEach(kit => {
      if (JSON.stringify(normalizeKit(kit)) !== JSON.stringify(kit)) errors.push(`[Camisas] Uniforme de ${name} muda ao ser validado de novo.`);
      if (!isSvgOk(renderShirtSvg(kit)) || !isSvgOk(renderShortsSvg(kit))) errors.push(`[Camisas] Desenho corrompido em ${name}.`);
    });
    if (getKitToneDistance(kits.k1, kits.k2) < MIN_TONE_DISTANCE) errors.push(`[Camisas] Uniformes 1 e 2 de ${name} se confundem.`);
  };
  state.clubs.forEach(c => checkKits(c.name, getClubKits(c)));

  const palette = ['#d90429', '#111827', '#f8fafc'];
  for (const d of KIT_DESIGNS) {
    for (const w of ['f', 'm', 'l']) for (const dir of ['l', 'r']) for (const neck of ['r', 'v']) for (let n = 0; n <= 3; n++) {
      const kit = normalizeKit({ d: d.id, c: palette.slice(0, n), w, dir, neck, fil: n === 3, sl: n % 2 ? '#22c55e' : null, col: '#fff', sh: palette.slice(0, n) });
      if (!kit || kit.c.length < d.min || kit.c.length > d.max || !isSvgOk(renderShirtSvg(kit)) || !isSvgOk(renderShortsSvg(kit))) {
        errors.push(`[Camisas] Desenho ${d.id} inválido com ${n} cor(es).`);
      }
    }
  }

  const hostile = normalizeClubKits({ k1: { d: 'v', c: ['"/><script>', 7], sh: ['x'] }, k2: { d: 's', c: ['#fff'] }, gk: '<b>' });
  if (!hostile || /[<>]/.test(JSON.stringify(hostile))) errors.push('[Camisas] Dados externos inválidos não foram limpos.');
  if ([null, {}, { k1: { d: 'zz' } }, { k1: { d: 's', c: ['#fff'] } }].some(raw => normalizeClubKits(raw) !== null)) {
    errors.push('[Camisas] Camisas incompletas deveriam ser ignoradas.');
  }

  const kits = normalizeClubKits({ k1: { d: 'v', c: palette, fil: true, sh: ['#fff', '#d90429'] }, k2: { d: 's', c: ['#111827'], sh: ['#fff'] }, gk: 'roxo' });
  const wanted = JSON.stringify(kits);
  const pack = createNewUniverse(null, { needsClubSelection: false }).clubs.map(c => (c.id === 5 ? { ...c, kits } : c));
  const universe = createNewUniverse(pack, { needsClubSelection: false });
  const reopened = migrateState(JSON.parse(JSON.stringify(universe)));
  const imported = parseClubOrPackJson(JSON.stringify(buildSingleClubExport(universe.clubs[5]))).club;
  if ([universe.clubs[5], reopened.clubs[5], imported].some(c => JSON.stringify(c.kits) !== wanted)) {
    errors.push('[Camisas] Camisas editadas se perdem ao criar, reabrir ou exportar.');
  }
  if (universe.clubs.some(c => c.id !== 5 && 'kits' in c !== 'kits' in INITIAL_CLUBS_DATA[c.id])) errors.push('[Camisas] Só clube com camisas próprias deveria gravá-las.');
  const oldSave = migrateState({ ...JSON.parse(JSON.stringify(universe)), saveVersion: 7 });
  if (oldSave.saveVersion !== CURRENT_SAVE_VERSION) errors.push('[Migração] v7 -> v8 falhou na versão.');
}

/** Trocar um clube no save mantém a força, a menos que uma nova seja escolhida; o resto do save não muda. */
function validateClubReplacementStrength(errors) {
  const base = createNewUniverse(null, { needsClubSelection: false });
  const payload = { ...base.clubs[0], name: 'Clube Trocado', abbr: 'TRC', str: 60 };
  const others = st => JSON.stringify({ ...st, clubs: st.clubs.filter(c => c.id !== 5) });
  [[undefined, base.clubs[5].str], [null, base.clubs[5].str], [77, 77], [200, 92]].forEach(([newStrength, expected]) => {
    const st = structuredClone(base);
    const res = injectClubIntoExistingState(st, payload, 5, { newStrength });
    const club = st.clubs.find(c => c.id === 5);
    validateClubAttributes([club], errors, 'Editor');
    if (!res.ok || club.name !== 'Clube Trocado' || club.str !== expected || club.baseStr !== expected || others(st) !== others(base)) {
      errors.push(`[Editor] Trocar clube com nova força ${newStrength} deixou força ${club.str} (esperado ${expected}) ou mexeu em outro clube.`);
    }
  });
}

/** Em todo clube, os cinco atributos existem, ficam de 1 a 99 e têm média igual à força, também como aparecem na tela. */
function validateClubAttributes(clubs, errors, label) {
  const hasStrengthMean = (values, str) => values.length === ATTRIBUTES.length && values.every(value => value >= 1 && value <= 99) &&
    Math.abs(values.reduce((sum, value) => sum + value, 0) / values.length - str) < 1e-6;
  clubs.forEach(club => {
    if (!hasStrengthMean(club.attrs || [], club.str) || !hasStrengthMean(getShownAttributes(club).map(({ value }) => value), club.str)) {
      errors.push(`[Atributos] ${label}: ${club.name} tem [${club.attrs}] e força ${club.str}.`);
    }
  });
}

function validateAttributeRules(errors) {
  Object.entries(TACTIC_PULL).forEach(([id, pull]) => {
    if (pull.length !== ATTRIBUTES.length || pull.reduce((sum, value) => sum + value, 0) !== 0) errors.push(`[Atributos] A postura ${id} não soma zero.`);
    if (pull.indexOf(Math.max(...pull)) !== TACTIC_TRAIT[id]) errors.push(`[Atributos] A postura ${id} não aprimora o atributo dela.`);
  });
  Object.keys(RIVAL_STYLES).forEach(id => {
    const total = Object.values(STYLE_TACTICS[id] || {}).reduce((sum, share) => sum + share, 0);
    if (Math.abs(total - 1) > 1e-9) errors.push(`[Atributos] O estilo ${id} usa ${total} das posturas, e não 1.`);
  });

  // Save da v18, sem atributos, e save com atributos defeituosos ou fora da média
  const base = createNewUniverse(null, { needsClubSelection: false });
  const old = structuredClone(base);
  old.saveVersion = 18;
  old.clubs.forEach(club => delete club.attrs);
  const migrated = migrateState(old);
  if (JSON.stringify(migrated.clubs.map(({ str, attrs }) => [str, attrs])) !== JSON.stringify(base.clubs.map(({ str, attrs }) => [str, attrs]))) {
    errors.push('[Atributos] Migrar um save da v18 mudou a força ou não deu os atributos de nascença.');
  }
  const broken = structuredClone(base);
  [[1, 2], 'x', [NaN, 1, 1, 1, 1], [99, 99, 99, 99, 99], [500, -80, 0, 0, 0], null].forEach((attrs, i) => { broken.clubs[i].attrs = attrs; });
  validateClubAttributes(migrateState(broken).clubs, errors, 'save com defeito');
}

/** O que os jogos ensinam: a postura usada puxa o atributo dela, a força não muda, e o clube do computador fica como é. */
function validateTraining(errors) {
  const makeClub = () => {
    const club = { id: 7, name: 'Clube em Treino', str: 75 };
    return { ...club, attrs: createAttributes(club) };
  };
  Object.keys(TACTIC_PULL).forEach(id => {
    const club = makeClub();
    const trait = TACTIC_TRAIT[id];
    const goal = club.str + TACTIC_PULL[id][trait];
    const before = Math.abs(goal - club.attrs[trait]);
    for (let i = 0; i < 38; i++) trainClub(club, { minutes: { [id]: 90 }, isUser: true });
    if (Math.abs(goal - club.attrs[trait]) > before * 0.25 + 0.1 || getFavoriteTactic(club) !== id) errors.push(`[Atributos] Uma temporada em ${id} não aprimorou o time: [${club.attrs}].`);
    const ahead = [...club.attrs];
    trainClub(club, { isUser: true });
    if (Math.abs(goal - club.attrs[trait]) > Math.abs(goal - ahead[trait]) + 0.02) errors.push(`[Atributos] O jogo simulado não seguiu a postura mais usada (${id}).`);
    startClubYear(club, 78);
    validateClubAttributes([club], errors, `ano novo depois de ${id}`);
  });
  const rival = makeClub();
  for (let i = 0; i < 38; i++) trainClub(rival);
  if (rival.attrs.some((value, i) => Math.abs(value - makeClub().attrs[i]) > 0.1)) errors.push('[Atributos] O clube do computador perdeu a característica natural.');

  if (getTacticFatigue([10, 0, 0, 0, 0], 'ofensivo', 0.9) !== 0.5 || getTacticFatigue([-10, 0, 0, 0, 0], 'ofensivo', 0.9) !== 0.9) errors.push('[Atributos] O costume com o Ofensivo não mudou o cansaço como devia.');
  if (!(getFireChance([0, 0, 0, 0, 5], 0.4) > 0.4) || getFireChance([0, 0, 0, 0, 90], 0.4) > 0.6) errors.push('[Atributos] A Garra não mudou a sorte do Tudo ou Nada como devia.');

  const saved = createNewUniverse(null, { needsClubSelection: false });
  saved.clubs[0].tacticUse = [0, 0, 10, 80, 0];
  saved.clubs[1].tacticUse = [1, 'x'];
  saved.clubs[0].startTactic = 'retranca';
  saved.clubs[1].startTactic = 'tudo_ou_nada';
  const [good, bad] = migrateState(saved).clubs;
  if (getStartTactic(good) !== 'retranca' || 'startTactic' in bad || getStartTactic(bad) !== 'equilibrado') errors.push('[Painel Tático] A postura de saída não passou direito pelo save.');
  if (getFavoriteTactic(good) !== 'ofensivo' || 'tacticUse' in bad) errors.push('[Atributos] O uso das posturas não passou direito pelo save.');
}

/** O estilo do Editor chega ao save, ao pack e ao rival, e o clube nasce com os atributos que ela mostrou. */
function validateClubNature(errors) {
  const base = createNewUniverse(null, { needsClubSelection: false });
  base.followedClubId = 1;
  const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const nature = { style: 'fechado', seed: 200 };
  const sent = { ...base.clubs[0], name: 'Clube Fechado', abbr: 'FEC', nature };
  const shown = createAttributes(sent);
  const { club } = injectClubIntoExistingState(base, sent, 5, { newStrength: sent.str });
  if (!isSame(club.nature, nature) || !isSame(club.attrs, shown)) errors.push('[Estilo] O clube enviado não chegou ao save com os atributos do Editor.');

  trainClub(club, { minutes: { ofensivo: 90 }, isUser: true });
  const trained = [...club.attrs];
  injectClubIntoExistingState(base, { ...sent, name: 'Clube de Nome Novo' }, 5);
  if (!isSame(club.attrs, trained)) errors.push('[Estilo] Reenviar o mesmo estilo apagou o que o time aprendeu.');
  injectClubIntoExistingState(base, { ...sent, nature: undefined }, 5);
  if (!isSame(club.nature, nature)) errors.push('[Estilo] Um arquivo antigo, sem estilo, mudou o do save.');
  if (getRivalContext(base, { userSide: 'home', homeId: 1, awayId: 5, isKnockout: true }).style !== 'fechado') errors.push('[Estilo] O rival não joga no estilo escolhido.');

  base.clubs[6].nature = { style: 'inventado', seed: 1 };
  const saved = migrateState(JSON.parse(JSON.stringify(base))).clubs;
  if (!isSame(saved[5].nature, nature) || !isSame(saved[5].attrs, club.attrs) || 'nature' in saved[6]) errors.push('[Estilo] O estilo não passou direito pelo save.');
  delete base.clubs[6].nature;

  const single = parseClubOrPackJson(JSON.stringify(buildSingleClubExport(sent))).club;
  if (!isSame(single.nature, nature)) errors.push('[Estilo] O arquivo de clube perdeu o estilo.');
  // No pack, os clubes trocam de id ao entrar em ordem de força; a natureza vai com cada um
  const swapped = base.clubs.map(c => ({ ...withClubNature(c), str: c.id === 19 ? 92 : c.str }));
  const pack = validateLeaguePack80(parseClubOrPackJson(JSON.stringify(buildLeaguePackExport(swapped))).clubs);
  const universe = pack.ok ? createNewUniverse(pack.normalizedClubs) : { clubs: [] };
  const isKept = swapped.every(c => universe.clubs.some(other => other.name === c.name && isSame(other.nature, getClubNature(c)) && isSame(other.attrs, createAttributes(c))));
  if (!isKept) errors.push('[Estilo] O pack de 80 clubes trocou a natureza de algum clube.');
}

/** Pontos em 38 jogos, metade em casa, de um clube com 8 pontos a mais num atributo: nenhum pode valer bem mais que outro. */
function validateTraitBalance(errors) {
  const opp = { id: 912, name: 'Rival', abbr: 'RIV', str: 75, div: 0 };
  const getPoints = trait => {
    const user = { id: 911, name: 'Teste', abbr: 'TST', str: 75, div: 0, attrs: ATTRIBUTES.map((_, i) => (trait === null ? 75 : i === trait ? 83 : 73)) };
    let points = 0;
    const matches = 12000;
    for (let i = 0; i < matches; i++) {
      const isHome = i % 2 === 0;
      const { result: { hg, ag } } = simulateLiveMatchFull(isHome ? user : opp, isHome ? opp : user, { userSide: isHome ? 'home' : 'away' });
      points += hg === ag ? 1 : (hg > ag) === isHome ? 3 : 0;
    }
    return (points / matches) * 38;
  };
  const flat = getPoints(null);
  ATTRIBUTES.forEach(({ name }, i) => {
    const points = getPoints(i);
    if (Math.abs(points - flat) > 3) errors.push(`[Atributos] ${name} pesa demais: ${points.toFixed(1)} pontos, contra ${flat.toFixed(1)} do time liso.`);
  });
}

function validateCustomSvgAndLeagueUpload(errors) {
  const hostileSvg = `
    <?xml version="1.0" encoding="UTF-8"?>
    <svg width="100" height="100" onload="alert('xss')" xmlns="http://www.w3.org/2000/svg">
      <script>window.hacked = true;</script>
      <foreignObject width="50" height="50"><div>bad</div></foreignObject>
      <image href="data:image/png;base64,iVBORw0KGgo=" width="50" height="50" />
      <style>@import url("https://evil.example/a.css"); .st0 { fill: #d90429; }</style>
      <defs>
        <linearGradient id="g1"><stop offset="0%" stop-color="#d90429"/><stop offset="100%" stop-color="#111827"/></linearGradient>
      </defs>
      <a href="javascript:alert(1)"><circle cx="50" cy="50" r="10"/></a>
      <path class="st0" d="M10.123456 10.654321 L90 10 L50 90 Z" fill="url(#g1)" onclick="evil()" />
    </svg>
  `;

  const sanitized = sanitizeCustomSvg(hostileSvg);
  if (!sanitized.ok || !sanitized.svg) {
    errors.push(`[SVG Próprio] Sanitização falhou em SVG de teste: ${sanitized.error || 'saída vazia'}.`);
    return false;
  }

  const forbiddenTokens = ['<script', 'onload', 'onclick', 'foreignobject', '<image', 'javascript:', '@import', 'https://'];
  const lowerOut = sanitized.svg.toLowerCase();
  for (const tok of forbiddenTokens) {
    if (lowerOut.includes(tok)) {
      errors.push(`[SVG Próprio] Token inseguro "${tok}" sobreviveu à sanitização.`);
    }
  }
  if (!sanitized.hadRasterImage) {
    errors.push('[SVG Próprio] Detector de imagem raster (<image>) não sinalizou alerta.');
  }
  if (!sanitized.svg.includes('viewBox="0 0 100 100"')) {
    errors.push('[SVG Próprio] Inferência automática de viewBox falhou.');
  }

  const customClub = {
    id: 777,
    name: 'Clube Teste SVG',
    abbr: 'TSV',
    city: 'Curitiba/PR',
    div: 2,
    str: 66,
    titles: { serieA: 2 },
    crest: {
      shape: 'shield',
      c1: '#d90429',
      c2: '#111827',
      c3: '#facc15',
      pat: 'solid',
      symbol: 'none',
      symbolColor: '#ffffff',
      textMode: 'band',
      borderColor: '#f8fafc',
      customSvg: sanitized.svg
    }
  };

  const r1 = renderCrest(customClub, 24);
  const r2 = renderCrest(customClub, 24);
  if (!r1.includes('<svg') || !r2.includes('<svg') || r1.includes('undefined') || r1.includes('NaN')) {
    errors.push('[SVG Próprio] Renderização híbrida corrompida.');
    return false;
  }
  if (!r1.includes('gm-crest--custom') || r1.includes('data-crest-star="1"') || !r1.includes('y="3" width="36" height="40"')) {
    errors.push('[SVG Próprio] Estrelas de título deveriam estar desativadas e o box centralizado em customSvg.');
  }

  const withoutUid = svg => svg.replace(/cr_\w+/g, 'cr');
  for (const styleId of Object.keys(CREST_STYLES)) {
    if (withoutUid(renderCrest(customClub, 24, styleId)) !== withoutUid(r1)) {
      errors.push(`[SVG Próprio] O estilo de escudo ${styleId} alterou o SVG próprio.`);
    }
  }

  const id1 = (r1.match(/id="([^"]+_g1)"/) || [])[1];
  const id2 = (r2.match(/id="([^"]+_g1)"/) || [])[1];
  if (!id1 || !id2 || id1 === id2) {
    errors.push(`[SVG Próprio] Colisão de IDs entre instâncias (${id1} vs ${id2}).`);
  }
  if (!r1.includes('url(#' + id1 + ')') || !r2.includes('url(#' + id2 + ')')) {
    errors.push('[SVG Próprio] Reescrita de referência url(#id) falhou.');
  }
  if (!r1.includes('.st0') || !r1.match(/\.cr_[^\s]+\s+\.st0/)) {
    errors.push('[SVG Próprio] Escopo automático de <style> falhou.');
  }

  const proceduralWithTitles = {
    ...customClub,
    crest: { ...customClub.crest, customSvg: undefined }
  };
  const procSvg = renderCrest(proceduralWithTitles, 24, 'retro');
  const starMatches = procSvg.match(/data-crest-star="1"/g) || [];
  if (!procSvg.includes('gm-crest--procedural') || starMatches.length !== 2) {
    errors.push(`[Escudos] Escudo procedural com 2 títulos da Série A deveria exibir 2 estrelas (encontrado: ${starMatches.length}).`);
  }

  const fallbackClub = {
    ...customClub,
    crest: { ...customClub.crest, customSvg: 'texto-invalido' }
  };
  const fbSvg = renderCrest(fallbackClub, 24, 'retro');
  if (!fbSvg || !fbSvg.includes('<clipPath') || fbSvg.includes('undefined')) {
    errors.push('[SVG Próprio] Fallback automático para escudo procedural falhou.');
  }

  const created = createUniverseWithCustomClub(customClub, 45);
  const customState = created.state;
  const injected = customState.clubs.find(c => c.id === created.injectedClubId);
  if (!injected || injected.name !== 'Clube Teste SVG' || !injected.crest.customSvg) {
    errors.push('[Upload Clube] Injeção do clube customizado no novo universo falhou.');
    return false;
  }
  if (customState.needsClubSelection !== true) {
    errors.push('[Upload Clube] Novo universo não marcou needsClubSelection = true.');
  }

  const packCheck = validateLeaguePack80(customState.clubs);
  if (!packCheck.ok) {
    errors.push(`[Pack Liga] Validação de pack de 80 clubes falhou: ${packCheck.errors.join(' | ')}`);
  }

  while (customState.dateIndex < customState.calendar.length) {
    executeCurrentDate(customState);
  }
  validateDivisionsIntegrity(customState, errors, 'CustomClub-1');
  validateLeagueTables(customState, errors, 'CustomClub-1');
  validateKnockouts(customState, errors, 'CustomClub-1');

  return true;
}

function validateSaveMigration(errors) {
  const base80 = createNewUniverse(null, { needsClubSelection: false });

  // 1. Migração v6 -> atual
  const mockV6 = structuredClone(base80);
  mockV6.saveVersion = 6;
  mockV6.followedClubId = 0;
  const migratedV6 = migrateState(mockV6);
  if (!migratedV6 || migratedV6.saveVersion !== CURRENT_SAVE_VERSION) {
    errors.push(`[Migração] v6 -> v${CURRENT_SAVE_VERSION} falhou na versão (${migratedV6?.saveVersion}).`);
    return false;
  }

  // 2. Migração v5 -> v7
  const mockV5 = structuredClone(base80);
  mockV5.saveVersion = 5;
  delete mockV5.gazette;
  const migratedV5 = migrateState(mockV5);
  if (!migratedV5 || migratedV5.saveVersion !== CURRENT_SAVE_VERSION) {
    errors.push(`[Migração] v5 -> v${CURRENT_SAVE_VERSION} falhou na versão (${migratedV5?.saveVersion}).`);
    return false;
  }
  if (migratedV5.gazette !== null) {
    errors.push('[Migração] v5 -> v7 deveria inicializar gazette = null.');
  }

  // 3. Migração v4 (80 clubes) -> v7 incluindo re-sanitização de customSvg inseguro
  const mockV4 = structuredClone(base80);
  mockV4.saveVersion = 4;
  delete mockV4.needsClubSelection;
  delete mockV4.gazette;
  mockV4.clubs[0].crest.customSvg = '<svg viewBox="0 0 40 40"><script>evil()</script><circle cx="20" cy="20" r="15" fill="#d90429"/></svg>';

  const migratedV4 = migrateState(mockV4);
  if (!migratedV4 || migratedV4.saveVersion !== CURRENT_SAVE_VERSION) {
    errors.push(`[Migração] v4 -> v${CURRENT_SAVE_VERSION} falhou na versão (${migratedV4?.saveVersion}).`);
    return false;
  }
  if (migratedV4.needsClubSelection !== false) {
    errors.push('[Migração] Save migrado v4 -> v7 não deve forçar seleção inicial.');
  }
  if (!migratedV4.clubs[0].crest.customSvg || migratedV4.clubs[0].crest.customSvg.toLowerCase().includes('<script')) {
    errors.push('[Migração] Re-sanitização de customSvg na migração v4 -> v7 falhou.');
  }

  // 4. Migração de save legado v3 (32 clubes) -> v7 (preservando 32 clubes jogáveis)
  const legacyClubs = [0, 1, 2, 3].flatMap(div =>
    base80.clubs.filter(c => c.div === div).slice(0, 8)
  );
  const mockV3Legacy = {
    saveVersion: 3,
    year: 2029,
    dateIndex: 0,
    followedClubId: legacyClubs[0].id,
    config: {
      divisions: [
        { id: 0, key: 'serieA', name: 'Série A', shortName: 'A', clubCount: 8, promoteCount: 0, relegateCount: 2, targetStr: 80, rankDivBonus: 400 },
        { id: 1, key: 'serieB', name: 'Série B', shortName: 'B', clubCount: 8, promoteCount: 2, relegateCount: 2, targetStr: 71, rankDivBonus: 220 },
        { id: 2, key: 'serieC', name: 'Série C', shortName: 'C', clubCount: 8, promoteCount: 2, relegateCount: 2, targetStr: 62, rankDivBonus: 110 },
        { id: 3, key: 'serieD', name: 'Série D', shortName: 'D', clubCount: 8, promoteCount: 2, relegateCount: 0, targetStr: 53, rankDivBonus: 50 }
      ],
      hasCup: true,
      hasSupercup: true
    },
    calendar: [],
    clubs: structuredClone(legacyClubs),
    leagues: [{ div: 0, name: 'Série A', clubIds: legacyClubs.slice(0, 8).map(c => c.id), rounds: [], table: {} }],
    cup: { stages: LEGACY_CUP_STAGE_NAMES.map(name => ({ name, matches: [] })), championId: null, runnerUpId: null, clubProgress: {} },
    supercup: { homeId: null, awayId: null, isNeutral: true, played: false, events: [] },
    headlines: [],
    history: [],
    records: { maxPoints: null, biggestWin: null }
  };

  const migratedLegacy = migrateState(mockV3Legacy);
  if (!migratedLegacy || migratedLegacy.saveVersion !== CURRENT_SAVE_VERSION) {
    errors.push(`[Migração] v3 legado -> v${CURRENT_SAVE_VERSION} falhou na versão (${migratedLegacy?.saveVersion}).`);
    return false;
  }
  if (migratedLegacy.clubs.length !== 32 || migratedLegacy.cup.format !== '32-5') {
    errors.push(`[Migração] Save legado de 32 clubes foi corrompido (clubes=${migratedLegacy.clubs.length}, format=${migratedLegacy.cup?.format}).`);
    return false;
  }

  // 5. Migração de save v2 (escudo básico) -> v7
  const mockV2 = structuredClone(mockV3Legacy);
  mockV2.saveVersion = 2;
  mockV2.clubs = mockV2.clubs.map(c => ({
    ...c,
    crest: { shape: 'shield', c1: c.crest.c1, c2: c.crest.c2, pat: 'stripes' }
  }));

  const migratedV2 = migrateState(mockV2);
  if (!migratedV2 || migratedV2.saveVersion !== CURRENT_SAVE_VERSION) {
    errors.push(`[Migração] v2 -> v${CURRENT_SAVE_VERSION} falhou na versão.`);
    return false;
  }
  for (const club of migratedV2.clubs) {
    if (!club.crest || !club.crest.c3 || !club.crest.symbol || !club.crest.textMode || !club.crest.borderColor) {
      errors.push(`[Migração] Clube ${club.name} não foi normalizado na migração v2 -> v${CURRENT_SAVE_VERSION}.`);
      return false;
    }
  }

  return true;
}

function validateLiveEngineAndTactics(errors) {
  const clubA = { id: 901, name: 'Clube Alfa', abbr: 'ALF', str: 75, div: 0 };
  const clubB = { id: 902, name: 'Clube Beta', abbr: 'BET', str: 75, div: 0 };
  const strongB = { id: 903, name: 'Clube Forte', abbr: 'FOR', str: 84, div: 0 };

  const sampleN = 4000;
  let eqHomeW = 0;
  let eqDraw = 0;
  let eqAwayW = 0;
  let eqGF = 0;
  let eqGA = 0;

  for (let i = 0; i < sampleN; i++) {
    const { result } = simulateLiveMatchFull(clubA, clubB, {
      userSide: 'home',
      initialTactic: 'equilibrado',
      isNeutral: false,
      isKnockout: false
    });
    eqGF += result.hg;
    eqGA += result.ag;
    if (result.hg > result.ag) eqHomeW++;
    else if (result.hg === result.ag) eqDraw++;
    else eqAwayW++;
  }

  const liveHomePct = (eqHomeW / sampleN) * 100;
  const liveDrawPct = (eqDraw / sampleN) * 100;
  const liveAwayPct = (eqAwayW / sampleN) * 100;

  if (liveHomePct < 43 || liveHomePct > 51 || liveDrawPct < 22 || liveDrawPct > 30 || liveAwayPct < 23 || liveAwayPct > 31) {
    errors.push(`[Motor Ao Vivo] Calibração em Equilibrado fora da faixa: Casa ${liveHomePct.toFixed(1)}% / Emp ${liveDrawPct.toFixed(1)}% / Fora ${liveAwayPct.toFixed(1)}%.`);
  }

  const tacN = 1200;
  const avgFor = (tacticId, opp) => {
    let gf = 0;
    let ga = 0;
    let fatigueSum = 0;
    for (let i = 0; i < tacN; i++) {
      const { session, result } = simulateLiveMatchFull(clubA, opp, {
        userSide: 'home',
        initialTactic: tacticId,
        isNeutral: false,
        isKnockout: false
      });
      gf += result.hg;
      ga += result.ag;
      fatigueSum += session.fatigue;
    }
    return { gf: gf / tacN, ga: ga / tacN, fatigue: fatigueSum / tacN };
  };

  const mRetranca = avgFor('retranca', clubB);
  const mEquil = { gf: eqGF / sampleN, ga: eqGA / sampleN };
  const mOfensivo = avgFor('ofensivo', clubB);
  const mAllOut = avgFor('tudo_ou_nada', clubB);
  const mCounterVsStrong = avgFor('contra_ataque', strongB);
  const mRetrancaVsStrong = avgFor('retranca', strongB);

  if (!(mRetranca.gf < mEquil.gf && mRetranca.ga < mEquil.ga)) {
    errors.push(`[Táticas] Retranca sem trade-off esperado (GF ${mRetranca.gf.toFixed(2)} vs ${mEquil.gf.toFixed(2)}, GA ${mRetranca.ga.toFixed(2)} vs ${mEquil.ga.toFixed(2)}).`);
  }
  if (!(mOfensivo.gf > mEquil.gf && mOfensivo.ga > mEquil.ga)) {
    errors.push(`[Táticas] Ofensivo sem trade-off esperado (GF ${mOfensivo.gf.toFixed(2)} vs ${mEquil.gf.toFixed(2)}, GA ${mOfensivo.ga.toFixed(2)} vs ${mEquil.ga.toFixed(2)}).`);
  }
  if (!(mAllOut.gf > mEquil.gf && mAllOut.ga > mOfensivo.ga && mAllOut.fatigue > 50)) {
    errors.push(`[Táticas] Tudo ou Nada sem trade-off/desgaste esperado (GF ${mAllOut.gf.toFixed(2)}, GA ${mAllOut.ga.toFixed(2)}, Fadiga ${mAllOut.fatigue.toFixed(1)}).`);
  }
  if (!(mCounterVsStrong.gf > mRetrancaVsStrong.gf)) {
    errors.push(`[Táticas] Contra-ataque vs time mais forte não superou Retranca no ataque (${mCounterVsStrong.gf.toFixed(2)} vs ${mRetrancaVsStrong.gf.toFixed(2)}).`);
  }

  const koSess = createLiveMatchSession(clubA, clubB, {
    userSide: 'home',
    initialTactic: 'ofensivo',
    isNeutral: true,
    isKnockout: true
  });
  for (let m = 0; m < 45; m++) stepLiveMatchMinute(koSess);
  const halfH = koSess.hg;
  const halfA = koSess.ag;
  const finalKo = finalizeLiveMatch(koSess);
  if (finalKo.hg < halfH || finalKo.ag < halfA || koSess.minute !== 90 || !koSess.finished) {
    errors.push('[Motor Ao Vivo] Finalização antecipada ("Ir p/ Final") violou placar parcial ou minuto final.');
  }
  if (finalKo.winnerId !== clubA.id && finalKo.winnerId !== clubB.id) {
    errors.push('[Motor Ao Vivo] Mata-mata no motor minuto a minuto não definiu vencedor válido.');
  }
  if (finalKo.hg === finalKo.ag && (finalKo.ph == null || finalKo.pa == null || finalKo.ph === finalKo.pa)) {
    errors.push('[Motor Ao Vivo] Empate em mata-mata não resolveu disputa de pênaltis corretamente.');
  }

  return {
    liveHomePct,
    liveDrawPct,
    liveAwayPct,
    mRetranca,
    mEquil,
    mOfensivo,
    mAllOut
  };
}

/**
 * Comparativo das 5 posturas no motor ao vivo real (usado no runDiagnostics e no Painel Dev).
 * Devolve pontos por jogo (média entre casa e fora) e o cansaço ao fim dos 90 minutos.
 */
export const TACTIC_BENCHMARK_SCENARIOS = Object.freeze([
  { id: 'stronger', label: 'Rival +8', oppDelta: 8 },
  { id: 'equal', label: 'Igual', oppDelta: 0 },
  { id: 'weaker', label: 'Rival −8', oppDelta: -8 },
  { id: 'winning', label: "1×0 aos 75'", oppDelta: 0, start: { minute: 75, userGoals: 1, oppGoals: 0 } },
  { id: 'losing', label: "0×1 aos 75'", oppDelta: 0, start: { minute: 75, userGoals: 0, oppGoals: 1 } }
]);

export function runTacticsBenchmark(matchesPerSide = 3000) {
  const n = Math.max(1, Math.floor(Number(matchesPerSide) || 0));
  const user = { id: 911, name: 'Clube Teste', abbr: 'TST', str: 70, div: 0 };

  const playScenario = (tacticId, scenario) => {
    const opp = { id: 912, name: 'Clube Rival', abbr: 'RIV', str: user.str + scenario.oppDelta, div: 0 };
    let points = 0;
    let fatigue = 0;
    for (const side of ['home', 'away']) {
      const isHome = side === 'home';
      for (let i = 0; i < n; i++) {
        const session = createLiveMatchSession(isHome ? user : opp, isHome ? opp : user, {
          userSide: side,
          initialTactic: tacticId
        });
        if (scenario.start) {
          session.minute = scenario.start.minute;
          session.hg = isHome ? scenario.start.userGoals : scenario.start.oppGoals;
          session.ag = isHome ? scenario.start.oppGoals : scenario.start.userGoals;
          session.fatigue = scenario.start.minute * TACTICS_CONFIG.equilibrado.fatiguePerMin;
        }
        finalizeLiveMatch(session);
        const diff = isHome ? session.hg - session.ag : session.ag - session.hg;
        points += diff > 0 ? 3 : diff === 0 ? 1 : 0;
        fatigue += session.fatigue;
      }
    }
    return { points: points / (2 * n), fatigue: fatigue / (2 * n) };
  };

  return TACTICS_ORDER.map(tacticId => {
    const points = {};
    let endFatigue = 0;
    for (const scenario of TACTIC_BENCHMARK_SCENARIOS) {
      const res = playScenario(tacticId, scenario);
      points[scenario.id] = res.points;
      if (scenario.id === 'equal') endFatigue = res.fatigue;
    }
    return { tacticId, points, endFatigue };
  });
}

function validateTacticsBalance(errors) {
  const rows = runTacticsBenchmark(3000);
  const by = Object.fromEntries(rows.map(r => [r.tacticId, r]));
  const eq = by.equilibrado;
  const fmt = v => v.toFixed(2);

  rows.forEach(r => {
    if (r.points.equal > eq.points.equal + 0.10) {
      errors.push(`[Equilíbrio Tático] ${r.tacticId} supera o Equilibrado em jogo igual (${fmt(r.points.equal)} vs ${fmt(eq.points.equal)} pts/jogo).`);
    }
  });
  if (!(by.contra_ataque.points.stronger > eq.points.stronger)) {
    errors.push(`[Equilíbrio Tático] Contra-ataque não rende mais contra rival forte (${fmt(by.contra_ataque.points.stronger)} vs ${fmt(eq.points.stronger)}).`);
  }
  if (!(by.retranca.points.winning > eq.points.winning)) {
    errors.push(`[Equilíbrio Tático] Retranca não segura vantagem no fim (${fmt(by.retranca.points.winning)} vs ${fmt(eq.points.winning)}).`);
  }
  if (!(by.tudo_ou_nada.points.losing > eq.points.losing)) {
    errors.push(`[Equilíbrio Tático] Tudo ou Nada não ajuda quem está perdendo no fim (${fmt(by.tudo_ou_nada.points.losing)} vs ${fmt(eq.points.losing)}).`);
  }
  if (!(by.tudo_ou_nada.points.equal < eq.points.equal)) {
    errors.push('[Equilíbrio Tático] Tudo ou Nada pelos 90 minutos deveria render menos que o Equilibrado.');
  }
  if (eq.endFatigue > ENGINE_CONFIG.liveFatigueThreshold) {
    errors.push(`[Cansaço] Equilibrado termina acima do limite sem punição (${eq.endFatigue.toFixed(1)}%).`);
  }
  // O Tudo ou Nada dura só 20 minutos, e por isso fica fora da escada
  for (let i = 0; i < rows.length - 1; i++) {
    if (rows[i].endFatigue <= (i > 0 ? rows[i - 1].endFatigue : 0)) {
      errors.push(`[Cansaço] ${rows[i].tacticId} deveria cansar mais que a postura anterior (${rows[i].endFatigue.toFixed(1)}%).`);
    }
  }
  return rows;
}

const RIVAL_STYLE_IDS = Object.keys(RIVAL_STYLES);
/** Quanto os pontos de quem fica no Equilibrado podem mudar com o rival que pensa. */
const RIVAL_POINTS_TOLERANCE = 0.1;

/** Pontos por jogo no Equilibrado, com o rival parado ou pensando. Confere também o ritmo das trocas. */
function playAgainstRival(edge, isThinking, matches, errors) {
  let points = 0;
  for (let i = 0; i < matches; i++) {
    const userSide = i % 2 ? 'home' : 'away';
    const [user, opp] = [{ id: 911, name: 'Teste', abbr: 'TST', str: 75 + edge / 2, div: 0 }, { id: 912, name: 'Rival', abbr: 'RIV', str: 75 - edge / 2, div: 0 }];
    const session = createLiveMatchSession(...(userSide === 'home' ? [user, opp] : [opp, user]), { userSide });
    if (isThinking) addRival(session, { style: RIVAL_STYLE_IDS[i % RIVAL_STYLE_IDS.length], need: i % 10 === 0 ? -1 : i % 10 < 7 ? 0 : i % 10 < 9 ? 1 : 2, seed: i });
    let changedAt = 0;
    while (session.minute < 90) {
      const change = stepLiveMatchMinute(session).find(ev => ev.type === 'rival_tactic');
      if (!change) continue;
      if (change.min - changedAt < MIN_BETWEEN_CHANGES || change.side === userSide || !TACTICS_CONFIG[change.tacticId]) {
        errors.push(`[Rival] Troca de postura fora da regra no minuto ${change.min}.`);
      }
      changedAt = change.min;
    }
    const lead = userSide === 'home' ? session.hg - session.ag : session.ag - session.hg;
    points += lead > 0 ? 3 : lead === 0 ? 1 : 0;
  }
  return points / matches;
}

/** Rival que pensa: estilos dos 80 clubes, trocas dentro da regra, a mesma dificuldade e a leitura do campeonato. */
function validateRival(errors) {
  for (const style of RIVAL_STYLE_IDS) {
    const counts = [0, 1, 2, 3].map(div => Array.from({ length: 20 }, (_, i) => getRivalStyle(div * 20 + i)).filter(id => id === style).length);
    if (counts.some(count => count === 0)) errors.push(`[Rival] Nenhum clube de alguma série joga no estilo ${style}.`);
  }
  for (const edge of [-8, 0, 8]) {
    const [still, thinking] = [false, true].map(isThinking => playAgainstRival(edge, isThinking, 9000, errors));
    if (Math.abs(still - thinking) > RIVAL_POINTS_TOLERANCE) {
      errors.push(`[Rival] A dificuldade mudou com ${edge} de força: ${still.toFixed(2)} e ${thinking.toFixed(2)} pontos por jogo.`);
    }
  }
  const state = createNewUniverse(null, { needsClubSelection: false });
  state.followedClubId = state.clubs[25].id;
  while (state.dateIndex < state.calendar.length) {
    const match = findFollowedMatchOnDate(state, state.calendar[state.dateIndex]);
    if (match) {
      const context = getRivalContext(state, match);
      const text = describeRival(getClubById(state, match.userSide === 'home' ? match.awayId : match.homeId), context);
      if (![-1, 0, 1, 2].includes(context.need) || text.includes('undefined')) errors.push(`[Rival] Leitura do campeonato inválida: ${text}`);
    }
    executeCurrentDate(state);
  }
}

/** Ordens do banco: uma por tempo, pelos minutos certos, sem valer com o Tudo ou Nada nem mudar quem não as usa. */
function validateBench(errors) {
  const fail = text => errors.push(`[Banco] ${text}`);
  const [home, away] = [911, 912].map(id => ({ id, name: `Clube ${id}`, abbr: 'TST', str: 74, div: 0 }));
  for (const orderId of ORDER_IDS) {
    const session = createLiveMatchSession(home, away, { userSide: 'home' });
    addRival(session, { style: 'toque', need: 0, seed: 3 });
    const plain = computeMinuteLambdas(session);
    while (session.minute < 20) advanceSessionMinute(session);
    if (getBenchEffect(session).own !== 1 || getActiveOrder(session)) fail('Há efeito sem ordem.');
    if (!giveOrder(session, orderId).given || giveOrder(session, orderId).given) fail('A mesma ordem valeu duas vezes.');
    session.rival.tactic = 'equilibrado';
    const now = computeMinuteLambdas(session);
    session.orders = [];
    const before = computeMinuteLambdas(session);
    session.orders = [{ id: orderId, from: 20 }];
    const { own, other } = ORDERS[orderId];
    if (!(plain.lH > 0) || Math.abs(now.lH / before.lH - own) > 0.001 || Math.abs(now.lA / before.lA - other) > 0.001) fail(`${orderId}: o motor não aplicou a ordem.`);
    while (session.minute < 20 + ORDER_MINUTES) advanceSessionMinute(session);
    if (getActiveOrder(session) || !getOrderBlock(session)) fail('A ordem não terminou na hora ou liberou outra no mesmo tempo.');
    while (session.minute < 45) advanceSessionMinute(session);
    if (!giveOrder(session, orderId).given) fail('O 2º tempo não liberou a ordem.');
    session.tactic = ALL_IN;
    if (getActiveOrder(session) || giveOrder(session, orderId).given) fail('Há ordem junto com o Tudo ou Nada.');
  }
}

/** Conversa de intervalo: lê o resultado pelos dois lados, tem uma resposta certa em cada caso e vale só até os 60. */
function validateTeamTalk(errors) {
  const fail = text => errors.push(`[Intervalo] ${text}`);
  const cases = [[0, -1, 'below'], [0, 0, 'within'], [0, 1, 'above'], [10, 0, 'below'], [-10, 0, 'above'], [10, 1, 'within'], [-10, -1, 'within']];
  for (const [gap, lead, mood] of cases) {
    for (const userSide of ['home', 'away']) {
      const sign = userSide === 'home' ? 1 : -1;
      const session = { userSide, effH: 70 + gap * sign, effA: 70, hg: lead * sign > 0 ? 1 : 0, ag: lead * sign < 0 ? 1 : 0, minute: 45 };
      if (readHalftime(session).mood !== mood) fail(`vantagem ${gap} e saldo ${lead} deveria ser ${mood}.`);
      const reactions = TALK_IDS.map(id => getTalkReaction({ id, mood }));
      if (reactions.filter(reaction => reaction === 'good').length !== 1 || !reactions.includes('bad')) fail(`${mood} precisa de uma conversa certa e de uma errada.`);
      if (!giveTeamTalk(session, 'lift') || giveTeamTalk(session, 'calm')) fail('A conversa valeu duas vezes.');
      const isOn = getBenchEffect({ ...session, minute: 59 }).own !== 1;
      if (!isOn || getBenchEffect({ ...session, minute: 60 }).own !== 1) fail('O efeito não terminou aos 60 minutos.');
    }
  }
}

/** Tudo ou Nada: uma vez por jogo, pelo tempo certo, com a sorte combinada; e o time que cobre o expulso. */
function validateAllIn(errors) {
  const [home, away] = [911, 912].map(id => ({ id, name: `Clube ${id}`, abbr: 'TST', str: 74, div: 0 }));
  const matches = 4000;
  let fires = 0;
  for (let i = 0; i < matches; i++) {
    const session = createLiveMatchSession(home, away, { userSide: i % 2 ? 'home' : 'away' });
    while (session.minute < 40) stepLiveMatchMinute(session);
    setLiveMatchTactic(session, ALL_IN);
    const kinds = [];
    while (session.minute < 90) kinds.push(...stepLiveMatchMinute(session).filter(ev => ev.type === 'all_in').map(ev => ev.kind));
    const run = session.allIn[session.userSide];
    fires += run.isFire;
    const isRight = run.endedAt - run.from === ALL_IN_RULES.minutes && session.tactic === 'equilibrado' && isAllInSpent(session, session.userSide)
      && kinds.join() === `${run.isFire ? 'fire' : 'bust'},over` && setLiveMatchTactic(session, ALL_IN).blocked;
    if (!isRight) {
      errors.push('[Tudo ou Nada] A aposta não seguiu a regra de uma vez por jogo, pelo tempo certo.');
      break;
    }
  }
  if (Math.abs(fires / matches - ALL_IN_RULES.chance) > 0.04) errors.push(`[Tudo ou Nada] Pegou fogo em ${(100 * fires / matches).toFixed(1)}% das vezes.`);

  const { state } = createMatchSim(5, {
    getFlow: () => EVEN_FLOW, getPace: () => ({ home: 1.2, away: 1.2 }), start: { minute: 50, score: { home: 0, away: 0 }, reds: { home: 1, away: 0 } }
  });
  const roles = state.players.filter(p => p.side === 'home' && p.n).map(p => p.role);
  if (![1, 2, 3].every(role => roles.includes(role))) errors.push('[Campo] Ninguém cobriu o lugar do expulso.');
}

/** Parte dos lugares ocupada em cada nível, para a torcida espalhada e para o setor estreito dos visitantes. */
const SEAT_SHARES = [0.12, 0.35, 0.6, 0.82, 0.96];

/** Som da torcida: cada lance mexe com a torcida certa, e a chave de Opções vem ligada e aceita ser desligada. */
function validateCrowdSound(errors) {
  const expected = [
    [{ type: 'goal', kind: 'placed', side: 'away' }, 'roar:away'],
    ...['save', 'woodwork', 'line', 'wide'].map(kind => [{ type: 'chance', kind, side: 'home' }, 'groan:home']),
    [{ type: 'yellow_card', side: 'home' }, 'boo:home'], [{ type: 'red_card', side: 'away' }, 'boo:away'],
    [{ type: 'halftime' }, null], [{ type: 'scene', kind: 'care', side: 'home' }, null]
  ];
  const name = reaction => reaction && `${reaction.kind}:${reaction.side}`;
  for (const [ev, reaction] of expected) {
    if (name(getCrowdReaction(ev)) !== reaction) errors.push(`[Som] Reação errada em ${ev.type}/${ev.kind ?? '-'}: ${name(getCrowdReaction(ev))}.`);
  }
  for (const outcome of ['goal', 'save', 'post', 'miss']) {
    if (name(getKickReaction({ outcome, side: 'home' })) !== `${outcome === 'goal' ? 'roar' : 'groan'}:home`) errors.push(`[Som] Reação errada no pênalti: ${outcome}.`);
  }
  if (!sanitizePrefs({}).crowdSound || sanitizePrefs({ crowdSound: false }).crowdSound) errors.push('[Som] A chave do som da torcida não guarda a escolha.');
}

/** Lotação: só lê o campeonato, não gasta sorteio, usa os cinco níveis, e cada nível ocupa a parte certa dos lugares. */
function validateCrowd(errors) {
  for (const [isNarrow, first, last] of [[false, -80, 75], [true, -69, -61]]) {
    const seats = [];
    for (let i = first; i <= last; i++) for (let row = 0; row < 42; row++) seats.push(CROWD_LEVELS.map((_, level) => isSeatTaken(level, i, row, isNarrow)));
    SEAT_SHARES.forEach((share, level) => {
      const real = seats.filter(seat => seat[level]).length / seats.length;
      if (Math.abs(real - share) > 0.04) errors.push(`[Lotação] ${CROWD_LEVELS[level]}: ${Math.round(real * 100)}% dos lugares, esperado ${Math.round(share * 100)}%.`);
    });
    if (seats.some(seat => seat.some((isTaken, level) => isTaken && level < FULL_HOUSE && !seat[level + 1]))) errors.push('[Lotação] Alguém some quando a casa enche.');
  }

  const st = createNewUniverse(null, { needsClubSelection: false });
  const seen = new Set();
  const reasons = new Set();
  while (st.dateIndex < st.calendar.length) {
    const date = st.calendar[st.dateIndex];
    if (date.type === 'league') {
      const before = JSON.stringify(st);
      const { random } = Math;
      let draws = 0;
      Math.random = () => {
        draws++;
        return random();
      };
      try {
        st.leagues.forEach(league => league.rounds[date.round].forEach(match => Object.values(getCrowd(st, date, match)).forEach(({ level, reason }) => {
          seen.add(level);
          reasons.add(reason);
          if (isDerby(st, match) !== (reason === 'dia de clássico')) errors.push('[Lotação] O motivo não bate com o dia de clássico.');
        })));
      } finally {
        Math.random = random;
      }
      if (draws || JSON.stringify(st) !== before) {
        errors.push('[Lotação] O cálculo mexeu no campeonato ou nos sorteios.');
        return;
      }
    }
    executeCurrentDate(st);
  }
  if (CROWD_LEVELS.some((_, level) => !seen.has(level)) || seen.size !== CROWD_LEVELS.length) {
    errors.push(`[Lotação] Níveis vistos numa temporada: ${[...seen].sort().join(', ')}.`);
  }
  if (reasons.size < 8 || [...reasons].some(reason => !reason || /undefined|NaN|null/.test(reason))) {
    errors.push(`[Lotação] Motivos vistos numa temporada: ${[...reasons].join('; ')}.`);
  }
}

/** Dia de clássico: as duas torcidas sobem um nível, até o lotado, e nada mais muda. */
function validateDerbyCrowd(errors) {
  const st = createNewUniverse(null, { needsClubSelection: false });
  const calm = structuredClone(st);
  calm.rivalries = [];
  calm.clubs.forEach(club => { club.city = `Cidade ${club.id}`; });
  let derbies = 0;
  while (st.dateIndex < st.calendar.length) {
    const date = st.calendar[st.dateIndex];
    if (date.type === 'league' && date.round < 19) {
      for (const match of st.leagues.flatMap(({ rounds }) => rounds[date.round])) {
        const plain = getCrowd({ ...calm, leagues: st.leagues, cup: st.cup, supercup: st.supercup, clubs: st.clubs.map((club, i) => ({ ...club, city: calm.clubs[i].city })) }, date, match);
        const crowd = getCrowd(st, date, match);
        const extra = isDerby(st, match) ? 1 : 0;
        derbies += extra;
        if (['home', 'away'].some(side => crowd[side].level !== Math.min(FULL_HOUSE, plain[side].level + extra))) errors.push(`[Lotação] Nível errado em ${match.homeId} x ${match.awayId}, rodada ${date.round + 1}.`);
      }
    }
    executeCurrentDate(st);
  }
  if (derbies < 20) errors.push(`[Lotação] Só ${derbies} clássicos no primeiro turno.`);
}

/** Uniformes do pré-jogo: as quatro combinações valem para os dois times e o automático volta. */
function validatePreMatchKits(state, live, errors) {
  const [home, away] = [live.matchSession.homeId, live.matchSession.awayId].map(id => getClubById(state, id));
  const inField = () => {
    const kits = resolveMatchKitColors(home, away, live.kitChoice);
    return `${kits.home.uniform}x${kits.away.uniform}`;
  };
  const automatic = inField();
  for (const h of [1, 2]) for (const a of [1, 2]) {
    if (!setMatchKitChoice(state, live, 'home', h) || !setMatchKitChoice(state, live, 'away', a) || inField() !== `${h}x${a}`) {
      errors.push(`[Pré-jogo] A escolha de uniformes ${h}x${a} não foi respeitada.`);
    }
  }
  if (setMatchKitChoice(state, live, 'juiz', 1) || setMatchKitChoice(state, live, 'home', 3)) {
    errors.push('[Pré-jogo] Escolha de uniforme inválida foi aceita.');
  }
  setMatchKitChoice(state, live, null);
  if (inField() !== automatic) errors.push('[Pré-jogo] Automático não voltou à escolha do jogo.');
}

/** Passa pelas semanas sem jogo até a próxima com jogo. */
function advanceToMatchWeek(st) {
  while (!isMatchDate(st.calendar[st.dateIndex])) executeCurrentDate(st);
}

/** Pré-jogo: relógio parado, Equilibrado sempre e emissora trocada. */
function validatePreMatch(errors) {
  const st = createNewUniverse(null, { needsClubSelection: false });
  st.followedClubId = 0;
  advanceToMatchWeek(st);

  const first = prepareLiveSimulation(st);
  if (!first?.isPreMatch || !first.paused || first.matchSession?.minute !== 0) {
    errors.push('[Pré-jogo] A partida deveria abrir com o relógio parado.');
    return false;
  }
  setLiveMatchTactic(first.matchSession, 'ofensivo');

  if (!refreshPreMatchIntro(first) || first.feed.length === 0) {
    errors.push('[Pré-jogo] Trocar a emissora não refez a abertura.');
  }
  validatePreMatchKits(st, first, errors);
  first.isPreMatch = false;
  if (setMatchKitChoice(st, first, 'home', 2)) {
    errors.push('[Pré-jogo] O uniforme pôde ser trocado depois do início da partida.');
  }
  if (refreshPreMatchIntro(first)) {
    errors.push('[Pré-jogo] A abertura pôde ser refeita depois do início da partida.');
  }
  if (prepareLiveSimulation(st).matchSession.tactic !== 'equilibrado') {
    errors.push('[Pré-jogo] A postura do jogo anterior passou para o jogo seguinte.');
  }

  const limit = ENGINE_CONFIG.liveFatigueThreshold;
  if (getFatigueDisplay(limit).label !== 'Bom' || getFatigueDisplay(limit + 1).label !== 'Alto') {
    errors.push('[Cansaço] O aviso "Alto" não acompanha o limite usado pelo motor.');
  }
  return true;
}

/** Mapa do Perfil: 27 estados desenhados, leitura da UF e todos os clubes do catálogo localizados. */
function validateBrazilMap(state, errors) {
  const before = errors.length;
  const ufs = Object.keys(BRAZIL_STATES);
  const validPath = /^(M\d+ \d+h\d+v1h-\d+z)+$/;
  if (ufs.length !== 27 || !ufs.every(uf => validPath.test(BRAZIL_STATES[uf].path))) {
    errors.push(`[Mapa] Esperados 27 estados com desenho válido (encontrados: ${ufs.length}).`);
  }
  ufs.forEach(uf => {
    if ((renderStateHighlightMap(uf).match(/is-active/g) || []).length !== 1) {
      errors.push(`[Mapa] O estado ${uf} não ficou destacado no mapa.`);
    }
  });
  if (renderStateHighlightMap(null).includes('is-active')) {
    errors.push('[Mapa] Mapa sem UF não deveria destacar nenhum estado.');
  }
  state.clubs.forEach(club => {
    if (!getClubUf(club)) errors.push(`[Mapa] Clube sem UF reconhecida: ${club.name} (${club.city}).`);
  });
  const samples = [['Santos/SP', 'SP'], ['Santos - sp', 'SP'], ['Santos (SP)', 'SP'], ['Brasil/BR', null], ['Santos', null], ['', null]];
  samples.forEach(([city, expected]) => {
    if (getClubUf({ city }) !== expected) errors.push(`[Mapa] Leitura errada da UF em "${city}".`);
  });

  const total = list => list.reduce((sum, item) => sum + item.clubs.length, 0);
  ['all', 0, 1, 2, 3].forEach(div => {
    const clubs = div === 'all' ? state.clubs : state.clubs.filter(c => c.div === div);
    // Um clube sem UF entra no total, mas não em estado, região nem cidade
    const geo = getClubGeography([...clubs, { name: 'Sem UF', city: 'Brasil/BR' }]);
    const sizes = [geo.states, geo.regions, geo.cities].map(total);
    if (clubs.length !== (div === 'all' ? 80 : 20) || sizes.some(n => n !== clubs.length) || geo.unknown.length !== 1) {
      errors.push(`[Mapa dos Clubes] Totais errados no filtro ${div}: ${sizes.join('/')} de ${clubs.length}.`);
    }
    if (geo.states.some(st => st.clubs.length !== clubs.filter(c => c.city.endsWith(`/${st.uf}`)).length)) {
      errors.push(`[Mapa dos Clubes] Contagem por estado errada no filtro ${div}.`);
    }
  });
  return errors.length === before;
}

/**
 * Selos do Perfil logo após a virada, conferidos contra os anos de título e a lista de
 * promovidos, que são gravados por outro caminho.
 */
function validateClubBadges(state, errors, label) {
  const lastYear = state.year - 1;
  state.clubs.forEach(club => {
    const { titleKeys, climb } = getClubBadges(state, club);
    const expectedTitles = Object.keys(club.titleYears).filter(key => club.titleYears[key].includes(lastYear));
    if ([...titleKeys].sort().join() !== expectedTitles.sort().join()) {
      errors.push(`[Selos ${label}] ${club.name}: campeão de [${titleKeys}], esperado [${expectedTitles}].`);
    }
    const promoted = state.history[0].promoted.includes(club.id);
    const playedBefore = club.seasonHistory.filter(h => h.div === club.div).length > 0;
    const expectedClimb = promoted ? (playedBefore ? 'back' : 'first') : null;
    if (climb !== expectedClimb) {
      errors.push(`[Selos ${label}] ${club.name}: acesso "${climb}", esperado "${expectedClimb}".`);
    }
  });
}

/**
 * Cores do Gráfico de Evolução com cada clube no comando: em destaque, só ele tem cor; com
 * todas as cores, ninguém se confunde com ele. Inclui um clube com SVG próprio.
 */
function validateEvolutionColors(errors) {
  const before = errors.length;
  const st = createNewUniverse(null, { needsClubSelection: false });
  while (st.leagues[0].table[st.leagues[0].clubIds[0]].j < 3) executeCurrentDate(st);
  const neutrals = Object.values(CHART_NEUTRAL_COLORS);
  const readLines = (divIdx, options) => {
    const svg = renderPositionEvolutionChart(st, divIdx, { filter: 'all', ...options });
    return [...svg.matchAll(/<polyline data-club-id="(\d+)" fill="none" stroke="([^"]+)"[^>]*>(?:<polyline class="club-line-stripe" fill="none" stroke="([^"]+)")?/g)]
      .map(([, id, color, stripe]) => ({ id: Number(id), color, stripe }));
  };

  // Nas quatro séries e nos dois temas, nenhum par de linhas pode ficar igual aos olhos
  st.leagues.forEach(league => ['light', 'dark'].forEach(theme => {
    const lines = [...assignClubLines(league.clubIds.map(id => getClubById(st, id)), theme, CHART_NEUTRAL_COLORS[theme])];
    lines.forEach(([idA, a], i) => lines.slice(0, i).forEach(([idB, b]) => {
      if (getLineDifference(a, b) < MIN_LINE_DIFFERENCE * 0.8) {
        errors.push(`[Evolução] Linhas iguais no tema ${theme}: ${getClubById(st, idA).name} e ${getClubById(st, idB).name}.`);
      }
    }));
  }));

  const svgClub = st.clubs.find(c => !c.kits); // com camisas próprias, elas valem mais que o SVG
  svgClub.crest.customSvg = '<svg viewBox="0 0 10 10"><path fill="#7c3aed" d="M0,0H10V10H0Z"/><path fill="#ffffff" d="M2,2H8V8H2Z"/></svg>';
  ['light', 'dark'].forEach(theme => {
    if (getAccessibleClubColor(svgClub, theme) !== (theme === 'light' ? '#7c3aed' : '#ffffff')) {
      errors.push(`[Evolução] A cor do SVG próprio não foi usada no tema ${theme}.`);
    }
  });
  if (extractColorsFromCustomSvg('<svg><path fill="red"/></svg>').length !== 0) {
    errors.push('[Evolução] Extrator reconheceu cor por nome, o que não era esperado.');
  }

  st.clubs.forEach(club => {
    st.followedClubId = club.id;
    const highlighted = readLines(club.div, {});
    const mine = highlighted.find(l => l.id === club.id);
    const others = highlighted.filter(l => l.id !== club.id);
    if (highlighted.length !== 20 || neutrals.includes(mine.color) || !others.every(l => neutrals.includes(l.color))) {
      errors.push(`[Evolução] Destaque incorreto com ${club.name} no comando.`);
    }
    const colored = readLines(club.div, { showAllColors: true });
    const clash = colored.find(l => l.id !== club.id && getLineDifference(l, mine) < MIN_LINE_DIFFERENCE);
    if (clash) errors.push(`[Evolução] ${getClubById(st, clash.id).name} se confunde com ${club.name}.`);
  });

  const otherDivision = readLines((getClubById(st, st.followedClubId).div + 1) % 4, {});
  if (otherDivision.every(l => neutrals.includes(l.color))) {
    errors.push('[Evolução] Série sem o clube do jogador deveria mostrar as cores de todos.');
  }
  return errors.length === before;
}

/**
 * Jogos do Perfil, data a data numa temporada: a liga bate com a tabela oficial, a Copa com a
 * campanha, e só quem está no chaveamento seguinte (ou ainda vai entrar) tem Copa pela frente.
 */
function validateClubSeasonGames(errors) {
  const before = errors.length;
  const st = createNewUniverse(null, { needsClubSelection: false });
  const check = () => {
    const nextStage = st.cup.stages.find(stage => stage.matches.some(m => !m.played));
    const alive = new Set((nextStage ? nextStage.matches : []).flatMap(m => [m.homeId, m.awayId]));
    if (nextStage && st.cup.stages.indexOf(nextStage) < 2) st.cup.seededSerieAIds.forEach(id => alive.add(id));

    st.clubs.forEach(club => {
      const games = getClubSeasonGames(st, club.id);
      const byKind = kind => games.filter(g => g.kind === kind);
      const row = st.leagues[club.div].table[club.id];
      const league = summarizeClubGames(byKind('league'), club.id);
      const cup = summarizeClubGames(byKind('cup'), club.id);
      const campaign = getCupCampaign(st, club.id);
      const cupAhead = byKind('cup').filter(g => !g.match || !g.match.played);
      const inSupercup = [st.supercup.homeId, st.supercup.awayId].includes(club.id);
      const isFinal = nextStage === st.cup.stages[st.cup.stages.length - 1];
      const waitsEntry = alive.has(club.id) && !byKind('cup').some(g => g.match);
      const expectedAhead = !alive.has(club.id) ? 0 : isFinal || waitsEntry ? 1 : 2;

      const ok = byKind('league').length === 38 &&
        Object.keys(league).every(key => league[key] === row[key]) &&
        Object.keys(cup).every(key => cup[key] === campaign[key]) &&
        cupAhead.length === expectedAhead &&
        byKind('supercup').length === (inSupercup ? 1 : 0);
      if (!ok) errors.push(`[Jogos do Perfil] ${club.name}, data ${st.dateIndex}: lista não bate com a tabela ou com a Copa.`);
    });
  };

  check();
  while (st.dateIndex < st.calendar.length) {
    executeCurrentDate(st);
    check();
  }
  return errors.length === before;
}

/** Um jogo só: as semanas sem jogo passam sozinhas, e os saves dos dois modos antigos abrem sem a carreira. */
function validateSingleGame(errors) {
  const fail = msg => errors.push(`[Jogo único] ${msg}`);
  const noClub = createNewUniverse();
  skipWeeksWithoutGames(noClub);
  if (noClub.dateIndex !== 0) fail('O calendário andou antes da escolha do clube.');

  const st = createNewUniverse(null, { needsClubSelection: false });
  st.followedClubId = 0;
  for (let year = 0; year < 2; year++) {
    skipWeeksWithoutGames(st);
    if (st.dateIndex !== 2) fail(`O ano começou na semana ${st.dateIndex + 1}, e não na 3.`);
    while (st.dateIndex < st.calendar.length) {
      if (!isMatchDate(st.calendar[st.dateIndex])) fail(`Parou na semana ${st.dateIndex + 1}, sem jogo.`);
      executeCurrentDate(st);
      skipWeeksWithoutGames(st);
    }
    advanceToNextSeason(st);
  }

  for (const pureMode of [true, false]) {
    const old = { ...structuredClone(st), saveVersion: 21, pureMode, career: { clubId: 0, cash: 5000, cards: ['treino_fechado'] } };
    const migrated = migrateState(JSON.parse(JSON.stringify(old)));
    if (migrated.saveVersion !== CURRENT_SAVE_VERSION || 'career' in migrated || 'pureMode' in migrated) fail('O save antigo não perdeu a carreira.');
    if (migrated.year !== st.year || migrated.followedClubId !== 0 || migrated.history.length !== st.history.length) fail('O save antigo perdeu o campeonato.');
    if (migrated.dateIndex !== 2) fail('O save antigo abriu numa semana sem jogo.');
  }
}

/** O painel monta em qualquer ponto do ano, nas duas abas do centro e nas três da direita, sem dado faltando. */
function validatePanel(errors) {
  const st = createNewUniverse(null, { needsClubSelection: false });
  st.clubs.forEach(club => {
    const { background, ink } = getClubBannerColors(club);
    if (getContrastRatio(background, ink) < 4.5) errors.push(`[Painel] cabeçalho ilegível no ${club.name}.`);
  });
  if (new Set(ATTRIBUTES.map((_, i) => getTrainingTactic(i))).size !== ATTRIBUTES.length) {
    errors.push('[Painel] dois atributos dizem ser aprimorados pela mesma tática.');
  }

  const before = { ...uiState };
  try {
    Object.assign(uiState, { live: null, centralDateIndex: null, centralDiv: 3, centralTableDiv: 3, lastResult: null });
    // Série A, e Série D, que sai cedo da Copa e fica semanas sem jogar
    for (const clubId of [0, 79]) {
      const year = createNewUniverse(null, { needsClubSelection: false });
      year.followedClubId = clubId;
      skipWeeksWithoutGames(year);
      for (;;) {
        const isOver = year.dateIndex >= year.calendar.length;
        for (const [panelCenter, panelSide] of [['team', 'summary'], ['round', 'table'], ['round', 'news']]) {
          Object.assign(uiState, { panelCenter, panelSide, panelAttribute: year.dateIndex % ATTRIBUTES.length });
          const html = renderTopbarHtml(year) + renderPanelHtml(year);
          if (/undefined|NaN|\[object|>null</.test(html)) errors.push(`[Painel] dado faltando na data ${year.dateIndex + 1}, aba ${panelCenter}/${panelSide}, clube ${clubId}.`);
          if (html.split('data-action="advance"').length !== 2) errors.push(`[Painel] o botão de avançar não é um só na data ${year.dateIndex + 1}.`);
        }
        if (isOver) break;
        executeCurrentDate(year);
        skipWeeksWithoutGames(year);
      }
      const league = year.leagues[getClubById(year, clubId).div];
      const positions = league.clubIds.map(id => getLeaguePosition(year, id)).sort((a, b) => a - b);
      if (positions.some((position, i) => position !== i + 1)) errors.push('[Painel] posições repetidas na liga.');
    }
  } finally {
    Object.assign(uiState, before);
  }
}

/** As janelas das seções montam no começo, no meio e no fim do ano, com todos os filtros, sem dado faltando. */
function validateSections(errors) {
  const before = { ...uiState };
  const views = {
    agenda: ['all', 'league', 'cup', 'supercup'].map(agendaFilter => ({ agendaFilter })),
    tables: [0, 3].map(tableDiv => ({ tableDiv, tableRound: -1 })),
    cup: [{ cupView: null }, { cupView: 'prelim', cupPrelimStage: 2 }, { cupView: 'final' }],
    clubs: ['pos', 'str', ...ATTRIBUTES.map(({ key }) => key)].map((clubsSort, i) => ({ clubsSort, clubsDiv: i % 2 ? 'all' : '0', clubsSearch: '' })),
    champions: [{}],
    finance: [{}],
    rivals: [{}],
    duel: [{ duelClubId: null }, { duelClubId: 1 }, { duelClubId: 79 }],
    stadium: [{}],
    tactics: [{}],
    market: ATTRIBUTES.map((_, marketAttribute) => ({ marketAttribute })),
    ranking: ['national', 'allTime', 'serieA', 'cup'].map(rankingMode => ({ rankingMode, rankingDivFilter: 'all', rankingSearch: '' })),
    charts: [{ chartDiv: 0 }, { chartDiv: 3, mapDiv: 3 }]
  };
  try {
    const st = createNewUniverse(null, { needsClubSelection: false });
    st.followedClubId = 0;
    for (let year = 0; year < 2; year++) {
      skipWeeksWithoutGames(st);
      for (;;) {
        const isOver = st.dateIndex >= st.calendar.length;
        if (isOver || st.dateIndex % 12 === 2) {
          SECTION_IDS.forEach(id => views[id].forEach(view => {
            Object.assign(uiState, view);
            if (/undefined|NaN|\[object|>null</.test(renderSectionHtml(st, id))) {
              errors.push(`[Janelas] dado faltando em ${id}, ${JSON.stringify(view)}, data ${st.dateIndex + 1} de ${st.year}.`);
            }
          }));
          Object.assign(uiState, { agendaFilter: 'all', clubsSort: 'pos', clubsDiv: 'all' });
          const agenda = renderSectionHtml(st, 'agenda');
          const games = getClubSeasonGames(st, 0);
          if (agenda.split('class="agenda-date"').length - 1 !== games.length) errors.push('[Janelas] a Agenda não mostra todos os jogos do clube.');
          if (agenda.split('is-next-game').length - 1 !== (games.some(({ match }) => match && !match.played) ? 1 : 0)) errors.push('[Janelas] a Agenda não marca um só próximo jogo.');
          if (games.some(({ dateIdx, match }) => match && match.played !== dateIdx < st.dateIndex)) errors.push('[Janelas] semana errada num jogo da Agenda.');
          if (renderSectionHtml(st, 'clubs').split('data-action="open-club-modal"').length - 1 !== st.clubs.length) errors.push('[Janelas] Clubes não mostra todos os clubes.');
        }
        if (isOver) break;
        executeCurrentDate(st);
        skipWeeksWithoutGames(st);
      }
      advanceToNextSeason(st);
    }
  } finally {
    Object.assign(uiState, before);
  }
}

/** Rivais: os permanentes não mudam, os do campo nascem e acabam, e o retrospecto é a soma dos jogos. Nada disso gasta sorteio. */
function validateRivalries(errors) {
  const fail = msg => errors.push(`[Rivais] ${msg}`);
  const st = createNewUniverse(null, { needsClubSelection: false });
  st.followedClubId = 30;
  const club = getClubById(st, 30);
  const [city, far] = [getClubById(st, 0), getClubById(st, 79)];
  if (!needsRival(st, club) || chooseRival(st, club, club.id) || canChooseRival(city, getClubById(st, 3))) fail('a escolha aceitou o próprio clube ou um da mesma cidade.');
  if (!chooseRival(st, club, far.id) || needsRival(st, club) || chooseRival(st, club, 0)) fail('a escolha não ficou, ou pôde ser trocada.');
  if (suggestRivals(st, club).some(rival => !canChooseRival(club, rival))) fail('sugestão que não pode ser escolhida.');

  const sums = new Map();
  const changed = new Set();
  const { random } = Math;
  for (let year = 0; year < 6; year++) {
    while (st.dateIndex < st.calendar.length) executeCurrentDate(st);
    for (const { homeId, awayId, hg, ag } of [...st.leagues.flatMap(({ rounds }) => rounds.flat()), ...st.cup.stages.flatMap(({ matches }) => matches), st.supercup]) {
      for (const [own, other, gf, ga] of [[homeId, awayId, hg, ag], [awayId, homeId, ag, hg]]) {
        const key = `${own}-${other}`;
        const sum = sums.get(key) ?? { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
        sum.j += 1;
        sum[gf > ga ? 'v' : gf === ga ? 'e' : 'd'] += 1;
        sum.gp += gf;
        sum.gc += ga;
        sums.set(key, sum);
      }
    }
    let draws = 0;
    Math.random = () => {
      draws += 1;
      return random();
    };
    try {
      const closed = structuredClone(st);
      const before = JSON.stringify(getDuel(closed, 30, 31));
      closeMeetings(closed);
      closed.leagues = [];
      closed.cup.stages = [];
      closed.supercup.played = false;
      if (JSON.stringify(getDuel(closed, 30, 31)) !== before) fail(`o retrospecto mudou ao fechar ${st.year}.`);
    } finally {
      Math.random = random;
    }
    if (draws) fail('o retrospecto gastou sorteio.');
    for (const id of [0, 30, 79]) {
      for (const [rivalId, duel] of getDuels(st, id)) {
        if (JSON.stringify(duel) !== JSON.stringify(sums.get(`${id}-${rivalId}`))) fail(`retrospecto errado entre ${id} e ${rivalId} em ${st.year}.`);
      }
    }
    if (getRivalry(st, 30, 79) !== 'chosen' || getRivalry(st, 79, 30) !== 'chosen' || getRivalry(st, 0, 3) !== 'city') fail(`um rival permanente mudou em ${st.year}.`);
    if (!getRivals(st, 30)[0]?.isPermanent) fail('o rival escolhido não vem primeiro.');
    const before = new Set(st.rivalries.filter(row => row[3]).map(row => `${row[0]}-${row[1]}`));
    advanceToNextSeason(st);
    st.rivalries.filter(row => row[3] && !before.has(`${row[0]}-${row[1]}`)).forEach(() => changed.add('born'));
    if ([...before].some(key => !st.rivalries.some(row => row[3] && `${row[0]}-${row[1]}` === key))) changed.add('gone');
  }
  if (changed.size < 2) fail(`em 6 anos, faltou nascer ou acabar rivalidade (${[...changed].join(', ')}).`);
  if (isDerby(st, { homeId: 30, awayId: 30 })) fail('um clube é rival dele mesmo.');
  if (judgeDuel({ j: 6, v: 5, d: 1 }) !== 'customer' || judgeDuel({ j: 6, v: 1, d: 5 }) !== 'nemesis' || judgeDuel({ j: 5, v: 5, d: 0 }) !== null) fail('a conta do freguês está errada.');

  const loaded = migrateState(JSON.parse(JSON.stringify(st)));
  if (['rivalries', 'meetings', 'reports'].some(key => JSON.stringify(loaded[key]) !== JSON.stringify(st[key])) || getClubById(loaded, 30).rivalId !== far.id) fail('o save não guardou tudo.');
  const old = JSON.parse(JSON.stringify(st));
  Object.assign(old, { saveVersion: 28, rivalries: undefined, meetings: undefined, reports: undefined });
  const migrated = migrateState(old);
  if (!migrated.rivalries.some(row => row[3]) || migrated.meetings.length || !Array.isArray(migrated.reports)) fail('um save anterior não ganhou as rivalidades.');
}

/** Súmulas: uma por jogo do clube comandado, com o mesmo placar e os mesmos gols, e os números só nos jogos ao vivo. */
function validateReports(errors) {
  const fail = msg => errors.push(`[Súmula] ${msg}`);
  const st = createNewUniverse(null, { needsClubSelection: false });
  st.followedClubId = 5;
  while (st.dateIndex < st.calendar.length) {
    const info = findFollowedMatchOnDate(st, st.calendar[st.dateIndex]);
    const isLive = st.dateIndex === 10 && info;
    const live = isLive ? prepareLiveSimulation(st) : null;
    if (live) {
      const field = createMatchField(live.matchSession, { seed: 11 });
      field.finish();
      live.precomputed[live.matchSession.matchKey] = finalizeLiveMatch(live.matchSession);
      live.precomputed.report = { stats: field.getStats(), tactic: 'ofensivo', cards: live.matchSession.cards ?? [] };
    }
    const { dateIndex } = st;
    executeCurrentDate(st, live?.precomputed);
    if (!info) continue;
    const report = readReport(st.reports.at(-1));
    const { hg, ag, events, ph } = info.match;
    if (report.dateIdx !== dateIndex || report.hg !== hg || report.ag !== ag || (report.ph ?? null) !== (ph ?? null) || report.goals.length !== events.length) fail(`não bate com o jogo da data ${dateIndex}.`);
    if (!report.crowd || Boolean(report.live) !== Boolean(isLive)) fail(`lotação ou números errados na data ${dateIndex}.`);
    if (report.live && (report.live.tactic !== 'ofensivo' || report.live.cards.length !== live.matchSession.yellowHome + live.matchSession.yellowAway + live.matchSession.redHome + live.matchSession.redAway)) fail('postura ou cartões da partida ao vivo não ficaram.');
    if (/undefined|NaN|\[object|>null</.test(renderReportHtml(st, st.reports.length - 1))) fail(`dado faltando na janela, data ${dateIndex}.`);
  }
  const games = getClubSeasonGames(st, 5);
  if (st.reports.length !== games.length) fail(`${st.reports.length} súmulas para ${games.length} jogos.`);
  const [{ match }] = games;
  if (!getReportsBetween(st, match.homeId, match.awayId).length) fail('o confronto direto não achou a súmula.');
}

/** O dinheiro fecha em toda data, só existe no clube do jogador e sobrevive à virada e ao save. */
function validateFinance(errors) {
  const fail = msg => errors.push(`[Dinheiro] ${msg}`);
  for (const clubId of [0, 25, 50, 79]) {
    const st = createNewUniverse(null, { needsClubSelection: false });
    const club = getClubById(st, clubId);
    st.followedClubId = clubId;
    for (let year = 0; year < 2; year++) {
      const start = getFinance(club).cash;
      if (year === 0 && start !== Math.round(FINANCE_RULES.startCash * FINANCE_RULES.divScale[club.div])) fail(`caixa inicial errado no clube ${clubId}.`);
      while (st.dateIndex < st.calendar.length) {
        const date = st.calendar[st.dateIndex];
        const before = getFinance(club).cash;
        const payroll = getPayroll(club);
        executeCurrentDate(st);
        const { cash, last, book } = getFinance(club);
        const { byKind, net } = sumCashMonths(book);
        if (!Number.isInteger(cash) || cash - start !== net) fail(`o livro não fecha na data ${st.dateIndex} de ${st.year}, clube ${clubId}.`);
        if (isMatchDate(date) && cash !== before && cash - before !== last) fail(`o saldo da última data está errado na data ${st.dateIndex}, clube ${clubId}.`);
        if (date.type === 'league' && payroll <= 0) fail(`folha vazia no clube ${clubId}.`);
        if ((byKind.payroll ?? 0) > 0 || (byKind.gate ?? 0) < 0 || (byKind.prize ?? 0) < 0) fail(`lançamento com o sinal trocado, clube ${clubId}.`);
      }
      const { byKind } = sumCashMonths(getFinance(club).book);
      if (!byKind.share || !byKind.gate || !byKind.prize || !byKind.payroll) fail(`faltou um tipo de lançamento em ${st.year}, clube ${clubId}.`);
      const { cash } = getFinance(club);
      advanceToNextSeason(st);
      const next = getFinance(club);
      if (next.cash !== cash || next.years[0].cash !== cash || sumCashMonths(next.book).net !== 0) fail(`a virada mexeu no caixa do clube ${clubId}.`);
    }
    if (st.clubs.some(({ id, finance }) => finance && id !== clubId)) fail('um clube do computador ganhou caixa.');
    const saved = JSON.stringify(club.finance);
    if (JSON.stringify(getClubById(migrateState(JSON.parse(JSON.stringify(st))), clubId).finance) !== saved) fail('o save mudou o dinheiro.');
  }
  const old = createNewUniverse(null, { needsClubSelection: false });
  Object.assign(old, { saveVersion: 22, followedClubId: 3 });
  old.clubs[3].finance = { cash: 'muito' };
  const back = migrateState(old);
  if (back.saveVersion !== CURRENT_SAVE_VERSION || back.clubs[3].finance) fail('save da versão 22 não abriu limpo.');
  const older = createNewUniverse(null, { needsClubSelection: false });
  older.followedClubId = 3;
  while (older.clubs[3].allTime.gp < 2) executeCurrentDate(older);
  delete older.clubs[3].finance;
  const opened = migrateState({ ...older, saveVersion: 22 }).clubs[3].finance;
  if (opened?.works !== 0 || !(opened.cash > 0)) fail('o clube de um save antigo abriu com obra que não fez.');
}

/** O mercado abre nas semanas certas, cobra o que mostra, respeita os limites e mantém a força na média dos atributos. */
function validateMarket(errors) {
  const fail = msg => errors.push(`[Mercado] ${msg}`);
  if (ROLES.length !== ATTRIBUTES.length) fail('falta o nome do jogador de algum atributo.');

  const st = createNewUniverse(null, { needsClubSelection: false });
  const club = getClubById(st, 0);
  st.followedClubId = 0;
  skipWeeksWithoutGames(st);
  const openRounds = [];
  while (st.dateIndex < st.calendar.length) {
    const date = st.calendar[st.dateIndex];
    if (date.type === 'league' && getMarketWindow(st).isOpen) openRounds.push(date.round + 1);
    executeCurrentDate(st);
    skipWeeksWithoutGames(st);
  }
  if (openRounds.join() !== '1,2,3,20,21,22') fail(`aberto nas rodadas ${openRounds.join()}.`);
  if (getMarketWindow(st).isOpen || getDealsLeft(st, club) !== 0 || !getBuyBlock(st, club, 'titular', 0) || buyPlayer(st, club, 'titular', 0)) fail('abriu depois do fim do ano.');

  // Um clube rico em cada série: compra de cada nível, no mínimo e no máximo da faixa, e vende
  [12, 32, 52, 72].forEach((clubId, i) => {
    const year = createNewUniverse(null, { needsClubSelection: false });
    const own = getClubById(year, clubId);
    Object.assign(year, { followedClubId: clubId });
    own.rankPoints = 1e6;
    const birth = { str: own.str, attrs: own.attrs };
    skipWeeksWithoutGames(year);
    Object.keys(TIERS).forEach((tierId, j) => {
      moveCash(year, own, 'prize', 50000);
      own.finance.deals = [];
      Object.assign(own, birth);
      const attribute = (i + j) % ATTRIBUTES.length;
      for (const [random, points] of [[0, TIERS[tierId].min], [0.9999, TIERS[tierId].max]]) {
        const { str, attrs } = own;
        const [price, { cash }] = [getPrice(own, tierId), getFinance(own)];
        const deal = buyPlayer(year, own, tierId, attribute, () => random);
        if (!deal || deal.points !== points || getFinance(own).cash !== cash - price) fail(`${tierId} no clube ${clubId}: ${JSON.stringify(deal)}, preço ${price}.`);
        if (Math.abs(own.str - str - points / ATTRIBUTES.length) > 1e-6 || Math.abs(own.attrs[attribute] - attrs[attribute] - points) > 1e-6) fail(`${tierId} mudou o time errado no clube ${clubId}.`);
      }
      if (getDealsLeft(year, own) !== 0 || buyPlayer(year, own, tierId, attribute) || sellPlayer(year, own, attribute)) fail('passou do limite de negócios da janela.');
    });
    own.finance.deals = [];
    const [{ cash }, price, strength] = [getFinance(own), getSalePrice(own), own.str];
    sellPlayer(year, own, i);
    if (getFinance(own).cash !== cash + price || Math.abs(own.str - strength + MARKET_RULES.saleLoss / ATTRIBUTES.length) > 1e-6) fail(`venda errada no clube ${clubId}.`);
    validateClubAttributes([own], errors, 'depois do mercado');
    const back = getClubById(migrateState(JSON.parse(JSON.stringify(year))), clubId);
    if (back.str !== own.str || back.finance.deals.length !== 1) fail('o save perdeu o reforço.');

    own.finance.cash = getPrice(own, 'aposta') - 1;
    if (getBuyBlock(year, own, 'aposta', 0) !== 'Falta caixa') fail('comprou sem dinheiro.');
    own.rankPoints = -1;
    if (!getBuyBlock(year, own, 'craque', 0)?.includes('Ranking')) fail('craque aceitou clube de baixo do Ranking.');
    Object.assign(own, { str: ENGINE_CONFIG.maxStrength, attrs: ATTRIBUTES.map(() => ENGINE_CONFIG.maxStrength) });
    if (!getBuyBlock(year, own, 'aposta', 0)?.startsWith('Não cabe')) fail('passou do limite de força.');
    Object.assign(own, { str: ENGINE_CONFIG.minStrength, attrs: ATTRIBUTES.map(() => ENGINE_CONFIG.minStrength) });
    if (!getSaleBlock(year, own, 0)) fail('vendeu abaixo do limite de força.');
  });
}

/** Os clubes do computador negociam nas duas janelas, sem mexer na média da série nem no clube do jogador. */
function validateClubMarket(errors) {
  const fail = msg => errors.push(`[Mercado dos clubes] ${msg}`);
  const sum = (st, div) => st.clubs.filter(club => club.div === div).reduce((total, { str }) => total + str, 0);
  const st = createNewUniverse(null, { needsClubSelection: false });
  st.followedClubId = 5;
  const own = getClubById(st, 5);
  for (let year = 0; year < 3; year++) {
    skipWeeksWithoutGames(st);
    if (year > 0 && st.transfers?.key !== `${st.year}-1`) fail(`sem negócios no começo de ${st.year}.`);
    while (st.dateIndex < st.calendar.length) {
      const before = { key: st.transfers?.key, str: own.str, sums: [0, 1, 2, 3].map(div => sum(st, div)), all: new Map(st.clubs.map(({ id, str }) => [id, str])) };
      const result = executeCurrentDate(st);
      if (st.transfers?.key === before.key) continue;
      const { key, deals } = st.transfers;
      if (key !== `${st.year}-2` || result.round !== 18) fail(`a janela ${key} abriu na rodada ${result.round + 1}.`);
      if (deals.length !== CLUB_MARKET.dealsPerDiv * 4) fail(`${deals.length} negócios na janela ${key}.`);
      if (own.str !== before.str) fail('o clube do jogador entrou num negócio.');
      before.sums.forEach((total, div) => { if (Math.abs(sum(st, div) - total) > 1e-6) fail(`a média da série ${div} mudou.`); });
      if (deals.some(({ buyerId, sellerId }) => getClubById(st, buyerId).str <= before.all.get(buyerId) || getClubById(st, sellerId).str >= before.all.get(sellerId))) fail('um negócio não mudou a força dos dois.');
      const changes = deals.map(({ buyerId }) => Math.round(getClubById(st, buyerId).str - before.all.get(buyerId)));
      if (deals.some(({ isBig }, i) => changes[i] !== (isBig ? 2 : 1))) fail(`negócios de ${changes.join(', ')} pontos.`);
      if ([0, 1, 2, 3].some(div => deals.filter(deal => deal.div === div && deal.isBig).length !== 1)) fail('uma série ficou sem o negócio grande.');
      validateClubAttributes(st.clubs, errors, 'depois do mercado dos clubes');
      const news = getMarketNews(st);
      if (news.length !== 4 || news.some(({ title, joke }) => /undefined|null/.test(title + joke) || !joke)) fail('notícia do mercado com defeito.');
      const back = migrateState(JSON.parse(JSON.stringify(st)));
      if (JSON.stringify(back.transfers) !== JSON.stringify(st.transfers)) fail('o save perdeu os negócios.');
    }
    if (getMarketNews(st).length) fail('notícia de mercado com a janela fechada.');
    advanceToNextSeason(st);
  }
}

/** O estádio de cada clube nunca perde obra, passe ele de série ou de mão, e acompanha a série de quem sobe. */
function validateShownStadiums(errors) {
  const fail = msg => errors.push(`[Estádio na partida] ${msg}`);
  const st = createNewUniverse(null, { needsClubSelection: false });
  st.followedClubId = 30;
  skipWeeksWithoutGames(st);
  const read = () => st.clubs.map(({ id }) => getShownWorks(st, { homeId: id, isNeutral: false }));
  if (getShownWorks(st, { homeId: 70, isNeutral: true }) !== WORKS.length) fail('campo neutro sem estádio completo.');
  let before = read();
  while (getClubById(st, 30).allTime.gp === 0) executeCurrentDate(st);
  if (before[30] !== 0 || read()[30] !== 0) fail('o jogador começou com obra feita.');
  for (let year = 0; year < 6; year++) {
    advanceToNextSeason(st);
    const now = read();
    st.clubs.forEach(({ id, div, name }) => {
      if (now[id] < before[id]) fail(`${name} perdeu obra em ${st.year}.`);
      if (!getClubById(st, id).finance && now[id] < 3 - div) fail(`${name} joga na série ${div} com ${now[id]} obras.`);
    });
    before = now;
    // Troca de comando: o clube novo entrega o estádio que já tem, e o antigo guarda o dele
    st.followedClubId = (st.followedClubId + 23) % st.clubs.length;
    skipWeeksWithoutGames(st);
    executeCurrentDate(st);
    const after = read();
    if (after.some((works, id) => works < before[id])) fail(`uma troca de clube derrubou um estádio em ${st.year}.`);
    before = after;
  }
}

/** Obras cobram e rendem, o ingresso muda a torcida só em casa e só com o mercado aberto, e nada disso chega ao resultado. */
function validateStadium(errors) {
  const fail = msg => errors.push(`[Estádio] ${msg}`);
  const st = createNewUniverse(null, { needsClubSelection: false });
  const club = getClubById(st, 30);
  st.followedClubId = 30;
  skipWeeksWithoutGames(st);
  club.finance = { ...getFinance(club), cash: getWorkCost(club, 0) - 1 };
  if (buildNextWork(st, club)) fail('construiu sem dinheiro.');
  moveCash(st, club, 'prize', 50000);
  const bare = getGate(club, FULL_HOUSE);
  WORKS.forEach((work, i) => {
    const { cash } = getFinance(club);
    const cost = getWorkCost(club, i);
    if (buildNextWork(st, club) !== work || getFinance(club).cash !== cash - cost || getWorksDone(club) !== i + 1) fail(`obra ${i + 1} com defeito.`);
  });
  if (buildNextWork(st, club)) fail('fez uma quarta obra.');
  if (Math.abs(getGate(club, FULL_HOUSE) / bare - 1.54) > 0.02) fail(`três obras rendem ${(getGate(club, FULL_HOUSE) / bare).toFixed(2)} vezes.`);
  if (getGate(club, 2, { isNeutral: true }) !== getGate({ ...club, finance: { ...club.finance, works: 0 } }, 2, { isNeutral: true })) fail('a obra rendeu em campo neutro.');

  const previews = Object.keys(TICKETS).map(id => previewTicket(st, club, id));
  if (previews.some(preview => !preview) || previews[0].level < previews[1].level || previews[1].level < previews[2].level) fail('ingresso mais barato não enche mais.');
  const home = st.calendar.find(({ type, round }) => type === 'league' && st.leagues[club.div].rounds[round].some(({ homeId }) => homeId === 30));
  const game = st.leagues[club.div].rounds[home.round].find(({ homeId }) => homeId === 30);
  setTicket(st, club, 'caro');
  const own = getCrowd(st, home, game);
  const neutral = getCrowd(st, home, { ...game, isNeutral: true });
  st.followedClubId = 31;
  const others = getCrowd(st, home, game);
  const othersNeutral = getCrowd(st, home, { ...game, isNeutral: true });
  st.followedClubId = 30;
  if (own.home.level > others.home.level || own.away.level !== others.away.level) fail('o ingresso mexeu na torcida errada.');
  if (JSON.stringify(neutral) !== JSON.stringify(othersNeutral)) fail('o ingresso valeu em campo neutro.');
  const back = getClubById(migrateState(JSON.parse(JSON.stringify(st))), 30).finance;
  if (back.works !== WORKS.length || back.ticket !== 'caro') fail('o save perdeu a obra ou o ingresso.');
  while (getMarketWindow(st).isOpen) executeCurrentDate(st);
  if (setTicket(st, club, 'popular') || getFinance(club).ticket !== 'caro') fail('trocou o ingresso com o mercado fechado.');
}

/** A TV é uma preferência: as cinco valem, e um valor estranho volta para a tela larga. */
function validateTvChoice(errors) {
  const fail = msg => errors.push(`[Sua TV] ${msg}`);
  if (BROADCAST_LEVELS.length !== 5 || BROADCAST_LEVELS.some(tv => !tv.name || !tv.desc || !ICON_KEYS.includes(tv.iconKey))) fail('Catálogo de TVs incompleto.');
  if (DEFAULT_PREFS.tvLevel !== MODERN_TV_LEVEL) fail('O jogo não começa na tela larga.');
  BROADCAST_LEVELS.forEach((tv, level) => {
    if (sanitizePrefs({ tvLevel: String(level) }).tvLevel !== level) fail(`${tv.name} não pôde ser escolhida.`);
  });
  for (const odd of [undefined, null, '', 'length', -1, 9]) {
    if (sanitizePrefs({ tvLevel: odd }).tvLevel !== MODERN_TV_LEVEL) fail(`O valor ${odd} não voltou para a tela larga.`);
  }
}

/**
 * Calendário de 52 semanas: 46 com jogo, na ordem de sempre, e 6 sem. Semana sem jogo só
 * avança o tempo, e temporada começada com 46 datas termina assim e vira para 52.
 */
function validateSeasonWeeks(errors) {
  const st = createNewUniverse(null, { needsClubSelection: false });
  st.followedClubId = 0;
  const weeksWithoutMatch = st.calendar.flatMap((d, i) => isMatchDate(d) ? [] : [i + 1]);
  if (st.calendar.length !== 52 || weeksWithoutMatch.join() !== '1,2,25,26,51,52') {
    errors.push(`[Calendário] Esperadas 52 semanas, sem jogo em 1, 2, 25, 26, 51 e 52; encontradas ${st.calendar.length}, sem jogo em ${weeksWithoutMatch}.`);
  }
  const rounds = st.calendar.filter(d => d.type === 'league').map(d => d.round);
  const stages = st.calendar.filter(d => d.type === 'cup').map(d => d.stage);
  if (rounds.length !== 38 || rounds.some((r, i) => r !== i) || stages.join() !== '0,1,2,3,4,5,6' || st.calendar[49].type !== 'supercup') {
    errors.push('[Calendário] Rodadas, fases da Copa ou Supercopa fora de ordem.');
  }

  while (st.dateIndex < st.calendar.length) {
    const before = JSON.stringify({ ...st, dateIndex: 0 });
    const week = st.dateIndex + 1;
    const res = executeCurrentDate(st);
    const after = JSON.stringify({ ...st, dateIndex: 0 });
    if (st.dateIndex !== week) {
      errors.push(`[Calendário] A semana ${week} não avançou.`);
      return;
    }
    if (res.type === 'special' && after !== before) {
      errors.push(`[Calendário] A semana ${week}, sem jogo, mudou o jogo além de avançar o tempo.`);
    }
  }

  const old = createNewUniverse(null, { needsClubSelection: false });
  old.calendar = old.calendar.filter(isMatchDate);
  old.saveVersion = 8;
  const migrated = migrateState(JSON.parse(JSON.stringify(old)));
  if (migrated.saveVersion !== CURRENT_SAVE_VERSION || migrated.calendar.length !== 46) {
    errors.push('[Calendário] Temporada em andamento com 46 datas não foi mantida na migração.');
  }
  advanceToNextSeason(migrated);
  if (migrated.calendar.length !== 52) {
    errors.push(`[Calendário] A temporada seguinte à migração tem ${migrated.calendar.length} semanas, e não 52.`);
  }
}

/**
 * Placar ao vivo: a posição provisória, com todos os jogos no placar final, tem que
 * coincidir com a tabela oficial depois da rodada; e a campanha da Copa, com os jogos disputados.
 */
function validateLiveScoreboard(errors) {
  const st = createNewUniverse(null, { needsClubSelection: false });
  st.followedClubId = 0;
  let leagueRounds = 0;

  while (st.dateIndex < st.calendar.length) {
    const live = prepareLiveSimulation(st);
    const s = live.matchSession;
    if (s) {
      const { strip, rest } = splitOtherGames(st, live);
      if (strip.length > 9 || strip.length + rest.length !== live.matches.length) {
        errors.push('[Placar ao vivo] Faixa de jogos simultâneos incompleta.');
        return false;
      }
      live.isPreMatch = false;
      const res = finalizeLiveMatch(s);
      live.matches.forEach(m => {
        m.curH = m.res.hg;
        m.curA = m.res.ag;
      });
      live.precomputed[s.matchKey] = res;
    }
    const tableBefore = JSON.stringify(st.leagues[0].table);
    const during = s && live.dateObj.type === 'league' ? getClubStanding(st, live, 0) : null;
    if (JSON.stringify(st.leagues[0].table) !== tableBefore) {
      errors.push('[Placar ao vivo] A posição provisória alterou a tabela oficial.');
      return false;
    }
    executeCurrentDate(st, live.precomputed);
    if (during) {
      leagueRounds += 1;
      live.completed = true;
      const after = getClubStanding(st, live, 0);
      if (during.text !== after.text || during.delta !== after.delta) {
        errors.push(`[Placar ao vivo] Posição provisória (${during.text}) diferente da oficial (${after.text}).`);
        return false;
      }
    }
  }

  const wrongCampaign = st.clubs.find(c => {
    const campaign = getCupCampaign(st, c.id);
    return ['j', 'v', 'e', 'd'].some(k => campaign[k] !== c.cupStats[k]);
  });
  if (leagueRounds !== 38 || wrongCampaign) {
    errors.push(`[Placar ao vivo] Campanha na Copa ou rodadas divergentes (${leagueRounds} rodadas).`);
    return false;
  }
  return true;
}

/** O que não pode aparecer num instante da partida: goleiro com a bola na mão fora da área, ou festa dentro da torcida. */
function findFrameProblem({ actors, party, attacking, homeDirection }) {
  const getSpot = ({ x, z }) => ({ u: x - z * GROUND_TILT, v: z * GROUND_TILT });
  const isHeldOutside = actors.some(actor => {
    if (actor.anim !== 'hold' || actor.n !== 0 || actor.isReferee || actor.side !== attacking) return false;
    const { u, v } = getSpot(actor);
    const isLeft = (actor.side === 'home' ? homeDirection : -homeDirection) > 0;
    const gap = isLeft ? u - FIELD.left : FIELD.right - u;
    return gap > FIELD.box + 20 || v < FIELD.boxFar - 20 || v > FIELD.boxNear + 20;
  });
  if (isHeldOutside) return 'goleiro com a bola na mão fora da área';
  const isInStand = party && actors.some(actor => {
    const { u, v } = getSpot(actor);
    return actor.side === party.side && actor.n > 0 && (u > WALL_RIGHT || u < WALL_LEFT || v < 0);
  });
  return isInStand ? 'festa do gol dentro da torcida' : null;
}

/** Partida inteira em campo, passo a passo: { session, field, events, owned }, com os problemas anotados em `errors`. */
function playFieldMatch(tactic, seed, errors) {
  const user = { id: 911, name: 'Clube Teste', abbr: 'TST', str: 70, div: 0 };
  const session = createLiveMatchSession(user, { ...user, id: 912 }, { userSide: 'home', initialTactic: tactic, isNeutral: true });
  // Metade das partidas tem um rival que pensa
  if (seed % 2 === 0) addRival(session, { style: RIVAL_STYLE_IDS[seed % RIVAL_STYLE_IDS.length], need: seed % 3, seed });
  const field = createMatchField(session, { seed });
  const events = [];
  const label = `[Campo] ${tactic}, semente ${seed}`;
  let owned = 0;
  let steps = 0;
  let isBreakSeen = false;
  let sinceKickOff = 0;
  let last = field.getMoment().to;
  const { ball: start, homeDirection } = last;
  while (!field.isOver() && steps < 9000) {
    if (field.isHalftime()) field.startSecondHalf();
    events.push(...field.advance(1));
    const now = field.getMoment().to;
    const jump = Math.hypot(now.ball.x - last.ball.x, now.ball.z - last.ball.z);
    if (now.cutAt === last.cutAt && !(jump < 60)) errors.push(`${label}: a bola saltou ${Math.round(jump)} pixels no minuto ${session.minute}.`);
    if (now.attacking === 'home') owned += 1;
    const problem = findFrameProblem(now);
    if (problem) errors.push(`${label}: ${problem} no minuto ${session.minute}.`);
    // A bola toca na trave, na linha de gol, e não perto dela
    const { quake } = now;
    if (quake && quake !== last.quake && ![FIELD.left, FIELD.right].includes(quake.u)) errors.push(`${label}: trave longe da linha de gol.`);
    // Saída de bola: um passe rasteiro, que não vai para o ataque
    if (sinceKickOff < 20 && Math.hypot(now.ball.x - start.x, now.ball.z - start.z) > 4) {
      sinceKickOff += 1;
      if (now.ball.h > 14 || (now.ball.x - start.x) * homeDirection > 60) {
        errors.push(`${label}: a saída de bola foi um chute para a frente.`);
        sinceKickOff = 20;
      }
    }
    // Antes de 0.3 do movimento, o pé ainda não encontrou a bola
    const isWhistled = field.isOver() || (!isBreakSeen && events.some(ev => ev.type === 'halftime'));
    if (isWhistled && now.actors.some(actor => actor.anim === 'kick' && actor.frame < 0.3)) {
      errors.push(`${label}: o juiz apitou com um chute armado no minuto ${session.minute}.`);
    }
    isBreakSeen = events.some(ev => ev.type === 'halftime');
    last = now;
    steps += 1;
  }
  const goals = side => events.filter(ev => ev.type === 'goal' && ev.side === side).length;
  if (!field.isOver() || session.minute !== 90) errors.push(`${label}: a partida não chegou ao fim.`);
  if (goals('home') !== session.hg || goals('away') !== session.ag || session.events.length !== session.hg + session.ag) {
    errors.push(`${label}: o placar não bate com os gols marcados em campo.`);
  }
  if (events.filter(ev => ev.type === 'halftime').length !== 1) errors.push(`${label}: intervalo ausente ou repetido.`);
  const isGoalReplay = frames => frames?.length > 60 && frames.length < 180;
  if (events.some(ev => ev.type === 'goal' && !(isGoalReplay(field.getReplay(ev.clip)) && ev.tally >= 1))) errors.push(`${label}: gol sem replay automático.`);
  const { possession, shots, saves } = field.getStats();
  if (possession.home + possession.away !== 100 || shots.home < saves.away || shots.away < saves.home) errors.push(`${label}: os números da partida não batem.`);
  if (events.some(ev => ev.clip !== undefined && !(field.getClip(ev.clip)?.length > 20))) errors.push(`${label}: lance sem replay.`);
  return { session, field, events, owned: owned / steps };
}

/** A partida em campo: do apito ao apito, com posse conforme a postura e a mesma depois do F5. */
function validateMatchField(errors) {
  findSheetProblems().forEach(problem => errors.push(`[Visor] ${problem}`));
  const owned = TACTICS_ORDER.map(tactic => {
    const matches = [1, 2, 3, 4].map(seed => playFieldMatch(tactic, seed * 97, errors));
    return matches.reduce((sum, match) => sum + match.owned, 0) / matches.length;
  });
  // Só os extremos: com poucas partidas, posturas vizinhas se confundem
  if (!(owned.at(-2) > owned[0] + 0.1)) errors.push('[Campo] O Ofensivo não fica mais com a bola que a Retranca.');

  const session = createLiveMatchSession({ id: 911, name: 'Teste', abbr: 'TST', str: 74, div: 0 }, { id: 912, name: 'Rival', abbr: 'RIV', str: 68, div: 0 }, { userSide: 'home' });
  addRival(session, { style: 'imprevisivel', need: 1, seed: 7 });
  const field = createMatchField(session, { seed: 2026 });
  const play = until => {
    while (session.minute < until) {
      if (field.isHalftime()) field.startSecondHalf();
      field.advance(1);
    }
  };
  play(20);
  setLiveMatchTactic(session, 'ofensivo');
  play(25);
  giveOrder(session, 'press');
  const paused = JSON.parse(JSON.stringify([session, field.save()]));
  if (!restoreMatchField(...paused)) errors.push('[Campo] Ordem dada com o jogo parado se perdeu no F5.');
  while (!field.isHalftime()) field.advance(1);
  giveTeamTalk(session, 'demand');
  if (!restoreMatchField(...JSON.parse(JSON.stringify([session, field.save()])))) errors.push('[Campo] A conversa de intervalo se perdeu no F5.');
  play(50);
  setLiveMatchTactic(session, ALL_IN);
  play(63);
  const [savedSession, savedField] = JSON.parse(JSON.stringify([session, field.save()]));
  const restored = restoreMatchField(savedSession, savedField);
  const [before, after] = [field, restored].map(item => item && JSON.stringify([item.getMoment().to.ball, item.getStats()]));
  if (!restored || before !== after) errors.push('[Campo] A partida não voltou igual depois do F5.');
  savedSession.hg += 1;
  if (restoreMatchField(savedSession, savedField)) errors.push('[Campo] Partida refeita com placar diferente foi aceita.');
}

/** Toda cobrança que o motor pode sortear: a bola entra, bate no ferro, para na luva ou passa por cima, conforme o resultado. */
function validatePenaltyKicks(errors) {
  const corners = ['left', 'center', 'right'];
  const { half, height } = PENALTY_GOAL;
  for (const outcome of ['goal', 'save', 'post', 'miss']) {
    for (const targetCorner of corners) {
      for (const keeperDive of outcome === 'save' ? [targetCorner] : corners) {
        for (let index = 0; index < 3; index++) {
          const kick = { outcome, targetCorner, keeperDive, index };
          const { track, net } = getKick(kick, KICK_TIMES);
          const name = `[Visor] Pênalti ${outcome}, bola ${targetCorner}, goleiro ${keeperDive}`;
          const hit = track[Math.floor(KICK_TIMES.hitAt * 2)];
          const gloves = getGloves(kick, KICK_TIMES.hitAt, KICK_TIMES);
          const gap = Math.hypot(hit.x - gloves.x, hit.h - gloves.h);
          if (track.some((spot, i) => i > 0 && !(Math.hypot(spot.x - track[i - 1].x, spot.h - track[i - 1].h) < 9 && Math.abs(spot.d - track[i - 1].d) < 0.06))) errors.push(`${name}: a bola salta.`);
          if (Boolean(net) !== (outcome === 'goal')) errors.push(`${name}: a rede não combina com o resultado.`);
          if (outcome === 'goal' && !(Math.abs(hit.x) < half - 9 && hit.h < height - 9)) errors.push(`${name}: a bola não passa entre as traves.`);
          if (outcome === 'goal' && gap < 16) errors.push(`${name}: a bola atravessa as luvas.`);
          if (outcome === 'save' && gap > 14) errors.push(`${name}: a bola não chega às luvas.`);
          if (outcome === 'post' && Math.abs(Math.abs(hit.x) - half) > 6) errors.push(`${name}: a bola não bate na trave.`);
          if (outcome === 'miss' && hit.h < height + 4) errors.push(`${name}: a bola não passa por cima.`);
        }
      }
    }
  }
}

/** Falas do intervalo e nomes dos clubes na abertura: só letras que o visor tem, e linhas que cabem na tela quadrada. */
function validateVisorTexts(errors) {
  const check = (text, max, label) => {
    const clean = cleanAscii(text);
    const missing = findMissingGlyphs(clean);
    if (missing.length) errors.push(`[Visor] ${label} "${text}": o visor não tem ${missing.join(' ')}.`);
    if (splitName(clean, max).some(line => line.length > max)) errors.push(`[Visor] ${label} "${text}": não cabe na TV de tela quadrada.`);
  };
  Object.values(HALFTIME_TALKS).forEach(style => Object.values(style).flat().forEach(({ ask, answer }) => {
    check(ask, 27, 'Pergunta do intervalo');
    check(answer, 27, 'Resposta do intervalo');
  }));
  INITIAL_CLUBS_DATA.forEach(({ name }) => check(name, 13, 'Nome'));
}

function validateVisorAndPenalties(state, errors) {
  const iconSet = new Set(ICON_KEYS);
  const shootouts = 5000;
  let totalKicks = 0;
  let totalGoals = 0;

  for (let i = 0; i < shootouts; i++) {
    const pens = simulatePenalties();
    if (!Array.isArray(pens.kicks) || pens.kicks.length < 6) {
      errors.push(`[Pênaltis] Sequência inválida na disputa #${i} (len=${pens.kicks?.length}).`);
      break;
    }

    let cH = 0;
    let cA = 0;
    for (const k of pens.kicks) {
      totalKicks += 1;
      if (k.scored) {
        totalGoals += 1;
        if (k.side === 'home') cH += 1;
        else cA += 1;
      }
      if (!k.scorer || !k.outcome || !k.targetCorner || !k.keeperDive || k.phAfter !== cH || k.paAfter !== cA) {
        errors.push(`[Pênaltis] Inconsistência nos detalhes da cobrança #${k.index}.`);
        break;
      }
    }

    if (cH !== pens.ph || cA !== pens.pa || pens.ph === pens.pa) {
      errors.push(`[Pênaltis] Soma dos kicks (${cH}x${cA}) diverge do placar final (${pens.ph}x${pens.pa}).`);
      break;
    }
  }

  const conversionPct = totalKicks > 0 ? (totalGoals / totalKicks) * 100 : 0;
  if (conversionPct < 72 || conversionPct > 79) {
    errors.push(`[Pênaltis] Taxa de conversão fora da calibração esperada (72–79%): ${conversionPct.toFixed(2)}%.`);
  }

  // Teste anti-save-scum: resolveLiveMatchPenalties + finalizeLiveMatch mantém mesma sequência
  const clubA = state.clubs[0];
  const clubB = state.clubs[1];
  const tieSess = createLiveMatchSession(clubA, clubB, {
    userSide: 'home',
    initialTactic: 'equilibrado',
    isNeutral: true,
    isKnockout: true
  });
  tieSess.minute = 90;
  tieSess.hg = 1;
  tieSess.ag = 1;

  const prePens = resolveLiveMatchPenalties(tieSess);
  if (!prePens || !Array.isArray(prePens.kicks) || prePens.kicks.length < 6 || !tieSess.inPenalties) {
    errors.push('[Pênaltis Ao Vivo] resolveLiveMatchPenalties não inicializou sequência válida.');
  } else {
    const lockedPh = prePens.ph;
    const lockedPa = prePens.pa;
    const lockedLen = prePens.kicks.length;
    const finalRes = finalizeLiveMatch(tieSess);
    if (finalRes.ph !== lockedPh || finalRes.pa !== lockedPa || finalRes.penaltyKicks?.length !== lockedLen || tieSess.inPenalties) {
      errors.push('[Pênaltis Ao Vivo] finalizeLiveMatch alterou sequência já sorteada (falha anti-save-scum).');
    }
  }

  // Teste de placas paródia, legenda de cabine pré-jogo e narração de cobranças nos 3 canais
  const boards = getVisorSponsorBoards();
  if (!Array.isArray(boards) || boards.length < 8 || boards.some(b => !b.short || !b.bg || !b.fg)) {
    errors.push('[Visor] Catálogo de placas paródia incompleto.');
  }

  const sampleOutcomes = ['goal', 'save', 'post', 'miss'];
  for (const styleId of COMMENTATOR_ORDER) {
    const cap = getPreMatchVisorCaption(tieSess, styleId);
    if (!cap || cap.style !== styleId || !cap.line1 || !cap.line2) {
      errors.push(`[Visor] Legenda pré-jogo inválida no canal "${styleId}".`);
    }
    for (const outcome of sampleOutcomes) {
      const line = narratePenaltyKick(
        {
          index: 0,
          round: 1,
          isSuddenDeath: false,
          side: 'home',
          scorer: 'Rafael',
          scored: outcome === 'goal',
          outcome,
          targetCorner: 'left',
          keeperDive: 'right',
          phAfter: outcome === 'goal' ? 1 : 0,
          paAfter: 0
        },
        tieSess,
        styleId
      );
      if (!line || !line.text || line.text.includes('undefined') || !iconSet.has(line.icon)) {
        errors.push(`[Visor] Narração de pênalti inválida (${styleId}/${outcome}).`);
      }
    }
  }

  // Teste do resolvedor de choque de uniformes (2 clubes com camisa idêntica)
  const redClub1 = { id: 991, name: 'Rubro Um', abbr: 'RB1', crest: { c1: '#dc2626', c2: '#111827', c3: '#facc15' } };
  const redClub2 = { id: 992, name: 'Rubro Dois', abbr: 'RB2', crest: { c1: '#d90429', c2: '#0f172a', c3: '#ffffff' } };
  const kits = resolveMatchKitColors(redClub1, redClub2);
  if (!kits || !kits.home || !kits.away || kits.home.shirt === kits.away.shirt || kits.home.uniform !== 1 || kits.away.uniform !== 2) {
    errors.push('[Visor] Dois clubes vermelhos deveriam jogar com o visitante de Uniforme 2.');
  }
  validateMatchUniforms(errors);
  validateMatchField(errors);
  validatePenaltyKicks(errors);
  validateVisorTexts(errors);

  return {
    conversionPct,
    boardsCount: boards.length,
    clashResolved: Boolean(kits?.clashResolved)
  };
}

/** Jeitos de cada lance que js/match-field.js sabe dizer. */
const FIELD_TAKES = {
  save: ['fly', 'tip', 'block', 'catch', 'fumble'], woodwork: ['post', 'bar'], header: ['corner', 'cross'],
  keeper_error: ['tunnel', 'slip'], care: ['medic', 'stretcher']
};
/** Tipos de gol e de chance que js/match-field.js conta: cada emissora precisa de frase para todos. */
const FIELD_GOALS = [
  'placed', 'long_shot', 'counter', 'header', 'penalty', 'keeper_error', 'chip', 'cutback', 'one_two', 'scramble', 'volley',
  'diving_header', 'bicycle'
];
const FIELD_SCENES = ['advantage', 'stall', 'keeper_up', 'care'];
const FIELD_CHANCES = ['save', 'woodwork', 'line', 'wide'];

/** Toda frase das três emissoras tem de sair inteira e a primeira de cada fila tem de valer sempre. */
function validateBroadcastTexts(errors) {
  const marks = new Set(['clube', 'rival', 'jogador', 'placar', 'lance', 'tática', 'competição', 'cenário', 'pênaltis']);
  const checkList = (list, path) => {
    if (list[0].when) errors.push(`[Narração] A primeira frase de ${path} só vale em certos lances.`);
    for (const phrase of list) {
      const text = phrase.text ?? phrase;
      const unknown = [...text.matchAll(/\[([^\]]+)\]/g)].find(([, key]) => !marks.has(key.toLowerCase()));
      if (unknown) errors.push(`[Narração] Marca desconhecida ${unknown[0]} em ${path}.`);
      if (phrase.take && !FIELD_TAKES[path.split('.').pop()]?.includes(phrase.take)) errors.push(`[Narração] Jeito de lance desconhecido "${phrase.take}" em ${path}.`);
      if (phrase.when && !PHRASE_CONDITIONS[phrase.when]) errors.push(`[Narração] Condição desconhecida "${phrase.when}" em ${path}.`);
    }
    if (new Set(list.map(phrase => phrase.text ?? phrase)).size !== list.length) errors.push(`[Narração] Frase repetida em ${path}.`);
  };
  const walk = (node, path) => {
    if (Array.isArray(node)) checkList(node, path);
    else Object.entries(node).forEach(([key, child]) => walk(child, `${path}.${key}`));
  };
  walk(BROADCAST_TEXTS, 'emissoras');
  for (const style of COMMENTATOR_ORDER) {
    const texts = BROADCAST_TEXTS[style];
    const missing = [...FIELD_GOALS.filter(kind => !texts.goalKind[kind]), ...[...FIELD_CHANCES, 'ownGoal'].filter(kind => !texts[kind]), ...FIELD_SCENES.filter(kind => !texts.scene[kind]), ...CROWD_SCENES.filter(scene => !texts.crowd[scene]), ...['win', 'draw'].filter(kind => !texts.derbyEnd?.[kind]), ...(texts.derby?.length ? [] : ['derby']), ...ORDER_IDS.filter(id => !texts.orders[id]), ...['good', 'flat', 'bad'].filter(kind => !texts.teamTalk[kind])];
    if (missing.length) errors.push(`[Narração] ${style} sem frase para: ${missing.join(', ')}.`);
  }
  validateHalftimeTalks(errors);
}

/** Intervalo: falas curtas, conversa certa para cada placar, a mesma depois do F5 e sem repetir antes da hora. */
function validateHalftimeTalks(errors) {
  const scores = { winning: [2, 1], losing: [0, 3], drawing: [1, 1], goalless: [0, 0] };
  for (const style of COMMENTATOR_ORDER) {
    for (const [situation, [mine, rival]] of Object.entries(scores)) {
      const talks = HALFTIME_TALKS[style][situation];
      if (talks.some(({ ask, answer }) => !ask || !answer || ask.length > 40 || answer.length > 40)) {
        errors.push(`[Narração] Fala de intervalo vazia ou longa demais (${style}/${situation}).`);
      }
      for (const userSide of ['home', 'away']) {
        const [hg, ag] = userSide === 'home' ? [mine, rival] : [rival, mine];
        const session = { hg, ag, userSide };
        const seen = talks.map(() => {
          session.halftimeTalk = null;
          const { ask } = getHalftimeTalk(session, style);
          if (getHalftimeTalk(session, style).ask !== ask) errors.push(`[Narração] A conversa do intervalo mudou sozinha (${style}/${situation}).`);
          return ask;
        });
        if (new Set(seen).size !== talks.length || seen.some(ask => !talks.some(talk => talk.ask === ask))) {
          errors.push(`[Narração] Conversa de intervalo repetida ou de outro placar (${style}/${situation}).`);
        }
      }
    }
  }
}

function validateCommentaryAndGazette(state, errors) {
  validateBroadcastTexts(errors);

  const iconSet = new Set(ICON_KEYS);

  if (
    COMMENTATOR_STYLES.classico?.name !== 'Rede Blob' ||
    COMMENTATOR_STYLES.debochado?.name !== 'JoséTV' ||
    COMMENTATOR_STYLES.radio?.name !== 'Transatlântica 100,3'
  ) {
    errors.push('[Narração] Nomes oficiais dos 3 canais (Rede Blob, JoséTV, Transatlântica 100,3) divergentes.');
  }

  const clubA = state.clubs[0];
  const clubB = state.clubs[1];
  const sess = createLiveMatchSession(clubA, clubB, {
    userSide: 'home',
    initialTactic: 'tudo_ou_nada',
    isNeutral: false,
    isKnockout: true,
    compLabel: 'Série A — 1ª Rodada'
  });
  sess.hg = 2;
  sess.ag = 1;
  sess.tacticMinutes.tudo_ou_nada = 20;
  sess.allIn = { home: { from: 60, isFire: true, endedAt: 80 }, away: null };
  sess.winnerId = clubA.id;
  sess.anomaly = evaluateMatchAnomaly(sess);

  if (!sess.anomaly || sess.anomaly.code !== 'suicidal_genius') {
    errors.push('[Narração] Detector de anomalia narrativa (suicidal_genius) não disparou.');
  }

  const sampleEvents = [
    { type: 'goal', side: 'home', min: 14, scorer: 'Gabriel', kind: 'long_shot' },
    { type: 'chance', side: 'away', min: 27, actor: 'Lucas', kind: 'woodwork' },
    { type: 'chance', side: 'home', min: 32, actor: 'Pedro', kind: 'save' },
    { type: 'yellow_card', side: 'away', min: 41, actor: 'Diego' },
    { type: 'red_card', side: 'away', min: 58, actor: 'Bruno' },
    { type: 'tactic_change', side: 'home', min: 60, tacticId: 'contra_ataque' },
    ...['fire', 'bust', 'over'].map(kind => ({ type: 'all_in', kind, side: 'home', min: 62 })),
    ...TACTICS_ORDER.map(tacticId => ({ type: 'rival_tactic', side: 'away', min: 62, tacticId })),
    { type: 'tactical_hint', side: 'home', min: 65, code: 'early_all_out' },
    { type: 'halftime', min: 45 },
    { type: 'penalties_start', min: 90 },
    { type: 'fulltime', min: 90 }
  ];

  for (const styleId of COMMENTATOR_ORDER) {
    const intro = generatePreMatchIntro(sess, styleId);
    if (!Array.isArray(intro) || intro.length === 0 || !intro[0].text || !iconSet.has(intro[0].icon)) {
      errors.push(`[Narração] Pré-jogo vazio ou ícone inválido no estilo "${styleId}".`);
    }
    for (const ev of sampleEvents) {
      const lines = narrateMatchEvent(ev, sess, styleId);
      if (!Array.isArray(lines) || lines.length === 0) {
        errors.push(`[Narração] Evento "${ev.type}" retornou vazio no estilo "${styleId}".`);
        continue;
      }
      for (const ln of lines) {
        if (!ln.text || ln.text.includes('undefined') || ln.text.includes('NaN')) {
          errors.push(`[Narração] Texto corrompido no estilo "${styleId}" (${ev.type}): ${ln.text}`);
        }
        if (ln.icon && !iconSet.has(ln.icon)) {
          errors.push(`[Narração] Chave de ícone desconhecida "${ln.icon}" no estilo "${styleId}".`);
        }
      }
    }
  }

  const copyState = structuredClone(state);
  advanceToMatchWeek(copyState);
  const resLeague = executeCurrentDate(copyState);
  const gazette = buildRoundGazette(copyState, resLeague, { matchAnomaly: sess.anomaly, liveSession: sess });
  if (!gazette || !gazette.headline?.title || !Array.isArray(gazette.stories) || gazette.stories.length === 0 || !gazette.corneta?.text || !gazette.sponsor?.brand) {
    errors.push('[Jogada!] Edição da rodada gerada com campos incompletos.');
    return false;
  }
  if (gazette.headline.icon && !iconSet.has(gazette.headline.icon)) {
    errors.push(`[Jogada!] Ícone de manchete inválido: "${gazette.headline.icon}".`);
  }
  const gazetteKB = JSON.stringify(gazette).length / 1024;
  if (gazetteKB > 4) {
    errors.push(`[Jogada!] Payload compacto acima do esperado (${gazetteKB.toFixed(1)} KB).`);
  }

  copyState.gazette = gazette;
  validateTunnel(copyState, errors);
  validateUniverseStories(errors);
  const hasAllTables = getGazetteTables(copyState).every(({ rows }, div) =>
    rows.length === copyState.clubs.filter(club => club.div === div).length);
  const results = getGazetteResults(copyState);
  const hasAllResults = results?.groups.every(({ matches }) => matches.length > 0 && matches.every(match => match.played));
  if (!hasAllTables || !hasAllResults) {
    errors.push('[Jogada!] Página de tabelas incompleta.');
  }
  for (const club of copyState.clubs) {
    const text = JSON.stringify([getClubReport(copyState, club), getNextGame(copyState, club)?.facts]);
    if (/undefined|NaN|null/.test(text)) errors.push(`[Jogada!] Texto corrompido na página do ${club.name}: ${text}`);
  }

  return true;
}

/** Boca do Túnel: a página monta com e sem a escolha no save, sem texto corrompido e sem entrevista já vista. */
function validateTunnel(state, errors) {
  const seen = [];
  while (seen.length <= INTERVIEWS.length) {
    state.gazette.tunnel = buildTunnel(state, { seen: [...seen], letters: [seen.length] });
    const text = JSON.stringify(getTunnelPage(state));
    if (/undefined|NaN|\[\w+\]/.test(text)) errors.push(`[Jogada!] Texto corrompido na Boca do Túnel: ${text}`);
    const { interview } = state.gazette.tunnel;
    if (!interview) break;
    if (seen.includes(interview.id)) {
      errors.push(`[Jogada!] Entrevista repetida no mesmo ano: ${interview.id}.`);
      break;
    }
    seen.push(interview.id);
  }
  delete state.gazette.tunnel;
  if (getTunnelPage(state).letters.length === 0) errors.push('[Jogada!] Boca do Túnel sem carta num save antigo.');
}

/** Histórias do universo: um ano inteiro sem texto corrompido, com começo e final, e todas as partes de cada texto. */
function validateUniverseStories(errors) {
  const state = createNewUniverse(null, { needsClubSelection: false });
  state.followedClubId = 0;
  const check = () => {
    const part = getStoryPart(state);
    if (part && /undefined|NaN|\[\w+\]/.test(JSON.stringify([part.title, part.summary, part.text, part.stake, part.game]))) {
      errors.push(`[Jogada!] Texto corrompido na história "${part.id}": ${part.text}`);
    }
  };
  const seen = [];
  let endings = 0;
  while (state.dateIndex < state.calendar.length) {
    const result = executeCurrentDate(state);
    if (result.type === 'special') continue;
    state.gazette = buildRoundGazette(state, result);
    publishStory(state);
    check();
    const { story } = state.gazette;
    if (story?.clubId === state.followedClubId) errors.push('[Jogada!] História do universo com o clube do jogador.');
    if (story?.part === 1) seen.push(story.id);
    if (story?.score) endings++;
  }
  if (seen.length < 8 || new Set(seen).size !== seen.length || endings !== seen.length || state.gazetteStories.current) {
    errors.push(`[Jogada!] Histórias do ano: ${seen.length} começos, ${endings} finais, ${new Set(seen).size} diferentes.`);
  }
  for (const { id } of STORIES) {
    for (const part of [1, 2, 'good', 'bad']) {
      state.gazette.story = { id, clubId: 1, rivalId: 2, part, score: [1, 2, 1, 2] };
      check();
    }
  }
}

function validateDivisionsIntegrity(state, errors, seasonNum) {
  const divisions = getDivisionsConfig(state);
  const seen = new Set();

  for (const divCfg of divisions) {
    const clubsInDiv = state.clubs.filter(c => c.div === divCfg.id);
    if (clubsInDiv.length !== divCfg.clubCount) {
      errors.push(`[Temp ${seasonNum}] ${divCfg.name} tem ${clubsInDiv.length} clubes (esperado ${divCfg.clubCount}).`);
    }
    for (const c of clubsInDiv) {
      if (seen.has(c.id)) {
        errors.push(`[Temp ${seasonNum}] Clube duplicado id=${c.id}.`);
      }
      seen.add(c.id);
    }
  }

  const expectedTotal = divisions.reduce((acc, d) => acc + d.clubCount, 0);
  if (seen.size !== expectedTotal) {
    errors.push(`[Temp ${seasonNum}] Total de clubes únicos = ${seen.size} (esperado ${expectedTotal}).`);
  }
}

function validateLeagueTables(state, errors, seasonNum) {
  const divisions = getDivisionsConfig(state);
  let maxObservedStreak = 0;

  for (const league of state.leagues) {
    const divCfg = divisions[league.div];
    const expectedGames = (divCfg.clubCount - 1) * 2;
    const expectedHomeAway = divCfg.clubCount - 1;
    const homeCount = {};
    const awayCount = {};
    const lastSide = {};
    const curStreak = {};

    league.clubIds.forEach(id => {
      homeCount[id] = 0;
      awayCount[id] = 0;
      lastSide[id] = null;
      curStreak[id] = 0;
    });

    for (const round of league.rounds) {
      for (const m of round) {
        if (!m.played || Number.isNaN(m.hg) || Number.isNaN(m.ag)) {
          errors.push(`[Temp ${seasonNum}] Jogo não finalizado ou NaN na ${league.name}.`);
          continue;
        }
        if (m.homeId === m.awayId) {
          errors.push(`[Temp ${seasonNum}] Clube ${m.homeId} jogou contra si mesmo na ${league.name}.`);
        }
        homeCount[m.homeId] = (homeCount[m.homeId] || 0) + 1;
        awayCount[m.awayId] = (awayCount[m.awayId] || 0) + 1;

        curStreak[m.homeId] = lastSide[m.homeId] === 'H' ? curStreak[m.homeId] + 1 : 1;
        lastSide[m.homeId] = 'H';
        if (curStreak[m.homeId] > maxObservedStreak) maxObservedStreak = curStreak[m.homeId];
        if (curStreak[m.homeId] > 2) {
          errors.push(`[Temp ${seasonNum}] Revezamento violado na ${league.name}: clube ${m.homeId} teve ${curStreak[m.homeId]} jogos seguidos em casa.`);
        }

        curStreak[m.awayId] = lastSide[m.awayId] === 'A' ? curStreak[m.awayId] + 1 : 1;
        lastSide[m.awayId] = 'A';
        if (curStreak[m.awayId] > maxObservedStreak) maxObservedStreak = curStreak[m.awayId];
        if (curStreak[m.awayId] > 2) {
          errors.push(`[Temp ${seasonNum}] Revezamento violado na ${league.name}: clube ${m.awayId} teve ${curStreak[m.awayId]} jogos seguidos fora.`);
        }
      }
    }

    let sumGP = 0;
    let sumGC = 0;
    let sumV = 0;
    let sumD = 0;

    const sorted = getSortedStandings(league, state.clubs);
    for (const row of sorted) {
      if (row.j !== expectedGames) {
        errors.push(`[Temp ${seasonNum}] Clube ${row.clubId} jogou ${row.j} vezes na ${league.name} (esperado ${expectedGames}).`);
      }
      if (homeCount[row.clubId] !== expectedHomeAway || awayCount[row.clubId] !== expectedHomeAway) {
        errors.push(`[Temp ${seasonNum}] Desequilíbrio mando/visitante para clube ${row.clubId} na ${league.name} (${homeCount[row.clubId]}C/${awayCount[row.clubId]}F).`);
      }
      if (row.pts !== row.v * 3 + row.e) {
        errors.push(`[Temp ${seasonNum}] Pontuação inconsistente para clube ${row.clubId} na ${league.name}.`);
      }
      if (row.j !== row.v + row.e + row.d) {
        errors.push(`[Temp ${seasonNum}] Soma V+E+D inconsistente para clube ${row.clubId} na ${league.name}.`);
      }
      sumGP += row.gp;
      sumGC += row.gc;
      sumV += row.v;
      sumD += row.d;
    }

    if (sumGP !== sumGC) {
      errors.push(`[Temp ${seasonNum}] Soma GP (${sumGP}) != Soma GC (${sumGC}) na ${league.name}.`);
    }
    if (sumV !== sumD) {
      errors.push(`[Temp ${seasonNum}] Soma V (${sumV}) != Soma D (${sumD}) na ${league.name}.`);
    }
  }

  return maxObservedStreak;
}

function validateKnockouts(state, errors, seasonNum) {
  const validIds = new Set(state.clubs.map(c => c.id));
  const cupFormat = getCupFormat(state);

  if (!validIds.has(state.cup.championId)) {
    errors.push(`[Temp ${seasonNum}] Campeão da Copa inválido: ${state.cup.championId}.`);
  }

  if (state.cup.stages.length !== cupFormat.stageCount) {
    errors.push(`[Temp ${seasonNum}] Número de fases da Copa = ${state.cup.stages.length} (esperado ${cupFormat.stageCount}).`);
  }

  if (cupFormat.mode === '80-7') {
    const expectedMatchCounts = [32, 16, 16, 8, 4, 2, 1];
    const seededSet = new Set(state.cup.seededSerieAIds || []);
    const promotedSet = new Set(state.cup.promotedSerieAIds || []);

    if (seededSet.size !== 16 || promotedSet.size !== 4) {
      errors.push(`[Temp ${seasonNum}] Grupos de entrada da Copa inválidos (seeded=${seededSet.size}, promoted=${promotedSet.size}).`);
    }

    const stage0Participants = new Set();
    state.cup.stages[0].matches.forEach(m => {
      stage0Participants.add(m.homeId);
      stage0Participants.add(m.awayId);
    });
    if (stage0Participants.size !== 64) {
      errors.push(`[Temp ${seasonNum}] 1ª Fase da Copa teve ${stage0Participants.size} clubes (esperado 64).`);
    }
    for (const id of seededSet) {
      if (stage0Participants.has(id)) {
        errors.push(`[Temp ${seasonNum}] Clube remanescente da Série A (id=${id}) entrou indevidamente na 1ª Fase.`);
      }
    }
    for (const id of promotedSet) {
      if (!stage0Participants.has(id)) {
        errors.push(`[Temp ${seasonNum}] Clube recém-promovido à Série A (id=${id}) ausente da 1ª Fase.`);
      }
    }

    state.cup.stages.forEach((stage, sIdx) => {
      if (stage.matches.length !== expectedMatchCounts[sIdx]) {
        errors.push(`[Temp ${seasonNum}] ${stage.name} teve ${stage.matches.length} confrontos (esperado ${expectedMatchCounts[sIdx]}).`);
      }

      const isFinal = sIdx === CUP_STAGE_NAMES.length - 1;
      const isStage3 = sIdx === 2;

      for (const m of stage.matches) {
        if (!m.played || m.hg === null || m.ag === null || Number.isNaN(m.hg) || Number.isNaN(m.ag)) {
          errors.push(`[Temp ${seasonNum}] Partida incompleta ou NaN na Copa (${stage.name}).`);
        }
        if (!validIds.has(m.winnerId)) {
          errors.push(`[Temp ${seasonNum}] Vencedor inválido na Copa (${stage.name}).`);
        }
        if (Object.prototype.hasOwnProperty.call(m, 'penaltyKicks')) {
          errors.push(`[Temp ${seasonNum}] Vazamento de penaltyKicks no state salvo da Copa (${stage.name}).`);
        }

        if (isFinal) {
          if (!m.isNeutral) {
            errors.push(`[Temp ${seasonNum}] Final da Copa não está marcada como campo neutro.`);
          }
        } else if (isStage3) {
          if (m.isNeutral) {
            errors.push(`[Temp ${seasonNum}] Fase 3 da Copa marcada indevidamente como campo neutro.`);
          }
          if (!seededSet.has(m.homeId)) {
            errors.push(`[Temp ${seasonNum}] Regra da Fase 3 violada: mandante id=${m.homeId} não é remanescente da Série A.`);
          }
          if (seededSet.has(m.awayId)) {
            errors.push(`[Temp ${seasonNum}] Regra da Fase 3 violada: dois remanescentes da Série A se enfrentaram na Fase 3.`);
          }
        } else {
          const clubH = getClubById(state, m.homeId);
          const clubA = getClubById(state, m.awayId);
          if (clubH.div > clubA.div) {
            errors.push(`[Temp ${seasonNum}] Regra de mando da Copa violada (${stage.name}): divisão inferior (${clubH.div}) jogou em casa contra divisão superior (${clubA.div}).`);
          // Empate no Ranking é decidido pela força do dia do sorteio, que o mercado pode ter mudado depois
          } else if (clubH.div === clubA.div && clubH.rankPoints < clubA.rankPoints) {
            errors.push(`[Temp ${seasonNum}] Regra de mando da Copa violada (${stage.name}): pior ranqueado jogou em casa na mesma divisão.`);
          }
        }
      }
    });
  }

  const sc = state.supercup;
  if (!sc.played || !validIds.has(sc.winnerId) || sc.homeId === sc.awayId || !sc.isNeutral) {
    errors.push(`[Temp ${seasonNum}] Supercopa inválida (played=${sc.played}, winner=${sc.winnerId}, neutral=${sc.isNeutral}).`);
  }
  if (Object.prototype.hasOwnProperty.call(sc, 'penaltyKicks')) {
    errors.push(`[Temp ${seasonNum}] Vazamento de penaltyKicks no state salvo da Supercopa.`);
  }
}

// Com 10.000 jogos o acaso sozinho passava de 2% em ~2 de cada 100 execuções (falso alarme)
const NEUTRAL_SAMPLE_SIZE = 40000;

function runStatisticalBenchmark(sampleSize = 10000) {
  const dummyA = { id: 1001, str: 75 };
  const dummyB = { id: 1002, str: 75 };

  let homeWins = 0;
  let homeDraws = 0;
  let awayWins = 0;

  for (let i = 0; i < sampleSize; i++) {
    const res = simulateMatchResult(dummyA, dummyB, false, false, null, null);
    if (res.hg > res.ag) homeWins++;
    else if (res.hg === res.ag) homeDraws++;
    else awayWins++;
  }

  let neutralLeftWins = 0;
  let neutralDraws = 0;
  let neutralRightWins = 0;

  for (let i = 0; i < NEUTRAL_SAMPLE_SIZE; i++) {
    const res = simulateMatchResult(dummyA, dummyB, true, false, null, null);
    if (res.hg > res.ag) neutralLeftWins++;
    else if (res.hg === res.ag) neutralDraws++;
    else neutralRightWins++;
  }

  const homeWinPct = (homeWins / sampleSize) * 100;
  const drawPct = (homeDraws / sampleSize) * 100;
  const awayWinPct = (awayWins / sampleSize) * 100;

  const neutralLeftPct = (neutralLeftWins / NEUTRAL_SAMPLE_SIZE) * 100;
  const neutralDrawPct = (neutralDraws / NEUTRAL_SAMPLE_SIZE) * 100;
  const neutralRightPct = (neutralRightWins / NEUTRAL_SAMPLE_SIZE) * 100;
  const neutralDiffPct = Math.abs(neutralLeftPct - neutralRightPct);

  return {
    sampleSize,
    homeWinPct,
    drawPct,
    awayWinPct,
    neutralLeftPct,
    neutralDrawPct,
    neutralRightPct,
    neutralDiffPct
  };
}

function getAverageStrengthsByDiv(state) {
  const divisions = getDivisionsConfig(state);
  return divisions.map(d => {
    const list = state.clubs.filter(c => c.div === d.id);
    const avg = list.reduce((sum, c) => sum + c.str, 0) / list.length;
    return Number(avg.toFixed(2));
  });
}

/**
 * Executa a suíte completa de diagnóstico e imprime relatório no Console (F12).
 */
export function runDiagnostics(seasons = 50) {
  const t0 = performance.now();
  const simState = createNewUniverse(null, { needsClubSelection: false });
  const errors = [];
  const initialAvgStr = getAverageStrengthsByDiv(simState);

  const buildCalcStats = validateBuildAndProbabilityCalc(simState, errors);
  const iconsChecked = validateIconsCatalog(errors);
  const crestsChecked = validateCrestsAndCatalogIntegrity(simState, errors);
  validateRetiredCrestOptions(errors);
  validateClubKits(simState, errors);
  validateClubReplacementStrength(errors);
  validateAttributeRules(errors);
  validateTraining(errors);
  validateClubNature(errors);
  validateTraitBalance(errors);
  validateClubAttributes(simState.clubs, errors, 'universo novo');
  const customSvgOk = validateCustomSvgAndLeagueUpload(errors);
  const migrationOk = validateSaveMigration(errors);
  const liveStats = validateLiveEngineAndTactics(errors);
  const tacticsBenchmark = validateTacticsBalance(errors);
  validateRival(errors);
  validateAllIn(errors);
  validateBench(errors);
  validateTeamTalk(errors);
  const preMatchOk = validatePreMatch(errors);
  validateCrowd(errors);
  validateDerbyCrowd(errors);
  validateCrowdSound(errors);
  const liveScoreboardOk = validateLiveScoreboard(errors);
  const brazilMapOk = validateBrazilMap(simState, errors);
  const clubSeasonOk = validateClubSeasonGames(errors);
  const evolutionColorsOk = validateEvolutionColors(errors);
  const commentaryOk = validateCommentaryAndGazette(simState, errors);
  const visorStats = validateVisorAndPenalties(simState, errors);

  validateSeasonWeeks(errors);
  validateSingleGame(errors);
  validateTvChoice(errors);
  validatePanel(errors);
  validateSections(errors);
  validateFinance(errors);
  validateMarket(errors);
  validateClubMarket(errors);
  validateStadium(errors);
  validateShownStadiums(errors);
  validateRivalries(errors);
  validateReports(errors);

  let peakJsonKB = 0;
  let maxStreakAllSeasons = 0;

  for (let s = 1; s <= seasons; s++) {
    validateDivisionsIntegrity(simState, errors, s);

    let lastPlayedRes = null;
    while (simState.dateIndex < simState.calendar.length) {
      const dateRes = executeCurrentDate(simState);
      if (dateRes.type !== 'special') lastPlayedRes = dateRes;
    }
    simState.gazette = buildRoundGazette(simState, lastPlayedRes);

    const streak = validateLeagueTables(simState, errors, s);
    if (streak > maxStreakAllSeasons) maxStreakAllSeasons = streak;
    validateKnockouts(simState, errors, s);

    if (s === seasons) {
      peakJsonKB = Number((JSON.stringify(simState).length / 1024).toFixed(1));
    }

    advanceToNextSeason(simState);
    validateDivisionsIntegrity(simState, errors, `${s}->${s + 1}`);
    validateClubBadges(simState, errors, `${s}->${s + 1}`);
    validateClubAttributes(simState.clubs, errors, `virada ${s}->${s + 1}`);
  }

  const finalAvgStr = getAverageStrengthsByDiv(simState);

  if (peakJsonKB > 2500) {
    errors.push(`[Storage] Tamanho serializado após ${seasons} temporadas excedeu limite seguro (${peakJsonKB} KB > 2500 KB).`);
  }

  finalAvgStr.forEach((avg, idx) => {
    if (avg < 45 || avg > 90) {
      errors.push(`Força média fora da faixa segura na Divisão ${idx}: ${avg}.`);
    }
  });
  for (let i = 0; i < finalAvgStr.length - 1; i++) {
    if (finalAvgStr[i] <= finalAvgStr[i + 1]) {
      errors.push(`Hierarquia de força invertida após ${seasons} temporadas: Div ${i} (${finalAvgStr[i]}) <= Div ${i + 1} (${finalAvgStr[i + 1]}).`);
    }
  }

  const stats = runStatisticalBenchmark(10000);
  if (stats.homeWinPct < 45 || stats.homeWinPct > 49) {
    errors.push(`Calibração casa fora do alvo (45–49%): ${stats.homeWinPct.toFixed(2)}%.`);
  }
  if (stats.drawPct < 24 || stats.drawPct > 28) {
    errors.push(`Calibração empate fora do alvo (24–28%): ${stats.drawPct.toFixed(2)}%.`);
  }
  if (stats.awayWinPct < 25 || stats.awayWinPct > 29) {
    errors.push(`Calibração fora fora do alvo (25–29%): ${stats.awayWinPct.toFixed(2)}%.`);
  }
  if (stats.neutralDiffPct >= 2.0) {
    errors.push(`Assimetria em campo neutro >= 2,0%: ${stats.neutralDiffPct.toFixed(2)}%.`);
  }

  const elapsedMs = Math.round(performance.now() - t0);
  const passed = errors.length === 0;

  console.group(`GolManager Diagnostics (80 Clubes • v${CURRENT_SAVE_VERSION}) — ${seasons} temporadas (${elapsedMs} ms) — ${passed ? 'APROVADO' : 'FALHOU'}`);
  console.table([
    {
      Teste: 'Build Info, Ano Inicial (2027) & Calculadora Dev',
      Resultado: buildCalcStats.ok ? `OK (${buildCalcStats.buildLabel} • Ano ${INITIAL_YEAR})` : 'FALHOU',
      Meta: 'Ano 2027 / soma 100% / neutro simétrico'
    },
    {
      Teste: 'Catálogo de Ícones Vetoriais 100x100 (js/icons.js)',
      Resultado: `${iconsChecked} ícones ${ICON_GRID_SIZE}x${ICON_GRID_SIZE} válidos (com halo, 6 troféus distintos, 0 IDs)`,
      Meta: '100x100 com halo 100% válidos'
    },
    {
      Teste: 'Catálogo, Escudos & Contraste (Dark/Light)',
      Resultado: `${crestsChecked} clubes únicos (SVG 24px/18px nos ${Object.keys(CREST_STYLES).length} estilos + WCAG >= 3.0)`,
      Meta: '80 clubes 100% válidos'
    },
    {
      Teste: 'SVG Próprio (XSS, IDs, <style>, Sem Estrelas & Upload)',
      Resultado: customSvgOk ? 'OK (sanitização, isolamento, sem estrelas em customSvg e fallback)' : 'FALHOU',
      Meta: 'Zero XSS / sem estrelas em customSvg'
    },
    {
      Teste: 'Revezamento Casa/Fora na Liga (Berger)',
      Resultado: `Sequência máxima observada: ${maxStreakAllSeasons} jogo(s) seguido(s)`,
      Meta: '<= 2 seguidos'
    },
    {
      Teste: 'Copa 7 Fases (Divisão Superior + Ranking em Casa)',
      Resultado: `${seasons} edições validadas (Fase 3: 100% remanescentes Série A em casa)`,
      Meta: 'Zero violações de regra'
    },
    {
      Teste: 'Motor Ao Vivo (Equilibrado + 5 Táticas + Fadiga)',
      Resultado: `Casa ${liveStats.liveHomePct.toFixed(1)}% | Retranca ${liveStats.mRetranca.gf.toFixed(2)}/${liveStats.mRetranca.ga.toFixed(2)} | Tudo ou Nada ${liveStats.mAllOut.gf.toFixed(2)}/${liveStats.mAllOut.ga.toFixed(2)}`,
      Meta: 'Trade-offs reais & equivalência'
    },
    {
      Teste: 'Equilíbrio Tático (pts/jogo em jogo igual)',
      Resultado: tacticsBenchmark.map(r => `${TACTICS_CONFIG[r.tacticId].shortName} ${r.points.equal.toFixed(2)}`).join(' | '),
      Meta: 'Nenhuma postura domina o Equilibrado'
    },
    {
      Teste: 'Placar ao Vivo (Posição Provisória x Tabela Oficial)',
      Resultado: liveScoreboardOk ? 'OK' : 'FALHOU',
      Meta: 'Provisória = oficial em 38 rodadas / campanha da Copa'
    },
    {
      Teste: 'Mapa do Brasil (27 Estados, Totais por Filtro) & Selos do Perfil',
      Resultado: brazilMapOk && !errors.some(e => e.startsWith('[Selos')) ? `OK (${seasons} viradas conferidas)` : 'FALHOU',
      Meta: '80 no total, 20 por série / selos = títulos e promovidos'
    },
    {
      Teste: 'Perfil do Clube (Jogos & Resumo da Temporada)',
      Resultado: clubSeasonOk ? 'OK (80 clubes em 53 momentos)' : 'FALHOU',
      Meta: 'Resumo = tabela e campanha da Copa'
    },
    {
      Teste: 'Gráfico de Evolução (Destaque & Cores dos 80 Clubes)',
      Resultado: evolutionColorsOk ? 'OK' : 'FALHOU',
      Meta: 'Só o meu clube em cor / nenhuma cor confundida'
    },
    {
      Teste: 'Pré-jogo (Relógio Parado & Equilibrado)',
      Resultado: preMatchOk ? 'OK' : 'FALHOU',
      Meta: 'Sempre Equilibrado'
    },
    {
      Teste: 'Visor Pixel-Art, Pênaltis (5.000) & Choque Uniformes',
      Resultado: `Conversão ${visorStats.conversionPct.toFixed(1)}% | ${visorStats.boardsCount} placas | Anti-F5 & Clash OK`,
      Meta: '72–79% / zero vazamento state'
    },
    {
      Teste: 'Narração (3 Canais), Anomalias & Jogada!',
      Resultado: commentaryOk ? 'OK (Rede Blob, JoséTV, Transatlântica 100,3 + Jogada!)' : 'FALHOU',
      Meta: 'Zero undefined / compacto'
    },
    {
      Teste: `Tamanho no localStorage (Pico pós-${seasons} temps)`,
      Resultado: `${peakJsonKB} KB (~${(peakJsonKB * 2 / 1024).toFixed(2)} MB em UTF-16)`,
      Meta: '< 2500 KB'
    },
    {
      Teste: `Migração de Save (v2 a v9 → v${CURRENT_SAVE_VERSION})`,
      Resultado: migrationOk ? `OK (legado 32 preservado, saveVersion = ${CURRENT_SAVE_VERSION})` : 'FALHOU',
      Meta: `saveVersion = ${CURRENT_SAVE_VERSION}`
    },
    {
      Teste: 'Casa vs. Fora (10.000 jogos, força igual)',
      Resultado: `Casa ${stats.homeWinPct.toFixed(2)}% | Empate ${stats.drawPct.toFixed(2)}% | Fora ${stats.awayWinPct.toFixed(2)}%`,
      Meta: '45–49% / 24–28% / 25–29%'
    },
    {
      Teste: 'Campo Neutro (40.000 jogos, força igual)',
      Resultado: `Esq ${stats.neutralLeftPct.toFixed(2)}% | Empate ${stats.neutralDrawPct.toFixed(2)}% | Dir ${stats.neutralRightPct.toFixed(2)}% (Δ ${stats.neutralDiffPct.toFixed(2)}%)`,
      Meta: 'Diferença < 2,00%'
    },
    {
      Teste: `Força Média Inicial vs. Pós-${seasons} Temps (A / B / C / D)`,
      Resultado: `[${initialAvgStr.join(' / ')}] → [${finalAvgStr.join(' / ')}]`,
      Meta: 'Estável e decrescente'
    }
  ]);

  if (passed) {
    console.log(`APROVADO: todos os critérios de integridade (v${CURRENT_SAVE_VERSION}: ${iconsChecked} ícones pixel-art, visor pixel-art, pênaltis detalhados, 80 clubes, revezamento <= 2, Copa mando superior, motor minuto a minuto, 5 táticas, 3 canais, Jogada!, SVG próprio, storage e calibração) passaram sem erros.`);
  } else {
    console.error(`FALHOU: ${errors.length} erro(s) encontrado(s):`);
    errors.slice(0, 20).forEach(err => console.error('  •', err));
  }
  console.groupEnd();

  return {
    passed,
    seasons,
    elapsedMs,
    buildCalcStats,
    iconsChecked,
    crestsChecked,
    customSvgOk,
    maxStreakAllSeasons,
    liveStats,
    tacticsBenchmark,
    preMatchOk,
    liveScoreboardOk,
    brazilMapOk,
    clubSeasonOk,
    evolutionColorsOk,
    visorStats,
    commentaryOk,
    peakJsonKB,
    migrationOk,
    initialAvgStr,
    finalAvgStr,
    stats,
    errors
  };
}