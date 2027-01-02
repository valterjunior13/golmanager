/* ==========================================================================
   VISOR PIXEL-ART: MEDIDAS DO ESTÁDIO (Sprint 18.4)
   Medidas e utilidades comuns ao campo (js/visor-field.js) e à torcida (js/visor-crowd.js).
   ========================================================================== */

import { hexToRgb } from './crests.js';

export const FIELD_TOP = 78;
export const VIEW_H = 256;
/** Medidas do campo, em pixels. As faixas da grama têm 44, e as linhas caem na divisa entre duas. */
export const BAND = 44;
export const FIELD = {
  left: -932, right: 300, middle: -316, far: 10, near: 360, center: 185,
  box: 4 * BAND, boxFar: 95, boxNear: 275, smallBox: 66, smallFar: 128, smallNear: 242, spot: 120
};
export const GOAL = { far: 138, near: 232, height: 66, depth: 34 };
/** Placas atrás dos gols. */
export const WALL_RIGHT = 396;
export const WALL_LEFT = -1028;
/** Quanto o chão "encurta" na vertical da tela: é a inclinação da câmera em que os jogadores foram desenhados. */
export const GROUND_TILT = Math.sin(0.42);

// Imagem do estádio inteiro, pintada em colunas de 32 pixels, para nenhuma pesar num quadro
export const WORLD = { x: -1192, y: -140, width: 2304, height: 588 };
export const TILE_W = 32;

/** Ruído fixo: o mesmo ponto sempre dá o mesmo valor, sem gastar sorteio do jogo. */
export function grain(x, y) {
  let n = Math.imul(x, 374761393) + (Math.imul(y, 668265263) | 0);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export const toRgb = hex => {
  const { r, g, b } = hexToRgb(hex);
  return [r, g, b];
};
export const css = color => `rgb(${color.map(value => Math.max(0, Math.min(255, Math.round(value)))).join(',')})`;
/** Pinta uma área ponto a ponto, de uma vez só. `getTone` devolve [r, g, b] de cada ponto. Só para fundo opaco. */
export function paintPixels(ctx, left, top, width, height, getTone) {
  const image = ctx.createImageData(width, height);
  const { data } = image;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tone = getTone(left + x, top + y);
      const at = (y * width + x) * 4;
      data[at] = tone[0];
      data[at + 1] = tone[1];
      data[at + 2] = tone[2];
      data[at + 3] = 255;
    }
  }
  ctx.putImageData(image, left, top);
}

/** Onde a grama começa em cada coluna: reta no lado de lá e a 45 graus atrás do gol da direita. */
export const getFarEdge = x => (x <= WALL_RIGHT ? FIELD_TOP : FIELD_TOP + x - WALL_RIGHT);
/** Onde a grama termina atrás do gol da esquerda. */
export const getLeftEdge = x => FIELD_TOP + x - WALL_LEFT;

/* ==========================================================================
   LETRAS DAS PLACAS (5 x 7, sem depender de fonte instalada)
   ========================================================================== */
const GLYPHS = {
  A: '0e11111f111111', B: '1e11111e11111e', C: '0e11101010110e', D: '1e11111111111e', E: '1f10101e10101f', F: '1f10101e101010',
  G: '0e11101713110e', H: '1111111f111111', I: '0e04040404040e', J: '0702020202120c', K: '11121418141211', L: '1010101010101f',
  M: '111b1515111111', N: '11191513111111', O: '0e11111111110e', P: '1e11111e101010', Q: '0e11111115120d', R: '1e11111e141211',
  S: '0f10100e01011e', T: '1f040404040404', U: '1111111111110e', V: '11111111110a04', W: '11111115151b11', X: '11110a040a1111',
  Y: '11110a04040404', Z: '1f01020408101f', 0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e',
  4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c',
  '-': '0000001f000000', '.': '00000000000c0c', '&': '0c12140815120d', '!': '04040404040004', "'": '0c040800000000', '/': '01010204081010',
  '?': '0e110102040004', ',': '00000000000408', ':': '00040000000400'
};

/** Letras de um texto que a fonte do visor não tem. */
export const findMissingGlyphs = text => [...text].filter(char => char !== ' ' && !GLYPHS[char]);

/** Pontos acesos de um texto, em [x, y], e a largura dele. */
export function getTextDots(text) {
  const dots = [];
  [...text].forEach((char, n) => {
    const rows = GLYPHS[char];
    if (!rows) return;
    for (let y = 0; y < 7; y++) {
      const bits = parseInt(rows.slice(y * 2, y * 2 + 2), 16);
      for (let x = 0; x < 5; x++) if (bits & (16 >> x)) dots.push([n * 6 + x, y]);
    }
  });
  return { dots, width: text.length * 6 - 1 };
}
