/* ==========================================================================
   CONTEÚDO DAS PÁGINAS DO JORNAL "JOGADA!" (Sprint 15 — v1.16.0 e v1.17.0)
   Módulo puro: sem DOM e sem sorteio. Só lê o state, com os jogos e as tabelas que já
   estão no save, para o jornal nunca mudar os resultados.
   ========================================================================== */

import { DIV_NAMES } from './config.js';
import {
  getClubById,
  getClubSeasonGames,
  getCupEliminationStage,
  getDivisionsConfig,
  getSortedStandings,
  summarizeClubGames
} from './engine.js';
import {
  CLUB_REPORTS,
  CLUB_REST_REPORTS,
  HOME_AWAY_NOTES,
  MARKET_JOKES,
  MARKET_TITLES,
  RIVAL_NOTES,
  countOf,
  countPoints,
  pickInTurn
} from './gazette-texts.js';
import { getMarketWindow, ROLES } from './market.js';

/** Até este número de jogos da Copa, os clubes aparecem pelo nome inteiro. */
const MAX_FULL_NAME_MATCHES = 8;
const CUP_COLUMNS = 4;

/** A data da edição atual e os jogos dela: { date, matches }, ou null. */
export function getEditionMatches(state) {
  const date = state.calendar[state.gazette.dateIndex];
  if (date?.type === 'league') return { date, matches: state.leagues.flatMap(league => league.rounds[date.round]) };
  if (date?.type === 'cup') return { date, matches: state.cup.stages[date.stage].matches };
  if (date?.type === 'supercup') return { date, matches: [state.supercup] };
  return null;
}

/** Quem marcou no jogo da manchete, por lado, ou lista vazia se a manchete não é de um jogo. */
export function getHeadlineScorers(state, { homeId, awayId }) {
  const match = getEditionMatches(state)?.matches.find(m => m.homeId === homeId && m.awayId === awayId);
  if (!match?.events) return [];
  return [['home', homeId], ['away', awayId]]
    .map(([side, clubId]) => ({
      club: getClubById(state, clubId),
      goals: match.events.filter(event => event.side === side && event.scorer)
    }))
    .filter(({ goals }) => goals.length > 0);
}

/** As classificações das quatro séries, com a zona de cada posição. */
export function getGazetteTables(state) {
  const divisions = getDivisionsConfig(state);
  return state.leagues.map(league => {
    const { promoteCount, relegateCount } = divisions[league.div];
    const rows = getSortedStandings(league, state.clubs);
    return {
      name: league.name,
      rows: rows.map((row, i) => ({
        club: getClubById(state, row.clubId),
        pos: i + 1,
        points: row.pts,
        goalDiff: row.gp - row.gc,
        zone: i < promoteCount ? 'promo' : i >= rows.length - relegateCount ? 'releg' : null
      }))
    };
  });
}

/** Os resultados da edição, separados em colunas, ou null se a data não existe mais. */
export function getGazetteResults(state) {
  const edition = getEditionMatches(state);
  if (!edition) return null;
  const { date, matches } = edition;

  if (date.type === 'league') {
    return {
      isLeague: true,
      heading: 'A rodada em números',
      title: `Resultados da ${date.round + 1}ª rodada`,
      groups: state.leagues.map(league => ({ name: league.name, matches: league.rounds[date.round] })),
      hasFullNames: false,
      hasPenalties: false
    };
  }

  const hasFullNames = matches.length <= MAX_FULL_NAME_MATCHES;
  const columns = hasFullNames ? Math.min(2, matches.length) : CUP_COLUMNS;
  const size = Math.ceil(matches.length / columns);
  return {
    isLeague: false,
    heading: date.type === 'cup' ? 'A Copa em números' : 'A Supercopa em números',
    title: date.label,
    groups: Array.from({ length: columns }, (_, i) => ({ name: '', matches: matches.slice(i * size, (i + 1) * size) })),
    hasFullNames,
    hasPenalties: matches.some(match => match.ph != null)
  };
}

/* ---------- PÁGINA "SEU CLUBE" ---------- */

/** Diferença de gols que faz de um jogo uma goleada na matéria do clube. */
const BIG_MARGIN = 3;
const MIN_RUN = 3;
const CUP_FINAL = 'Grande Final';
const LAST_GAMES = 6;
const NEIGHBOURS = 6;

const didPlay = ({ match }) => Boolean(match?.played);

/** O jogo pelo lado do clube. Pênaltis contam como empate, igual ao Perfil. */
function seeGame({ kind, label, match }, clubId) {
  const isHome = match.homeId === clubId;
  const [goalsFor, goalsAgainst] = isHome ? [match.hg, match.ag] : [match.ag, match.hg];
  const diff = goalsFor - goalsAgainst;
  return {
    kind,
    label,
    match,
    isHome,
    goalsFor,
    goalsAgainst,
    diff,
    rivalId: isHome ? match.awayId : match.homeId,
    outcome: diff > 0 ? 'V' : diff < 0 ? 'D' : 'E',
    didAdvance: match.winnerId === clubId
  };
}

/** Quantos dos últimos jogos seguidos passam no teste. */
export function countRun(games, test) {
  const firstFail = [...games].reverse().findIndex(game => !test(game));
  return firstFail < 0 ? games.length : firstFail;
}

/** Tipo de matéria que o jogo pede: uma chave de CLUB_REPORTS. */
function getReportKind({ kind, label, diff, isHome, goalsFor, didAdvance }) {
  if (kind === 'supercup') return didAdvance ? 'supercupWin' : 'supercupLoss';
  if (kind === 'cup' && didAdvance) return label === CUP_FINAL ? 'cupTitle' : 'cupPass';
  if (kind === 'cup') return 'cupOut';
  if (diff >= BIG_MARGIN) return 'bigWin';
  if (diff <= -BIG_MARGIN) return 'bigLoss';
  if (diff === 0) return goalsFor === 0 ? 'scoreless' : 'draw';
  if (diff > 0) return isHome ? 'homeWin' : 'awayWin';
  return isHome ? 'homeLoss' : 'awayLoss';
}

function describeGame(club, rival, { kind, label, match, isHome, goalsFor, goalsAgainst, diff, didAdvance }) {
  const place = match.isNeutral ? 'em campo neutro' : isHome ? 'em casa' : 'fora de casa';
  const score = `${Math.max(goalsFor, goalsAgainst)} a ${Math.min(goalsFor, goalsAgainst)}`;
  const verb = diff > 0 ? `venceu o ${rival.name} por ${score}` : diff < 0 ? `perdeu para o ${rival.name} por ${score}` : `empatou com o ${rival.name} em ${score}`;
  const start = `O ${club.name} ${verb}, ${place}`;
  if (kind === 'league') return `${start}.`;

  const shootout = match.ph == null ? '' : `, e ${didAdvance ? 'levou a melhor' : 'caiu'} nos pênaltis por ${Math.max(match.ph, match.pa)} a ${Math.min(match.ph, match.pa)}`;
  if (kind === 'supercup') return `${start}, na decisão da Supercopa${shootout}.`;
  if (label === CUP_FINAL) return `${start}, na final da Copa${shootout}.${didAdvance ? ' É o campeão.' : ''}`;
  return `${start}, pela Copa (${label})${shootout}. ${didAdvance ? 'Está classificado.' : 'Está fora da Copa.'}`;
}

/** Sequências que valem notícia, da mais forte para a mais comum, na matéria e na ficha do adversário. */
const RUNS = [
  { test: game => game.outcome === 'V', report: n => `É a ${n}ª vitória seguida`, scout: n => `Vem de ${n} vitórias seguidas` },
  { test: game => game.outcome === 'D', report: n => `É a ${n}ª derrota seguida`, scout: n => `Vem de ${n} derrotas seguidas` },
  { test: game => game.outcome !== 'D', report: n => `São ${n} jogos sem perder`, scout: n => `Está há ${n} jogos sem perder` },
  { test: game => game.outcome !== 'V', report: n => `Já são ${n} jogos sem vencer`, scout: n => `Está há ${n} jogos sem vencer` }
];

/** A sequência atual por escrito (`style`: 'report' ou 'scout'), ou texto vazio. */
function describeRun(games, style) {
  const run = RUNS.find(({ test }) => countRun(games, test) >= MIN_RUN);
  if (!run) return '';
  const size = countRun(games, run.test);
  const hasCup = games.slice(-size).some(game => game.kind !== 'league');
  return `${run[style](size)}${hasCup ? ', contando a Copa' : ''}.`;
}

const comparePoints = (gap, rival) => (gap === 0 ? `empatado em pontos com o ${rival}` : `a ${countPoints(gap)} do ${rival}`);

/** Onde o clube está na liga e o que isso significa. */
function describeStanding(state, club) {
  const league = state.leagues[club.div];
  const rows = getSortedStandings(league, state.clubs);
  const { promoteCount, relegateCount } = getDivisionsConfig(state)[club.div];
  const pos = rows.findIndex(row => row.clubId === club.id) + 1;
  const { pts, j } = rows[pos - 1];
  const nameAt = place => getClubById(state, rows[place - 1].clubId).name;
  const gapTo = place => Math.abs(rows[place - 1].pts - pts);
  const safePos = rows.length - relegateCount;
  const isOver = j === league.rounds.length;
  const start = `${isOver ? 'Terminou' : 'Está'} em ${pos}º na ${league.name}, com ${countPoints(pts)}`;

  if (isOver) {
    if (pos === 1) return `${start}: é o campeão.`;
    if (pos <= promoteCount) return `${start}, e sobe para a ${DIV_NAMES[club.div - 1]}.`;
    if (pos > safePos) return `${start}, e cai para a ${DIV_NAMES[club.div + 1]}.`;
    return `${start}.`;
  }
  if (pos === 1) return `${start}, ${gapTo(2) === 0 ? 'empatado em pontos com o vice-líder' : `${countPoints(gapTo(2))} à frente do vice-líder`}, o ${nameAt(2)}.`;
  if (pos <= promoteCount) return `${start}, na zona de acesso. O ${promoteCount + 1}º, o ${nameAt(promoteCount + 1)}, tem ${gapTo(promoteCount + 1) === 0 ? 'os mesmos pontos' : `${countPoints(gapTo(promoteCount + 1))} a menos`}.`;
  if (pos > safePos) return `${start}, na zona de rebaixamento, ${comparePoints(gapTo(safePos), `${safePos}º, o ${nameAt(safePos)}`)}.`;
  const goalPlace = promoteCount > 0 ? promoteCount : 1;
  if (relegateCount > 0 && gapTo(safePos + 1) < gapTo(goalPlace)) {
    return `${start}, ${gapTo(safePos + 1) === 0 ? 'empatado em pontos com o' : `${countPoints(gapTo(safePos + 1))} acima do`} ${safePos + 1}º, o ${nameAt(safePos + 1)}, que abre a zona de rebaixamento.`;
  }
  return promoteCount > 0
    ? `${start}, ${comparePoints(gapTo(promoteCount), `${promoteCount}º, o ${nameAt(promoteCount)}, na zona de acesso`)}.`
    : `${start}, ${comparePoints(gapTo(1), `líder, o ${nameAt(1)}`)}.`;
}

/** Por que o clube não jogou na data desta edição. */
function describeRest(state, club, date) {
  if (date?.type === 'supercup') return `A Supercopa fechou a temporada sem o ${club.name}.`;
  const lostIn = getCupEliminationStage(state, club.id);
  return lostIn
    ? `A semana foi da Copa, e o ${club.name} já está fora dela: caiu ${/^(Oitavas|Quartas|Semifinais)/.test(lostIn) ? 'nas' : 'na'} ${lostIn}.`
    : `A semana foi da Copa, e o ${club.name} só entra na ${state.cup.stages[2].name}.`;
}

/** Jogos disputados pelo clube no ano, do mais antigo para o mais novo, vistos pelo lado dele. */
export function getPlayedGames(state, clubId) {
  return getClubSeasonGames(state, clubId).filter(didPlay).map(game => seeGame(game, clubId));
}

/** Matéria do clube nesta edição: { title, facts, joke, quote, by }. Sem jogo, não há frase. */
export function getClubReport(state, club) {
  const { date, matches } = getEditionMatches(state) ?? { matches: [] };
  const games = getPlayedGames(state, club.id);
  const last = games.at(-1);
  const standing = describeStanding(state, club);

  if (!last || !matches.includes(last.match)) {
    return { ...pickInTurn(CLUB_REST_REPORTS, state.gazette.editionNumber), facts: [describeRest(state, club, date), standing] };
  }
  const reportKind = getReportKind(last);
  const seenThisYear = games.slice(0, -1).filter(game => getReportKind(game) === reportKind).length;
  const report = pickInTurn(CLUB_REPORTS[reportKind], seenThisYear + state.year);
  return {
    ...report,
    facts: [describeGame(club, getClubById(state, last.rivalId), last), `${standing} ${describeRun(games, 'report')}`.trim()]
  };
}

/** Os clubes em volta do nosso na tabela, com a mesma forma de getGazetteTables. */
export function getNeighbourTable(state, club) {
  const { name, rows } = getGazetteTables(state)[club.div];
  const idx = rows.findIndex(row => row.club === club);
  const start = Math.max(0, Math.min(idx - Math.floor(NEIGHBOURS / 2), rows.length - NEIGHBOURS));
  return { name, rows: rows.slice(start, start + NEIGHBOURS) };
}

/** Posição em cada rodada e os limites das zonas da série. */
export function getClubCampaign(state, club) {
  const league = state.leagues[club.div];
  const { promoteCount, relegateCount } = getDivisionsConfig(state)[club.div];
  const clubCount = Object.keys(league.table).length;
  return {
    positions: league.table[club.id].posHistory,
    clubCount,
    promoteCount,
    safeCount: relegateCount > 0 ? clubCount - relegateCount : null
  };
}

export function getLastGames(state, club) {
  return getPlayedGames(state, club.id).slice(-LAST_GAMES).map(game => ({ ...game, rival: getClubById(state, game.rivalId) }));
}

/** Próximo jogo do clube: { rival, venue, facts, note }; sem rival quando falta sorteio; null no fim do ano. */
export function getNextGame(state, club) {
  const next = getClubSeasonGames(state, club.id).find(game => !didPlay(game));
  if (!next) return null;
  const competition = { league: DIV_NAMES[club.div], cup: `Copa, ${next.label}`, supercup: 'Supercopa' }[next.kind];
  if (!next.match) return { competition, rival: null };

  const { match } = next;
  const isHome = match.homeId === club.id;
  const rival = getClubById(state, isHome ? match.awayId : match.homeId);
  const table = getGazetteTables(state)[rival.div];
  const { pos, points, goalDiff } = table.rows.find(row => row.club === rival);
  const games = getPlayedGames(state, rival.id);
  const last = games.at(-1);
  const facts = [];
  if (last) {
    const verb = { V: 'Venceu', E: 'Empatou com', D: 'Perdeu para' }[last.outcome];
    const score = `${Math.max(last.goalsFor, last.goalsAgainst)} a ${Math.min(last.goalsFor, last.goalsAgainst)}`;
    facts.push(`${verb} o ${getClubById(state, last.rivalId).name} no último jogo: ${score}.`);
  }
  const run = describeRun(games, 'scout');
  if (run) facts.push(run);
  const met = getPlayedGames(state, club.id).find(game => game.kind === 'league' && game.rivalId === rival.id);
  if (met && next.kind === 'league') {
    facts.push(met.outcome === 'E'
      ? `No turno, empate em ${met.goalsFor} a ${met.goalsAgainst}.`
      : `No turno, deu ${met.outcome === 'V' ? club.name : rival.name}: ${Math.max(met.goalsFor, met.goalsAgainst)} a ${Math.min(met.goalsFor, met.goalsAgainst)}.`);
  }

  const mood = countRun(games, game => game.outcome !== 'D') >= MIN_RUN ? 'hot'
    : countRun(games, game => game.outcome !== 'V') >= MIN_RUN ? 'cold' : 'steady';
  return {
    competition,
    rival,
    venue: match.isNeutral ? 'campo neutro' : isHome ? 'em casa' : 'fora de casa',
    standing: `${pos}º na ${table.name} • ${countPoints(points)} • saldo ${goalDiff}`,
    facts,
    note: pickInTurn(RIVAL_NOTES[mood], state.gazette.editionNumber)
  };
}

/** Quadro do modo Só Futebol: desempenho na liga em casa e fora. */
export function getHomeAwayBox(state, club) {
  const games = getClubSeasonGames(state, club.id).filter(game => game.kind === 'league' && didPlay(game));
  const sides = [true, false].map(isHome => summarizeClubGames(games.filter(({ match }) => (match.homeId === club.id) === isHome), club.id));
  const [homeRate, awayRate] = sides.map(({ j, v, e }) => (j ? (v * 3 + e) / j : 0));
  const key = homeRate === awayRate ? 'even' : homeRate > awayRate ? 'home' : 'away';
  const [title, text] = pickInTurn(HOME_AWAY_NOTES[key], state.gazette.editionNumber);
  const lines = sides.map(({ v, e, d, gp, gc }, i) =>
    `${i === 0 ? 'Em casa' : 'Fora'}: ${v}V ${e}E ${d}D • ${countOf(gp, 'gol', 'gols')} a ${gc}`);
  return { tag: 'Em casa e fora', title, text, lines };
}

const MARKET_NEWS_SHOWN = 4;

/** Notícias do mercado para a capa, só com a janela aberta: as da série do clube do jogador e uma de fora dela. */
export function getMarketNews(state) {
  const { isOpen, key } = getMarketWindow(state);
  if (!isOpen || state.transfers?.key !== key) return [];
  const { deals } = state.transfers;
  const ownDiv = getClubById(state, state.followedClubId)?.div ?? 0;
  const sorted = [...deals.filter(({ div }) => div === ownDiv), ...deals.filter(({ div }) => div !== ownDiv)];
  return sorted.slice(0, MARKET_NEWS_SHOWN).map(({ buyerId, sellerId, attribute }, i) => {
    const [buyer, seller] = [buyerId, sellerId].map(id => getClubById(state, id));
    const jokes = MARKET_JOKES[attribute];
    return { buyer, title: MARKET_TITLES[i % MARKET_TITLES.length](ROLES[attribute], buyer.name, seller.name), joke: jokes[(state.year + i) % jokes.length] };
  });
}
