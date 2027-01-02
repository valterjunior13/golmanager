/* ==========================================================================
   MERCADO DOS CLUBES DO COMPUTADOR (Sprint 24)
   Em cada janela, alguns clubes da mesma série trocam força entre si: o que um ganha, o outro perde, e a média da série
   fica igual. Sem DOM e sem Math.random: o sorteio sai do próprio campeonato, e o resto do jogo não muda por causa dele.
   ========================================================================== */

import { ATTRIBUTES, changeAttribute, getAttributeRoom } from './attributes.js';
import { getMarketWindow } from './market.js';
import { getChance } from './rival-brain.js';

/** Em cada série, o primeiro negócio da janela é o grande: 2 de força para um, 2 a menos para o outro. Os demais valem 1. */
export const CLUB_MARKET = { dealsPerDiv: 3, points: 5, bigPoints: 10 };

/** Número que muda de um campeonato para outro: pontos no ranking, gols e força de todos os clubes. */
function getSeed({ year, clubs }) {
  return clubs.reduce((seed, { id, rankPoints, str, allTime }) =>
    (Math.imul(seed, 31) + Math.round(rankPoints * 7 + str * 13 + allTime.gp * 3 + allTime.gc) + id) | 0, year);
}

/** Quem muda de atributo neste negócio: o primeiro, na ordem sorteada, em que os dois clubes têm folga. */
function findAttribute(buyer, seller, first, points) {
  return ATTRIBUTES.map((_, i) => (first + i) % ATTRIBUTES.length)
    .find(i => getAttributeRoom(buyer, i) >= points && getAttributeRoom(seller, i, -1) >= points) ?? null;
}

/** Abre a janela para os clubes do computador e guarda os negócios em `state.transfers`. O clube do jogador fica fora. */
export function runClubMarket(state) {
  const { isOpen, key } = getMarketWindow(state);
  if (!isOpen || state.transfers?.key === key) return;
  const seed = getSeed(state);
  const deals = [];
  state.leagues.forEach(({ div }) => {
    const queue = state.clubs.filter(club => club.div === div && club.id !== state.followedClubId)
      .map(club => ({ club, turn: getChance(seed, club.id) }))
      .sort((a, b) => a.turn - b.turn || a.club.id - b.club.id)
      .map(({ club }) => club);
    for (let i = 0; i < CLUB_MARKET.dealsPerDiv && queue.length >= 2; i++) {
      const [buyer, seller] = [queue.shift(), queue.shift()];
      const first = Math.floor(getChance(seed, 1000 + div * 10 + i) * ATTRIBUTES.length);
      const bigAttribute = i === 0 ? findAttribute(buyer, seller, first, CLUB_MARKET.bigPoints) : null;
      const isBig = bigAttribute !== null;
      const points = isBig ? CLUB_MARKET.bigPoints : CLUB_MARKET.points;
      const attribute = bigAttribute ?? findAttribute(buyer, seller, first, points);
      if (attribute === null) continue;
      changeAttribute(buyer, attribute, points);
      changeAttribute(seller, attribute, -points);
      deals.push({ div, buyerId: buyer.id, sellerId: seller.id, attribute, ...(isBig && { isBig }) });
    }
  });
  state.transfers = { key, deals };
}

/** Negócios da janela aberta, ou da última: { key, deals }, ou null. `isBig`: o negócio grande da série. */
export function pickTransfers(transfers, clubs) {
  if (typeof transfers?.key !== 'string' || !Array.isArray(transfers.deals)) return null;
  const ids = new Set(clubs.map(({ id }) => id));
  return {
    key: transfers.key,
    deals: transfers.deals.filter(deal => deal && ids.has(deal.buyerId) && ids.has(deal.sellerId) && ATTRIBUTES[deal.attribute] && Number.isInteger(deal.div))
  };
}
