/* ==========================================================================
   RIVALIDADES E CLÁSSICOS (Sprint 26)
   Dois rivais nunca deixam de ser: os da mesma cidade e o que o jogador escolheu (`club.rivalId`). Os outros nascem e
   esfriam com o campeonato, pela rivalidade acumulada em `state.rivalries`. Sem DOM, sem sorteio e sem efeito no resultado.
   state.rivalries = [[menorId, maiorId, calor, é rival? (0 ou 1), motivo]], só dos pares que o campo esquentou.
   ========================================================================== */

import { getClubUf } from './brazil-map.js';
import { getClubById, getSortedStandings } from './engine.js';

/** Números medidos em 30 anos de jogo; mudar um deles exige medir de novo (sprint-26-plano.md). */
export const RIVALRY_RULES = {
  /** O que sobra do calor na virada do ano. */
  keep: 0.75,
  /** Calor para virar rival e para deixar de ser. */
  born: 4,
  gone: 2.5,
  /** Abaixo disto, o par sai do save. */
  forget: 1,
  /** Mesmo estado e força parecida: começam rivais, e cada ano com jogo entre eles soma um pouco. */
  state: { maxGap: 4, start: 4.5, yearly: 1.1 },
  /** Terminar o ano brigando pela mesma coisa: [melhor posição, pior posição, distância máxima, calor]. */
  races: [[1, 4, 3, 2], [1, 6, 3, 1.2], [15, 20, 2, 1]],
  /** Mata-mata, decisão e cada jogo a partir do terceiro no mesmo ano. */
  knockout: 1,
  final: 2,
  extraGame: 1,
  /** Jogos no mesmo ano que fazem um clássico na hora. */
  gamesInYear: 3
};

const WHY_TEXTS = {
  chosen: 'Rival escolhido por você',
  city: 'Mesma cidade',
  state: 'Mesmo estado e forças parecidas',
  race: 'Vivem brigando pelas mesmas posições',
  games: 'Vivem se encontrando',
  year: 'Muitos jogos neste ano'
};
const FIELD_REASONS = ['state', 'race', 'games'];

const isSameCity = (a, b) => Boolean(getClubUf(a)) && a.city.trim().toLowerCase() === b.city.trim().toLowerCase();
const isSameState = (a, b) => Boolean(getClubUf(a)) && getClubUf(a) === getClubUf(b);
const order = (a, b) => (a < b ? [a, b] : [b, a]);
const isBetween = (match, a, b) => (match.homeId === a && match.awayId === b) || (match.homeId === b && match.awayId === a);
const findHeat = (state, a, b) => {
  const [low, high] = order(a, b);
  return state.rivalries?.find(row => row[0] === low && row[1] === high) ?? null;
};

/** Jogos marcados entre dois clubes neste ano, na liga, na Copa e na Supercopa. */
function getYearGames(state, a, b) {
  const [{ div }, clubB] = [a, b].map(id => getClubById(state, id));
  const lists = [...state.cup.stages.map(({ matches }) => matches), [state.supercup]];
  if (div === clubB.div) lists.push(...state.leagues[div].rounds);
  return lists.flatMap(matches => matches.filter(match => isBetween(match, a, b)));
}

/** Terceiro encontro do ano: o jogo está marcado e os dois primeiros já aconteceram. */
function isYearOfMeetings(state, a, b) {
  const { gamesInYear } = RIVALRY_RULES;
  const games = getYearGames(state, a, b);
  return games.length >= gamesInYear && games.filter(({ played }) => played).length >= gamesInYear - 1;
}

/** Por que os dois são rivais hoje, ou null: 'chosen', 'city', 'state', 'race', 'games' ou 'year'. */
export function getRivalry(state, a, b) {
  const [clubA, clubB] = [a, b].map(id => getClubById(state, id));
  if (!clubA || !clubB || a === b) return null;
  if (clubA.rivalId === b || clubB.rivalId === a) return 'chosen';
  if (isSameCity(clubA, clubB)) return 'city';
  const heat = findHeat(state, a, b);
  if (heat?.[3]) return FIELD_REASONS[heat[4]];
  return isYearOfMeetings(state, a, b) ? 'year' : null;
}

export const isDerby = (state, { homeId, awayId }) => getRivalry(state, homeId, awayId) !== null;

/** O motivo por extenso. O rival que o outro clube escolheu não foi escolha deste. */
export function describeRivalry(state, clubId, rivalId) {
  const reason = getRivalry(state, clubId, rivalId);
  if (reason === 'chosen' && getClubById(state, clubId).rivalId !== rivalId) return `Rival escolhido quando você comandava o ${getClubById(state, rivalId).name}`;
  return WHY_TEXTS[reason] ?? '';
}

const isPermanent = reason => reason === 'chosen' || reason === 'city';

/** Rivais de um clube, dos que nunca mudam aos mais frios: [{ id, reason, isPermanent }]. */
export function getRivals(state, clubId) {
  const order = Object.keys(WHY_TEXTS);
  return state.clubs
    .map(({ id }) => ({ id, reason: getRivalry(state, clubId, id) }))
    .filter(({ reason }) => reason)
    .map(rival => ({ ...rival, isPermanent: isPermanent(rival.reason), heat: findHeat(state, clubId, rival.id)?.[2] ?? 0 }))
    .sort((x, y) => Number(y.isPermanent) - Number(x.isPermanent) || (x.isPermanent ? order.indexOf(x.reason) - order.indexOf(y.reason) : y.heat - x.heat) || x.id - y.id);
}

/** O clube já tem o rival que o jogador escolhe? Sem ele, o campeonato não anda. */
export const needsRival = (state, club) => Boolean(club) && !getClubById(state, club.rivalId);

/** Quem pode ser escolhido: todos, menos o próprio clube e os da mesma cidade, que já são rivais. */
export const canChooseRival = (club, rival) => Boolean(rival) && rival.id !== club.id && !isSameCity(club, rival);

/** Guarda a escolha, que vale para sempre. Diz se ela foi aceita. */
export function chooseRival(state, club, rivalId) {
  if (!needsRival(state, club) || !canChooseRival(club, getClubById(state, rivalId))) return false;
  club.rivalId = rivalId;
  return true;
}

/** Sugestões para a escolha: mesmo estado primeiro, depois a mesma série e a força mais próxima. */
export function suggestRivals(state, club, count = 6) {
  const distance = rival => (isSameState(club, rival) ? 0 : 40) + (club.div === rival.div ? 0 : 20) + Math.abs(club.str - rival.str);
  return state.clubs.filter(rival => canChooseRival(club, rival)).sort((a, b) => distance(a) - distance(b) || a.id - b.id).slice(0, count);
}

const getRaceHeat = (posA, posB) => RIVALRY_RULES.races.find(([best, worst, gap]) =>
  Math.min(posA, posB) >= best && Math.max(posA, posB) <= worst && Math.abs(posA - posB) <= gap)?.[3] ?? 0;

/** Soma o ano ao calor de cada par e decide quem vira ou deixa de ser rival. `gains`: Map de "a-b" para [estado, disputa, jogos]. */
function applyYear(rows, gains) {
  const { keep, born, gone, forget } = RIVALRY_RULES;
  const next = new Map(rows.map(row => [`${row[0]}-${row[1]}`, [...row]]));
  for (const row of next.values()) row[2] *= keep;
  for (const [key, parts] of gains) {
    const row = next.get(key) ?? [...key.split('-').map(Number), 0, 0, 0];
    row[2] += parts.reduce((sum, part) => sum + part, 0);
    if (!row[3]) row[4] = parts.indexOf(Math.max(...parts));
    next.set(key, row);
  }
  for (const row of next.values()) {
    row[2] = Math.round(row[2] * 100) / 100;
    row[3] = row[2] >= (row[3] ? gone : born) ? 1 : 0;
  }
  return [...next.values()].filter(row => row[2] >= forget);
}

/** Os pares do mesmo estado com força parecida já começam rivais. */
function getFirstRivalries(clubs) {
  const { maxGap, start } = RIVALRY_RULES.state;
  return clubs.flatMap((club, i) => clubs.slice(i + 1)
    .filter(other => isSameState(club, other) && !isSameCity(club, other) && Math.abs(club.baseStr - other.baseStr) <= maxGap)
    .map(other => [...order(club.id, other.id), start, 1, 0]));
}

function addGain(gains, a, b, part, heat) {
  if (!heat) return;
  const key = order(a, b).join('-');
  if (!gains.has(key)) gains.set(key, [0, 0, 0]);
  gains.get(key)[part] += heat;
}

/** Disputas de um ano: `places` é uma lista, por série, com os ids na ordem da tabela. */
function addRaces(gains, places) {
  places.forEach((ids, div) => ids.forEach((id, i) => ids.slice(i + 1, i + 4).forEach((other, j) => {
    // Na última série ninguém cai: a parte de baixo da tabela não esquenta nada
    if (div < places.length - 1 || i + j + 2 <= 10) addGain(gains, id, other, 1, getRaceHeat(i + 1, i + j + 2));
  })));
}

/** Rivalidades de um campeonato novo ou de um save anterior à v1.57.0, com as tabelas dos anos que ele guarda. */
export function startRivalries(state) {
  let rows = getFirstRivalries(state.clubs);
  for (const { year } of [...state.history].reverse()) {
    const places = state.leagues.map(() => []);
    for (const { id, seasonHistory } of state.clubs) {
      const season = seasonHistory.find(entry => entry.year === year);
      if (season) places[season.div][season.pos - 1] = id;
    }
    const gains = new Map();
    addRaces(gains, places.map(ids => ids.filter(id => id !== undefined)));
    // Na mesma série, os do mesmo estado jogaram entre si
    for (const ids of places) {
      const clubs = ids.filter(id => id !== undefined).map(id => getClubById(state, id));
      clubs.forEach((club, i) => clubs.slice(i + 1).filter(other => isSameState(club, other)).forEach(other => addGain(gains, club.id, other.id, 0, RIVALRY_RULES.state.yearly)));
    }
    rows = applyYear(rows, gains);
  }
  state.rivalries = rows;
}

/** Fecha o ano, antes de a virada mexer nas séries. Devolve { born, gone }, cada um com pares [a, b]. */
export function closeRivalryYear(state) {
  const { knockout, final, extraGame, gamesInYear, state: sameState } = RIVALRY_RULES;
  const before = new Set(state.rivalries.filter(row => row[3]).map(row => `${row[0]}-${row[1]}`));
  const gains = new Map();
  addRaces(gains, state.leagues.map(league => getSortedStandings(league, state.clubs).map(({ clubId }) => clubId)));

  const meetings = new Map();
  const meet = ({ homeId, awayId }) => {
    const key = order(homeId, awayId).join('-');
    meetings.set(key, (meetings.get(key) ?? 0) + 1);
  };
  state.leagues.forEach(({ rounds }) => rounds.flat().forEach(meet));
  state.cup.stages.forEach(({ matches }, stage) => matches.forEach(match => {
    meet(match);
    addGain(gains, match.homeId, match.awayId, 2, stage === state.cup.stages.length - 1 ? final : knockout);
  }));
  if (state.supercup.played) {
    meet(state.supercup);
    addGain(gains, state.supercup.homeId, state.supercup.awayId, 2, final);
  }
  for (const [key, count] of meetings) {
    const [a, b] = key.split('-').map(Number);
    if (count >= gamesInYear) addGain(gains, a, b, 2, (count - gamesInYear + 1) * extraGame);
    if (isSameState(getClubById(state, a), getClubById(state, b))) addGain(gains, a, b, 0, sameState.yearly);
  }

  state.rivalries = applyYear(state.rivalries, gains);
  const after = new Set(state.rivalries.filter(row => row[3]).map(row => `${row[0]}-${row[1]}`));
  const onlyIn = (list, other) => [...list].filter(key => !other.has(key)).map(key => key.split('-').map(Number));
  return { born: onlyIn(after, before), gone: onlyIn(before, after) };
}

/** Rivalidades vindas de um save, ou null se não houver. Linha estranha é ignorada. */
export function pickRivalries(rivalries, clubs) {
  if (!Array.isArray(rivalries)) return null;
  const ids = new Set(clubs.map(({ id }) => id));
  return rivalries.filter(row => Array.isArray(row) && row.length === 5 && ids.has(row[0]) && ids.has(row[1]) && row[0] < row[1] &&
    Number.isFinite(row[2]) && [0, 1].includes(row[3]) && FIELD_REASONS[row[4]]);
}

/** { rivalId } do clube vindo de um save, ou {}. */
export const pickRivalId = ({ rivalId }) => (Number.isInteger(rivalId) && rivalId >= 0 ? { rivalId } : {});
