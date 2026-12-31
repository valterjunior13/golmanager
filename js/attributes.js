/* ==========================================================================
   ATRIBUTOS DOS TIMES (Sprint 20)
   Cinco números por clube, e a força é a média deles. Cada postura puxa um atributo, e o estilo do clube (js/rival-brain.js)
   define com quais ele nasce. Módulo puro, sem DOM e sem Math.random.
   ========================================================================== */

import { getChance, getRivalStyle } from './rival-brain.js';

/** Na ordem em que ficam em `club.attrs`. */
export const ATTRIBUTES = [
  { key: 'aim', name: 'Pontaria', summary: 'Aproveita melhor as chances de gol' },
  { key: 'defense', name: 'Defesa', summary: 'Sofre menos gols' },
  { key: 'speed', name: 'Velocidade', summary: 'Corre mais e contra-ataca melhor' },
  { key: 'mind', name: 'Psicológico', summary: 'Rende mais fora de casa' },
  { key: 'grit', name: 'Garra', summary: 'Cresce quando está perdendo e no fim do jogo' }
];

const MIN_VALUE = 1;
const MAX_VALUE = 99;
/** Diferença máxima entre dois clubes do mesmo estilo, para mais ou para menos, em cada atributo. */
const BIRTH_SPREAD = 3;

/** Para onde cada postura leva os atributos, em pontos acima ou abaixo da força. Cada linha soma zero. */
export const TACTIC_PULL = {
  retranca: [-6, 10, -4, -1, 1],
  contra_ataque: [-4, 0, 10, -3, -3],
  equilibrado: [-2, -1, -1, 5, -1],
  ofensivo: [10, -5, 1, -3, -3],
  tudo_ou_nada: [0, -5, -1, -4, 10]
};

/** Quanto cada estilo usa cada postura; as partes somam 1. */
export const STYLE_TACTICS = {
  copeiro: { retranca: 0.3, contra_ataque: 0.25, equilibrado: 0.4, ofensivo: 0.05 },
  ofensivo: { contra_ataque: 0.1, equilibrado: 0.15, ofensivo: 0.6, tudo_ou_nada: 0.15 },
  fechado: { retranca: 0.6, contra_ataque: 0.2, equilibrado: 0.15, ofensivo: 0.05 },
  toque: { contra_ataque: 0.1, equilibrado: 0.7, ofensivo: 0.2 },
  contra: { retranca: 0.05, contra_ataque: 0.65, equilibrado: 0.2, ofensivo: 0.1 },
  imprevisivel: { retranca: 0.08, contra_ataque: 0.12, equilibrado: 0.25, ofensivo: 0.25, tudo_ou_nada: 0.3 }
};

const getMean = values => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Leva os cinco juntos até a média ser a força, sem passar dos limites: o que sobra num deles vai para os outros. */
function fitToStrength(values, strength) {
  let fitted = [...values];
  for (let turn = 0; turn < values.length; turn++) {
    const missing = (strength - getMean(fitted)) * fitted.length;
    const open = fitted.map(value => (missing > 0 ? value < MAX_VALUE : value > MIN_VALUE));
    const openCount = open.filter(Boolean).length;
    if (Math.abs(missing) < 1e-9 || openCount === 0) break;
    fitted = fitted.map((value, i) => (open[i] ? Math.max(MIN_VALUE, Math.min(MAX_VALUE, value + missing / openCount)) : value));
  }
  return fitted;
}

/** Arredonda os cinco sem mudar a soma: o ponto que falta vai para quem tem a maior fração. */
function roundKeepingSum(values) {
  const rounded = values.map(Math.floor);
  const missing = Math.round(values.reduce((sum, value) => sum + value, 0)) - rounded.reduce((sum, value) => sum + value, 0);
  values.map((value, i) => ({ i, rest: value - rounded[i] }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i)
    .slice(0, missing)
    .forEach(({ i }) => { rounded[i] += 1; });
  return rounded;
}

/** Atributos de nascença: os do estilo do clube, com uma variação que depende só do `id`. */
export function createAttributes({ id, str }) {
  const tactics = Object.entries(STYLE_TACTICS[getRivalStyle(id)]);
  const values = ATTRIBUTES.map((_, i) =>
    tactics.reduce((sum, [tacticId, share]) => sum + TACTIC_PULL[tacticId][i] * share, 0) + (getChance(id, 100 + i) - 0.5) * 2 * BIRTH_SPREAD
  );
  return roundKeepingSum(fitToStrength(values, str));
}

/** Atributos de um clube do save: os dele, com a média igual à força, ou os de nascença, se faltarem ou vierem com defeito. */
export function normalizeAttributes(club) {
  const { attrs, str } = club;
  const isValid = Array.isArray(attrs) && attrs.length === ATTRIBUTES.length && attrs.every(Number.isFinite);
  return isValid ? fitToStrength(attrs, str) : createAttributes(club);
}

/** Muda a força do clube, e os cinco atributos sobem ou descem juntos. É o único caminho para mudar `club.str`. */
export function setClubStrength(club, strength) {
  club.str = strength;
  club.attrs = normalizeAttributes(club);
}

/** Os cinco como aparecem na tela: inteiros, com a média igual à força. */
export const getShownAttributes = club =>
  roundKeepingSum(club.attrs).map((value, i) => ({ ...ATTRIBUTES[i], value }));
