/* ==========================================================================
   VISOR PIXEL-ART: DEFESAS, TRAVE E CHUTE PARA FORA (Sprint 16.2 — v1.22.0)
   Cada lance tem mais de uma cena (`take`); quem escolhe é js/commentary.js, junto com a frase.
   ========================================================================== */

import {
  drawBall, drawOverlay, drawPlayer, drawSideGoalPost, drawStadiumBackdrop, INK, LOOKS, pxRect, pxText
} from './visor-draw.js';

const mix = (from, to, t) => from + (to - from) * t;
/** Andamento de um trecho da cena: 0 até `from`, 1 depois de `to`. */
const part = (progress, from, to) => Math.max(0, Math.min(1, (progress - from) / (to - from)));
/** Linha reta com uma barriga para cima: a altura da bola no ar. */
const arc = (from, to, t, height) => mix(from, to, t) - Math.sin(t * Math.PI) * height;

function getSides(kits, { side }) {
  return side === 'away' ? { atk: kits.away, def: kits.home } : { atk: kits.home, def: kits.away };
}

/** Lado direito do campo com a área, e a trave tremendo por `shake` unidades. */
function drawBoxEnd(ctx, tick, kits, sponsors, { cheer = false, shake = 0 } = {}) {
  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false, cheer });
  const line = 'rgba(255,255,255,0.65)';
  pxRect(ctx, 178, 56, 56, 1, line);
  pxRect(ctx, 178, 116, 56, 1, line);
  pxRect(ctx, 178, 56, 1, 61, line);
  drawSideGoalPost(ctx, 'right', shake);
}

function drawSparks(ctx, x, y, tick) {
  const reach = ((Math.floor(tick) % 3) + 2) * 1.6;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    pxRect(ctx, x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, 1.5, 1.5, i % 2 ? '#facc15' : '#ffffff');
  }
}

function drawPanel(ctx, text, color, textColor = '#ffffff') {
  drawOverlay(ctx, 176, 128, 20, () => {
    pxRect(ctx, 40, 20, 176, 24, '#090f1d');
    pxRect(ctx, 42, 22, 172, 20, color);
    pxText(ctx, text, 128, 32, textColor, 9.5, 'center');
  });
}

const SAVE_COLOR = '#0284c7';
const POST_COLOR = '#b45309';
const POST_TEXT = '#fef08a';
const getShake = (progress, from, to, tick) => (progress >= from && progress < to ? (Math.floor(tick) % 2 ? 1.5 : -1.5) : 0);

function drawPostHit(ctx, progress, tick, kits, v, sponsors) {
  const isHome = v.side === 'home';
  const atkKit = isHome ? kits.home : kits.away;
  const defKit = isHome ? kits.away : kits.home;
  const hitT = 0.48;
  const shakeX = progress >= hitT && progress < 0.78 ? ((Math.floor(tick) % 2 === 0) ? 2 : -2) : 0;

  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false });
  drawSideGoalPost(ctx, 'right', shakeX);

  drawPlayer(ctx, 134, 92, atkKit, { facing: 1, step: tick * 0.3 });
  drawPlayer(ctx, 224, 88, defKit, { isKeeper: true, facing: -1, dive: progress > 0.35 ? 1 : 0 });

  let bx;
  let by;
  if (progress < hitT) {
    const t = progress / hitT;
    bx = 142 + t * 90;
    by = 90 - t * 28;
  } else {
    const t = (progress - hitT) / (1 - hitT);
    bx = 232 - t * 44;
    by = 62 + t * 38;
  }
  drawBall(ctx, bx, by, tick * 0.7, 1);

  if (progress >= hitT && progress < 0.74) {
    // Faíscas do impacto metálico na trave
    pxRect(ctx, 228, 56, 4, 4, '#facc15');
    pxRect(ctx, 236, 58, 3, 3, '#ffffff');
    pxRect(ctx, 226, 65, 3, 3, '#f97316');
  }

  if (progress >= hitT) {
    drawOverlay(ctx, 144, 128, 20, () => {
      pxRect(ctx, 56, 20, 144, 24, '#090f1d');
      pxRect(ctx, 58, 22, 140, 20, '#b45309');
      pxText(ctx, 'NA TRAVE!!', 128, 32, '#fef08a', 10.5, 'center');
    });
  }
}

function drawFlyingSave(ctx, progress, tick, kits, v, sponsors) {
  const isHome = v.side === 'home';
  const atkKit = isHome ? kits.home : kits.away;
  const defKit = isHome ? kits.away : kits.home;
  const saveT = 0.46;

  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false });
  drawSideGoalPost(ctx, 'right');

  drawPlayer(ctx, 142, 92, atkKit, { facing: 1, step: tick * 0.25 });

  const keeperY = progress > 0.25 ? 78 : 88;
  drawPlayer(ctx, 222, keeperY, defKit, { isKeeper: true, facing: -1, dive: progress > 0.25 ? 1 : 0 });

  let bx;
  let by;
  if (progress < saveT) {
    const t = progress / saveT;
    bx = 148 + t * 78;
    by = 90 - t * 14;
  } else {
    const t = (progress - saveT) / (1 - saveT);
    bx = 226 - t * 28;
    by = 76 - t * 36;
  }
  drawBall(ctx, bx, by, tick * 0.7, 1);

  if (progress >= saveT) {
    if (progress < 0.68) {
      pxRect(ctx, 224, 71, 8, 8, 'rgba(255,255,255,0.75)');
    }
    drawOverlay(ctx, 160, 128, 20, () => {
      pxRect(ctx, 48, 20, 160, 24, '#090f1d');
      pxRect(ctx, 50, 22, 156, 20, '#0284c7');
      pxText(ctx, `DEFESACA ${defKit.abbr}!`, 128, 32, '#ffffff', 9.5, 'center');
    });
  }
}

/** O goleiro voa e desvia por cima do travessão. */
function drawTipOver(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const hitT = 0.44;
  drawBoxEnd(ctx, tick, kits, sponsors);
  drawPlayer(ctx, 140, 96, atk, { facing: 1, step: progress < 0.14 ? tick * 0.35 : 0, arms: progress > 0.62 ? 'head' : null });
  drawPlayer(ctx, 176, 108, def, { facing: -1, step: tick * 0.2, look: 1 });
  const flight = part(progress, 0.24, hitT);
  const keeperY = mix(mix(92, 72, flight), 98, part(progress, 0.62, 0.8));
  drawPlayer(ctx, 220 + flight * 4, keeperY, def, { isKeeper: true, facing: -1, dive: progress > 0.24 ? 1 : 0 });

  if (progress < hitT) {
    const t = part(progress, 0.12, hitT);
    const x = mix(148, 234, t);
    const y = arc(94, 66, t, 10);
    if (t > 0.1) for (let i = 1; i < 4; i++) pxRect(ctx, x - 4 - i * 5, y + i, 3, 1, 'rgba(255,255,255,0.45)');
    drawBall(ctx, x, y, tick * 0.7);
    return;
  }
  const t = part(progress, hitT, 0.72);
  drawBall(ctx, mix(234, 250, t), arc(66, 46, t, 14), tick * 0.7);
  if (progress < 0.56) drawSparks(ctx, 235, 65, tick);
  drawPanel(ctx, 'NA PONTA DOS DEDOS!', SAVE_COLOR);
}

/** Cara a cara: o goleiro sai do gol, abre os braços e a bola explode nele. */
function drawBlock(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const hitT = 0.5;
  drawBoxEnd(ctx, tick, kits, sponsors);
  const strikerX = mix(104, 178, part(progress, 0, 0.42));
  const rush = part(progress, 0.14, 0.44);
  drawPlayer(ctx, strikerX, 92, atk, { facing: 1, step: progress < 0.44 ? tick * 0.45 : 0, arms: progress > 0.66 ? 'head' : null });
  drawPlayer(ctx, mix(226, 198, rush), 94, def, { isKeeper: true, facing: -1, step: tick * 0.4, arms: rush > 0.7 ? 'out' : null, kneel: rush > 0.95 });
  drawPlayer(ctx, strikerX - 34, 104, def, { facing: 1, step: tick * 0.45, look: 3 });

  if (progress < 0.42) {
    drawBall(ctx, strikerX + 8, 90, tick * 0.5);
  } else if (progress < hitT) {
    drawBall(ctx, mix(186, 193, part(progress, 0.42, hitT)), 90, tick * 0.7);
  } else {
    const t = part(progress, hitT, 1);
    drawBall(ctx, mix(193, 148, t), arc(88, 112, t, 46), tick * 0.7);
    if (progress < 0.6) drawSparks(ctx, 194, 88, tick);
    drawPanel(ctx, 'FECHOU O ANGULO!', SAVE_COLOR);
  }
}

/** Defesa sem susto: a bola fica nas luvas. */
function drawCatch(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const hitT = 0.4;
  drawBoxEnd(ctx, tick, kits, sponsors);
  drawPlayer(ctx, 146, 94, atk, { facing: 1, step: progress < 0.12 ? tick * 0.35 : 0 });
  drawPlayer(ctx, 178, 108, def, { facing: -1, step: tick * 0.18, look: 1 });
  const kneel = progress > 0.52 && progress < 0.82;
  const keeperX = mix(218, 224, part(progress, 0.1, 0.36));
  drawPlayer(ctx, keeperX, 94, def, { isKeeper: true, facing: -1, step: progress < 0.36 ? tick * 0.3 : 0, arms: progress > 0.3 ? 'hold' : null, kneel });

  if (progress < hitT) {
    const t = part(progress, 0.1, hitT);
    drawBall(ctx, mix(152, 219, t), arc(92, 84, t, 9), tick * 0.7);
    return;
  }
  const ballY = kneel ? 89 : 86;
  drawBall(ctx, keeperX - 1, ballY, 0);
  pxRect(ctx, keeperX - 5, ballY, 2, 2.5, '#f8fafc');
  pxRect(ctx, keeperX + 2.5, ballY, 2, 2.5, '#f8fafc');
  drawPanel(ctx, 'SEGURA FIRME!', SAVE_COLOR);
}

/** Chute de longe no travessão, e a bola volta para o campo. */
function drawBarHit(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const hitT = 0.46;
  drawBoxEnd(ctx, tick, kits, sponsors, { shake: getShake(progress, hitT, 0.72, tick) });
  drawPlayer(ctx, 100, 98, atk, { facing: 1, step: progress < 0.12 ? tick * 0.35 : 0, arms: progress > 0.6 ? 'head' : null });
  drawPlayer(ctx, 168, 104, def, { facing: -1, look: 1, step: tick * 0.2 });
  drawPlayer(ctx, 222, mix(94, 84, part(progress, 0.3, hitT)), def, { isKeeper: true, facing: -1, armsUp: progress > 0.3 && progress < 0.6 });

  if (progress < hitT) {
    const t = part(progress, 0.1, hitT);
    const x = mix(108, 236, t);
    const y = arc(96, 58, t, 18);
    if (t > 0.15) {
      pxRect(ctx, x - 16, y, 11, 1.5, '#f97316');
      pxRect(ctx, x - 9, y + 1, 5, 1, '#facc15');
    }
    drawBall(ctx, x, y, tick * 0.8);
    return;
  }
  const t = part(progress, hitT, 0.94);
  drawBall(ctx, mix(236, 184, t), arc(56, 106, t, 34), tick * 0.7);
  if (progress < 0.6) drawSparks(ctx, 236, 59, tick);
  drawPanel(ctx, 'NO TRAVESSAO!', POST_COLOR, POST_TEXT);
}

/** Bate na trave, corre pela linha e o zagueiro tira. */
function drawLineClearance(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const hitT = 0.36;
  const clearT = 0.72;
  drawBoxEnd(ctx, tick, kits, sponsors, { shake: getShake(progress, hitT, 0.5, tick) });
  const isRolling = progress >= hitT && progress < clearT;
  const strikerArms = progress > 0.78 ? 'head' : isRolling ? 'out' : null;
  const slide = part(progress, 0.5, clearT);
  drawPlayer(ctx, 220, 80, def, { isKeeper: true, facing: -1, dive: progress > 0.24 ? 1 : 0 });
  drawPlayer(ctx, 150, 94, atk, { facing: 1, step: progress < 0.1 ? tick * 0.35 : 0, arms: strikerArms });
  drawPlayer(ctx, mix(184, 220, slide), 104, def, { facing: 1, look: 3, step: tick * 0.5, dive: slide > 0.5 ? 1 : 0 });

  if (progress < hitT) {
    const t = part(progress, 0.08, hitT);
    drawBall(ctx, mix(158, 231, t), arc(92, 70, t, 8), tick * 0.8);
    return;
  }
  if (isRolling) {
    const t = part(progress, hitT, clearT);
    drawBall(ctx, 233 + Math.sin(t * 9), mix(70, 101, t * t), tick * 0.6);
    if (progress < 0.48) drawSparks(ctx, 233, 69, tick);
    if (t > 0.45) pxText(ctx, '?', 224, 68, '#facc15', 12);
  } else {
    const t = part(progress, clearT, 1);
    drawBall(ctx, mix(233, 150, t), arc(101, 96, t, 46), tick);
  }
  drawPanel(ctx, isRolling ? 'NA TRAVE...' : 'TIRARAM NA LINHA!', POST_COLOR, POST_TEXT);
}

/** Para fora: a bola vai parar na torcida, que devolve. */
export function drawWideScene(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const outT = 0.5;
  const returnT = 0.8;
  const fan = { x: 214, y: 25, look: LOOKS[2] };
  drawBoxEnd(ctx, tick, kits, sponsors);
  drawPlayer(ctx, 142, 96, atk, { facing: 1, step: progress < 0.14 ? tick * 0.35 : 0, arms: progress > outT ? 'head' : null });
  drawPlayer(ctx, 222, 94, def, { isKeeper: true, facing: -1 });

  if (progress < outT) {
    const t = part(progress, 0.12, outT);
    drawBall(ctx, mix(150, fan.x, t), arc(94, fan.y, t, 6), tick * 0.8);
    return;
  }
  pxRect(ctx, fan.x - 3, fan.y + 2, 6, 7, atk.shirt);
  [-4, 3].forEach(dx => pxRect(ctx, fan.x + dx, fan.y - 4, 1, 7, fan.look.skin));
  pxRect(ctx, fan.x - 1.5, fan.y - 1, 3, 3, fan.look.skin);
  pxRect(ctx, fan.x - 1.5, fan.y - 1.5, 3, 1, fan.look.hair);
  const back = part(progress, returnT, 1);
  drawBall(ctx, mix(fan.x, 176, back), arc(fan.y - 6, 104, back, 10), back > 0 ? tick : 0);
  drawOverlay(ctx, 96, 128, 54, () => {
    pxRect(ctx, 76, 54, 104, 15, INK);
    pxText(ctx, progress < returnT ? 'PRA FORA!' : 'A TORCIDA DEVOLVE', 128, 62, '#f8fafc', progress < returnT ? 9.5 : 8, 'center', false);
  });
}

const SAVE_TAKES = { fly: drawFlyingSave, tip: drawTipOver, block: drawBlock, catch: drawCatch };
const POST_TAKES = { post: drawPostHit, bar: drawBarHit, line: drawLineClearance };

export function drawSaveScene(ctx, progress, tick, kits, v, sponsors) {
  (SAVE_TAKES[v.take] ?? drawFlyingSave)(ctx, progress, tick, kits, v, sponsors);
}

export function drawPostScene(ctx, progress, tick, kits, v, sponsors) {
  (POST_TAKES[v.take] ?? drawPostHit)(ctx, progress, tick, kits, v, sponsors);
}
