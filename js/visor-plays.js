/* ==========================================================================
   VISOR PIXEL-ART: LANCES DA PARTIDA (separados de js/match-canvas.js na Sprint 16.1 — v1.21.0)
   Que lance vira cena, jogo corrido, cartões, apito e pênaltis. Os gols ficam em js/visor-goals.js,
   e as defesas, a trave e o chute para fora, em js/visor-chances.js.
   ========================================================================== */

import {
  camera, cleanAscii, DEFAULT_SPONSORS, drawOverlay, getSides, LOGICAL_H, LOGICAL_W, PIXEL_SCALE, pxRect, pxText
} from './visor-draw.js';
import { CARD_AT, CARD_PLAYS, WHISTLE_PLAYS } from './visor-break-plays.js';
import { drawPenaltyStage } from './visor-penalty.js';
import { drawStage } from './visor-stage.js';

/** Duração das cenas de gol que fogem à de sempre. */
const GOAL_TAKE_MS = { one_two: 3000, chip: 2900, corner: 3000, blunder: 3000 };

/** Chances sem gol. `takeMs` traz a duração das cenas que fogem à do lance. */
const CHANCE_SCENES = {
  woodwork: { scene: 'post', priority: 65, durationMs: 2200, takeMs: { line: 2500 } },
  save: { scene: 'save', priority: 62, durationMs: 2100, takeMs: { block: 2300 } },
  wide: { scene: 'wide', priority: 40, durationMs: 1800 }
};

/**
 * Mapeia eventos puros do motor minuto a minuto para vinhetas do visor com
 * prioridade (impede atrasos em 2x/4x — eventos críticos interrompem menores).
 */
export function mapEventToVisorScene(ev) {
  if (!ev || !ev.type) return null;

  if (ev.type === 'goal') {
    return {
      scene: 'goal',
      subtype: ev.kind || 'placed',
      take: ev.take,
      party: ev.party,
      side: ev.side === 'away' ? 'away' : 'home',
      actor: ev.scorer || '',
      min: ev.min || 0,
      priority: 90,
      stopsClock: true,
      durationMs: GOAL_TAKE_MS[ev.take] ?? 2800
    };
  }

  if (ev.type === 'red_card') {
    return {
      scene: 'card',
      subtype: 'red',
      side: ev.side === 'away' ? 'away' : 'home',
      actor: ev.actor || '',
      min: ev.min || 0,
      priority: 85,
      stopsClock: true,
      durationMs: 2500
    };
  }

  if (ev.type === 'chance') {
    const chance = CHANCE_SCENES[ev.kind];
    if (!chance) return null;
    return {
      scene: chance.scene,
      subtype: ev.kind,
      take: ev.take,
      side: ev.side === 'away' ? 'away' : 'home',
      actor: ev.actor || '',
      min: ev.min || 0,
      priority: chance.priority,
      durationMs: chance.takeMs?.[ev.take] ?? chance.durationMs
    };
  }

  if (ev.type === 'yellow_card') {
    return {
      scene: 'card',
      subtype: 'yellow',
      side: ev.side === 'away' ? 'away' : 'home',
      actor: ev.actor || '',
      min: ev.min || 0,
      priority: 55,
      stopsClock: true,
      durationMs: 1900
    };
  }

  if (ev.type === 'fulltime') {
    return {
      scene: 'whistle',
      subtype: 'fulltime',
      side: 'home',
      actor: '',
      min: 90,
      priority: 95,
      durationMs: 3200
    };
  }

  return null;
}

const PENALTY_CLIP_MS = 2200;

/**
 * Cena para rever um lance da lista: { kick } na disputa de pênaltis, ou a vinheta do lance.
 * Devolve null para o que não tem cena própria (dicas, apitos).
 */
export function mapPlayToClip(play) {
  if (play?.type === 'penalty_kick') return { kick: play.kick, durationMs: PENALTY_CLIP_MS };
  const vignette = mapEventToVisorScene(play);
  return vignette && vignette.scene !== 'whistle' ? vignette : null;
}

/* ==========================================================================
   CENAS INDIVIDUAIS DO VISOR DE PARTIDA
   ========================================================================== */
export function drawIdleMatchScene(ctx, tick, kits, matchState, sponsors, openPlay) {
  openPlay.draw(ctx, tick, camera.width * PIXEL_SCALE, kits, matchState, sponsors);

  // Selo discreto de publicidade paródia no canto superior direito a cada ciclo
  const adCycle = tick % 240;
  if (adCycle >= 140 && adCycle <= 230) {
    const list = sponsors && sponsors.length > 0 ? sponsors : DEFAULT_SPONSORS;
    const sp = list[Math.floor(tick / 240) % list.length];
    drawOverlay(ctx, 108, 198, 4, () => {
      pxRect(ctx, 144, 4, 108, 12, 'rgba(5, 10, 20, 0.88)');
      pxRect(ctx, 144, 4, 108, 1, '#facc15');
      pxText(ctx, `OF.: ${cleanAscii(sp.short || sp.brand).slice(0, 14)}`, 198, 10.5, '#fef08a', 6.5, 'center', false);
    });
  }
}

export function drawCardScene(ctx, progress, tick, kits, v, sponsors) {
  const { atk, def } = getSides(kits, v);
  const isRed = v.subtype === 'red';
  // O lugar muda com o minuto, nos dois lados do campo
  const script = CARD_PLAYS[isRed ? 'red' : 'yellow'][(v.min >> 1) % 2];
  drawStage(ctx, script, progress, tick, camera.width * PIXEL_SCALE, { atk, def, kits, sponsors, isLeft: v.min % 2 === 1, card: isRed ? '#ef4444' : '#facc15' });
  if (progress < CARD_AT) return;
  drawOverlay(ctx, 184, 128, 18, () => {
    pxRect(ctx, 36, 18, 184, 26, '#090f1d');
    pxRect(ctx, 38, 20, 180, 22, isRed ? '#b91c1c' : '#a16207');
    pxText(ctx, isRed ? `EXPULSO! (${atk.abbr})` : `AMARELO (${atk.abbr})`, 128, 28, '#ffffff', 8.5, 'center');
    if (v.actor) pxText(ctx, cleanAscii(v.actor), 128, 38, '#fef08a', 7, 'center');
  });
}

export function drawWhistleScene(ctx, progress, tick, kits, matchState, sponsors) {
  const { hg, ag } = matchState;
  const isDraw = hg === ag;
  const winner = ag > hg ? 'away' : 'home';
  const { atk, def } = getSides(kits, { side: winner });
  drawStage(ctx, WHISTLE_PLAYS[isDraw ? 'draw' : 'win'], progress, tick, camera.width * PIXEL_SCALE, {
    atk, def, kits, sponsors, isLeft: false, party: isDraw ? null : winner
  });

  drawOverlay(ctx, 192, 128, 22, () => {
    pxRect(ctx, 32, 22, 192, 42, '#090f1d');
    pxRect(ctx, 34, 24, 188, 38, '#065f46');
    pxRect(ctx, 34, 24, 188, 2, '#facc15');
    pxRect(ctx, 34, 60, 188, 2, '#facc15');
    pxText(ctx, 'FIM DE JOGO!', 128, 36, '#facc15', 10, 'center');
    pxText(ctx, `${kits.home.abbr} ${matchState.hg} x ${matchState.ag} ${kits.away.abbr}`, 128, 51, '#ffffff', 9.5, 'center');
  });
}

/* ==========================================================================
   DISPUTA DE PÊNALTIS COBRANÇA A COBRANÇA (CÂMERA CLÁSSICA ATRÁS DO BATEDOR)
   ========================================================================== */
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
