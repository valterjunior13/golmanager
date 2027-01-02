/* ==========================================================================
   SÚMULAS DOS JOGOS DO JOGADOR (Sprint 26)
   Todo jogo do clube comandado fica guardado para sempre em `state.reports`, do mais antigo ao mais novo. Cada súmula é
   uma lista curta, lida por readReport. Sem DOM e sem sorteio. Posse, chutes, defesas, cartões e postura só existem ao vivo.
   ========================================================================== */

import { getCrowdLevels } from './attendance.js';
import { TACTICS_ORDER } from './config.js';
import { getClubById, getCupFormat, isMatchDate } from './engine.js';

const COMPETITIONS = ['serieA', 'serieB', 'serieC', 'serieD', 'cup', 'supercup'];
const CUP = COMPETITIONS.indexOf('cup');
const SUPERCUP = COMPETITIONS.indexOf('supercup');
const SIDES = ['home', 'away'];
const NO_CROWD = -1;

/** O jogo do clube numa data: { match, competition, round, isNeutral } ou null. `round`: rodada ou fase, a partir de 0. */
function findOwnGame(state, date) {
  const clubId = state.followedClubId;
  if (clubId === null || !date || !isMatchDate(date)) return null;
  const isOwn = match => match.homeId === clubId || match.awayId === clubId;
  const { div } = getClubById(state, clubId);
  const [matches, competition, round] = {
    league: () => [state.leagues[div].rounds[date.round], div, date.round],
    cup: () => [state.cup.stages[date.stage].matches, CUP, date.stage],
    supercup: () => [[state.supercup], SUPERCUP, 0]
  }[date.type]();
  const match = matches.find(isOwn);
  return match ? { match, competition, round, isNeutral: competition === SUPERCUP || Boolean(match.isNeutral) } : null;
}

const packGoals = events => events.flatMap(({ min, side, scorer }) => [min, SIDES.indexOf(side), scorer]);
const packCards = cards => cards.flatMap(({ min, side, isRed, actor }) => [min, SIDES.indexOf(side), isRed ? 1 : 0, actor]);

/**
 * [ano, data, competição, rodada, mandante, visitante, neutro?, clube do jogador, gols, gols, pênaltis, pênaltis, lotação, lotação,
 *  [minuto, lado, autor...], e, só ao vivo: [posse da casa, chutes, chutes, defesas, defesas, postura, [minuto, lado, vermelho?, nome...]]]
 */
function packReport(state, dateIdx, { match, competition, round, isNeutral }, crowd, live) {
  const row = [
    state.year, dateIdx, competition, round, match.homeId, match.awayId, isNeutral ? 1 : 0, SIDES.indexOf(match.homeId === state.followedClubId ? 'home' : 'away'),
    match.hg, match.ag, match.ph ?? -1, match.pa ?? -1, crowd?.home ?? NO_CROWD, crowd?.away ?? NO_CROWD, packGoals(match.events ?? [])
  ];
  if (live) {
    const { stats: { possession, shots, saves }, tactic, cards } = live;
    row.push([possession.home, shots.home, shots.away, saves.home, saves.away, TACTICS_ORDER.indexOf(tactic), packCards(cards)]);
  }
  return row;
}

/** Antes dos jogos da data: o jogo do clube do jogador e a lotação, que depende da tabela de agora. Devolve null se ele não joga. */
export function openReport(state) {
  const dateIdx = state.dateIndex;
  const game = findOwnGame(state, state.calendar[dateIdx]);
  if (!game) return null;
  const { homeId, awayId } = game.match;
  return { dateIdx, game, crowd: getCrowdLevels(state, state.calendar[dateIdx], { homeId, awayId, isNeutral: game.isNeutral }) };
}

/** Depois dos jogos: guarda a súmula. `live`: { stats, tactic, cards }, se a partida foi ao vivo. */
export function saveReport(state, opening, live = null) {
  if (opening) state.reports.push(packReport(state, opening.dateIdx, opening.game, opening.crowd, live));
}

/** Save anterior à v1.57.0: as súmulas que ainda dá para montar, com os jogos do ano em curso. */
export function startReports(state) {
  state.reports = [];
  state.calendar.slice(0, state.dateIndex).forEach((date, dateIdx) => {
    const game = findOwnGame(state, date);
    if (game?.match.played) state.reports.push(packReport(state, dateIdx, game, null, null));
  });
}

const chunk = (list, size) => Array.from({ length: list.length / size }, (_, i) => list.slice(i * size, (i + 1) * size));

/** A súmula por extenso. `live` é null nos jogos simulados; `crowd`, nos anteriores à v1.57.0. */
export function readReport(row) {
  const [year, dateIdx, competition, round, homeId, awayId, isNeutral, side, hg, ag, ph, pa, crowdHome, crowdAway, goals, live] = row;
  return {
    year, dateIdx, round, homeId, awayId, hg, ag,
    competition: COMPETITIONS[competition],
    isNeutral: Boolean(isNeutral),
    side: SIDES[side],
    ph: ph < 0 ? null : ph,
    pa: pa < 0 ? null : pa,
    crowd: crowdHome === NO_CROWD ? null : { home: crowdHome, away: crowdAway },
    goals: chunk(goals, 3).map(([min, goalSide, scorer]) => ({ min, side: SIDES[goalSide], scorer })),
    live: live ? {
      possession: { home: live[0], away: 100 - live[0] },
      shots: { home: live[1], away: live[2] },
      saves: { home: live[3], away: live[4] },
      tactic: TACTICS_ORDER[live[5]] ?? null,
      cards: chunk(live[6], 4).map(([min, cardSide, isRed, actor]) => ({ min, side: SIDES[cardSide], isRed: Boolean(isRed), actor }))
    } : null
  };
}

/** Posição da súmula de um jogo deste ano em `state.reports`, ou -1. */
export function findReport(state, dateIdx, { homeId, awayId }) {
  return state.reports.findLastIndex(row => row[0] === state.year && row[1] === dateIdx && row[4] === homeId && row[5] === awayId);
}

/** Súmulas entre dois clubes, da mais nova para a mais antiga: [{ index, ...súmula }]. */
export function getReportsBetween(state, a, b) {
  const isPair = row => (row[4] === a && row[5] === b) || (row[4] === b && row[5] === a);
  return state.reports.map((row, index) => (isPair(row) ? { index, ...readReport(row) } : null)).filter(Boolean).reverse();
}

/** Anos com súmula, do mais novo para o mais antigo. */
export const getReportYears = state => [...new Set(state.reports.map(([year]) => year))].reverse();
export const getYearReports = (state, year) => state.reports
  .map((row, index) => (row[0] === year ? { index, ...readReport(row) } : null)).filter(Boolean);

/** "12ª rodada", "Copa, Oitavas" ou "Supercopa". */
export function getReportTitle(state, { competition, round }) {
  if (competition === 'cup') return `Copa, ${(getCupFormat(state).stageNames[round] ?? `fase ${round + 1}`).replace(' de Final', '')}`;
  return competition === 'supercup' ? 'Supercopa' : `${round + 1}ª rodada`;
}

const isCount = value => Number.isInteger(value) && value >= 0;
const isList = (list, size, isName) => Array.isArray(list) && list.length % size === 0 && list.every((value, i) => (isName(i % size) ? typeof value === 'string' : isCount(value)));

/** Súmulas vindas de um save, ou null se não houver. A que estiver quebrada fica de fora. */
export function pickReports(reports, clubs) {
  if (!Array.isArray(reports)) return null;
  const ids = new Set(clubs.map(({ id }) => id));
  return reports.filter(row => Array.isArray(row) && row.slice(0, 10).every(isCount) && row.slice(10, 14).every(Number.isInteger) &&
    ids.has(row[4]) && ids.has(row[5]) && COMPETITIONS[row[2]] && SIDES[row[7]] && isList(row[14], 3, i => i === 2) &&
    (row.length === 15 || (Array.isArray(row[15]) && row[15].slice(0, 5).every(isCount) && Number.isInteger(row[15][5]) && isList(row[15][6], 4, i => i === 3))));
}
