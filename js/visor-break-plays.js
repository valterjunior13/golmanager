/* ==========================================================================
   VISOR PIXEL-ART: ROTEIROS DE CARTÃO, APITO FINAL E COMEMORAÇÕES (Sprint 18.4)
   Mesmas medidas de js/visor-goal-plays.js: [quadro, s, v], com o ataque para a direita. Aqui não há jogada:
   `lens` diz para onde a câmera olha, e a bola fica parada.
   ========================================================================== */

import { cheer, cheerTo, keeper, lament, LEFTWARD, marker, mate, striker } from './visor-moves.js';

/** De frente para quem assiste, e a meio caminho entre isso e o jogador que recebe o cartão. */
const FRONT = Math.PI / 2;
const HALF_FRONT = Math.PI / 4;
const REFEREE_FACE = Math.PI / 8;
const hold = (anim, at, extra = {}) => ({ anim, at, len: 1, hold: true, ...extra });
const jumpForJoy = at => hold('hail', at, { hop: true, toViewer: FRONT });
const referee = (path, acts) => ({ team: 'referee', look: 2, face: REFEREE_FACE, rest: REFEREE_FACE, path, acts });

/* ==========================================================================
   CARTÕES
   `atk` é o time de quem recebe o cartão. Aos `at`, o braço está no alto, e o letreiro aparece.
   ========================================================================== */
/** Parte da cena em que o cartão aparece. */
export const CARD_AT = 0.36;

function createCard(length, isRed, s, v) {
  const at = Math.round(length * CARD_AT);
  const faceReferee = LEFTWARD + REFEREE_FACE;
  return {
    length,
    lens: { spot: [s, v + 14], base: 196 },
    actors: {
      referee: referee([[0, s + (isRed ? 88 : 64), v + 2], [at - 11, s + 30, v + 4]], [{ anim: 'card', at: at - 10, len: 11, hold: true, toViewer: HALF_FRONT }]),
      offender: striker(
        isRed ? [[0, s - 24, v + 2], [at + 20, s - 24, v + 2], [length, s - 84, v + 22]] : [[0, s - 24, v + 2]],
        [hold('hips', 0, { face: faceReferee }), isRed ? { anim: 'lament', at, len: 1, speed: 1 / 20, face: faceReferee } : hold('signal', at + 4, { face: faceReferee })],
        { number: 5 }
      ),
      // Quem sofreu a falta fica no chão e se levanta depois do cartão
      victim: marker([[0, s + 6, v + 40]], [{
        anim: 'riseL', at: 0, len: 10, hold: true, face: LEFTWARD * 0.875,
        step: t => Math.max(0, Math.min(9.5, (t - at - 12) * 0.5)), lift: t => -14 * Math.max(0, Math.min(1, 1 - (t - at - 12) / 9))
      }], { number: 10 }),
      friend: marker([[0, s + 176, v + 72], [at + 8, s + 58, v + 52]], [], { look: 4, number: 8, rest: 0, face: 0 }),
      protester: mate([[0, s - 170, v - 34], [at + 2, s - 74, v - 16]], [hold('signal', at + 3, { face: faceReferee })], { number: 3, look: 4 })
    },
    ball: [{ t0: 0, hold: [s + 34, v + 62, 0] }]
  };
}

/** Em dois pontos do campo, que o visor reveza pelo minuto. */
const CARD_SPOTS = [[430, 176], [318, 214]];
export const CARD_PLAYS = {
  yellow: CARD_SPOTS.map(spot => createCard(57, false, ...spot)),
  red: CARD_SPOTS.map(spot => createCard(75, true, ...spot))
};

/* ==========================================================================
   APITO FINAL
   `atk` é quem venceu; no empate, o time da casa.
   ========================================================================== */
/** No meio do campo, do lado de lá, para a torcida aparecer. */
const MIDDLE = 616;
const finalWhistle = referee([[0, MIDDLE, 56]], [{ anim: 'whistle', at: 2, len: 10, speed: 0.55, hold: true, toViewer: FRONT }]);
const whistleStage = { length: 96, lens: { spot: [MIDDLE, 80], base: 214 }, ball: [{ t0: 0, hold: [MIDDLE - 16, 72, 0] }] };

export const WHISTLE_PLAYS = {
  win: {
    ...whistleStage,
    actors: {
      referee: finalWhistle,
      nine: striker([[0, 760, 76], [24, 690, 80]], [cheer(12), jumpForJoy(24)].map(act => ({ ...act, stops: true }))),
      seven: mate([[0, 790, 118], [30, 716, 114]], [cheer(14), jumpForJoy(30)].map(act => ({ ...act, stops: true })), { number: 7 }),
      ten: mate([[0, 700, 136], [22, 664, 120]], [cheer(12), jumpForJoy(22)].map(act => ({ ...act, stops: true })), { number: 10, look: 3 }),
      three: marker([[0, 560, 76], [20, 548, 78]], [{ ...lament(16), toViewer: FRONT }]),
      four: marker([[0, 500, 94]], [hold('hips', 14, { toViewer: FRONT })], { number: 4, look: 4 }),
      eight: marker([[0, 610, 142], [26, 572, 132]], [{ ...lament(28), toViewer: FRONT }], { number: 8 })
    }
  },
  draw: {
    ...whistleStage,
    actors: {
      referee: finalWhistle,
      nine: striker([[0, 760, 76], [30, 680, 86]], [hold('hips', 32, { toViewer: FRONT })]),
      seven: mate([[0, 742, 124]], [hold('hips', 16, { toViewer: FRONT })], { number: 7 }),
      ten: mate([[0, 706, 142], [40, 642, 128]], [], { number: 10, look: 3, rest: 0 }),
      three: marker([[0, 500, 70], [30, 548, 80]], [hold('hips', 32, { toViewer: FRONT })]),
      four: marker([[0, 494, 102]], [hold('hips', 14, { toViewer: FRONT })], { number: 4, look: 4 }),
      eight: marker([[0, 540, 144], [40, 602, 130]], [], { number: 8 })
    }
  }
};

/* ==========================================================================
   COMEMORAÇÕES
   Do mesmo lado do gol, com a bola ainda na rede.
   ========================================================================== */
const inNet = [{ t0: 0, hold: [-25, 185, 0] }];

/** Corre para a bandeirinha, desliza de joelhos e abre os braços. */
const slide = {
  length: 66,
  lens: { follow: 'nine' },
  actors: {
    nine: striker([[0, 156, 248], [21, 98, 278], [48, 46, 308], [66, 46, 308]], [{ ...cheer(0), stops: true }, { anim: 'knees', at: 20, len: 5, speed: 0.7, hold: true }]),
    seven: mate([[0, 224, 212], [48, 100, 274], [66, 99, 275]], [cheerTo(0)], { number: 7 }),
    ten: mate([[0, 250, 262], [54, 94, 314], [66, 93, 314]], [cheerTo(0)], { number: 10, look: 3 })
  },
  ball: inNet
};

/** Mergulho no montinho: sobe numa curva e cai em cima de quem já está lá. */
const leap = (at, level, face) => ({
  anim: 'leap', at, len: 7, speed: 0.55, hold: true, face,
  lift: t => { const q = Math.min(1, t / 12); return level * q + Math.sin(q * Math.PI) * 14; }
});
/** O time inteiro em cima do artilheiro. O goleiro chega atrasado. */
const pile = {
  length: 72,
  lens: { spot: [100, 282], base: 178 },
  actors: {
    nine: striker([[0, 160, 262], [12, 132, 275], [22, 106, 282], [72, 106, 282]], [{ ...cheer(0), stops: true }, leap(11, 0, 0)]),
    seven: mate([[0, 212, 238], [30, 138, 274], [42, 102, 283], [72, 102, 283]], [{ ...cheer(0), stops: true }, leap(30, 11, 0)], { number: 7 }),
    ten: mate([[0, -10, 316], [40, 72, 288], [54, 98, 284], [72, 98, 284]], [{ ...cheer(0), stops: true }, leap(42, 22, LEFTWARD)], { number: 10, look: 3 }),
    eleven: mate([[0, 300, 300], [52, 158, 304], [72, 157, 304]], [cheerTo(0)]),
    keeper: keeper([[0, 436, 214], [68, 164, 256], [72, 164, 256]], [cheerTo(0)], { team: 'atk', face: 0, rest: 0 })
  },
  ball: inNet
};

/** Três jogadores no mesmo passo. */
const dancer = (s, v, extra) => striker([[0, s, v]], [{ anim: 'dance', at: 4, len: 16, hold: true, toViewer: FRONT, step: t => (t * 0.62) % 16 }], { face: Math.PI / 2, ...extra });
const dance = {
  length: 66,
  lens: { spot: [104, 296], base: 182 },
  actors: {
    seven: dancer(142, 296, { number: 7, look: 0 }),
    nine: dancer(104, 296, {}),
    ten: dancer(66, 296, { number: 10, look: 3 }),
    eleven: mate([[0, 330, 252], [46, 190, 284], [66, 189, 284]], [cheerTo(0)])
  },
  ball: inNet
};

/** O artilheiro vai até as placas, em frente ao bandeirão, e comemora com a torcida. */
const fence = {
  length: 69,
  lens: { follow: 'nine', base: 186 },
  actors: {
    nine: striker([[0, 48, 264], [30, -66, 282], [69, -66, 282]], [{ ...cheer(0), stops: true }, hold('fist', 30, { hop: true, face: 0 })]),
    seven: mate([[0, 160, 246], [54, -18, 306], [69, -19, 306]], [cheerTo(0)], { number: 7 }),
    ten: mate([[0, 214, 286], [60, -34, 258], [69, -35, 258]], [cheerTo(0)], { number: 10, look: 3 })
  },
  ball: inNet
};

/** Gol do visitante: no canto, em frente à torcida dele. Escrito como os outros; o campo é que gira. */
const awayFence = {
  length: 69,
  lens: { follow: 'nine', base: 190 },
  actors: {
    nine: striker([[0, 50, 322], [30, 14, 356], [69, 14, 356]], [{ ...cheer(0), stops: true }, hold('fist', 30, { hop: true, face: Math.PI / 2 })]),
    seven: mate([[0, 158, 276], [54, 54, 350], [69, 53, 350]], [cheerTo(0)], { number: 7 }),
    ten: mate([[0, 176, 330], [58, 38, 330], [69, 37, 330]], [cheerTo(0)], { number: 10, look: 3 })
  },
  ball: inNet
};
export const AWAY_PARTY_PLAYS = { slide, pile, dance, fence: awayFence };
export const PARTY_PLAYS = { slide, pile, dance, fence };
