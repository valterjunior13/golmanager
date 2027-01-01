/* ==========================================================================
   VISOR: ACABAMENTO DA SUPER TRANSMISSÃO (Sprint 21.1)
   Cores mais vivas e ruído, comuns às cenas da Super. A cor é ajustada quando o desenho é feito, uma vez só: antes,
   um filtro refazia a tela inteira a cada quadro.
   ========================================================================== */

/** Força do ajuste: o mesmo do antigo filtro, a imagem somada a ela mesma em "soft-light" a 60%. */
const GRADE = 0.6;
const softLight = v => {
  const lift = v <= 0.25 ? ((16 * v - 12) * v + 4) * v : Math.sqrt(v);
  return v <= 0.5 ? v - (1 - 2 * v) * v * (1 - v) : v + (2 * v - 1) * (lift - v);
};
const GRADES = Uint8Array.from({ length: 256 }, (_, i) => Math.round(255 * (i / 255 + (softLight(i / 255) - i / 255) * GRADE)));

const toByte = value => Math.max(0, Math.min(255, Math.round(value)));
export const gradeColor = color => color.map(value => GRADES[toByte(value)]);

/** Ajusta as cores de um desenho pronto. */
export function gradeCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = GRADES[data[i]];
    data[i + 1] = GRADES[data[i + 1]];
    data[i + 2] = GRADES[data[i + 2]];
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Ruído fixo de um ponto, de 0 a 1. Como `grain`, não gasta sorteio do jogo. */
export function dust(x, y) {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const ease = t => t * t * (3 - 2 * t);
/** Ruído suave, em manchas: passa de um ponto ao vizinho sem degrau. */
export function noise(x, y) {
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const [across, down] = [ease(x - left), ease(y - top)];
  const mix = (a, b, t) => a + (b - a) * t;
  return mix(mix(dust(left, top), dust(left + 1, top), across), mix(dust(left, top + 1), dust(left + 1, top + 1), across), down);
}
