/* ==========================================================================
   VISOR PIXEL-ART: LETREIROS DE CADA EMISSORA (Sprint 16.4 — v1.24.0)
   Rede Blob: tarja que entra pela esquerda, com o logo. JoséTV: cartela que balança, com reações da
   live. Transatlântica: painel escuro com ondas de som, e o grito de gol que vai esticando.
   ========================================================================== */

import { getBestTextColor } from './crests.js';
import { camera, cleanAscii, drawOverlay, INK, pxRect, pxText } from './visor-draw.js';

/** Quanto da tarja já entrou: ela passa inteira no primeiro sexto do tempo. */
const getSlide = t => Math.max(0, Math.min(1, t * 6));

export function drawBlobLogo(ctx, x, y) {
  pxRect(ctx, x, y, 10, 10, '#f8fafc');
  pxRect(ctx, x + 2, y + 2, 6, 6, '#38bdf8');
  pxRect(ctx, x + 4, y + 4, 2, 2, '#facc15');
}

/** Ondas de som que se abrem para a esquerda (dir -1) ou para a direita (dir 1). */
function drawSoundWaves(ctx, x, y, tick, dir) {
  ['#f59e0b', '#fbbf24', '#fde68a'].forEach((color, i) => {
    const height = 3 + i * 3.5 + (Math.floor(tick / 3) % 3 === i ? 2 : 0);
    pxRect(ctx, x + dir * i * 3.5, y - height / 2, 1.5, height, color);
  });
}

const HEART_ROWS = ['.#.#.', '#####', '#####', '.###.', '..#..'];
const REACTION_COLORS = ['#f43f5e', '#facc15', '#38bdf8', '#f472b6'];

/** Corações da live subindo no canto direito da tela, em qualquer TV. */
export function drawLiveReactions(ctx, tick, amount) {
  const right = camera.x + camera.width;
  for (let i = 0; i < amount; i++) {
    const life = (tick * (0.9 + (i % 3) * 0.25) + i * 23) % 100;
    const x = right - 14 - (i % 4) * 7 + Math.sin(life * 0.12 + i) * 3;
    const size = life > 70 ? 0.5 : 1;
    HEART_ROWS.forEach((row, j) => [...row].forEach((dot, k) => {
      if (dot === '#') pxRect(ctx, x + k * size, 122 - life + j * size, size, size, REACTION_COLORS[i % REACTION_COLORS.length]);
    }));
  }
}

/** Fundo do painel da rádio, com um fio de cor em cima e outro embaixo. */
function drawRadioPanel(ctx, x, y, width, height) {
  pxRect(ctx, x, y, width, height, '#2a1606');
  pxRect(ctx, x, y, width, 1.5, '#f59e0b');
  pxRect(ctx, x, y + height - 1.5, width, 1.5, '#f59e0b');
}

/** Letreiro de defesa e de trave. `t` vai de 0 a 1 desde que ele aparece; `color` é a cor da tarja da Blob. */
export function drawPlayBanner(ctx, channel, text, color, t, tick) {
  if (channel === 'debochado') {
    drawOverlay(ctx, 172, 128, 16, () => {
      const y = 16 + Math.round(Math.sin(tick * 0.35));
      pxRect(ctx, 45, y + 2, 170, 24, '#1a0b33');
      pxRect(ctx, 43, y, 170, 24, '#f8fafc');
      pxRect(ctx, 45, y + 2, 166, 20, '#7c3aed');
      pxText(ctx, text, 128, y + 12.5, '#fde047', 11);
    });
    return;
  }
  if (channel === 'radio') {
    drawOverlay(ctx, 180, 128, 16, () => {
      drawRadioPanel(ctx, 38, 16, 180, 24);
      drawSoundWaves(ctx, 50, 28, tick, -1);
      drawSoundWaves(ctx, 206, 28, tick, 1);
      pxText(ctx, text, 128, 28.5, '#fef3c7', 10.5);
    });
    return;
  }
  drawOverlay(ctx, 176, 128, 18, () => {
    const width = 176 * getSlide(t);
    pxRect(ctx, 40, 18, width, 22, '#090f1d');
    pxRect(ctx, 40, 20, width, 18, color);
    pxRect(ctx, 40, 18, width, 1.5, '#facc15');
    if (width < 176) return;
    drawBlobLogo(ctx, 45, 24);
    pxText(ctx, text, 134, 29.5, '#ffffff', 10.5);
  });
}

/** Letreiro do gol. O nome do autor fica sempre sobre fundo próprio, para se ler com qualquer camisa. */
export function drawGoalBanner(ctx, { channel, actor, min }, { shirt, abbr }, t, tick) {
  const scorer = `${cleanAscii(actor)} ${min}'`.trim();
  if (channel === 'debochado') {
    drawLiveReactions(ctx, tick, 14);
    drawOverlay(ctx, 204, 128, 14, () => {
      const y = 14 - Math.round(Math.abs(Math.sin(tick * 0.28)) * 3);
      pxRect(ctx, 30, y + 3, 200, 34, '#1a0b33');
      pxRect(ctx, 28, y, 200, 34, '#f8fafc');
      pxRect(ctx, 30, y + 2, 196, 19, '#7c3aed');
      pxText(ctx, 'GOL, CHAT!!!', 128, y + 12, '#fde047', 13);
      pxText(ctx, `${scorer}  ${abbr}`, 128, y + 27.5, '#4c1d95', 8.5, 'center', false);
    });
    return;
  }
  if (channel === 'radio') {
    const shout = `G${'O'.repeat(3 + Math.floor(Math.min(1, t * 1.4) * 11))}L`;
    drawOverlay(ctx, 220, 128, 14, () => {
      drawRadioPanel(ctx, 18, 14, 220, 36);
      drawSoundWaves(ctx, 32, 27, tick, -1);
      drawSoundWaves(ctx, 224, 27, tick, 1);
      pxText(ctx, shout, 128, 27, '#fef3c7', 13);
      pxText(ctx, `${scorer}  ${abbr}`, 128, 41, '#fbbf24', 8);
    });
    return;
  }
  drawOverlay(ctx, 212, 128, 16, () => {
    const width = 212 * getSlide(t);
    const ink = getBestTextColor(shirt);
    pxRect(ctx, 22, 16, width, 32, '#090f1d');
    pxRect(ctx, 22, 18, width, 18, shirt);
    pxRect(ctx, 22, 36, width, 10, '#1d4ed8');
    pxRect(ctx, 22, 16, width, 1.5, '#facc15');
    if (width < 212) return;
    drawBlobLogo(ctx, 28, 22);
    pxText(ctx, `GOOOOL DO ${abbr}!`, 134, 27.5, ink, 12, 'center', ink !== INK);
    pxText(ctx, scorer, 128, 41.5, '#ffffff', 8, 'center', false);
  });
}
