/* ==========================================================================
   BOCA DO TÚNEL, PÁGINA 4 DO "JOGADA!": ESCOLHA DOS TEXTOS (Sprint 15.3 — v1.18.0)
   Módulo puro: sem DOM e sem sorteio, para o jornal nunca mudar os resultados.
   A escolha é feita quando a edição sai e fica em state.gazette.tunnel.
   ========================================================================== */

import { getClubById, getDivisionsConfig, getSortedStandings, isMatchDate } from './engine.js';
import { countRun, getEditionMatches, getPlayedGames } from './gazette-pages.js';
import { goalWord, pickInTurn } from './gazette-texts.js';
import { CLASSIFIEDS, CORRECTIONS, HOROSCOPES, INTERVIEWS, LETTERS } from './gazette-tunnel-texts.js';

const EDITIONS_PER_YEAR = 46;
/** Avanço da fila de cartas por ano: um pouco acima das que saem (58 a 62), para a virada não repetir nenhuma. */
const LETTERS_PER_YEAR = 66;
const BLOWOUT_MARGIN = 4;
const GOAL_FEAST = 7;
const UPSET_GAP = 7;
const CLEAR_LEAD = 5;
const LAST_ROUNDS = 6;
const SLUMP = 5;
const REVENGE_MARGIN = 3;

const maxBy = (list, score) => list.reduce((best, item) => (best === null || score(item) > score(best) ? item : best), null);

/** O jogo pelo lado de um dos clubes. */
const seeAs = (match, clubId) => ({ clubId, rivalId: clubId === match.homeId ? match.awayId : match.homeId, match });
const getScorerSide = match => (match.hg > match.ag ? match.homeId : match.awayId);
const getBeatenSide = match => (match.hg > match.ag ? match.awayId : match.homeId);
const marginOf = match => Math.abs(match.hg - match.ag);

function findUpset({ state, matches }) {
  const gapOf = match => getClubById(state, getBeatenSide(match)).str - getClubById(state, getScorerSide(match)).str;
  return maxBy(matches.filter(match => marginOf(match) > 0 && gapOf(match) >= UPSET_GAP), gapOf);
}

/** O líder com maior folga entre as quatro séries, faltando ao menos `minLeft` rodadas. */
function findClearLeader({ standings, left }, minLeft) {
  if (left < minLeft) return null;
  const leadOf = rows => rows[0].pts - rows[1].pts;
  const rows = maxBy(standings.filter(table => leadOf(table) >= CLEAR_LEAD), leadOf);
  return rows && { clubId: rows[0].clubId, left };
}

/** Último clube fora do Z4 que ainda pode ser alcançado, na série mais apertada. */
function findThreatened({ standings, divisions, left }) {
  if (left < 1 || left > LAST_ROUNDS) return null;
  const races = standings.map((rows, div) => ({ rows, relegateCount: divisions[div].relegateCount }))
    .filter(({ relegateCount }) => relegateCount > 0)
    .map(({ rows, relegateCount }) => ({ safe: rows.at(-relegateCount - 1), chaser: rows.at(-relegateCount) }));
  const race = maxBy(races, ({ safe, chaser }) => chaser.pts - safe.pts);
  return race.safe.pts - race.chaser.pts <= left * 3 ? { clubId: race.safe.clubId } : null;
}

/** Na reta final, um time sem objetivo que tirou ponto de quem briga por algo. */
function findSpoiler({ state, date, standings, divisions, left }) {
  if (left < 1 || left >= LAST_ROUNDS) return null;
  for (const [div, rows] of standings.entries()) {
    const placeOf = clubId => rows.findIndex(row => row.clubId === clubId) + 1;
    const { relegateCount } = divisions[div];
    const isFighting = place => place <= 5 || (relegateCount > 0 && place > rows.length - relegateCount - 1);
    const isIdle = place => place >= 9 && place <= 13;
    for (const match of state.leagues[div].rounds[date.round]) {
      const [home, away] = [placeOf(match.homeId), placeOf(match.awayId)];
      if (isIdle(home) && isFighting(away) && match.hg >= match.ag) return seeAs(match, match.homeId);
      if (isIdle(away) && isFighting(home) && match.ag >= match.hg) return seeAs(match, match.awayId);
    }
  }
  return null;
}

/** Quem venceu agora o time que o tinha goleado no turno. */
function findRevenge({ state, date }) {
  const rematches = state.leagues.flatMap(league => league.rounds[date.round].filter(match => marginOf(match) > 0).map(match => {
    const first = league.rounds.slice(0, date.round).flat().find(({ homeId, awayId }) => homeId === match.awayId && awayId === match.homeId);
    const wasBeaten = first && marginOf(first) >= REVENGE_MARGIN && getBeatenSide(first) === getScorerSide(match);
    return wasBeaten ? { ...seeAs(match, getScorerSide(match)), goals: Math.max(first.hg, first.ag) } : null;
  })).filter(Boolean);
  return maxBy(rematches, ({ goals }) => goals);
}

/** Clube do Z4 com a maior fila de jogos sem vencer, contando a Copa. */
function findSlump({ state, standings, divisions }) {
  const slumps = standings.flatMap((rows, div) => rows.slice(rows.length - divisions[div].relegateCount))
    .map(({ clubId }) => ({ clubId, size: countRun(getPlayedGames(state, clubId), game => game.outcome !== 'V') }))
    .filter(({ size }) => size >= SLUMP);
  return maxBy(slumps, ({ size }) => size);
}

/** Véspera da final da Copa ou da última rodada: um dos clubes que decidem algo. */
function findEve({ state, standings, left }) {
  const next = state.calendar.slice(state.gazette.dateIndex + 1).find(isMatchDate);
  if (next?.type === 'cup' && next.stage === state.cup.stages.length - 1) {
    return { clubId: state.cup.stages[next.stage - 1].matches[0].winnerId };
  }
  if (left !== 1) return null;
  const closest = maxBy(standings, rows => rows[1].pts - rows[0].pts);
  return { clubId: closest[1].clubId };
}

/** Fim da liga: um time do meio da tabela, que não está na final da Copa. */
function findOnVacation({ state, standings, left }) {
  if (left !== 0) return null;
  const finalists = state.cup.stages.at(-2).matches.map(({ winnerId }) => winnerId);
  const rows = pickInTurn(standings, state.year);
  return { clubId: rows.slice(9).find(({ clubId }) => !finalists.includes(clubId)).clubId };
}

/** O último jogo do clube do jogador, se ele jogou nesta edição e o jogo passa no teste. */
function findMyGame({ state, matches }, test) {
  if (state.followedClubId === null) return null;
  const game = getPlayedGames(state, state.followedClubId).at(-1);
  return game && matches.includes(game.match) && test(game) ? seeAs(game.match, state.followedClubId) : null;
}

const isLeague = ({ date }) => date.type === 'league';
const isCup = ({ date }) => date.type === 'cup';

/**
 * Situações das entrevistas, da mais rara para a mais comum. Cada `find` devolve
 * { clubId, rivalId, match, goals, left }, só com o que a entrevista usa, ou null.
 * As raras (`isRare`) saem na hora; as outras esperam a vez.
 */
const SITUATIONS = [
  { when: 'supercup', isRare: true, find: ({ date, matches }) => (date.type === 'supercup' ? seeAs(matches[0], matches[0].winnerId) : null) },
  { when: 'seasonOver', isRare: true, find: context => (isLeague(context) ? findOnVacation(context) : null) },
  {
    when: 'cupUpset',
    isRare: true,
    find: context => {
      if (!isCup(context)) return null;
      const divOf = clubId => getClubById(context.state, clubId).div;
      const gapOf = ({ homeId, awayId, winnerId }) => divOf(winnerId) - divOf(winnerId === homeId ? awayId : homeId);
      const match = maxBy(context.matches.filter(cupMatch => gapOf(cupMatch) > 0), gapOf);
      return match && seeAs(match, match.winnerId);
    }
  },
  { when: 'eve', isRare: true, find: findEve },
  { when: 'spoiler', isRare: true, find: context => (isLeague(context) ? findSpoiler(context) : null) },
  { when: 'revenge', isRare: true, find: context => (isLeague(context) ? findRevenge(context) : null) },
  ...[['shootoutLoss', false], ['shootoutWin', true]].map(([when, isWinner]) => ({
    when,
    isRare: true,
    find: context => {
      const match = isCup(context) && context.matches.find(({ ph }) => ph != null);
      if (!match) return null;
      const { homeId, awayId, winnerId } = match;
      return seeAs(match, isWinner ? winnerId : winnerId === homeId ? awayId : homeId);
    }
  })),
  { when: 'lastRounds', find: context => (isLeague(context) ? findThreatened(context) : null) },
  { when: 'myAwayWin', find: context => findMyGame(context, ({ outcome, isHome, match }) => outcome === 'V' && !isHome && !match.isNeutral) },
  { when: 'myHomeWin', find: context => findMyGame(context, ({ outcome, isHome, match }) => outcome === 'V' && isHome && !match.isNeutral) },
  { when: 'myLoss', find: context => findMyGame(context, ({ outcome }) => outcome === 'D') },
  { when: 'myDraw', find: context => findMyGame(context, ({ outcome, kind }) => outcome === 'E' && kind === 'league') },
  {
    when: 'goalFeast',
    find: ({ matches }) => {
      const totalOf = ({ hg, ag }) => hg + ag;
      const match = maxBy(matches.filter(game => totalOf(game) >= GOAL_FEAST), totalOf);
      return match && { ...seeAs(match, match.homeId), goals: totalOf(match) };
    }
  },
  { when: 'upsetWin', find: context => { const match = isLeague(context) && findUpset(context); return match ? seeAs(match, getScorerSide(match)) : null; } },
  { when: 'upsetLoss', find: context => { const match = isLeague(context) && findUpset(context); return match ? seeAs(match, getBeatenSide(match)) : null; } },
  { when: 'clearLeader', find: context => (isLeague(context) ? findClearLeader(context, 5) : null) },
  { when: 'leaderFans', find: context => (isLeague(context) ? findClearLeader(context, 1) : null) },
  {
    when: 'blowout',
    find: ({ matches }) => {
      const match = maxBy(matches.filter(game => marginOf(game) >= BLOWOUT_MARGIN), marginOf);
      return match && seeAs(match, getBeatenSide(match));
    }
  },
  {
    when: 'scoreless',
    find: ({ matches }) => {
      const match = matches.find(({ hg, ag, ph }) => hg + ag === 0 && ph == null);
      return match ? seeAs(match, match.awayId) : null; // o texto fala do hotel: é o visitante
    }
  },
  { when: 'slump', find: context => (isLeague(context) ? findSlump(context) : null) }
];

/** Guarda só o necessário para montar a entrevista de novo: clubes, placar e números. */
function packInterview({ id }, facts) {
  if (!facts) return { id };
  const { clubId, rivalId, match, goals, left } = facts;
  return { id, clubId, rivalId, score: match && [match.homeId, match.hg, match.ag, match.awayId, match.ph, match.pa], goals, left };
}

/** A entrevista da edição, ou null quando a página fica com duas cartas. */
function pickInterview(state, seen) {
  const { date, matches } = getEditionMatches(state);
  const turn = state.gazette.editionNumber;
  const editionOfYear = (turn - 1) % EDITIONS_PER_YEAR + 1;
  const context = {
    state,
    date,
    matches,
    standings: state.leagues.map(league => getSortedStandings(league, state.clubs)),
    divisions: getDivisionsConfig(state),
    left: date.type === 'league' ? state.leagues[0].rounds.length - 1 - date.round : null
  };
  const fresh = INTERVIEWS.filter(({ id, isCareerOnly, fromEdition = 1 }) =>
    !seen.includes(id) && !(isCareerOnly && state.pureMode) && editionOfYear >= fromEdition);
  const findFor = isRare => SITUATIONS.filter(situation => Boolean(situation.isRare) === isRare).flatMap(({ when, find }) => {
    const options = fresh.filter(interview => interview.when === when);
    const facts = options.length > 0 ? find(context) : null;
    return facts ? options.map(interview => packInterview(interview, facts)) : [];
  });

  const [rare] = findFor(true);
  if (rare) return rare;
  if (turn % 3 === 2) return null;
  const common = findFor(false);
  const general = fresh.filter(({ when }) => when === 'any').map(interview => packInterview(interview, null));
  const [first, second] = turn % 4 === 0 ? [general, common] : [common, general];
  const pool = first.length > 0 ? first : second;
  return pool.length > 0 ? pickInTurn(pool, turn + state.year) : null;
}

/**
 * Escolhe os textos da edição que acabou de sair: { interview, letters, seen }.
 * `previous` é a escolha da edição anterior, ou undefined na primeira do ano: é assim
 * que nenhuma entrevista se repete no ano e as cartas seguem a fila.
 */
export function buildTunnel(state, previous) {
  const seen = previous?.seen ?? [];
  const interview = pickInterview(state, seen);
  const firstLetter = previous ? previous.letters.at(-1) + 1 : state.year * LETTERS_PER_YEAR;
  return {
    interview,
    letters: (interview ? [firstLetter] : [firstLetter, firstLetter + 1]).map(turn => turn % LETTERS.length),
    seen: interview ? [...seen, interview.id] : seen
  };
}

/** Fila de uma lista: a cada volta, começa alguns textos adiante, para as seções não repetirem o mesmo par. */
const pickShifted = (list, turn, shift) => pickInTurn(list, turn + Math.floor(turn / list.length) * shift);

function describeInterview(state, { id, clubId, rivalId, score, goals, left }) {
  const { title, who, art, talk } = INTERVIEWS.find(interview => interview.id === id);
  const nameOf = otherId => getClubById(state, otherId).name;
  const facts = {
    clube: () => nameOf(clubId),
    rival: () => nameOf(rivalId),
    placar: () => `${Math.max(score[1], score[2])} a ${Math.min(score[1], score[2])}`,
    gols: () => (id === 'revanche' ? goalWord(goals) : goals),
    faltam: () => left
  };
  const describeMatch = ([homeId, hg, ag, awayId, ph, pa]) =>
    `${nameOf(homeId)} ${hg} x ${ag} ${nameOf(awayId)}${ph == null ? '' : `, com ${ph} x ${pa} nos pênaltis`}`;
  const fill = text => text.replace(/\[(\w+)\]/g, (_, key) => facts[key]());
  return {
    title,
    art,
    who: fill(who),
    game: score ? describeMatch(score) : '',
    talk: talk.map(lines => lines.map(fill))
  };
}

/** O conteúdo da página 4. Um save anterior à v1.18.0 ainda não tem a escolha: ela é feita na hora. */
export function getTunnelPage(state) {
  const { editionNumber, tunnel = buildTunnel(state) } = state.gazette;
  return {
    interview: tunnel.interview && describeInterview(state, tunnel.interview),
    letters: tunnel.letters.map(index => LETTERS[index]),
    correction: pickShifted(CORRECTIONS, editionNumber, 0),
    classified: pickShifted(CLASSIFIEDS, editionNumber, 1),
    horoscope: pickShifted(HOROSCOPES, editionNumber, 2)
  };
}
