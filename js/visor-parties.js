/* ==========================================================================
   VISOR PIXEL-ART: COMEMORAÇÕES (Sprint 16.3 — v1.23.0; campo inclinado na 18.4)
   Vêm depois do gol, só em 1x, e cedem a qualquer lance (js/match-canvas.js). Os roteiros ficam em
   js/visor-break-plays.js, e quem os desenha é js/visor-stage.js.
   ========================================================================== */

import { AWAY_PARTY_PLAYS, PARTY_PLAYS } from './visor-break-plays.js';
import { camera, getSides, PIXEL_SCALE } from './visor-draw.js';
import { drawStage } from './visor-stage.js';

export const PARTY_MS = { slide: 2200, pile: 2400, dance: 2200, fence: 2300 };

export function drawPartyScene(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const isLeft = v.side === 'away';
  const script = (isLeft ? AWAY_PARTY_PLAYS : PARTY_PLAYS)[v.take];
  drawStage(ctx, script, progress, tick, camera.width * PIXEL_SCALE, { atk, def, kits, sponsors, isLeft, party: v.side });
}
