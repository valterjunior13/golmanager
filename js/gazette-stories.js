/* ==========================================================================
   HISTÓRIAS DO UNIVERSO, NA PÁGINA 4 DO "JOGADA!" (Sprint 15.4 — v1.19.0)
   Módulo puro: sem DOM e sem sorteio. Uma história acompanha outro clube por até três
   edições da liga, e o resultado de campo escolhe o final. Só lê os jogos do save.
   state.gazetteStories = { current: { id, clubId, year, dateIndex } | null, log: [{ id, clubId }] }
   ========================================================================== */

import { getClubById, getDivisionsConfig, isMatchDate } from './engine.js';
import { countRun, getPlayedGames } from './gazette-pages.js';
import { STORIES } from './gazette-stories-texts.js';

const CHAPTERS = 3;
/** Histórias mais recentes que não podem voltar, para a fila nunca repetir de perto. */
const MIN_REST = 10;
const FIRST_ROUND = 2;

const won = game => game.outcome === 'V';
const lost = game => game.outcome === 'D';
const drew = game => game.outcome === 'E';
const lastOf = view => view.games.at(-1);
const isPlace = (from, to) => view => view.pos >= from && view.pos <= to;

/**
 * Regras por história: `starts` diz se o clube serve para começar; `isGood`, qual final vale;
 * `isSettled` (só em algumas), se o jogo do meio já resolveu tudo e o final sai adiantado.
 */
const STORY_RULES = {
  corte: { starts: view => view.pos === 1 && countRun(view.games, won) >= 3, isGood: view => view.pos === 1, isSettled: view => view.pos !== 1 },
  camisa: { starts: view => view.pos > 1 && countRun(view.games, won) >= 3, isGood: view => won(lastOf(view)), isSettled: view => !won(lastOf(view)) },
  barbeiro: { starts: isPlace(2, 4), isGood: view => view.pos <= 4, isSettled: view => view.pos > 4 },
  estatua: { starts: view => lastOf(view).goalsFor >= 4, isGood: view => won(lastOf(view)) },
  palavra: { starts: view => countRun(view.games, game => !lost(game)) >= 6, isGood: view => !lost(lastOf(view)), isSettled: view => lost(lastOf(view)) },
  gato: { starts: view => view.isFinalAtHome && countRun(view.games, game => game.goalsAgainst === 0) >= 2, isGood: view => lastOf(view).goalsAgainst === 0 },
  fila: { starts: view => view.isFinalAtHome && countRun(view.games, won) >= 2, isGood: view => won(lastOf(view)) },
  padaria: { starts: view => view.isInDanger, isGood: view => !lost(lastOf(view)) },
  mascote: { starts: view => countRun(view.games, lost) >= 3, isGood: view => won(lastOf(view)) },
  cabelo: { starts: view => countRun(view.games, game => game.goalsFor === 0) >= 2, isGood: view => lastOf(view).goalsFor > 0, isSettled: view => lastOf(view).goalsFor > 0 },
  poeta: { starts: view => lastOf(view).goalsAgainst >= 3, isGood: view => lastOf(view).goalsAgainst <= 1 },
  fantasma: { starts: view => view.isFinalAtHome && lastOf(view).isHome && lost(lastOf(view)), isGood: view => won(lastOf(view)) },
  fazenda: { starts: view => !view.isInDanger && countRun(view.games, game => !won(game)) >= 5, isGood: view => !lost(lastOf(view)) },
  lanterna: { starts: view => view.isLast && view.round >= 8, isGood: view => !view.isLast, isSettled: view => !view.isLast },
  fita: { starts: view => lastOf(view).diff <= -4, isGood: view => !lost(lastOf(view)) },
  bar: { starts: isPlace(8, 13), isGood: view => won(lastOf(view)) },
  atalho: { starts: view => !view.isFinalAtHome && isPlace(6, 15)(view), isGood: view => won(lastOf(view)) },
  grupo: { starts: view => isPlace(8, 16)(view) && countRun(view.games, game => !won(game)) >= 2, isGood: view => won(lastOf(view)) },
  empate: { starts: view => countRun(view.games, drew) >= 3, isGood: view => !drew(lastOf(view)), isSettled: view => !drew(lastOf(view)) },
  dieta: { starts: isPlace(6, 15), isGood: view => won(lastOf(view)) },
  drone: { starts: isPlace(6, 15), isGood: view => won(lastOf(view)) },
  retrato: { starts: view => view.lostToFinalRival, isGood: view => won(lastOf(view)) }
};

/** O clube como estava depois da rodada pedida: jogos até ali, posição e o que vem no jogo do final. */
function seeClub(state, clubId, round, finalRound) {
  const league = state.leagues[getClubById(state, clubId).div];
  const { relegateCount } = getDivisionsConfig(state)[league.div];
  const clubCount = Object.keys(league.table).length;
  const isMine = ({ homeId, awayId }) => homeId === clubId || awayId === clubId;
  const roundMatch = league.rounds[round].find(isMine);
  const allGames = getPlayedGames(state, clubId);
  const games = allGames.slice(0, allGames.findIndex(({ match }) => match === roundMatch) + 1);
  const pos = league.table[clubId].posHistory[round];
  const finalMatch = league.rounds[finalRound].find(isMine);
  const isFinalAtHome = finalMatch.homeId === clubId;
  const finalRivalId = isFinalAtHome ? finalMatch.awayId : finalMatch.homeId;
  return {
    round,
    games,
    pos,
    isLast: pos === clubCount,
    isInDanger: pos > clubCount - relegateCount,
    isFinalAtHome,
    finalRivalId,
    lostToFinalRival: games.some(({ kind, rivalId, diff }) => kind === 'league' && rivalId === finalRivalId && diff <= -2)
  };
}

/** As datas com jogo a partir de um ponto do calendário: a primeira é a própria data. */
const getMatchDatesFrom = (state, dateIndex) => state.calendar.slice(dateIndex).filter(isMatchDate);

/** O que a página precisa para montar a parte da história: { id, clubId, rivalId, part, score }. */
function packPart(state, { id, clubId }, part, view) {
  const base = { id, clubId, rivalId: view.finalRivalId, part };
  if (part === 1 || part === 2) return base;
  const { homeId, hg, ag, awayId } = lastOf(view).match;
  return { ...base, score: [homeId, hg, ag, awayId] };
}

/** Segue a história em andamento. Devolve { part, isOver }, com part null quando não há o que contar. */
function continueStory(state, current) {
  const dates = getMatchDatesFrom(state, current.dateIndex);
  const step = dates.indexOf(state.calendar[state.gazette.dateIndex]);
  const isLost = current.year !== state.year || current.clubId === state.followedClubId || step < 1 || step >= CHAPTERS;
  if (isLost) return { part: null, isOver: true };

  const rules = STORY_RULES[current.id];
  const finalRound = dates[CHAPTERS - 1].round;
  // Quem simula várias rodadas de uma vez pode pular o capítulo 2: o jogo do meio conta assim mesmo
  const middle = seeClub(state, current.clubId, dates[1].round, finalRound);
  const isSettled = rules.isSettled?.(middle) ?? false;
  if (step === 1 && !isSettled) return { part: packPart(state, current, 2, middle), isOver: false };
  const view = isSettled ? middle : seeClub(state, current.clubId, finalRound, finalRound);
  return { part: packPart(state, current, rules.isGood(view) ? 'good' : 'bad', view), isOver: true };
}

/** Começa a história que está há mais tempo sem sair, ou devolve null se houver Copa no caminho. */
function startStory(state, log) {
  const { dateIndex, editionNumber } = state.gazette;
  const dates = getMatchDatesFrom(state, dateIndex).slice(0, CHAPTERS);
  if (dates.length < CHAPTERS || dates.some(({ type }) => type !== 'league') || dates[0].round < FIRST_ROUND) return null;

  const busyClubs = new Set([state.followedClubId, ...log.map(({ clubId }) => clubId)]);
  const views = state.clubs.filter(({ id }) => !busyClubs.has(id))
    .map(({ id }) => ({ clubId: id, view: seeClub(state, id, dates[0].round, dates[CHAPTERS - 1].round) }));
  const recent = new Set(log.slice(-MIN_REST).map(({ id }) => id));
  const options = STORIES.filter(({ id }) => !recent.has(id))
    .map(({ id }) => ({ id, lastSeen: log.findIndex(entry => entry.id === id), clubs: views.filter(({ view }) => STORY_RULES[id].starts(view)) }))
    .filter(({ clubs }) => clubs.length > 0)
    .sort((a, b) => a.lastSeen - b.lastSeen || a.clubs.length - b.clubs.length);
  if (options.length === 0) return null;
  const [{ id, clubs }] = options;
  const { clubId, view } = clubs[editionNumber % clubs.length];
  return { story: { id, clubId, year: state.year, dateIndex }, view };
}

/**
 * Anda com as histórias quando uma edição sai: guarda a parte desta edição em
 * state.gazette.story e o andamento em state.gazetteStories.
 */
export function publishStory(state) {
  const { current, log } = state.gazetteStories;
  if (current) {
    const { part, isOver } = continueStory(state, current);
    if (isOver) state.gazetteStories.current = null;
    state.gazette.story = part;
    if (part) return;
  }
  const started = startStory(state, log);
  state.gazette.story = started && packPart(state, started.story, 1, started.view);
  if (!started) return;
  const { id, clubId } = started.story;
  state.gazetteStories = { current: started.story, log: [...log.filter(entry => entry.id !== id), { id, clubId }] };
}

const PART_LABELS = { 1: 'capítulo 1', 2: 'capítulo 2', good: 'final', bad: 'final' };

/** O quadro da edição: { id, club, tag, title, summary, text, stake, game }, ou null. */
export function getStoryPart(state) {
  const { story } = state.gazette;
  if (!story) return null;
  const { id, clubId, rivalId, part, score } = story;
  const { title, summary, recap = summary, chapters, stake, good, bad } = STORIES.find(entry => entry.id === id);
  const nameOf = otherId => getClubById(state, otherId).name;
  const facts = {
    clube: () => nameOf(clubId),
    rival: () => nameOf(rivalId),
    placar: () => `${Math.max(score[1], score[2])} a ${Math.min(score[1], score[2])}`
  };
  const fill = text => text.replace(/\[(\w+)\]/g, (_, key) => facts[key]());
  return {
    id,
    club: getClubById(state, clubId),
    tag: `História em capítulos • ${PART_LABELS[part]}`,
    title,
    summary: part === 1 ? '' : fill(part === 2 ? recap : summary),
    text: fill({ 1: chapters[0], 2: chapters[1], good, bad }[part]),
    stake: { 1: 'Continua na próxima rodada.', 2: stake }[part] ?? '',
    game: score ? `${nameOf(score[0])} ${score[1]} x ${score[2]} ${nameOf(score[3])}.` : ''
  };
}
