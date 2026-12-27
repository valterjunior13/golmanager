/* ==========================================================================
   MOTOR DE RENDERIZAÇÃO DE ESCUDOS SVG & ACESSIBILIDADE DE CORES
   Suporte híbrido: motor procedural v3 + customSvg sanitizado v5 (fallback).
   Reutilizável no jogo principal e na Oficina (tools/crest-studio.html).
   ========================================================================== */

import { prepareCustomSvgForRender } from './svg-utils.js';
import { getPrefs } from './prefs.js';
import { renderPixelCrest } from './crest-pixel.js';

let crestUidCounter = 0;

// Formatos em ordem alfabética (PT-BR)
export const CREST_SHAPES = [
  {
    id: 'trapezoid',
    label: 'Brasão 5 Pontas (Reto + V)',
    path: 'M3.5,9 L36.5,9 L36.5,20.5 L20,44 L3.5,20.5 Z'
  },
  {
    id: 'baroque',
    label: 'Brasão Barroco (Ondulado)',
    path: 'M5,11 Q12,7.5 20,10 Q28,7.5 35,11 C38,16 36,24 35,31 C33,38 25,41 20,44 C15,41 7,38 5,31 C4,24 2,16 5,11 Z'
  },
  {
    id: 'classic',
    label: 'Brasão Italiano',
    path: 'M6,10 C12,7.5 28,7.5 34,10 C37,15 36,24 34,30 C31,37 24,41 20,44 C16,41 9,37 6,30 C4,24 3,15 6,10 Z'
  },
  {
    id: 'round',
    label: 'Circular',
    path: 'M20,9 A16.5,16.5 0 1,1 20,42 A16.5,16.5 0 1,1 20,9 Z'
  },
  {
    id: 'double-round',
    label: 'Circular com Anel Duplo',
    path: 'M20,9 A16.5,16.5 0 1,1 20,42 A16.5,16.5 0 1,1 20,9 Z',
    innerRing: { cx: 20, cy: 25.5, r: 12.6 }
  },
  {
    id: 'notched',
    label: 'Escudo Chanfrado',
    path: 'M8,9 L32,9 L36,13 L36,27 C36,36 25,41 20,44 C15,41 4,36 4,27 L4,13 Z'
  },
  {
    id: 'shield',
    label: 'Escudo Clássico',
    path: 'M4,10 L20,7 L36,10 L36,26 C36,36 20,44 20,44 C20,44 4,36 4,26 Z'
  },
  {
    id: 'french',
    label: 'Escudo Francês (Orelhas)',
    path: 'M4,10 Q12,12 20,8 Q28,12 36,10 L36,27 C36,36 26,41 20,44 C14,41 4,36 4,27 Z'
  },
  {
    id: 'portuguese',
    label: 'Escudo Português (Base em U)',
    path: 'M4.5,9 L35.5,9 L35.5,28 A15.5,15.5 0 0,1 4.5,28 Z'
  },
  {
    id: 'hexagon',
    label: 'Hexagonal Moderno',
    path: 'M20,8 L36,16.5 L36,35.5 L20,44 L4,35.5 L4,16.5 Z'
  },
  {
    id: 'diamond',
    label: 'Losango',
    path: 'M20,8 L37,26 L20,44 L3,26 Z'
  },
  {
    id: 'modern',
    label: 'Moderno Recortado',
    path: 'M4,11 L13,8 L27,8 L36,11 L35,28 L20,44 L5,28 Z'
  },
  {
    id: 'oval',
    label: 'Oval Vertical',
    path: 'M20,8 A14.5,18 0 1,1 20,44 A14.5,18 0 1,1 20,8 Z'
  },
  {
    id: 'pentagon',
    label: 'Pentagonal Retrô',
    path: 'M5,9 L35,9 L37,25 L20,44 L3,25 Z'
  },
  {
    id: 'pointed',
    label: 'Suíço Pontiagudo',
    path: 'M4,9 L36,9 L36,24 C36,34 25,40 20,44 C15,40 4,34 4,24 Z'
  }
];

// Padrões em ordem alfabética (PT-BR)
export const CREST_PATTERNS = [
  { id: 'angled-four',       label: '4 Listras Inclinadas (Moderno)' },
  { id: 'corner-canton',     label: 'Cantão + Listras Horizontais (3 cores)' },
  { id: 'chevron',           label: 'Chevron / V (3 cores)' },
  { id: 'cross',             label: 'Cruz Central (3 cores)' },
  { id: 'saltire',           label: 'Cruz em X (3 cores)' },
  { id: 'sash-multi',        label: 'Diagonal Múltipla ↗ (3 cores)' },
  { id: 'sash-rev-multi',    label: 'Diagonal Múltipla ↘ (3 cores)' },
  { id: 'center-band',       label: 'Faixa Central + Filetes (3 cores)' },
  { id: 'sash',              label: 'Faixa Diagonal ↗' },
  { id: 'sash-rev',          label: 'Faixa Diagonal ↘' },
  { id: 'sash-over-stripes', label: 'Faixa Diagonal sobre Listras (3 cores)' },
  { id: 'mimosa',            label: 'Faixas Mimosa Curvas' },
  { id: 'globe-meridians',   label: 'Globo / Meridianos Curvos (3 cores)' },
  { id: 'polar-petals',      label: 'Gomos Polares Curvos (Centro Livre)' },
  { id: 'solid',             label: 'Liso (1 cor)' },
  { id: 'diag-stripes',      label: 'Listras Diagonais ↗' },
  { id: 'diag-stripes-rev',  label: 'Listras Diagonais ↘' },
  { id: 'hoops',             label: 'Listras Horizontais' },
  { id: 'hoops-thin',        label: 'Listras Horizontais Finas' },
  { id: 'hoops-tricolor',    label: 'Listras Horizontais Tricolor (3 cores)' },
  { id: 'stripes',           label: 'Listras Verticais' },
  { id: 'stripes-tricolor',  label: 'Listras Verticais Tricolor (3 cores)' },
  { id: 'halves-h-stripe',   label: 'Metade Horiz. + Filete Central (3 cores)' },
  { id: 'halves-h',          label: 'Metade Horizontal' },
  { id: 'halves',            label: 'Metade Vertical' },
  { id: 'border',            label: 'Moldura Interna (3 cores)' },
  { id: 'quarters',          label: 'Quadriculado (4 Quartos)' },
  { id: 'side-rays',         label: 'Raios Laterais (Catavento)' },
  { id: 'rays',              label: 'Raios Radiais (3 cores)' },
  { id: 'pinstripes',        label: 'Riscas Finas Verticais' },
  { id: 'top-band-split',    label: 'Topo + Faixa + Base Bicolor (3 cores)' },
  { id: 'top-t-split',       label: 'Topo + T Branco + Base Bicolor (3 cores)' },
  { id: 'top-stripes',       label: 'Topo Sólido + Base Listrada (3 cores)' },
  { id: 'tricolor-h',        label: 'Tricolor Horizontal (3 faixas)' },
  { id: 'tricolor-v',        label: 'Tricolor Vertical (3 faixas)' },
  { id: 'checkered',         label: 'Xadrez / Tabuleiro' }
];

// Símbolos em ordem alfabética (PT-BR), com opção neutra no topo
export const CREST_SYMBOLS = [
  { id: 'none',           label: '(Sem símbolo)' },
  { id: 'eagle',          label: 'Águia / Ave' },
  { id: 'anchor',         label: 'Âncora' },
  { id: 'anchor-oars',    label: 'Âncora + Remos Cruzados' },
  { id: 'palmeiral-ring', label: 'Anel de Estrelas + Mini Escudo' },
  { id: 'wings',          label: 'Asas' },
  { id: 'flag-banner',    label: 'Bandeira Tricolor' },
  { id: 'ball',           label: 'Bola Clássica' },
  { id: 'caravel',        label: 'Caravela / Vela' },
  { id: 'flame',          label: 'Chama' },
  { id: 'crown',          label: 'Coroa' },
  { id: 'maltese',        label: 'Cruz Pátea / Malta' },
  { id: 'southern-cross', label: 'Cruzeiro do Sul (5 Estrelas)' },
  { id: 'diamond-gem',    label: 'Diamante / Esmeralda' },
  { id: 'twin-bulls',     label: 'Dois Touros + Sol' },
  { id: 'star',           label: 'Estrela (5 pontas)' },
  { id: 'star8',          label: 'Estrela (8 pontas)' },
  { id: 'hurricane',      label: 'Furacão / Espiral' },
  { id: 'rooster',        label: 'Galo' },
  { id: 'globe',          label: 'Globo Terrestre' },
  { id: 'lion',           label: 'Leão Heráldico' },
  { id: 'shield-mini',    label: 'Mini Escudo' },
  { id: 'mountain',       label: 'Montanha / Serra' },
  { id: 'wave',           label: 'Ondas' },
  { id: 'whale',          label: 'Peixe / Baleia' },
  { id: 'tree',           label: 'Pinheiro / Araucária' },
  { id: 'bolt',           label: 'Raio' },
  { id: 'laurel',         label: 'Ramos de Louro' },
  { id: 'oars',           label: 'Remos Cruzados' },
  { id: 'sun',            label: 'Sol' },
  { id: 'torch',          label: 'Tocha' },
  { id: 'fortress',       label: 'Torre / Fortaleza' },
  { id: 'bull',           label: 'Touro' }
];

// Layouts da sigla em ordem alfabética (PT-BR)
export const CREST_TEXT_MODES = [
  { id: 'top',       label: 'Cabeçalho + Símbolo' },
  { id: 'band',      label: 'Faixa Central + Sigla' },
  { id: 'clean',     label: 'Limpo (Foco no Símbolo)' },
  { id: 'monogram',  label: 'Monograma Destacado' },
  { id: 'diagonal',  label: 'Sigla na Faixa Diagonal' },
  { id: 'canton',    label: 'Sigla no Cantão (Sup. Esquerdo)' },
  { id: 'bottom',    label: 'Símbolo + Sigla na Base' },
  { id: 'top-clean', label: 'Topo Transparente (Sigla + Símbolo)' }
];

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

export function normalizeCrestConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const shape = SHAPE_MAP.has(src.shape) ? src.shape : 'shield';
  const c1 = normalizeHex(src.c1, '#1e293b');
  const c2 = normalizeHex(src.c2, '#f8fafc');
  const defaultC3 = c2 === '#f8fafc' || c2 === '#ffffff' ? '#facc15' : '#f8fafc';
  const c3 = normalizeHex(src.c3, defaultC3);
  const pat = PATTERN_SET.has(src.pat) ? src.pat : 'solid';
  const symbol = SYMBOL_SET.has(src.symbol) ? src.symbol : 'none';
  const symbolColor = normalizeHex(src.symbolColor, '#ffffff');
  const textMode = TEXT_MODE_SET.has(src.textMode) ? src.textMode : 'band';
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
    case 'angled-four':
      return `
        <rect width="40" height="46" fill="${c3}" />
        <polygon points="5,31.5 38,8.5 38,13.5 8.8,34.2" fill="${c1}" />
        <polygon points="9.6,35 38,15.2 38,20.2 13.4,37.7" fill="${c2}" />
        <polygon points="14.2,38.5 38,21.9 38,26.9 18,41.2" fill="${c1}" />
        <polygon points="18.8,42 38,28.6 38,33.6 22.6,44.7" fill="${c2}" />`;

    case 'stripes':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <rect x="8" width="8" height="46" fill="${c2}" />
        <rect x="24" width="8" height="46" fill="${c2}" />`;

    case 'stripes-tricolor':
      return `
        <rect x="0" width="8" height="46" fill="${c1}" />
        <rect x="8" width="8" height="46" fill="${c2}" />
        <rect x="16" width="8" height="46" fill="${c3}" />
        <rect x="24" width="8" height="46" fill="${c2}" />
        <rect x="32" width="8" height="46" fill="${c1}" />`;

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

    case 'hoops-thin':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <rect y="11" width="40" height="4.6" fill="${c2}" />
        <rect y="20.2" width="40" height="4.6" fill="${c2}" />
        <rect y="29.4" width="40" height="4.6" fill="${c2}" />
        <rect y="38.6" width="40" height="4.6" fill="${c2}" />`;

    case 'hoops-tricolor':
      return `
        <rect y="0" width="40" height="14" fill="${c1}" />
        <rect y="14" width="40" height="6.5" fill="${c2}" />
        <rect y="20.5" width="40" height="6.5" fill="${c3}" />
        <rect y="27" width="40" height="6.5" fill="${c1}" />
        <rect y="33.5" width="40" height="6.5" fill="${c2}" />
        <rect y="40" width="40" height="6" fill="${c3}" />`;

    case 'mimosa':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <path d="M-2,18.4 Q20,15.8 42,18.4 L42,15.6 Q20,13.0 -2,15.6 Z" fill="${c2}" />
        <path d="M-2,15.0 Q20,12.4 42,15.0" fill="none" stroke="${c3}" stroke-width="0.9" />
        <path d="M-2,32.6 Q20,35.2 42,32.6 L42,35.4 Q20,38.0 -2,35.4 Z" fill="${c2}" />
        <path d="M-2,36.0 Q20,38.6 42,36.0" fill="none" stroke="${c3}" stroke-width="0.9" />`;

    case 'polar-petals': {
      const topPetals = `
        <path d="M19.4,13.4 C17.8,15.2 16.9,18.0 16.7,20.4 L19.4,20.4 Z" fill="${c2}" />
        <path d="M18.1,13.6 C15.2,15.0 13.5,17.6 12.8,20.4 L15.4,20.4 C15.8,18.0 16.7,15.5 18.1,13.6 Z" fill="${c2}" />
        <path d="M16.2,14.2 C12.6,15.7 10.3,17.9 9.1,20.4 L11.5,20.4 C12.5,18.0 14.1,15.8 16.2,14.2 Z" fill="${c2}" />
        <path d="M20.6,13.4 C22.2,15.2 23.1,18.0 23.3,20.4 L20.6,20.4 Z" fill="${c2}" />
        <path d="M21.9,13.6 C24.8,15.0 26.5,17.6 27.2,20.4 L24.6,20.4 C24.2,18.0 23.3,15.5 21.9,13.6 Z" fill="${c2}" />
        <path d="M23.8,14.2 C27.4,15.7 29.7,17.9 30.9,20.4 L28.5,20.4 C27.5,18.0 25.9,15.8 23.8,14.2 Z" fill="${c2}" />`;
      return `
        <rect width="40" height="46" fill="${c1}" />
        <g>${topPetals}</g>
        <g transform="translate(0, 51) scale(1, -1)">${topPetals}</g>`;
    }

    case 'center-band':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <rect y="17.8" width="40" height="2.2" fill="${c3}" />
        <rect y="20" width="40" height="11" fill="${c2}" />
        <rect y="31" width="40" height="2.2" fill="${c3}" />`;

    case 'globe-meridians':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <ellipse cx="20" cy="26" rx="5.5" ry="18" fill="none" stroke="${c2}" stroke-width="2" />
        <ellipse cx="20" cy="26" rx="11.5" ry="18" fill="none" stroke="${c2}" stroke-width="2" />
        <line x1="20" y1="6" x2="20" y2="46" stroke="${c2}" stroke-width="2" />
        <rect y="23" width="40" height="6" fill="${c3}" />
        <line x1="0" y1="23" x2="40" y2="23" stroke="${c2}" stroke-width="1.4" />
        <line x1="0" y1="29" x2="40" y2="29" stroke="${c2}" stroke-width="1.4" />`;

    case 'halves':
      return `
        <rect width="20" height="46" fill="${c1}" />
        <rect x="20" width="20" height="46" fill="${c2}" />`;

    case 'halves-h':
      return `
        <rect width="40" height="26" fill="${c1}" />
        <rect y="26" width="40" height="20" fill="${c2}" />`;

    case 'halves-h-stripe':
      return `
        <rect width="40" height="24.2" fill="${c1}" />
        <rect y="24.2" width="40" height="3.2" fill="${c3}" />
        <rect y="27.4" width="40" height="18.6" fill="${c2}" />`;

    case 'quarters':
      return `
        <rect width="20" height="26" fill="${c1}" />
        <rect x="20" width="20" height="26" fill="${c2}" />
        <rect y="26" width="20" height="20" fill="${c2}" />
        <rect x="20" y="26" width="20" height="20" fill="${c1}" />`;

    case 'checkered': {
      let squares = `<rect width="40" height="46" fill="${c1}" />`;
      const step = 8;
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 5; col++) {
          if ((row + col) % 2 === 1) {
            squares += `<rect x="${col * step}" y="${6 + row * step}" width="${step}" height="${step}" fill="${c2}" />`;
          }
        }
      }
      return squares;
    }

    case 'sash':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <polygon points="-6,40 36,-2 46,8 4,50" fill="${c2}" />`;

    case 'sash-rev':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <polygon points="4,-2 46,40 36,50 -6,8" fill="${c2}" />`;

    case 'sash-over-stripes':
      return `
        <rect width="40" height="46" fill="${c2}" />
        <rect x="5" width="4.6" height="46" fill="${c1}" />
        <rect x="14" width="4.6" height="46" fill="${c1}" />
        <rect x="23" width="4.6" height="46" fill="${c1}" />
        <rect x="32" width="4.6" height="46" fill="${c1}" />
        <polygon points="0,0 42,0 42,7.5 -2,31.5 0,31.5" fill="${c2}" />
        <polygon points="-2,31.5 42,7.5 42,16.8 -2,40.8" fill="${c3}" />
        <line x1="-2" y1="31.5" x2="42" y2="7.5" stroke="${c2}" stroke-width="0.9" />
        <line x1="-2" y1="40.8" x2="42" y2="16.8" stroke="${c2}" stroke-width="0.9" />`;

    case 'sash-multi':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <polygon points="-10,36 32,-6 48,10 6,52" fill="${c3}" />
        <polygon points="-6,40 36,-2 44,6 2,48" fill="${c2}" />
        <polygon points="-1,43 41,1 43,3 1,45" fill="${c1}" />`;

    case 'sash-rev-multi':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <polygon points="8,-6 50,36 34,52 -8,10" fill="${c3}" />
        <polygon points="4,-2 46,40 38,48 -4,6" fill="${c2}" />
        <polygon points="-1,1 41,43 39,45 -3,3" fill="${c1}" />`;

    case 'diag-stripes':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <g transform="rotate(-40 20 26)">
          <rect x="-15" y="-12" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="-1" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="10" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="21" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="32" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="43" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="15.5" width="70" height="1.6" fill="${c3}" />
        </g>`;

    case 'diag-stripes-rev':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <g transform="rotate(40 20 26)">
          <rect x="-15" y="-12" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="-1" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="10" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="21" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="32" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="43" width="70" height="5.5" fill="${c2}" />
          <rect x="-15" y="15.5" width="70" height="1.6" fill="${c3}" />
        </g>`;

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

    case 'top-stripes':
      return `
        <rect width="40" height="46" fill="${c2}" />
        <rect x="6.5" y="20" width="5.5" height="26" fill="${c3}" />
        <rect x="17.25" y="20" width="5.5" height="26" fill="${c3}" />
        <rect x="28" y="20" width="5.5" height="26" fill="${c3}" />
        <rect y="0" width="40" height="20" fill="${c1}" />
        <line x1="0" y1="20" x2="40" y2="20" stroke="${c3}" stroke-width="1.3" />`;

    case 'top-band-split':
      return `
        <rect y="0" width="40" height="19" fill="${c1}" />
        <rect y="19" width="40" height="3.2" fill="${c3}" />
        <rect x="0" y="22.2" width="20" height="24" fill="${c2}" />
        <rect x="20" y="22.2" width="20" height="24" fill="${c1}" />
        <rect x="18.8" y="22.2" width="2.4" height="24" fill="${c3}" />`;

    case 'top-t-split':
      return `
        <rect width="40" height="46" fill="#ffffff" />
        <rect x="0" y="0" width="40" height="18.6" fill="${c1}" />
        <rect x="0" y="20.8" width="18.8" height="25.2" fill="${c2}" />
        <rect x="21.2" y="20.8" width="18.8" height="25.2" fill="${c3}" />`;

    case 'corner-canton':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <rect y="11.5" width="40" height="5" fill="${c2}" />
        <rect y="21.5" width="40" height="5" fill="${c2}" />
        <rect y="31.5" width="40" height="5" fill="${c2}" />
        <rect y="41.5" width="40" height="5" fill="${c2}" />
        <rect x="0" y="0" width="20" height="22" fill="${c1}" />
        <line x1="20" y1="0" x2="20" y2="22" stroke="${c3}" stroke-width="1.4" />
        <line x1="0" y1="22" x2="20" y2="22" stroke="${c3}" stroke-width="1.4" />`;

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

    case 'side-rays':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <polygon points="12.5,25.5 0,9 14,6" fill="${c2}" />
        <polygon points="12.5,25.5 25,6 38,14" fill="${c2}" />
        <polygon points="12.5,25.5 38,37 25,45" fill="${c2}" />
        <polygon points="12.5,25.5 14,45 0,42" fill="${c2}" />
        <circle cx="12.5" cy="25.5" r="3.6" fill="${c2}" stroke="${c1}" stroke-width="1.3" />
        <rect x="16" y="21.2" width="24" height="8.6" fill="${c1}" />
        <line x1="16" y1="21.2" x2="40" y2="21.2" stroke="${c3}" stroke-width="1" />
        <line x1="16" y1="29.8" x2="40" y2="29.8" stroke="${c3}" stroke-width="1" />`;

    case 'rays':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <polygon points="20,26 12,0 28,0" fill="${c2}" />
        <polygon points="20,26 42,10 42,26" fill="${c2}" />
        <polygon points="20,26 42,42 28,48" fill="${c2}" />
        <polygon points="20,26 12,48 -2,42" fill="${c2}" />
        <polygon points="20,26 -2,26 -2,10" fill="${c2}" />
        <circle cx="20" cy="26" r="5" fill="${c3}" />`;

    case 'border':
      return `
        <rect width="40" height="46" fill="${c2}" />
        <rect x="6.5" y="12.5" width="27" height="27" rx="6" fill="${c1}" stroke="${c3}" stroke-width="2" />`;

    case 'solid':
    default:
      return `<rect width="40" height="46" fill="${c1}" />`;
  }
}

function miniStar(cx, cy, r, fill, stroke) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.44;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + Math.cos(angle) * rad).toFixed(2)},${(cy + Math.sin(angle) * rad).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="0.45" stroke-linejoin="round" />`;
}

function buildSymbolShape(symbolId, fill, stroke, accent = '#facc15') {
  switch (symbolId) {
    case 'star':
      return `<polygon points="0,-7.5 2.2,-2.3 7.7,-2.1 3.4,1.3 4.9,6.7 0,3.6 -4.9,6.7 -3.4,1.3 -7.7,-2.1 -2.2,-2.3" fill="${fill}" stroke="${stroke}" stroke-width="0.9" stroke-linejoin="round" />`;

    case 'star8':
      return `<polygon points="0,-7.8 2,-2.7 7.2,-5.4 3.2,-0.8 7.8,1.8 2.4,2.4 4.2,7.5 0,3.6 -4.2,7.5 -2.4,2.4 -7.8,1.8 -3.2,-0.8 -7.2,-5.4 -2,-2.7" fill="${fill}" stroke="${stroke}" stroke-width="0.75" stroke-linejoin="round" />`;

    case 'southern-cross':
      return [
        miniStar(0, -5.6, 2.2, fill, stroke),
        miniStar(0, 5.4, 2.4, fill, stroke),
        miniStar(-4.8, -0.6, 2.0, fill, stroke),
        miniStar(4.6, -1.6, 2.0, fill, stroke),
        miniStar(2.1, 1.8, 1.45, fill, stroke)
      ].join('');

    case 'anchor-oars':
      return `
        <line x1="-6.8" y1="-6.6" x2="6.8" y2="6.6" stroke="${fill}" stroke-width="1.6" stroke-linecap="round" />
        <line x1="6.8" y1="-6.6" x2="-6.8" y2="6.6" stroke="${fill}" stroke-width="1.6" stroke-linecap="round" />
        <ellipse cx="-6.1" cy="-5.9" rx="2.1" ry="1.1" transform="rotate(45 -6.1 -5.9)" fill="${fill}" />
        <ellipse cx="6.1" cy="-5.9" rx="2.1" ry="1.1" transform="rotate(-45 6.1 -5.9)" fill="${fill}" />
        <circle cx="0" cy="-6.2" r="1.4" fill="none" stroke="${fill}" stroke-width="1.2" />
        <path d="M0,-4.7 L0,6.6 M-5.4,3.2 C-4.4,6.4 -2.2,7.5 0,7.5 C2.2,7.5 4.4,6.4 5.4,3.2" fill="none" stroke="${fill}" stroke-width="1.5" stroke-linecap="round" />
        <circle cx="0" cy="0" r="4.1" fill="${stroke}" stroke="${fill}" stroke-width="1.1" />
        <rect x="-2.6" y="-2.2" width="5.2" height="1.2" fill="${fill}" />
        <rect x="-2.6" y="-0.3" width="5.2" height="1.2" fill="${accent}" />
        <rect x="-2.6" y="1.6" width="5.2" height="1.2" fill="${fill}" />`;

    case 'palmeiral-ring':
      return `
        <circle cx="0" cy="0" r="7.2" fill="none" stroke="${fill}" stroke-width="1.1" stroke-dasharray="1.5,2.2" />
        <path d="M-4.3,-4.2 L0,-5.3 L4.3,-4.2 L4.3,0.4 C4.3,3.3 0,5.5 0,5.5 C0,5.5 -4.3,3.3 -4.3,0.4 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.85" />
        <line x1="-1.8" y1="-4.5" x2="-1.8" y2="3.8" stroke="${stroke}" stroke-width="0.9" />
        <line x1="0" y1="-5" x2="0" y2="5.1" stroke="${stroke}" stroke-width="0.9" />
        <line x1="1.8" y1="-4.5" x2="1.8" y2="3.8" stroke="${stroke}" stroke-width="0.9" />`;

    case 'flag-banner':
      return `
        <line x1="-5.8" y1="-6.8" x2="-5.8" y2="7.2" stroke="${fill}" stroke-width="1.4" stroke-linecap="round" />
        <path d="M-5.2,-5.8 Q0,-7.4 6.2,-5.4 L6.2,2.4 Q0,0.4 -5.2,2.0 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.7" />
        <path d="M-5.2,-1.9 Q0,-3.5 6.2,-1.5 L6.2,2.4 Q0,0.4 -5.2,2.0 Z" fill="${accent}" />
        <rect x="-5.1" y="-5.7" width="4.4" height="3.8" fill="${stroke}" />
        <polygon points="-2.9,-4.9 -2.5,-4.0 -1.6,-4.0 -2.3,-3.4 -2.0,-2.5 -2.9,-3.0 -3.8,-2.5 -3.5,-3.4 -4.2,-4.0 -3.3,-4.0" fill="${fill}" />`;

    case 'twin-bulls':
      return `
        <circle cx="0" cy="-1.2" r="4.6" fill="${accent}" stroke="${stroke}" stroke-width="0.6" />
        <path d="M-8.2,1.6 L-5.2,-2.2 L-1.8,-0.8 L-0.9,0.8 L-2.6,2.8 L-4.8,2.2 L-6.4,4.2 L-7.6,3.4 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.55" stroke-linejoin="round" />
        <path d="M8.2,1.6 L5.2,-2.2 L1.8,-0.8 L0.9,0.8 L2.6,2.8 L4.8,2.2 L6.4,4.2 L7.6,3.4 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.55" stroke-linejoin="round" />
        <circle cx="0" cy="-3.6" r="1.5" fill="#ffffff" stroke="${stroke}" stroke-width="0.55" />`;

    case 'crown':
      return `<path d="M-7,4 L-7.5,-3.5 L-3.2,0.5 L0,-5.5 L3.2,0.5 L7.5,-3.5 L7,4 Z M-7,5.2 L7,5.2 L7,6.8 L-7,6.8 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round" />`;

    case 'maltese':
      return `<path d="M-3.5,-7 L0,-5.3 L3.5,-7 L1.8,-1.8 L7,-3.5 L5.3,0 L7,3.5 L1.8,1.8 L3.5,7 L0,5.3 L-3.5,7 L-1.8,1.8 L-7,3.5 L-5.3,0 L-7,-3.5 L-1.8,-1.8 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.75" stroke-linejoin="round" />`;

    case 'ball':
      return `
        <circle cx="0" cy="0" r="6.8" fill="${fill}" stroke="${stroke}" stroke-width="1.1" />
        <polygon points="0,-2.8 2.6,-0.9 1.6,2.2 -1.6,2.2 -2.6,-0.9" fill="${stroke}" />
        <path d="M0,-2.8 L0,-6.6 M2.6,-0.9 L6.2,-2.2 M1.6,2.2 L4.2,5.3 M-1.6,2.2 L-4.2,5.3 M-2.6,-0.9 L-6.2,-2.2" stroke="${stroke}" stroke-width="0.9" />`;

    case 'globe':
      return `
        <circle cx="0" cy="0" r="6.8" fill="none" stroke="${fill}" stroke-width="1.5" />
        <ellipse cx="0" cy="0" rx="3.2" ry="6.8" fill="none" stroke="${fill}" stroke-width="1.1" />
        <line x1="-6.8" y1="0" x2="6.8" y2="0" stroke="${fill}" stroke-width="1.2" />
        <line x1="-5.6" y1="-3.3" x2="5.6" y2="-3.3" stroke="${fill}" stroke-width="1" />
        <line x1="-5.6" y1="3.3" x2="5.6" y2="3.3" stroke="${fill}" stroke-width="1" />`;

    case 'laurel':
      return `
        <path d="M-2,6.5 C-6.2,4.5 -7.5,-1 -4.2,-6.2" fill="none" stroke="${fill}" stroke-width="1.5" stroke-linecap="round" />
        <path d="M2,6.5 C6.2,4.5 7.5,-1 4.2,-6.2" fill="none" stroke="${fill}" stroke-width="1.5" stroke-linecap="round" />
        <path d="M-5.5,3 L-8.2,1.5 M-6.4,0 L-8.6,-2 M-5.2,-3.2 L-7.2,-5.5 M5.5,3 L8.2,1.5 M6.4,0 L8.6,-2 M5.2,-3.2 L7.2,-5.5" stroke="${fill}" stroke-width="1.5" stroke-linecap="round" />
        <circle cx="0" cy="-1.2" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="0.7" />`;

    case 'lion':
      return `
        <polygon points="0,-7.5 3.4,-6.2 6.8,-4.2 6.2,-0.5 7.2,2.8 4.4,5.4 0,7.2 -4.4,5.4 -7.2,2.8 -6.2,-0.5 -6.8,-4.2 -3.4,-6.2" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round" />
        <path d="M-3.2,-1.5 L-1.2,-1.5 M1.2,-1.5 L3.2,-1.5 M-1.5,1.6 L0,3 L1.5,1.6" stroke="${stroke}" stroke-width="1.2" stroke-linecap="round" fill="none" />`;

    case 'eagle':
      return `
        <path d="M0,-6.8 L1.8,-4.5 L0.9,-2.5 C3.2,-3.8 6.2,-4.6 8.2,-5.8 C7.4,-2 5.6,0.6 2.2,1.5 L3.4,6.4 L0,4.8 L-3.4,6.4 L-2.2,1.5 C-5.6,0.6 -7.4,-2 -8.2,-5.8 C-6.2,-4.6 -3.2,-3.8 -0.9,-2.5 L-1.8,-4.5 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.75" stroke-linejoin="round" />`;

    case 'rooster':
      return `
        <path d="M-1,-6.8 C0.5,-7.6 2,-6.8 2.2,-5.4 C3.4,-5.4 4.2,-4.5 3.8,-3.3 L5.6,-2.4 L3.5,-1.5 C3.4,1 2.2,3.4 0.4,5.2 L2.5,6.8 L-2.8,6.8 L-2,4.4 C-4.8,3.6 -6.8,1.2 -6.5,-2 C-5.2,-1.2 -4.2,-1.4 -3.2,-2.6 C-3.2,-4.8 -2.3,-6.2 -1,-6.8 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round" />`;

    case 'bull':
      return `
        <path d="M-7.2,-5.8 C-6.5,-2 -4.5,-1 -3,-1.2 L0,-2.2 L3,-1.2 C4.5,-1 6.5,-2 7.2,-5.8 C7.8,-2.2 6.2,0.8 3.6,1.5 L2.5,6.5 L0,7.2 L-2.5,6.5 L-3.6,1.5 C-6.2,0.8 -7.8,-2.2 -7.2,-5.8 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round" />
        <circle cx="-1.8" cy="1.8" r="0.9" fill="${stroke}" />
        <circle cx="1.8" cy="1.8" r="0.9" fill="${stroke}" />`;

    case 'whale':
      return `
        <path d="M-7.2,1.8 C-6.2,-3 -1.2,-5 3.2,-2.2 C4.6,-1.2 5.4,0.2 6.6,-2.2 L7.8,-0.8 L6.2,1.8 L7.6,4 L5.4,3.4 C3.4,5.2 -3.8,5.6 -7.2,1.8 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.85" stroke-linejoin="round" />
        <circle cx="-3.6" cy="0.6" r="0.9" fill="${stroke}" />`;

    case 'hurricane':
      return `
        <path d="M-6.2,-4.8 C-2.2,-7.6 4.4,-6.8 6.5,-2.5 C4.2,-3.8 1.2,-3.2 0,-1.5 C-1.4,0.4 0.8,2.2 2.4,1 C4.2,-0.4 6.6,1.2 5.6,4.2 C3.4,7.4 -3.5,7.4 -6.4,3.2 C-4.2,4.4 -1.2,3.6 0,1.8 C1.4,-0.2 -0.8,-2.2 -2.6,-0.8 C-4.6,0.6 -7.2,-1.6 -6.2,-4.8 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.7" stroke-linejoin="round" />`;

    case 'caravel':
      return `
        <path d="M-1,-6.8 L-1,2.8 M-1,-5.8 C4.2,-4.6 5.8,-1.5 5.2,2.2 L-5.2,2.2 C-3.8,-0.6 -3.5,-3.6 -1,-5.8 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round" />
        <path d="M-7,3.6 L7,3.6 L4.6,6.8 L-4.6,6.8 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round" />
        <path d="M-0.5,-3.6 L1.5,-3.6 L1.5,-1.6 L3.2,-1.6 L3.2,0 L1.5,0 L1.5,1.6 L-0.5,1.6 L-0.5,0 L-2.2,0 L-2.2,-1.6 L-0.5,-1.6 Z" fill="${accent}" />`;

    case 'oars':
      return `
        <line x1="-6" y1="-6" x2="6" y2="6" stroke="${fill}" stroke-width="1.8" stroke-linecap="round" />
        <line x1="6" y1="-6" x2="-6" y2="6" stroke="${fill}" stroke-width="1.8" stroke-linecap="round" />
        <ellipse cx="-5.6" cy="-5.6" rx="2.2" ry="1.2" transform="rotate(45 -5.6 -5.6)" fill="${fill}" stroke="${stroke}" stroke-width="0.6" />
        <ellipse cx="5.6" cy="-5.6" rx="2.2" ry="1.2" transform="rotate(-45 5.6 -5.6)" fill="${fill}" stroke="${stroke}" stroke-width="0.6" />
        <circle cx="0" cy="0" r="1.8" fill="${stroke}" />`;

    case 'fortress':
      return `
        <path d="M-5.8,-6.5 L-3.2,-6.5 L-3.2,-4.2 L-1.3,-4.2 L-1.3,-6.5 L1.3,-6.5 L1.3,-4.2 L3.2,-4.2 L3.2,-6.5 L5.8,-6.5 L5.8,-2 L4.5,-1 L5.4,6.8 L-5.4,6.8 L-4.5,-1 L-5.8,-2 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round" />
        <path d="M-1.8,6.8 L-1.8,2.6 A1.8,1.8 0 0,1 1.8,2.6 L1.8,6.8 Z" fill="${stroke}" />`;

    case 'torch':
      return `
        <path d="M0,-7.5 C2.4,-5.4 3.4,-3.2 2.2,-1.2 L-2.2,-1.2 C-3.4,-3.2 -2.4,-5.4 0,-7.5 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.7" />
        <polygon points="-3.6,-0.8 3.6,-0.8 1.5,6.8 -1.5,6.8" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round" />`;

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

    case 'diamond-gem':
      return `
        <polygon points="-4,-6 4,-6 7.4,-1.8 0,7 -7.4,-1.8" fill="${fill}" stroke="${stroke}" stroke-width="0.9" stroke-linejoin="round" />
        <path d="M-7.4,-1.8 L7.4,-1.8 M-4,-6 L-2.4,-1.8 L0,7 M4,-6 L2.4,-1.8 L0,7" fill="none" stroke="${stroke}" stroke-width="0.7" />`;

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
    symbolMarkup: stroke => buildSymbolShape(cfg.symbol, cfg.symbolColor, stroke, cfg.c3),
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

  if (shapeObj.innerRing) {
    const r = shapeObj.innerRing;
    overlayInsideClip += `<circle cx="${r.cx}" cy="${r.cy}" r="${r.r}" fill="none" stroke="${cfg.borderColor}" stroke-width="1.35" opacity="0.92" />`;
  }

  if (cfg.textMode === 'band') {
    if (hasSymbol && !isMicro) {
      overlayInsideClip += `<rect x="2" y="15.5" width="36" height="10" fill="rgba(10,15,25,0.68)" />`;
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke, cfg.c3);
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
    const isNarrowTop = cfg.shape === 'diamond' || cfg.shape === 'hexagon' || cfg.shape === 'oval';
    const headerBottom = isNarrowTop ? 20.5 : 19.5;
    overlayInsideClip += `
      <rect x="0" y="6" width="40" height="${headerBottom - 6}" fill="${headerBg}" />
      <line x1="0" y1="${headerBottom}" x2="40" y2="${headerBottom}" stroke="${cfg.borderColor}" stroke-width="1" />`;

    const textY = isNarrowTop ? '18.6' : '16.9';
    const textSize = cfg.shape === 'diamond' ? '6.4' : isNarrowTop ? '7.2' : '7.8';

    foregroundSvg = `
      <text x="20" y="${textY}" text-anchor="middle" fill="${headerText}" font-size="${textSize}" font-weight="900" font-family="sans-serif" letter-spacing="0.2">${abbr}</text>`;

    if (hasSymbol) {
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke, cfg.c3);
      const scale = isMicro ? 0.82 : 0.9;
      foregroundSvg += `<g transform="translate(20, 30.8) scale(${scale})">${symSvg}</g>`;
    }
  } else if (cfg.textMode === 'top-clean') {
    const topBg = cfg.pat === 'angled-four' ? cfg.c3 : cfg.c1;
    const textColor = getContrastRatio(cfg.symbolColor, topBg) >= 3.0 ? cfg.symbolColor : getBestTextColor(topBg);
    const isNarrowTop = cfg.shape === 'diamond' || cfg.shape === 'hexagon' || cfg.shape === 'oval';
    const textY = isNarrowTop ? '18.2' : '16.8';
    const textSize = cfg.shape === 'diamond' ? '6.4' : isNarrowTop ? '7.4' : '8.2';

    foregroundSvg = `
      <text x="20" y="${textY}" text-anchor="middle" fill="${textColor}" font-size="${textSize}" font-weight="900" font-family="sans-serif" letter-spacing="0.3">${abbr}</text>`;

    if (hasSymbol) {
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke, cfg.c3);
      const scale = isMicro ? 0.84 : 0.95;
      foregroundSvg += `<g transform="translate(20, 30.2) scale(${scale})">${symSvg}</g>`;
    }
  } else if (cfg.textMode === 'canton') {
    const cantonBg = cfg.pat === 'angled-four' ? cfg.c3 : cfg.c1;
    const textColor = getContrastRatio(cfg.symbolColor, cantonBg) >= 3.0 ? cfg.symbolColor : getBestTextColor(cantonBg);
    foregroundSvg = `
      <text x="12.2" y="18.2" text-anchor="middle" fill="${textColor}" font-size="6.4" font-weight="900" font-family="sans-serif" letter-spacing="0.1">${abbr}</text>`;

    if (hasSymbol && !isMicro) {
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke, cfg.c3);
      foregroundSvg += `<g transform="translate(26.5, 31) scale(0.65)">${symSvg}</g>`;
    }
  } else if (cfg.textMode === 'diagonal') {
    const isOverStripes = cfg.pat === 'sash-over-stripes';
    const isRev = cfg.pat === 'sash-rev' || cfg.pat === 'sash-rev-multi';
    const angle = isOverStripes ? -29 : isRev ? 42 : -42;
    const bandBg = isOverStripes ? cfg.c3 : cfg.c2;
    const textColor = getContrastRatio(cfg.symbolColor, bandBg) >= 3.0 ? cfg.symbolColor : getBestTextColor(bandBg);
    const tx = 20;
    const ty = isOverStripes ? 24.4 : 25.5;

    if (hasSymbol && !isMicro) {
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke, cfg.c3);
      foregroundSvg += `<g transform="translate(12.2, 16.5) scale(0.54)">${symSvg}</g>`;
    }

    foregroundSvg += `
      <g transform="translate(${tx}, ${ty}) rotate(${angle})">
        <text x="0" y="2.8" text-anchor="middle" fill="${textColor}" font-size="7.4" font-weight="900" font-family="sans-serif" letter-spacing="0.3">${abbr}</text>
      </g>`;
  } else if (cfg.textMode === 'bottom') {
    const isNarrowBottom = cfg.shape === 'diamond' || cfg.shape === 'trapezoid' || cfg.shape === 'hexagon';
    const bandY = isNarrowBottom ? 29.5 : 31;
    const bandH = 8.4;
    overlayInsideClip += `<rect x="2" y="${bandY}" width="36" height="${bandH}" fill="rgba(10,15,25,0.72)" />`;

    if (hasSymbol) {
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke, cfg.c3);
      const scale = isMicro ? 0.78 : 0.88;
      foregroundSvg += `<g transform="translate(20, 21.2) scale(${scale})">${symSvg}</g>`;
    }
    const fontSz = isNarrowBottom ? '6.8' : '7.6';
    foregroundSvg += `
      <text x="20" y="${(bandY + 6.4).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${fontSz}" font-weight="900" font-family="sans-serif" letter-spacing="0.2">${abbr}</text>`;
  } else if (cfg.textMode === 'monogram') {
    const txtColor = cfg.symbolColor;
    const txtStroke = getContrastRatio(txtColor, '#0f172a') >= 3.2 ? '#0f172a' : '#f8fafc';
    if (hasSymbol && !isMicro) {
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke, cfg.c3);
      foregroundSvg = `
        <g transform="translate(20, 17.5) scale(0.55)">${symSvg}</g>
        <text x="20" y="32.5" text-anchor="middle" fill="${txtColor}" stroke="${txtStroke}" stroke-width="2.4" paint-order="stroke" font-size="10.8" font-weight="900" font-family="sans-serif" letter-spacing="0.3">${abbr}</text>`;
    } else {
      foregroundSvg = `
        <text x="20" y="29.4" text-anchor="middle" fill="${txtColor}" stroke="${txtStroke}" stroke-width="2.4" paint-order="stroke" font-size="11.2" font-weight="900" font-family="sans-serif" letter-spacing="0.3">${abbr}</text>`;
    }
  } else {
    if (hasSymbol) {
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke, cfg.c3);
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