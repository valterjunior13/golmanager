/* ==========================================================================
   CONFRONTO DIRETO (Sprint 26)
   Vitórias, empates, derrotas e gols entre quaisquer dois clubes. O save guarda só os anos fechados; o ano em curso é
   somado na hora, lido dos jogos que já estão lá. Pênaltis contam como empate. Sem DOM e sem sorteio.
   state.meetings = [par, vitórias do menor id, empates, derrotas, gols dele, gols do outro, par, ...], lista corrida para pesar pouco.
   ========================================================================== */

/** O par vira um número só: menor id x PAIR_BASE + maior id. */
const PAIR_BASE = 1000;
const ROW = 6;
/** Freguês: jogos no mínimo, parte de vitórias e quantas vitórias a mais que derrotas. Carrasco é o inverso. */
export const CUSTOMER = { games: 6, share: 0.6, margin: 4 };

const getPair = (a, b) => Math.min(a, b) * PAIR_BASE + Math.max(a, b);

/** Todos os jogos já disputados no ano em curso. */
const getYearMatches = state => [
  ...state.leagues.flatMap(({ rounds }) => rounds.flat()),
  ...state.cup.stages.flatMap(({ matches }) => matches),
  state.supercup
].filter(({ played }) => played);

function addMatch(row, { homeId, awayId, hg, ag }) {
  const [own, other] = homeId < awayId ? [hg, ag] : [ag, hg];
  row[own > other ? 0 : own === other ? 1 : 2] += 1;
  row[3] += own;
  row[4] += other;
}

/** Soma o ano que acabou à lista guardada. Chamar uma vez, antes de a virada sortear os jogos novos. */
export function closeMeetings(state) {
  const totals = new Map();
  for (let i = 0; i < state.meetings.length; i += ROW) totals.set(state.meetings[i], state.meetings.slice(i + 1, i + ROW));
  for (const match of getYearMatches(state)) {
    const pair = getPair(match.homeId, match.awayId);
    if (!totals.has(pair)) totals.set(pair, [0, 0, 0, 0, 0]);
    addMatch(totals.get(pair), match);
  }
  state.meetings = [...totals].flat(2);
}

const toDuel = ([v, e, d, gp, gc], isLow) => (isLow ? { j: v + e + d, v, e, d, gp, gc } : { j: v + e + d, v: d, e, d: v, gp: gc, gc: gp });

/** Retrospecto do clube contra cada adversário que já enfrentou: Map de id para { j, v, e, d, gp, gc }, do lado dele. */
export function getDuels(state, clubId) {
  const totals = new Map();
  const getRow = rivalId => {
    if (!totals.has(rivalId)) totals.set(rivalId, [0, 0, 0, 0, 0]);
    return totals.get(rivalId);
  };
  for (let i = 0; i < state.meetings.length; i += ROW) {
    const [low, high] = [Math.floor(state.meetings[i] / PAIR_BASE), state.meetings[i] % PAIR_BASE];
    if (low === clubId || high === clubId) totals.set(low === clubId ? high : low, state.meetings.slice(i + 1, i + ROW));
  }
  for (const match of getYearMatches(state)) {
    if (match.homeId === clubId) addMatch(getRow(match.awayId), match);
    else if (match.awayId === clubId) addMatch(getRow(match.homeId), match);
  }
  return new Map([...totals].map(([rivalId, row]) => [rivalId, toDuel(row, clubId < rivalId)]));
}

const EMPTY_DUEL = Object.freeze({ j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 });
export const getDuel = (state, clubId, rivalId) => getDuels(state, clubId).get(rivalId) ?? EMPTY_DUEL;

/** 'customer' (freguês), 'nemesis' (carrasco) ou null, do lado de quem o retrospecto é. */
export function judgeDuel({ j, v, d }) {
  const dominates = (wins, losses) => j >= CUSTOMER.games && wins / j >= CUSTOMER.share && wins - losses >= CUSTOMER.margin;
  if (dominates(v, d)) return 'customer';
  return dominates(d, v) ? 'nemesis' : null;
}

/** Retrospecto vindo de um save, ou lista vazia se ela estiver quebrada. */
export function pickMeetings(meetings) {
  const isSound = Array.isArray(meetings) && meetings.length % ROW === 0 && meetings.every(value => Number.isInteger(value) && value >= 0);
  return isSound ? meetings : [];
}
