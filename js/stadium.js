/* ==========================================================================
   ESTÁDIO DO CLUBE: OBRAS E INGRESSO (Sprint 24)
   As obras aumentam a bilheteria para sempre; o preço do ingresso troca renda por torcida. Sem DOM e sem sorteio.
   Guarda em `club.finance`: `works`, quantas obras já foram feitas, e `ticket`, o preço em vigor.
   ========================================================================== */

import { FULL_HOUSE, getCrowd } from './attendance.js';
import { DIVISIONS_CONFIG } from './config.js';
import { FINANCE_RULES, getFinance, getGate, moveCash } from './finance.js';
import { getMarketWindow } from './market.js';

/** Números medidos em 12 anos de jogo; mudar um deles exige medir de novo (sprint-24-plano.md). `cost` em R$ mil, na Série A. */
export const WORKS = [
  { name: 'Primeiro anel', summary: 'Arquibancada de cimento em volta do campo, placas, refletores e grama replantada.', cost: 3000 },
  { name: 'Segundo anel', summary: 'Mais um andar, cadeiras em todo o estádio e gramado de verdade.', cost: 5000 },
  { name: 'Terceiro anel', summary: 'O andar mais alto, camarotes, cobertura e um tapete de grama.', cost: 8000 }
];
/** Quanto cada obra soma à bilheteria. */
export const GATE_PER_WORK = 0.18;

/** `gate`: renda por torcedor em relação ao Normal. `crowd`: pontos na conta da torcida da casa (js/attendance.js). */
export const TICKETS = {
  popular: { label: 'Popular', gate: 0.8, crowd: 12, reason: 'ingresso barato', summary: 'Enche mais. Compensa quando o time vai mal.' },
  normal: { label: 'Normal', gate: 1, crowd: 0, reason: null, summary: 'Nem espanta nem atrai ninguém.' },
  caro: { label: 'Caro', gate: 1.25, crowd: -12, reason: 'ingresso caro', summary: 'Espanta gente. Compensa quando a fase é boa.' }
};
const DEFAULT_TICKET = 'normal';

export const getTicketId = club => getFinance(club).ticket ?? DEFAULT_TICKET;
export const getWorksDone = club => getFinance(club).works ?? 0;

/**
 * Obras do estádio de um clube do computador: as da melhor série em que ele já esteve. Da D para a A, de nenhuma a três.
 * Quem cai não perde nada, e quem sobe ganha a obra que faltava.
 */
const getSeriesWorks = ({ div, allTime }) => Math.min(WORKS.length, DIVISIONS_CONFIG.length - 1 - Math.min(div, allTime.bestDiv));

/** Obras que o jogador encontra ao assumir um clube: o estádio que já existe, ou nenhuma, num campeonato que vai começar. */
export const getInheritedWorks = club => (club.allTime.gp > 0 ? getSeriesWorks(club) : 0);

/** Obras que aparecem na partida, de 0 a 3. Campo neutro é sempre um estádio completo. */
export function getShownWorks(state, { homeId, isNeutral }) {
  if (isNeutral) return WORKS.length;
  const club = state.clubs.find(({ id }) => id === homeId);
  return club.finance || club.id === state.followedClubId ? getWorksDone(club) : getSeriesWorks(club);
}

/** Quanto as obras e, se pedido, o ingresso multiplicam a bilheteria em casa. */
export const getGateFactor = (club, hasTicket) => (1 + getWorksDone(club) * GATE_PER_WORK) * (hasTicket ? TICKETS[getTicketId(club)].gate : 1);

export const getWorkCost = (club, index) => Math.round(WORKS[index].cost * FINANCE_RULES.divScale[club.div]);

/** Por que a próxima obra não pode ser feita, ou null. */
export function getWorkBlock(club) {
  const done = getWorksDone(club);
  if (done >= WORKS.length) return 'Estádio completo';
  return getFinance(club).cash < getWorkCost(club, done) ? 'Falta caixa' : null;
}

/** Faz a próxima obra e devolve ela, ou null se não der. */
export function buildNextWork(state, club) {
  if (getWorkBlock(club)) return null;
  const done = getWorksDone(club);
  moveCash(state, club, 'works', -getWorkCost(club, done), { text: `Obra: ${WORKS[done].name}` });
  club.finance.works = done + 1;
  return WORKS[done];
}

/** O preço vale por um turno: só muda enquanto o mercado está aberto. */
export const canChangeTicket = state => getMarketWindow(state).isOpen;

export function setTicket(state, club, ticketId) {
  if (!canChangeTicket(state) || !Object.hasOwn(TICKETS, ticketId)) return false;
  club.finance = { ...getFinance(club), ticket: ticketId };
  return true;
}

/** Próximo jogo da liga em casa, ou null: { date, game }. */
function getNextHomeGame(state, club) {
  for (const date of state.calendar.slice(state.dateIndex)) {
    const game = date.type === 'league' ? state.leagues[club.div].rounds[date.round].find(({ homeId }) => homeId === club.id) : null;
    if (game) return { date, game };
  }
  return null;
}

/** O que cada preço daria no próximo jogo em casa, com a tabela de hoje: { level, gate, rivalId }, ou null no fim do ano. */
export function previewTicket(state, club, ticketId) {
  const next = getNextHomeGame(state, club);
  if (!next) return null;
  const { level } = getCrowd(state, next.date, next.game, ticketId).home;
  return { level, gate: getGate({ ...club, finance: { ...getFinance(club), ticket: ticketId } }, level), rivalId: next.game.awayId };
}

/** Obras e ingresso vindos de um save. */
export const pickStadium = ({ works, ticket }) => ({
  works: Number.isInteger(works) && works > 0 ? Math.min(works, WORKS.length) : 0,
  ticket: Object.hasOwn(TICKETS, ticket) ? ticket : DEFAULT_TICKET
});

/** Renda com a casa cheia, já com as obras e o preço de hoje. */
export const getFullHouseGate = club => getGate(club, FULL_HOUSE);
