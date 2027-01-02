/* ==========================================================================
   ATRIBUTOS DOS TIMES (Sprint 20)
   Cinco números por clube, e a força é a média deles. Cada postura puxa um atributo, e o estilo do clube (js/rival-brain.js)
   define com quais ele nasce. Módulo puro, sem DOM e sem Math.random.
   ========================================================================== */

import { ENGINE_CONFIG, TACTICS_ORDER } from './config.js';
import { getChance, getRivalStyle, RIVAL_STYLES } from './rival-brain.js';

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
/** Quanto do caminho até a característica da postura o time anda em cada jogo. */
const TRAINING_RATE = 0.04;
/** Quanto o time volta à característica natural na virada do ano. */
const YEAR_RETURN = 0.3;
/** Um minuto de Tudo ou Nada, que só dura 20, vale por três das outras posturas. */
const BET_MINUTE = 3;
/** Quanto do uso das posturas ainda conta depois de mais um jogo ao vivo. */
const USE_MEMORY = 0.9;

/** Para onde cada postura leva os atributos, em pontos acima ou abaixo da força. Cada linha soma zero. */
export const TACTIC_PULL = {
  retranca: [-6, 10, -4, -1, 1],
  contra_ataque: [-4, 0, 10, -3, -3],
  equilibrado: [-2, -1, -1, 5, -1],
  ofensivo: [10, -5, 1, -3, -3],
  tudo_ou_nada: [0, -5, -1, -4, 10]
};

/** A postura que mais puxa um atributo, pelo índice dele em ATTRIBUTES. */
export const getTrainingTactic = index =>
  TACTICS_ORDER.reduce((best, id) => (TACTIC_PULL[id][index] > TACTIC_PULL[best][index] ? id : best));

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

/**
 * Natureza do clube: { style, seed }, o estilo (RIVAL_STYLES) e o número da variação só dele. `club.nature` existe em quem
 * veio do Editor; os demais têm a do `id`.
 */
export const getClubNature = ({ id, nature }) => nature ?? { style: getRivalStyle(id), seed: id };

/** Natureza vinda de um save, pack ou rascunho: { nature } ou {}. */
export function pickClubNature(raw) {
  const { style, seed } = raw?.nature ?? {};
  return Object.hasOwn(RIVAL_STYLES, style) && Number.isInteger(seed) && seed >= 0 ? { nature: { style, seed } } : {};
}

/** O clube com a natureza escrita, para sair do Editor sem depender do `id` que vai ter no jogo. */
export const withClubNature = club => ({ ...club, nature: getClubNature(club) });

/** Dá ao clube a natureza de outro. Se ela mudar, os atributos recomeçam nela. */
export function changeClubNature(club, nature) {
  const before = getClubNature(club);
  club.nature = nature;
  if (before.style !== nature.style || before.seed !== nature.seed) club.attrs = createAttributes(club);
}

/** Característica natural do clube: a do estilo dele, com a variação que é só dele. É com ela que ele nasce. */
export function createAttributes(club) {
  const { style, seed } = getClubNature(club);
  const tactics = Object.entries(STYLE_TACTICS[style]);
  const values = ATTRIBUTES.map((_, i) =>
    tactics.reduce((sum, [tacticId, share]) => sum + TACTIC_PULL[tacticId][i] * share, 0) + (getChance(seed, 100 + i) - 0.5) * 2 * BIRTH_SPREAD
  );
  return roundKeepingSum(fitToStrength(values, club.str));
}

/** Atributos de um clube do save: os dele, com a média igual à força, ou os de nascença, se faltarem ou vierem com defeito. */
export function normalizeAttributes(club) {
  const { attrs, str } = club;
  const isValid = Array.isArray(attrs) && attrs.length === ATTRIBUTES.length && attrs.every(Number.isFinite);
  return isValid ? fitToStrength(attrs, str) : createAttributes(club);
}

/** A força como aparece na tela: um reforço pode deixá-la com um décimo por dentro. */
export const getShownStrength = ({ str }) => Math.round(str);

/** Quantos pontos inteiros ainda cabem num atributo, para cima (`sign` 1) ou para baixo (-1), sem o atributo nem a força passarem do limite. */
export function getAttributeRoom({ attrs, str }, index, sign = 1) {
  const { minStrength, maxStrength } = ENGINE_CONFIG;
  const own = sign > 0 ? MAX_VALUE - attrs[index] : attrs[index] - MIN_VALUE;
  const team = (sign > 0 ? maxStrength - str : str - minStrength) * attrs.length;
  // A folga desfaz o erro de conta dos décimos
  return Math.max(0, Math.floor(Math.min(own, team) + 1e-6));
}

/** Reforço ou venda: muda um atributo só, em pontos inteiros, e a força acompanha a média. */
export function changeAttribute(club, index, points) {
  const sum = Math.round(club.str * club.attrs.length) + points;
  club.attrs = club.attrs.map((value, i) => (i === index ? value + points : value));
  setClubStrength(club, sum / club.attrs.length);
}

/** Muda a força do clube, e os cinco atributos sobem ou descem juntos. Todo caminho que muda `club.str` passa por aqui. */
export function setClubStrength(club, strength) {
  club.str = strength;
  club.attrs = normalizeAttributes(club);
}

/** Leva os atributos uma parte do caminho até o alvo, sem mudar a força. Guarda duas casas. */
function moveAttributes(club, target, share) {
  const moved = fitToStrength(club.attrs.map((value, i) => value + (target[i] - value) * share), club.str);
  club.attrs = roundKeepingSum(moved.map(value => value * 100)).map(value => value / 100);
}

/** Atributos a que leva um jogo com estes minutos em cada postura. */
function getTarget({ str }, minutes) {
  const parts = Object.entries(minutes).map(([id, amount]) => ({ id, weight: amount * (id === 'tudo_ou_nada' ? BET_MINUTE : 1) }));
  const total = parts.reduce((sum, { weight }) => sum + weight, 0) || 1;
  return ATTRIBUTES.map((_, i) => str + parts.reduce((sum, { id, weight }) => sum + TACTIC_PULL[id][i] * weight, 0) / total);
}

/** A postura que o jogador mais usa no clube, ou null se ele ainda não o comandou ao vivo. `tacticUse` segue TACTICS_ORDER. */
export function getFavoriteTactic({ tacticUse }) {
  return tacticUse ? TACTICS_ORDER[tacticUse.indexOf(Math.max(...tacticUse))] : null;
}

/**
 * O que um jogo ensina ao time. `minutes`: minutos em cada postura, do clube do jogador ao vivo. No jogo simulado, ele
 * aprimora a postura que mais usa; sem histórico, e nos clubes do computador, a característica natural.
 */
export function trainClub(club, { minutes = null, isUser = false } = {}) {
  if (minutes) {
    club.tacticUse = TACTICS_ORDER.map((id, i) => Math.round((club.tacticUse?.[i] ?? 0) * USE_MEMORY + (minutes[id] ?? 0)));
  }
  const favorite = isUser ? getFavoriteTactic(club) : null;
  const played = minutes ?? (favorite && { [favorite]: 1 });
  moveAttributes(club, played ? getTarget(club, played) : createAttributes(club), TRAINING_RATE);
}

/** Virada do ano: força nova, e parte do que a tática mudou se perde. */
export function startClubYear(club, strength) {
  setClubStrength(club, strength);
  moveAttributes(club, createAttributes(club), YEAR_RETURN);
}

/** Os cinco como aparecem na tela: inteiros, com a média igual à força. `change`: diferença para a característica natural. */
export function getShownAttributes(club) {
  const natural = createAttributes(club);
  return roundKeepingSum(club.attrs).map((value, i) => ({ ...ATTRIBUTES[i], value, change: value - natural[i] }));
}

/** Uso das posturas vindo de um save: { tacticUse } ou {}. */
export const pickTacticUse = ({ tacticUse }) =>
  (Array.isArray(tacticUse) && tacticUse.length === TACTICS_ORDER.length && tacticUse.every(value => Number.isFinite(value) && value >= 0) ? { tacticUse } : {});

/** Posturas em que um jogo pode começar. O Tudo ou Nada é aposta de uma vez só, para a hora certa. */
export const START_TACTICS = TACTICS_ORDER.filter(id => id !== 'tudo_ou_nada');

/** A postura com que o clube do jogador entra nas partidas ao vivo. Sem escolha, Equilibrado. */
export const getStartTactic = ({ startTactic }) => startTactic ?? 'equilibrado';

/** Escolhe a postura de saída. Devolve se mudou. */
export function setStartTactic(club, tacticId) {
  if (!START_TACTICS.includes(tacticId) || getStartTactic(club) === tacticId) return false;
  club.startTactic = tacticId;
  return true;
}

/** Postura de saída vinda de um save: { startTactic } ou {}. */
export const pickStartTactic = ({ startTactic }) => (START_TACTICS.includes(startTactic) ? { startTactic } : {});
