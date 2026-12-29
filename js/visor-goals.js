/* ==========================================================================
   VISOR PIXEL-ART: GOLS (Sprint 16.3 — v1.23.0; campo inclinado na 18.2)
   O motor diz o tipo do gol. Alguns tipos têm mais de uma cena (`take`), escolhida em
   js/commentary.js junto com a frase. Os roteiros ficam em js/visor-goal-plays.js; quem os desenha é
   js/visor-stage.js; a comemoração fica em js/visor-parties.js.
   ========================================================================== */

import { drawGoalBanner } from './visor-banners.js';
import {
  camera, drawBall, drawPlayer, drawSideGoalPost, drawStadiumBackdrop, getSides, LOGICAL_W, part, PIXEL_SCALE, pxRect
} from './visor-draw.js';
import { GOAL_PLAYS } from './visor-goal-plays.js';
import { drawStage } from './visor-stage.js';

/** Confete e o letreiro da emissora. `hitT` é o ponto da cena em que a bola entra. */
function drawGoalFestivity(ctx, progress, hitT, tick, atkKit, v) {
  const confettiColors = [atkKit.shirt, atkKit.trim, '#facc15', '#ffffff'];
  for (let i = 0; i < 24; i++) {
    const x = (i * 19 + tick * 3) % LOGICAL_W;
    const y = (i * 13 + tick * 2) % 90;
    pxRect(ctx, x, y, 3, 2, confettiColors[i % confettiColors.length]);
  }
  drawGoalBanner(ctx, v, atkKit, part(progress, hitT, 1), tick);
}

/** Gol de pênalti no jogo: ainda no desenho antigo, até a entrega 18.5. */
function drawPenaltyGoal(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const hitT = 0.56;
  const scored = progress >= hitT;
  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false, cheer: progress > 0.52 });
  pxRect(ctx, 178, 56, 56, 1, 'rgba(255,255,255,0.65)');
  pxRect(ctx, 178, 116, 56, 1, 'rgba(255,255,255,0.65)');
  pxRect(ctx, 178, 56, 1, 61, 'rgba(255,255,255,0.65)');
  drawSideGoalPost(ctx, 'right');
  pxRect(ctx, 186, 87, 3, 2, '#ffffff');
  const flight = Math.max(0, (progress - 0.28) / (hitT - 0.28));
  const dive = flight > 0.2 ? -1 : 0;
  drawPlayer(ctx, 224, dive ? 92 : 86, def, { isKeeper: true, facing: -1, dive });
  drawPlayer(ctx, 158 + Math.min(1, progress / 0.28) * 26, 88, atk, { facing: 1, step: tick * 0.35, armsUp: scored });
  if (scored) {
    drawBall(ctx, 241, 82 + Math.sin(tick * 0.5) * 3, tick * 0.6, 1);
    if (progress < hitT + 0.15) pxRect(ctx, 234, 62, 18, 42, 'rgba(250, 204, 21, 0.38)');
    drawGoalFestivity(ctx, progress, hitT, tick, atk, v);
    return;
  }
  drawBall(ctx, progress < 0.28 ? 186 : 186 + Math.min(1, flight) * 56, 87 - Math.min(1, flight) * 15, tick * 0.6, 1);
}

export function drawGoalScene(ctx, progress, tick, kits, v, sponsors) {
  const script = GOAL_PLAYS[v.take] ?? GOAL_PLAYS[v.subtype || 'placed'];
  if (!script) {
    drawPenaltyGoal(ctx, progress, tick, kits, v, sponsors);
    return;
  }
  const { atk, def } = getSides(kits, v);
  const isIn = drawStage(ctx, script, progress, tick, camera.width * PIXEL_SCALE, { atk, def, kits, sponsors, isLeft: v.side === 'away' });
  if (isIn) drawGoalFestivity(ctx, progress, script.goal.t / script.length, tick, atk, v);
}
