/* ==========================================================================
   LOTAÇÃO DO ESTÁDIO (Sprint 23)
   Quanta gente cada torcida leva ao jogo, em cinco níveis, pela fase, pela tabela e pelo peso da partida, e o motivo
   que mais pesou. Só leitura,
   sem DOM, sem sorteio e sem campo novo no save. O resultado do jogo nunca depende daqui.
   ========================================================================== */

import { getClubById, getSortedStandings } from './engine.js';
import { isDerby } from './rivals.js';
import { getTicketId, TICKETS } from './stadium.js';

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
/** Até esta rodada, sem nada que pese, o motivo é o ano no começo. */
const EARLY_ROUNDS = 3;
/** Visitante bem mais forte que a média da série, estreia em casa e reta final. */
const STRONG_RIVAL = { gap: 5, points: 8 };
const OPENING_DAY = 10;
const LAST_ROUNDS = { rounds: 4, points: 8 };
/** Em dia de clássico, as duas torcidas sobem um nível, sempre, até o lotado. */
const DERBY_LEVELS = 1;
/** Copa: o time da casa ou, em campo neutro, os dois. A Supercopa vale como uma semifinal. */
const CUP = { base: 6, perStage: 5, supercupStage: 5 };

const getLeagueOf = (state, clubId) => state.leagues[getClubById(state, clubId).div];

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/** Motivos de uma torcida, como { points, text }. Sem `text`, o motivo conta pontos e não é mostrado. */
function getMoodFactors(state, clubId) {
  const league = getLeagueOf(state, clubId);
  const { form, j } = league.table[clubId];
  const recent = form.slice(-FORM.games);
  const [wins, losses] = ['V', 'D'].map(letter => recent.filter(result => result === letter).length);
  const position = getSortedStandings(league, state.clubs).findIndex(row => row.clubId === clubId) + 1;
  const [last, table] = TABLE_POINTS.find(([end]) => position <= end);
  const results = wins > losses ? plural(wins, 'vitória', 'vitórias') : plural(losses, 'derrota', 'derrotas');
  const zone = last === TABLE_POINTS[0][0] ? 'time entre os 4 primeiros' : last === Infinity ? 'time entre os 4 últimos' : null;
  return [
    { points: wins * FORM.win + losses * FORM.loss, text: `${results} ${recent.length === 1 ? 'no último jogo' : `nos últimos ${recent.length} jogos`}` },
    { points: table * Math.min(1, j / TABLE_ROUNDS), text: zone }
  ];
}

function getLeagueFactors(state, league, round, { awayId }) {
  const late = league.rounds.length - round <= LAST_ROUNDS.rounds ? [{ points: LAST_ROUNDS.points, text: 'reta final do campeonato' }] : [];
  const clubs = state.clubs.filter(club => club.div === league.div);
  const average = clubs.reduce((sum, club) => sum + club.str, 0) / clubs.length;
  const home = [...late];
  if (getClubById(state, awayId).str - average >= STRONG_RIVAL.gap) home.push({ points: STRONG_RIVAL.points, text: 'adversário forte' });
  if (round === 0) home.push({ points: OPENING_DAY, text: 'estreia em casa' });
  return { home, away: late };
}

/** O que a partida vale para cada torcida. */
function getOccasionFactors(state, date, game) {
  if (date.type === 'league') return getLeagueFactors(state, getLeagueOf(state, game.homeId), date.round, game);
  const isCup = date.type === 'cup';
  const stagesLeft = isCup ? state.cup.stages.length - 1 - date.stage : 0;
  const factor = {
    points: CUP.base + (isCup ? date.stage : CUP.supercupStage) * CUP.perStage,
    text: ['decisão', 'semifinal da Copa'][stagesLeft] ?? 'jogo de Copa'
  };
  return { home: [factor], away: game.isNeutral ? [factor] : [] };
}

/** O preço do ingresso só existe no clube do jogador, e só em casa. */
function getTicketFactors(state, { homeId, isNeutral }, ticketId) {
  if (isNeutral || homeId !== state.followedClubId) return [];
  const { crowd, reason } = TICKETS[ticketId ?? getTicketId(getClubById(state, homeId))];
  return crowd ? [{ points: crowd, text: reason }] : [];
}

/** O motivo que mais pesou para o lado em que a torcida ficou: a mais ou a menos que o normal dela. */
function getReason(factors, total, gamesPlayed) {
  const [main] = factors.filter(({ points, text }) => text && points * total > 0).sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
  return main?.text ?? (gamesPlayed <= EARLY_ROUNDS ? 'o ano está só começando' : 'campanha regular');
}

/**
 * As duas torcidas de um jogo marcado para `date`: { home, away }, cada uma com o nível e o motivo, { level, reason }.
 * `game`: { homeId, awayId, isNeutral }. `ticketId`: outro preço de ingresso, para comparar.
 */
export function getCrowd(state, date, game, ticketId = null) {
  const occasion = getOccasionFactors(state, date, game);
  const ticket = getTicketFactors(state, game, ticketId);
  const isBigDay = isDerby(state, game);
  const measure = (clubId, base, extra) => {
    const factors = [...getMoodFactors(state, clubId), ...extra];
    const total = factors.reduce((sum, { points }) => sum + points, 0);
    const level = LEVEL_CUTS.filter(cut => base + total >= cut).length;
    return {
      level: isBigDay ? Math.min(FULL_HOUSE, level + DERBY_LEVELS) : level,
      reason: isBigDay ? 'dia de clássico' : getReason(factors, total, getLeagueOf(state, clubId).table[clubId].j)
    };
  };
  return {
    home: measure(game.homeId, BASE.home, [...occasion.home, ...ticket]),
    // Em campo neutro não há dono da casa
    away: measure(game.awayId, game.isNeutral ? BASE.home : BASE.away, occasion.away)
  };
}

/** Só os níveis, { home, away }: o que a partida guarda. */
export function getCrowdLevels(state, date, game) {
  const { home, away } = getCrowd(state, date, game);
  return { home: home.level, away: away.level };
}

/** Como as emissoras contam a arquibancada: uma fila de frases por nível da casa, e duas para os casos especiais. */
const LEVEL_SCENES = ['empty', 'few', 'medium', 'full', 'packed'];
export const CROWD_SCENES = [...LEVEL_SCENES, 'invasion', 'neutral'];

export function getCrowdScene({ home, away }, isNeutral) {
  if (isNeutral) return 'neutral';
  return home <= 1 && away >= 3 ? 'invasion' : LEVEL_SCENES[home];
}
