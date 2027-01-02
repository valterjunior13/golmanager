/* ==========================================================================
   JANELA MERCADO
   Só monta o conteúdo; as regras ficam em js/market.js.
   ========================================================================== */

import { ATTRIBUTES, getShownAttributes, getShownStrength } from './attributes.js';
import { DIV_NAMES } from './config.js';
import { renderCrest } from './crests.js';
import { getClubById } from './engine.js';
import { formatCash, getFinance, getPayroll } from './finance.js';
import { renderCash, renderSigned } from './finance-ui.js';
import { escapeHtml, renderIcon } from './icons.js';
import {
  getBuyBlock, getDealsLeft, getMarketWindow, getPrice, getSaleBlock, getSalePrice, getStrengthChange, MARKET_RULES, ROLES, TIERS
} from './market.js';
import { clubLinkAttrs, uiState } from './ui-state.js';

const formatPoints = points => `${points > 0 ? '+' : ''}${String(Number(points.toFixed(1))).replace('.', ',')}`;
const formatRange = ({ min, max }, change = value => value) => `${min ? formatPoints(change(min)) : 'de 0'} a ${formatPoints(change(max))}`;

/** Quanto a folha de uma rodada muda com `points` num atributo. */
const getPayrollChange = (club, points) => getPayroll({ ...club, str: club.str + getStrengthChange(club, points) }) - getPayroll(club);

export function getMarketStatus(state) {
  const { isOpen, closesAt, opensAfter } = getMarketWindow(state);
  if (isOpen) return { title: 'Aberto', note: `Fecha depois da ${closesAt}ª rodada.` };
  return { title: 'Fechado', note: opensAfter ? `Abre depois da ${opensAfter}ª rodada.` : 'Abre no começo do próximo ano.' };
}

function renderAttributePicker(club) {
  return `
    <div class="market-picker" role="group" aria-label="Atributo">
      ${getShownAttributes(club).map(({ name, value }, i) => `
        <button type="button" data-action="set-market-attribute" data-attribute="${i}" aria-pressed="${i === uiState.marketAttribute}">
          <strong>${name} <b class="num">${value}</b></strong><small>${ROLES[i]}</small>
        </button>`).join('')}
    </div>`;
}

function renderTier(state, club, tierId) {
  const attribute = uiState.marketAttribute;
  const tier = TIERS[tierId];
  const block = getBuyBlock(state, club, tierId, attribute);
  const change = points => getStrengthChange(club, points);
  const raise = getPayrollChange(club, (tier.min + tier.max) / 2);
  return `
    <section class="market-tier is-${tierId}">
      <h4>${tier.label}: ${ROLES[attribute]}</h4>
      <p class="market-range num">${formatRange(tier)}<small>em ${ATTRIBUTES[attribute].name}</small></p>
      <p>${tier.summary}</p>
      <dl>
        <div><dt>Força</dt><dd class="num">${formatRange(tier, change)}</dd></div>
        <div><dt>Folha por rodada</dt><dd class="num">cerca de ${formatCash(raise)} a mais</dd></div>
      </dl>
      <button type="button" class="btn btn-primary" data-action="buy-player" data-tier="${tierId}" ${block ? 'disabled' : ''}>Contratar por ${formatCash(getPrice(club, tierId))}</button>
      ${block ? `<small class="market-block">${block}</small>` : ''}
    </section>`;
}

function renderSale(state, club) {
  const attribute = uiState.marketAttribute;
  const block = getSaleBlock(state, club, attribute);
  return `
    <div class="card market-sale">
      <div>
        <h4>Vender um ${ROLES[attribute]}</h4>
        <p>O time perde ${MARKET_RULES.saleLoss} em ${ATTRIBUTES[attribute].name} e ${String(getStrengthChange(club, MARKET_RULES.saleLoss)).replace('.', ',')} de força. Conta como um negócio da janela.</p>
      </div>
      <div>
        <button type="button" class="btn" data-action="sell-player" ${block ? 'disabled' : ''}>Vender por ${formatCash(getSalePrice(club))}</button>
        ${block ? `<small class="market-block">${block}</small>` : ''}
      </div>
    </div>`;
}

export const describeDeal = ({ type, attribute, points }) =>
  `${type === 'venda' ? 'Venda' : TIERS[type].label}: ${ROLES[attribute]}, ${formatPoints(points)} em ${ATTRIBUTES[attribute].name}`;

function renderOwnDeals({ deals }) {
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${renderIcon('handshake', { size: 18 })} Seus negócios</div></div>
      ${deals.length ? `<table class="cash-table is-log"><tbody>${deals.map(deal => `
        <tr><td class="left num">${deal.key.slice(0, 4)}, ${deal.key.endsWith('1') ? 'início' : 'meio'}</td><th scope="row">${describeDeal(deal)}</th><td>${renderSigned(deal.amount)}</td></tr>`).join('')}</tbody></table>`
        : '<p class="cash-note">Nenhum negócio ainda.</p>'}
    </div>`;
}

/** Os negócios dos clubes do computador, com a série do jogador primeiro. */
function renderTransfers(state, club) {
  const { deals = [], key = '' } = state.transfers ?? {};
  const divs = [...new Set(deals.map(({ div }) => div))].sort((a, b) => (b === club.div) - (a === club.div) || a - b);
  const link = id => {
    const other = getClubById(state, id);
    return `<span class="clickable club-link" ${clubLinkAttrs(other)}>${renderCrest(other, 20)} ${escapeHtml(other.name)}</span>`;
  };
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${renderIcon('newspaper', { size: 18 })} Negócios dos outros clubes</div>${deals.length ? `<span>${key.endsWith('1') ? 'Começo' : 'Meio'} de ${key.slice(0, 4)}</span>` : ''}</div>
      ${deals.length ? `<div class="market-others">${divs.map(div => `
        <section><h4>${DIV_NAMES[div]}</h4><ul>${deals.filter(deal => deal.div === div).map(({ buyerId, sellerId, attribute, isBig }) =>
          `<li>${link(buyerId)}<small>tirou um ${ROLES[attribute]}${isBig ? ' <strong>de peso</strong>' : ''} do</small>${link(sellerId)}</li>`).join('')}</ul></section>`).join('')}</div>`
        : '<p class="cash-note">Os outros clubes já entraram em campo com o elenco fechado. Eles voltam a negociar na próxima janela.</p>'}
    </div>`;
}

/** Só abre com um clube escolhido (TOP_ITEMS, em js/panel-ui.js). */
export function renderMarketHtml(state) {
  const club = getClubById(state, state.followedClubId);
  const finance = getFinance(club);
  const { title, note } = getMarketStatus(state);
  const left = getDealsLeft(state, club);
  const tile = (label, value, text) => `<div class="cash-tile"><span>${label}</span>${value}<small>${text}</small></div>`;
  return `
    <div class="cash-tiles">
      ${tile('Mercado', `<strong>${title}</strong>`, note)}
      ${tile('Em caixa', renderCash(finance.cash), 'Reforço só entra com dinheiro na mão.')}
      ${tile('Negócios nesta janela', `<strong class="num">${title === 'Aberto' ? `${MARKET_RULES.dealsPerWindow - left} de ${MARKET_RULES.dealsPerWindow}` : 'Nenhum'}</strong>`, 'Compra e venda contam juntas.')}
      ${tile('Força do time', `<strong class="num">${getShownStrength(club)}</strong>`, 'Quanto mais forte na série, mais caro o reforço.')}
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">${renderIcon('search', { size: 18 })} O que o time precisa?</div></div>
      ${renderAttributePicker(club)}
      <div class="market-tiers">${Object.keys(TIERS).map(id => renderTier(state, club, id)).join('')}</div>
      <p class="cash-note">A força que chega fica no time e se desgasta um pouco a cada virada de ano. Os treinos espalham o ganho pelos outros atributos.</p>
    </div>
    ${renderSale(state, club)}
    ${renderOwnDeals(finance)}
    ${renderTransfers(state, club)}`;
}
