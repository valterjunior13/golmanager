/* ==========================================================================
   VISOR PIXEL-ART: DEFESAS, TRAVE E CHUTE PARA FORA (Sprint 16.2 — v1.22.0; campo inclinado na 18.3)
   Cada lance tem mais de uma cena (`take`); quem escolhe é js/commentary.js, junto com a frase.
   Os roteiros ficam em js/visor-chance-plays.js, e quem os desenha é js/visor-stage.js.
   ========================================================================== */

import { drawPlayBanner } from './visor-banners.js';
import { POST_PLAYS, SAVE_PLAYS, WIDE_PLAY } from './visor-chance-plays.js';
import { camera, drawOverlay, getSides, INK, part, PIXEL_SCALE, pxRect, pxText } from './visor-draw.js';
import { toScreen } from './visor-field.js';
import { drawStage, getHitSpot } from './visor-stage.js';

const SAVE_COLOR = '#0284c7';
const POST_COLOR = '#b45309';
const SAVE_TEXTS = { tip: 'NA PONTA DOS DEDOS!', block: 'FECHOU O ANGULO!', catch: 'SEGURA FIRME!' };
const POST_TEXTS = { post: 'NA TRAVE!!', bar: 'NO TRAVESSAO!' };

/** Faíscas no ferro, no ponto e no instante da batida. */
function drawSparks({ ctx, view, t, ball, moment }) {
  const age = t - moment;
  if (age < 0 || age > 7) return;
  const [x, y] = toScreen(view, ball.u, ball.v, ball.h);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4 + 0.3;
    const reach = 4 + age * (i % 2 ? 2.6 : 1.8);
    ctx.fillStyle = i % 2 ? '#facc15' : '#ffffff';
    ctx.fillRect(Math.round(x + Math.cos(angle) * reach), Math.round(y - 4 + Math.sin(angle) * reach), 2, 2);
  }
}

/** Desenha o roteiro. Devolve em que ponto (0 a 1) o lance se decide, ou null antes dele. */
function drawChance(ctx, script, progress, tick, kits, v, sponsors, paintOver) {
  const { atk, def } = getSides(kits, v);
  const isDone = drawStage(ctx, script, progress, tick, camera.width * PIXEL_SCALE, { atk, def, kits, sponsors, isLeft: v.side === 'away' }, paintOver);
  return isDone ? script.hit.t / script.length : null;
}

export function drawSaveScene(ctx, progress, tick, kits, v, sponsors) {
  const hitT = drawChance(ctx, SAVE_PLAYS[v.take] ?? SAVE_PLAYS.fly, progress, tick, kits, v, sponsors);
  if (hitT === null) return;
  const text = SAVE_TEXTS[v.take] ?? `DEFESACA ${getSides(kits, v).def.abbr}!`;
  drawPlayBanner(ctx, v.channel, text, SAVE_COLOR, part(progress, hitT, 1), tick);
}

export function drawPostScene(ctx, progress, tick, kits, v, sponsors) {
  const script = POST_PLAYS[v.take] ?? POST_PLAYS.post;
  // As faíscas ficam onde a bola bateu, não onde ela está
  const hitT = drawChance(ctx, script, progress, tick, kits, v, sponsors, scene => drawSparks({ ...scene, ball: getHitSpot(script, scene.isLeft) }));
  if (hitT === null) return;
  const clearT = script === POST_PLAYS.line ? script.ball.at(-1).t0 / script.length : null;
  const text = clearT === null ? POST_TEXTS[v.take] ?? POST_TEXTS.post : progress < clearT ? 'NA TRAVE...' : 'TIRARAM NA LINHA!';
  drawPlayBanner(ctx, v.channel, text, POST_COLOR, part(progress, hitT, 1), tick);
}

/** Para fora: a bola vai parar na torcida, que devolve. */
export function drawWideScene(ctx, progress, tick, kits, v, sponsors) {
  const hitT = drawChance(ctx, WIDE_PLAY, progress, tick, kits, v, sponsors);
  if (hitT === null) return;
  const isBack = progress >= WIDE_PLAY.fan.to / WIDE_PLAY.length;
  drawOverlay(ctx, 96, 128, 22, () => {
    pxRect(ctx, 76, 22, 104, 15, INK);
    pxText(ctx, isBack ? 'A TORCIDA DEVOLVE' : 'PRA FORA!', 128, 30, '#f8fafc', isBack ? 8 : 9.5, 'center', false);
  });
}
