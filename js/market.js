/* ==========================================================================
   MERCADO DE REFORÇOS (Sprint 24)
   Compra e venda sem jogadores com nome: cada negócio mexe num atributo do clube, e a força acompanha. Sem DOM.
   ========================================================================== */

import { ATTRIBUTES, changeAttribute, getAttributeRoom } from './attributes.js';
import { DIVISIONS_CONFIG } from './config.js';
import { FINANCE_RULES, getFinance, moveCash } from './finance.js';

/** Números medidos em 12 anos de jogo; mudar um deles exige medir de novo (sprint-24-plano.md). */
export const MARKET_RULES = {
  /** Preço do Titular na Série A, para um time na força de referência da série. */
  price: 2400,
  /** Quanto o preço cresce a cada ponto de força acima da referência, e o mínimo para quem está abaixo. */
  growth: 1.2,
  floor: 0.6,
  saleShare: 0.6,
  saleLoss: 5,
  dealsPerWindow: 2,
  /** Rodadas em que cada janela fica aberta. */
  openRounds: 3,
  /** O Craque só aceita clube entre os primeiros da série no Ranking Nacional. */
  starRank: 10
};

/** Ganho no atributo, de `min` a `max`, e o custo em relação ao Titular. */
export const TIERS = {
  aposta: { label: 'Aposta', min: 0, max: 6, cost: 0.55, summary: 'Barata e incerta: pode render muito ou nada.' },
  titular: { label: 'Titular', min: 4, max: 6, cost: 1, summary: 'Chega para jogar. Rende sempre perto do esperado.' },
  craque: { label: 'Craque', min: 8, max: 12, cost: 2.2, summary: 'Muda o time de patamar, e cobra por isso.' }
};

/** Como se chama o jogador de cada atributo, na ordem de ATTRIBUTES. */
export const ROLES = ['goleador', 'xerife', 'velocista', 'líder', 'raçudo'];

const DEALS_KEPT = 12;

const sizeOf = ({ attrs }) => attrs.length;
const roundTo5 = amount => Math.round(amount / 5) * 5;

/** Janela de agora: { isOpen, key, closesAt, opensAfter }. `closesAt` e `opensAfter` são rodadas, a partir de 1. */
export function getMarketWindow(state) {
  const half = state.leagues[0].rounds.length / 2;
  const next = state.calendar.slice(state.dateIndex).find(({ type }) => type === 'league')?.round ?? null;
  const start = next === null ? null : [0, half].find(first => next >= first && next < first + MARKET_RULES.openRounds) ?? null;
  return {
    isOpen: start !== null,
    key: start === null ? null : `${state.year}-${start ? 2 : 1}`,
    closesAt: start === null ? null : start + MARKET_RULES.openRounds,
    opensAfter: next !== null && next < half ? half : null
  };
}

/** Negócios que o clube ainda pode fazer nesta janela. */
export function getDealsLeft(state, club) {
  const { isOpen, key } = getMarketWindow(state);
  if (!isOpen) return 0;
  return MARKET_RULES.dealsPerWindow - getFinance(club).deals.filter(deal => deal.key === key).length;
}

/** Preço de um Titular para este clube: sobe com a força dele em relação à série. */
function getBasePrice({ div, str }) {
  const { price, growth, floor } = MARKET_RULES;
  return price * FINANCE_RULES.divScale[div] * Math.max(floor, growth ** (str - DIVISIONS_CONFIG[div].targetStr));
}

export const getPrice = (club, tierId) => roundTo5(getBasePrice(club) * TIERS[tierId].cost);
export const getSalePrice = club => roundTo5(getBasePrice(club) * MARKET_RULES.saleShare);

/** Posição do clube no Ranking Nacional, só entre os da série dele. */
function getRankInDivision(state, club) {
  return state.clubs.filter(({ div, rankPoints }) => div === club.div && rankPoints > club.rankPoints).length + 1;
}

const getWindowBlock = (state, club) => {
  if (!getMarketWindow(state).isOpen) return 'Mercado fechado';
  return getDealsLeft(state, club) > 0 ? null : 'Você já fez os dois negócios desta janela';
};

/** Por que este reforço não pode vir, ou null. */
export function getBuyBlock(state, club, tierId, attribute) {
  const blocked = getWindowBlock(state, club);
  if (blocked) return blocked;
  if (tierId === 'craque' && getRankInDivision(state, club) > MARKET_RULES.starRank) {
    return `Só aceita clube entre os ${MARKET_RULES.starRank} da série no Ranking`;
  }
  if (getAttributeRoom(club, attribute) < TIERS[tierId].max) return 'Não cabe mais: o time está perto do limite';
  return getFinance(club).cash < getPrice(club, tierId) ? 'Falta caixa' : null;
}

/** Por que não dá para vender desse atributo, ou null. */
export function getSaleBlock(state, club, attribute) {
  const blocked = getWindowBlock(state, club);
  if (blocked) return blocked;
  return getAttributeRoom(club, attribute, -1) < MARKET_RULES.saleLoss ? 'O time está no limite mínimo' : null;
}

function closeDeal(state, club, { type, attribute, points, amount }) {
  const label = type === 'venda' ? 'Venda' : TIERS[type].label;
  const { key } = getMarketWindow(state);
  moveCash(state, club, type === 'venda' ? 'sale' : 'signing', amount, { text: `${label}: ${ROLES[attribute]}, ${points > 0 ? '+' : ''}${points} em ${ATTRIBUTES[attribute].name}` });
  const { finance } = club;
  finance.deals = [{ key, type, attribute, points, amount }, ...finance.deals].slice(0, DEALS_KEPT);
  return { type, attribute, points, amount };
}

/** Contrata: paga, sorteia o rendimento dentro da faixa e muda o time. Devolve o negócio, ou null se ele não pode ser feito. */
export function buyPlayer(state, club, tierId, attribute, random = Math.random) {
  if (getBuyBlock(state, club, tierId, attribute)) return null;
  const { min, max } = TIERS[tierId];
  const amount = -getPrice(club, tierId);
  const points = min + Math.floor(random() * (max - min + 1));
  changeAttribute(club, attribute, points);
  return closeDeal(state, club, { type: tierId, attribute, points, amount });
}

export function sellPlayer(state, club, attribute) {
  if (getSaleBlock(state, club, attribute)) return null;
  const amount = getSalePrice(club);
  changeAttribute(club, attribute, -MARKET_RULES.saleLoss);
  return closeDeal(state, club, { type: 'venda', attribute, points: -MARKET_RULES.saleLoss, amount });
}

/** Quanto a força muda com estes pontos num atributo. */
export const getStrengthChange = (club, points) => points / sizeOf(club);

const isDeal = ({ key, type, attribute, points, amount } = {}) =>
  typeof key === 'string' && (type === 'venda' || Object.hasOwn(TIERS, type)) && Boolean(ROLES[attribute]) && Number.isFinite(points) && Number.isFinite(amount);

/** Negócios vindos de um save. */
export const pickDeals = deals => (Array.isArray(deals) ? deals.filter(deal => deal && isDeal(deal)).slice(0, DEALS_KEPT) : []);
