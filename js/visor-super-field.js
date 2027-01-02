/* ==========================================================================
   VISOR: ESTÁDIO DA SUPER TRANSMISSÃO (Sprint 21.1)
   Grama e torcida em pixel art, com mais luz e detalhe; linhas, placas, gols e bola lisos, na densidade dos jogadores.
   As medidas são as de js/visor-ground.js, e quem monta a cena é js/visor-field.js, igual para todas as TVs.
   ========================================================================== */

import { cleanAscii, SUPER_DENSITY } from './visor-draw.js';
import { dust, gradeCanvas, noise } from './visor-finish.js';
import { getFieldWear, getPitch, wearTone } from './visor-pitch.js';
import { BAND, css, FIELD, FIELD_TOP, getFarEdge, getLeftEdge, toRgb, WALL_LEFT, WALL_RIGHT, WORLD } from './visor-ground.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const blend = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
const LETTERING = '"Arial Narrow", Arial, Helvetica, sans-serif';

/* ==========================================================================
   GRAMADO
   ========================================================================== */
const LIGHT_GRASS = [92, 186, 62];
const DARK_GRASS = [48, 146, 50];
const SHADE = [10, 52, 34];
/** Pontilhado regular, de 4 x 4, para a paleta curta. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(value => (value + 0.5) / 16 - 0.5);
const PALETTE_STEP = 9;
/** Reduz a cor à paleta, com pontilhado: a grama continua pixel art. */
export const ditherTone = (tone, x, y) => {
  const shift = DITHER[(y & 3) * 4 + (x & 3)] * 7;
  return tone.map(value => clamp(Math.round((value + shift) / PALETTE_STEP) * PALETTE_STEP, 0, 255));
};
/** Fios de grama: pares de pontos mais claros ou mais escuros. */
export const getBlade = (x, y) => (dust(x, y) - 0.5) * 15 + (dust(x >> 1, y) - 0.5) * 9;
/** Tom de uma faixa cortada. `inBand` vai de 0 a 1 dentro dela: o corte deita a grama e dá um brilho que cresce. */
export const getBandTone = (isLight, inBand, extra) => (isLight ? LIGHT_GRASS : DARK_GRASS)
  .map((value, i) => value + ((inBand - 0.5) * (isLight ? 10 : -8) + extra) * [0.8, 1, 0.6][i]);
/** Escurece a grama. `light` 1 é a luz cheia. */
export const shadeGrass = (tone, light) => tone.map((value, i) => SHADE[i] * (1 - light) * 0.6 + value * light);

function getGrassTone(x, v, edge, works) {
  const { stripe, check, patches: hasWear } = getPitch(works);
  const u = x - v;
  const band = (u - FIELD.right) / BAND;
  const inBand = band - Math.floor(band);
  const patches = (noise(u / 90, v / 34) - 0.5) * 22 + (noise(u / 23 + 40, v / 11) - 0.5) * 12;
  // O meio do campo recebe mais luz que as beiradas, e as placas fazem sombra
  const lamp = 1.05 - 0.2 * ((v - FIELD.center) / 210) ** 2 - 0.05 * noise(u / 160, 3);
  const q = clamp((edge + 1) / 15, 0, 1);
  const light = lamp * (0.52 + 0.48 * q * q * (3 - 2 * q));
  const isCross = check && Math.floor((v - FIELD.far) / BAND) & 1;
  const extra = patches * (check ? 0.4 : 1) + getBlade(x, v);
  const [dark, bright] = [0, 1].map(isLight => getBandTone(isLight, inBand, extra));
  const tone = blend(dark, bright, Math.floor(band) & 1 ? 0.5 + stripe / 2 : 0.5 - stripe / 2);
  return shadeGrass(hasWear ? wearTone(works, tone, getFieldWear(works, u, v)) : tone, light * (isCross ? 0.93 : 1));
}

/** Grama de uma coluna do estádio. */
export function paintFineGrass(ctx, from, width, works) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = WORLD.height;
  const layer = canvas.getContext('2d');
  const image = layer.createImageData(width, WORLD.height);
  for (let i = 0; i < width; i++) {
    const x = from + i;
    const edge = getFarEdge(x);
    const bottom = Math.min(WORLD.y + WORLD.height, getLeftEdge(x));
    for (let y = Math.max(WORLD.y, Math.ceil(edge)); y < bottom; y++) {
      const tone = ditherTone(getGrassTone(x, y - FIELD_TOP, y - edge, works), x, y);
      image.data.set([tone[0], tone[1], tone[2], 255], ((y - WORLD.y) * width + i) * 4);
    }
  }
  layer.putImageData(image, 0, 0);
  ctx.drawImage(canvas, from, WORLD.y);
}

/* ==========================================================================
   LINHAS
   ========================================================================== */
const CHALK = '#f4f8ea';

/** Linhas e curvas do campo, em [comprimento, largura]. */
function listLines() {
  const f = FIELD;
  const paths = [[[f.left, f.far], [f.right, f.far]], [[f.left, f.near], [f.right, f.near]], [[f.middle, f.far], [f.middle, f.near]]];
  for (const [goal, dir] of [[f.right, -1], [f.left, 1]]) {
    paths.push([[goal, f.far], [goal, f.near]]);
    for (const [depth, far, near] of [[f.box, f.boxFar, f.boxNear], [f.smallBox, f.smallFar, f.smallNear]]) {
      paths.push([[goal, far], [goal + dir * depth, far], [goal + dir * depth, near], [goal, near]]);
    }
  }
  const addCurve = (center, isVisible) => {
    let run = [];
    for (let i = 0; i <= 210; i++) {
      const angle = (i / 210) * Math.PI * 2;
      const u = center + 98 * Math.cos(angle);
      if (isVisible(u)) run.push([u, f.center + 42 * Math.sin(angle)]);
      if (run.length && (!isVisible(u) || i === 210)) {
        paths.push(run);
        run = [];
      }
    }
  };
  addCurve(f.middle, () => true);
  addCurve(f.right - f.spot, u => u < f.right - f.box);
  addCurve(f.left + f.spot, u => u > f.left + f.box);
  return paths;
}
const LINES = listLines();

/** Cal gasta: some um pouco, em manchas. `layer` está na densidade da Super. */
export function wearChalk(layer, left, strength = 1) {
  const ctx = layer.getContext('2d');
  const image = ctx.getImageData(0, 0, layer.width, layer.height);
  for (let i = 3; i < image.data.length; i += 4) {
    if (!image.data[i]) continue;
    const at = (i - 3) / 4;
    const x = left * SUPER_DENSITY + (at % layer.width);
    const y = Math.floor(at / layer.width);
    // Campo ruim: a cal falha em trechos inteiros
    const gap = strength < 1 ? Math.min(1, Math.max(0, noise(x / 17 + 5, y / 9) - (1 - strength) * 0.8) * 4) : 1;
    image.data[i] *= (0.72 + 0.28 * noise(x / 12, y / 8) - (dust(x, y) < 0.16 ? 0.22 : 0)) * gap;
  }
  ctx.putImageData(image, 0, 0);
}

export function paintFineLines(ctx, from, to, works) {
  const layer = document.createElement('canvas');
  layer.width = (to - from) * SUPER_DENSITY;
  layer.height = WORLD.height * SUPER_DENSITY;
  const chalk = layer.getContext('2d');
  chalk.setTransform(SUPER_DENSITY, 0, 0, SUPER_DENSITY, (0.5 - from) * SUPER_DENSITY, (FIELD_TOP + 0.5 - WORLD.y) * SUPER_DENSITY);
  chalk.strokeStyle = chalk.fillStyle = CHALK;
  chalk.lineWidth = 1.9;
  chalk.beginPath();
  LINES.forEach(path => path.forEach(([u, v], i) => (i ? chalk.lineTo(u + v, v) : chalk.moveTo(u + v, v))));
  chalk.stroke();
  for (const u of [FIELD.middle, FIELD.right - FIELD.spot, FIELD.left + FIELD.spot]) {
    chalk.beginPath();
    chalk.ellipse(u + FIELD.center, FIELD.center, 2.6, 1.5, 0, 0, Math.PI * 2);
    chalk.fill();
  }
  const { chalk: strength } = getPitch(works);
  wearChalk(layer, from, strength);
  ctx.drawImage(layer, from, WORLD.y, to - from, WORLD.height);
}

/* ==========================================================================
   PLACAS
   ========================================================================== */
/** Tom de uma linha do painel aceso: `h` é a distância do alto, e `glow`, a luz naquela coluna. */
export function getPanelTone(color, h, height, glow) {
  if (h < height * 0.075) return [176, 190, 224];
  const isFoot = h >= height * 0.81;
  const light = glow * (h < height * 0.16 ? 1.35 : isFoot ? 0.5 : 1.06 - (h / height) * 0.35);
  return color.map(value => value * light + (isFoot ? 0 : 12));
}
/** O anúncio é mais claro no meio. */
export const getPanelGlow = (inside, width) => 0.86 + 0.26 * Math.sin((Math.PI * inside) / width);

/** Nome do anunciante, em letra lisa, centralizado no painel. */
export function writePanel(ctx, sponsor, x, y, size, maxWidth) {
  ctx.fillStyle = sponsor.fg || '#facc15';
  ctx.font = `900 ${size}px ${LETTERING}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cleanAscii(sponsor.short || sponsor.brand).slice(0, 14), x, y, maxWidth);
}

const PANEL_H = 16;
const REFLECTION_H = 7;

export function paintFineBoards(ctx, from, to, sponsors, { board, endBoard }) {
  const getSponsor = n => sponsors[((n % sponsors.length) + sponsors.length) % sponsors.length];
  const step = 1 / SUPER_DENSITY;
  for (let x = Math.max(from, WALL_LEFT); x < to; x += step) {
    const isEnd = x > WALL_RIGHT;
    const [width, origin] = isEnd ? [endBoard, WALL_RIGHT] : [board, WALL_LEFT];
    const n = Math.floor((x - origin) / width);
    const inside = x - origin - n * width;
    const color = toRgb(getSponsor(isEnd ? n + 3 : n).bg || '#1e293b');
    const y = getFarEdge(x);
    const glow = (isEnd ? 0.92 : 1.12) * getPanelGlow(inside, width);
    for (let h = 0; h < PANEL_H; h += step) {
      ctx.fillStyle = css(getPanelTone(color, h, PANEL_H, glow));
      ctx.fillRect(x, y - PANEL_H + h, step, step);
    }
    if (inside < 1) {
      ctx.fillStyle = '#0a0c1e';
      ctx.fillRect(x, y - 15, step, 15);
    }
    const reflection = color.map(value => Math.min(255, Math.round(value * 1.2 + 24))).join(',');
    for (let h = 0; h < REFLECTION_H; h += step) {
      ctx.fillStyle = `rgba(${reflection},${(0.26 * (1 - h / REFLECTION_H)).toFixed(3)})`;
      ctx.fillRect(x, y + h, step, step);
    }
  }
  const write = (sponsor, left, width, isSloped) => {
    if (left > to || left + width < from) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(from, WORLD.y, to - from, WORLD.height);
    ctx.clip();
    ctx.transform(1, isSloped ? 1 : 0, 0, 1, left, isSloped ? getFarEdge(left) : FIELD_TOP);
    writePanel(ctx, sponsor, width / 2, -7.6, 11, width - 8);
    ctx.restore();
  };
  for (let n = 0; WALL_LEFT + (n + 1) * board <= WALL_RIGHT; n++) write(getSponsor(n), WALL_LEFT + n * board, board, false);
  for (let n = 0; n < 5; n++) write(getSponsor(n + 3), WALL_RIGHT + 1 + n * endBoard, endBoard, true);
}

/* ==========================================================================
   GOLS
   ========================================================================== */
export function drawWire(ctx, [x0, y0], [x1, y1], color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0 + 0.5, y0 + 0.5);
  ctx.lineTo(x1 + 0.5, y1 + 0.5);
  ctx.stroke();
}
export const NET_WIRE = 0.62;

/** Trave redonda, do escuro ao branco, com o brilho do refletor. `zoom` 1 é a do campo inclinado. */
export function drawFineBar(ctx, a, b, zoom = 1) {
  const isUpright = a[0] === b[0];
  const shift = ([x, y], by) => (isUpright ? [x + by * zoom, y] : [x, y + by * zoom]);
  for (const [color, by, width] of [['#5f6a92', 0.55, 3.6], ['#b9c4e0', 0.25, 3], ['#eef2fb', -0.15, 2.2], ['#ffffff', -0.5, 1]]) {
    drawWire(ctx, shift(a, by), shift(b, by), color, width * zoom);
  }
}

/* ==========================================================================
   BOLA
   ========================================================================== */
/** Bola num giro: luz contínua, gomos de borda suave e um clarão da grama por baixo. `spots` são os gomos escuros. */
export function paintFineBall(radius, cos, sin, spots) {
  const size = (radius * 2 + 1) * SUPER_DENSITY;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  const reach = radius * SUPER_DENSITY + 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const a = (x + 0.5 - size / 2) / reach;
      const b = (y + 0.5 - size / 2) / reach;
      const distance = Math.hypot(a, b);
      if (distance > 1 + 0.5 / reach) continue;
      const z = Math.sqrt(Math.max(0, 1 - distance * distance));
      const spot = Math.max(...spots.map(p => (a * cos + z * sin) * p[0] + b * p[1] + (z * cos - a * sin) * p[2]));
      const ink = clamp((spot - 0.85) * 18 + 0.5, 0, 1);
      const light = 0.42 + 0.78 * Math.max(0, -0.5 * a - 0.62 * b + 0.6 * z) + 0.12 * Math.max(0, b);
      const tone = blend([250, 251, 255], [38, 38, 54], ink).map(value => value * Math.min(1.04, light));
      image.data.set([...tone, clamp((1 - distance) * reach + 0.5, 0, 1) * 255], (y * size + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  return gradeCanvas(canvas);
}

/** Sombra suave da bola. Quanto mais alta ela vai, maior e mais fraca. */
export function drawFineBallShadow(ctx, x, y, h, zoom = 1) {
  const spread = 1 + Math.min(0.5, h / 220);
  for (const [size, alpha] of [[1.25, 0.35], [1, 0.45], [0.75, 0.5]]) {
    ctx.fillStyle = `rgba(6,34,24,${((0.62 / spread) * alpha).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 6.4 * size * spread * zoom, 2.7 * size * spread * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ==========================================================================
   TORCEDORES
   ========================================================================== */
/** A fileira de baixo recebe a luz do campo, e a de cima fica na penumbra. Poucos níveis, para reaproveitar os desenhos. */
const DEPTH_LIGHT = [0.98, 0.84, 0.7, 0.57];
/** Degrau atrás de cada um, conforme a fileira. */
export const STEP_TONES = ['#1c2244', '#171c3a', '#12162f', '#0d1024'];
export const getDepth = row => Math.min(DEPTH_LIGHT.length - 1, Math.floor(row / 4));

const shade = (color, k) => color.map(value => value * k);
const lit = (color, t) => color.map((value, i) => value + ([255, 246, 220][i] - value) * t);

/** Torcedor de 15 por 22 pixels, como o das outras TVs, com rosto, dobras, boné ou cabelo comprido. `style`: 0 a 1. */
export function drawFineFan(ctx, x, y, { shirt, scarf, skin, hair, style, depth }, pose, isSideways) {
  const light = DEPTH_LIGHT[depth];
  const dot = (color, dx, dy, w, h) => {
    ctx.fillStyle = css([color[0] * light, color[1] * light, color[2] * light + 7 + depth * 5]);
    ctx.fillRect(x + dx, y + dy, w, h);
  };
  paintFanBody(dot, shirt, scarf);
  paintFanHead(dot, { shirt, skin, hair, style }, pose !== 'still', isSideways);
  if (pose !== 'still') paintFanArms(dot, { shirt, scarf, skin }, pose);
}

function paintFanBody(dot, shirt, scarf) {
  dot(shade(shirt, 0.42), 1, 12, 13, 10);
  dot(shade(shirt, 0.42), 0, 14, 15, 8);
  dot(shade(shirt, 0.66), 1, 13, 12, 9);
  dot(shade(shirt, 0.84), 1, 13, 10, 8);
  dot(shirt, 2, 13, 7, 4);
  dot(lit(shirt, 0.28), 2, 12, 4, 1);
  dot(lit(shirt, 0.16), 1, 13, 2, 4);
  // Dobras e gola
  dot(shade(shirt, 0.62), 5, 17, 1, 5);
  dot(shade(shirt, 0.62), 9, 16, 1, 5);
  dot(scarf, 5, 11, 5, 2);
}

function paintFanHead(dot, { shirt, skin, hair, style }, isExcited, isSideways) {
  const eye = isSideways ? 8 : 5;
  dot(skin[0], 5, 9, 5, 3);
  dot(skin[0], 4, 2, 7, 8);
  dot(skin[1], 4, 3, 6, 6);
  dot(skin[2], isSideways ? 7 : 4, 4, 3, 3);
  dot(shade(skin[0], 0.45), eye, 5, 1, 1);
  if (!isSideways) dot(shade(skin[0], 0.45), 8, 5, 1, 1);
  if (isExcited && style < 0.3) dot(shade(skin[0], 0.35), eye, 7, isSideways ? 2 : 3, 2); // grita
  else dot(shade(skin[0], 0.7), eye + 1, 8, 2, 1);
  if (style > 0.8) {
    // Boné do time
    dot(shirt, 3, -1, 9, 4);
    dot(lit(shirt, 0.25), 4, -1, 4, 1);
    dot(shade(shirt, 0.5), isSideways ? 8 : 3, 3, isSideways ? 5 : 9, 1);
    return;
  }
  dot(hair[0], 4, 0, 7, 3);
  dot(hair[0], 5, -1, 5, 1);
  dot(hair[1], 5, 0, 3, 1);
  if (isSideways) {
    dot(hair[0], 4, 3, 2, 4);
    return;
  }
  const isLong = style > 0.55;
  dot(hair[0], isLong ? 3 : 4, isLong ? 1 : 3, isLong ? 2 : 1, isLong ? 9 : 2);
  dot(hair[0], 10, isLong ? 1 : 3, isLong ? 2 : 1, isLong ? 9 : 2);
}

function paintFanArms(dot, { shirt, scarf, skin }, pose) {
  if (pose === 'sad') {
    for (const x of [1, 11]) {
      dot(skin[0], x, 3, 3, 9);
      dot(skin[1], x, 3, 2, 8);
    }
    dot(skin[2], 2, 1, 3, 3);
    dot(skin[2], 10, 1, 3, 3);
    return;
  }
  // Mangas e braços erguidos
  dot(shade(shirt, 0.8), -1, 9, 3, 6);
  dot(shade(shirt, 0.6), 13, 8, 3, 6);
  dot(skin[0], -1, 0, 3, 9);
  dot(skin[1], -1, 0, 2, 9);
  dot(skin[0], 13, -1, 3, 9);
  dot(skin[1], 13, -1, 2, 9);
  if (pose === 'scarf') {
    dot(shade(scarf, 0.7), -2, -5, 19, 5);
    dot(scarf, -2, -5, 19, 3);
    for (const x of [1, 6, 11]) {
      dot(shade(shirt, 0.75), x, -5, 3, 5);
      dot(shirt, x, -5, 3, 3);
    }
    return;
  }
  dot(skin[2], -1, -3, 3, 4);
  dot(skin[2], 13, -4, 3, 4);
}
