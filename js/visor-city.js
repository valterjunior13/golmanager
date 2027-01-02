/* ==========================================================================
   VISOR PIXEL-ART: A RUA ATRÁS DO ESTÁDIO SEM OBRA (Sprint 24.5)
   Ruas, calçadas, casas, árvores e carros, na mesma projeção do campo: um ponto do chão tem `u` (comprimento) e `v`
   (largura), e na imagem x = u + v e y = FIELD_TOP + v - altura. Por isso de cada caixa se veem a frente, o lado
   esquerdo e o alto, sem encolher com a distância. Tudo sai de `grain` e do relógio da cena, sem gastar sorteio.
   ========================================================================== */

import { camera, createArt } from './visor-draw.js';
import { css, FIELD_TOP, grain, toRgb, VIEW_H, WALL_LEFT, WALL_RIGHT, WORLD } from './visor-ground.js';

const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
const INK = [14, 16, 34];

/** Ruas paralelas a cada lado do estádio: distância da beira do campo ao meio da rua, e metade da largura. */
const ROAD_HALF = 15;
const WALK = 9;
const ROADS = { far: [92], right: [92, 292], left: [124, 324] };
/** Distância de um ponto do chão a cada lado do estádio. Atrás dos gols, conta no comprimento; na lateral, na largura. */
const getSides = (u, v) => ({ far: -v, right: u - WALL_RIGHT, left: WALL_LEFT - u });
const isOnRoad = ({ far, right, left }, half) => ROADS.far.some(at => Math.abs(far - at) < half)
  || ROADS.right.some(at => Math.abs(right - at) < half) || ROADS.left.some(at => Math.abs(left - at) < half);

const YARD = [[104, 128, 74], [120, 138, 84], [142, 128, 92]];
const TREE_FLOOR = [[26, 70, 36], [32, 82, 42], [22, 60, 32]];

function getGroundTone(u, v, isCity) {
  const n = grain(Math.floor(u / 2), Math.floor(v / 2) + 700);
  const tones = isCity ? YARD : TREE_FLOOR;
  if (!isCity) return tones[n < 0.4 ? 0 : n < 0.8 ? 1 : 2];
  const sides = getSides(u, v);
  if (isOnRoad(sides, ROAD_HALF)) {
    // Faixa do meio, só fora dos cruzamentos
    const dash = (at, along) => Math.abs(at) < 0.9 && Math.floor(along / 9) & 1;
    const isDash = (ROADS.far.some(at => dash(sides.far - at, u)) && !ROADS.right.concat(ROADS.left.map(at => -at)).some(at => Math.abs(sides.right - at) < ROAD_HALF))
      || (Math.abs(sides.far - ROADS.far[0]) > ROAD_HALF && (ROADS.right.some(at => dash(sides.right - at, v)) || ROADS.left.some(at => dash(sides.left - at, v))));
    if (isDash) return [198, 188, 122];
    return mix([66, 69, 80], [52, 54, 66], n);
  }
  if (isOnRoad(sides, ROAD_HALF + WALK)) return isOnRoad(sides, ROAD_HALF + 1.5) ? [176, 178, 184] : Math.floor(u / 8) + Math.floor(v / 8) & 1 ? [140, 142, 148] : [150, 152, 157];
  return tones[n < 0.45 ? 0 : n < 0.85 ? 1 : 2];
}

/* ---------- caixas, telhados e árvores ---------- */

/** Uma caixa no chão, `base` pontos acima dele. `top` pode ser uma função da profundidade, de 0 a 1. */
function drawBox(ctx, { u, v, w, depth, h, base = 0 }, { front, side, top }) {
  const fill = (tone, x, y, width, height) => {
    ctx.fillStyle = css(tone);
    ctx.fillRect(x, y, width, height);
  };
  const x0 = Math.round(u + v);
  const y0 = Math.round(FIELD_TOP + v - base);
  // v é a beirada de trás: cada passo para a frente anda um ponto para a direita e um para baixo
  for (let i = 0; i < depth; i++) {
    fill(typeof top === 'function' ? top(i / depth) : top, x0 + i, y0 + i - h, w, 1);
    fill(side, x0 + i, y0 + i - h + 1, 1, h);
  }
  fill(front, x0 + depth, y0 + depth - h, w, h);
}

const WALLS = ['#e7dcc4', '#c9d6df', '#e0b98c', '#b9cbb0', '#d8a8a0', '#f0ece0'].map(toRgb);
const ROOFS = ['#a84a2b', '#b8562f', '#8f4030', '#7d7f8a'].map(toRgb);

/** Casa de um ou dois andares: porta e janelas na frente, telha no alto. */
function drawHouse(ctx, { u, v, w, depth, h, seed }) {
  const wall = WALLS[Math.floor(grain(seed, 11) * WALLS.length)];
  const roof = ROOFS[Math.floor(grain(seed, 12) * ROOFS.length)];
  drawBox(ctx, { u, v, w, depth, h }, {
    front: mix(wall, INK, 0.12), side: mix(wall, INK, 0.38),
    top: q => mix(roof, q < 0.5 ? INK : [255, 220, 180], (q < 0.5 ? 0.24 : 0.06) + (Math.floor(q * depth) % 3 ? 0 : 0.1))
  });
  const [x, y] = [Math.round(u + v) + depth, Math.round(FIELD_TOP + v) + depth];
  const box = (tone, dx, up, width, height) => {
    ctx.fillStyle = css(tone);
    ctx.fillRect(x + dx, y - up, width, height);
  };
  box(mix(roof, INK, 0.4), 0, h, w, 2);
  const door = 4 + Math.floor(grain(seed, 13) * (w - 14));
  box([86, 54, 40], door, 11, 6, 11);
  for (let floor = 0; floor * 14 + 12 <= h; floor++) {
    for (let dx = 4; dx < w - 7; dx += 11) {
      if (!floor && Math.abs(dx - door) < 8) continue;
      box([52, 70, 98], dx, floor * 14 + 11, 6, 5);
      box([150, 184, 210], dx, floor * 14 + 11, 6, 1);
    }
  }
}

const LEAVES = ['#1b4d28', '#2a6a33', '#3b8540', '#5aa550'].map(toRgb);
/** Copa redonda, com luz da esquerda e sombra no chão para a direita. */
function drawTree(ctx, { u, v, r, seed }) {
  const [x, y] = [Math.round(u + v), Math.round(FIELD_TOP + v)];
  ctx.fillStyle = 'rgba(14,26,24,.4)';
  for (let i = -3; i <= 3; i++) ctx.fillRect(x + 2 - Math.round(r * 0.7) + i, y + i - 1, Math.round(r * 2.1), 1);
  ctx.fillStyle = '#4a3426';
  ctx.fillRect(x - 1, y - 8, 3, 8);
  const top = y - 6 - r;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.sqrt(r * r - dy * dy) * (0.92 + grain(seed + dy, 21) * 0.16);
    for (let dx = -Math.round(half); dx <= half; dx += 2) {
      const light = 0.5 - (dx / r) * 0.3 - (dy / r) * 0.42 + (grain(dx + seed * 7, dy) - 0.5) * 0.3;
      ctx.fillStyle = css(LEAVES[Math.max(0, Math.min(3, Math.floor(light * 4)))]);
      ctx.fillRect(x + dx, top + dy, 2, 1);
    }
  }
}

/* ---------- o bairro ---------- */

const LOT = 46;
/** Tudo o que fica em pé, de trás para a frente. A câmera está do lado de cá e à esquerda. */
function listCity(isCity) {
  const things = [];
  const addLot = (u, v, seed) => {
    const isHouse = isCity && grain(seed, 3) < 0.66;
    const tall = grain(seed, 4) < 0.25 ? 30 : 17;
    if (isHouse) things.push({ kind: 'house', u: u + 3, v: v + 3, w: 26 + Math.floor(grain(seed, 5) * 9), depth: 22, h: tall, seed });
    for (let i = 0; i < (isHouse ? 1 : 4); i++) {
      things.push({ kind: 'tree', u: u + (isHouse ? 38 : 8 + (i % 2) * 21 + grain(seed + i, 6) * 6), v: v + (isHouse ? 12 + grain(seed, 7) * 20 : 8 + Math.floor(i / 2) * 20 + grain(seed + i, 7) * 6), r: 7 + Math.floor(grain(seed + i, 8) * (isCity ? 4 : 6)), seed: seed * 5 + i });
    }
  };
  for (let i = -36; i < 34; i++) {
    for (let j = -8; j < 12; j++) {
      const [u, v] = [i * LOT + (j & 1) * 12, j * LOT];
      const corners = [[u, v], [u + 40, v], [u, v + 32], [u + 40, v + 32]].map(([a, b]) => getSides(a, b));
      const isFree = corners.every(sides => (isCity ? !isOnRoad(sides, ROAD_HALF + WALK + 2) : true) && Math.max(sides.far, sides.right, sides.left) > (isCity ? 112 : 60));
      if (isFree) addLot(u, v, (i + 60) * 41 + j + 20);
    }
  }
  return things.sort((a, b) => (a.v - a.u * 0.02) - (b.v - b.u * 0.02));
}
const cities = new Map();
const getCity = isCity => cities.get(isCity) ?? cities.set(isCity, listCity(isCity)).get(isCity);

/** Chão e construções de uma coluna do estádio. `isShown(x, y)` diz onde eles aparecem. */
export function paintGround(ctx, from, to, isCity, isShown) {
  const canvas = document.createElement('canvas');
  const width = to - from;
  canvas.width = width;
  canvas.height = WORLD.height;
  const layer = canvas.getContext('2d');
  const ground = layer.createImageData(width, WORLD.height);
  let hasAny = false;
  const shown = new Uint8Array(width * WORLD.height);
  for (let y = 0; y < WORLD.height; y++) {
    for (let x = 0; x < width; x++) {
      if (!isShown(from + x, WORLD.y + y)) continue;
      hasAny = true;
      shown[y * width + x] = 1;
      const v = WORLD.y + y - FIELD_TOP;
      ground.data.set([...getGroundTone(from + x - v, v, isCity), 255], (y * width + x) * 4);
    }
  }
  if (!hasAny) return;
  layer.putImageData(ground, 0, 0);
  layer.translate(-from, -WORLD.y);
  for (const thing of getCity(isCity)) {
    const x = thing.u + thing.v;
    if (x > to + 16 || x + 76 < from) continue;
    (thing.kind === 'house' ? drawHouse : drawTree)(layer, thing);
  }
  // Recorta o que passou por cima do estádio, e tira um pouco da luz: a atenção fica no campo
  const image = layer.getImageData(0, 0, width, WORLD.height);
  for (let i = 0; i < shown.length; i++) {
    image.data[i * 4 + 3] = shown[i] * 255;
    for (let k = 0; k < 3; k++) image.data[i * 4 + k] += (INK[k] - image.data[i * 4 + k]) * (isCity ? 0.16 : 0.34);
  }
  layer.putImageData(image, 0, 0);
  ctx.drawImage(canvas, from, WORLD.y);
}

/* ==========================================================================
   MOVIMENTO
   ========================================================================== */
const PAINTS = ['#c23b3b', '#e8ecf2', '#3b6fc2', '#d9a62a', '#4a5163', '#3f8f5a'].map(toRgb);
const GLASS = [58, 78, 108];
/** Carro ou ônibus virado ao longo de `u` ou de `v`: rodas, lataria e cabine, em caixas. */
const SPRITE = { width: 92, height: 74, x: 10, y: 30 };
const carArt = new Map();
function getCarArt(isAlongU, paint, isBus) {
  const key = `${camera.density}|${isAlongU}|${paint}|${isBus}`;
  if (carArt.has(key)) return carArt.get(key);
  const { canvas, ctx } = createArt(SPRITE.width, SPRITE.height);
  ctx.translate(SPRITE.x, SPRITE.y - FIELD_TOP);
  const tone = isBus ? [226, 196, 74] : PAINTS[paint];
  const faces = color => ({ front: mix(color, INK, 0.14), side: mix(color, INK, 0.34), top: mix(color, [255, 255, 255], 0.14) });
  const [length, width] = isBus ? [44, 13] : [25, 11];
  const box = (along, across, size, girth, h, base, color) => drawBox(ctx, isAlongU
    ? { u: along, v: across, w: size, depth: girth, h, base } : { u: across, v: along, w: girth, depth: size, h, base }, faces(color));
  ctx.fillStyle = 'rgba(8,10,22,.45)';
  for (let i = 0; i < (isAlongU ? width : length); i++) ctx.fillRect(i + 3, FIELD_TOP + i + 1, isAlongU ? length : width, 1);
  box(0, 0, length, width, 3, 0, [26, 28, 38]);
  box(0, 0, length, width, isBus ? 15 : 6, 2, tone);
  if (!isBus) box(6, 1, 12, width - 2, 5, 8, GLASS);
  // Janelas do ônibus, no lado que a câmera vê
  if (isBus) {
    for (let i = 3; i < length - 5; i += 7) {
      ctx.fillStyle = css(GLASS);
      if (isAlongU) ctx.fillRect(width + i, FIELD_TOP + width - 14, 5, 5);
      else for (let k = 0; k < 5; k++) ctx.fillRect(i + k, FIELD_TOP + i + k - 13, 1, 5);
    }
  }
  if (!isBus && !isAlongU) {
    ctx.fillStyle = '#fff3c0';
    ctx.fillRect(length + 1, FIELD_TOP + length - 6, 2, 2);
    ctx.fillRect(length + width - 3, FIELD_TOP + length - 6, 2, 2);
  }
  carArt.set(key, canvas);
  return canvas;
}

/**
 * A rua contorna o estádio: cada faixa sobe pela esquerda, passa atrás da lateral e desce pela direita, ou o contrário, e as
 * duas nunca se cruzam. As ruas de trás seguem retas.
 */
const ends = { left: 460, right: 430, top: -240 };
const ring = (far, side, leftAt) => [[WALL_LEFT - leftAt, ends.left], [WALL_LEFT - leftAt, -far], [WALL_RIGHT + side, -far], [WALL_RIGHT + side, ends.right]];
const LANES = [
  { path: ring(99, 95, 139), speed: 1.5, gap: 250 }, { path: ring(85, 79, 123).reverse(), speed: 1.2, gap: 290 },
  { path: [[WALL_RIGHT + 278, ends.top], [WALL_RIGHT + 278, ends.right]], speed: 1.1, gap: 230 },
  { path: [[WALL_RIGHT + 295, ends.right], [WALL_RIGHT + 295, ends.top]], speed: 1.4, gap: 300 }
].map(lane => ({ ...lane, length: lane.path.slice(1).reduce((sum, [u, v], i) => sum + Math.abs(u - lane.path[i][0]) + Math.abs(v - lane.path[i][1]), 0) }));
/** Ponto de um caminho, `at` pontos depois do começo. */
function walkPath(path, at) {
  let left = at;
  for (let i = 1; i < path.length; i++) {
    const [[u0, v0], [u1, v1]] = [path[i - 1], path[i]];
    const size = Math.abs(u1 - u0) + Math.abs(v1 - v0);
    if (left <= size || i === path.length - 1) return { u: u0 + Math.sign(u1 - u0) * left, v: v0 + Math.sign(v1 - v0) * left, isAlongU: u1 !== u0 };
    left -= size;
  }
  return null;
}
/** Calçadas com gente, longe das esquinas. */
const WALKS = [[[WALL_LEFT - 60, -70], [WALL_RIGHT + 50, -70]], [[WALL_LEFT - 60, -115], [WALL_RIGHT + 50, -115]], [[WALL_RIGHT + 70, -50], [WALL_RIGHT + 70, 400]], [[WALL_RIGHT + 115, -50], [WALL_RIGHT + 115, 400]]];
const wrap = (value, size) => ((value % size) + size) % size;

/** Quem anda na calçada: corpo de 3 por 8 pixels, com o passo. */
function drawWalker(ctx, x, y, n, tick) {
  const step = Math.floor(tick / 5 + n) & 1;
  const dot = (color, dx, dy, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x) + dx, Math.round(y) + dy, w, h);
  };
  dot('#2a3048', step ? -1 : 0, -4, 1, 4);
  dot('#2a3048', step ? 2 : 1, -4, 1, 4 - step);
  dot(css(PAINTS[n % PAINTS.length]), -1, -9, 4, 5);
  dot(n % 3 ? '#c68a60' : '#6e452e', 0, -12, 2, 3);
  dot('#1e161a', 0, -13, 2, 1);
}

/** Trânsito e pedestres nas ruas em volta do campo. */
export function drawTraffic(ctx, view, tick) {
  const { height = VIEW_H } = view;
  const movers = [];
  LANES.forEach(({ path, speed, gap, length }, lane) => {
    const count = Math.floor(length / gap);
    for (let i = 0; i < count; i++) {
      const at = wrap(i * (length / count) + grain(i, lane + 50) * gap * 0.5 + tick * speed, length);
      movers.push({ ...walkPath(path, at), paint: Math.floor(grain(i, lane + 60) * PAINTS.length), isBus: grain(i, lane + 70) < 0.16 });
    }
  });
  for (let i = 0; i < 30; i++) {
    const path = WALKS[i % WALKS.length];
    const length = Math.abs(path[1][0] - path[0][0]) + Math.abs(path[1][1] - path[0][1]);
    movers.push({ ...walkPath(path, wrap(grain(i, 90) * length + tick * (i & 4 ? 0.34 : -0.3), length)), walker: i });
  }
  movers.sort((a, b) => a.v - b.v).forEach(({ u, v, isAlongU, paint, isBus, walker }) => {
    const x = Math.round(u + v - view.x);
    const y = Math.round(FIELD_TOP + v - view.y);
    if (x < -90 || x > view.width + 20 || y < -50 || y > height + 30) return;
    if (walker !== undefined) drawWalker(ctx, x, y, walker, tick);
    else ctx.drawImage(getCarArt(isAlongU, paint, isBus), x - SPRITE.x, y - SPRITE.y, SPRITE.width, SPRITE.height);
  });
}

/* ==========================================================================
   DE FRENTE
   ========================================================================== */
/** Casas do outro lado da rua, postes e fios. `base`: onde a arquibancada acaba. */
export function paintFrontCity(ctx, width, base) {
  const box = (tone, x, y, w, h) => {
    ctx.fillStyle = css(tone);
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const ground = base - 7;
  for (let x = -10, n = 0; x < width; n++) {
    const w = 42 + Math.floor(grain(n, 101) * 26);
    const h = (grain(n, 102) < 0.34 ? 42 : 26) + Math.floor(grain(n, 103) * 5);
    const wall = mix(WALLS[Math.floor(grain(n, 104) * WALLS.length)], INK, 0.08);
    const roof = ROOFS[Math.floor(grain(n, 105) * ROOFS.length)];
    box(wall, x, ground - h, w, h);
    box(mix(wall, INK, 0.25), x + w - 2, ground - h, 2, h);
    // Telhado de duas águas ou laje
    if (grain(n, 106) < 0.7) for (let i = 0; i < 11; i++) box(mix(roof, INK, i % 3 ? 0.05 : 0.2), x - 3 + i * 1.4, ground - h - i, w + 6 - Math.round(i * 2.8), 1);
    else box(mix(wall, INK, 0.35), x - 1, ground - h - 3, w + 2, 3);
    for (let floor = 0; floor * 17 + 14 < h; floor++) {
      for (let dx = 6; dx < w - 9; dx += 15) {
        const isDoor = !floor && dx === 6 + 15 * (n % 2);
        box(isDoor ? [92, 58, 42] : grain(n, dx + floor) < 0.3 ? [250, 220, 140] : [66, 88, 118], x + dx, ground - floor * 17 - (isDoor ? 15 : 14), 8, isDoor ? 15 : 8);
      }
    }
    x += w + (grain(n, 107) < 0.4 ? 12 : 2);
  }
  box([150, 152, 158], 0, ground, width, 2);
  box([66, 69, 80], 0, ground + 2, width, 5);
  for (let x = 34; x < width; x += 118) {
    box([70, 62, 58], x, ground - 58, 3, 60);
    box([70, 62, 58], x - 8, ground - 54, 19, 2);
  }
  ctx.fillStyle = 'rgba(30,32,44,.75)';
  for (let x = 0; x < width; x++) for (const dy of [54, 51]) ctx.fillRect(x, Math.round(ground - dy + 5 * Math.sin((((x - 34) % 118 + 118) % 118) / 118 * Math.PI)), 1, 1);
}

/** Carros e ônibus que passam atrás da última fileira: dela para baixo, a torcida os esconde. */
export function drawFrontCars(ctx, width, base, tick) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, base);
  ctx.clip();
  const box = (tone, x, y, w, h) => {
    ctx.fillStyle = css(tone);
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  for (let i = 0; i < 5; i++) {
    const dir = i & 1 ? 1 : -1;
    const isBus = i === 2;
    const length = isBus ? 66 : 34;
    const x = wrap(i * 173 + tick * (1.2 + grain(i, 120) * 0.9) * dir, width + 240) - 120;
    const y = base - (i & 1 ? 1 : 3);
    const tone = isBus ? [226, 196, 74] : PAINTS[i % PAINTS.length];
    if (isBus) {
      box(tone, x, y - 23, length, 23);
      box(mix(tone, [255, 255, 255], 0.3), x, y - 23, length, 2);
      for (let k = 4; k < length - 8; k += 10) box(GLASS, x + k, y - 19, 8, 8);
      continue;
    }
    box(tone, x, y - 8, length, 8);
    box(mix(tone, INK, 0.2), x + 7, y - 14, length - 15, 6);
    box([150, 184, 210], x + 9, y - 13, 7, 5);
    box([150, 184, 210], x + 18, y - 13, length - 28, 5);
    box([255, 243, 192], dir > 0 ? x + length - 2 : x, y - 6, 2, 3);
  }
  ctx.restore();
}
