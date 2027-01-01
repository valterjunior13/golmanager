/* ==========================================================================
   JANELA ESTÁDIO
   Só monta o conteúdo; as regras ficam em js/stadium.js.
   ========================================================================== */

import { CROWD_LEVELS, FULL_HOUSE } from './attendance.js';
import { getClubPalette } from './club-colors.js';
import { getClubById } from './engine.js';
import { FINANCE_RULES, formatCash, getFinance } from './finance.js';
import { renderCash } from './finance-ui.js';
import { escapeHtml, renderIcon } from './icons.js';
import { getMarketStatus } from './market-ui.js';
import {
  canChangeTicket, GATE_PER_WORK, getFullHouseGate, getTicketId, getWorkBlock, getWorkCost, getWorksDone, previewTicket, TICKETS, WORKS
} from './stadium.js';

/** Lances de arquibancada, de baixo para cima: x inicial e y do topo de cada um. */
const TIERS = [{ x: 24, y: 84 }, { x: 12, y: 56 }, { x: 4, y: 28 }];
const ROWS = 3;
const SEAT = 8;
const EMPTY_SEAT = '#5b6675';

/** O estádio cresce com as obras e enche com a torcida esperada no próximo jogo em casa. */
function renderStadiumSvg(club, works, share) {
  const [main, second = '#ffffff'] = getClubPalette(club);
  let seed = club.id + 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const tiers = TIERS.slice(0, Math.min(works + 1, TIERS.length));
  const stands = tiers.map(({ x, y }) => {
    const width = 320 - x * 2;
    let seats = '';
    for (let row = 0; row < ROWS; row++) {
      for (let sx = x + 5; sx < x + width - 6; sx += SEAT) {
        const color = next() < share ? (next() < 0.6 ? main : second) : EMPTY_SEAT;
        seats += `<rect x="${sx}" y="${y + 4 + row * SEAT}" width="5" height="5" rx="1.5" fill="${color}"/>`;
      }
    }
    return `<rect x="${x}" y="${y}" width="${width}" height="28" rx="3" fill="#39434f"/>${seats}`;
  }).join('');
  const top = tiers.at(-1).y;
  const hasRoof = works === WORKS.length;
  const roof = `<path d="M0 ${top}L18 ${top - 16}H302L320 ${top}Z" fill="#e9edf2"/><path d="M18 ${top - 16}H302" stroke="${main}" stroke-width="4"/>`;
  const lights = works > 0
    ? [30, 290].map(x => `<path d="M${x} ${top}V${top - 18}" stroke="#8a95a3" stroke-width="3"/><rect x="${x - 9}" y="${top - 26}" width="18" height="9" rx="2" fill="#fff3b0"/>`).join('')
    : '';
  return `
    <svg class="stadium-art" viewBox="0 ${top - 30} 320 ${190 - top}" role="img" aria-label="Estádio do ${escapeHtml(club.name)}, com ${works} de ${WORKS.length} obras">
      <rect y="${top - 30}" width="320" height="${190 - top}" rx="6" fill="#16233a"/>
      ${hasRoof ? roof : lights}${stands}<rect x="24" y="113" width="272" height="13" rx="2" fill="${main}" stroke="#cfd6df"/>
      <path d="M12 128H308L320 160H0Z" fill="#2f9e44"/>
      <path d="M60 128H110L104 160H42ZM160 128H210L220 160H158ZM258 128H296L306 160H272Z" fill="#37b24d"/>
      <path d="M160 128V160M118 128L112 144H208L202 128" fill="none" stroke="#e6fcf5" stroke-width="1.6"/>
    </svg>`;
}

function renderWork(club, { name, summary }, index) {
  const done = getWorksDone(club);
  const isNext = index === done;
  const block = isNext ? getWorkBlock(club) : null;
  const action = index < done
    ? `<strong class="work-done">${renderIcon('check', { size: 16 })} Pronta</strong>`
    : isNext
      ? `<button type="button" class="btn btn-primary" data-action="build-work" ${block ? 'disabled' : ''}>Construir por ${formatCash(getWorkCost(club, index))}</button>${block ? `<small class="market-block">${block}</small>` : ''}`
      : `<small class="market-block">Depois da anterior, por ${formatCash(getWorkCost(club, index))}</small>`;
  return `
    <section class="work-card ${index < done ? 'is-done' : isNext ? 'is-next' : ''}">
      <h4>${index + 1}. ${name}</h4>
      <p>${summary}</p>
      <p><strong>+${Math.round(GATE_PER_WORK * 100)}% de bilheteria</strong></p>
      <div>${action}</div>
    </section>`;
}

function renderTicket(state, club, id) {
  const { label, gate, summary } = TICKETS[id];
  const isCurrent = getTicketId(club) === id;
  const preview = previewTicket(state, club, id);
  const price = gate === 1 ? 'Preço de sempre' : `Preço ${gate > 1 ? '+' : '-'}${Math.round(Math.abs(gate - 1) * 100)}%`;
  return `
    <button type="button" class="ticket-card" data-action="set-ticket" data-ticket="${id}" aria-pressed="${isCurrent}" ${canChangeTicket(state) ? '' : 'disabled'}>
      <strong>${label} <small>${price}</small></strong>
      <span>${summary}</span>
      ${preview ? `<span class="ticket-preview">${CROWD_LEVELS[preview.level]}, <b class="num">${formatCash(preview.gate)}</b></span>` : ''}
    </button>`;
}

/** Só abre com um clube escolhido (TOP_ITEMS, em js/panel-ui.js). */
export function renderStadiumHtml(state) {
  const club = getClubById(state, state.followedClubId);
  const [works, ticketId] = [getWorksDone(club), getTicketId(club)];
  const next = previewTicket(state, club, ticketId);
  const rival = next ? getClubById(state, next.rivalId) : null;
  const tile = (label, value, text) => `<div class="cash-tile"><span>${label}</span>${value}<small>${text}</small></div>`;
  const market = getMarketStatus(state);
  return `
    <div class="stadium-top">
      <div class="card">
        ${renderStadiumSvg(club, works, FINANCE_RULES.occupancy[next?.level ?? FULL_HOUSE])}
        <p class="cash-note">${rival ? `Próximo jogo em casa pela liga, contra o ${escapeHtml(rival.name)}. Se fosse hoje, a lotação seria <strong>${CROWD_LEVELS[next.level]}</strong>, com renda de ${formatCash(next.gate)}.` : 'Não há mais jogo da liga em casa neste ano.'}</p>
      </div>
      <div class="stadium-tiles">
        ${tile('Em caixa', renderCash(getFinance(club).cash), 'Obra só começa com dinheiro na mão.')}
        ${tile('Casa cheia rende', renderCash(getFullHouseGate(club)), 'Já com as obras e o ingresso de hoje.')}
        ${tile('Obras', `<strong class="num">${works} de ${WORKS.length}</strong>`, works ? `A bilheteria rende ${Math.round(works * GATE_PER_WORK * 100)}% a mais.` : 'Cada uma rende para sempre.')}
      </div>
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">${renderIcon('upgrade', { size: 18 })} Obras</div></div>
      <div class="market-tiers">${WORKS.map((work, i) => renderWork(club, work, i)).join('')}</div>
      <p class="cash-note">A obra fica pronta na hora e continua no clube se você cair, subir ou trocar de time.</p>
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">${renderIcon('coin', { size: 18 })} Ingresso</div><span>${canChangeTicket(state) ? `Dá para trocar até a janela fechar. ${market.note}` : `O preço vale pelo turno. ${market.note}`}</span></div>
      <div class="market-tiers" role="group" aria-label="Preço do ingresso">${Object.keys(TICKETS).map(id => renderTicket(state, club, id)).join('')}</div>
      <p class="cash-note">${next ? 'Em cada preço, a torcida e a renda do próximo jogo em casa, com a tabela de hoje. ' : ''}O ingresso não muda o resultado dos jogos.</p>
    </div>`;
}
