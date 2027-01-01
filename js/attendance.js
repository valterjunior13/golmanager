/* ==========================================================================
   LOTAÇÃO DO ESTÁDIO (Sprint 23.1)
   Quanta gente cada torcida leva ao jogo, em cinco níveis, pela fase, pela tabela e pelo peso da partida. Só leitura,
   sem DOM, sem sorteio e sem campo novo no save. O resultado do jogo nunca depende daqui.
   ========================================================================== */

import { getClubById, getSortedStandings } from './engine.js';

/** Do mais vazio ao mais cheio. O nível é a posição nesta lista. */
export const CROWD_LEVELS = ['Quase vazio', 'Pouca gente', 'Médio', 'Cheio', 'Lotado'];
export const FULL_HOUSE = CROWD_LEVELS.length - 1;
/** Pontos a partir dos quais a torcida sobe um nível. */
const LEVEL_CUTS = [20, 40, 62, 82];

const BASE = { home: 50, away: 46 };
const FORM = { games: 5, win: 6, loss: -6 };
/** Posição na tabela: [última posição da faixa, pontos]. Pesa por inteiro a partir da 8ª rodada. */
const TABLE_POINTS = [[4, 16], [8, 7], [12, 0], [16, -7], [Infinity, -14]];
const TABLE_ROUNDS = 8;
/** Visitante bem mais forte que a média da série, estreia em casa e reta final. */
const STRONG_RIVAL = { gap: 5, points: 8 };
const OPENING_DAY = 10;
const LAST_ROUNDS = { rounds: 4, points: 8 };
/** Copa: o time da casa ou, em campo neutro, os dois. A Supercopa vale como uma semifinal. */
const CUP = { base: 6, perStage: 5, supercupStage: 5 };

const getLeagueOf = (state, clubId) => state.leagues[getClubById(state, clubId).div];

/** Últimos jogos e posição na liga. */
function getMoodPoints(state, clubId) {
  const league = getLeagueOf(state, clubId);
  const { form, j } = league.table[clubId];
  const recent = form.slice(-FORM.games).reduce((sum, result) => sum + (result === 'V' ? FORM.win : result === 'D' ? FORM.loss : 0), 0);
  const position = getSortedStandings(league, state.clubs).findIndex(row => row.clubId === clubId) + 1;
  const [, table] = TABLE_POINTS.find(([last]) => position <= last);
  return recent + table * Math.min(1, j / TABLE_ROUNDS);
}

function getLeaguePoints(state, league, round, { awayId }) {
  const late = league.rounds.length - round <= LAST_ROUNDS.rounds ? LAST_ROUNDS.points : 0;
  const clubs = state.clubs.filter(club => club.div === league.div);
  const average = clubs.reduce((sum, club) => sum + club.str, 0) / clubs.length;
  const isBigGame = getClubById(state, awayId).str - average >= STRONG_RIVAL.gap;
  return { home: late + (isBigGame ? STRONG_RIVAL.points : 0) + (round === 0 ? OPENING_DAY : 0), away: late };
}

/** O que a partida vale para cada torcida. */
function getOccasionPoints(state, date, game) {
  if (date.type === 'league') return getLeaguePoints(state, getLeagueOf(state, game.homeId), date.round, game);
  const points = CUP.base + (date.type === 'cup' ? date.stage : CUP.supercupStage) * CUP.perStage;
  return { home: points, away: game.isNeutral ? points : 0 };
}

const toLevel = points => LEVEL_CUTS.filter(cut => points >= cut).length;

/** Nível de cada torcida, { home, away }, de um jogo marcado para `date`. `game`: { homeId, awayId, isNeutral }. */
export function getCrowdLevels(state, date, game) {
  const occasion = getOccasionPoints(state, date, game);
  // Em campo neutro não há dono da casa
  const awayBase = game.isNeutral ? BASE.home : BASE.away;
  return {
    home: toLevel(BASE.home + getMoodPoints(state, game.homeId) + occasion.home),
    away: toLevel(awayBase + getMoodPoints(state, game.awayId) + occasion.away)
  };
}
