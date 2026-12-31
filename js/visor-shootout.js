/* ==========================================================================
   VISOR PIXEL-ART: DISPUTA DE PÊNALTIS COBRANÇA A COBRANÇA (CÂMERA CLÁSSICA ATRÁS DO BATEDOR)
   ========================================================================== */

import { camera, cleanAscii, drawOverlay, LOGICAL_H, LOGICAL_W, PIXEL_SCALE, pxRect, pxText } from './visor-draw.js';
import { drawPenaltyStage } from './visor-penalty.js';

export const PENALTY_CLIP_MS = 2200;
/** Momentos da cobrança na cena, de 0 a 1: js/main.js toca os sons nos mesmos pontos. */
const KICK_AT = 0.34;
const HIT_AT = 0.62;
const KICK_FRAMES = PENALTY_CLIP_MS * 0.03;
export const KICK_TIMES = { kickAt: KICK_FRAMES * KICK_AT, hitAt: KICK_FRAMES * HIT_AT, length: KICK_FRAMES };

export function drawPenaltyShootoutScene(ctx, tick, kits, penState, sponsors) {
  const width = camera.width * PIXEL_SCALE;
  const { activeKick: kick, progress: p, winner } = penState;
  if (!kick) {
    drawPenaltyStage(ctx, { winner }, tick, width, kits, sponsors);
    // Tela de abertura ou encerramento dos pênaltis
    drawOverlay(ctx, 188, 128, 10, () => {
      pxRect(ctx, 34, 10, 188, 24, '#090f1d');
      pxRect(ctx, 36, 12, 184, 20, '#0f172a');
      pxRect(ctx, 36, 12, 184, 2, '#facc15');
      pxText(ctx, cleanAscii(penState.bannerTitle || 'DISPUTA DE PENALTIS!'), 128, 22, '#facc15', 8.5, 'center');
    });
    return;
  }
  const isHomeKick = kick.side === 'home';
  const kickerKit = isHomeKick ? kits.home : kits.away;
  const keeperKit = isHomeKick ? kits.away : kits.home;
  drawPenaltyStage(ctx, { kick, side: kick.side, t: p * KICK_FRAMES, times: KICK_TIMES }, tick, width, kits, sponsors);
  // Entre duas cobranças, a imagem clareia do preto
  if (p < 0.06) pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, `rgba(0, 0, 0, ${1 - p / 0.06})`);

  // Banner superior com cobrador e resultado
  drawOverlay(ctx, 220, 128, 5, () => {
    pxRect(ctx, 18, 5, 220, 18, 'rgba(5, 10, 20, 0.92)');
    pxRect(ctx, 18, 5, 220, 1, kickerKit.shirt);
    const kickLabel = kick.isSuddenDeath ? `ALT #${kick.round - 5}` : `${kick.round}a COBR.`;
    if (p < HIT_AT) {
      pxText(ctx, `${kickLabel} • ${kickerKit.abbr}: ${cleanAscii(kick.scorer)}`, 128, 14, '#f8fafc', 7.5, 'center', false);
    } else {
      const resMap = {
        goal: { txt: `GOL! ${kickerKit.abbr} (${kick.phAfter}x${kick.paAfter})`, col: '#4ade80' },
        save: { txt: `DEFENDEU ${keeperKit.abbr}! (${kick.phAfter}x${kick.paAfter})`, col: '#38bdf8' },
        post: { txt: `NA TRAVE! (${kick.phAfter}x${kick.paAfter})`, col: '#facc15' },
        miss: { txt: `PARA FORA! (${kick.phAfter}x${kick.paAfter})`, col: '#f43f5e' }
      };
      const r = resMap[kick.outcome] || resMap.goal;
      pxText(ctx, r.txt, 128, 14, r.col, 8, 'center', false);
    }
  });
}
