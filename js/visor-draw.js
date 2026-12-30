/* ==========================================================================
   VISOR PIXEL-ART: BASE DE DESENHO (separada de js/match-canvas.js na Sprint 16.1 — v1.21.0)
   Cores e uniformes da partida, primitivas, câmera da tela quadrada, camisas e escudos.
   ========================================================================== */

import { hexToRgb, renderCrest } from './crests.js';
import { getKeeperKit, getKitPixelRuns, getSleeveColors, normalizeKit, renderShirtSvg, resolveMatchKits } from './kits.js';

// As cenas são posicionadas em 256 x 128 unidades; cada unidade tem 2 x 2 pixels do canvas.
// Desenho em meia unidade (0,5) usa a resolução inteira, de 512 x 256.
export const LOGICAL_W = 256;
export const LOGICAL_H = 128;
export const PIXEL_SCALE = 2;
/** Largura da tela quadrada (4:3) das TVs velhas, em unidades da cena. */
export const SQUARE_W = 171;

export const DEFAULT_SPONSORS = [
  { brand: 'Pneus Carecaço', short: 'PNEUS CARECACO', bg: '#1e293b', fg: '#facc15' },
  { brand: 'Baterias Choque-Forte', short: 'CHOQUE-FORTE', bg: '#7f1d1d', fg: '#fef08a' },
  { brand: 'Pastelaria Óleo de Ouro', short: 'PASTEL DE OURO', bg: '#b45309', fg: '#fef9c3' },
  { brand: 'Colchões Insônia Zero', short: 'INSONIA ZERO', bg: '#1e3a8a', fg: '#e0f2fe' },
  { brand: 'Café Virado no Jiraya', short: 'CAFE JIRAYA', bg: '#451a03', fg: '#fde047' },
  { brand: 'Auto Peças Quebra-Galho', short: 'QUEBRA-GALHO', bg: '#0f172a', fg: '#38bdf8' }
];

/* ==========================================================================
   CORES E UNIFORMES DA PARTIDA
   ========================================================================== */
export const INK = '#0f172a';

export function getLum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
}

/** Uniforme pronto para o visor: shirt e trim colorem torcida e faixas; o resto veste os jogadores. */
export function buildSprite(kit) {
  return {
    kit,
    shirt: kit.c[0],
    trim: kit.c[1] || kit.col || kit.sh[0],
    runs: getKitPixelRuns(kit),
    sleeves: getSleeveColors(kit),
    socks: kit.c[0]
  };
}

/** Uniformes, goleiros e juiz da partida, no formato usado pelas cenas do visor. */
export function resolveMatchKitColors(homeClub, awayClub, kitChoice = null, keeperDraw = 0) {
  const match = resolveMatchKits(homeClub, awayClub, kitChoice, keeperDraw);
  const side = ({ uniform, kit, keeperHex }, club, fallbackAbbr) => ({
    ...buildSprite(kit),
    uniform,
    keeper: buildSprite(getKeeperKit(keeperHex)),
    club,
    abbr: (club?.abbr || fallbackAbbr).toUpperCase()
  });
  return {
    home: side(match.home, homeClub, 'MAN'),
    away: side(match.away, awayClub, 'VIS'),
    referee: { ...buildSprite(normalizeKit({ d: 's', c: [match.refereeHex], sh: ['#111827'] })), socks: '#111827' },
    isSimilar: match.isSimilar,
    clashResolved: match.home.uniform === 2 || match.away.uniform === 2
  };
}

/* ==========================================================================
   PRIMITIVAS PIXEL-ART 2D (COORDENADAS INTEIRAS, ZERO BORRÃO)
   ========================================================================== */
export function cleanAscii(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

const snap = v => Math.round(v * PIXEL_SCALE) / PIXEL_SCALE;

export function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(snap(x), snap(y), snap(w), snap(h));
}

/** Prepara o canvas em resolução inteira, com as coordenadas em unidades da cena. */
export function prepareCanvas(canvas, viewW = LOGICAL_W) {
  const width = viewW * PIXEL_SCALE;
  const height = LOGICAL_H * PIXEL_SCALE;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(PIXEL_SCALE, 0, 0, PIXEL_SCALE, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  return ctx;
}

/**
 * Câmera da tela quadrada: mostra só parte da cena e segue a bola. Com a tela
 * larga, `width` é a cena inteira, e nada muda no desenho.
 */
export const createCamera = () => ({ width: LOGICAL_W, x: 0, focusX: LOGICAL_W / 2, shot: null });
export let camera = createCamera();
/** Passa a desenhar com a câmera de um visor: cada visor tem a sua. */
export function useCamera(next) {
  camera = next;
}
export const isSquareView = () => camera.width < LOGICAL_W;

export function moveCamera(ctx, ticks) {
  const target = Math.max(0, Math.min(LOGICAL_W - camera.width, camera.focusX - camera.width / 2));
  camera.x += (target - camera.x) * Math.min(1, ticks * 0.12);
  ctx.setTransform(PIXEL_SCALE, 0, 0, PIXEL_SCALE, -Math.round(camera.x * PIXEL_SCALE), 0);
}

/** Letreiros: na tela quadrada, ficam parados no centro, no tamanho que couber. `width` e `cx` são os da cena inteira. */
export function drawOverlay(ctx, width, cx, top, draw) {
  if (!isSquareView()) {
    draw();
    return;
  }
  const scale = Math.min(1, (camera.width - 6) / width);
  ctx.save();
  ctx.setTransform(PIXEL_SCALE * scale, 0, 0, PIXEL_SCALE * scale, (camera.width / 2 - cx * scale) * PIXEL_SCALE, top * (1 - scale) * PIXEL_SCALE);
  draw();
  ctx.restore();
}

export function pxText(ctx, text, x, y, color = '#ffffff', size = 8, align = 'center', shadow = true) {
  ctx.font = `bold ${size}px "Courier New", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const rx = snap(x);
  const ry = snap(y);
  if (shadow) {
    ctx.fillStyle = '#090f1d';
    ctx.fillText(text, rx + 1, ry + 1);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, rx, ry);
}

/* ==========================================================================
   CAMISAS E ESCUDOS DO JOGO, EM PIXELS
   ========================================================================== */
const MAX_SVG_SPRITES = 24;
const svgSprites = new Map();

/**
 * Desenho SVG do jogo convertido em sprite do visor, um pixel do canvas por ponto, com cache.
 * A conversão é assíncrona: devolve null até ficar pronta (alguns quadros) ou se falhar.
 * @param {string[]} [palette] cores permitidas; sem ela, valem as do próprio desenho
 */
function getSvgSprite(key, renderSvg, width, height, palette) {
  if (svgSprites.has(key)) return svgSprites.get(key);
  if (svgSprites.size >= MAX_SVG_SPRITES) svgSprites.clear();
  svgSprites.set(key, null);

  const image = new Image();
  image.onload = () => {
    const sprite = document.createElement('canvas');
    sprite.width = width;
    sprite.height = height;
    const spriteCtx = sprite.getContext('2d', { willReadFrequently: true });
    spriteCtx.drawImage(image, 0, 0, width, height);
    hardenPixels(spriteCtx, width, height, palette);
    svgSprites.set(key, sprite);
  };
  image.onerror = () => console.warn('[Visor] Desenho não pôde ser convertido:', key.slice(0, 40));
  const markup = renderSvg().trim().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  return null;
}

/** Tira a suavização das bordas: cada ponto fica cheio ou vazio e, com paleta, em uma das cores dela. */
function hardenPixels(ctx, width, height, palette) {
  const image = ctx.getImageData(0, 0, width, height);
  const colors = palette?.map(hexToRgb);
  for (let i = 0; i < image.data.length; i += 4) {
    const isSolid = image.data[i + 3] >= 128;
    image.data[i + 3] = isSolid ? 255 : 0;
    if (!isSolid || !colors) continue;
    const distance = c => (c.r - image.data[i]) ** 2 + (c.g - image.data[i + 1]) ** 2 + (c.b - image.data[i + 2]) ** 2;
    const nearest = colors.reduce((best, c) => (distance(c) < distance(best) ? c : best));
    image.data.set([nearest.r, nearest.g, nearest.b], i);
  }
  ctx.putImageData(image, 0, 0);
}

const BIG_SHIRT = { w: 30, h: 26.5 };
const BIG_CREST = { w: 30, h: 34.5 };

function drawSprite(ctx, sprite, cx, top, size) {
  if (sprite) ctx.drawImage(sprite, snap(cx - size.w / 2), snap(top), size.w, size.h);
}

/** Camisa no telão do pré-jogo: o mesmo desenho da Oficina. */
export function drawBigShirt(ctx, cx, top, { kit }) {
  const width = BIG_SHIRT.w * PIXEL_SCALE;
  const palette = [...new Set([...kit.c, kit.sl, kit.col, INK].filter(Boolean))];
  const sprite = getSvgSprite(`camisa:${JSON.stringify(kit)}`, () => renderShirtSvg(kit, width), width, BIG_SHIRT.h * PIXEL_SCALE, palette);
  drawSprite(ctx, sprite, cx, top, BIG_SHIRT);
}

/** Escudo no telão do pré-jogo, em pixel-art; SVG próprio aparece como é. */
export function drawBigCrest(ctx, cx, top, { club }) {
  if (!club) return;
  const width = BIG_CREST.w * PIXEL_SCALE;
  const key = `escudo:${club.abbr}:${JSON.stringify(club.crest)}:${club.titles?.serieA || 0}`;
  drawSprite(ctx, getSvgSprite(key, () => renderCrest(club, width, 'pixel'), width, BIG_CREST.h * PIXEL_SCALE), cx, top, BIG_CREST);
}

/* ==========================================================================
   UTILIDADES DAS CENAS DE LANCE
   ========================================================================== */
export const mix = (from, to, t) => from + (to - from) * t;
/** Andamento de um trecho da cena: 0 até `from`, 1 depois de `to`. */
export const part = (progress, from, to) => Math.max(0, Math.min(1, (progress - from) / (to - from)));

export function getSides(kits, { side }) {
  return side === 'away' ? { atk: kits.away, def: kits.home } : { atk: kits.home, def: kits.away };
}
