/* ==========================================================================
   O RIVAL NO CAMPEONATO (Sprint 19.3)
   Lê o save e diz o que a partida vale para o adversário do jogador: a necessidade que js/rival-brain.js usa e a
   linha do pré-jogo. Só leitura, sem DOM, sem sorteio e sem campo novo no save.
   ========================================================================== */

import { getSortedStandings } from './engine.js';
import { getClubNature } from './attributes.js';
import { RIVAL_STYLES } from './rival-brain.js';

/** Rodadas finais em que a tabela pesa, em que só a vitória pode servir e em que o empate pode bastar. */
const PRESSURE_ROUNDS = 12;
const LAST_CHANCE_ROUNDS = 3;
const CALM_ROUNDS = 2;
/** Pontos de distância que ainda deixam a briga viva. */
const REACH = 4;
/** Derrota pesada no turno: ele volta com cuidado. */
const HEAVY_LOSS = 3;
const FORM_GAMES = 5;
const PENALTIES_EDGE = -5;

const NEED_TEXTS = {
  title: 'Hoje briga pelo título.', promotion: 'Hoje briga pelo acesso.', relegation: 'Hoje luta contra o rebaixamento.',
  hold: 'Hoje o empate serve.', revenge: 'Perdeu feio no turno e deve vir com cuidado.', drought: 'Está há cinco jogos sem vencer.',
  underdog: 'É mais fraco e não acharia ruim decidir nos pênaltis.'
};

/** As linhas da tabela que importam na série: [última posição que se salva ou se classifica, motivo]. */
const getGoals = league => [
  league.div === 0 ? [1, 'title'] : [4, 'promotion'],
  ...(league.div < 3 ? [[16, 'relegation']] : [])
];

/** O que a tabela pede ao clube: { need, reason } ou null, se nada está em jogo. */
function getTableNeed(league, clubs, clubId) {
  const rows = getSortedStandings(league, clubs);
  const index = rows.findIndex(row => row.clubId === clubId);
  const left = league.rounds.length - rows[index].j;
  if (left > PRESSURE_ROUNDS) return null;
  const { pts } = rows[index];
  for (const [line, reason] of getGoals(league)) {
    const isInside = index < line;
    const gap = isInside ? pts - rows[line].pts : rows[line - 1].pts - pts;
    if (gap > Math.min(REACH, left * 3)) continue;
    if (isInside && left <= CALM_ROUNDS && gap >= left) return { need: -1, reason: 'hold' };
    // Longe do fim, só sente a pressão quem está perto da linha; nas últimas rodadas, quem está fora só tem a vitória
    return { need: !isInside && left <= LAST_CHANCE_ROUNDS ? 2 : 1, reason };
  }
  return null;
}

const getOwnGoals = (match, clubId) => (match.homeId === clubId ? match.hg - match.ag : match.ag - match.hg);

/** O turno contra o jogador e a fase recente, quando a tabela não pede nada. */
function getHistoryNeed(league, clubId, userId) {
  const games = league.rounds.flat().filter(match => match.played && [match.homeId, match.awayId].includes(clubId));
  const first = games.find(match => [match.homeId, match.awayId].includes(userId));
  if (first && getOwnGoals(first, clubId) <= -HEAVY_LOSS) return { need: -1, reason: 'revenge' };
  const recent = games.slice(-FORM_GAMES);
  if (recent.length === FORM_GAMES && recent.every(match => getOwnGoals(match, clubId) <= 0)) return { need: 1, reason: 'drought' };
  return null;
}

/** Estilo, necessidade e motivo do adversário nesta partida. */
export function getRivalContext(state, matchInfo) {
  const isUserHome = matchInfo.userSide === 'home';
  const [userId, clubId] = isUserHome ? [matchInfo.homeId, matchInfo.awayId] : [matchInfo.awayId, matchInfo.homeId];
  const seed = state.year * 64 + state.dateIndex;
  const getClub = id => state.clubs.find(club => club.id === id);
  const getStrength = id => getClub(id).str;
  const { style } = getClubNature(getClub(clubId));
  let want = null;
  if (matchInfo.isKnockout) {
    if (getStrength(clubId) - getStrength(userId) <= PENALTIES_EDGE) want = { need: -1, reason: 'underdog' };
  } else {
    const league = matchInfo.homeLeague;
    want = getTableNeed(league, state.clubs, clubId) ?? getHistoryNeed(league, clubId, userId);
  }
  return { style, seed, need: want?.need ?? 0, reason: want?.reason ?? null };
}

/** A linha do pré-jogo, como "Azenha Gaúcha joga com paciência e sabe segurar o resultado. Hoje o empate serve." */
export const describeRival = (club, { style, reason }) =>
  `${club.name} ${RIVAL_STYLES[style].habit}.${reason ? ` ${NEED_TEXTS[reason]}` : ''}`;
