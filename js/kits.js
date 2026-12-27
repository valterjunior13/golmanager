/* ==========================================================================
   CAMISAS E CALÇÕES DOS CLUBES (zero DOM)
   Guarda só a configuração; o SVG da Oficina e os pixels do visor saem dela.
   club.kits = { k1, k2, gk } só existe se alguém editou as camisas. Sem ele,
   getClubKits tira os uniformes do escudo.

   Uniforme: {
     d: desenho (KIT_DESIGNS), c: [cores, na ordem], w: espessura (f, m, l),
     fil: 3ª cor como filete, dir: direção da diagonal (l, r), neck: gola (r, v),
     sl: cor das mangas ou null (igual ao corpo), col: cor da gola ou null,
     sh: [cor do calção, faixa lateral opcional]
   }
   ========================================================================== */

import { colorDistanceRgb, extractColorsFromCustomSvg, getClubCrestConfig, hexToRgb, isValidHexColor, normalizeHex } from './crests.js';

const INK = '#0f172a';
const WHITE = '#f8fafc';
const BLACK = '#111827';

// min e max: quantas cores o desenho aceita
export const KIT_DESIGNS = [
  { id: 's',  label: 'Lisa',            min: 1, max: 1 },
  { id: 'v',  label: 'Vertical',        min: 2, max: 3 },
  { id: 'h',  label: 'Horizontal',      min: 2, max: 3 },
  { id: 'hb', label: 'Faixas no peito', min: 2, max: 3 },
  { id: 'vb', label: 'Faixa central',   min: 2, max: 2 },
  { id: 'db', label: 'Diagonal',        min: 2, max: 2 },
  { id: 'd2', label: 'Diagonal dupla',  min: 3, max: 3 },
  { id: 'sp', label: 'Dividida',        min: 2, max: 2 },
  { id: 'hh', label: 'Metades',         min: 2, max: 2 },
  { id: 'ck', label: 'Xadrez',          min: 2, max: 2 }
];

export const KIT_COLORS = [
  { hex: WHITE,     label: 'Branco' },
  { hex: BLACK,     label: 'Preto' },
  { hex: '#dc2626', label: 'Vermelho' },
  { hex: '#881337', label: 'Grená' },
  { hex: '#15803d', label: 'Verde' },
  { hex: '#14532d', label: 'Verde-escuro' },
  { hex: '#2563eb', label: 'Azul' },
  { hex: '#1e3a8a', label: 'Azul-marinho' },
  { hex: '#38bdf8', label: 'Celeste' },
  { hex: '#facc15', label: 'Amarelo' },
  { hex: '#ca8a04', label: 'Dourado' },
  { hex: '#ea580c', label: 'Laranja' },
  { hex: '#7c3aed', label: 'Roxo' },
  { hex: '#94a3b8', label: 'Cinza' },
  { hex: '#ec4899', label: 'Rosa' }
];

export const KEEPER_COLORS = [
  { id: 'rosa',    hex: '#f472b6', label: 'Rosa' },
  { id: 'azul',    hex: '#7dd3fc', label: 'Azul-bebê' },
  { id: 'laranja', hex: '#f97316', label: 'Laranja' },
  { id: 'roxo',    hex: '#8b5cf6', label: 'Roxo' },
  { id: 'verde',   hex: '#39ff14', label: 'Verde fluorescente' }
];

const DESIGN_MAP = new Map(KIT_DESIGNS.map(d => [d.id, d]));
const STRIPE_COUNT = { f: 11, m: 7, l: 5 };

/** Desenhos com listras repetidas: aceitam espessura e filete. */
export const isStripedDesign = id => id === 'v' || id === 'h';
export const isDiagonalDesign = id => id === 'db' || id === 'd2';
export const getKitDesign = id => DESIGN_MAP.get(id) || DESIGN_MAP.get('s');

/* ==========================================================================
   VALIDAÇÃO
   ========================================================================== */
const optionalColor = value => (isValidHexColor(value) ? normalizeHex(value) : null);

/** Valida um uniforme e completa o que faltar. Devolve null se não houver o que aproveitar. */
export function normalizeKit(raw) {
  if (!raw || typeof raw !== 'object' || !DESIGN_MAP.has(raw.d)) return null;
  const { min, max } = DESIGN_MAP.get(raw.d);
  const c = (Array.isArray(raw.c) ? raw.c : []).slice(0, max).map(hex => normalizeHex(hex, WHITE));
  const spare = [WHITE, BLACK, '#94a3b8'];
  while (c.length < min) c.push(spare.find(hex => !c.includes(hex)));
  const shorts = Array.isArray(raw.sh) ? raw.sh : [];
  const sh = [normalizeHex(shorts[0], WHITE)];
  if (isValidHexColor(shorts[1])) sh.push(normalizeHex(shorts[1]));
  return {
    d: raw.d,
    c,
    w: STRIPE_COUNT[raw.w] ? raw.w : 'm',
    fil: Boolean(raw.fil) && isStripedDesign(raw.d) && c.length === 3,
    dir: raw.dir === 'r' ? 'r' : 'l',
    neck: raw.neck === 'v' ? 'v' : 'r',
    sl: optionalColor(raw.sl),
    col: optionalColor(raw.col),
    sh
  };
}

/** Camisas editadas de um clube, ou null se ele usa as tiradas do escudo. */
export function normalizeClubKits(raw) {
  const k1 = normalizeKit(raw?.k1);
  const k2 = normalizeKit(raw?.k2);
  if (!k1 || !k2) return null;
  return { k1, k2, gk: KEEPER_COLORS.some(k => k.id === raw.gk) ? raw.gk : pickKeeperColorId([k1, k2]) };
}

/* ==========================================================================
   SEMELHANÇA ENTRE CAMISAS
   ========================================================================== */
export const SIMILAR_KIT_DISTANCE = 95;
/** Parte da camisa em cor quase igual à da outra a partir da qual as duas confundem. */
export const SIMILAR_KIT_OVERLAP = 0.45;
const SAME_COLOR_DISTANCE = 60;

const mod = (n, m) => ((n % m) + m) % m;

/** Cor do corpo em um ponto da camisa, nas coordenadas do SVG (tronco: x de 26 a 74, y de 14 a 93). */
function colorAt(kit, x, y) {
  const [a, b, c] = kit.c;
  switch (kit.d) {
    case 'v':
    case 'h': {
      const { start, size } = getStripeGrid(kit);
      const pos = ((kit.d === 'v' ? x : y) - start) / size;
      const fromEdge = Math.abs(pos - Math.round(pos));
      if (kit.fil && fromEdge < 0.13) return c;
      const i = Math.floor(pos);
      return kit.c.length === 3 && !kit.fil ? kit.c[mod(i, 3)] : mod(i, 2) ? b : a;
    }
    case 'hb': return y >= 36 && y < 45 ? b : y >= 49 && y < 58 ? c || b : a;
    case 'vb': return x >= 40 && x < 60 ? b : a;
    case 'db':
    case 'd2': {
      const sx = kit.dir === 'r' ? x : 100 - x;
      const offset = sx - (13 + (y - 4) * 0.66);
      if (kit.d === 'db') return offset >= 0 && offset < 18 ? b : a;
      return offset >= 0 && offset < 11 ? b : offset >= 11 && offset < 22 ? c : a;
    }
    case 'sp': return x < 50 ? a : b;
    case 'hh': return y < 52 ? a : b;
    case 'ck': return mod(Math.floor((x + 4) / 12) + Math.floor(y / 12), 2) ? b : a;
    default: return a;
  }
}

function getStripeGrid(kit) {
  const count = STRIPE_COUNT[kit.w];
  return kit.d === 'v' ? { start: 26, size: 48 / count } : { start: 14, size: 79 / count };
}

/** Quanto cada cor ocupa do tronco: [{ hex, share }], da maior para a menor. */
export function getKitColorShares(kit) {
  const counts = new Map();
  let total = 0;
  for (let x = 27; x < 74; x += 2) {
    for (let y = 16; y < 92; y += 3) {
      const hex = colorAt(kit, x, y);
      counts.set(hex, (counts.get(hex) || 0) + 1);
      total += 1;
    }
  }
  return [...counts].map(([hex, n]) => ({ hex, share: n / total })).sort((p, q) => q.share - p.share);
}

/** Distância média entre duas camisas: 0 = mesmas cores; abaixo de SIMILAR_KIT_DISTANCE, confundem. */
export function getKitDistance(kitA, kitB) {
  const a = getKitColorShares(kitA);
  const b = getKitColorShares(kitB);
  const toNearest = (from, to) =>
    from.reduce((sum, p) => sum + p.share * Math.min(...to.map(q => colorDistanceRgb(p.hex, q.hex))), 0);
  return (toNearest(a, b) + toNearest(b, a)) / 2;
}

/** Quanto das duas camisas tem cor quase igual à da outra: 0 = nada, 1 = tudo. Vale a menor das duas partes. */
export function getKitOverlap(kitA, kitB) {
  const a = getKitColorShares(kitA);
  const b = getKitColorShares(kitB);
  const sharedPart = (from, to) => from
    .filter(p => to.some(q => colorDistanceRgb(p.hex, q.hex) < SAME_COLOR_DISTANCE))
    .reduce((sum, p) => sum + p.share, 0);
  return Math.min(sharedPart(a, b), sharedPart(b, a));
}

/** Distância entre as cores médias de duas camisas, como elas parecem de longe: 0 = mesmo tom. */
export function getKitToneDistance(kitA, kitB) {
  const tone = kit => getKitColorShares(kit).reduce((sum, { hex, share }) => {
    const { r, g, b } = hexToRgb(hex);
    return [sum[0] + r * share, sum[1] + g * share, sum[2] + b * share];
  }, [0, 0, 0]);
  const [a, b] = [tone(kitA), tone(kitB)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Cor de goleiro mais diferente das camisas informadas. */
export function pickKeeperColorId(kits, otherHexes = []) {
  const taken = [...kits.flatMap(k => k.c), ...otherHexes];
  const gap = hex => Math.min(...taken.map(t => colorDistanceRgb(hex, t)));
  return KEEPER_COLORS.reduce((best, k) => (gap(k.hex) > gap(best.hex) ? k : best)).id;
}

/* ==========================================================================
   UNIFORMES TIRADOS DO ESCUDO
   ========================================================================== */
// Padrão do escudo -> desenho da camisa. Cores: 1 = c1, 2 = c2, 3 = c3 do escudo
const PATTERN_TO_KIT = {
  solid: { d: 's' }, border: { d: 's' },
  stripes: { d: 'v', n: 2 }, pinstripes: { d: 'v', n: 2, w: 'f' }, 'tricolor-v': { d: 'v', n: 3, fil: true },
  hoops: { d: 'h', n: 2, w: 'l' }, 'tricolor-h': { d: 'hb', n: 3 }, chevron: { d: 'hb', n: 3 },
  halves: { d: 'sp', n: 2 }, 'halves-h': { d: 'hh', n: 2 }, quarters: { d: 'ck', n: 2 },
  sash: { d: 'db', n: 2 }, 'sash-rev': { d: 'db', n: 2, dir: 'r' }, saltire: { d: 'd2', n: 3 },
  cross: { d: 'vb', n: 2 }
};

export function deriveKitsFromCrest(club) {
  const crest = getClubCrestConfig(club);
  // Com SVG próprio, o padrão do escudo de reserva não representa o clube: camisa lisa nas cores do SVG
  const svgColors = crest.customSvg ? extractColorsFromCustomSvg(crest.customSvg) : [];
  const usesSvg = svgColors.length > 0;
  const colors = usesSvg ? svgColors.slice(0, 3) : [crest.c1, crest.c2, crest.c3];
  if (colors.length < 2) colors.push(colorDistanceRgb(colors[0], WHITE) > 150 ? WHITE : BLACK);

  const { n = 1, ...shape } = usesSvg ? { d: 's' } : PATTERN_TO_KIT[crest.pat] || { d: 's' };
  const k1 = normalizeKit({ ...shape, c: colors.slice(0, n), col: n === 1 ? colors[1] : null, sh: [colors[1]] });

  const plain = hex => normalizeKit({ d: 's', c: [hex], col: colors[0], sh: [colors[0]] });
  const options = [...colors.slice(1), WHITE, BLACK].map(plain);
  const k2 = options.find(k => getKitDistance(k, k1) >= SIMILAR_KIT_DISTANCE) ||
    options.reduce((best, k) => (getKitDistance(k, k1) > getKitDistance(best, k1) ? k : best));
  return { k1, k2, gk: pickKeeperColorId([k1, k2]) };
}

/** Uniformes que o clube usa: os editados ou, sem edição, os tirados do escudo. */
export function getClubKits(club) {
  return normalizeClubKits(club?.kits) || deriveKitsFromCrest(club);
}

export const getKeeperHex = id => (KEEPER_COLORS.find(k => k.id === id) || KEEPER_COLORS[0]).hex;

/** A camisa do goleiro tem cor única, e o calção é preto. */
export const getKeeperKit = (id, hex = getKeeperHex(id)) => normalizeKit({ d: 's', c: [hex], sh: [BLACK] });

/* ==========================================================================
   UNIFORMES DE UMA PARTIDA (times, goleiros e juiz)
   ========================================================================== */
export const REFEREE_COLORS = [
  { hex: BLACK,     label: 'Preto' },
  { hex: '#facc15', label: 'Amarelo' },
  { hex: '#dc2626', label: 'Vermelho' }
];

const MIN_VISIBLE_SHARE = 0.2; // cor que ocupa menos que isso da camisa não confunde ninguém

/** Primeira cor que não se confunde com as já usadas; se todas confundirem, a mais diferente. */
function pickDistinctColor(options, taken) {
  const gap = o => Math.min(...taken.map(hex => colorDistanceRgb(o.hex, hex)));
  return options.find(o => gap(o) >= SIMILAR_KIT_DISTANCE) || options.reduce((best, o) => (gap(o) > gap(best) ? o : best));
}

/**
 * Preto, amarelo ou vermelho. Quando as três cores se confundem com alguma das camisas (rubro-negro
 * contra aurinegro, por exemplo), fica a que mais se diferencia das camisas inteiras.
 */
function pickRefereeHex(taken, kits) {
  const free = REFEREE_COLORS.find(o => taken.every(hex => colorDistanceRgb(o.hex, hex) >= SIMILAR_KIT_DISTANCE));
  if (free) return free.hex;
  const gap = o => Math.min(...kits.map(k => getKitDistance(k, normalizeKit({ d: 's', c: [o.hex] }))));
  return REFEREE_COLORS.reduce((best, o) => (gap(o) > gap(best) ? o : best)).hex;
}

/**
 * Os dois times jogam de Uniforme 1. Se as camisas forem parecidas (na média das cores ou na
 * área em cor quase igual), o visitante usa o 2; se ainda se confundirem, tenta as outras
 * combinações e, sem nenhuma livre, fica com a de tons mais diferentes de longe (na prática,
 * uma listrada contra uma de fundo liso). Goleiros e juiz ficam com cores
 * diferentes das camisas em campo.
 * `choice` ({ home: 1 ou 2, away: 1 ou 2 }) é a escolha do jogador no pré-jogo e vale mais que tudo isso.
 */
export function resolveMatchKits(homeClub, awayClub, choice = null) {
  const home = getClubKits(homeClub);
  const away = getClubKits(awayClub);
  const pairs = [[1, 1], [1, 2], [2, 1], [2, 2]].map(([h, a]) => {
    const pair = { h, a, homeKit: home[`k${h}`], awayKit: away[`k${a}`] };
    return { ...pair, distance: getKitDistance(pair.homeKit, pair.awayKit), overlap: getKitOverlap(pair.homeKit, pair.awayKit) };
  });
  const toneGap = q => getKitToneDistance(q.homeKit, q.awayKit);
  const isDistinct = q => q.distance >= SIMILAR_KIT_DISTANCE && q.overlap < SIMILAR_KIT_OVERLAP;
  const chosen = pairs.find(q => q.h === choice?.home && q.a === choice?.away) ||
    pairs.find(isDistinct) ||
    pairs.reduce((best, q) => (toneGap(q) > toneGap(best) ? q : best));

  const taken = [chosen.homeKit, chosen.awayKit].flatMap(getKitColorShares).filter(q => q.share >= MIN_VISIBLE_SHARE).map(q => q.hex);
  const keeperOptions = id => [KEEPER_COLORS.find(k => k.id === id), ...KEEPER_COLORS.filter(k => k.id !== id)];
  const homeKeeper = pickDistinctColor(keeperOptions(home.gk), taken);
  const awayKeeper = pickDistinctColor(keeperOptions(away.gk), [...taken, homeKeeper.hex]);
  const refereeHex = pickRefereeHex([...taken, homeKeeper.hex, awayKeeper.hex], [chosen.homeKit, chosen.awayKit]);
  return {
    home: { uniform: chosen.h, kit: chosen.homeKit, keeperHex: homeKeeper.hex },
    away: { uniform: chosen.a, kit: chosen.awayKit, keeperHex: awayKeeper.hex },
    refereeHex,
    isSimilar: !isDistinct(chosen)
  };
}

/* ==========================================================================
   CAMISA EM PIXELS (visor)
   ========================================================================== */
export const KIT_PIXEL_W = 12;
export const KIT_PIXEL_H = 10;

const FILLET = [0, 0, 2, 1, 1, 2];
const WIDE_STRIPES = [0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0];
const WIDE_HOOPS = [0, 0, 0, 1, 1, 1, 1, 0, 0, 0];

/** Índice da cor em cada pixel do tronco. Versão reduzida e simétrica do desenho da Oficina. */
function pixelColorIndex(kit, x, y) {
  switch (kit.d) {
    case 'v':
    case 'h': {
      const pos = kit.d === 'v' ? x : y;
      if (kit.fil) return FILLET[pos % 6];
      if (kit.c.length === 3) return (pos >> 1) % 3;
      if (kit.w === 'f') return pos % 2;
      if (kit.w === 'l') return (kit.d === 'v' ? WIDE_STRIPES : WIDE_HOOPS)[pos];
      return ((pos + 1) >> 1) % 2;
    }
    case 'hb': return y === 3 || y === 4 ? 1 : y === 6 || y === 7 ? kit.c.length - 1 : 0;
    case 'vb': return x >= 4 && x < 8 ? 1 : 0;
    case 'db':
    case 'd2': {
      const offset = (kit.dir === 'r' ? x : KIT_PIXEL_W - 1 - x) - y;
      if (kit.d === 'db') return offset >= 0 && offset < 3 ? 1 : 0;
      return offset === 0 || offset === 1 ? 1 : offset === 2 || offset === 3 ? 2 : 0;
    }
    case 'sp': return x < 6 ? 0 : 1;
    case 'hh': return y < 5 ? 0 : 1;
    case 'ck': return ((x >> 1) + (y >> 1)) % 2;
    default: return 0;
  }
}

/** Tronco da camisa como faixas horizontais de uma cor: [{ x, y, w, hex }]. */
export function getKitPixelRuns(kit) {
  const runs = [];
  for (let y = 0; y < KIT_PIXEL_H; y++) {
    for (let x = 0; x < KIT_PIXEL_W; x++) {
      const hex = kit.c[pixelColorIndex(kit, x, y)];
      const last = runs[runs.length - 1];
      if (x > 0 && last.hex === hex) last.w += 1;
      else runs.push({ x, y, w: 1, hex });
    }
  }
  return runs;
}

/** Cores das mangas esquerda e direita no visor. */
export const getSleeveColors = kit => [kit.sl || kit.c[0], kit.sl || (kit.d === 'sp' ? kit.c[1] : kit.c[0])];

/* ==========================================================================
   SVG DA OFICINA
   ========================================================================== */
const rect = (x, y, w, h, fill) => `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="${fill}"/>`;

function buildKitBody(kit) {
  const [a, b, c] = kit.c;
  let html = rect(0, 0, 100, 100, a);
  switch (kit.d) {
    case 'v':
    case 'h': {
      const { start, size } = getStripeGrid(kit);
      const band = (pos, width, fill) => (kit.d === 'v' ? rect(pos, 0, width, 100, fill) : rect(0, pos, 100, width, fill));
      const first = -Math.ceil(start / size);
      const last = Math.ceil((100 - start) / size);
      const isTriple = kit.c.length === 3 && !kit.fil;
      for (let i = first; i < last; i++) {
        const fill = isTriple ? kit.c[mod(i, 3)] : mod(i, 2) ? b : a;
        if (fill !== a) html += band(start + i * size, size, fill);
      }
      if (kit.fil) for (let i = first; i <= last; i++) html += band(start + (i - 0.13) * size, size * 0.26, c);
      return html;
    }
    case 'hb': return html + rect(0, 36, 100, 9, b) + rect(0, 49, 100, 9, c || b);
    case 'vb': return html + rect(40, 0, 20, 100, b);
    case 'db':
    case 'd2': {
      const sash = (x, width, fill) => {
        const pts = [[x, 4], [x + width, 4], [x + width + 59.4, 94], [x + 59.4, 94]];
        return `<polygon points="${pts.map(([px, py]) => `${(kit.dir === 'r' ? px : 100 - px).toFixed(1)},${py}`).join(' ')}" fill="${fill}"/>`;
      };
      return html + (kit.d === 'db' ? sash(13, 18, b) : sash(13, 11, b) + sash(24, 11, c));
    }
    case 'sp': return html + rect(50, 0, 50, 100, b);
    case 'hh': return html + rect(0, 52, 100, 48, b);
    case 'ck':
      for (let col = 0; col < 9; col++) {
        for (let row = 0; row < 9; row++) if ((col + row) % 2) html += rect(col * 12 - 4, row * 12, 12, 12, b);
      }
      return html;
    default: return html;
  }
}

let kitUidCounter = 0;

export function renderShirtSvg(kit, width = 100) {
  kitUidCounter += 1;
  const uid = `kit_${kitUidCounter}`;
  const neck = kit.neck === 'v' ? 'L50,31 L34,12' : 'Q50,31 34,12';
  const outline = `M34,12 L15,19 L2,44 L18,53 L26,43 L26,93 L74,93 L74,43 L82,53 L98,44 L85,19 L66,12 ${neck} Z`;
  const sleeves = kit.sl ? `<path d="M34,8 L26,43 L26,60 L0,60 L0,8 Z M66,8 L74,43 L74,60 L100,60 L100,8 Z" fill="${kit.sl}"/>` : '';
  const collar = kit.col ? `<path d="M66,12 ${neck}" fill="none" stroke="${kit.col}" stroke-width="9"/>` : '';
  return `<svg class="kit-shirt" viewBox="0 8 100 88" width="${width}" height="${Math.round(width * 0.88)}" aria-hidden="true"><defs><clipPath id="${uid}"><path d="${outline}"/></clipPath></defs><g clip-path="url(#${uid})">${buildKitBody(kit)}${sleeves}${collar}<path d="M33,14 L26,44 M67,14 L74,44" fill="none" stroke="${INK}" stroke-opacity="0.35" stroke-width="1.2"/></g><path d="${outline}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
}

/** Mesma escala da camisa (100 unidades de largura): com a mesma width, a cintura encaixa na barra. */
export function renderShortsSvg(kit, width = 100) {
  kitUidCounter += 1;
  const uid = `kit_${kitUidCounter}`;
  const [base, side] = kit.sh;
  const outline = 'M26,3 L74,3 L82,48 L54,50 L50,25 L46,50 L18,48 Z';
  const sides = side ? `<path d="M24,0 L35,0 L26,53 L14,53 Z M76,0 L65,0 L74,53 L86,53 Z" fill="${side}"/>` : '';
  return `<svg class="kit-shorts" viewBox="0 0 100 53" width="${width}" height="${Math.round(width * 0.53)}" aria-hidden="true"><defs><clipPath id="${uid}"><path d="${outline}"/></clipPath></defs><g clip-path="url(#${uid})">${rect(0, 0, 100, 53, base)}${sides}<path d="M18,9 H82" stroke="${INK}" stroke-opacity="0.35" stroke-width="1.2"/></g><path d="${outline}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
}
