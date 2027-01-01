/* ==========================================================================
   JANELA FINANÇAS
   Só monta o conteúdo; as contas ficam em js/finance.js.
   ========================================================================== */

import { getClubById, usesWeekCalendar } from './engine.js';
import {
  CASH_KINDS, formatCash, getFinalPrize, getFinance, getGate, getPayroll, getRoundShare, getSeasonMonth, getYearForecast, sumCashMonths
} from './finance.js';
import { escapeHtml, renderIcon } from './icons.js';
import { getLeaguePosition } from './standings-ui.js';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
/** Altura da pilha mais alta, em moedas. */
const TALLEST_STACK = 14;

export const renderSigned = amount => `<span class="num cash-${amount < 0 ? 'out' : 'in'}">${amount > 0 ? '+' : ''}${formatCash(amount)}</span>`;

export const renderCash = amount => `<strong class="num ${amount < 0 ? 'cash-out' : ''}">${formatCash(amount)}</strong>`;

/** Valor redondo de uma moeda, para a pilha mais alta caber no desenho. */
function getCoinValue(biggest) {
  const raw = Math.max(1, biggest / TALLEST_STACK);
  const base = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map(step => step * base).find(value => value >= raw);
}

function renderMonths(state, book) {
  const months = book.map(month => sumCashMonths([month]));
  const coin = getCoinValue(Math.max(...months.flatMap(({ income, expense }) => [income, expense])));
  const current = getSeasonMonth(state, Math.min(state.dateIndex, state.calendar.length - 1));
  const stack = (amount, side) => `<i class="coin-stack is-${side}" style="--coins:${amount > 0 ? Math.max(1, Math.round(amount / coin)) : 0}"></i>`;
  return `
    <div class="card">
      <div class="card-header">
        <div class="card-title">${renderIcon('calendar', { size: 18 })} Mês a mês em ${state.year}</div>
        <span class="cash-legend"><i class="is-in"></i> Entrou <i class="is-out"></i> Saiu <span>1 moeda = ${formatCash(coin)}</span></span>
      </div>
      <div class="cash-months">
        ${months.map(({ income, expense, net }, i) => `
          <div class="cash-month ${i === current ? 'is-current' : ''}" title="${MONTHS[i]}: entrou ${formatCash(income)}, saiu ${formatCash(expense)}">
            <span class="coin-stacks">${stack(income, 'in')}${stack(expense, 'out')}</span>
            <strong>${MONTHS[i]}</strong>
            <small class="num ${net < 0 ? 'cash-out' : ''}">${income || expense ? formatCash(net).replace('R$ ', '') : ''}</small>
          </div>`).join('')}
      </div>
    </div>`;
}

function renderKinds({ byKind }, isIncome, total) {
  const rows = Object.entries(CASH_KINDS).filter(([kind, config]) => config.isIncome === isIncome && byKind[kind]);
  const list = rows.map(([kind, { label, icon }]) => `
    <div class="cash-row">
      ${renderIcon(icon, { size: 20 })}<span>${label}</span>
      <i class="cash-bar is-${isIncome ? 'in' : 'out'}"><b style="width:${Math.round((Math.abs(byKind[kind]) / total) * 100)}%"></b></i>
      <strong class="num">${formatCash(Math.abs(byKind[kind]))}</strong>
    </div>`).join('');
  return `
    <section>
      <h4>${isIncome ? 'Entrou' : 'Saiu'} <strong class="num cash-${isIncome ? 'in' : 'out'}">${formatCash(total)}</strong></h4>
      ${list || `<p>Nada ${isIncome ? 'entrou' : 'saiu'} ainda.</p>`}
    </section>`;
}

function renderLog(state, { log }) {
  const unit = usesWeekCalendar(state) ? 'Semana' : 'Data';
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${renderIcon('clock', { size: 18 })} Lançamentos recentes</div></div>
      ${log.length ? `<table class="cash-table is-log"><tbody>${log.map(({ dateIdx, text, amount }) => `
        <tr><td class="left">${unit} ${dateIdx + 1}</td><th scope="row">${escapeHtml(text)}</th><td>${renderSigned(amount)}</td></tr>`).join('')}</tbody></table>`
        : '<p class="cash-note">A cota e a folha entram toda rodada. Bilheteria e prêmios aparecem aqui.</p>'}
    </div>`;
}

function renderYears({ years }) {
  if (!years.length) return '';
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${renderIcon('history', { size: 18 })} Anos anteriores</div></div>
      <table class="cash-table">
        <thead><tr><th class="left">Ano</th><th>Entrou</th><th>Saiu</th><th>Caixa no fim</th></tr></thead>
        <tbody>${years.map(({ year, income, expense, cash }) => `
          <tr><td class="left num">${year}</td><td class="num">${formatCash(income)}</td><td class="num">${formatCash(expense)}</td><td>${renderCash(cash)}</td></tr>`).join('')}</tbody>
      </table>
    </div>`;
}

const renderTile = (label, value, note) => `<div class="cash-tile"><span>${label}</span>${value}<small>${note}</small></div>`;

/** Só abre com um clube escolhido (TOP_ITEMS, em js/panel-ui.js). */
export function renderFinanceHtml(state) {
  const club = getClubById(state, state.followedClubId);
  const finance = getFinance(club);
  const year = sumCashMonths(finance.book);
  const [share, payroll] = [getRoundShare(club), getPayroll(club)];
  const clubCount = state.leagues[club.div].clubIds.length;
  const position = getLeaguePosition(state, club.id);
  return `
    <div class="cash-tiles">
      ${renderTile('Em caixa', renderCash(finance.cash), finance.cash < 0 ? 'No vermelho. Nada acontece com você, mas não dá para gastar.' : 'Dinheiro livre do clube.')}
      ${renderTile('Folha por rodada', renderCash(-payroll), `A cota de TV e patrocínio paga ${formatCash(share)}. A folha sobe com a força do time.`)}
      ${renderTile('Casa cheia rende', renderCash(getGate(club, 4)), `Com público médio, ${formatCash(getGate(club, 2))} por jogo em casa. Na Copa, 30% a mais.`)}
      ${renderTile('Previsão até o fim da liga', `<strong>${renderSigned(getYearForecast(state, club))}</strong>`, 'Com público médio, sem contar prêmios nem Copa.')}
    </div>
    ${renderMonths(state, finance.book)}
    <div class="card">
      <div class="card-header"><div class="card-title">${renderIcon('coin', { size: 18 })} O ano até aqui</div><span>Saldo: ${renderSigned(year.net)}</span></div>
      <div class="cash-columns">${renderKinds(year, true, year.income)}${renderKinds(year, false, year.expense)}</div>
      <p class="cash-note">No fim da liga, o ${position}º lugar de hoje vale ${formatCash(getFinalPrize(club, position, clubCount))}; o título vale ${formatCash(getFinalPrize(club, 1, clubCount))}.</p>
    </div>
    <div class="cash-pair">${renderLog(state, finance)}${renderYears(finance)}</div>`;
}
