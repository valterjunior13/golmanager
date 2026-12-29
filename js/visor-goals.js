/* ==========================================================================
   VISOR PIXEL-ART: GOLS (Sprint 16.3 — v1.23.0)
   O motor diz o tipo do gol. Alguns tipos têm mais de uma cena (`take`), escolhida em
   js/commentary.js junto com a frase; a comemoração fica em js/visor-parties.js.
   ========================================================================== */

import {
  arc, camera, cleanAscii, drawBall, drawBoxEnd, drawOverlay, drawPlayer, drawSideGoalPost, drawStadiumBackdrop, getLum,
  getSides, LOGICAL_W, mix, part, pxRect, pxText
} from './visor-draw.js';

/** Clarão na rede, confete e letreiro do gol. */
function drawGoalBanner(ctx, tick, atkKit, v, isFresh) {
  if (isFresh) {
    pxRect(ctx, 234, 62, 18, 42, 'rgba(250, 204, 21, 0.38)');
  }
  const confettiColors = [atkKit.shirt, atkKit.trim, '#facc15', '#ffffff'];
  for (let i = 0; i < 24; i++) {
    const cx = (i * 19 + tick * 3) % LOGICAL_W;
    const cy = (i * 13 + tick * 2) % 90;
    pxRect(ctx, cx, cy, 3, 2, confettiColors[i % confettiColors.length]);
  }

  const bannerBg = atkKit.shirt;
  const bannerFg = getLum(bannerBg) > 165 ? '#0f172a' : '#ffffff';
  drawOverlay(ctx, 212, 128, 18, () => {
    pxRect(ctx, 22, 18, 212, 30, '#090f1d');
    pxRect(ctx, 24, 20, 208, 26, bannerBg);
    pxRect(ctx, 24, 20, 208, 2, '#facc15');
    pxRect(ctx, 24, 44, 208, 2, '#facc15');
    pxText(ctx, `GOOOOL DO ${atkKit.abbr}!`, 128, 30, bannerFg, 11, 'center', getLum(bannerBg) <= 165);
    const subTxt = v.actor ? `${cleanAscii(v.actor)} ${v.min}'` : `${v.min}'`;
    pxText(ctx, subTxt, 128, 40, '#fef08a', 7.5, 'center');
  });
}

const drawBallInNet = (ctx, tick) => drawBall(ctx, 241, 84 + Math.sin(tick * 0.5) * 3, tick * 0.6);

/** Longe, cabeça, contra-ataque, pênalti, falha e colocado: as cenas de sempre. */
function drawClassicGoal(ctx, progress, tick, kits, v, sponsors) {
  const isHome = v.side === 'home';
  const atkKit = isHome ? kits.home : kits.away;
  const defKit = isHome ? kits.away : kits.home;
  const sub = v.subtype || 'placed';

  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false, cheer: progress > 0.52 });

  // Área do gol na direita (câmera de ataque unificada para máxima clareza)
  pxRect(ctx, 178, 56, 56, 1, 'rgba(255,255,255,0.65)');
  pxRect(ctx, 178, 116, 56, 1, 'rgba(255,255,255,0.65)');
  pxRect(ctx, 178, 56, 1, 61, 'rgba(255,255,255,0.65)');
  drawSideGoalPost(ctx, 'right');

  const hitT = 0.56;
  const pMove = Math.min(1, progress / hitT);
  const scored = progress >= hitT;

  // Trajetória específica por tipo de gol
  let strikerX = 110 + pMove * 64;
  let strikerY = 92;
  let ballX = strikerX + 8;
  let ballY = strikerY - 2;
  let keeperDive = 0;

  if (sub === 'long_shot') {
    strikerX = 68 + Math.min(1, pMove * 2) * 18;
    strikerY = 94;
    const bT = Math.max(0, (progress - 0.16) / (hitT - 0.16));
    ballX = 88 + Math.min(1, bT) * 154;
    ballY = 92 - Math.sin(Math.min(1, bT) * Math.PI) * 26 - Math.min(1, bT) * 14;
    if (bT > 0.15 && !scored) {
      pxRect(ctx, ballX - 18, ballY - 1, 14, 2, '#f97316');
      pxRect(ctx, ballX - 10, ballY, 8, 2, '#facc15');
    }
    keeperDive = bT > 0.45 ? 1 : 0;
  } else if (sub === 'header') {
    const crossT = Math.min(1, progress / 0.34);
    const jumpOff = progress > 0.25 && progress < 0.58 ? -12 : 0;
    strikerX = 188;
    strikerY = 88 + jumpOff;
    drawPlayer(ctx, 128, 114, atkKit, { facing: 1, step: tick * 0.2, look: 3 });
    if (progress < 0.34) {
      ballX = 132 + crossT * 58;
      ballY = 110 - Math.sin(crossT * Math.PI) * 44 - crossT * 34;
    } else {
      const hT = Math.min(1, (progress - 0.34) / (hitT - 0.34));
      ballX = 190 + hT * 52;
      ballY = 74 + hT * 18;
    }
    keeperDive = progress > 0.4 ? -1 : 0;
  } else if (sub === 'counter') {
    strikerX = 42 + pMove * 140;
    strikerY = 88;
    drawPlayer(ctx, Math.max(20, strikerX - 28), 94, defKit, { facing: 1, step: tick * 0.45, look: 3 });
    const sT = Math.max(0, (progress - 0.36) / (hitT - 0.36));
    ballX = progress < 0.36 ? strikerX + 7 : 152 + Math.min(1, sT) * 90;
    ballY = 88 - Math.min(1, sT) * 12;
    keeperDive = sT > 0.35 ? 1 : 0;
  } else if (sub === 'penalty') {
    pxRect(ctx, 186, 87, 3, 2, '#ffffff');
    strikerX = 158 + Math.min(1, progress / 0.28) * 26;
    strikerY = 88;
    const pT = Math.max(0, (progress - 0.28) / (hitT - 0.28));
    ballX = progress < 0.28 ? 186 : 186 + Math.min(1, pT) * 56;
    ballY = 87 - Math.min(1, pT) * 15;
    keeperDive = pT > 0.2 ? -1 : 0;
  } else if (sub === 'keeper_error') {
    strikerX = 132 + Math.min(1, pMove * 1.4) * 24;
    strikerY = 92;
    const kT = Math.max(0, (progress - 0.2) / (hitT - 0.2));
    ballX = 156 + Math.min(1, kT) * 86;
    ballY = 93;
    keeperDive = 0;
  } else {
    strikerX = 128 + Math.min(1, pMove * 1.3) * 44;
    strikerY = 90;
    const cT = Math.max(0, (progress - 0.26) / (hitT - 0.26));
    ballX = progress < 0.26 ? strikerX + 6 : 166 + Math.min(1, cT) * 76;
    ballY = 90 - Math.min(1, cT) * 16;
    keeperDive = cT > 0.3 ? 1 : 0;
  }

  // Zagueiro + Goleiro + Atacante
  if (sub !== 'penalty') {
    drawPlayer(ctx, 166, 102, defKit, { facing: -1, step: tick * 0.2, look: 1 });
  }
  drawPlayer(ctx, 224, keeperDive !== 0 ? 92 : 86, defKit, { isKeeper: true, facing: -1, dive: keeperDive });
  drawPlayer(ctx, strikerX, strikerY, atkKit, { facing: 1, step: tick * 0.35, armsUp: scored });

  // Bola no fundo da rede após o impacto
  drawBall(ctx, scored ? 241 : ballX, scored ? 82 + Math.sin(tick * 0.5) * 3 : ballY, tick * 0.6, 1);

  if (scored) drawGoalBanner(ctx, tick, atkKit, v, progress < 0.72);
}

/** Tabela: toca, recebe na frente e bate colocado. */
function drawOneTwoGoal(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const hitT = 0.6;
  const scored = progress >= hitT;
  drawBoxEnd(ctx, tick, kits, sponsors, { cheer: scored });
  const run = part(progress, 0, 0.44);
  const x = mix(84, 180, run);
  const y = mix(104, 90, run);
  drawPlayer(ctx, mix(136, 152, run), 70, atk, { facing: 1, step: tick * 0.3, look: 3, armsUp: scored });
  drawPlayer(ctx, mix(128, 150, run), 92, def, { facing: -1, look: 1, step: tick * 0.35 });
  drawPlayer(ctx, 224, 96, def, { isKeeper: true, facing: -1, dive: progress > 0.5 ? 1 : 0 });
  drawPlayer(ctx, x, y, atk, { facing: 1, step: progress < 0.46 ? tick * 0.45 : 0, armsUp: scored });

  if (scored) {
    drawBallInNet(ctx, tick);
    drawGoalBanner(ctx, tick, atk, v, progress < hitT + 0.14);
  } else if (progress < 0.12) {
    drawBall(ctx, x + 7, y - 2, tick * 0.5);
  } else if (progress < 0.24) {
    const t = part(progress, 0.12, 0.24);
    drawBall(ctx, mix(110, 146, t), mix(98, 69, t), tick);
  } else if (progress < 0.42) {
    const t = part(progress, 0.24, 0.42);
    drawBall(ctx, mix(146, 184, t), mix(69, 88, t), tick);
  } else {
    const t = part(progress, 0.44, hitT);
    drawBall(ctx, mix(186, 242, t), mix(88, 76, t), tick);
  }
}

/** Cavadinha: o goleiro sai do gol, e a bola passa por cima dele. */
function drawChipGoal(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const kickT = 0.28;
  const hitT = 0.64;
  const scored = progress >= hitT;
  drawBoxEnd(ctx, tick, kits, sponsors, { cheer: scored });
  const strikerX = mix(116, 168, part(progress, 0, kickT));
  const keeperX = mix(224, 200, part(progress, 0.08, 0.3));
  drawPlayer(ctx, strikerX, 92, atk, { facing: 1, step: progress < kickT ? tick * 0.4 : 0, armsUp: scored });
  drawPlayer(ctx, keeperX, 94, def, { isKeeper: true, facing: -1, step: progress < 0.3 ? tick * 0.4 : 0, armsUp: progress > 0.34 && !scored, kneel: scored });
  drawPlayer(ctx, 146, 108, def, { facing: 1, look: 1, step: tick * 0.4 });

  if (scored) {
    drawBallInNet(ctx, tick);
    drawGoalBanner(ctx, tick, atk, v, progress < hitT + 0.14);
  } else if (progress < kickT) {
    drawBall(ctx, strikerX + 7, 90, tick * 0.5);
  } else {
    const t = part(progress, kickT, hitT);
    drawBall(ctx, mix(175, 242, t), arc(90, 84, t, 38), tick * 0.35);
  }
}

/** Escanteio: cobrança da bandeirinha, salto entre dois zagueiros e cabeçada. */
function drawCornerGoal(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const headT = 0.46;
  const hitT = 0.6;
  const scored = progress >= hitT;
  drawBoxEnd(ctx, tick, kits, sponsors, { cheer: scored });
  pxRect(ctx, 240, 104, 1, 18, '#f8fafc');
  pxRect(ctx, 241, 104, 6, 4, Math.floor(tick / 5) % 2 ? '#ef4444' : '#dc2626');
  const jump = Math.sin(part(progress, 0.28, 0.62) * Math.PI);
  drawPlayer(ctx, 176, 88 - jump * 5, def, { facing: 1, look: 3 });
  drawPlayer(ctx, 224, 90, def, { isKeeper: true, facing: -1, dive: progress > 0.5 ? 1 : 0 });
  drawPlayer(ctx, 206, 92 - jump * 6, def, { facing: -1, look: 1 });
  drawPlayer(ctx, 192, 90 - jump * 15, atk, { facing: 1, armsUp: scored, arms: jump > 0.2 && !scored ? 'out' : null });
  drawPlayer(ctx, 244, 125, atk, { facing: -1, step: progress < 0.1 ? tick * 0.3 : 0, look: 2, armsUp: scored });

  if (scored) {
    drawBallInNet(ctx, tick);
    drawGoalBanner(ctx, tick, atk, v, progress < hitT + 0.14);
    return;
  }
  if (progress < 0.12) {
    drawBall(ctx, 236, 122, 0);
  } else if (progress < headT) {
    const t = part(progress, 0.12, headT);
    drawBall(ctx, mix(236, 197, t), arc(122, 62, t, 26), tick);
  } else {
    const t = part(progress, headT, hitT);
    drawBall(ctx, mix(197, 242, t), mix(62, 92, t), tick);
  }
  camera.focusX = 200;
}

/** Frango: a bola vem devagar e passa entre as pernas do goleiro. */
function drawBlunderGoal(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const hitT = 0.62;
  const scored = progress >= hitT;
  drawBoxEnd(ctx, tick, kits, sponsors, { cheer: scored });
  const keeperArms = scored ? 'head' : progress > 0.3 ? 'out' : null;
  drawPlayer(ctx, 124, 94, atk, { facing: 1, step: progress < 0.1 ? tick * 0.3 : 0, armsUp: scored });
  drawPlayer(ctx, 214, 96, def, { isKeeper: true, facing: progress > 0.54 ? 1 : -1, kneel: scored, arms: keeperArms });

  if (scored) {
    drawBallInNet(ctx, tick);
    drawGoalBanner(ctx, tick, atk, v, progress < hitT + 0.14);
    return;
  }
  const t = part(progress, 0.1, hitT);
  drawBall(ctx, mix(132, 240, t), 94 - Math.abs(Math.sin(t * 9)) * 5 * (1 - t), tick * 0.4);
}

const GOAL_TAKES = { one_two: drawOneTwoGoal, chip: drawChipGoal, corner: drawCornerGoal, blunder: drawBlunderGoal };

export function drawGoalScene(ctx, progress, tick, kits, v, sponsors) {
  (GOAL_TAKES[v.take] ?? drawClassicGoal)(ctx, progress, tick, kits, v, sponsors);
}
