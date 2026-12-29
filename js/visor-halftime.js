/* ==========================================================================
   VISOR PIXEL-ART: INTERVALO DE CADA EMISSORA (Sprint 16.5 — v1.25.0)
   Duas falas que se revezam até o segundo tempo: a emissora puxa conversa, e alguém do lado do
   clube do jogador responde. Os textos estão em HALFTIME_TALKS (js/broadcast-texts.js).
   ========================================================================== */

import { drawBlobLogo, drawLiveReactions } from './visor-banners.js';
import {
  camera, cleanAscii, drawCrowd, drawOverlay, drawStadiumBackdrop, INK, LOGICAL_H, LOGICAL_W, LOOKS, noise,
  pxRect, pxText
} from './visor-draw.js';
import { drawHandMic, drawLimb, drawPerson } from './visor-people.js';

const ASK_MS = 3600;
const ANSWER_MS = 4200;

/** Tarja do rodapé: quem fala e o que diz. */
function drawSpeech(ctx, speaker, line, { tagColor, tagInk, background, ink }) {
  pxRect(ctx, 0, 104, LOGICAL_W, 24, background);
  pxRect(ctx, 0, 103, LOGICAL_W, 1, tagColor);
  drawOverlay(ctx, 220, 128, 98, () => {
    const width = speaker.length * 4.6 + 10;
    pxRect(ctx, 18, 98, width, 10, tagColor);
    pxText(ctx, speaker, 18 + width / 2, 103.5, tagInk, 7, 'center', false);
    pxText(ctx, cleanAscii(line), 128, 117.5, ink, 9, 'center', false);
  });
}

/** Etiqueta do alto: intervalo e placar, com LIVE ao lado na JoséTV. */
function drawScoreTag(ctx, { home, away }, { hg, ag }, { tagColor }, isLive) {
  const text = `INTERVALO  ${home.abbr} ${hg} x ${ag} ${away.abbr}`;
  const width = text.length * 4.8 + 12;
  const liveWidth = isLive ? 26 : 0;
  const left = 128 - (width + liveWidth) / 2;
  drawOverlay(ctx, width + liveWidth, 128, 3, () => {
    if (isLive) {
      pxRect(ctx, left, 3, liveWidth, 12, '#dc2626');
      pxText(ctx, 'LIVE', left + liveWidth / 2, 9.5, '#ffffff', 7, 'center', false);
    }
    pxRect(ctx, left + liveWidth, 3, width, 12, '#090f1d');
    pxRect(ctx, left + liveWidth, 14, width, 1, tagColor);
    pxText(ctx, text, left + liveWidth + width / 2, 9, '#ffffff', 8, 'center', false);
  });
}

/** Rede Blob: a repórter e o jogador na beira do campo, na frente do painel de patrocinadores. */
function drawBlobHalftime(ctx, tick, kits, { mine, isAsking, sponsors }) {
  drawStadiumBackdrop(ctx, tick, kits, sponsors, { cheer: false });
  pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, 'rgba(6,14,34,0.42)');
  pxRect(ctx, 64, 22, 128, 84, INK);
  pxRect(ctx, 65, 23, 126, 82, '#1d4ed8');
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const x = 70 + col * 25 + (row % 2) * 8;
      const y = 28 + row * 16;
      if (x > 180) continue;
      if ((row + col) % 2) {
        drawBlobLogo(ctx, x, y);
      } else {
        pxRect(ctx, x - 2, y + 2, 15, 6, '#f8fafc');
        pxRect(ctx, x, y + 4, 11, 2, ['#f59e0b', '#dc2626', '#0f766e'][(row * 2 + col) % 3]);
      }
    }
  }
  drawPerson(ctx, 98, 80, tick, {
    look: 1, hair: 'long', hairColor: '#2b1a12', turn: 1, isTalking: isAsking, mood: 'calm',
    outfit: 'suit', colors: ['#1e3a8a', '#f8fafc', '#facc15']
  });
  drawPerson(ctx, 156, 77, tick, { look: 2, hair: 'short', turn: -1, isTalking: !isAsking, mood: 'calm', kit: mine, isSweating: true });
  const [micX, micY] = isAsking ? [116, 74] : [137, 72];
  drawLimb(ctx, 108, 98, micX, micY + 8, 5, '#1e3a8a');
  pxRect(ctx, micX - 2.5, micY + 4, 5, 4, LOOKS[1].skin);
  drawHandMic(ctx, micX, micY, '#1d4ed8');
  camera.focusX = 128;
}

/** Rua do bar no fim da tarde, com o jogo na TV e o varal de lâmpadas. */
function drawBarStreet(ctx, tick) {
  ['#3b2a6b', '#5b3a86', '#8a4a91', '#c2608a', '#f08a6c'].forEach((color, i) => pxRect(ctx, 0, i * 9, LOGICAL_W, 9.5, color));
  for (const [left, top, width] of [[0, 34, 40], [40, 24, 34], [206, 28, 50]]) {
    pxRect(ctx, left, top, width, 80, '#2a1d4f');
    for (let y = top + 5; y < 60; y += 9) {
      for (let x = left + 4; x < left + width - 5; x += 8) pxRect(ctx, x, y, 4, 5, noise(x, y) > 0.45 ? '#fcd34d' : '#1b1236');
    }
  }
  pxRect(ctx, 74, 20, 132, 86, '#7c2d12');
  for (let y = 24; y < 100; y += 5) {
    for (let x = 74 + (y % 2) * 4; x < 204; x += 9) pxRect(ctx, x, y, 8, 0.5, '#5c1f0b');
  }
  pxRect(ctx, 80, 24, 120, 13, INK);
  pxRect(ctx, 81, 25, 118, 11, '#16a34a');
  pxText(ctx, 'BAR DO ZE', 140, 31, '#fef9c3', 9);
  pxRect(ctx, 84, 42, 112, 64, '#facc15');
  pxRect(ctx, 86, 44, 108, 62, '#4a2a12');
  pxRect(ctx, 122, 44, 36, 22, INK);
  pxRect(ctx, 124, 46, 32, 17, '#15803d');
  pxRect(ctx, 139.5, 46, 1, 17, '#dcfce7');
  for (let x = 0; x < LOGICAL_W; x += 12) {
    const y = 14 + Math.sin(x / 41) * 4;
    pxRect(ctx, x, y, 12, 0.5, INK);
    pxRect(ctx, x + 5, y + 0.5, 2, 2.5, (Math.floor(tick / 12) + x / 12) % 3 ? '#fde68a' : '#f59e0b');
  }
  pxRect(ctx, 0, 100, LOGICAL_W, 28, '#4b5563');
}

/** JoséTV: o apresentador e o torcedor na frente do bar, com o espetinho na mão. */
function drawJoseHalftime(ctx, tick, kits, { mine, isAsking }) {
  drawBarStreet(ctx, tick);
  drawPerson(ctx, 92, 82, tick, {
    look: 0, hair: 'cap', capColor: '#dc2626', turn: 1, isTalking: isAsking, mood: 'happy',
    outfit: 'hoodie', colors: ['#7c3aed', '#6d28d9'], headset: '#facc15'
  });
  drawPerson(ctx, 160, 80, tick, { look: 3, hair: 'bald', turn: -1, isTalking: !isAsking, mood: 'loud', kit: mine, hasMustache: true });
  const wag = Math.sin(tick * (isAsking ? 0.1 : 0.45)) * 5;
  drawLimb(ctx, 172, 98, 184, 84 + wag / 2, 5, LOOKS[3].skin);
  drawLimb(ctx, 184, 88 + wag / 2, 190 + wag / 3, 58 + wag, 0.8, '#d6b88a', null);
  ['#92400e', '#b45309', '#7c2d12'].forEach((color, i) => {
    const y = 74 + wag * (0.6 + i * 0.12) - i * 6;
    pxRect(ctx, 185 + i * 1.4, y, 6, 5, INK);
    pxRect(ctx, 185.5 + i * 1.4, y + 0.5, 5, 4, color);
  });
  const micX = isAsking ? 110 : 139;
  drawLimb(ctx, 102, 100, micX, 86, 5, '#7c3aed');
  drawHandMic(ctx, micX, 78, '#7c3aed');
  camera.focusX = 130;
  drawLiveReactions(ctx, tick, isAsking ? 5 : 11);
}

/** Vizinhos de arquibancada: posição e índice de LOOKS. */
const NEIGHBORS = [[62, 52, 2], [198, 54, 3], [32, 62, 1], [228, 64, 4]];

/** Transatlântica: o torcedor na arquibancada, com o radinho colado no ouvido. */
function drawRadioHalftime(ctx, tick, kits, { mine, rival, isAsking }) {
  pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#0b1226');
  drawCrowd(ctx, tick, mine, rival, false, 15);
  ['#1a2540', '#202d4d', '#26355a', '#2c3d66'].forEach((color, i) => {
    pxRect(ctx, 0, 34 + i * 18, LOGICAL_W, 18, color);
    pxRect(ctx, 0, 34 + i * 18, LOGICAL_W, 1, '#475a86');
  });
  NEIGHBORS.forEach(([x, y, look], i) => {
    pxRect(ctx, x - 8, y + 9, 17, 60, INK);
    pxRect(ctx, x - 7.5, y + 9.5, 16, 60, i % 2 ? mine.trim : mine.shirt);
    pxRect(ctx, x - 4.5, y - 1.5, 10, 12, INK);
    pxRect(ctx, x - 4, y - 1, 9, 11, LOOKS[look].skin);
    pxRect(ctx, x - 4, y - 1, 9, 3.5, LOOKS[look].hair);
    pxRect(ctx, x - 1.5, y + 5, 1, 1.5, INK);
    pxRect(ctx, x + 2.5, y + 5, 1, 1.5, INK);
  });
  drawPerson(ctx, 158, 88, tick, { look: 0, hair: 'short', turn: -1, mood: 'happy', kit: mine });
  drawPerson(ctx, 112, 80, tick, {
    look: 4, hair: 'cap', capColor: mine.trim, hairColor: '#cbd5e1', turn: 1, isTalking: !isAsking, isAsleep: isAsking, mood: 'calm',
    kit: mine, hasMustache: true
  });

  // Radinho de pilha, com o ponteiro da estação e as ondas enquanto o locutor fala
  drawLimb(ctx, 100, 100, 95, 76, 5, LOOKS[4].skin);
  pxRect(ctx, 86, 58, 12, 18, INK);
  pxRect(ctx, 86.5, 58.5, 11, 17, '#b91c1c');
  pxRect(ctx, 88, 60, 8, 3, '#fde68a');
  pxRect(ctx, 91 + Math.sin(tick * 0.1) * 2, 60, 0.5, 3, '#dc2626');
  for (let y = 65; y < 74; y += 2) {
    for (let x = 88; x < 96; x += 2) pxRect(ctx, x, y, 1, 1, '#450a0a');
  }
  drawLimb(ctx, 96, 58, 101, 40, 0.8, '#cbd5e1', null);
  pxRect(ctx, 100, 38, 2, 2, '#f8fafc');
  if (isAsking) {
    ['#fde68a', '#fbbf24', '#b45309'].forEach((color, i) => {
      const radius = 5 + i * 5 + ((tick * 0.4) % 5);
      for (let a = -3; a <= 3; a++) pxRect(ctx, 84 - Math.cos(a * 0.22) * radius, 66 + Math.sin(a * 0.22) * radius, 1, 1.5, color);
    });
  }
  camera.focusX = 124;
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
  const { draw, asker, answerer, isLive, colors } = HALFTIME_SHOWS[talk.style];
  const [mine, rival] = side === 'away' ? [kits.away, kits.home] : [kits.home, kits.away];
  const isAsking = elapsed % (ASK_MS + ANSWER_MS) < ASK_MS;
  draw(ctx, tick, kits, { mine, rival, isAsking, sponsors });
  drawScoreTag(ctx, kits, matchState, colors, isLive);
  drawSpeech(ctx, isAsking ? asker : answerer(mine), isAsking ? talk.ask : talk.answer, colors);
}
