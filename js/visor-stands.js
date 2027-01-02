/* ==========================================================================
   VISOR PIXEL-ART: O ESTÁDIO DE CADA CLUBE (Sprint 24.5)
   O que muda com as obras, de 0 a 3: um lance de cimento com alambrado e a rua atrás; o primeiro anel, fechado; dois anéis
   com cadeiras; e três anéis, com camarotes e cobertura. A rua está em js/visor-city.js, e o gramado, em js/visor-pitch.js.
   Uma arquibancada é medida por `d`, a distância na vertical entre a beira do campo e o ponto. Há quatro: 'far', do outro
   lado; 'right' e 'left', atrás dos gols; e 'front', a que as outras cenas veem de frente. Tudo sai de `grain`, sem sorteio.
   ========================================================================== */

import { drawFrontCars, drawTraffic, paintFrontCity, paintGround } from './visor-city.js';
import { css, FIELD_TOP, getFarEdge, getLeftEdge, grain, toRgb, WALL_RIGHT, WORLD } from './visor-ground.js';

/** Estádio com tudo: três obras (WORKS, em js/stadium.js). */
export const FULL_STADIUM = 3;
/** Sem obra, a cidade aparece atrás do estádio, e um alambrado faz as vezes das placas. */
export const isBareGround = works => works === 0;
/** As cadeiras chegam com a segunda obra. Antes, a torcida fica no cimento. */
export const hasChairs = works => works === null || works >= 2;

const FAN_H = 22;
/** Altura da divisória entre dois anéis, e quanto os pés da fileira de cima ficam abaixo da borda dela. */
const RAIL_H = 16;
const RAIL_OVERLAP = 2;
/** Fileiras: `first` é a distância dos pés da primeira, e `pitch`, o passo até a seguinte. */
const STANDS = { far: { first: 12, pitch: 14 }, right: { first: 12, pitch: 26 }, left: { first: 26, pitch: 26 }, front: { first: 0, pitch: 14 } };

/**
 * Mede uma arquibancada a partir das fileiras de cada anel. `starts`: primeira fileira de cada anel de cima; `shifts`:
 * quanto cada anel sobe além do passo, para dar lugar à divisória; `rails`: [começo, fim] de cada divisória; `top`: onde
 * acaba a torcida; `end`: onde acaba o estádio, com o paredão (`back`); `roof`: onde começa a cobertura.
 */
function measure(stand, rings, { back = 0, roof = null } = {}) {
  const { first, pitch } = STANDS[stand];
  const [starts, shifts, rails] = [[], [0], []];
  let row = rings[0];
  let head = first + pitch * (row - 1) + FAN_H;
  rings.slice(1).forEach(count => {
    const from = head - RAIL_OVERLAP;
    rails.push([from, from + RAIL_H]);
    starts.push(row);
    // Na da esquerda, vista de costas, a fileira de cima começa depois da divisória; nas outras, os pés somem atrás dela
    shifts.push((stand === 'left' ? from + RAIL_H : head + 4) - (first + pitch * row));
    row += count;
    head = first + pitch * (row - 1) + shifts.at(-1) + FAN_H;
  });
  const top = head + 1;
  return { rows: row, starts, shifts, rails, top, end: top + (roof ?? back), ...(roof && { roof: top - 20 }) };
}
/** Estádio de 0 a 3 obras. */
const PLANS = {
  far: [measure('far', [3]), measure('far', [7], { back: 30 }), measure('far', [6, 6], { back: 12 }), measure('far', [5, 4, 4], { roof: 70 })],
  right: [measure('right', [2]), measure('right', [6], { back: 34 }), measure('right', [6, 5], { back: 14 }), measure('right', [5, 5, 4], { roof: 80 })],
  left: [measure('left', [2], { back: 20 }), measure('left', [6], { back: 60 }), measure('left', [6, 5], { back: 90 }), measure('left', [5, 5, 4], { roof: 90 })],
  front: [measure('front', [3]), measure('front', [7], { back: 26 }), measure('front', [5, 6], { back: 12 }), measure('front', [4, 5, 12])]
};
/** Arquibancada lisa até o alto, da festa do título. */
const PLAIN = { rows: Infinity, starts: [], shifts: [0], rails: [], top: Infinity, end: Infinity };

/** `works`: obras feitas, ou null para a arquibancada lisa. */
export const getPlan = (stand, works) => (works === null ? PLAIN : PLANS[stand][works]);
/** Quanto uma fileira sobe além do passo dela, por causa das divisórias de baixo. */
export const getRowShift = ({ starts, shifts }, row) => shifts[starts.filter(start => row >= start).length];

const getStandAt = (x, y) => (y > getLeftEdge(x) ? 'left' : x > WALL_RIGHT ? 'right' : 'far');
const getDistance = (stand, x, y) => (stand === 'left' ? y - getLeftEdge(x) : getFarEdge(x) - y);
/** Há torcida neste ponto do estádio? Fora dela, ele é cobertura, paredão ou rua. */
export function isOverSeats(works, x, y) {
  const stand = getStandAt(x, y);
  const { top, roof = top } = getPlan(stand, works);
  return getDistance(stand, x, y) < roof;
}
/** O ponto já passou do estádio, e a bola que cai ali se perde. */
export function isOutside(works, x, y) {
  const stand = getStandAt(x, y);
  return getDistance(stand, x, y) > getPlan(stand, works).end;
}

const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
const INK = [14, 16, 34];
const CONCRETE = { light: [168, 172, 180], mid: [132, 137, 148], dark: [92, 97, 112] };
/** Cimento com manchas de chuva: escorrem para baixo. */
export const getConcrete = (tone, a, e) => mix(tone, [70, 74, 84], (grain(Math.floor(a / 3), 77) < 0.3 ? 0.14 : 0) + grain(Math.round(a), Math.round(e)) * 0.1);

/* ==========================================================================
   COBERTURA, DIVISÓRIAS E PAREDÃO
   ========================================================================== */
const ROOF_FASCIA = 13;
const WARM = [255, 226, 150];

/** Borda da cobertura, nas cores da casa e com refletores, e a chapa em cima dela. */
function getRoofTone(a, e, depth, [main, second]) {
  if (e < 1) return [20, 24, 44];
  if (e < ROOF_FASCIA) {
    if (e < 4) return Math.floor(a) % 12 < 6 ? [255, 250, 226] : [44, 54, 86];
    return e > 11 ? [228, 234, 246] : e > 9 ? second : main;
  }
  const inPanel = Math.floor(a) % 24;
  if (e > depth - 3 || inPanel === 0) return [150, 162, 190];
  if (inPanel === 1) return [240, 244, 250];
  return mix([206, 214, 230], [176, 186, 208], (e - ROOF_FASCIA) / depth);
}

/** Divisória entre os anéis: mureta com a faixa do clube ou, no estádio completo, camarotes com gente na janela. */
function getRailTone(a, e, isBox, [main, second]) {
  if (e > 14) return [222, 228, 240];
  if (e > 13) return [134, 144, 172];
  if (!isBox) {
    if (e < 2) return [70, 78, 106];
    const x = Math.floor(a) % 64;
    return x < 3 ? [118, 128, 156] : e < 5 ? second : main;
  }
  if (e < 3) return main;
  if (e < 4) return [134, 144, 172];
  const n = Math.floor(a / 18);
  const x = a - n * 18;
  if (x < 2) return [150, 160, 188];
  const head = 5 + grain(n, 31) * 6;
  const isPerson = grain(n, 30) < 0.7 && ((Math.abs(x - head) < 2 && e > 8 && e < 12) || (Math.abs(x - head) < 3 && e <= 8));
  return isPerson ? [60, 44, 52] : mix(WARM, [196, 140, 74], (12 - e) / 12);
}

/** Paredão do fundo, que esconde a rua: cimento, uma faixa pintada e pilares. `e` sobe da última fileira. */
function getBackTone(a, e, height, [main, second]) {
  if (e > height - 2) return [196, 202, 214];
  const x = Math.floor(a) % 56;
  if (x < 5) return mix(CONCRETE.light, INK, x === 4 ? 0.3 : 0);
  if (height > 20 && e > height * 0.3 && e < height * 0.72) return mix(e > height * 0.62 || e < height * 0.38 ? second : main, [90, 92, 100], 0.2);
  return getConcrete(CONCRETE.mid, a, e);
}

/** Fachada do lado de fora, que a câmera vê atrás do gol da esquerda: arcos no térreo e janelas em cada andar. */
function getFacadeTone(a, e, height) {
  if (e < 3) return [196, 202, 214];
  const x = ((Math.floor(a) % 34) + 34) % 34;
  const fromGround = height - e;
  if (x < 5) return mix(CONCRETE.light, INK, x === 4 ? 0.25 : 0);
  if (height >= 40 && fromGround < 24) return fromGround < 20 - Math.abs(x - 19.5) * 0.5 ? [34, 38, 56] : CONCRETE.mid;
  if (height >= 40 && e % 22 > 8 && e % 22 < 17) return x % 7 < 5 ? [62, 78, 108] : CONCRETE.dark;
  return getConcrete(CONCRETE.mid, a, e);
}

/* ==========================================================================
   PINTURA
   ========================================================================== */
/** Pinta ponto a ponto um retângulo. `getTone` devolve [r, g, b], com alfa opcional, ou null. */
function paintColumns(ctx, left, top, width, height, getTone) {
  if (width <= 0 || height <= 0) return;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const layer = canvas.getContext('2d');
  const image = layer.createImageData(width, height);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      const tone = getTone(left + x, top + y);
      if (tone) image.data.set([tone[0], tone[1], tone[2], tone[3] ?? 255], (y * width + x) * 4);
    }
  }
  layer.putImageData(image, 0, 0);
  ctx.drawImage(canvas, left, top);
}

const CORNER_TOP = FIELD_TOP + 4;
/** Em que arquibancada do campo está um ponto da imagem, e a que distância da beira. Null no gramado e no canto. */
function locate(x, y) {
  const left = y - getLeftEdge(x);
  if (y >= CORNER_TOP && left > 0) return ['left', left];
  const far = getFarEdge(x) - y;
  return far > 0 ? [x > WALL_RIGHT ? 'right' : 'far', far] : null;
}
/** Posição ao longo de uma parede ou de uma chapa, sempre positiva. O que fica em pé no campo também fica em pé na imagem. */
const ALONG = 4000;

const fillWorld = (ctx, from, to, getTone) => paintColumns(ctx, from, WORLD.y, to - from, WORLD.height, (x, y) => {
  const [stand, d] = locate(x, y) ?? [];
  return stand ? getTone(stand, d, x, y) : null;
});

/** O que há além da torcida: o paredão ou a fachada e, mais longe, a cidade ou as árvores. */
export function paintOutside(ctx, from, to, works, colors) {
  paintGround(ctx, from, to, isBareGround(works), (x, y) => {
    const [stand, d] = locate(x, y) ?? [];
    return Boolean(stand) && d >= getPlan(stand, works).end;
  });
  fillWorld(ctx, from, to, (stand, d, x) => {
    const { top, end, roof } = getPlan(stand, works);
    if (roof || d < top || d >= end) return null;
    return stand === 'left' ? getFacadeTone(x + ALONG, d - top, end - top) : getBackTone(x + ALONG, d - top, end - top, colors);
  });
}

/** Divisória `n` de uma arquibancada do campo. */
export function paintRail(ctx, from, to, { stand, n }, works, colors) {
  const [start, end] = getPlan(stand, works).rails[n];
  fillWorld(ctx, from, to, (at, d, x) => (at === stand && d >= start && d < end
    ? getRailTone(x + ALONG, d - start, works === FULL_STADIUM && stand !== 'left', colors) : null));
}

/** Cobertura, com a sombra dela por cima das últimas fileiras. */
export function paintRoofs(ctx, from, to, works, colors) {
  if (getPlan('far', works).roof) {
    fillWorld(ctx, from, to, (stand, d, x, y) => {
      const { roof, end } = getPlan(stand, works);
      if (d >= end || d < roof - 18) return null;
      return d < roof ? [6, 8, 24, 40 + (d - roof + 18) * 7] : getRoofTone((stand === 'far' || d - roof < ROOF_FASCIA ? x : y) + ALONG, d - roof, end - roof, colors);
    });
  }
  paintCornerTower(ctx, from, to, works, colors);
}

/** Torre de rampas no canto, entre a lateral e o setor atrás do gol. Com um anel só, é um pilar. */
const TOWERS_AT = { thin: [WALL_RIGHT - 9, 14], wide: [WALL_RIGHT - 24, 42] };
const getCornerTower = works => TOWERS_AT[works > 1 ? 'wide' : 'thin'];
/** O lugar que começa em `x`, com esta largura, fica atrás da torre? */
export const isBehindTower = (works, x, width) => works > 0 && x + width > getCornerTower(works)[0] && x < getCornerTower(works)[0] + getCornerTower(works)[1];
function paintCornerTower(ctx, from, to, works, [main]) {
  if (works < 1) return;
  const isWide = works > 1;
  const [left, width] = getCornerTower(works);
  const top = Math.max(WORLD.y, FIELD_TOP - getPlan('far', works).end - (works === FULL_STADIUM ? 30 : 8));
  const [start, end] = [Math.max(from, left), Math.min(to, left + width)];
  paintColumns(ctx, start, top, end - start, getFarEdge(left + width) - top, (x, y) => {
    if (y > getFarEdge(x) - 14) return null;
    const across = ((x + 0.5 - left) / width) * 2 - 1;
    const bend = Math.sqrt(1 - across * across);
    const light = (0.5 + 0.42 * bend - across * 0.22) * (isWide ? 0.92 : 1);
    const shade = tone => tone.map(value => value * light);
    if (y - top < 2) return shade([214, 220, 232]);
    // Rampas que contornam a torre: a abertura escura e, embaixo dela, a faixa do clube
    const ramp = (y + bend * 8 + 4000) % 34;
    if (isWide && ramp < 7) return shade([58, 64, 84]);
    if (isWide && ramp < 9) return shade(main);
    return getConcrete(shade(CONCRETE.light), x, y);
  });
}

/** Refletores. `y` é o pé da torre, atrás da arquibancada; `size`, lâmpadas em [colunas, linhas]. */
function paintTower(ctx, x, y, height, [columns, rows]) {
  const box = (color, dx, dy, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + dx, y - height + dy, w, h);
  };
  const half = columns * 4 + 1;
  const head = rows * 5 + 3;
  box('#39435f', -3, 0, 7, height);
  box('#98a4c4', -3, 0, 2, height);
  for (let dy = head + 2; dy < height; dy += 8) box('#98a4c4', -3, dy, 7, 1);
  box('#141a30', -half - 1, -1, half * 2 + 2, head + 2);
  box('#5d698c', -half, 0, half * 2, head);
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < columns; i++) {
      box('#fff3c0', -half + 2 + i * 8, 2 + row * 5, 6, 4);
      box('#ffffff', -half + 3 + i * 8, 3 + row * 5, 4, 2);
    }
  }
}
const LAMPS = [null, [4, 2], [5, 3], null];
/** Colunas das torres no campo. Na cobertura, os refletores vão na borda, e não há torre. */
const TOWERS = [-930, -520, -110, 300, 560, 760];
export function paintTowers(ctx, from, to, works) {
  if (!LAMPS[works]) return;
  TOWERS.filter(x => x > from - 26 && x < to + 26).forEach(x => {
    const stand = x > WALL_RIGHT ? 'right' : 'far';
    // Do lado de lá, o paredão já chega ao alto da imagem: a torre sai da frente dele
    const foot = getFarEdge(x) - (stand === 'far' ? getPlan(stand, works).top : getPlan(stand, works).end) + 1;
    paintTower(ctx, x, foot, stand === 'far' ? 40 : 62, LAMPS[works]);
  });
}

/** Carros e gente na rua, com o campo na tela. */
export function drawOutside(ctx, view, tick, works) {
  if (isBareGround(works)) drawTraffic(ctx, view, tick);
}

/* ---------- de frente, nas outras cenas ---------- */

const PALE = [234, 245, 255];
const HAZE = [[168, 196, 214], [126, 164, 168]];
const LEAVES = ['#14401f', '#1f5a2a', '#2f7a35', '#4a9a45'].map(toRgb);
/** O que há atrás da arquibancada vista de frente: a rua, sem obra, ou o paredão, com céu e morros. */
export function paintSkyline(ctx, width, bottom, works, colors) {
  const { top, end } = getPlan('front', works);
  const base = Math.ceil(bottom - end);
  if (base > 0) {
    paintColumns(ctx, 0, 0, width, base, (x, y) => {
      const e = base - y;
      const tree = 9 + 6 * Math.sin(x * 0.21) * Math.sin(x * 0.083 + 1) + grain(x >> 2, 5) * 4;
      if (e < tree && !isBareGround(works)) return LEAVES[Math.min(3, Math.floor((e / tree) * 2.6 + grain(x, y) * 0.9))];
      if (e < 32 + 10 * Math.sin(x * 0.019 + 2)) return HAZE[1];
      if (e < 48 + 14 * Math.sin(x * 0.012)) return HAZE[0];
      return mix([201, 230, 253], PALE, Math.min(1, e / 110));
    });
    if (isBareGround(works)) paintFrontCity(ctx, width, base);
    if (LAMPS[works]) [58, width - 58].forEach(x => paintTower(ctx, x, base + 1, Math.min(62, base + 34), LAMPS[works]));
  }
  if (end > top) paintColumns(ctx, 0, Math.max(0, base), width, Math.ceil(bottom - top) - Math.max(0, base), (x, y) => getBackTone(x, bottom - top - y, end - top, colors));
}

/** O movimento da rua atrás da arquibancada vista de frente. */
export function drawFrontOutside(ctx, width, bottom, tick, works) {
  if (isBareGround(works)) drawFrontCars(ctx, width, bottom - getPlan('front', works).end, tick);
}

export function paintFrontRail(ctx, width, bottom, n, works, colors) {
  const [start, end] = getPlan('front', works).rails[n];
  paintColumns(ctx, 0, bottom - end, width, end - start, (x, y) => getRailTone(x, bottom - 1 - y - start, works === FULL_STADIUM, colors));
}

/** Folhas que voam onde a bola some, fora do estádio. */
export function drawLeaves(ctx, view, tick, [ballX, ballY]) {
  for (let i = 0; i < 9; i++) {
    const age = (tick + i * 2) % 12;
    const angle = i * 0.7 + 0.2;
    ctx.fillStyle = css(LEAVES[1 + (i % 3)]);
    ctx.fillRect(Math.round(ballX - view.x + Math.cos(angle) * age * 1.6), Math.round(ballY - view.y - Math.sin(angle) * age * 1.2 + age * age * 0.07), 3, 2);
  }
}
