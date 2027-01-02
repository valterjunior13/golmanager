/* ==========================================================================
   DINHEIRO DO CLUBE (Sprint 24)
   Cota, bilheteria, prêmios e folha, em R$ mil. Todo dinheiro passa por moveCash, e cada clube que o jogador comanda
   guarda o seu em `club.finance`. Sem DOM e sem sorteio. O motor chama este módulo, que só usa o motor dentro das funções.
   ========================================================================== */

import { FULL_HOUSE, getCrowd } from './attendance.js';
import { DIVISIONS_CONFIG } from './config.js';
import { getClubById, getSortedStandings, isMatchDate, usesWeekCalendar } from './engine.js';
import { pickDeals } from './market.js';
import { getGateFactor, getInheritedWorks, pickStadium } from './stadium.js';

/** Números medidos em 12 anos de jogo; mudar um deles exige medir de novo (sprint-24-plano.md). */
export const FINANCE_RULES = {
  /** Quanto cada série paga e cobra, em relação à Série A. */
  divScale: [1, 0.5, 0.25, 0.13],
  startCash: 4000,
  roundShare: 260,
  /** Bilheteria com a casa lotada de ponta a ponta, e a parte dela em cada nível de CROWD_LEVELS. */
  fullGate: 620,
  occupancy: [0.12, 0.35, 0.6, 0.82, 0.96],
  cupGate: 1.3,
  neutralGate: 0.5,
  /** Folha por rodada de um time na força de referência da série, e quanto muda a cada ponto de força. */
  payroll: 340,
  payrollGrowth: 1.05,
  /** Colocação final: do último ao primeiro. */
  finalPrize: { last: 300, first: 3000 },
  /** Por fase vencida da Copa, igual em todas as séries. */
  cupPrizes: [70, 120, 220, 380, 620, 1000, 1800]
};

/** Tipos de entrada e de gasto, na ordem em que aparecem na tela. */
export const CASH_KINDS = {
  share: { label: 'Cota de TV e patrocínio', icon: 'contract', isIncome: true },
  gate: { label: 'Bilheteria', icon: 'stadium', isIncome: true },
  prize: { label: 'Prêmios', icon: 'trophy-cup', isIncome: true },
  sale: { label: 'Vendas', icon: 'swap', isIncome: true },
  payroll: { label: 'Folha', icon: 'coin', isIncome: false },
  signing: { label: 'Reforços', icon: 'handshake', isIncome: false },
  works: { label: 'Obras', icon: 'upgrade', isIncome: false }
};

const MONTHS = 12;
const LOG_SIZE = 10;
const YEARS_KEPT = 10;

const getScale = ({ div }) => FINANCE_RULES.divScale[div];
const scaled = (club, amount) => Math.round(amount * getScale(club));

const createCashBook = () => Array.from({ length: MONTHS }, () => ({}));

/** Dinheiro de um clube que o jogador assume agora. `last`: saldo da última data com movimento. */
const createFinance = club => ({ cash: scaled(club, FINANCE_RULES.startCash), last: 0, book: createCashBook(), log: [], years: [], deals: [], works: getInheritedWorks(club), ticket: 'normal' });

/** O dinheiro do clube, só para ler: quem ainda não jogou pelo jogador tem o caixa inicial da série. */
export const getFinance = club => club.finance ?? createFinance(club);

/** Save anterior à v1.53.0: o clube comandado abre o próprio caixa, sem obra que ele não fez. */
export function addMissingFinance(club) {
  if (club && !club.finance) club.finance = { ...createFinance(club), works: 0 };
}

/** O dinheiro do clube, para mudar. */
const openFinance = club => (club.finance ??= createFinance(club));

export function formatCash(amount) {
  const size = Math.abs(Math.round(amount));
  const text = size >= 1000 ? `R$ ${(size / 1000).toFixed(2).replace('.', ',')} mi` : `R$ ${size} mil`;
  return amount < 0 && size > 0 ? `-${text}` : text;
}

/** Mês (0 a 11) de uma data do calendário; os universos de 46 datas dividem o ano por igual. */
export function getSeasonMonth(state, dateIdx) {
  return usesWeekCalendar(state)
    ? new Date(state.year, 0, 1 + dateIdx * 7).getMonth()
    : Math.min(MONTHS - 1, Math.floor((dateIdx * MONTHS) / state.calendar.length));
}

/** Entrada ou gasto: muda o caixa e o livro do mês e, com `text`, entra nos últimos lançamentos. */
export function moveCash(state, club, kind, delta, { text = '', dateIdx = state.dateIndex } = {}) {
  const amount = Math.round(delta);
  if (amount === 0) return;
  const finance = openFinance(club);
  const month = finance.book[getSeasonMonth(state, Math.min(dateIdx, state.calendar.length - 1))];
  finance.cash += amount;
  month[kind] = (month[kind] ?? 0) + amount;
  if (text) {
    finance.log.unshift({ dateIdx, text, amount });
    finance.log.length = Math.min(finance.log.length, LOG_SIZE);
  }
}

/** Soma os meses pedidos: { byKind, income, expense, net }. */
export function sumCashMonths(months) {
  const byKind = {};
  for (const month of months) {
    for (const [kind, amount] of Object.entries(month)) byKind[kind] = (byKind[kind] ?? 0) + amount;
  }
  const amounts = Object.values(byKind);
  const income = amounts.filter(amount => amount > 0).reduce((sum, amount) => sum + amount, 0);
  const net = amounts.reduce((sum, amount) => sum + amount, 0);
  return { byKind, income, expense: income - net, net };
}

export const getRoundShare = club => scaled(club, FINANCE_RULES.roundShare);

/** Folha de uma rodada da liga: acompanha a força do time em relação à referência da série. */
export function getPayroll(club) {
  const { payroll, payrollGrowth } = FINANCE_RULES;
  return scaled(club, payroll * payrollGrowth ** (club.str - DIVISIONS_CONFIG[club.div].targetStr));
}

/** Renda de um jogo com este nível de torcida. Em campo neutro, as obras e o ingresso do clube não contam. */
export function getGate(club, level, { isCup = false, isNeutral = false, hasTicket = true } = {}) {
  const { fullGate, occupancy, cupGate, neutralGate } = FINANCE_RULES;
  return scaled(club, fullGate * occupancy[level] * (isCup ? cupGate : 1) * (isNeutral ? neutralGate : getGateFactor(club, hasTicket)));
}

export function getFinalPrize(club, position, clubCount) {
  const { last, first } = FINANCE_RULES.finalPrize;
  return scaled(club, last + ((first - last) * (clubCount - position)) / (clubCount - 1));
}

/** O jogo do clube numa data, ou null: { homeId, awayId, isNeutral, match }. */
function findGame(state, club, date) {
  const isOwn = match => match.homeId === club.id || match.awayId === club.id;
  const lists = {
    league: () => state.leagues[club.div].rounds[date.round],
    cup: () => state.cup.stages[date.stage].matches,
    supercup: () => [state.supercup]
  };
  const match = lists[date.type]?.().find(isOwn);
  return match ? { homeId: match.homeId, awayId: match.awayId, isNeutral: date.type === 'supercup' || Boolean(match.isNeutral), match } : null;
}

/** Antes da bola rolar: o jogo do clube do jogador e o nível da torcida dele, que depende da tabela de agora. */
export function openDate(state) {
  const club = getClubById(state, state.followedClubId);
  const date = state.calendar[state.dateIndex];
  // Aberto antes do jogo: no primeiro de um campeonato, o estádio ainda é o de quem começa
  if (club && isMatchDate(date)) openFinance(club);
  const game = club ? findGame(state, club, date) : null;
  if (!game) return { club, date, dateIdx: state.dateIndex, game: null };
  const crowd = getCrowd(state, date, game);
  return { club, date, dateIdx: state.dateIndex, game, level: (game.homeId === club.id ? crowd.home : crowd.away).level };
}

/** Depois dos jogos: o que a data rendeu e custou ao clube do jogador. */
export function settleDate(state, { club, date, dateIdx, game, level }) {
  if (!club || !['league', 'cup', 'supercup'].includes(date.type)) return;
  const before = getFinance(club).cash;
  const isLeague = date.type === 'league';

  if (isLeague) {
    moveCash(state, club, 'share', getRoundShare(club), { dateIdx });
    moveCash(state, club, 'payroll', -getPayroll(club), { dateIdx });
  }
  if (game && (game.homeId === club.id || game.isNeutral)) {
    const rival = getClubById(state, game.homeId === club.id ? game.awayId : game.homeId);
    moveCash(state, club, 'gate', getGate(club, level, { isCup: !isLeague, isNeutral: game.isNeutral }), { dateIdx, text: `Bilheteria contra o ${rival.name}` });
  }
  if (date.type === 'cup' && game?.match.winnerId === club.id) {
    moveCash(state, club, 'prize', FINANCE_RULES.cupPrizes[date.stage] ?? 0, { dateIdx, text: `Prêmio da Copa: ${state.cup.stages[date.stage].name}` });
  }
  const league = state.leagues[club.div];
  if (isLeague && date.round === league.rounds.length - 1) {
    const standings = getSortedStandings(league, state.clubs);
    const position = standings.findIndex(({ clubId }) => clubId === club.id) + 1;
    moveCash(state, club, 'prize', getFinalPrize(club, position, standings.length), { dateIdx, text: `Prêmio da liga: ${position}º lugar` });
  }
  if (isLeague || game) openFinance(club).last = getFinance(club).cash - before;
}

/** O que ainda entra e sai até o fim da liga, com público médio, ingresso normal e sem contar Copa nem prêmios. */
export function getYearForecast(state, club) {
  const left = state.calendar.slice(state.dateIndex).filter(({ type }) => type === 'league');
  const homeGames = left.filter(({ round }) => state.leagues[club.div].rounds[round].some(({ homeId }) => homeId === club.id)).length;
  return left.length * (getRoundShare(club) - getPayroll(club)) + homeGames * getGate(club, Math.floor(FULL_HOUSE / 2), { hasTicket: false });
}

/** Virada do ano: o livro fechado vira uma linha, e começa outro. */
export function closeFinanceYear(state) {
  for (const { finance } of state.clubs) {
    if (!finance) continue;
    const { income, expense } = sumCashMonths(finance.book);
    if (income || expense) {
      finance.years.unshift({ year: state.year, income, expense, cash: finance.cash });
      finance.years.length = Math.min(finance.years.length, YEARS_KEPT);
    }
    Object.assign(finance, { last: 0, book: createCashBook(), log: [] });
  }
}

const isAmount = value => Number.isFinite(value);

/** Dinheiro vindo de um save: { finance } ou {}. Campo estranho volta vazio, sem perder o caixa. */
export function pickFinance({ finance }) {
  if (!finance || !isAmount(finance.cash)) return {};
  const { cash, last, book, log, years, deals, works, ticket } = finance;
  const cleanMonth = month => Object.fromEntries(Object.entries(month ?? {}).filter(([kind, amount]) => Object.hasOwn(CASH_KINDS, kind) && isAmount(amount)));
  return {
    finance: {
      cash,
      last: isAmount(last) ? last : 0,
      book: Array.isArray(book) && book.length === MONTHS ? book.map(cleanMonth) : createCashBook(),
      log: Array.isArray(log) ? log.filter(row => isAmount(row?.dateIdx) && isAmount(row.amount) && typeof row.text === 'string').slice(0, LOG_SIZE) : [],
      years: Array.isArray(years) ? years.filter(row => row && ['year', 'income', 'expense', 'cash'].every(key => isAmount(row[key]))).slice(0, YEARS_KEPT) : [],
      deals: pickDeals(deals),
      ...pickStadium({ works, ticket })
    }
  };
}
