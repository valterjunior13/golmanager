/* ==========================================================================
   CONTEÚDO DAS PÁGINAS DO JORNAL "JOGADA!" (Sprint 15.1 — v1.16.0)
   Módulo puro: sem DOM e sem sorteio. Só lê o state, com os jogos e as tabelas que já
   estão no save, para o jornal nunca mudar os resultados.
   ========================================================================== */

import { getClubById, getDivisionsConfig, getSortedStandings } from './engine.js';

/** Até este número de jogos da Copa, os clubes aparecem pelo nome inteiro. */
const MAX_FULL_NAME_MATCHES = 8;
const CUP_COLUMNS = 4;

/** A data da edição atual e os jogos dela: { date, matches }, ou null. */
function getEditionMatches(state) {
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
