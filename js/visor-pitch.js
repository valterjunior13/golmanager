/* ==========================================================================
   VISOR PIXEL-ART: GRAMADO E ALAMBRADO DE CADA ESTÁDIO (Sprint 24.5)
   O gramado melhora com as obras: de terra batida com mato a um tapete de duas cores. Só muda a imagem: a bola rola igual.
   ========================================================================== */

import { noise } from './visor-finish.js';
import { FIELD } from './visor-ground.js';

/**
 * Por obra feita: `stripe`, quanto do corte em faixas aparece; `patches`, mato e falhas espalhados; `spots`, o gasto onde
 * mais se pisa; `dull`, quanto a cor desbota; `chalk`, a cal das linhas; `check`, o corte também na outra direção.
 */
const PITCHES = [
  { stripe: 0.12, patches: 1, spots: 1.5, dull: 0.42, chalk: 0.62, check: 0 },
  { stripe: 0.5, patches: 0.56, spots: 1.1, dull: 0.2, chalk: 0.82, check: 0 },
  { stripe: 1, patches: 0.16, spots: 0.5, dull: 0, chalk: 1, check: 0 },
  { stripe: 1, patches: 0, spots: 0, dull: 0, chalk: 1, check: 1 }
];
export const getPitch = works => PITCHES[works ?? PITCHES.length - 1];

const DRY = [158, 160, 84];
const DIRT = [160, 122, 78];
const DULL = [112, 140, 66];
const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

/** Onde se pisa mais: [comprimento, raio no comprimento, raio na largura, força]. */
const WORN_SPOTS = [
  [FIELD.right - 16, 54, 66, 1], [FIELD.left + 16, 54, 66, 1], [FIELD.right - FIELD.spot, 24, 15, 1], [FIELD.left + FIELD.spot, 24, 15, 1],
  [FIELD.middle, 46, 24, 0.9]
];
/** Gasto de um ponto do campo, de 0, grama cheia, a 1, terra. */
export function getFieldWear(works, u, v) {
  let spot = 0;
  for (const [at, reachU, reachV, power] of WORN_SPOTS) spot = Math.max(spot, (1 - Math.hypot((u - at) / reachU, (v - FIELD.center) / reachV)) * power);
  return getWear(works, spot, noise(u / 62 + 9, v / 30 + 3), noise(u / 7, v / 4));
}
/** O mesmo, para uma cena com medidas próprias: `spot` é o pisoteio do lugar, e `patch` e `detail`, dois ruídos de 0 a 1. */
export function getWear(works, spot, patch, detail) {
  const { patches, spots } = getPitch(works);
  const worn = Math.max(0, spot) * spots * (0.55 + detail * 0.9) + Math.max(0, patch - 0.44) * 2.3 * patches * (0.5 + detail);
  return Math.min(1, worn);
}
/** Cor da grama com o gasto: primeiro seca, depois vira terra. */
export function wearTone(works, tone, wear) {
  const base = mix(tone, DULL, getPitch(works).dull);
  return wear < 0.45 ? mix(base, DRY, wear * 1.5) : mix(mix(base, DRY, 0.68), DIRT, Math.min(1, (wear - 0.45) * 2.2));
}

/* ==========================================================================
   ALAMBRADO
   ========================================================================== */
export const FENCE_H = 30;
/** Um ponto do alambrado: `a` corre ao longo dele, e `h` sobe do chão. Devolve [r, g, b, alfa], ou null no vão da tela. */
export function getFenceTone(a, h) {
  const x = ((Math.floor(a) % 30) + 30) % 30;
  if (x < 2) return x ? [110, 118, 130, 255] : [190, 196, 206, 255];
  if (h > FENCE_H - 2 || Math.abs(h - 1) < 1) return [176, 183, 194, 255];
  const row = Math.floor(h);
  return (x + row) % 5 === 0 || (((x - row) % 5) + 5) % 5 === 0 ? [186, 194, 204, 120] : null;
}
