/* ==========================================================================
   VISOR PIXEL-ART: CABINE DO PRÉ-JOGO DE CADA EMISSORA (refeita na Sprint 18.6)
   Em pixels do canvas, 512 x 256. A legenda vem de getPreMatchVisorCaption (js/commentary.js).
   ========================================================================== */

import { drawArena } from './visor-arena.js';
import { camera, drawBigCrest, drawBigShirt, getLum, isSquareView, PIXEL_SCALE } from './visor-draw.js';
import { css, getTextDots, grain, paintPixels, toRgb } from './visor-ground.js';
import { drawLetters, GOLD, SILVER, splitName } from './visor-letters.js';
import { drawArm, drawPerson } from './visor-people.js';
import { peopleBook } from './visor-sprites.js';

const WIDTH = 512;
const CAPTION_Y = 196;
const INK = '#0b0e1c';

/** Cor chapada para as letras de legenda. */
export const flat = color => new Array(7).fill(color);
export const rect = (ctx, color, x, y, w, h) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

/** Desenha em pixels do canvas. `isFixed` deixa parado na tela o que não segue a câmera das TVs quadradas. */
export function inPixels(ctx, isFixed, draw) {
  ctx.save();
  if (isFixed) ctx.setTransform(1, 0, 0, 1, 0, 0);
  else ctx.scale(1 / PIXEL_SCALE, 1 / PIXEL_SCALE);
  draw(camera.width * PIXEL_SCALE);
  ctx.restore();
}

const layers = new Map();
/** Cenário pintado uma vez só. */
export function getLayer(key, paint) {
  if (!layers.has(key)) {
    if (layers.size > 8) layers.clear();
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = 256;
    paint(canvas.getContext('2d'));
    layers.set(key, canvas);
  }
  return layers.get(key);
}

/** Texto miúdo, um pixel por ponto. */
export function drawSmall(ctx, text, x, y, color) {
  ctx.fillStyle = color;
  getTextDots(text).dots.forEach(([dx, dy]) => ctx.fillRect(Math.round(x) + dx, Math.round(y) + dy, 1, 1));
}

/** Escudo ou camisa, em unidades de cena, no ponto pedido em pixels. */
function drawScaled(ctx, x, y, draw) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(PIXEL_SCALE, PIXEL_SCALE);
  draw();
  ctx.restore();
}

function drawCaption(ctx, { line1, line2 }, accent, background) {
  inPixels(ctx, true, width => {
    rect(ctx, background, 0, CAPTION_Y, width, 60);
    rect(ctx, accent, 0, CAPTION_Y, width, 3);
    rect(ctx, 'rgba(255,255,255,.10)', 0, CAPTION_Y + 3, width, 1);
    const lines = splitName(line2, Math.floor((width - 12) / 12));
    drawLetters(ctx, line1.toUpperCase(), width / 2, CAPTION_Y + (lines.length > 1 ? 7 : 11), lines.length > 1 ? 2 : 3, SILVER);
    lines.forEach((line, i) => drawLetters(ctx, line, width / 2, CAPTION_Y + (lines.length > 1 ? 24 + i * 16 : 39), 2, flat(accent)));
  });
}

/** Faixa do alto com o nome da emissora. */
function drawHeader(ctx, text, tones, colors, logo) {
  inPixels(ctx, true, width => {
    colors.forEach(([color, y, h]) => rect(ctx, color, 0, y, width, h));
    drawLetters(ctx, text, width / 2 + (logo ? 14 : 0), 7, 2, tones);
    logo?.(width / 2 - text.length * 6 - 10);
  });
}

/** Marca da Rede Blob: quadrado, tela e botão. */
export function drawBlobMark(ctx, x, y) {
  rect(ctx, '#0b1a44', x - 1, y - 1, 20, 20);
  rect(ctx, '#f8fafc', x, y, 18, 18);
  rect(ctx, '#c7d2e6', x, y + 16, 18, 2);
  rect(ctx, '#38bdf8', x + 3, y + 3, 12, 12);
  rect(ctx, '#7dd3fc', x + 3, y + 3, 12, 3);
  rect(ctx, '#facc15', x + 7, y + 7, 5, 5);
  rect(ctx, '#fef08a', x + 7, y + 7, 3, 2);
}

/* ==========================================================================
   REDE BLOB: estúdio de vidro no alto do estádio, com telão e bancada
   ========================================================================== */
/** Largura das paredes que fecham as pontas do estúdio. */
const WALL = 30;
const SCREEN = { x: 178, y: 38, w: 156, h: 96 };

function paintBlobStudio(ctx, { home, away }) {
  ctx.clearRect(0, 0, WIDTH, 256);
  // Colunas de metal e reflexos no vidro
  for (let i = 1; i < 4; i++) {
    const x = i * 126 + 4;
    [['#0c1a40', 0, 10], ['#2b4a94', 1, 8], ['#5c84d6', 2, 2], ['#1b3270', 7, 2]].forEach(([color, dx, w]) => rect(ctx, color, x - 5 + dx, 28, w, 150));
  }
  for (let y = 28; y < 170; y++) {
    for (const from of [60, 82, 420]) rect(ctx, 'rgba(255,255,255,.10)', from - (y - 28) * 0.5, y, from === 82 ? 6 : 15, 1);
  }
  // Mureta sob as janelas: é nela que as colunas se apoiam
  rect(ctx, '#0c1a40', 0, 171, WIDTH, 25);
  rect(ctx, '#7ea2ea', 0, 172, WIDTH, 2);
  rect(ctx, '#3a5cae', 0, 174, WIDTH, 3);
  rect(ctx, '#1b3270', 0, 178, WIDTH, 18);
  for (let x = 28; x < WIDTH - 28; x += 38) rect(ctx, '#14265a', x, 181, 34, 12);
  // Paredes das pontas: fecham a cabine onde as janelas começam
  for (const isRight of [false, true]) {
    const side = (color, x, y, w, h) => rect(ctx, color, isRight ? WIDTH - x - w : x, y, w, h);
    side('#1b3270', 0, 28, WALL, 168);
    side('#243f88', 0, 28, WALL - 8, 168);
    for (const y of [40, 92, 144]) {
      side('#14265a', 3, y, WALL - 14, 44);
      side('#2f4f9e', 4, y + 1, WALL - 16, 42);
      side('#4468ba', 4, y + 1, WALL - 16, 1);
    }
    // Batente da primeira janela, do teto ao rodapé
    side('#0c1a40', WALL - 8, 28, 10, 168);
    side('#2b4a94', WALL - 7, 28, 8, 168);
    side('#5c84d6', WALL - 6, 28, 2, 168);
    side('#0c1a40', 0, 191, WALL + 2, 5);
    side('#3a5cae', 0, 191, WALL + 2, 1);
  }
  // Teto com calhas de luz
  rect(ctx, '#0c1a40', 0, 28, WIDTH, 5);
  for (let x = 20; x < WIDTH; x += 72) rect(ctx, '#dbeafe', x, 29, 40, 2);

  // Telão
  const { x, y, w, h } = SCREEN;
  rect(ctx, '#05070f', x - 6, y - 4, w + 12, h + 10);
  rect(ctx, '#39456b', x - 5, y - 3, w + 10, h + 8);
  rect(ctx, '#141b33', x - 3, y - 1, w + 6, h + 4);
  [[home, x], [away, x + w / 2]].forEach(([team, left], n) => {
    const main = toRgb(team.shirt);
    for (let row = 0; row < h; row += 2) {
      const q = row / h;
      // Camisa escura pede fundo claro
      const base = getLum(team.shirt) < 60 ? [104, 126, 178] : [16, 30, 74];
      ctx.fillStyle = css(base.map((v, i) => v + (main[i] - v) * (0.10 + 0.30 * q)));
      ctx.fillRect(left, y + row, w / 2, 2);
    }
    for (let k = 0; k < 6; k++) rect(ctx, 'rgba(255,255,255,.05)', left + k * 13 + (n ? 4 : 0), y, 6, h);
  });
  rect(ctx, '#0a1330', x + w / 2 - 1, y, 2, h);
  rect(ctx, '#0a1330', x, y + h - 21, w, 21);
  rect(ctx, '#facc15', x, y + h - 22, w, 1);
  drawLetters(ctx, home.abbr, x + w / 4, y + h - 17, 2, SILVER);
  drawLetters(ctx, away.abbr, x + w * 3 / 4, y + h - 17, 2, SILVER);
}

function paintBlobDesk(ctx) {
  ctx.clearRect(0, 0, WIDTH, 256);
  // Tampo, visto um pouco de cima, e a frente com a faixa da emissora
  for (let y = 0; y < 12; y++) rect(ctx, ['#f8fafc', '#e8edf6', '#d5dceb', '#c2cbdf'][Math.floor(y / 3)], 44 - y, 168 + y, WIDTH - 88 + y * 2, 1);
  rect(ctx, '#ffffff', 44, 167, WIDTH - 88, 1);
  rect(ctx, '#6b7899', 32, 180, WIDTH - 64, 1);
  rect(ctx, '#16337f', 32, 181, WIDTH - 64, 16);
  rect(ctx, '#2f5fd0', 32, 181, WIDTH - 64, 2);
  rect(ctx, '#facc15', 32, 186, WIDTH - 64, 3);
  for (let x = 40; x < WIDTH - 40; x += 24) rect(ctx, '#0f2560', x, 190, 14, 6);
  // Sombras das pessoas no tampo
  [104, 408].forEach(x => { for (let y = 0; y < 5; y++) rect(ctx, 'rgba(30,41,80,.28)', x - 50 + y * 3, 168 + y, 100 - y * 6, 1); });
  // Papéis, caneta, tablet e caneca
  const sheet = (x, y) => {
    rect(ctx, '#8c97b4', x + 2, y + 2, 34, 8);
    rect(ctx, '#ffffff', x, y, 34, 8);
    for (let k = 0; k < 3; k++) rect(ctx, '#9aa6c4', x + 3, y + 1 + k * 2, 26 - k * 6, 1);
  };
  sheet(168, 170);
  sheet(188, 172);
  rect(ctx, '#dc2626', 206, 169, 14, 2);
  rect(ctx, '#111827', 292, 166, 40, 11);
  rect(ctx, '#38bdf8', 294, 167, 36, 8);
  rect(ctx, '#bae6fd', 294, 167, 14, 3);
  const mug = (x, color) => {
    rect(ctx, '#1b2440', x - 1, 156, 15, 18);
    rect(ctx, color, x, 157, 13, 16);
    rect(ctx, 'rgba(255,255,255,.5)', x + 1, 158, 3, 13);
    rect(ctx, '#3b1d0e', x + 1, 157, 11, 2);
    rect(ctx, '#1b2440', x + 13, 160, 5, 9);
    rect(ctx, '#d5dceb', x + 14, 162, 2, 5);
  };
  mug(244, '#1d4ed8');
}

/** Vapor do café. */
function drawSteam(ctx, x, y, tick) {
  for (let i = 0; i < 9; i++) {
    const rise = (tick * 0.35 + i * 2.4) % 22;
    rect(ctx, `rgba(255,255,255,${0.42 - rise * 0.018})`, x + Math.sin(rise * 0.4 + i) * 2, y - rise, 2, 2);
  }
}

function drawBlobBooth(ctx, tick, kits, caption) {
  camera.focusX = 128;
  inPixels(ctx, false, () => {
    drawArena(ctx, kits, tick, 24);
    ctx.drawImage(getLayer(`blob|${kits.home.abbr}|${kits.away.abbr}|${kits.home.shirt}|${kits.away.shirt}`, layer => paintBlobStudio(layer, kits)), 0, 0);
    const { x, y, w } = SCREEN;
    [[kits.home, 0.25], [kits.away, 0.75]].forEach(([team, at], i) => {
      const bob = Math.round(Math.sin(tick * 0.08 + i * 2) * 2);
      drawScaled(ctx, x + w * at, y + 11 + bob, () => drawBigShirt(ctx, 0, 0, team));
    });
    // Brilho que atravessa o telão
    const sweep = (tick * 2.2) % 420;
    if (sweep < w + 40) for (let row = 0; row < 74; row += 2) {
      const left = x + sweep - row * 0.5;
      const from = Math.max(x, left);
      const to = Math.min(x + w, left + 14);
      if (to > from) rect(ctx, 'rgba(255,255,255,.16)', from, y + row, to - from, 2);
    }
    const isNarratorTalking = Math.floor(tick / 70) % 2 === 0;
    // Na tela quadrada, os dois chegam mais perto do telão para caber
    const gap = isSquareView() ? 124 : 152;
    drawPerson(ctx, 'narrator', 256 - gap, 132, tick, { turn: isNarratorTalking ? 0 : 1, isTalking: isNarratorTalking, mood: 'calm' });
    drawPerson(ctx, 'pundit', 256 + gap, 132, tick, { turn: isNarratorTalking ? 1 : 0, isTalking: !isNarratorTalking, mood: 'happy' });
    ctx.drawImage(getLayer('blobDesk', paintBlobDesk), 0, 0);
    drawSteam(ctx, 250, 154, tick);
  });
  drawHeader(ctx, 'REDE BLOB ESPORTES', SILVER, [['#1d4ed8', 0, 26], ['#3b74f0', 0, 3], ['#163a9e', 20, 6], ['#facc15', 26, 3]], x => drawBlobMark(ctx, x - 12, 4));
  drawCaption(ctx, caption, '#facc15', '#0a1a3f');
}

/* ==========================================================================
   JOSÉTV: quarto gamer, com telão, chat e luz de neon
   ========================================================================== */
function paintJoseRoom(ctx) {
  rect(ctx, '#170c38', 0, 0, WIDTH, 256);
  // Espuma acústica: cada placa é uma pirâmide baixa
  for (let row = 0; row < 8; row++) {
    for (let i = -1; i < 17; i++) {
      const x = i * 32 + (row & 1) * 16;
      const y = 22 + row * 24;
      const light = grain(i + 3, row) * 0.18;
      [[[60, 34, 120], 0, 0, 31, 23], [[44, 24, 94], 1, 1, 30, 22], [[78, 48, 150], 1, 1, 29, 2], [[70, 42, 138], 1, 1, 2, 21], [[52, 29, 108], 7, 6, 17, 11], [[86, 54, 164], 7, 6, 17, 1]]
        .forEach(([color, dx, dy, w, h]) => rect(ctx, css(color.map(v => v * (0.62 + light))), x + dx, y + dy, w, h));
    }
  }
  // Prateleira com taça, boneco e planta
  rect(ctx, '#0c0620', 236, 74, 122, 5);
  rect(ctx, '#5b3a8c', 236, 73, 122, 2);
  rect(ctx, '#f5b81c', 330, 56, 12, 9);
  rect(ctx, '#fde68a', 332, 57, 2, 7);
  rect(ctx, '#c78a0c', 334, 65, 4, 4);
  rect(ctx, '#7a4a08', 331, 69, 10, 4);
  rect(ctx, '#b45309', 238, 62, 13, 11);
  rect(ctx, '#d97706', 238, 62, 13, 2);
  [[240, 52, 3], [244, 46, 3], [248, 50, 3], [236, 56, 4], [251, 55, 4]].forEach(([x, y, w], i) => rect(ctx, i % 2 ? '#22c55e' : '#16a34a', x, y, w, 63 - y));
  // Moldura do telão
  rect(ctx, '#07030f', 26, 38, 196, 108);
  rect(ctx, '#3a2f5c', 27, 39, 194, 106);
  rect(ctx, '#0b0618', 29, 41, 190, 102);
  rect(ctx, '#1a1230', 108, 146, 32, 8);
  rect(ctx, '#2a2048', 84, 154, 80, 4);
  // Mesa
  rect(ctx, '#4a2f86', 0, 178, 366, 2);
  rect(ctx, '#251548', 0, 180, 366, 20);
}

function paintChair(ctx) {
  ctx.clearRect(0, 0, WIDTH, 256);
  const cx = 292;
  for (let y = 62; y < 200; y++) {
    const q = (y - 62) / 138;
    const half = Math.round(y < 74 ? 26 + (y - 62) * 0.9 : 37 + 10 * Math.sin(Math.min(1, q * 1.6) * Math.PI * 0.5));
    rect(ctx, '#07060f', cx - half - 2, y, half * 2 + 4, 1);
    rect(ctx, '#b91c1c', cx - half, y, half * 2, 1);
    rect(ctx, '#ef4444', cx - half, y, 5, 1);
    rect(ctx, '#7f1414', cx + half - 7, y, 7, 1);
    rect(ctx, '#14131f', cx - half + 13, y, half * 2 - 26, 1);
    rect(ctx, '#2a2838', cx - half + 13, y, 3, 1);
  }
  rect(ctx, '#07060f', cx - 24, 60, 48, 2);
  [-18, 12].forEach(dx => rect(ctx, '#05040a', cx + dx, 74, 7, 14));
}

/** Gente do chat: cor, nome e recado. */
const CHAT = [
  ['#38bdf8', 'BIA', 'VAMOOO'], ['#4ade80', 'ZECA10', 'HOJE TEM'], ['#facc15', 'DUDU', 'KKKKK'], ['#f472b6', 'LU', 'SOLTA O JOGO'],
  ['#fb923c', 'NANDO', 'SALVE JOSE'], ['#a78bfa', 'TIA CIDA', 'CHEGUEI']
];
const CHAT_BOX = { x: 372, y: 34, w: 132, h: 156 };

function drawChat(ctx, tick) {
  const { x, y, w, h } = CHAT_BOX;
  rect(ctx, '#0a0518', x - 2, y - 2, w + 4, h + 4);
  rect(ctx, '#1a0f38', x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y + 15, w, h - 15);
  ctx.clip();
  const pitch = 28;
  const span = pitch * CHAT.length;
  CHAT.forEach(([color, name, text], i) => {
    // O chat sobe aos trancos, um recado de cada vez
    const beat = tick / 34;
    const step = Math.floor(beat) + Math.min(1, (beat % 1) * 5);
    const top = y + h - ((step * pitch + i * pitch) % span) + 2;
    const [r, g, b] = toRgb(color);
    rect(ctx, '#2a1a58', x + 5, top, w - 10, 24);
    rect(ctx, '#3d2a78', x + 5, top, w - 10, 1);
    rect(ctx, color, x + 9, top + 4, 16, 16);
    rect(ctx, css([r, g, b].map(v => v * 0.7)), x + 9, top + 16, 16, 4);
    rect(ctx, INK, x + 13, top + 9, 2, 3);
    rect(ctx, INK, x + 19, top + 9, 2, 3);
    rect(ctx, INK, x + 14, top + 14, 6, 1);
    drawSmall(ctx, name, x + 30, top + 4, color);
    drawSmall(ctx, text, x + 30, top + 14, '#f1f5f9');
  });
  ctx.restore();
  rect(ctx, '#5b21b6', x, y, w, 14);
  rect(ctx, '#8b5cf6', x, y, w, 1);
  drawSmall(ctx, 'CHAT AO VIVO', x + 30, y + 4, '#fde047');
  rect(ctx, Math.floor(tick / 15) % 2 ? '#ef4444' : '#7f1d1d', x + 12, y + 4, 7, 7);
}

const NEON = ['#f472b6', '#c084fc', '#818cf8', '#38bdf8', '#34d399', '#38bdf8', '#818cf8', '#c084fc'];

function drawJoseBooth(ctx, tick, kits, caption) {
  camera.focusX = 98;
  inPixels(ctx, false, () => {
    ctx.drawImage(getLayer('joseRoom', paintJoseRoom), 0, 0);
    // Fita de neon, com a cor correndo, e o clarão dela na parede
    for (let x = 0; x < WIDTH; x += 16) {
      const color = NEON[Math.floor(tick * 0.12 + x / 48) % NEON.length];
      rect(ctx, color, x, 30, 16, 2);
      ctx.globalAlpha = 0.16;
      rect(ctx, color, x, 32, 16, 5);
      ctx.globalAlpha = 0.07;
      rect(ctx, color, x, 37, 16, 10);
      ctx.globalAlpha = 1;
    }
    // Telão: fundo em faixas que andam, escudos e o X
    ctx.save();
    ctx.beginPath();
    ctx.rect(30, 42, 188, 100);
    ctx.clip();
    rect(ctx, '#2e1065', 30, 42, 188, 100);
    for (let row = 0; row < 100; row += 2) for (let k = 0; k < 6; k++) rect(ctx, '#3b1780', 30 + ((k * 48 + tick * 0.7 + row * 0.6) % 288) - 60, 42 + row, 22, 2);
    [[kits.home, 74], [kits.away, 174]].forEach(([team, x], i) => {
      drawScaled(ctx, x, 46 + Math.round(Math.sin(tick * 0.09 + i * Math.PI) * 2), () => drawBigCrest(ctx, 0, 0, team));
      drawLetters(ctx, team.abbr, x, 122, 2, SILVER);
    });
    drawLetters(ctx, 'X', 124, 66 - (Math.floor(tick / 15) % 2), 4, GOLD);
    ctx.restore();

    ctx.drawImage(getLayer('chair', paintChair), 0, 0);
    const isShouting = Math.floor(tick / 50) % 3 === 0;
    drawPerson(ctx, 'jose', 292, 138, tick, { turn: isShouting ? 0 : 1, isTalking: true, mood: isShouting ? 'loud' : 'happy' });
    const beat = (tick / 50) % 3;
    if (beat < 1) {
      // O braço sobe, balança e desce antes de a fala virar
      const lift = Math.min(1, beat * 5, (1 - beat) * 5);
      drawArm(ctx, 'jose', 'joseCheer', lift * (0.75 + 0.25 * Math.sin(tick * 0.5)), 292, 138 + (1 - lift) * 40);
    }
    drawBoomMic(ctx);
    // Teclado iluminado na mesa
    rect(ctx, '#0b0618', 206, 184, 96, 12);
    for (let i = 0; i < 15; i++) for (let row = 0; row < 2; row++) rect(ctx, NEON[Math.floor(tick * 0.1 + i / 2) % NEON.length], 209 + i * 6, 186 + row * 5, 4, 3);
    drawChat(ctx, tick);
  });
  drawHeader(ctx, 'JOSETV AO VIVO', GOLD, [['#6d28d9', 0, 27], ['#9b5cf6', 0, 3], ['#4c1d95', 21, 6]], x => {
    rect(ctx, '#7f1d1d', x - 44, 5, 50, 18);
    rect(ctx, '#dc2626', x - 43, 6, 48, 15);
    if (Math.floor(tick / 15) % 2) rect(ctx, '#ffffff', x - 39, 11, 5, 5);
    drawSmall(ctx, 'LIVE', x - 28, 10, '#ffffff');
  });
  drawCaption(ctx, caption, '#fde047', '#140c29');
}

/** Microfone de braço articulado, na frente do rosto. */
function drawBoomMic(ctx) {
  const rod = (x0, y0, x1, y1) => {
    const steps = Math.hypot(x1 - x0, y1 - y0);
    for (const [color, size, dy] of [['#0b0e1c', 6, 0], ['#64748b', 4, 0], ['#cbd5e1', 1, -1]]) {
      for (let i = 0; i <= steps; i++) rect(ctx, color, x0 + (x1 - x0) * i / steps - size / 2, y0 + (y1 - y0) * i / steps - size / 2 + dy, size, size);
    }
  };
  rod(362, 198, 352, 146);
  rod(352, 146, 322, 136);
  rect(ctx, INK, 347, 141, 10, 10);
  rect(ctx, '#94a3b8', 349, 143, 6, 6);
  rect(ctx, INK, 308, 122, 16, 27);
  rect(ctx, '#475569', 309, 123, 14, 25);
  rect(ctx, '#94a3b8', 310, 124, 3, 22);
  for (let y = 125; y < 138; y += 2) rect(ctx, '#1e293b', 311, y, 11, 1);
  rect(ctx, '#facc15', 309, 139, 14, 2);
}

/* ==========================================================================
   TRANSATLÂNTICA: cabine de madeira, janela para o gramado e mesa de som
   ========================================================================== */
function paintRadioBooth(ctx) {
  ctx.clearRect(0, 0, WIDTH, 256);
  const woods = ['#4a2710', '#653818', '#7c4822', '#96602f'].map(toRgb);
  const plank = (x, y, w, h, isUpright) => {
    paintPixels(ctx, x, y, w, h, (px, py) => {
      const n = isUpright ? grain(px, py >> 4) * 0.6 + grain(px + 40, py >> 2) * 0.4 : grain(px >> 4, py) * 0.6 + grain(px >> 2, py + 40) * 0.4;
      return woods[n < 0.3 ? 0 : n < 0.62 ? 1 : n < 0.86 ? 2 : 3];
    });
  };
  plank(0, 0, WIDTH, 30, false);
  plank(0, 30, 14, 150, true);
  plank(WIDTH - 14, 30, 14, 150, true);
  rect(ctx, '#2a1606', 0, 29, WIDTH, 3);
  rect(ctx, '#b87d44', 0, 27, WIDTH, 1);
  rect(ctx, '#2a1606', 14, 32, 2, 148);
  rect(ctx, '#2a1606', WIDTH - 16, 32, 2, 148);
  for (let y = 32; y < 176; y++) for (const from of [130, 156]) rect(ctx, 'rgba(255,255,255,.09)', from - (y - 32) * 0.55, y, from === 156 ? 5 : 14, 1);
}

const DESK_Y = 172;
function paintMixer(ctx) {
  ctx.clearRect(0, 0, WIDTH, 256);
  rect(ctx, '#c08a4e', 0, DESK_Y, WIDTH, 1);
  rect(ctx, '#7c4822', 0, DESK_Y + 1, WIDTH, 5);
  rect(ctx, '#4a2710', 0, DESK_Y + 6, WIDTH, 20);
  // Mesa de som, com o painel virado para quem opera
  const [x, y, w] = [58, DESK_Y - 10, 232];
  for (let row = 0; row < 32; row++) rect(ctx, row < 2 ? '#a8b4cc' : row < 8 ? '#3a4560' : '#2a3348', x - row * 0.4, y + row, w + row * 0.8, 1);
  for (let i = 0; i < 14; i++) rect(ctx, '#11172a', x + 98 + i * 9, y + 12, 3, 17);
  for (let i = 0; i < 14; i++) {
    rect(ctx, '#0b0f1c', x + 96 + i * 9, y + 4, 6, 6);
    rect(ctx, ['#ef4444', '#facc15', '#38bdf8'][i % 3], x + 97 + i * 9, y + 5, 4, 4);
    rect(ctx, '#ffffff', x + 98 + i * 9, y + 5, 1, 2);
  }
  rect(ctx, '#0b0f1c', x + 6, y + 5, 84, 24);
  rect(ctx, '#19213a', x + 7, y + 6, 82, 22);
}

function drawRadioBooth(ctx, tick, kits, caption) {
  camera.focusX = 164;
  inPixels(ctx, false, () => {
    drawArena(ctx, kits, tick, 30);
    ctx.drawImage(getLayer('radioBooth', paintRadioBooth), 0, 0);
    // Luminoso "no ar"
    const isLit = Math.floor(tick / 16) % 4 !== 0;
    rect(ctx, '#1a0d04', 296, 32, 2, 8);
    rect(ctx, '#1a0d04', 342, 32, 2, 8);
    rect(ctx, '#120a06', 280, 39, 80, 22);
    rect(ctx, isLit ? '#dc2626' : '#5c1212', 282, 41, 76, 18);
    rect(ctx, isLit ? '#f87171' : '#7a1a1a', 282, 41, 76, 2);
    drawLetters(ctx, 'NO AR', 320, 44, 2, flat(isLit ? '#fff7ed' : '#b98080'));

    drawPerson(ctx, 'announcer', 404, 134, tick, { turn: 1, isTalking: true, mood: 'loud' });
    drawArm(ctx, 'announcer', 'announcerArm', 0.5 + 0.5 * Math.sin(tick * 0.2), 404, 134);
    ctx.drawImage(getLayer('mixer', paintMixer), 0, 0);
    // Medidores e controles que se mexem com a voz
    for (let i = 0; i < 13; i++) {
      const level = 2 + Math.floor(Math.abs(Math.sin(tick * 0.27 + i * 0.8) * Math.cos(tick * 0.11 + i)) * 7);
      for (let k = 0; k < level; k++) rect(ctx, k > 6 ? '#ef4444' : k > 4 ? '#facc15' : '#22c55e', 68 + i * 6, DESK_Y + 15 - k * 2.2, 4, 1.6);
    }
    for (let i = 0; i < 14; i++) {
      const y = DESK_Y + 4 + ((i * 5) % 9) + (i === Math.floor(tick / 40) % 14 ? Math.sin(tick * 0.16) * 3 : 0);
      rect(ctx, '#0b0f1c', 153 + i * 9, y, 8, 5);
      rect(ctx, '#d6deee', 154 + i * 9, y, 6, 4);
      rect(ctx, '#64748b', 154 + i * 9, y + 2, 6, 1);
    }
    drawVintageMic(ctx, 344, 118);
  });
  drawHeader(ctx, 'TRANSATLANTICA 100,3', GOLD, []);
  drawCaption(ctx, caption, '#f59e0b', '#1c1208');
}

/** Microfone antigo, de grade cromada, no pedestal da mesa. */
function drawVintageMic(ctx, x, y) {
  rect(ctx, INK, x + 7, y + 30, 6, DESK_Y - y - 30);
  rect(ctx, '#94a3b8', x + 8, y + 30, 2, DESK_Y - y - 30);
  rect(ctx, INK, x - 4, DESK_Y - 5, 28, 7);
  rect(ctx, '#64748b', x - 3, DESK_Y - 4, 26, 4);
  rect(ctx, '#cbd5e1', x - 3, DESK_Y - 4, 26, 1);
  for (let row = 0; row < 30; row++) {
    const half = Math.round(row < 6 ? 5 + row * 0.8 : row > 24 ? 10 - (row - 24) * 0.6 : 10);
    rect(ctx, INK, x + 10 - half - 1, y + row, half * 2 + 2, 1);
    const isBar = row % 5 === 2 && row > 3 && row < 25;
    rect(ctx, isBar ? '#475569' : '#aab6cc', x + 10 - half, y + row, half * 2, 1);
    rect(ctx, isBar ? '#7f8ca6' : '#f8fafc', x + 10 - half + 2, y + row, 4, 1);
    rect(ctx, isBar ? '#1e293b' : '#64748b', x + 10 + half - 4, y + row, 4, 1);
  }
  rect(ctx, '#f59e0b', x + 1, y + 13, 18, 4);
  rect(ctx, '#fde68a', x + 1, y + 13, 18, 1);
}

const BOOTHS = { classico: drawBlobBooth, debochado: drawJoseBooth, radio: drawRadioBooth };

export function drawPreMatchScene(ctx, tick, kits, caption) {
  peopleBook.load();
  (BOOTHS[caption.style] ?? drawBlobBooth)(ctx, tick, kits, caption);
}
