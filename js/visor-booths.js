/* ==========================================================================
   VISOR PIXEL-ART: CABINE DO PRÉ-JOGO DE CADA EMISSORA (redesenhada na Sprint 16.4 — v1.24.0)
   A legenda vem de getPreMatchVisorCaption (js/commentary.js).
   ========================================================================== */

import { drawBlobLogo } from './visor-banners.js';
import {
  camera, cleanAscii, drawBigCrest, drawBigShirt, drawCrowd, drawOverlay, drawPlayer, drawStadiumBackdrop, INK,
  LOGICAL_H, LOGICAL_W, LOOKS, noise, pxRect, pxText
} from './visor-draw.js';
import { drawLimb, drawPerson } from './visor-people.js';

function drawCaption(ctx, { line1, line2 }, accent, background) {
  pxRect(ctx, 0, 98, LOGICAL_W, 30, background);
  pxRect(ctx, 0, 98, LOGICAL_W, 1.5, accent);
  drawOverlay(ctx, 236, 128, 104, () => {
    pxText(ctx, cleanAscii(line1), 128, 108, '#ffffff', 10);
    pxText(ctx, cleanAscii(line2), 128, 120, accent, 7.5, 'center', false);
  });
}

function clipTo(ctx, x, y, width, height, draw) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  draw();
  ctx.restore();
}

/** Rede Blob: narrador e comentarista na bancada, com o estádio ao fundo e as camisas no telão. */
function drawBlobBooth(ctx, tick, kits, caption) {
  pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#0b2a6b');
  clipTo(ctx, 0, 12, LOGICAL_W, 60, () => {
    pxRect(ctx, 0, 12, LOGICAL_W, 60, '#0d1832');
    drawCrowd(ctx, tick, kits.home, kits.away, false, 16);
    pxRect(ctx, 0, 34, LOGICAL_W, 60, '#15803d');
    for (let x = 0; x < LOGICAL_W; x += 24) pxRect(ctx, x, 34, 12, 60, '#166534');
    pxRect(ctx, 0, 36, LOGICAL_W, 0.5, '#dcfce7');
  });
  pxRect(ctx, 0, 0, LOGICAL_W, 14, '#1d4ed8');
  pxRect(ctx, 0, 14, LOGICAL_W, 1.5, '#facc15');
  drawOverlay(ctx, 150, 128, 0, () => {
    drawBlobLogo(ctx, 62, 2);
    pxText(ctx, 'REDE BLOB ESPORTES', 134, 7.5, '#ffffff', 8.5);
  });
  [0, 84, 168, 252].forEach(x => {
    pxRect(ctx, x, 15, 4, 60, '#1e3a8a');
    pxRect(ctx, x, 15, 1, 60, '#60a5fa');
  });

  pxRect(ctx, 92, 20, 72, 44, INK);
  [[kits.home, 110.5], [kits.away, 145.5]].forEach(([side, x]) => {
    pxRect(ctx, x - 16.5, 22, 33, 40, '#1e3a5f');
    drawBigShirt(ctx, x, 23, side);
    pxText(ctx, side.abbr, x, 56, '#ffffff', 8, 'center', false);
  });

  const isNarratorTalking = Math.floor(tick / 70) % 2 === 0;
  drawPerson(ctx, 72, 66, tick, {
    look: 0, hair: 'short', hairColor: '#94a3b8', turn: isNarratorTalking ? 0 : 1, isTalking: isNarratorTalking, mood: 'calm',
    outfit: 'suit', colors: ['#1e293b', '#f8fafc', '#dc2626'], headset: '#1d4ed8', hasBoom: true
  });
  drawPerson(ctx, 184, 66, tick, {
    look: 1, hair: 'bald', turn: isNarratorTalking ? -1 : 0, isTalking: !isNarratorTalking, mood: 'happy', hasGlasses: true,
    outfit: 'suit', colors: ['#475569', '#e0f2fe', '#1d4ed8'], headset: '#1d4ed8', hasBoom: true
  });

  // Bancada, com a papelada e a caneca
  pxRect(ctx, 34, 86, 188, 14, INK);
  pxRect(ctx, 35, 87, 186, 13, '#e2e8f0');
  pxRect(ctx, 35, 87, 186, 2, '#ffffff');
  pxRect(ctx, 35, 92, 186, 3, '#1d4ed8');
  pxRect(ctx, 96, 80, 14, 7, '#f8fafc');
  pxRect(ctx, 97, 82, 11, 0.5, '#94a3b8');
  pxRect(ctx, 97, 84, 9, 0.5, '#94a3b8');
  pxRect(ctx, 146, 80, 5, 7, INK);
  pxRect(ctx, 146.5, 80.5, 4, 6, '#f8fafc');
  camera.focusX = 128;
  drawCaption(ctx, caption, '#facc15', '#0a1a3f');
}

/** Mensagens do chat: cor de quem escreve e largura do texto. */
const CHAT = [['#38bdf8', 26], ['#4ade80', 38], ['#facc15', 20], ['#f472b6', 34], ['#fb923c', 28], ['#a78bfa', 40]];

function drawChat(ctx, tick) {
  pxRect(ctx, 184, 18, 68, 78, 'rgba(9,13,26,0.72)');
  CHAT.forEach(([color, width], i) => {
    const y = 96 - ((tick * 0.35 + i * 14) % 84);
    pxRect(ctx, 188, y, 8, 8, color);
    pxRect(ctx, 190, y + 2.5, 1, 1.5, INK);
    pxRect(ctx, 193, y + 2.5, 1, 1.5, INK);
    pxRect(ctx, 190, y + 5, 4, 1, INK);
    pxRect(ctx, 199, y, width + 6, 9, '#312e81');
    pxRect(ctx, 201, y + 2, width, 1.5, '#e0e7ff');
    pxRect(ctx, 201, y + 5, width * 0.6, 1.5, '#a5b4fc');
  });
}

/** JoséTV: quarto gamer, escudo x escudo no telão e o chat correndo à direita. */
function drawJoseBooth(ctx, tick, kits, caption) {
  pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#1b1040');
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 5; j++) pxRect(ctx, i * 22 + (j % 2) * 11, 12 + j * 18, 20, 16, noise(i, j) > 0.5 ? '#221450' : '#1f1249');
  }
  pxRect(ctx, 0, 14, LOGICAL_W, 1.5, ['#f472b6', '#a855f7', '#38bdf8'][Math.floor(tick / 24) % 3]);
  pxRect(ctx, 22, 20, 88, 48, INK);
  pxRect(ctx, 24, 22, 84, 44, '#2e1065');
  [[kits.home, 44], [kits.away, 88]].forEach(([side, x]) => {
    drawBigCrest(ctx, x, 24, side);
    pxText(ctx, side.abbr, x, 62.5, '#ffffff', 7, 'center', false);
  });
  pxText(ctx, 'X', 66, 42, '#fde047', 11);
  pxRect(ctx, 0, 0, LOGICAL_W, 14, '#7c3aed');
  drawOverlay(ctx, 150, 128, 0, () => {
    pxRect(ctx, 58, 2.5, 24, 9, '#dc2626');
    pxText(ctx, 'LIVE', 70, 7.5, '#ffffff', 7, 'center', false);
    pxText(ctx, 'JOSETV AO VIVO', 142, 7.5, '#fde047', 9);
  });

  // Cadeira, apresentador e microfone de braço
  pxRect(ctx, 118, 34, 44, 66, INK);
  pxRect(ctx, 120, 36, 40, 64, '#dc2626');
  pxRect(ctx, 126, 36, 28, 64, '#111827');
  const isShouting = Math.floor(tick / 50) % 3 === 0;
  drawPerson(ctx, 140, 68, tick, {
    look: 0, hair: 'cap', capColor: '#dc2626', turn: isShouting ? 0 : -1, isTalking: true, mood: isShouting ? 'loud' : 'happy',
    outfit: 'hoodie', colors: ['#7c3aed', '#6d28d9'], headset: '#facc15'
  });
  if (isShouting) {
    drawLimb(ctx, 124, 88, 116, 66, 5, '#7c3aed');
    pxRect(ctx, 113, 59, 6, 7, LOOKS[0].skin);
  }
  drawLimb(ctx, 176, 98, 168, 74, 1.5, '#475569');
  drawLimb(ctx, 168, 74, 160, 70, 1.5, '#475569');
  pxRect(ctx, 154, 62, 7, 11, INK);
  pxRect(ctx, 154.5, 62.5, 6, 10, '#334155');
  pxRect(ctx, 155.5, 64, 4, 4, '#94a3b8');
  clipTo(ctx, 184, 18, 68, 78, () => drawChat(ctx, tick));
  camera.focusX = 98;
  drawCaption(ctx, caption, '#fde047', '#140c29');
}

/** Jogadores aquecendo no gramado, vistos da cabine da rádio. */
const WARM_UP = [
  { side: 'home', x: 108, y: 73, look: 2 }, { side: 'home', x: 50, y: 76, look: 0 }, { side: 'away', x: 154, y: 80, look: 3 },
  { side: 'home', x: 80, y: 86, look: 1 }, { side: 'away', x: 130, y: 87, look: 1 }
];

/** Transatlântica: a janela mostra o campo inteiro; o locutor fica no canto, de lado. */
function drawRadioBooth(ctx, tick, kits, caption, sponsors) {
  drawStadiumBackdrop(ctx, tick, kits, sponsors, { cheer: false });
  for (const { side, x, y, look } of WARM_UP) {
    const swing = tick * 0.05 + look;
    drawPlayer(ctx, x + Math.sin(swing) * 10, y, kits[side], { facing: Math.cos(swing) > 0 ? 1 : -1, step: tick * 0.25, look });
  }

  // Moldura de madeira da janela
  const [wood, darkWood] = ['#5b3216', '#2a1606'];
  pxRect(ctx, 0, 0, LOGICAL_W, 14, wood);
  pxRect(ctx, 0, 13, LOGICAL_W, 1.5, darkWood);
  pxRect(ctx, 0, 14, 6, 90, wood);
  pxRect(ctx, 250, 14, 6, 90, wood);
  pxRect(ctx, 6, 14, 1, 90, darkWood);
  pxRect(ctx, 249, 14, 1, 90, darkWood);
  drawOverlay(ctx, 160, 128, 0, () => pxText(ctx, 'TRANSATLANTICA 100,3', 128, 7.5, '#fde68a', 9));
  pxRect(ctx, 170, 18, 26, 9, INK);
  pxRect(ctx, 171, 19, 24, 7, Math.floor(tick / 16) % 2 ? '#dc2626' : '#991b1b');
  pxText(ctx, 'NO AR', 183, 23, '#ffffff', 6, 'center', false);

  drawPerson(ctx, 206, 72, tick, {
    look: 2, hair: 'short', turn: -1, isTalking: true, mood: 'loud', hasMustache: true,
    outfit: 'shirt', colors: ['#fbbf24', '#f8fafc'], headset: '#92400e'
  });
  const wave = Math.sin(tick * 0.2) * 3;
  drawLimb(ctx, 194, 92, 184, 70 + wave, 5, '#fbbf24');
  pxRect(ctx, 181, 63 + wave, 6, 6, LOOKS[2].skin);
  drawLimb(ctx, 176, 100, 186, 76, 1.5, '#94a3b8');
  pxRect(ctx, 186, 66, 7, 9, INK);
  pxRect(ctx, 186.5, 66.5, 6, 8, '#dc2626');

  // Mesa de som, com medidores e botões
  pxRect(ctx, 0, 90, LOGICAL_W, 10, '#3b1f0c');
  pxRect(ctx, 0, 90, LOGICAL_W, 1.5, '#8a5a2b');
  for (let i = 0; i < 12; i++) {
    const height = 1.5 + Math.abs(Math.sin(tick * 0.3 + i * 0.8)) * 5;
    pxRect(ctx, 60 + i * 5, 98 - height, 3.5, height, height > 5 ? '#ef4444' : height > 3.5 ? '#facc15' : '#22c55e');
  }
  for (let i = 0; i < 5; i++) {
    pxRect(ctx, 126 + i * 8, 93, 4, 4, '#cbd5e1');
    pxRect(ctx, 128 + i * 8, 93, 0.5, 2, INK);
  }
  camera.focusX = 164;
  drawCaption(ctx, caption, '#f59e0b', '#1c1208');
}

const BOOTHS = { classico: drawBlobBooth, debochado: drawJoseBooth, radio: drawRadioBooth };

export function drawPreMatchScene(ctx, tick, kits, caption, sponsors) {
  (BOOTHS[caption.style] ?? drawBlobBooth)(ctx, tick, kits, caption, sponsors);
}
