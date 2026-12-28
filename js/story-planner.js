/* ==========================================================================
   QUANDO AS HISTÓRIAS APARECEM (Sprint 14.2b — v1.9.0)
   Uma novela em três capítulos e duas surpresas por ano, sem repetir as recentes.
   Módulo puro: sem DOM. Guarda o andamento em career.storyPlan, career.story e career.storyLog.
   ========================================================================== */

import { getClubById, getClubSeasonGames, isMatchDate, usesWeekCalendar } from './engine.js';
import {
  NOVELA_IDS,
  SURPRISE_IDS,
  buildNovelaEvent,
  buildSurpriseEvent,
  getNovelaCounter,
  getStoryName,
  getSurpriseVariantCount
} from './career-stories.js';

const EARLY_START = 6;
const LATE_START = 29;
const MAX_START_DELAY = 2;
const WEEKS_TO_NEXT_CHAPTER = { 1: 3, 2: 4 };
const GAMES_BEFORE_ENDING = 3;
const MIN_WEEKS_BETWEEN = 3;
const STORY_LOG_SIZE = 36;

/** Situações comuns, que servem para quase toda semana: só entram se nada mais marcante acontecer antes. */
const COMMON_SURPRISES = ['mascote', 'onibus', 'gramado'];

const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pickRandom = list => list[Math.floor(Math.random() * list.length)];

/** Há quantas histórias do mesmo grupo esta apareceu (0 = a última); Infinity se nunca. */
function getStoryAge(log, pool, id) {
  const idx = log.map(entry => entry.split('#')[0]).filter(entry => pool.includes(entry)).indexOf(id);
  return idx < 0 ? Infinity : idx;
}

/** As histórias que podem voltar: ficam de fora as últimas vistas, até a metade do grupo. */
function getFreshStories(log, pool) {
  return pool.filter(id => getStoryAge(log, pool, id) >= Math.floor(pool.length / 2));
}

/** Sorteia uma história do grupo, sem repetir as últimas vistas. */
export function pickFreshStory(career, pool) {
  return pickRandom(getFreshStories(career.storyLog, pool));
}

/** Guarda a história como vista, da mais nova para a mais antiga. */
export function logStory(career, entry) {
  career.storyLog = [entry, ...career.storyLog].slice(0, STORY_LOG_SIZE);
}

/** Decide a novela do ano, quando ela começa e as duas janelas de surpresa. */
function createStoryPlan(career, week) {
  const canStartEarly = week <= EARLY_START;
  let novela = null;
  let start = 0;
  if (week <= LATE_START) {
    novela = pickFreshStory(career, NOVELA_IDS);
    // Carnaval só no começo do ano: quem assume o clube depois recebe outra
    if (novela === 'carnaval' && !canStartEarly) novela = pickRandom(NOVELA_IDS.filter(id => id !== 'carnaval'));
    start = novela === 'carnaval' || (canStartEarly && Math.random() < 0.5) ? EARLY_START : LATE_START;
  }

  // Semanas livres em volta das decisões fixas (1, 25, 46), das cartas (2, 26) e da novela
  const windows = start === LATE_START
    ? [[5, 13], pickRandom([[16, 22], [39, 43]])]
    : [[16, 22], [29, 35], [36, 43]];
  if (windows.length > 2) windows.splice(randomInt(0, 2), 1);

  return {
    novela,
    start,
    last: 0,
    slots: windows.map(([from, to]) => ({ from, to, common: randomInt(Math.ceil((from + to) / 2), to) }))
  };
}

/** A partida do clube nesta semana, ou null se ele folga: { kind, match }. */
function findThisWeekGame(state, clubId, games) {
  const next = games.find(g => g.match && !g.match.played);
  if (!next) return null;
  const date = state.calendar[state.dateIndex];
  if (next.kind !== date.type) return null;
  return date.type !== 'cup' || state.cup.stages[date.stage].matches.includes(next.match) ? next : null;
}

/** Surpresas cuja situação acontece nesta semana. */
function getPossibleSurprises(state, career, club, eco) {
  const games = getClubSeasonGames(state, club.id);
  const goalDiffs = games
    .filter(g => g.match?.played)
    .map(({ match }) => (match.homeId === club.id ? match.hg - match.ag : match.ag - match.hg));
  const lastGame = games.filter(g => g.match?.played).at(-1);
  const thisWeek = findThisWeekGame(state, club.id, games);
  const isHome = thisWeek && !thisWeek.match.isNeutral && thisWeek.match.homeId === club.id;
  const rival = thisWeek && getClubById(state, thisWeek.match.homeId === club.id ? thisWeek.match.awayId : thisWeek.match.homeId);
  const streak = (size, test) => goalDiffs.length >= size && goalDiffs.slice(-size).every(test);

  const conditions = {
    pichacao: streak(3, diff => diff < 0),
    oba_oba: streak(4, diff => diff > 0),
    zebra: thisWeek?.kind === 'cup' && rival.div < club.div,
    onibus: Boolean(thisWeek) && !isHome && !thisWeek.match.isNeutral,
    gramado: Boolean(isHome),
    goleiro_cantor: career.morale >= 5,
    mascote: Boolean(lastGame) && lastGame.match.homeId === club.id && goalDiffs.at(-1) > 0,
    vaquinha: career.cash < eco.startingCash / 4
  };
  return SURPRISE_IDS.filter(id => conditions[id]);
}

function chooseSurprise(state, career, club, eco, slot, week) {
  const possible = getPossibleSurprises(state, career, club, eco);
  const fresh = getFreshStories(career.storyLog, SURPRISE_IDS).filter(id => possible.includes(id));
  if (fresh.includes('zebra')) return 'zebra';
  const special = fresh.filter(id => !COMMON_SURPRISES.includes(id));
  if (special.length > 0) return pickRandom(special);
  return week >= slot.common && fresh.length > 0 ? pickRandom(fresh) : null;
}

/** Abre o próximo capítulo da novela e marca quando vem o seguinte. */
function openNovelaChapter(career, week) {
  const { story } = career;
  story.chapter += 1;
  story.nextWeek = week + (WEEKS_TO_NEXT_CHAPTER[story.chapter] || 0);
  career.storyPlan.last = week;
}

function startNovela(career, id, week) {
  career.story = { id, chapter: 0, picks: [], nextWeek: week, games: 0, goals: 0, points: 0 };
  logStory(career, id);
  openNovelaChapter(career, week);
}

/** Versão do texto que vem agora: a seguinte à última vista. */
function getNextVariant(career, id) {
  const count = getSurpriseVariantCount(id);
  const last = career.storyLog.find(entry => entry.split('#')[0] === id);
  return last ? (Number(last.split('#')[1]) + 1) % count : 0;
}

function openSurprise(career, id, club, eco, formatCash) {
  const variant = getNextVariant(career, id);
  logStory(career, `${id}#${variant}`);
  return buildSurpriseEvent(id, variant, club, eco, formatCash);
}

/** A história desta semana, já marcada como vista, ou null. */
export function openStoryForWeek(state, club, eco, formatCash) {
  const { career } = state;
  if (!usesWeekCalendar(state) || !isMatchDate(state.calendar[state.dateIndex])) return null;
  const week = state.dateIndex + 1;
  career.storyPlan ??= createStoryPlan(career, week);
  const plan = career.storyPlan;

  if (career.story) {
    const { chapter, nextWeek, games } = career.story;
    if (week < nextWeek || (chapter === 2 && games < GAMES_BEFORE_ENDING)) return null;
    openNovelaChapter(career, week);
    return buildNovelaEvent(career.story, club, eco, formatCash);
  }

  if (plan.novela && week >= plan.start) {
    const id = plan.novela;
    plan.novela = null;
    if (week <= plan.start + MAX_START_DELAY) {
      startNovela(career, id, week);
      return buildNovelaEvent(career.story, club, eco, formatCash);
    }
  }

  const slot = plan.slots.find(s => week >= s.from && week <= s.to);
  if (!slot || week - plan.last < MIN_WEEKS_BETWEEN) return null;
  const id = chooseSurprise(state, career, club, eco, slot, week);
  if (!id) return null;
  plan.slots = plan.slots.filter(s => s !== slot);
  plan.last = week;
  return openSurprise(career, id, club, eco, formatCash);
}

/** Guarda a escolha do capítulo; depois do final, a novela acaba. */
export function recordStoryPick(career, event, optionId) {
  if (event.storyKind !== 'novela' || !career.story) return;
  if (career.story.chapter === 3) career.story = null;
  else career.story.picks.push(optionId);
}

/** Soma o jogo à novela que espera o resultado do campo. */
export function countStoryGame(career, goalsFor, outcome) {
  const { story } = career;
  if (!story || story.chapter !== 2 || story.games >= GAMES_BEFORE_ENDING) return;
  story.games += 1;
  story.goals += goalsFor;
  story.points += { V: 3, E: 1, D: 0 }[outcome];
}

/** Resumo da novela em andamento, para a Diretoria: "A Promessa do Carnaval: 3 gols em 2 de 3 jogos". */
export function getStoryProgress(career) {
  const { story } = career;
  if (!story) return '';
  const name = getStoryName(story.id);
  if (story.chapter !== 2 || story.picks.length < 2) return `${name}: capítulo ${story.chapter} de 3`;
  const total = getNovelaCounter(story.id) === 'goals'
    ? `${story.goals} gol${story.goals === 1 ? '' : 's'}`
    : `${story.points} ponto${story.points === 1 ? '' : 's'}`;
  return `${name}: ${total} em ${story.games} de ${GAMES_BEFORE_ENDING} jogos`;
}

/** Painel Dev: abre a história pedida agora, sem esperar a semana dela. */
export function forceStory(state, id, club, eco, formatCash) {
  const { career } = state;
  const week = state.dateIndex + 1;
  career.storyPlan ??= createStoryPlan(career, week);
  if (!NOVELA_IDS.includes(id)) {
    career.storyPlan.last = week;
    return openSurprise(career, id, club, eco, formatCash);
  }
  career.storyPlan.novela = null;
  startNovela(career, id, week);
  return buildNovelaEvent(career.story, club, eco, formatCash);
}

/** Painel Dev: pula para o próximo capítulo, com o campo bom (3 vitórias, 6 gols) ou ruim (nada). */
export function forceNextChapter(state, isGoodRun, club, eco, formatCash) {
  const { career } = state;
  if (!career.story) return null;
  if (career.story.chapter === 2) {
    Object.assign(career.story, { games: GAMES_BEFORE_ENDING, goals: isGoodRun ? 6 : 0, points: isGoodRun ? 9 : 0 });
  }
  openNovelaChapter(career, state.dateIndex + 1);
  return buildNovelaEvent(career.story, club, eco, formatCash);
}
