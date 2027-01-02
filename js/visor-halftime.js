/* ==========================================================================
   VISOR PIXEL-ART: INTERVALO DE CADA EMISSORA (refeito na Sprint 18.6)
   Duas falas que se revezam até o segundo tempo: a emissora puxa conversa, e alguém do lado do
   clube do jogador responde. Os textos estão em HALFTIME_TALKS (js/broadcast-texts.js).
   ========================================================================== */

import { drawLiveReactions } from './visor-banners.js';
import { drawBlobMark, drawSmall, flat, getLayer, inPixels, rect } from './visor-booths.js';
import { FULL_HOUSE } from './attendance.js';
import { createCrowd, createFlags, drawFans, getCrowdKey, paintFrontSeats } from './visor-crowd.js';
import { camera, cleanAscii, isFineView } from './visor-draw.js';
import { gradeCanvas } from './visor-finish.js';
import { css, getTextDots, grain, paintPixels, toRgb } from './visor-ground.js';
import { drawLetters, GOLD, splitName } from './visor-letters.js';
import { drawArm, drawPerson } from './visor-people.js';
import { championBook, peopleBook } from './visor-sprites.js';
import { drawFrontOutside } from './visor-stands.js';

const ASK_MS = 3600;
const ANSWER_MS = 4200;
/** Uma volta da conversa. */
export const HALFTIME_MS = ASK_MS + ANSWER_MS;
/** Tempo para o microfone ir de um para o outro. */
const PASS_MS = 320;
const WIDTH = 512;
const SPEECH_Y = 206;
const INK = '#0b0e1c';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Tarja do rodapé: quem fala e o que diz. Nas TVs quadradas, a fala quebra em duas linhas. */
function drawSpeech(ctx, speaker, line, { tagColor, tagInk, background, ink }) {
  inPixels(ctx, true, width => {
    rect(ctx, background, 0, SPEECH_Y, width, 50);
    rect(ctx, tagColor, 0, SPEECH_Y, width, 2);
    const tagW = speaker.length * 12 + 14;
    const left = width === WIDTH ? 26 : 8;
    rect(ctx, INK, left - 2, SPEECH_Y - 15, tagW + 4, 21);
    rect(ctx, tagColor, left, SPEECH_Y - 13, tagW, 19);
    rect(ctx, 'rgba(255,255,255,.35)', left, SPEECH_Y - 13, tagW, 2);
    ctx.fillStyle = tagInk;
    getTextDots(speaker).dots.forEach(([x, y]) => ctx.fillRect(left + 8 + x * 2, SPEECH_Y - 10 + y * 2, 2, 2));
    const lines = splitName(cleanAscii(line), Math.floor((width - 16) / 12));
    lines.forEach((text, i) => drawLetters(ctx, text, width / 2, SPEECH_Y + (lines.length > 1 ? 13 + i * 18 : 20), 2, flat(ink)));
  });
}

/** Etiqueta do alto: intervalo e placar, com LIVE ao lado na JoséTV, se couber. */
function drawScoreTag(ctx, { home, away }, { hg, ag }, { tagColor }, isLive, tick) {
  inPixels(ctx, true, width => {
    const text = `INTERVALO ${home.abbr} ${hg} X ${ag} ${away.abbr}`;
    const textW = text.length * 12 + 12;
    const liveW = isLive && textW + 58 < width ? 54 : 0;
    const left = Math.round((width - textW - liveW) / 2);
    rect(ctx, INK, left - 2, 4, textW + liveW + 4, 24);
    if (liveW) {
      rect(ctx, '#dc2626', left, 6, liveW, 20);
      rect(ctx, '#f87171', left, 6, liveW, 2);
      if (Math.floor(tick / 15) % 2) rect(ctx, '#ffffff', left + 6, 13, 6, 6);
      drawSmall(ctx, 'LIVE', left + 20, 13, '#ffffff');
    }
    rect(ctx, '#131a30', left + liveW, 6, textW, 20);
    rect(ctx, tagColor, left + liveW, 24, textW, 2);
    drawLetters(ctx, text, left + liveW + textW / 2, 9, 2, flat('#ffffff'));
  });
}

/* ==========================================================================
   REDE BLOB: beira do campo, na frente do painel de patrocinadores
   ========================================================================== */
const PANEL = { x: 98, y: 34, w: 316, h: 176 };

function paintSponsorPanel(ctx, sponsors) {
  const { x, y, w, h } = PANEL;
  rect(ctx, '#0a1330', x - 5, y - 5, w + 10, h + 10);
  rect(ctx, '#8fa3cc', x - 4, y - 4, w + 8, 2);
  rect(ctx, '#41517e', x - 4, y - 2, w + 8, h + 6);
  for (let row = 0; row < h; row++) rect(ctx, css([[24, 74, 196], [20, 62, 170]][Math.floor(row / 22) & 1]), x, y + row, w, 1);
  const names = sponsors?.length ? sponsors : [{ short: 'REDE BLOB' }];
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let row = 0; row < 7; row++) {
    for (let i = -1; i < 4; i++) {
      const left = x + 8 + i * 138 + (row & 1) * 69;
      const top = y + 6 + row * 26;
      drawBlobMark(ctx, left, top);
      const sponsor = names[(row * 2 + i + 7) % names.length];
      const text = cleanAscii(sponsor.short || sponsor.brand).slice(0, 15).trim();
      rect(ctx, '#f8fafc', left + 24, top + 2, text.length * 6 + 7, 13);
      rect(ctx, '#b8c4dc', left + 24, top + 14, text.length * 6 + 7, 1);
      drawSmall(ctx, text, left + 28, top + 5, ['#b91c1c', '#1e3a8a', '#0f766e', '#b45309'][(row + i + 4) % 4]);
    }
  }
  ctx.restore();
}

/** Arquibancada de frente, para o fundo. */
const stands = { key: '', stand: null };
function getStand(kits, bottom) {
  const key = camera.density + JSON.stringify([kits.home.kit, kits.away.kit, getCrowdKey(kits), Boolean(kits.isSolo), bottom]);
  if (stands.key !== key) {
    const crowd = createCrowd(kits);
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    rect(ctx, '#0e1022', 0, 0, WIDTH, 256);
    const seats = paintFrontSeats(ctx, WIDTH, bottom, crowd);
    if (isFineView()) gradeCanvas(canvas);
    const poles = [38, 150, 236, 330, 440, 490].map((x, i) => ({ x, y: 70 + (i % 3) * 22, side: crowd.isSolo || x > 200 ? 'home' : 'away' }));
    Object.assign(stands, { key, stand: { canvas, seats, works: crowd.works, drawFlags: createFlags(crowd, kits, [], poles, seats) } });
  }
  return stands.stand;
}
function drawStand(ctx, kits, tick, bottom, shade) {
  const { canvas, seats, drawFlags, works } = getStand(kits, bottom);
  const view = { x: 0, y: 0, width: WIDTH };
  ctx.drawImage(canvas, 0, 0);
  drawFrontOutside(ctx, WIDTH, bottom, tick, works);
  drawFans(ctx, view, tick, seats, null);
  drawFlags(ctx, view, tick, null);
  rect(ctx, `rgba(6,10,28,${shade})`, 0, 0, WIDTH, 256);
}

function drawBlobHalftime(ctx, tick, kits, { mine, isAsking, reach, sponsors }) {
  camera.focusX = 128;
  inPixels(ctx, false, () => {
    drawStand(ctx, kits, tick, 150, 0.32);
    // Placas e grama aos lados do painel
    rect(ctx, '#1b2440', 0, 146, WIDTH, 5);
    rect(ctx, '#e8edf6', 0, 151, WIDTH, 18);
    rect(ctx, '#9aa6c4', 0, 167, WIDTH, 3);
    rect(ctx, '#24862c', 0, 170, WIDTH, 40);
    for (let x = 0; x < WIDTH; x += 3) rect(ctx, x % 2 ? '#2f9836' : '#1d7826', x, 170 + grain(x, 4) * 36, 2, 2);
    ctx.drawImage(getLayer(`panel|${sponsors?.map(s => s.short || s.brand).join()}`, layer => paintSponsorPanel(layer, sponsors)), 0, 0);
    // Clarão da luz da câmera, no meio do painel
    for (let i = 0; i < 5; i++) rect(ctx, 'rgba(255,255,255,.035)', 256 - 130 + i * 22, PANEL.y, 260 - i * 44, PANEL.h);

    drawPerson(ctx, 'reporter', 196, 142, tick, { isTalking: isAsking, mood: 'happy' });
    drawPerson(ctx, 'player', 324, 137, tick, { team: mine, isTalking: !isAsking, mood: 'calm' });
    // Suor: uma gota desce pelo rosto, outra pelo pescoço
    [[302, 88, 0], [330, 116, 40]].forEach(([x, y, delay]) => {
      const fall = ((tick + delay) % 80) / 80;
      rect(ctx, '#e0f2fe', x, y + fall * 18, 2, 3);
      rect(ctx, '#7dd3fc', x, y + fall * 18 + 2, 2, 1);
    });
    drawArm(ctx, 'reporter', 'reporterArm', reach, 196, 142);
  });
}

/* ==========================================================================
   JOSÉTV: rua do bar, no fim da tarde
   ========================================================================== */
const DUSK = ['#2c2058', '#4a2d74', '#743c88', '#a44f8e', '#d3688a', '#f08c78', '#fbb878'].map(toRgb);

function paintStreet(ctx) {
  paintPixels(ctx, 0, 0, WIDTH, 130, (x, y) => DUSK[Math.min(6, Math.floor(y / 118 * 6 + ((x & 1) * 2 + ((x ^ y) & 1)) / 4 * 0.9))]);
  // Prédios ao fundo, com janelas acesas
  [[0, 62, 74], [70, 40, 62], [404, 52, 58], [456, 74, 56]].forEach(([left, top, w], n) => {
    rect(ctx, '#1d1340', left, top, w, 160);
    rect(ctx, '#3b2a6b', left, top, 2, 160);
    rect(ctx, '#3b2a6b', left, top, w, 2);
    for (let y = top + 9; y < 180; y += 15) for (let x = left + 7; x < left + w - 8; x += 13) {
      const isLit = grain(x, y + n) > 0.5;
      rect(ctx, isLit ? '#fcd34d' : '#130b2e', x, y, 7, 9);
      if (isLit) rect(ctx, '#fff3b0', x, y, 7, 2);
    }
  });
  // Bar: tijolo, toldo, porta larga e balcão
  const [left, w] = [118, 292];
  for (let y = 34; y < 200; y += 5) {
    const shift = (y / 5 & 1) * 6;
    rect(ctx, '#4a1a10', left, y, w, 5);
    for (let x = left - 12 + shift; x < left + w; x += 12) {
      const from = Math.max(left, x);
      const to = Math.min(left + w, x + 11);
      if (to > from) rect(ctx, grain(x, y) < 0.3 ? '#8a3a22' : grain(x, y) < 0.7 ? '#9c452a' : '#b05434', from, y, to - from, 4);
    }
  }
  rect(ctx, '#e8d8b8', left - 4, 30, w + 8, 4);
  rect(ctx, '#a08c68', left - 4, 34, w + 8, 2);
  rect(ctx, '#0b2a14', 164, 40, 200, 28);
  rect(ctx, '#15803d', 166, 42, 196, 24);
  rect(ctx, '#22a052', 166, 42, 196, 3);
  rect(ctx, '#fde68a', 168, 44, 192, 1);
  rect(ctx, '#fde68a', 168, 63, 192, 1);
  drawLetters(ctx, 'BAR DO ZE', 264, 47, 2, GOLD);
  // Toldo listrado, em gomos
  for (let i = 0; i < 17; i++) {
    const x = 128 + i * 16;
    const color = i % 2 ? '#f8fafc' : '#dc2626';
    const dark = i % 2 ? '#c3cbe0' : '#991b1b';
    rect(ctx, color, x, 74, 16, 14);
    rect(ctx, dark, x, 74, 16, 2);
    [[0, 16], [1, 14], [2, 12], [4, 8]].forEach(([dx, width], row) => rect(ctx, dark, x + dx, 88 + row, width, 1));
  }
  // Interior quente, com prateleiras de garrafas
  rect(ctx, '#2a1208', 146, 92, 236, 114);
  for (let y = 92; y < 206; y += 2) rect(ctx, css([120 - (y - 92) * 0.5, 66 - (y - 92) * 0.3, 26]), 150, y, 228, 2);
  for (const y of [118, 142]) {
    rect(ctx, '#3b1c0c', 150, y, 228, 3);
    rect(ctx, '#a0662e', 150, y, 228, 1);
    for (let x = 154; x < 374; x += 7) {
      if (x > 218 && x < 306) continue;
      const color = ['#15803d', '#92400e', '#d6deee', '#b45309', '#166534'][Math.floor(grain(x, y) * 5)];
      const h = 9 + Math.floor(grain(x, y + 1) * 5);
      rect(ctx, color, x, y - h, 4, h);
      rect(ctx, color, x + 1, y - h - 4, 2, 4);
      rect(ctx, 'rgba(255,255,255,.5)', x, y - h + 1, 1, h - 3);
    }
  }
  // Calçada de pedras claras e escuras, em ondas
  rect(ctx, '#a8adb8', 0, 184, WIDTH, 2);
  const stones = ['#c9ced8', '#b4bac6', '#3f4552', '#333945'].map(toRgb);
  paintPixels(ctx, 0, 186, WIDTH, 24, (x, y) => {
    const isLight = Math.sin((x & ~1) * 0.06 + Math.floor((y - 186) / 2) * 0.55) > 0;
    return stones[(isLight ? 0 : 2) + (grain(x & ~1, y) < 0.5 ? 0 : 1)];
  });
}

function drawBarTv(ctx, tick) {
  rect(ctx, '#0b0e1c', 222, 96, 84, 50);
  rect(ctx, '#2b3350', 223, 97, 82, 48);
  for (let i = 0; i < 6; i++) rect(ctx, i % 2 ? '#2b9430' : '#22822a', 226 + i * 12.7, 100, 13, 40);
  rect(ctx, '#e4f4d8', 263, 100, 1, 40);
  for (let a = 0; a < 6.3; a += 0.12) rect(ctx, '#e4f4d8', 263 + Math.cos(a) * 12, 120 + Math.sin(a) * 9, 1, 1);
  for (let i = 0; i < 6; i++) {
    const x = 264 + Math.sin(tick * 0.03 + i * 1.2) * 32;
    rect(ctx, i % 2 ? '#facc15' : '#dc2626', x, 106 + i * 5, 2, 3);
  }
  rect(ctx, '#ffffff', 264 + Math.sin(tick * 0.045) * 30, 119 + Math.cos(tick * 0.06) * 12, 2, 2);
  rect(ctx, 'rgba(255,255,255,.12)', 226, 100, 26, 40);
}

/** Varal de lâmpadas, que piscam uma de cada vez. */
function drawBulbs(ctx, tick) {
  for (let x = 0; x < WIDTH; x++) rect(ctx, '#160d2c', x, 26 + Math.abs(Math.sin(x / 82)) * 13, 1, 1);
  for (let i = 0; i < 18; i++) {
    const x = 14 + i * 29;
    const y = 26 + Math.abs(Math.sin(x / 82)) * 13;
    const isBright = (Math.floor(tick / 12) + i) % 3;
    rect(ctx, isBright ? 'rgba(253,230,138,.22)' : 'rgba(245,158,11,.14)', x - 5, y - 1, 12, 13);
    rect(ctx, '#160d2c', x, y, 3, 3);
    rect(ctx, isBright ? '#fde68a' : '#f59e0b', x - 1, y + 3, 5, 5);
    rect(ctx, '#ffffff', x, y + 4, 2, 2);
  }
}

function drawJoseHalftime(ctx, tick, kits, { mine, isAsking, reach }) {
  camera.focusX = 129;
  inPixels(ctx, false, () => {
    ctx.drawImage(getLayer('street', paintStreet), 0, 0);
    drawBarTv(ctx, tick);
    drawBulbs(ctx, tick);
    drawPerson(ctx, 'jose', 192, 144, tick, { turn: 2, isTalking: isAsking, mood: 'happy' });
    drawPerson(ctx, 'fan', 322, 141, tick, { team: mine, isTalking: !isAsking, mood: isAsking ? 'happy' : 'loud' });
    // O espetinho rege a conversa
    drawArm(ctx, 'fan', 'fanArm', 0.5 + 0.5 * Math.sin(tick * (isAsking ? 0.09 : 0.42)), 322, 141, mine);
    drawArm(ctx, 'jose', 'joseArm', reach, 192, 144);
  });
  drawLiveReactions(ctx, tick, isAsking ? 5 : 11);
}

/* ==========================================================================
   TRANSATLÂNTICA: arquibancada, com o radinho no ouvido
   ========================================================================== */
/** Vizinhos de arquibancada, de corpo inteiro, atrás dos dois. */
const NEIGHBORS = [[28, 1, 0.1], [92, 3, 0.5], [356, 4, 0.3], [420, 0, 0.8], [482, 2, 0.6]];

/** Quantos aparecem em cada nível de lotação. */
const NEIGHBOR_COUNT = [1, 2, 3, 4, 5];

function drawNeighbors(ctx, team, tick, count) {
  if (!championBook.getSheet()) return;
  NEIGHBORS.slice(0, count).forEach(([x, look, phase]) => {
    const index = championBook.getFrameIndex('wait', tick * 0.022 + phase, Math.PI / 2);
    championBook.drawBody(ctx, index, x, 206, { sprite: team, look, isKeeper: false });
  });
}

function drawRadioHalftime(ctx, tick, kits, { mine, isAsking }) {
  const level = kits.crowd?.[mine === kits.away ? 'away' : 'home'] ?? FULL_HOUSE;
  camera.focusX = 118;
  championBook.load();
  inPixels(ctx, false, () => {
    drawStand(ctx, { home: mine, away: mine, isSolo: true, crowd: { home: level, away: level }, works: kits.works }, tick, 172, 0.42);
    // Os vizinhos ficam atrás da mureta: só aparecem da cintura para cima
    drawNeighbors(ctx, mine, tick, NEIGHBOR_COUNT[level]);
    [['#aab4d0', 1], ['#7a86a8', 3], ['#4a5576', 34]].reduce((y, [color, h]) => {
      rect(ctx, color, 0, y, WIDTH, h);
      return y + h;
    }, 168);
    for (let x = 6; x < WIDTH; x += 58) rect(ctx, '#39435f', x, 172, 2, 34);
    rect(ctx, 'rgba(6,10,28,.18)', 0, 100, WIDTH, 108);
    drawPerson(ctx, 'neighbor', 304, 152, tick, { team: mine, mood: 'happy' });
    drawPerson(ctx, 'veteran', 214, 140, tick, { team: mine, cap: mine.trim, isTalking: !isAsking, isAsleep: isAsking, mood: 'calm' });
    drawArm(ctx, 'veteran', 'veteranArm', isAsking ? 0.5 + 0.5 * Math.sin(tick * 0.12) : 0.5, 214, 140, null);
    if (isAsking) {
      // Som do radinho: arcos que se abrem para a esquerda
      ['#fef3c7', '#fbbf24', '#d97706'].forEach((color, i) => {
        const radius = 12 + i * 11 + ((tick * 0.8) % 11);
        for (let a = -0.75; a <= 0.75; a += 0.05) rect(ctx, color, 166 - Math.cos(a) * radius, 120 + Math.sin(a) * radius, 2, 2);
      });
    }
  });
}

const HALFTIME_SHOWS = {
  classico: {
    draw: drawBlobHalftime, asker: 'BEIRA DO CAMPO', answerer: ({ abbr }) => `JOGADOR DO ${abbr}`,
    colors: { tagColor: '#facc15', tagInk: INK, background: '#0c1c3a', ink: '#ffffff' }
  },
  debochado: {
    draw: drawJoseHalftime, asker: 'JOSETV NA RUA', answerer: ({ abbr }) => `TORCEDOR DO ${abbr}`, isLive: true,
    colors: { tagColor: '#a855f7', tagInk: '#ffffff', background: '#140c29', ink: '#fde047' }
  },
  radio: {
    draw: drawRadioHalftime, asker: 'TRANSATLANTICA 100,3', answerer: ({ abbr }) => `TORCEDOR DO ${abbr}`,
    colors: { tagColor: '#f59e0b', tagInk: '#2a1606', background: '#1c1208', ink: '#fef3c7' }
  }
};

/** `talk` vem de getHalftimeTalk (js/commentary.js); `side` é o lado do clube do jogador; `elapsed`, o tempo de cena em ms. */
export function drawHalftimeScene(ctx, tick, kits, { talk, side }, elapsed, matchState, sponsors) {
  peopleBook.load();
  const { draw, asker, answerer, isLive, colors } = HALFTIME_SHOWS[talk.style];
  const mine = side === 'away' ? kits.away : kits.home;
  const at = elapsed % HALFTIME_MS;
  const isAsking = at < ASK_MS;
  // O microfone sai um pouco antes de a resposta começar, e volta no fim dela
  const reach = clamp((at - ASK_MS + PASS_MS) / PASS_MS, 0, 1) * clamp((HALFTIME_MS - at) / PASS_MS, 0, 1);
  draw(ctx, tick, kits, { mine, isAsking, reach, sponsors });
  drawScoreTag(ctx, kits, matchState, colors, isLive, tick);
  drawSpeech(ctx, isAsking ? asker : answerer(mine), isAsking ? talk.ask : talk.answer, colors);
}
