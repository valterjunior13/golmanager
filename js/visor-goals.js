/* ==========================================================================
   VISOR PIXEL-ART: GOLS (Sprint 16.3 — v1.23.0; campo inclinado na 18.2)
   O motor diz o tipo do gol. Alguns tipos têm mais de uma cena (`take`), escolhida em
   js/commentary.js junto com a frase. Os roteiros ficam em js/visor-goal-plays.js; quem os desenha é
   js/visor-stage.js; a comemoração fica em js/visor-parties.js.
   ========================================================================== */

import { drawGoalBanner } from './visor-banners.js';
import { camera, getSides, LOGICAL_W, part, PIXEL_SCALE, pxRect } from './visor-draw.js';
import { GOAL_PLAYS } from './visor-goal-plays.js';
import { drawPenaltyStage } from './visor-penalty.js';
import { drawStage } from './visor-stage.js';

/** Confete e o letreiro da emissora. `hitT` é o ponto da cena em que a bola entra. */
function drawGoalFestivity(ctx, progress, hitT, tick, atkKit, v) {
  const confettiColors = [atkKit.shirt, atkKit.trim, '#ffffff'];
  for (let i = 0; i < 24; i++) {
    const x = (i * 19 + tick * 3) % LOGICAL_W;
    const y = (i * 13 + tick * 2) % 90;
    pxRect(ctx, x, y, 3, 2, confettiColors[i % confettiColors.length]);
  }
  drawGoalBanner(ctx, v, atkKit, part(progress, hitT, 1), tick);
}

/** Pênalti no jogo: a câmera atrás do batedor, com o ritmo da cena de gol. O canto muda com o minuto. */
const PENALTY_TIMES = { kickAt: 26, hitAt: 47, length: 84 };
const PENALTY_CORNERS = [['left', 'right'], ['right', 'left'], ['left', 'center'], ['right', 'center']];

function drawPenaltyGoal(ctx, progress, tick, kits, v, sponsors) {
  const { atk } = getSides(kits, v);
  const [targetCorner, keeperDive] = PENALTY_CORNERS[v.min % PENALTY_CORNERS.length];
  const { hitAt, length } = PENALTY_TIMES;
  // Bola baixa ou a meia altura: o letreiro cobre a parte de cima do gol
  const kick = { outcome: 'goal', targetCorner, keeperDive, index: v.min % 2 ? 0 : 2 };
  drawPenaltyStage(ctx, { kick, side: v.side, t: progress * length, times: PENALTY_TIMES }, tick, camera.width * PIXEL_SCALE, kits, sponsors);
  if (progress * length >= hitAt) drawGoalFestivity(ctx, progress, hitAt / length, tick, atk, v);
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
