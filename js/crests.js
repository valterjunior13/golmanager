/* ==========================================================================
   MOTOR DE RENDERIZAÇÃO DE ESCUDOS SVG & ACESSIBILIDADE DE CORES
   Suporte híbrido: motor procedural v3 + customSvg sanitizado v5 (fallback).
   Reutilizável no jogo principal e na Oficina (tools/crest-studio.html).
   ========================================================================== */

import { prepareCustomSvgForRender } from './svg-utils.js';
import { getPrefs } from './prefs.js';
import { renderPixelCrest } from './crest-pixel.js';

let crestUidCounter = 0;

// Conjunto original da Oficina (Sprint 2), na ordem em que aparece na tela.
// Os 80 clubes padrão usam só estas opções.
export const CREST_SHAPES = [
  {
    id: 'shield',
    label: 'Escudo Clássico',
    path: 'M4,10 L20,7 L36,10 L36,26 C36,36 20,44 20,44 C20,44 4,36 4,26 Z'
  },
  {
    id: 'round',
    label: 'Circular',
    path: 'M20,9 A16.5,16.5 0 1,1 20,42 A16.5,16.5 0 1,1 20,9 Z'
  },
  {
    id: 'pointed',
    label: 'Suíço Pontiagudo',
    path: 'M4,9 L36,9 L36,24 C36,34 25,40 20,44 C15,40 4,34 4,24 Z'
  },
  {
    id: 'diamond',
    label: 'Losango',
    path: 'M20,8 L37,26 L20,44 L3,26 Z'
  },
  {
    id: 'pentagon',
    label: 'Pentagonal Retrô',
    path: 'M5,9 L35,9 L37,25 L20,44 L3,25 Z'
  },
  {
    id: 'classic',
    label: 'Brasão Italiano',
    path: 'M6,10 C12,7.5 28,7.5 34,10 C37,15 36,24 34,30 C31,37 24,41 20,44 C16,41 9,37 6,30 C4,24 3,15 6,10 Z'
  },
  {
    id: 'modern',
    label: 'Moderno Recortado',
    path: 'M4,11 L13,8 L27,8 L36,11 L35,28 L20,44 L5,28 Z'
  }
];

export const CREST_PATTERNS = [
  { id: 'solid',       label: 'Liso' },
  { id: 'stripes',     label: 'Listras Verticais' },
  { id: 'hoops',       label: 'Listras Horizontais' },
  { id: 'halves',      label: 'Metade Vertical' },
  { id: 'halves-h',    label: 'Metade Horizontal' },
  { id: 'quarters',    label: 'Quadriculado' },
  { id: 'sash',        label: 'Faixa Diagonal ↗' },
  { id: 'sash-rev',    label: 'Faixa Diagonal ↘' },
  { id: 'tricolor-v',  label: 'Tricolor Vertical' },
  { id: 'tricolor-h',  label: 'Tricolor Horizontal' },
  { id: 'pinstripes',  label: 'Riscas Finas Verticais' },
  { id: 'chevron',     label: 'Chevron / V' },
  { id: 'cross',       label: 'Cruz Central' },
  { id: 'saltire',     label: 'Cruz em X' },
  { id: 'border',      label: 'Moldura Interna' }
];

export const CREST_SYMBOLS = [
  { id: 'none',        label: 'Sem símbolo' },
  { id: 'star',        label: 'Estrela' },
  { id: 'crown',       label: 'Coroa' },
  { id: 'ball',        label: 'Bola Clássica' },
  { id: 'bolt',        label: 'Raio' },
  { id: 'anchor',      label: 'Âncora' },
  { id: 'sun',         label: 'Sol' },
  { id: 'tree',        label: 'Pinheiro / Araucária' },
  { id: 'wave',        label: 'Ondas' },
  { id: 'mountain',    label: 'Montanha / Serra' },
  { id: 'wings',       label: 'Asas' },
  { id: 'shield-mini', label: 'Mini Escudo' },
  { id: 'flame',       label: 'Chama' }
];

export const CREST_TEXT_MODES = [
  { id: 'band',        label: 'Faixa Central + Sigla' },
  { id: 'top',         label: 'Cabeçalho + Símbolo' },
  { id: 'clean',       label: 'Limpo (Foco no Símbolo)' }
];

/**
 * Opções apagadas na v1.6.0 e a mais parecida do conjunto atual. Saves, packs e
 * rascunhos antigos que ainda as citam passam a usar a substituta.
 */
export const RETIRED_CREST_OPTIONS = Object.freeze({
  shape: {
    trapezoid: 'pentagon', baroque: 'classic', 'double-round': 'round', notched: 'shield',
    french: 'shield', portuguese: 'shield', hexagon: 'modern', oval: 'round'
  },
  pat: {
    'angled-four': 'sash', 'corner-canton': 'hoops', 'sash-multi': 'sash', 'sash-rev-multi': 'sash-rev',
    'center-band': 'hoops', 'sash-over-stripes': 'stripes', mimosa: 'hoops', 'globe-meridians': 'cross',
    'polar-petals': 'solid', 'diag-stripes': 'sash', 'diag-stripes-rev': 'sash-rev', 'hoops-thin': 'hoops',
    'hoops-tricolor': 'tricolor-h', 'stripes-tricolor': 'tricolor-v', 'halves-h-stripe': 'halves-h',
    'side-rays': 'quarters', rays: 'saltire', 'top-band-split': 'halves-h', 'top-t-split': 'halves-h',
    'top-stripes': 'stripes', checkered: 'quarters'
  },
  symbol: {
    eagle: 'wings', 'anchor-oars': 'anchor', 'palmeiral-ring': 'star', 'flag-banner': 'shield-mini',
    caravel: 'wave', maltese: 'shield-mini', 'southern-cross': 'star', 'diamond-gem': 'shield-mini',
    'twin-bulls': 'sun', star8: 'star', hurricane: 'flame', rooster: 'wings', globe: 'ball', lion: 'crown',
    whale: 'wave', laurel: 'crown', oars: 'anchor', torch: 'flame', fortress: 'shield-mini', bull: 'shield-mini'
  },
  textMode: { monogram: 'clean', diagonal: 'band', canton: 'top', bottom: 'band', 'top-clean': 'top' }
});

const SHAPE_MAP = new Map(CREST_SHAPES.map(s => [s.id, s]));
const PATTERN_SET = new Set(CREST_PATTERNS.map(p => p.id));
const SYMBOL_SET = new Set(CREST_SYMBOLS.map(s => s.id));
const TEXT_MODE_SET = new Set(CREST_TEXT_MODES.map(t => t.id));

/* ==========================================================================
   UTILITÁRIOS DE COR, LUMINÂNCIA E CONTRASTE (WCAG 2.1)
   ========================================================================== */

export function isValidHexColor(hex) {
  return typeof hex === 'string' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim());
}

export function normalizeHex(hex, fallback = '#1e293b') {
  if (!isValidHexColor(hex)) return fallback;
  const clean = hex.trim().toLowerCase();
  if (clean.length === 4) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  return clean;
}

function hexToRgb(hex) {
  const full = normalizeHex(hex, '#000000');
  return {
    r: parseInt(full.slice(1, 3), 16),
    g: parseInt(full.slice(3, 5), 16),
    b: parseInt(full.slice(5, 7), 16)
  };
}

function rgbToHex(r, g, b) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    clamp(r).toString(16).padStart(2, '0') +
    clamp(g).toString(16).padStart(2, '0') +
    clamp(b).toString(16).padStart(2, '0')
  );
}

export function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hexA, hexB) {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getBestTextColor(bgHex) {
  const contrastWhite = getContrastRatio(bgHex, '#ffffff');
  const contrastDark = getContrastRatio(bgHex, '#0f172a');
  return contrastWhite >= contrastDark ? '#ffffff' : '#0f172a';
}

function mixHex(hexA, hexB, factor) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * factor,
    a.g + (b.g - a.g) * factor,
    a.b + (b.b - a.b) * factor
  );
}

export function colorDistanceRgb(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/** Cores do SVG próprio, das mais para as menos marcantes (cromáticas, escuras, quase brancas). */
export function extractColorsFromCustomSvg(svgStr) {
  if (typeof svgStr !== 'string' || !svgStr) return [];
  const counts = new Map();
  const addColor = hex => {
    const norm = normalizeHex(hex);
    counts.set(norm, (counts.get(norm) || 0) + 1);
  };

  const hexMatches = svgStr.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F])/g) || [];
  hexMatches.forEach(addColor);

  const rgbRegex = /rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)/gi;
  let m;
  while ((m = rgbRegex.exec(svgStr)) !== null) {
    addColor(rgbToHex(Number(m[1]), Number(m[2]), Number(m[3])));
  }

  const scored = [...counts.entries()].map(([hex, count]) => {
    const { r, g, b } = hexToRgb(hex);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const isNearWhite = lum > 232 && sat < 0.15;
    const isChromatic = sat >= 0.22 && lum > 22 && lum < 235;
    const tier = isChromatic ? 3 : !isNearWhite ? 2 : 1;
    return { hex, count, tier };
  });

  scored.sort((a, b) => (b.tier !== a.tier ? b.tier - a.tier : b.count - a.count));
  return scored.map(item => item.hex);
}

/** Cores que representam o clube nos gráficos: as do SVG próprio ou, sem ele, c1, c2 e c3. */
function getChartColorCandidates(club) {
  const crest = getClubCrestConfig(club);
  const svgColors = crest.customSvg ? extractColorsFromCustomSvg(crest.customSvg) : [];
  return svgColors.length > 0 ? svgColors : [crest.c1, crest.c2, crest.c3];
}

const CHART_MIN_CONTRAST = 3.2;
const getChartBackground = theme => (theme === 'light' ? '#ffffff' : '#111923');

/**
 * Garante uma cor de alto contraste para linhas e barras nos gráficos SVG,
 * evitando clubes pretos invisíveis no modo escuro e brancos no modo claro.
 */
export function getAccessibleClubColor(club, theme = 'dark') {
  const bg = getChartBackground(theme);
  const candidates = getChartColorCandidates(club);
  const accessible = candidates.find(col => getContrastRatio(col, bg) >= CHART_MIN_CONTRAST);
  if (accessible) return accessible;

  const target = theme === 'light' ? '#0f172a' : '#f8fafc';
  for (let step = 1; step <= 10; step++) {
    const adjusted = mixHex(candidates[0], target, step * 0.09);
    if (getContrastRatio(adjusted, bg) >= CHART_MIN_CONTRAST) {
      return adjusted;
    }
  }

  return theme === 'light' ? '#1e293b' : '#e2e8f0';
}

/** Cor do clube que não se confunde com `avoidHex`, ou null se nenhuma das suas serve. */
export function getDistinctClubColor(club, theme, avoidHex) {
  const bg = getChartBackground(theme);
  return [getAccessibleClubColor(club, theme), ...getChartColorCandidates(club)].find(col =>
    getContrastRatio(col, bg) >= CHART_MIN_CONTRAST && colorDistanceRgb(col, avoidHex) >= 55
  ) || null;
}

/* ==========================================================================
   NORMALIZAÇÃO DO CONTRATO club.crest (v5 HÍBRIDO: PROCEDURAL + customSvg)
   ========================================================================== */

/** Devolve a opção pedida, a substituta de uma opção apagada ou o valor padrão. */
function resolveCrestOption(field, value, validIds, fallback) {
  if (validIds.has(value)) return value;
  const retired = RETIRED_CREST_OPTIONS[field];
  return Object.hasOwn(retired, value) ? retired[value] : fallback;
}

export function normalizeCrestConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const shape = resolveCrestOption('shape', src.shape, SHAPE_MAP, 'shield');
  const c1 = normalizeHex(src.c1, '#1e293b');
  const c2 = normalizeHex(src.c2, '#f8fafc');
  const defaultC3 = c2 === '#f8fafc' || c2 === '#ffffff' ? '#facc15' : '#f8fafc';
  const c3 = normalizeHex(src.c3, defaultC3);
  const pat = resolveCrestOption('pat', src.pat, PATTERN_SET, 'solid');
  const symbol = resolveCrestOption('symbol', src.symbol, SYMBOL_SET, 'none');
  const symbolColor = normalizeHex(src.symbolColor, '#ffffff');
  const textMode = resolveCrestOption('textMode', src.textMode, TEXT_MODE_SET, 'band');
  const borderColor = normalizeHex(src.borderColor, '#e2e8f0');

  const normalized = {
    shape,
    c1,
    c2,
    c3,
    pat,
    symbol,
    symbolColor,
    textMode,
    borderColor
  };

  if (typeof src.customSvg === 'string') {
    const trimmedSvg = src.customSvg.trim();
    if (trimmedSvg.startsWith('<svg') && trimmedSvg.endsWith('</svg>')) {
      normalized.customSvg = trimmedSvg;
    }
  }

  return normalized;
}

/**
 * Extrai a configuração visual normalizada do escudo suportando
 * v5 (híbrido com customSvg), v3 (completo), v2 e v0.1 legado plano.
 */
export function getClubCrestConfig(club) {
  if (!club) return normalizeCrestConfig(null);
  if (club.crest) return normalizeCrestConfig(club.crest);
  return normalizeCrestConfig({
    shape: 'shield',
    c1: club.c1,
    c2: club.c2,
    pat: club.pat
  });
}

/* ==========================================================================
   GERAÇÃO DOS PADRÕES E SÍMBOLOS VETORIAIS
   ========================================================================== */

function buildPatternSvg(pat, c1, c2, c3) {
  switch (pat) {
    case 'stripes':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <rect x="8" width="8" height="46" fill="${c2}" />
        <rect x="24" width="8" height="46" fill="${c2}" />`;

    case 'pinstripes':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <rect x="6" width="2.2" height="46" fill="${c2}" />
        <rect x="12.5" width="2.2" height="46" fill="${c2}" />
        <rect x="19" width="2.2" height="46" fill="${c2}" />
        <rect x="25.5" width="2.2" height="46" fill="${c2}" />
        <rect x="32" width="2.2" height="46" fill="${c2}" />`;

    case 'hoops':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <rect y="14" width="40" height="8" fill="${c2}" />
        <rect y="30" width="40" height="8" fill="${c2}" />`;

    case 'halves':
      return `
        <rect width="20" height="46" fill="${c1}" />
        <rect x="20" width="20" height="46" fill="${c2}" />`;

    case 'halves-h':
      return `
        <rect width="40" height="26" fill="${c1}" />
        <rect y="26" width="40" height="20" fill="${c2}" />`;

    case 'quarters':
      return `
        <rect width="20" height="26" fill="${c1}" />
        <rect x="20" width="20" height="26" fill="${c2}" />
        <rect y="26" width="20" height="20" fill="${c2}" />
        <rect x="20" y="26" width="20" height="20" fill="${c1}" />`;

    case 'sash':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <polygon points="-6,40 36,-2 46,8 4,50" fill="${c2}" />`;

    case 'sash-rev':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <polygon points="4,-2 46,40 36,50 -6,8" fill="${c2}" />`;

    case 'tricolor-v':
      return `
        <rect x="0" width="14" height="46" fill="${c1}" />
        <rect x="14" width="12" height="46" fill="${c2}" />
        <rect x="26" width="14" height="46" fill="${c3}" />`;

    case 'tricolor-h':
      return `
        <rect y="0" width="40" height="21" fill="${c1}" />
        <rect y="21" width="40" height="9" fill="${c2}" />
        <rect y="30" width="40" height="16" fill="${c3}" />`;

    case 'chevron':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <polygon points="0,19 20,33 40,19 40,28 20,42 0,28" fill="${c2}" />
        <polygon points="0,16 20,30 40,16 40,19.5 20,33.5 0,19.5" fill="${c3}" />`;

    case 'cross':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <rect x="15" width="10" height="46" fill="${c2}" />
        <rect y="21" width="40" height="10" fill="${c2}" />
        <rect x="17.5" width="5" height="46" fill="${c3}" />
        <rect y="23.5" width="40" height="5" fill="${c3}" />`;

    case 'saltire':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <polygon points="-4,10 6,2 44,40 34,48" fill="${c2}" />
        <polygon points="34,2 44,10 6,48 -4,40" fill="${c2}" />
        <polygon points="-2,8 2,4 42,44 38,48" fill="${c3}" />
        <polygon points="38,4 42,8 2,48 -2,44" fill="${c3}" />`;

    case 'border':
      return `
        <rect width="40" height="46" fill="${c2}" />
        <rect x="6.5" y="12.5" width="27" height="27" rx="6" fill="${c1}" stroke="${c3}" stroke-width="2" />`;

    case 'solid':
    default:
      return `<rect width="40" height="46" fill="${c1}" />`;
  }
}

function buildSymbolShape(symbolId, fill, stroke) {
  switch (symbolId) {
    case 'star':
      return `<polygon points="0,-7.5 2.2,-2.3 7.7,-2.1 3.4,1.3 4.9,6.7 0,3.6 -4.9,6.7 -3.4,1.3 -7.7,-2.1 -2.2,-2.3" fill="${fill}" stroke="${stroke}" stroke-width="0.9" stroke-linejoin="round" />`;

    case 'crown':
      return `<path d="M-7,4 L-7.5,-3.5 L-3.2,0.5 L0,-5.5 L3.2,0.5 L7.5,-3.5 L7,4 Z M-7,5.2 L7,5.2 L7,6.8 L-7,6.8 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round" />`;

    case 'ball':
      return `
        <circle cx="0" cy="0" r="6.8" fill="${fill}" stroke="${stroke}" stroke-width="1.1" />
        <polygon points="0,-2.8 2.6,-0.9 1.6,2.2 -1.6,2.2 -2.6,-0.9" fill="${stroke}" />
        <path d="M0,-2.8 L0,-6.6 M2.6,-0.9 L6.2,-2.2 M1.6,2.2 L4.2,5.3 M-1.6,2.2 L-4.2,5.3 M-2.6,-0.9 L-6.2,-2.2" stroke="${stroke}" stroke-width="0.9" />`;

    case 'bolt':
      return `<polygon points="1.8,-7.5 -5.2,0.8 -0.4,0.8 -2.2,7.5 5.4,-1.2 0.5,-1.2" fill="${fill}" stroke="${stroke}" stroke-width="0.85" stroke-linejoin="round" />`;

    case 'anchor':
      return `
        <circle cx="0" cy="-5.2" r="1.9" fill="none" stroke="${fill}" stroke-width="1.6" />
        <path d="M0,-3.2 L0,5.5 M-4,-1.2 L4,-1.2 M-6,1.5 C-5.5,5.5 -2.5,6.8 0,6.8 C2.5,6.8 5.5,5.5 6,1.5" fill="none" stroke="${fill}" stroke-width="1.7" stroke-linecap="round" />
        <polygon points="-7.2,1.2 -5.5,0 -4.8,2.4" fill="${fill}" />
        <polygon points="7.2,1.2 5.5,0 4.8,2.4" fill="${fill}" />`;

    case 'sun':
      return `
        <circle cx="0" cy="0" r="3.9" fill="${fill}" stroke="${stroke}" stroke-width="0.7" />
        <path d="M0,-7.5 L0,-5.3 M0,5.3 L0,7.5 M-7.5,0 L-5.3,0 M5.3,0 L7.5,0 M-5.3,-5.3 L-3.8,-3.8 M3.8,3.8 L5.3,5.3 M5.3,-5.3 L3.8,-3.8 M-3.8,3.8 L-5.3,5.3" stroke="${fill}" stroke-width="1.5" stroke-linecap="round" />`;

    case 'tree':
      return `
        <path d="M0,-7.2 C-4.8,-7.2 -7.4,-4.4 -6.6,-2.5 C-5.8,-0.8 -3,-1.2 -1.2,-1.2 L-1.2,6.6 L1.2,6.6 L1.2,-1.2 C3,-1.2 5.8,-0.8 6.6,-2.5 C7.4,-4.4 4.8,-7.2 0,-7.2 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.85" stroke-linejoin="round" />`;

    case 'wave':
      return `
        <path d="M-7.2,-1.5 Q-3.6,-5.2 0,-1.5 T7.2,-1.5" fill="none" stroke="${fill}" stroke-width="2.1" stroke-linecap="round" />
        <path d="M-7.2,3.2 Q-3.6,-0.5 0,3.2 T7.2,3.2" fill="none" stroke="${fill}" stroke-width="2.1" stroke-linecap="round" />`;

    case 'mountain':
      return `
        <polygon points="-7.8,6 -2.2,-5.8 1.5,1.4 3.8,-2.6 7.8,6" fill="${fill}" stroke="${stroke}" stroke-width="0.85" stroke-linejoin="round" />`;

    case 'wings':
      return `
        <path d="M0,4.5 C-2,1.5 -5.5,0 -8,-4.5 C-5,-3.2 -2.2,-2.2 -0.6,-0.4 L0,-4.8 L0.6,-0.4 C2.2,-2.2 5,-3.2 8,-4.5 C5.5,0 2,1.5 0,4.5 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round" />`;

    case 'shield-mini':
      return `<path d="M-5.5,-5.5 L0,-7 L5.5,-5.5 L5.5,0.5 C5.5,4.2 0,7.2 0,7.2 C0,7.2 -5.5,4.2 -5.5,0.5 Z" fill="${fill}" stroke="${stroke}" stroke-width="1" />`;

    case 'flame':
      return `<path d="M0,-7.5 C3.2,-3.8 6,-1 5.6,2.6 C5.3,5.5 2.8,7.2 0,7.2 C-2.8,7.2 -5.4,5.4 -5.6,2.4 C-5.8,-0.5 -3.6,-2.5 -2.2,-4.3 C-2.3,-2.2 -1.2,-1.4 -0.4,-1.8 C-1.4,-4 -0.9,-6.2 0,-7.5 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round" />`;

    case 'none':
    default:
      return '';
  }
}

function escapeXml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function countTitleStars(club, size) {
  const titlesA = club && club.titles ? club.titles.serieA : 0;
  if (!(titlesA > 0) || size < 22) return 0;
  return Math.min(titlesA, 5);
}

function buildStarsSvg(club, size) {
  const count = countTitleStars(club, size);
  if (count <= 0) return { html: '', hasStars: false };
  const startX = 20 - ((count - 1) * 5.8) / 2;
  let html = '';
  for (let i = 0; i < count; i++) {
    html += `<circle data-crest-star="1" cx="${startX + i * 5.8}" cy="4.2" r="2.1" fill="#facc15" stroke="#78350f" stroke-width="0.6" />`;
  }
  return { html, hasStars: true };
}

const PIXEL_COLOR_KIT = { mixHex, getRelativeLuminance, getContrastRatio, getBestTextColor };

function renderPixelStyle(club, cfg, shape, size, height, isCoarse) {
  return renderPixelCrest({
    cfg,
    shape,
    size,
    height,
    isCoarse,
    abbr: String(club.abbr || 'CLB').toUpperCase().normalize('NFD').replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'CLB',
    stars: countTitleStars(club, size),
    patternSvg: buildPatternSvg(cfg.pat, cfg.c1, cfg.c2, cfg.c3),
    symbolMarkup: stroke => buildSymbolShape(cfg.symbol, cfg.symbolColor, stroke),
    kit: PIXEL_COLOR_KIT
  });
}

/** Camadas do estilo Relevo: sombra e luz internas e o contorno escuro externo. */
function buildReliefLayers(path) {
  return {
    inner: `<path d="${path}" fill="none" stroke="#0b1030" stroke-opacity="0.38" stroke-width="7" transform="translate(-1.3,-1.6)" /><path d="${path}" fill="none" stroke="#ffffff" stroke-opacity="0.34" stroke-width="5.4" transform="translate(1.1,1.3)" />`,
    outline: `<path d="${path}" fill="none" stroke="#0f172a" stroke-width="4.4" stroke-linejoin="round" />`
  };
}

/**
 * Renderiza o escudo SVG inline do clube em modo híbrido:
 * - Se club.crest.customSvg estiver definido e válido, renderiza o SVG próprio
 *   com IDs/estilos isolados por instância e SEM estrelas automáticas de título
 *   (Sprint 10), aproveitando o box central completo.
 * - Caso contrário (ou se o SVG próprio falhar), usa o motor procedural v3
 *   mantendo as estrelas de título da Série A ativas.
 * - O estilo vem das preferências (js/prefs.js) e só afeta o escudo procedural.
 */
export function renderCrest(club, size = 26, style = getPrefs().crestStyle) {
  if (!club) return '';
  crestUidCounter += 1;
  const uid = `cr_${club.id ?? 'x'}_${size}_${crestUidCounter}`;
  const cfg = getClubCrestConfig(club);
  const height = Math.round(size * 1.15);

  // Modo SVG Próprio (híbrido v5 / Sprint 10: sem estrelas automáticas)
  if (cfg.customSvg) {
    const prepared = prepareCustomSvgForRender(cfg.customSvg, uid);
    if (prepared) {
      return `
        <svg class="gm-crest gm-crest--custom" width="${size}" height="${height}" viewBox="0 0 40 46" style="flex-shrink:0; display:inline-block; vertical-align:middle;">
          <svg x="2" y="3" width="36" height="40" viewBox="${prepared.viewBox}" preserveAspectRatio="xMidYMid meet" class="${prepared.scopedClass}" ${prepared.inheritedAttrs}>
            ${prepared.innerMarkup}
          </svg>
        </svg>`;
    }
  }

  const shapeObj = SHAPE_MAP.get(cfg.shape) || SHAPE_MAP.get('shield') || CREST_SHAPES[0];

  if (style === 'pixel' || style === 'chunky') {
    const pixelSvg = renderPixelStyle(club, cfg, shapeObj, size, height, style === 'chunky');
    if (pixelSvg) return pixelSvg; // vazio = navegador sem leitura de canvas: segue no vetorial
  }

  // Modo Procedural (v3 — padrão e fallback automático)
  const stars = buildStarsSvg(club, size);
  const isRelief = style === 'relief';
  const relief = isRelief ? buildReliefLayers(shapeObj.path) : { inner: '', outline: '' };
  const abbr = escapeXml((club.abbr || 'CLB').slice(0, 4).toUpperCase());
  const isMicro = size < 21;

  const patternSvg = buildPatternSvg(cfg.pat, cfg.c1, cfg.c2, cfg.c3);
  const symStroke = getContrastRatio(cfg.symbolColor, '#0f172a') >= 3.2 ? '#0f172a' : '#f8fafc';
  const hasSymbol = cfg.symbol !== 'none';

  let overlayInsideClip = '';
  let foregroundSvg = '';

  if (cfg.textMode === 'band') {
    if (hasSymbol && !isMicro) {
      overlayInsideClip += `<rect x="2" y="15.5" width="36" height="10" fill="rgba(10,15,25,0.68)" />`;
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke);
      foregroundSvg = `
        <text x="20" y="23.4" text-anchor="middle" fill="#ffffff" font-size="8.4" font-weight="900" font-family="sans-serif" letter-spacing="0.2">${abbr}</text>
        <g transform="translate(20, 33) scale(0.68)">${symSvg}</g>`;
    } else {
      overlayInsideClip += `<rect x="2" y="20" width="36" height="11.5" fill="rgba(10,15,25,0.66)" />`;
      foregroundSvg = `
        <text x="20" y="28.7" text-anchor="middle" fill="#ffffff" font-size="9.2" font-weight="900" font-family="sans-serif" letter-spacing="0.2">${abbr}</text>`;
    }
  } else if (cfg.textMode === 'top') {
    const headerBg = cfg.c3;
    const headerText = getBestTextColor(headerBg);
    const isNarrowTop = cfg.shape === 'diamond';
    const headerBottom = isNarrowTop ? 20.5 : 19.5;
    overlayInsideClip += `
      <rect x="0" y="6" width="40" height="${headerBottom - 6}" fill="${headerBg}" />
      <line x1="0" y1="${headerBottom}" x2="40" y2="${headerBottom}" stroke="${cfg.borderColor}" stroke-width="1" />`;

    const textY = isNarrowTop ? '18.6' : '16.9';
    const textSize = isNarrowTop ? '6.4' : '7.8';

    foregroundSvg = `
      <text x="20" y="${textY}" text-anchor="middle" fill="${headerText}" font-size="${textSize}" font-weight="900" font-family="sans-serif" letter-spacing="0.2">${abbr}</text>`;

    if (hasSymbol) {
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke);
      const scale = isMicro ? 0.82 : 0.9;
      foregroundSvg += `<g transform="translate(20, 30.8) scale(${scale})">${symSvg}</g>`;
    }
  } else {
    if (hasSymbol) {
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke);
      foregroundSvg = `<g transform="translate(20, 26.5) scale(1.08)">${symSvg}</g>`;
    } else {
      const txtColor = getBestTextColor(cfg.c1);
      const txtStroke = txtColor === '#ffffff' ? 'rgba(0,0,0,0.65)' : 'rgba(255,255,255,0.65)';
      foregroundSvg = `
        <text x="20" y="29" text-anchor="middle" fill="${txtColor}" stroke="${txtStroke}" stroke-width="2.2" paint-order="stroke" font-size="9.5" font-weight="900" font-family="sans-serif">${abbr}</text>`;
    }
  }

  return `
    <svg class="gm-crest gm-crest--procedural${isRelief ? ' gm-crest--relief' : ''}${isRelief && size > 30 ? ' gm-crest--relief-lg' : ''}" width="${size}" height="${height}" viewBox="0 0 40 46" style="flex-shrink:0; display:inline-block; vertical-align:middle;">
      <defs>
        <clipPath id="${uid}">
          <path d="${shapeObj.path}" />
        </clipPath>
      </defs>
      <g clip-path="url(#${uid})">
        ${patternSvg}
        ${overlayInsideClip}${relief.inner}
      </g>${relief.outline}
      <path d="${shapeObj.path}" fill="none" stroke="${cfg.borderColor}" stroke-width="1.8" stroke-linejoin="round" />
      ${foregroundSvg}
      ${stars.html}
    </svg>`;
}