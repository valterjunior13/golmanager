/* ==========================================================================
   VISOR PIXEL-ART: ROTEIROS DOS GOLS (Sprint 18.2)
   Lidos por js/visor-stage.js. Tempo em quadros (30 por segundo); posições em [s, v]: distância até a
   linha de gol e largura do campo (gol entre 138 e 232, meio em 185). Ataque sempre para a direita.
   ========================================================================== */

import { GROUND_TILT } from './visor-field.js';
import { HEAD_AT, KICK_AT } from './visor-stage.js';

const LEFTWARD = Math.PI;
/** Direção de um ponto a outro do roteiro. */
function toward([s0, v0], [s1, v1]) {
  return Math.atan2((v1 - v0) / GROUND_TILT, s0 - s1 + v1 - v0);
}
const kick = (t, from, to) => ({ anim: 'kick', at: t - KICK_AT, len: 16, face: toward(from, to) });
const cheer = at => ({ anim: 'cheer', at, len: 1, hold: true });
const lament = (at, face = LEFTWARD) => ({ anim: 'lament', at, len: 1, hold: true, face });

/** Salto da cabeçada, com a mesma gravidade da bola: a testa encontra a bola no alto do pulo. */
const HEAD_SPEED = 0.66;
const JUMP_START = 1.1;
const jump = height => {
  const speed = Math.sqrt(2 * 0.31 * height);
  return t => Math.max(0, speed * (t - JUMP_START) - 0.155 * (t - JUMP_START) ** 2);
};
const header = (t, face, height = 14) => ({ anim: 'head', at: t - HEAD_AT / HEAD_SPEED, len: 16, speed: HEAD_SPEED, face, lift: jump(height) });
/** Ponto da testa no toque. */
const FOREHEAD = { reach: 14, h: 58 };

/** Mergulho: impulso, voo, queda e chão. `high` diz se ele sobe. L cai para o lado de cá; R, para o de lá. */
const dive = (side, at, high = 1) => ({
  anim: `dive${side}`, at, len: 12, hold: true, face: LEFTWARD * 0.875,
  step: t => (t < 8 ? t * 0.75 : t < 19 ? 6 + (t - 8) * 0.27 : Math.min(11.5, 9 + (t - 19) * 0.8)),
  lift: t => {
    if (t < 4) return 0;
    if (t < 8) return (t - 4) * 2.4 * high;
    const fall = Math.min(1, (t - 8) / 11);
    return 9.6 * high + Math.sin(fall * Math.PI) * 6 * high - fall * fall * (14 + 9.6 * high);
  }
});

const keeper = (path, acts = [], extra = {}) => ({ team: 'def', isKeeper: true, look: 0, number: 1, idle: 'ready', face: LEFTWARD, rest: LEFTWARD, path, acts, ...extra });
const striker = (path, acts, extra = {}) => ({ team: 'atk', look: 1, number: 9, path, acts, ...extra });
const mate = (path, acts = [], extra = {}) => ({ team: 'atk', look: 0, number: 11, path, acts, ...extra });
const marker = (path, acts = [], extra = {}) => ({ team: 'def', look: 2, number: 3, face: LEFTWARD, rest: LEFTWARD, path, acts, ...extra });

/** Golaço de longe: conduz, arma de fora da área e acerta o ângulo do lado de lá. */
const longShot = {
  length: 84,
  goal: { t: 47 },
  actors: {
    nine: striker([[0, 505, 210], [26, 388, 204], [38, 362, 203], [52, 356, 205], [84, 262, 268]], [kick(26, [388, 204], [0, 150]), cheer(54)]),
    seven: mate([[0, 380, 96], [40, 262, 112], [54, 246, 120], [84, 268, 200]], [cheer(58)], { number: 7 }),
    chaser: marker([[0, 432, 246], [28, 338, 226], [44, 318, 222], [84, 300, 218]], [lament(60)], { look: 4, number: 8 }),
    back: marker([[0, 236, 210], [30, 216, 208], [48, 200, 204], [84, 180, 200]]),
    keeper: keeper([[0, 18, 188], [34, 13, 186], [39, 13, 182], [48, 11, 160], [57, 11, 150], [84, 11, 149]], [dive('R', 37)])
  },
  ball: [{ t0: 0, t1: 26, dribble: 'nine' }, { t0: 26, t1: 47, from: { by: 'nine', t: 26 }, to: [0, 151, 47], bend: -10 }]
};

/** Cruzamento da ponta: o centroavante sobe sozinho e testa para baixo. */
const cross = {
  length: 84,
  goal: { t: 47 },
  actors: {
    winger: mate([[0, 214, 330], [13, 152, 322], [28, 128, 318], [54, 124, 314], [84, 96, 250]], [kick(13, [152, 322], [62, 186]), cheer(56)], { number: 7, base: 0 }),
    nine: striker([[0, 186, 170], [24, 98, 184], [36, 74, 189], [50, 58, 193], [84, 92, 262]], [header(36, toward([74, 189], [0, 156])), cheer(56)]),
    back: marker([[0, 150, 226], [30, 96, 224], [50, 84, 218], [84, 80, 214]], [lament(60)]),
    far: marker([[0, 134, 128], [36, 72, 142], [54, 54, 148], [84, 52, 150]], [], { look: 4, number: 4 }),
    keeper: keeper([[0, 12, 210], [18, 12, 206], [36, 12, 190], [42, 11, 182], [52, 11, 166], [84, 11, 164]], [dive('R', 38, 0.4)])
  },
  ball: [{ t0: 0, t1: 13, dribble: 'winger' }, { t0: 13, t1: 36, from: { by: 'winger', t: 13 }, to: { by: 'nine', t: 36, ...FOREHEAD } },
    { t0: 36, t1: 47, from: { by: 'nine', t: 36, ...FOREHEAD }, to: [0, 153, 12] }]
};

/** Contra-ataque: arrancada, carrinho que não chega e chute cruzado, rasteiro. */
const counter = {
  length: 84,
  goal: { t: 47 },
  actors: {
    nine: striker([[0, 366, 170], [18, 270, 183], [36, 176, 196], [48, 146, 200], [84, 60, 282]], [kick(36, [176, 196], [0, 220]), cheer(52)]),
    slider: marker([[0, 392, 214], [18, 284, 212], [28, 232, 208], [36, 206, 206], [50, 200, 206]], [{ anim: 'slide', at: 25, len: 8, speed: 0.7, hold: true }], { face: 0 }),
    chaser: marker([[0, 454, 150], [36, 252, 172], [54, 204, 182], [84, 190, 184]], [lament(62)], { look: 4, number: 8, face: 0 }),
    seven: mate([[0, 372, 82], [40, 170, 108], [56, 130, 122], [84, 74, 210]], [cheer(56)], { number: 7 }),
    keeper: keeper([[0, 14, 180], [22, 34, 183], [34, 44, 186], [40, 44, 190], [50, 40, 212], [84, 40, 216]], [dive('L', 37, 0.35)])
  },
  ball: [{ t0: 0, t1: 36, dribble: 'nine' }, { t0: 36, t1: 47, from: { by: 'nine', t: 36 }, to: [0, 158, 9] }]
};

/** Colocado: corta para dentro e bate com curva no canto de lá. */
const place = {
  length: 84,
  goal: { t: 47 },
  actors: {
    nine: striker([[0, 290, 296], [16, 226, 262], [31, 184, 226], [44, 172, 218], [84, 152, 300]], [kick(31, [184, 226], [0, 148]), cheer(53)]),
    back: marker([[0, 206, 282], [16, 176, 250], [31, 140, 230], [50, 126, 226], [84, 120, 224]], [lament(60)]),
    far: marker([[0, 168, 148], [36, 118, 158], [84, 100, 162]], [], { look: 4, number: 4 }),
    eleven: mate([[0, 240, 92], [36, 118, 112], [54, 92, 118], [84, 120, 206]], [cheer(57)]),
    keeper: keeper([[0, 13, 204], [30, 13, 196], [37, 12, 190], [47, 11, 166], [55, 11, 156], [84, 11, 155]], [dive('R', 36, 0.8)])
  },
  ball: [{ t0: 0, t1: 31, dribble: 'nine' }, { t0: 31, t1: 47, from: { by: 'nine', t: 31 }, to: [0, 149, 40], bend: 16 }]
};

/** Tabela: toca, recebe na frente e bate de primeira. */
const oneTwo = {
  length: 90,
  goal: { t: 54 },
  actors: {
    nine: striker([[0, 402, 236], [9, 356, 232], [24, 268, 224], [40, 184, 214], [54, 160, 210], [90, 120, 292]], [kick(9, [356, 232], [262, 150]), kick(40, [184, 214], [0, 222]), cheer(60)]),
    ten: mate([[0, 272, 138], [22, 250, 150], [36, 236, 154], [60, 214, 160], [90, 172, 236]], [kick(24, [250, 150], [190, 214]), cheer(62)], { number: 10, face: LEFTWARD * 0.75, rest: LEFTWARD * 0.6 }),
    back: marker([[0, 322, 184], [12, 316, 186], [30, 284, 194], [50, 236, 202], [90, 214, 206]], [lament(66)]),
    far: marker([[0, 206, 176], [24, 206, 162], [44, 156, 178], [90, 130, 184]], [], { look: 4, number: 4 }),
    keeper: keeper([[0, 14, 188], [40, 18, 194], [46, 18, 196], [56, 16, 208], [90, 16, 210]], [dive('L', 44, 0.5)])
  },
  ball: [{ t0: 0, t1: 9, dribble: 'nine' }, { t0: 9, t1: 24, roll: true, from: { by: 'nine', t: 9 }, to: { by: 'ten', t: 24 } },
    { t0: 24, t1: 40, roll: true, from: { by: 'ten', t: 24 }, to: { by: 'nine', t: 40 } },
    { t0: 40, t1: 54, from: { by: 'nine', t: 40 }, to: [0, 156, 30] }]
};

/** Cavadinha: o goleiro sai, estica os braços, e a bola passa por cima dele. */
const chip = {
  length: 87,
  goal: { t: 57 },
  actors: {
    nine: striker([[0, 262, 182], [14, 196, 185], [28, 172, 186], [58, 152, 190], [87, 96, 256]], [kick(14, [196, 185], [0, 186]), cheer(62)]),
    chaser: marker([[0, 330, 216], [30, 214, 204], [60, 184, 200], [87, 178, 198]], [lament(66)], { look: 4, face: 0 }),
    eleven: mate([[0, 300, 90], [44, 150, 104], [62, 134, 110], [87, 132, 172]], [cheer(64)]),
    keeper: keeper([[0, 18, 186], [18, 88, 186], [28, 104, 186], [40, 104, 186], [87, 92, 187]], [
      { anim: 'reach', at: 27, len: 8, speed: 0.5, face: LEFTWARD, lift: t => Math.max(0, 1.9 * (t - 3) - 0.155 * (t - 3) ** 2) },
      { anim: 'spill', at: 44, len: 12, hold: true, face: LEFTWARD, step: t => Math.min(11.5, 9 + t * 0.4) }, lament(62, 0)
    ])
  },
  ball: [{ t0: 0, t1: 14, dribble: 'nine' }, { t0: 14, t1: 57, from: { by: 'nine', t: 14 }, to: [0, 186, 14] }]
};

/** Escanteio: bandeirinha do lado de cá, salto no meio da zaga e cabeçada para o chão. */
const corner = {
  length: 90,
  goal: { t: 53 },
  actors: {
    taker: mate([[0, -30, 362], [11, 0, 358], [22, 7, 353], [58, 14, 348], [90, 44, 300]], [kick(11, [0, 358], [70, 182]), cheer(60)], { number: 10, face: LEFTWARD }),
    nine: striker([[0, 156, 160], [24, 96, 176], [42, 70, 184], [56, 58, 188], [90, 96, 256]], [header(42, toward([70, 184], [0, 206]), 14), cheer(62)]),
    back: marker([[0, 112, 200], [30, 86, 202], [60, 82, 204], [90, 82, 204]], [{ ...header(43.5, 1.2, 7) }, lament(66)]),
    near: marker([[0, 62, 226], [40, 48, 216], [90, 44, 214]], [], { look: 4, number: 4 }),
    eleven: mate([[0, 150, 236], [40, 104, 236], [60, 96, 236], [90, 104, 268]], [cheer(62)], { look: 3 }),
    keeper: keeper([[0, 12, 192], [30, 14, 186], [44, 13, 184], [54, 11, 172], [90, 11, 170]], [dive('R', 45, 0.3)], { face: 1.4, rest: 2.4 })
  },
  ball: [{ t0: 0, t1: 11, hold: [5, 351, 0] }, { t0: 11, t1: 42, from: [5, 351, 0], to: { by: 'nine', t: 42, ...FOREHEAD } },
    { t0: 42, t1: 53, from: { by: 'nine', t: 42, ...FOREHEAD }, to: [0, 211, 10] }]
};

/** Frango: a bola vem devagar e passa entre as pernas do goleiro. */
const blunder = {
  length: 90,
  goal: { t: 56 },
  actors: {
    nine: striker([[0, 372, 196], [12, 322, 192], [26, 300, 191], [60, 288, 192], [90, 210, 250]], [kick(12, [322, 192], [0, 186]), cheer(64)]),
    back: marker([[0, 262, 222], [40, 214, 214], [90, 196, 210]], [lament(66)]),
    eleven: mate([[0, 300, 108], [50, 198, 122], [90, 172, 184]], [cheer(66)]),
    keeper: keeper([[0, 16, 186], [90, 16, 186]], [{ anim: 'bend', at: 42, len: 12, face: LEFTWARD, step: t => (t < 7 ? t * 0.9 : t < 15 ? 7 : Math.min(11.5, 7 + (t - 15) * 0.6)) }, lament(66, LEFTWARD * 0.5)])
  },
  ball: [{ t0: 0, t1: 12, dribble: 'nine' }, { t0: 12, t1: 56, roll: true, from: { by: 'nine', t: 12 }, to: [0, 186.5, 0] }]
};

/** Falha: a bola bate nas luvas, escapa feito sabonete e cai para dentro do gol. */
const daze = {
  length: 84,
  goal: { t: 50 },
  actors: {
    nine: striker([[0, 332, 206], [14, 270, 200], [28, 248, 198], [54, 238, 200], [84, 176, 268]], [kick(14, [270, 200], [20, 186]), cheer(58)]),
    back: marker([[0, 226, 168], [30, 176, 176], [84, 150, 180]], [lament(62)]),
    eleven: mate([[0, 280, 96], [44, 160, 112], [84, 140, 190]], [cheer(60)]),
    keeper: keeper([[0, 22, 187], [84, 22, 187]], [
      { anim: 'spill', at: 25, len: 12, face: LEFTWARD, step: t => (t < 5 ? t * 0.7 : t < 8 ? 3.6 : Math.min(11.5, 3.6 + (t - 8) * 0.55)) }, lament(60, LEFTWARD * 0.5)
    ])
  },
  ball: [{ t0: 0, t1: 14, dribble: 'nine' }, { t0: 14, t1: 31, from: { by: 'nine', t: 14 }, to: { by: 'keeper', t: 31, yaw: LEFTWARD, reach: 19, h: 28 } },
    { t0: 31, t1: 33, hold: { by: 'keeper', yaw: LEFTWARD, reach: 19, h: 28 } },
    { t0: 33, t1: 50, from: { by: 'keeper', t: 33, yaw: LEFTWARD, reach: 19, h: 28 }, to: [0, 189, 8] }]
};

/** Tipo de gol do motor → roteiro, quando a frase não escolheu a cena. */
export const GOAL_PLAYS = {
  long_shot: longShot, header: cross, counter, placed: place, keeper_error: daze,
  cross, corner, place, one_two: oneTwo, chip, daze, blunder
};
