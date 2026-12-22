/* ==========================================================================
   MOTOR DE RENDERIZAÇÃO DE ESCUDOS SVG & ACESSIBILIDADE DE CORES
   Reutilizável no jogo principal e na Oficina (tools/crest-studio.html).
   Zero dependência de DOM / window.
   ========================================================================== */

let crestUidCounter = 0;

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
  { id: 'solid',      label: 'Liso (1 cor)' },
  { id: 'stripes',    label: 'Listras Verticais' },
  { id: 'hoops',      label: 'Listras Horizontais' },
  { id: 'halves',     label: 'Metade Vertical' },
  { id: 'halves-h',   label: 'Metade Horizontal' },
  { id: 'quarters',   label: 'Quadriculado' },
  { id: 'sash',       label: 'Faixa Diagonal ↗' },
  { id: 'sash-rev',   label: 'Faixa Diagonal ↘' },
  { id: 'tricolor-v', label: 'Tricolor Vertical (3 cores)' },
  { id: 'tricolor-h', label: 'Tricolor Horizontal (3 cores)' },
  { id: 'pinstripes', label: 'Riscas Finas' },
  { id: 'chevron',    label: 'Chevron / V (3 cores)' },
  { id: 'cross',      label: 'Cruz Central (3 cores)' },
  { id: 'saltire',    label: 'Cruz em X (3 cores)' },
  { id: 'border',     label: 'Moldura Interna (3 cores)' }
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
  { id: 'band',  label: 'Faixa Central + Sigla' },
  { id: 'top',   label: 'Cabeçalho + Símbolo' },
  { id: 'clean', label: 'Limpo (Foco no Símbolo)' }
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

/**
 * Garante uma cor de alto contraste para linhas e barras nos gráficos SVG,
 * evitando clubes pretos invisíveis no modo escuro (ex.: Esporte Mineiro)
 * e clubes brancos invisíveis no modo claro (ex.: Vila do Porto).
 */
export function getAccessibleClubColor(club, theme = 'dark') {
  const bg = theme === 'light' ? '#ffffff' : '#111923';
  const minContrast = 3.2;
  const crest = getClubCrestConfig(club);

  const candidates = [crest.c1, crest.c2, crest.c3];
  for (const col of candidates) {
    if (getContrastRatio(col, bg) >= minContrast) {
      return col;
    }
  }

  // Fallback: clareia (tema escuro) ou escurece (tema claro) a cor primária até atingir contraste seguro
  const target = theme === 'light' ? '#0f172a' : '#f8fafc';
  for (let step = 1; step <= 10; step++) {
    const adjusted = mixHex(crest.c1, target, step * 0.09);
    if (getContrastRatio(adjusted, bg) >= minContrast) {
      return adjusted;
    }
  }

  return theme === 'light' ? '#1e293b' : '#e2e8f0';
}

/* ==========================================================================
   NORMALIZAÇÃO DO CONTRATO club.crest (v3)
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

  return {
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
}

/**
 * Extrai a configuração visual normalizada do escudo suportando
 * v3 (completo), v2 (shape/c1/c2/pat) e v0.1 legado plano.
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

    case 'pinstripes':
      return `
        <rect width="40" height="46" fill="${c1}" />
        <rect x="6" width="2.2" height="46" fill="${c2}" />
        <rect x="12.5" width="2.2" height="46" fill="${c2}" />
        <rect x="19" width="2.2" height="46" fill="${c2}" />
        <rect x="25.5" width="2.2" height="46" fill="${c2}" />
        <rect x="32" width="2.2" height="46" fill="${c2}" />`;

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

/**
 * Símbolos vetoriais centrados em (0, 0) dentro de uma caixa aproximada de 16x16.
 */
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

/**
 * Renderiza o escudo SVG inline do clube com suporte a formatos, 3 cores,
 * padrões, símbolos vetoriais, modos de sigla e estrelas de título da Série A.
 */
export function renderCrest(club, size = 26) {
  if (!club) return '';
  crestUidCounter += 1;
  const uid = `cr_${club.id ?? 'x'}_${size}_${crestUidCounter}`;
  const cfg = getClubCrestConfig(club);
  const shapeObj = SHAPE_MAP.get(cfg.shape) || CREST_SHAPES[0];
  const abbr = escapeXml((club.abbr || 'CLB').slice(0, 4).toUpperCase());
  const isMicro = size < 21;

  const patternSvg = buildPatternSvg(cfg.pat, cfg.c1, cfg.c2, cfg.c3);
  const symStroke = getContrastRatio(cfg.symbolColor, '#0f172a') >= 3.2 ? '#0f172a' : '#f8fafc';
  const hasSymbol = cfg.symbol !== 'none';

  let overlayInsideClip = '';
  let foregroundSvg = '';

  if (cfg.textMode === 'band') {
    if (hasSymbol && !isMicro) {
      overlayInsideClip = `<rect x="2" y="15.5" width="36" height="10" fill="rgba(10,15,25,0.68)" />`;
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke);
      foregroundSvg = `
        <text x="20" y="23.4" text-anchor="middle" fill="#ffffff" font-size="8.4" font-weight="900" font-family="sans-serif" letter-spacing="0.2">${abbr}</text>
        <g transform="translate(20, 33) scale(0.68)">${symSvg}</g>`;
    } else {
      overlayInsideClip = `<rect x="2" y="20" width="36" height="11.5" fill="rgba(10,15,25,0.66)" />`;
      foregroundSvg = `
        <text x="20" y="28.7" text-anchor="middle" fill="#ffffff" font-size="9.2" font-weight="900" font-family="sans-serif" letter-spacing="0.2">${abbr}</text>`;
    }
  } else if (cfg.textMode === 'top') {
    const headerBg = cfg.c3;
    const headerText = getBestTextColor(headerBg);
    overlayInsideClip = `
      <rect x="0" y="6" width="40" height="13.5" fill="${headerBg}" />
      <line x1="0" y1="19.5" x2="40" y2="19.5" stroke="${cfg.borderColor}" stroke-width="1" />`;

    const textY = cfg.shape === 'diamond' ? '18.2' : '16.9';
    const textSize = cfg.shape === 'diamond' ? '6.6' : '7.8';

    foregroundSvg = `
      <text x="20" y="${textY}" text-anchor="middle" fill="${headerText}" font-size="${textSize}" font-weight="900" font-family="sans-serif" letter-spacing="0.2">${abbr}</text>`;

    if (hasSymbol) {
      const symSvg = buildSymbolShape(cfg.symbol, cfg.symbolColor, symStroke);
      const scale = isMicro ? 0.85 : 0.92;
      foregroundSvg += `<g transform="translate(20, 30.5) scale(${scale})">${symSvg}</g>`;
    }
  } else {
    // Modo 'clean' (foco no símbolo ou brasão puro)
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

  // Estrelas de títulos da Série A em zona superior dedicada (y=4.2), sem colidir com nenhum formato
  const titlesA = club.titles ? club.titles.serieA : 0;
  let starsSvg = '';
  if (titlesA > 0 && size >= 22) {
    const count = Math.min(titlesA, 5);
    const startX = 20 - ((count - 1) * 5.8) / 2;
    for (let i = 0; i < count; i++) {
      starsSvg += `<circle cx="${startX + i * 5.8}" cy="4.2" r="2.1" fill="#facc15" stroke="#78350f" stroke-width="0.6" />`;
    }
  }

  const height = Math.round(size * 1.15);

  return `
    <svg width="${size}" height="${height}" viewBox="0 0 40 46" style="flex-shrink:0; display:inline-block; vertical-align:middle;">
      <defs>
        <clipPath id="${uid}">
          <path d="${shapeObj.path}" />
        </clipPath>
      </defs>
      <g clip-path="url(#${uid})">
        ${patternSvg}
        ${overlayInsideClip}
      </g>
      <path d="${shapeObj.path}" fill="none" stroke="${cfg.borderColor}" stroke-width="1.8" stroke-linejoin="round" />
      ${foregroundSvg}
      ${starsSvg}
    </svg>`;
}