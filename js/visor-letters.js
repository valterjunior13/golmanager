/* ==========================================================================
   VISOR PIXEL-ART: LETRAS GRANDES (Sprint 18.6)
   Letreiro em relevo da abertura do estádio e da festa do título, com as letras das placas ampliadas.
   ========================================================================== */

import { cleanAscii } from './visor-draw.js';
import { getTextDots } from './visor-ground.js';

/** Cor de cada uma das sete linhas da letra, de cima para baixo. */
export const GOLD = ['#fffbe0', '#fff3b0', '#ffe066', '#ffc933', '#ffb01f', '#f28c1a', '#d96b14'];
export const SILVER = ['#ffffff', '#ffffff', '#f1f5f9', '#e2e8f0', '#cbd5e1', '#b6c2d4', '#94a3b8'];
const INK = '#150f33';

const art = new Map();
/** Texto pronto, com contorno e sombra. A imagem tem uma folga de `zoom` em volta. */
function getLetters(text, zoom, tones = GOLD) {
  const clean = cleanAscii(text);
  const key = `${clean}|${zoom}|${tones[0]}${tones[6]}`;
  if (!art.has(key)) {
    if (art.size > 40) art.delete(art.keys().next().value);
    const { dots, width } = getTextDots(clean);
    const canvas = document.createElement('canvas');
    canvas.width = (width + 2) * zoom;
    canvas.height = 10 * zoom;
    const ctx = canvas.getContext('2d');
    const edge = Math.max(1, zoom >> 1);
    ctx.fillStyle = INK;
    dots.forEach(([x, y]) => ctx.fillRect((x + 1) * zoom - edge, (y + 1) * zoom - edge, zoom + edge * 2, zoom + edge * 3));
    dots.forEach(([x, y]) => {
      ctx.fillStyle = tones[y];
      ctx.fillRect((x + 1) * zoom, (y + 1) * zoom, zoom, zoom);
    });
    art.set(key, canvas);
  }
  return art.get(key);
}

/** Escreve centralizado em `x`, com o topo das letras em `y`. */
export function drawLetters(ctx, text, x, y, zoom, tones) {
  const image = getLetters(text, zoom, tones);
  ctx.drawImage(image, Math.round(x - image.width / 2), Math.round(y - zoom));
}

/** Quebra um texto em até duas linhas, no espaço ou no hífen que deixa a maior linha mais curta. */
export function splitName(name, max) {
  if (name.length <= max) return [name];
  const options = [...name.matchAll(/[ -]/g)].map(({ index }) => [name.slice(0, index + 1).trim(), name.slice(index + 1).trim()]);
  const size = lines => Math.max(...lines.map(line => line.length));
  return options.reduce((best, lines) => (size(lines) < size(best) ? lines : best), [name]);
}
