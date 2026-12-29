/* ==========================================================================
   VISOR PIXEL-ART: PESSOAS DE MEIO CORPO (Sprint 16.4 — v1.24.0)
   Narradores e entrevistados, na resolução inteira do visor.
   ========================================================================== */

import { drawBigShirt, INK, LOOKS, mix, pxRect } from './visor-draw.js';

/** Traço grosso em pixels, com contorno: braços e hastes. `ink` null tira o contorno. */
export function drawLimb(ctx, x0, y0, x1, y1, width, color, ink = INK) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
  const layers = ink ? [[ink, width + 1], [color, width]] : [[color, width]];
  for (const [hex, size] of layers) {
    for (let i = 0; i <= steps; i++) pxRect(ctx, mix(x0, x1, i / steps) - size / 2, mix(y0, y1, i / steps) - size / 2, size, size, hex);
  }
}

/** Microfone de mão, com o cubo na cor da emissora. (x, y) é a base da espuma. */
export function drawHandMic(ctx, x, y, cubeColor) {
  pxRect(ctx, x - 1.5, y, 3, 9, INK);
  pxRect(ctx, x - 1, y, 2, 8.5, '#334155');
  pxRect(ctx, x - 3, y - 6, 6, 6.5, INK);
  pxRect(ctx, x - 2.5, y - 5.5, 5, 5.5, '#94a3b8');
  pxRect(ctx, x - 2.5, y - 5.5, 2, 2, '#e2e8f0');
  pxRect(ctx, x - 3.5, y + 0.5, 7, 4, INK);
  pxRect(ctx, x - 3, y + 1, 6, 3, cubeColor);
}

const BODY_SHADE = 'rgba(8,12,28,0.25)';

const OUTFITS = {
  suit(px, [, shirt, tie]) {
    px(-7, 4, 14, 22, shirt);
    px(-5, 26, 10, 8, shirt);
    px(-2, 6, 4, 24, tie);
    px(-3, 5, 6, 4, tie);
    px(-11, 4, 4, 14, 'rgba(255,255,255,0.14)');
    px(7, 4, 4, 14, 'rgba(255,255,255,0.14)');
    px(-9, 18, 3, 14, 'rgba(0,0,0,0.3)');
    px(6, 18, 3, 14, 'rgba(0,0,0,0.3)');
  },
  hoodie(px, [, hood]) {
    px(-13, 3, 26, 8, hood);
    px(-9, 5, 18, 5, INK);
    px(-6, 10, 2, 12, '#f8fafc');
    px(4, 10, 2, 12, '#f8fafc');
  },
  shirt(px, [, collar]) {
    px(-8, 4, 16, 4, collar);
    px(-1, 8, 2, 40, collar);
    px(-15, 20, 10, 10, 'rgba(0,0,0,0.12)');
  }
};

function drawBody(px, look, { outfit, colors }) {
  const [main] = colors;
  px(-27, 8, 54, 60, INK);
  px(-24, 5, 48, 10, INK);
  px(-18, 3, 36, 8, INK);
  px(-25, 10, 50, 58, main);
  px(-22, 7, 44, 8, main);
  px(-16, 5, 32, 6, main);
  px(17, 8, 8, 60, BODY_SHADE);
  OUTFITS[outfit](px, colors);
  px(-6, -5, 12, 11, look.shade);
}

function drawHair(px, { hair, hairColor, capColor, turn = 0 }) {
  if (hair === 'cap') {
    const brimX = turn >= 0 ? 2 : -20;
    px(-13, -47, 26, 13, INK);
    px(-12, -46, 24, 11, capColor);
    px(-12, -46, 24, 2, 'rgba(255,255,255,0.3)');
    px(brimX, -37, 18, 4, INK);
    px(brimX + 1, -37, 16, 3, capColor);
  } else if (hair === 'long') {
    px(-15, -46, 30, 14, INK);
    px(-16, -40, 7, 36, INK);
    px(9, -40, 7, 36, INK);
    px(-13, -45, 26, 10, hairColor);
    px(-15, -39, 5, 34, hairColor);
    px(10, -39, 5, 34, hairColor);
    px(-8, -44, 9, 2, 'rgba(255,255,255,0.22)');
  } else if (hair === 'bald') {
    px(-13, -32, 3, 11, hairColor);
    px(10, -32, 3, 11, hairColor);
    px(-5, -42, 6, 2, 'rgba(255,255,255,0.4)');
  } else {
    px(-11, -47, 22, 8, INK);
    px(-13, -44, 26, 10, INK);
    px(-10, -46, 20, 9, hairColor);
    px(-12, -43, 24, 8, hairColor);
    px(-12, -36, 3, 9, hairColor);
    px(9, -36, 3, 9, hairColor);
    px(-7, -45, 8, 2, 'rgba(255,255,255,0.2)');
  }
}

/** Olhos, nariz e boca; `shift` vira o rosto para o lado. */
function drawFace(px, tick, shift, look, { hairColor, isTalking, mood, hasGlasses, hasMustache, isAsleep, isSweating }) {
  const isBlinking = isAsleep || Math.floor(tick + LOOKS.indexOf(look) * 31) % 96 < 5;
  const browLift = mood === 'loud' || mood === 'happy' ? -2 : 0;
  for (const eyeX of [-8, 3]) {
    if (isBlinking) {
      px(eyeX + shift, -23, 5, 2, look.shade);
    } else {
      px(eyeX + shift, -26, 5, 6, '#f8fafc');
      px(eyeX + 1 + shift + Math.sign(shift), -25, 3, 4, INK);
    }
    px(eyeX + shift, -30 + browLift, 6, 2, hairColor);
  }
  px(-1 + shift, -21, 3, 6, look.shade);
  if (hasGlasses) {
    for (const lensX of [-10, 2]) {
      px(lensX + shift, -28, 9, 1, INK);
      px(lensX + shift, -19, 9, 1, INK);
      px(lensX + shift, -28, 1, 10, INK);
      px(lensX + 8 + shift, -28, 1, 10, INK);
    }
    px(-1 + shift, -24, 3, 1, INK);
  }
  if (hasMustache) px(-6 + shift, -14, 13, 3, hairColor);

  if (isSweating) {
    px(-10, -34, 2, 4, '#7dd3fc');
    px(8, -30 + (Math.floor(tick / 4) % 12), 2, 4, '#7dd3fc');
  }

  const open = isTalking ? [1, 3, 2, 0][Math.floor(tick / 3) % 4] : mood === 'happy' ? 2 : 0;
  if (mood === 'loud' && isTalking) {
    px(-6 + shift, -13, 13, 9 + open, INK);
    px(-5 + shift, -12, 11, 7 + open, '#7f1d1d');
    px(-4 + shift, -12, 9, 2, '#f8fafc');
    px(-3 + shift, -6 + open, 7, 2, '#f87171');
  } else if (open > 0) {
    px(-5 + shift, -11, 10, 2 + open, '#7f1d1d');
    px(-4 + shift, -11, 8, 1, '#f8fafc');
  } else {
    px(-4 + shift, -10, 8, 2, '#7f1d1d');
  }
}

function drawHeadset(px, color, hasBoom) {
  px(-14, -50, 28, 4, INK);
  px(-13, -49, 26, 2, '#64748b');
  px(-16, -48, 4, 18, INK);
  px(12, -48, 4, 18, INK);
  px(-19, -32, 7, 14, INK);
  px(12, -32, 7, 14, INK);
  px(-18, -31, 5, 12, color);
  px(13, -31, 5, 12, color);
  if (!hasBoom) return;
  px(-17, -18, 2, 9, INK);
  px(-16, -10, 9, 2, INK);
  px(-9, -12, 5, 5, INK);
}

/**
 * Pessoa de meio corpo. (x, y) é a base do pescoço, em unidades da cena.
 * person: look (índice de LOOKS), hair ('short', 'long', 'bald' ou 'cap', com capColor), hairColor,
 * turn (-1, 0 ou 1), mood ('calm', 'happy' ou 'loud'), isTalking, isAsleep, isSweating, hasGlasses, hasMustache,
 * headset (cor), hasBoom, e a roupa: `kit` (uniforme do clube) ou `outfit` e `colors`.
 */
export function drawPerson(ctx, x, y, tick, person) {
  const look = LOOKS[person.look];
  const looks = { ...person, hairColor: person.hairColor || look.hair };
  const px = (dx, dy, w, h, color) => pxRect(ctx, x + dx / 2, y + dy / 2, w / 2, h / 2, color);
  if (person.kit) {
    drawBigShirt(ctx, x, y + 1, person.kit);
    px(-6, -5, 12, 9, look.shade);
  } else {
    drawBody(px, look, person);
  }

  // A cabeça balança de leve enquanto a pessoa fala
  const nod = person.isTalking && Math.floor(tick / 6) % 4 === 0 ? -1 : 0;
  const head = (dx, dy, w, h, color) => px(dx, dy + nod, w, h, color);
  const turn = person.turn || 0;
  head(-15, -27, 30, 9, INK);
  head(-14, -26, 28, 7, look.shade);
  head(-10, -45, 20, 45, INK);
  head(-12, -43, 24, 41, INK);
  head(-13, -40, 26, 34, INK);
  head(-9, -44, 18, 43, look.skin);
  head(-11, -42, 22, 39, look.skin);
  head(-12, -39, 24, 32, look.skin);
  head(turn >= 0 ? -12 : 8, -38, 4, 30, look.shade);
  head(-9, -5, 18, 4, look.shade);
  drawHair(head, looks);
  drawFace(head, tick, turn * 3, look, looks);
  if (person.headset) drawHeadset(head, person.headset, person.hasBoom);
}
