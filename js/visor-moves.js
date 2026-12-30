/* ==========================================================================
   VISOR PIXEL-ART: GESTOS E ATORES DOS ROTEIROS (Sprint 18.3)
   O que os roteiros de gol (js/visor-goal-plays.js) e de defesa, trave e chute para fora
   (js/visor-chance-plays.js) têm em comum. Tempo em quadros, 30 por segundo.
   ========================================================================== */

import { GROUND_TILT } from './visor-ground.js';
import { HEAD_AT, KICK_AT } from './visor-stage.js';

export const LEFTWARD = Math.PI;
/** Direção de um ponto a outro do roteiro. */
export function toward([s0, v0], [s1, v1]) {
  return Math.atan2((v1 - v0) / GROUND_TILT, s0 - s1 + v1 - v0);
}
export const kick = (t, from, to) => ({ anim: 'kick', at: t - KICK_AT, len: 16, face: toward(from, to) });
export const cheer = at => ({ anim: 'cheer', at, len: 1, hold: true });
/** Corre de braços erguidos até o fim do percurso e, lá, comemora pulando. */
export const cheerTo = at => ({ ...cheer(at), stops: true, hop: true });
export const lament = (at, face = LEFTWARD) => ({ anim: 'lament', at, len: 1, hold: true, face });

/** Salto da cabeçada, com a mesma gravidade da bola: a testa encontra a bola no alto do pulo. */
const HEAD_SPEED = 0.66;
const JUMP_START = 1.1;
const jump = height => {
  const speed = Math.sqrt(2 * 0.31 * height);
  return t => Math.max(0, speed * (t - JUMP_START) - 0.155 * (t - JUMP_START) ** 2);
};
export const header = (t, face, height = 14) => ({ anim: 'head', at: t - HEAD_AT / HEAD_SPEED, len: 16, speed: HEAD_SPEED, face, lift: jump(height) });
/** Ponto da testa no toque. */
export const FOREHEAD = { reach: 14, h: 58 };

/** Mergulho: impulso, voo, queda e chão. `high` diz se ele sobe. L cai para o lado de cá; R, para o de lá. */
export const dive = (side, at, high = 1) => ({
  anim: `dive${side}`, at, len: 12, hold: true, face: LEFTWARD * 0.875,
  step: t => (t < 8 ? t * 0.75 : t < 19 ? 6 + (t - 8) * 0.27 : Math.min(11.5, 9 + (t - 19) * 0.8)),
  lift: t => {
    if (t < 4) return 0;
    if (t < 8) return (t - 4) * 2.4 * high;
    const fall = Math.min(1, (t - 8) / 11);
    return 9.6 * high + Math.sin(fall * Math.PI) * 6 * high - fall * fall * (14 + 9.6 * high);
  }
});

export const keeper = (path, acts = [], extra = {}) => ({ team: 'def', isKeeper: true, look: 0, number: 1, idle: 'ready', face: LEFTWARD, rest: LEFTWARD, path, acts, ...extra });
export const striker = (path, acts, extra = {}) => ({ team: 'atk', look: 1, number: 9, path, acts, ...extra });
export const mate = (path, acts = [], extra = {}) => ({ team: 'atk', look: 0, number: 11, path, acts, ...extra });
export const marker = (path, acts = [], extra = {}) => ({ team: 'def', look: 2, number: 3, face: LEFTWARD, rest: LEFTWARD, path, acts, ...extra });

/** Depois da queda, o goleiro encolhe, apoia a mão e se levanta. */
export const rise = (side, at) => ({
  anim: `rise${side}`, at, len: 10, speed: 0.72, hold: true, face: LEFTWARD * 0.875,
  lift: t => -14 * Math.max(0, 1 - t / 5.5)
});
