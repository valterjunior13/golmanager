/* ==========================================================================
   TELAS DE DINHEIRO: LIVRO-CAIXA, PATROCÍNIO E ESTÁDIO (Sprint 14.4 — v1.13.0)
   Só devolve HTML. As contas ficam em js/finance.js.
   ========================================================================== */

import { CAREER_CONFIG } from './config.js';
import { getSponsorTargetPos } from './board-goals.js';
import { formatCash } from './career.js';
import { getClubPalette } from './club-colors.js';
import { CASH_KINDS, getSeasonMonth, sumCashMonths } from './finance.js';
import { escapeHtml, renderIcon } from './icons.js';
import { renderSponsorLogo } from './sponsor-logos.js';
import { uiState } from './ui-state.js';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MONTH_NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const LEAGUE_ROUNDS = 38;
const SIGNING_ROUNDS = 2;

/* --------------------------------- Livro-caixa --------------------------------- */

/** Valor redondo de uma moeda, para a pilha mais alta ter no máximo 14. */
function getCoinValue(biggest) {
  const raw = Math.max(1, biggest / 14);
  const base = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map(step => step * base).find(value => value >= raw);
}

const signed = amount => `${amount >= 0 ? '+' : ''}${formatCash(amount)}`;

function renderMonthColumn(sum, month, coinValue, isPicked, isFuture) {
  const stack = (amount, cls) => {
    const coins = amount > 0 ? Math.max(1, Math.round(amount / coinValue)) : 0;
    return `<span class="coin-stack ${cls}" style="--coins:${coins};"></span>`;
  };
  const isEmpty = sum.income === 0 && sum.expense === 0;
  return `
    <button type="button" class="cash-month ${isPicked ? 'is-picked' : ''}" data-action="pick-cash-month" data-month="${month}" aria-pressed="${isPicked}" ${isEmpty ? 'disabled' : ''}
      aria-label="${MONTH_NAMES[month]}: entrou ${formatCash(sum.income)}, saiu ${formatCash(sum.expense)}">
      <span class="coin-stacks">${stack(sum.income, 'is-in')}${stack(sum.expense, 'is-out')}</span>
      <span class="cash-month-name">${MONTHS[month]}</span>
      <span class="cash-month-net num ${sum.net < 0 ? 'neg' : 'pos'}">${isEmpty ? (isFuture ? '' : '0') : `${sum.net < 0 ? '-' : '+'}${Math.abs(sum.net) >= 1000 ? `${(Math.abs(sum.net) / 1000).toFixed(1).replace('.', ',')} mi` : Math.abs(sum.net)}`}</span>
    </button>`;
}

function renderKindRows(sum, isIncome, sponsor) {
  const rows = Object.entries(sum.byKind).filter(([kind]) => CASH_KINDS[kind].isIncome === isIncome);
  const total = isIncome ? sum.income : sum.expense;
  if (rows.length === 0) return `<p class="cash-none">${isIncome ? 'Nada entrou.' : 'Nada saiu.'}</p>`;
  return rows.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([kind, amount]) => `
    <div class="cash-row">
      ${kind === 'sponsor' && sponsor ? renderSponsorLogo(sponsor.name, 24) : renderIcon(CASH_KINDS[kind].iconKey, { size: 20 })}
      <span class="cash-row-label">${CASH_KINDS[kind].label}</span>
      <span class="cash-row-bar"><span style="width:${Math.round((Math.abs(amount) / total) * 100)}%;"></span></span>
      <strong class="num">${formatCash(Math.abs(amount))}</strong>
    </div>`).join('');
}

/** Livro-caixa do ano: pilhas de moedas por mês e, embaixo, de onde veio e para onde foi o dinheiro. */
export function renderCashBookHtml(state) {
  const { cashBook, lastYearCash, sponsor } = state.career;
  const months = cashBook.map(month => sumCashMonths([month]));
  const coinValue = getCoinValue(Math.max(...months.map(m => Math.max(m.income, m.expense))));
  const picked = uiState.cashMonth !== null && Object.keys(cashBook[uiState.cashMonth]).length > 0 ? uiState.cashMonth : null;
  const sum = picked === null ? sumCashMonths(cashBook) : months[picked];
  const currentMonth = getSeasonMonth(state, state.dateIndex);
  const lastYear = lastYearCash && sumCashMonths([lastYearCash]);
  const title = picked === null ? `O ano de ${state.year} até aqui` : `Só ${MONTH_NAMES[picked]}`;

  return `
    <div class="card">
      <div class="card-header">
        <div class="card-title">${renderIcon('coin', { size: 18 })} Livro-caixa de ${state.year}</div>
        <span class="cash-legend"><span class="cash-key is-in"></span> Entrou <span class="cash-key is-out"></span> Saiu <span>1 moeda = ${formatCash(coinValue)}</span></span>
      </div>
      <div class="cash-months">
        ${months.map((m, i) => renderMonthColumn(m, i, coinValue, i === picked, i > currentMonth)).join('')}
      </div>
      <div class="cash-detail">
        <div class="cash-detail-head">
          <strong>${title}</strong>
          <span>Saldo: <strong class="num ${sum.net < 0 ? 'neg' : 'pos'}">${signed(sum.net)}</strong></span>
          ${picked === null ? '<span class="cash-tip">Clique num mês para ver só ele</span>' : '<button type="button" class="btn btn-sm" data-action="pick-cash-month">Ver o ano todo</button>'}
        </div>
        <div class="cash-columns">
          <div><div class="cash-column-title">Entrou <strong class="num pos">${formatCash(sum.income)}</strong></div>${renderKindRows(sum, true, sponsor)}</div>
          <div class="is-out"><div class="cash-column-title">Saiu <strong class="num neg">${formatCash(sum.expense)}</strong></div>${renderKindRows(sum, false, sponsor)}</div>
        </div>
        ${lastYear ? `<p class="cash-last">Em ${state.year - 1}: entrou ${formatCash(lastYear.income)}, saiu ${formatCash(lastYear.expense)}, saldo de ${signed(lastYear.net)}.</p>` : ''}
      </div>
    </div>`;
}

/* --------------------------------- Patrocínio --------------------------------- */

/** Quanto o contrato rende no ano inteiro, com a meta principal cumprida ou não. */
export function getSponsorYearTotals({ perRound, goalBonus, missPenalty }) {
  const fixed = perRound * (LEAGUE_ROUNDS + SIGNING_ROUNDS);
  return { ifMet: fixed + goalBonus, ifMissed: fixed - missPenalty };
}

function renderSponsorHead(offer, tag) {
  return `
    <div class="sponsor-head">
      ${renderSponsorLogo(offer.name, 56)}
      <div>
        <span class="sponsor-tier-tag">${tag}</span>
        <div class="sponsor-name">${escapeHtml(offer.name)}</div>
      </div>
    </div>`;
}

function renderSponsorTerms(offer, targetPos) {
  const { ifMet, ifMissed } = getSponsorYearTotals(offer);
  return `
    <div class="sponsor-terms">
      <span>Por rodada: <strong class="num pos">+${formatCash(offer.perRound)}</strong></span>
      <span>Bônus da meta principal${targetPos ? ` (até o ${targetPos}º lugar)` : ''}: <strong class="num pos">+${formatCash(offer.goalBonus)}</strong></span>
      <span>Multa se falhar: <strong class="num ${offer.missPenalty > 0 ? 'neg' : ''}">${offer.missPenalty > 0 ? formatCash(-offer.missPenalty) : 'Nenhuma'}</strong></span>
      <span class="sponsor-year">No ano: <strong class="num">${formatCash(ifMet)}</strong> com a meta, <strong class="num">${formatCash(ifMissed)}</strong> sem ela</span>
    </div>`;
}

export function renderSponsorSectionHtml(career) {
  if (career.sponsor) {
    return `
      <div class="sponsor-card signed">
        ${renderSponsorHead(career.sponsor, `${renderIcon('check', { size: 13 })} Contrato assinado • ${escapeHtml(career.sponsor.tierLabel)}`)}
        ${renderSponsorTerms(career.sponsor, getSponsorTargetPos(career.expectation))}
      </div>`;
  }
  return `
    <div class="sponsor-offers-grid">
      ${career.sponsorOffers.map(offer => `
        <div class="sponsor-card">
          <div class="sponsor-body">
            ${renderSponsorHead(offer, `${renderIcon('contract', { size: 13 })} ${escapeHtml(offer.tierLabel)}`)}
            <div class="sponsor-desc">${escapeHtml(offer.desc)}</div>
            ${renderSponsorTerms(offer, null)}
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-action="choose-sponsor" data-sponsor-id="${escapeHtml(offer.id)}">
            ${renderIcon('contract', { size: 15 })} Assinar e receber ${formatCash(offer.perRound * SIGNING_ROUNDS)}
          </button>
        </div>`).join('')}
    </div>`;
}

/* --------------------------------- Estádio --------------------------------- */

/** Arquibancadas por nível, de baixo para cima: cada degrau é [x inicial, y do topo, fileiras]. */
const STADIUM_TIERS = [
  { x: 24, y: 84, rows: 3 },
  { x: 12, y: 56, rows: 3 },
  { x: 4, y: 28, rows: 3 }
];
const SEAT = 8;

/** O estádio cresce com as obras, enche com o público e leva a placa do patrocinador. */
function renderStadiumSvg(club, level, fillShare, sponsor) {
  const [main, second = '#ffffff'] = getClubPalette(club);
  const tiers = STADIUM_TIERS.slice(0, Math.min(level, 3));
  let seed = club.id + 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const stands = tiers.map(({ x, y, rows }) => {
    const width = 320 - x * 2;
    let seats = '';
    for (let row = 0; row < rows; row++) {
      for (let sx = x + 5; sx < x + width - 6; sx += SEAT) {
        const color = next() < fillShare ? (next() < 0.6 ? main : second) : '#5b6675';
        seats += `<rect x="${sx}" y="${y + 4 + row * SEAT}" width="5" height="5" rx="1.5" fill="${color}"/>`;
      }
    }
    return `<rect x="${x}" y="${y}" width="${width}" height="28" rx="3" fill="#39434f"/>${seats}`;
  }).join('');
  const top = tiers[tiers.length - 1].y;
  const roof = level === 4
    ? `<path d="M0 ${top}L18 ${top - 16}H302L320 ${top}Z" fill="#e9edf2"/><path d="M18 ${top - 16}H302" stroke="${main}" stroke-width="4"/>`
    : '';
  const lights = level >= 2
    ? [30, 290].map(x => `<path d="M${x} ${top}V${top - 18}" stroke="#8a95a3" stroke-width="3"/><rect x="${x - 9}" y="${top - 26}" width="18" height="9" rx="2" fill="#fff3b0"/>`).join('')
    : '';
  const board = sponsor
    ? `<rect x="24" y="113" width="272" height="13" rx="2" fill="#fff"/><text x="160" y="123" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="9.5" font-weight="800" fill="#1b2430">${escapeHtml(sponsor.name.toUpperCase())}</text>`
    : '<rect x="24" y="113" width="272" height="13" rx="2" fill="#cfd6df"/>';
  return `
    <svg class="stadium-art" viewBox="0 ${top - 30} 320 ${190 - top}" role="img" aria-label="Estádio do ${escapeHtml(club.name)}, nível ${level}">
      <rect y="${top - 30}" width="320" height="${190 - top}" rx="6" fill="#16233a"/>
      ${level === 4 ? roof : lights}${stands}${board}
      <path d="M12 128H308L320 160H0Z" fill="#2f9e44"/>
      <path d="M60 128H110L104 160H42ZM160 128H210L220 160H158ZM258 128H296L306 160H272Z" fill="#37b24d"/>
      <path d="M160 128V160M118 128L112 144H208L202 128" fill="none" stroke="#e6fcf5" stroke-width="1.6"/>
    </svg>`;
}

export function renderStadiumCardHtml(state, club) {
  const { career } = state;
  const { lastCrowd, ticketPrice, upgrades, sponsor } = career;
  const { ticketPrices } = CAREER_CONFIG;
  const crowdText = lastCrowd
    ? `${lastCrowd.people.toLocaleString('pt-BR')} pessoas contra o ${escapeHtml(lastCrowd.rival)}, renda de ${formatCash(lastCrowd.gate)}. Cabem ${lastCrowd.capacity.toLocaleString('pt-BR')}.`
    : 'O público aparece depois do primeiro jogo em casa.';
  return `
    <div class="card">
      <div class="card-header">
        <div class="card-title">${renderIcon('stadium', { size: 18 })} Estádio (nível ${upgrades.stadium})</div>
      </div>
      ${renderStadiumSvg(club, upgrades.stadium, lastCrowd ? lastCrowd.people / lastCrowd.capacity : 0, sponsor)}
      <p class="stadium-crowd">${crowdText}</p>
      <div class="ticket-row" role="group" aria-label="Preço do ingresso">
        <strong>Ingresso</strong>
        ${Object.values(ticketPrices).map(price => `
          <button type="button" class="btn btn-sm ${price.id === ticketPrice ? 'btn-primary' : ''}" data-action="set-ticket-price" data-ticket="${price.id}" aria-pressed="${price.id === ticketPrice}">${price.label}</button>`).join('')}
      </div>
      <p class="stadium-crowd">${ticketPrices[ticketPrice].hint}</p>
    </div>`;
}
