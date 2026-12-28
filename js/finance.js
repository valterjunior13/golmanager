/* ==========================================================================
   DINHEIRO DO CLUBE: LIVRO-CAIXA POR MÊS, INGRESSO E FOLHA (Sprint 14.4 — v1.13.0)
   Todo dinheiro da carreira passa por moveCash. Sem DOM.
   ========================================================================== */

import { CAREER_CONFIG } from './config.js';
import { usesWeekCalendar } from './engine.js';

/** Tipos de entrada e de gasto, na ordem em que aparecem na tela. */
export const CASH_KINDS = {
  sponsor: { label: 'Patrocínio', iconKey: 'contract', isIncome: true },
  gate: { label: 'Bilheteria', iconKey: 'stadium', isIncome: true },
  prize: { label: 'Prêmios', iconKey: 'trophy-cup', isIncome: true },
  sale: { label: 'Venda de atletas', iconKey: 'handshake', isIncome: true },
  gain: { label: 'Decisões que renderam', iconKey: 'briefcase', isIncome: true },
  payroll: { label: 'Folha e estrutura', iconKey: 'coin', isIncome: false },
  works: { label: 'Obras', iconKey: 'upgrade', isIncome: false },
  signing: { label: 'Elenco', iconKey: 'handshake', isIncome: false },
  loss: { label: 'Decisões que custaram', iconKey: 'briefcase', isIncome: false },
  fine: { label: 'Multas', iconKey: 'warning', isIncome: false }
};

/** Mês (0 a 11) de uma semana do calendário; os universos de 46 datas dividem o ano por igual. */
export function getSeasonMonth(state, weekIdx) {
  const last = state.calendar.length - 1;
  const idx = Math.max(0, Math.min(weekIdx, last));
  return usesWeekCalendar(state)
    ? new Date(state.year, 0, 1 + idx * 7).getMonth()
    : Math.floor((idx * 12) / state.calendar.length);
}

export const createCashBook = () => Array.from({ length: 12 }, () => ({}));

export function addLedgerEntry(career, label, delta, year) {
  career.ledger.unshift({ label: String(label).slice(0, 44), delta: Math.round(delta), year });
  career.ledger.length = Math.min(career.ledger.length, CAREER_CONFIG.maxLedgerEntries);
}

/** Entrada ou gasto: muda o caixa e o livro do mês e, com `label`, entra nas últimas movimentações. */
export function moveCash(state, kind, delta, label = '', weekIdx = state.dateIndex) {
  const { career } = state;
  const amount = Math.round(delta);
  if (amount === 0) return;
  career.cash += amount;
  const month = career.cashBook[getSeasonMonth(state, weekIdx)];
  month[kind] = (month[kind] || 0) + amount;
  if (label) addLedgerEntry(career, label, amount, state.year);
}

/** Soma os meses pedidos: { byKind, income, expense, net }. */
export function sumCashMonths(months) {
  const byKind = {};
  let income = 0;
  let expense = 0;
  months.forEach(month => Object.entries(month).forEach(([kind, amount]) => {
    byKind[kind] = (byKind[kind] || 0) + amount;
    if (CASH_KINDS[kind].isIncome) income += amount;
    else expense -= amount;
  }));
  return { byKind, income, expense, net: income - expense };
}

/** Quanto a folha sobe por rodada quando o cofre está cheio: o elenco vê o dinheiro e pede aumento. */
export function getRaisePressure(career, eco) {
  const { freeCashMult, sharePerRound } = CAREER_CONFIG.raisePressure;
  return Math.max(0, Math.round((career.cash - eco.startingCash * freeCashMult) * sharePerRound));
}

/** Público do jogo, para mostrar na tela: não entra na conta da renda. */
export function getCrowd(div, stadiumLevel, demand) {
  const { capacityByDiv, capacityPerLevel, baseOccupancy } = CAREER_CONFIG.stadium;
  const capacity = Math.round((capacityByDiv[div] * (1 + (stadiumLevel - 1) * capacityPerLevel)) / 100) * 100;
  const share = Math.max(0.2, Math.min(1, baseOccupancy * demand));
  return { capacity, people: Math.round(capacity * share) };
}
