/* ==========================================================================
   VISOR PIXEL-ART: COMEMORAÇÕES (Sprint 16.3 — v1.23.0)
   Vêm depois do gol, só em 1x, e cedem a qualquer lance (js/match-canvas.js).
   ========================================================================== */

import {
  arc, camera, drawPlayer, drawStadiumBackdrop, getSides, INK, LOGICAL_H, LOGICAL_W, LOOKS, mix, noise, part,
  prepareCanvas, pxRect
} from './visor-draw.js';

export const PARTY_MS = { slide: 2200, pile: 2400, dance: 2200, fence: 2300 };

/** Estádio inteiro com as cores de quem marcou. */
function drawPartyStadium(ctx, tick, kits, atk, sponsors) {
  drawStadiumBackdrop(ctx, tick, { ...kits, home: atk, away: atk }, sponsors, { scrollBoards: false, cheer: true });
}

/** Corre, desliza de joelhos e abre os braços perto da bandeirinha. */
function drawKneeSlide(ctx, progress, tick, kits, atk, sponsors) {
  drawPartyStadium(ctx, tick, kits, atk, sponsors);
  pxRect(ctx, 206, 84, 1, 24, '#f8fafc');
  pxRect(ctx, 207, 84, 8, 5, Math.floor(tick / 5) % 2 ? '#facc15' : '#eab308');
  const slide = part(progress, 0.3, 0.75);
  const isSliding = slide > 0;
  const x = isSliding ? mix(108, 184, 1 - (1 - slide) ** 2) : mix(48, 108, part(progress, 0, 0.3));
  if (isSliding) {
    pxRect(ctx, 100, 104, x - 108, 1.5, 'rgba(0,0,0,0.18)');
    for (let i = 0; i < 9; i++) pxRect(ctx, x - 12 - noise(i, 3) * 26, 104 - noise(i, 5) * 7 * (1 - slide), 1.5, 1, '#4ade80');
  }
  const chase = mix(0, 150, part(progress, 0.06, 0.95));
  [{ gap: 0, look: 2, y: 96 }, { gap: 18, look: 3, y: 110 }].forEach(({ gap, look, y }) => {
    drawPlayer(ctx, Math.max(-10, chase - gap), y, atk, { facing: 1, step: tick * 0.45, look, armsUp: progress > 0.9 });
  });
  drawPlayer(ctx, x, 102, atk, { facing: 1, step: tick * 0.5, kneel: isSliding, arms: 'out' });
  camera.focusX = x;
}

/** O time inteiro em cima do artilheiro. O goleiro chega atrasado. */
function drawPileOn(ctx, progress, tick, kits, atk, sponsors) {
  drawPartyStadium(ctx, tick, kits, atk, sponsors);
  const bounce = Math.sin(tick * 0.5) > 0 ? 0.5 : 0;
  drawPlayer(ctx, 128, 106, atk, { dive: 1, look: 0 });
  const jumpers = [
    { fromX: 40, start: 0.06, end: 0.3, x: 124, y: 100, dive: -1, look: 1 },
    { fromX: 214, start: 0.18, end: 0.44, x: 132, y: 94, dive: 1, look: 3 },
    { fromX: 24, start: 0.32, end: 0.6, x: 126, y: 88, dive: -1, look: 2 }
  ];
  for (const { fromX, start, end, x, y, dive, look } of jumpers) {
    const t = part(progress, start, end);
    if (t < 0.55) drawPlayer(ctx, mix(fromX, x, t), 108, atk, { facing: fromX < x ? 1 : -1, step: tick * 0.5, look });
    else drawPlayer(ctx, mix(fromX, x, t), arc(100, y, part(t, 0.55, 1), 10) - bounce, atk, { dive, look });
  }
  drawPlayer(ctx, mix(270, 170, part(progress, 0.5, 0.95)), 110, atk, { isKeeper: true, facing: -1, step: tick * 0.5, armsUp: true, look: 4 });
  camera.focusX = 128;
}

/** Três jogadores no mesmo passo. */
function drawGroupDance(ctx, progress, tick, kits, atk, sponsors) {
  drawPartyStadium(ctx, tick, kits, atk, sponsors);
  const beat = Math.floor(tick / 7) % 4;
  const sway = [-4, 0, 4, 0][beat];
  [{ x: 96, look: 1 }, { x: 128, look: 0 }, { x: 160, look: 3 }].forEach(({ x, look }, i) => {
    drawPlayer(ctx, x + sway, 104 - (beat % 2 ? 2 : 0), atk, {
      facing: beat < 2 ? 1 : -1, step: beat, look, arms: beat % 2 ? 'out' : null, armsUp: beat === 2 && i !== 1
    });
  });
  // Notas musicais
  for (let i = 0; i < 4; i++) {
    const y = 78 - ((tick * 0.7 + i * 18) % 60) * 0.5;
    pxRect(ctx, 78 + i * 34, y, 2.5, 2, '#facc15');
    pxRect(ctx, 80 + i * 34, y - 5, 0.5, 6, '#facc15');
  }
  camera.focusX = 128;
}

/** Torcedor grande, de braços erguidos ou não. */
function drawBigFan(ctx, x, y, color, look, raisesArms, isShouting) {
  pxRect(ctx, x - 7, y + 9, 15, 22, INK);
  pxRect(ctx, x - 6.5, y + 9.5, 14, 22, color);
  pxRect(ctx, x + 4, y + 9.5, 3.5, 22, 'rgba(8,12,28,0.24)');
  if (raisesArms) {
    for (const armX of [x - 10.5, x + 7.5]) {
      pxRect(ctx, armX, y - 2.5, 4, 17, INK);
      pxRect(ctx, armX + 0.5, y - 2, 3, 16, look.skin);
    }
  }
  pxRect(ctx, x - 4, y - 1, 9, 11, INK);
  pxRect(ctx, x - 3.5, y - 0.5, 8, 10, look.skin);
  pxRect(ctx, x - 3.5, y - 0.5, 8, 3, look.hair);
  pxRect(ctx, x - 1.5, y + 4, 1, 1.5, INK);
  pxRect(ctx, x + 2, y + 4, 1, 1.5, INK);
  pxRect(ctx, x - 0.5, y + 6.5, 2, isShouting ? 2 : 1, '#7f1d1d');
}

/** Torcida atrás do alambrado; `beat` (0 ou 1) alterna quem está pulando. */
function drawFenceCrowd(ctx, { shirt, trim }, beat) {
  pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#17223a');
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 12; i++) {
      const n = noise(i, row + 20);
      const isUp = (beat + i + row) % 2 === 1;
      const color = n < 0.6 ? shirt : n < 0.85 ? trim : '#f8fafc';
      drawBigFan(ctx, i * 24 - 10 + (row % 2) * 12, 18 + row * 22 - (isUp ? 2 : 0), color, LOOKS[Math.floor(n * 50) % LOOKS.length], n > 0.35, isUp);
    }
  }
  for (let y = 46; y < 100; y += 6) {
    for (let x = ((y / 6) % 2) * 3; x < LOGICAL_W; x += 6) {
      pxRect(ctx, x, y, 0.5, 3, 'rgba(203,213,225,0.5)');
      pxRect(ctx, x + 0.5, y + 3, 2.5, 0.5, 'rgba(203,213,225,0.35)');
    }
  }
  pxRect(ctx, 0, 45, LOGICAL_W, 1.5, '#cbd5e1');
  pxRect(ctx, 0, 98, LOGICAL_W, 30, '#15803d');
  pxRect(ctx, 0, 98, LOGICAL_W, 1.5, '#0f5f2d');
}

let fenceCrowd = { key: '', frames: [] };

/** Os dois quadros da torcida ficam prontos: refazê-los sempre pesa em computador lento. */
function getFenceCrowd(atk, beat) {
  const key = `${atk.shirt}${atk.trim}`;
  if (fenceCrowd.key !== key) {
    const frames = [0, 1].map(frame => {
      const canvas = document.createElement('canvas');
      drawFenceCrowd(prepareCanvas(canvas), atk, frame);
      return canvas;
    });
    fenceCrowd = { key, frames };
  }
  return fenceCrowd.frames[beat];
}

/** Close no artilheiro diante da torcida. */
function drawFenceRun(ctx, progress, tick, kits, atk) {
  ctx.drawImage(getFenceCrowd(atk, Math.floor(tick / 5) % 2), 0, 0, LOGICAL_W, LOGICAL_H);
  const isThere = progress > 0.35;
  const hop = progress > 0.4 && Math.floor(tick / 6) % 2 ? 2 : 0;
  const x = mix(30, 128, part(progress, 0, 0.35));
  ctx.save();
  ctx.translate(x, 122 - hop);
  ctx.scale(2, 2);
  drawPlayer(ctx, 0, 0, atk, { facing: 1, step: isThere ? 0 : tick * 0.45, arms: isThere ? 'out' : null });
  ctx.restore();
  camera.focusX = x;
}

const PARTIES = { slide: drawKneeSlide, pile: drawPileOn, dance: drawGroupDance, fence: drawFenceRun };

export function drawPartyScene(ctx, progress, tick, kits, v, sponsors) {
  PARTIES[v.take](ctx, progress, tick, kits, getSides(kits, v).atk, sponsors);
}
