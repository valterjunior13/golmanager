/* ==========================================================================
   CORES DOS CLUBES NOS GRÁFICOS (zero DOM)
   A cor de cada linha sai das camisas (js/kits.js): cor 1, cor 2, cor 3... Quando
   as cores próprias já estão em uso por outro clube, a linha fica listrada em duas
   cores da camisa e, depois, usa as cores do escudo. Cor que some no fundo do tema é pulada.
   ========================================================================== */

import { extractColorsFromCustomSvg, getBestTextColor, getClubCrestConfig, getContrastRatio, hexToRgb, mixHex } from './crests.js';
import { getClubKits } from './kits.js';

const MIN_CONTRAST = 3.2;
const MIN_TEXT_CONTRAST = 4.5;
const BACKGROUND = { light: '#ffffff', dark: '#111923' };

/** Diferença mínima (0 a 100) para o olho separar duas linhas e duas cores da mesma linha. */
export const MIN_LINE_DIFFERENCE = 10;
const MIN_STRIPE_DIFFERENCE = 22;
const TONE_STEPS = [0.3, 0.45, 0.6];

const isReadable = (hex, theme) => getContrastRatio(hex, BACKGROUND[theme]) >= MIN_CONTRAST;

const oklabCache = new Map();

/** Cor em OKLab, em que distâncias iguais parecem iguais ao olho. */
function toOklab(hex) {
  if (oklabCache.has(hex)) return oklabCache.get(hex);
  const linear = v => (v <= 10.31 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  const { r, g, b } = hexToRgb(hex);
  const [lr, lg, lb] = [linear(r), linear(g), linear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const lab = [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
  oklabCache.set(hex, lab);
  return lab;
}

/** Diferença entre duas cores como o olho vê: 0 = iguais, 100 = preto e branco. */
export function getColorDifference(hexA, hexB) {
  const [a, b] = [toOklab(hexA), toOklab(hexB)];
  return 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Cores do clube, da mais para a menos importante: Uniforme 1, depois o 2. */
export function getClubPalette(club) {
  const { k1, k2 } = getClubKits(club);
  return [...new Set([k1, k2].flatMap(k => [...k.c, k.sl, k.col, ...k.sh]).filter(Boolean))];
}

/** Cores do escudo, que servem quando as das camisas já estão em uso (alvinegros, por exemplo). */
function getCrestPalette(club) {
  const crest = getClubCrestConfig(club);
  return crest.customSvg
    ? extractColorsFromCustomSvg(crest.customSvg)
    : [...new Set([crest.symbolColor, crest.borderColor, crest.c1, crest.c2, crest.c3])];
}

/** Cor principal do clube que aparece no fundo do tema; sem nenhuma, a cor 1 clareada ou escurecida. */
export function getAccessibleClubColor(club, theme = 'dark') {
  const palette = getClubPalette(club);
  const readable = palette.find(hex => isReadable(hex, theme));
  if (readable) return readable;

  const target = theme === 'light' ? '#0f172a' : '#f8fafc';
  for (let step = 1; step <= 10; step++) {
    const adjusted = mixHex(palette[0], target, step * 0.09);
    if (isReadable(adjusted, theme)) return adjusted;
  }
  return target;
}

/** Faixa na cor do clube: a primeira cor dele que não seja quase branca, ajustada até o texto ficar legível. */
export function getClubBannerColors(club) {
  const base = getClubPalette(club).find(hex => getContrastRatio(hex, '#ffffff') >= 1.5) ?? '#1e293b';
  const ink = getBestTextColor(base);
  const away = ink === '#ffffff' ? '#000000' : '#ffffff';
  let background = base;
  for (let step = 1; getContrastRatio(background, ink) < MIN_TEXT_CONTRAST; step++) background = mixHex(base, away, step * 0.05);
  return { background, ink };
}

/** Diferença entre duas linhas { color, stripe }. Listrada nas mesmas cores, em qualquer ordem, é igual. */
export function getLineDifference(a, b) {
  const pair = (x, y) => Math.max(getColorDifference(a.color, x), getColorDifference(a.stripe || a.color, y));
  const [x, y] = [b.color, b.stripe || b.color];
  return Math.min(pair(x, y), pair(y, x));
}

/** Linhas possíveis do clube, em ordem de preferência: lisas, listradas, com as cores do escudo e em outro tom. */
function getLineOptions(club, theme) {
  const palette = getClubPalette(club);
  const readable = palette.filter(hex => isReadable(hex, theme));
  if (readable.length === 0) readable.push(getAccessibleClubColor(club, theme));
  const stripe = (colors, stripes) => colors.flatMap(color => stripes
    .filter(hex => getColorDifference(color, hex) >= MIN_STRIPE_DIFFERENCE)
    .map(hex => ({ color, stripe: hex })));
  const crestColors = getCrestPalette(club).filter(hex => !palette.includes(hex));
  const readableCrest = crestColors.filter(hex => isReadable(hex, theme));
  // Clubes com as mesmas cores: um tom mais claro ou mais escuro da própria cor
  const tones = readable
    .flatMap(color => TONE_STEPS.flatMap(step => [mixHex(color, '#ffffff', step), mixHex(color, '#0f172a', step)]))
    .filter(hex => isReadable(hex, theme));
  const solid = color => ({ color, stripe: null });
  return [
    ...readable.map(solid), ...stripe(readable, palette),
    ...readableCrest.map(solid), ...stripe(readable, crestColors),
    ...tones.map(solid), ...stripe(tones, palette)
  ];
}

/**
 * Linha de cada clube no gráfico: Map de id para { color, stripe }. Quem vem antes na lista
 * escolhe primeiro; `reservedHex` é uma cor que ninguém pode usar (o cinza do destaque).
 * Se nada do clube estiver livre, fica a opção mais diferente das já usadas.
 */
export function assignClubLines(clubs, theme, reservedHex) {
  const lines = new Map();
  for (const club of clubs) {
    const used = [{ color: reservedHex, stripe: null }, ...lines.values()];
    const gap = option => Math.min(...used.map(line => getLineDifference(option, line)));
    const options = getLineOptions(club, theme);
    const free = options.find(option => gap(option) >= MIN_LINE_DIFFERENCE);
    lines.set(club.id, free || options.reduce((best, option) => (gap(option) > gap(best) ? option : best)));
  }
  return lines;
}
