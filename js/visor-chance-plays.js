/* ==========================================================================
   VISOR PIXEL-ART: ROTEIROS DE DEFESA, TRAVE E CHUTE PARA FORA (Sprint 18.3)
   Mesmas medidas de js/visor-goal-plays.js: [quadro, s, v], com o ataque para a direita. `hit` é o toque que
   decide o lance; depois dele a bola segue solta, com o empurrão `push` [s, v, altura] por quadro.
   ========================================================================== */

import { dive, keeper, kick, lament, LEFTWARD, marker, mate, rise, striker } from './visor-moves.js';

const GLOVES = { by: 'keeper', gloves: true };

/** Ponte no canto: voa, espalma para o lado e se levanta. */
const fly = {
  length: 63,
  shot: 9,
  hit: { t: 25 },
  actors: {
    nine: striker([[0, 290, 226], [9, 246, 218], [22, 224, 214], [63, 206, 210]], [kick(9, [246, 218], [0, 150]), lament(36, 0)]),
    back: marker([[0, 178, 238], [14, 168, 232], [63, 120, 214]]),
    eleven: mate([[0, 214, 96], [28, 132, 112], [63, 100, 122]]),
    keeper: keeper([[0, 13, 200], [14, 13, 194], [18, 13, 190], [26, 12, 170], [36, 12, 158], [63, 12, 157]], [dive('R', 17), rise('R', 45)])
  },
  ball: [{ t0: 0, t1: 9, dribble: 'nine' }, { t0: 9, t1: 25, from: { by: 'nine', t: 9 }, to: { ...GLOVES, t: 25 } },
    { t0: 25, t1: 27, hold: GLOVES }, { t0: 27, push: [-1.2, -2.7, 0.4] }]
};

/** Chute no alto: a ponta dos dedos desvia por cima do travessão. */
const tip = {
  length: 63,
  shot: 8,
  hit: { t: 26 },
  actors: {
    nine: striker([[0, 356, 190], [8, 318, 188], [20, 298, 187], [63, 280, 188]], [kick(8, [318, 188], [0, 206]), lament(35, 0)]),
    back: marker([[0, 212, 150], [30, 188, 158], [63, 168, 164]]),
    keeper: keeper([[0, 16, 178], [14, 16, 180], [19, 16, 182], [27, 13, 200], [38, 12, 212], [63, 12, 213]], [
      { ...dive('L', 18), lift: t => (t < 4 ? 0 : t < 9 ? (t - 4) * 5 : t < 20 ? 25 + 3 * Math.sin((t - 9) / 11 * Math.PI) - 39 * ((t - 9) / 11) ** 2 : -14) }, rise('L', 46)
    ])
  },
  ball: [{ t0: 0, t1: 8, dribble: 'nine' }, { t0: 8, t1: 26, from: { by: 'nine', t: 8 }, to: { ...GLOVES, t: 26 } }, { t0: 26, push: [-6.2, 1.2, 3.6] }]
};

/** Cara a cara: ele sai do gol, abre os braços, e a bola explode no corpo. */
const block = {
  length: 69,
  shot: 27,
  hit: { t: 31 },
  actors: {
    nine: striker([[0, 300, 174], [14, 222, 180], [27, 158, 184], [40, 146, 186], [69, 142, 187]], [kick(27, [158, 184], [0, 186]), lament(44, 0)]),
    chaser: marker([[0, 344, 206], [27, 212, 198], [44, 178, 200], [69, 170, 202]], [], { look: 4, number: 8, face: 0 }),
    seven: mate([[0, 300, 88], [34, 172, 108], [69, 134, 120]], [], { number: 7 }),
    keeper: keeper([[0, 14, 186], [10, 34, 186], [24, 92, 186], [31, 100, 186], [69, 100, 186]], [{ anim: 'block', at: 22, len: 5, speed: 0.6, hold: true, face: LEFTWARD * 0.875 }])
  },
  ball: [{ t0: 0, t1: 27, dribble: 'nine' }, { t0: 27, t1: 31, from: { by: 'nine', t: 27 }, to: { by: 'keeper', t: 31, yaw: LEFTWARD, reach: 12, h: 26 } },
    { t0: 31, push: [4.8, 2.3, 3.9] }]
};

/** Sem susto: encaixa, abraça a bola, agacha e se levanta com ela. */
const hold = {
  length: 63,
  shot: 9,
  hit: { t: 26 },
  actors: {
    nine: striker([[0, 326, 214], [9, 284, 208], [22, 262, 205], [63, 232, 200]], [kick(9, [284, 208], [0, 176])]),
    back: marker([[0, 196, 214], [30, 176, 208], [63, 158, 204]]),
    eleven: mate([[0, 236, 108], [34, 176, 120], [63, 150, 128]]),
    keeper: keeper([[0, 14, 192], [16, 20, 180], [21, 21, 178], [63, 21, 178]], [
      { anim: 'catch', at: 22, len: 14, hold: true, face: LEFTWARD * 0.875, step: t => (t < 8 ? t * 0.75 : t < 14 ? 6 + (t - 8) * 0.6 : t < 22 ? 10 : Math.min(13.5, 10 + (t - 22) * 0.4)) }
    ])
  },
  ball: [{ t0: 0, t1: 9, dribble: 'nine' }, { t0: 9, t1: 26, from: { by: 'nine', t: 9 }, to: { ...GLOVES, t: 26 } }, { t0: 26, hold: GLOVES }]
};

/** No poste: o goleiro não chega, a trave treme, e a bola volta para o campo. */
const post = {
  length: 66,
  shot: 9,
  hit: { t: 27 },
  shake: true,
  actors: {
    nine: striker([[0, 326, 236], [9, 282, 228], [22, 262, 224], [66, 246, 220]], [kick(9, [282, 228], [0, 138]), lament(38, 0)]),
    back: marker([[0, 212, 200], [30, 182, 192], [48, 150, 178], [66, 126, 168]]),
    eleven: mate([[0, 240, 92], [30, 156, 104], [66, 120, 112]], [lament(44, 0)]),
    keeper: keeper([[0, 14, 204], [18, 14, 198], [22, 14, 194], [31, 12, 176], [41, 12, 166], [66, 12, 165]], [dive('R', 20, 0.7), rise('R', 48)])
  },
  ball: [{ t0: 0, t1: 9, dribble: 'nine' }, { t0: 9, t1: 27, from: { by: 'nine', t: 9 }, to: [5, 139, 30], bend: 8 }, { t0: 27, push: [5.4, 2.2, 1.6] }]
};

/** No travessão: a bomba sobe, explode no ferro e volta quicando. */
const bar = {
  length: 66,
  shot: 9,
  hit: { t: 29 },
  shake: true,
  actors: {
    nine: striker([[0, 414, 196], [9, 368, 194], [24, 344, 193], [66, 330, 193]], [kick(9, [368, 194], [0, 178]), lament(38, 0)]),
    back: marker([[0, 222, 210], [34, 194, 204], [66, 150, 196]]),
    eleven: mate([[0, 250, 104], [34, 174, 118], [66, 130, 136]]),
    keeper: keeper([[0, 20, 182], [20, 15, 179], [66, 15, 179]], [
      { anim: 'reach', at: 23, len: 8, speed: 0.55, face: LEFTWARD * 0.875, lift: t => Math.max(0, 1.7 * (t - 2) - 0.155 * (t - 2) ** 2) },
      { anim: 'spill', at: 40, len: 12, hold: true, face: LEFTWARD * 0.875, step: t => Math.min(11.5, 9 + t * 0.4) }
    ])
  },
  ball: [{ t0: 0, t1: 9, dribble: 'nine' }, { t0: 9, t1: 29, from: { by: 'nine', t: 9 }, to: [4, 206, 68] }, { t0: 29, push: [4.8, 0.4, 1.6] }]
};

/** Trave, corre pela linha, e o zagueiro tira em cima dela. */
const line = {
  length: 75,
  shot: 9,
  hit: { t: 25 },
  shake: true,
  follow: 0.15,
  actors: {
    nine: striker([[0, 276, 216], [9, 232, 210], [22, 208, 206], [48, 150, 204], [75, 138, 204]], [kick(9, [232, 210], [0, 138]), lament(60, 0)]),
    saver: marker([[0, 160, 236], [24, 84, 224], [42, 30, 216], [50, 16, 214], [75, 14, 213]], [kick(51, [16, 214], [120, 330])], { look: 4, number: 4, face: 0 }),
    keeper: keeper([[0, 20, 196], [14, 20, 190], [18, 20, 188], [27, 20, 168], [37, 21, 158], [75, 21, 157]], [dive('R', 16, 0.5), rise('R', 52)])
  },
  ball: [{ t0: 0, t1: 9, dribble: 'nine' }, { t0: 9, t1: 25, from: { by: 'nine', t: 9 }, to: [4, 143, 0] },
    { t0: 25, t1: 51, roll: true, from: [4, 143, 0], to: { by: 'saver', t: 51 } }, { t0: 51, push: [6.5, 5.6, 5.2] }]
};

/** Para fora: passa por cima, a torcida pega e devolve. */
const wide = {
  length: 54,
  shot: 8,
  hit: { t: 30 },
  follow: 0.55,
  aim: 130,
  fan: { from: 30, to: 38 },
  actors: {
    nine: striker([[0, 322, 206], [8, 284, 202], [20, 262, 199], [54, 248, 197]], [kick(8, [284, 202], [0, 178]), lament(30, 0)]),
    back: marker([[0, 206, 176], [30, 184, 180], [54, 170, 182]]),
    keeper: keeper([[0, 15, 190], [18, 14, 182], [54, 14, 180]], [{ anim: 'spill', at: 24, len: 12, hold: true, face: LEFTWARD * 0.875, step: t => Math.min(11.5, 8 + t * 0.5) }])
  },
  ball: [{ t0: 0, t1: 8, dribble: 'nine' }, { t0: 8, t1: 30, from: { by: 'nine', t: 8 }, to: [-265, 185, 110] },
    { t0: 30, t1: 38, hold: [-265, 185, 110] }, { t0: 38, t1: 54, from: [-265, 185, 110], to: [44, 292, 0] }]
};

/** Cena (`take`) → roteiro. */
export const SAVE_PLAYS = { fly, tip, block, catch: hold };
export const POST_PLAYS = { post, bar, line };
export const WIDE_PLAY = wide;
