/* ==========================================================================
   SEÇÕES DO JOGO EM JANELAS
   Tabelas, Copa, Agenda e as do menu História. Cada uma é uma janela que se redesenha no lugar.
   ========================================================================== */

import { renderAgendaHtml, renderAgendaToolbar, renderCupHtml, renderTablesHtml } from './competition-ui.js';
import { renderChampionsHtml, renderChartsHtml, renderClubsHtml, renderRankingHtml } from './history-ui.js';
import { renderFinanceHtml } from './finance-ui.js';
import { renderMarketHtml } from './market-ui.js';
import { renderIcon } from './icons.js';
import { renderDuelSectionHtml, renderDuelToolbar, renderRivalsHtml } from './rivals-ui.js';
import { renderStadiumHtml } from './stadium-ui.js';
import { renderTacticsHtml } from './tactics-ui.js';
import { getTopWindowBox, isWindowOpen, openWindow, updateWindow } from './windows.js';

/** `toolbar` fica no cabeçalho, que não sai do lugar ao rolar. */
const SECTIONS = {
  agenda: { title: 'Agenda', icon: 'calendar', render: renderAgendaHtml, toolbar: renderAgendaToolbar },
  tables: { title: 'Tabelas', icon: 'table', render: renderTablesHtml },
  cup: { title: 'Copa e Supercopa', icon: 'bracket', render: renderCupHtml },
  stadium: { title: 'Estádio', icon: 'stadium', render: renderStadiumHtml },
  market: { title: 'Mercado', icon: 'handshake', render: renderMarketHtml },
  tactics: { title: 'Painel Tático', icon: 'clipboard', render: renderTacticsHtml },
  rivals: { title: 'Rivais e fregueses', icon: 'tactic-allout', render: renderRivalsHtml },
  duel: { title: 'Confronto direto', icon: 'history', render: renderDuelSectionHtml, toolbar: renderDuelToolbar },
  finance: { title: 'Finanças', icon: 'coin', render: renderFinanceHtml },
  clubs: { title: 'Clubes', icon: 'search', render: renderClubsHtml },
  champions: { title: 'Campeões e recordes', icon: 'history', render: renderChampionsHtml },
  ranking: { title: 'Ranking', icon: 'ranking', render: renderRankingHtml },
  charts: { title: 'Gráficos e mapa', icon: 'chart', render: renderChartsHtml }
};

export const SECTION_IDS = Object.keys(SECTIONS);

export function renderSectionHtml(state, id) {
  const { title, icon, render, toolbar } = SECTIONS[id];
  return `
    <div class="modal-header">
      <h3>${renderIcon(icon, { size: 20 })} ${title}</h3>
      ${toolbar ? `<div class="modal-header-toolbar">${toolbar(state)}</div>` : ''}
      <button type="button" class="modal-close" data-action="close-modal" title="Fechar (Esc)" aria-label="Fechar">✕</button>
    </div>
    ${render(state)}`;
}

export function openSection(state, id) {
  openWindow(id, renderSectionHtml(state, id), { title: SECTIONS[id].title, isFull: true });
  if (id === 'agenda') getTopWindowBox().querySelector('.is-next-game')?.scrollIntoView({ block: 'center' });
}

/** Redesenha a seção se ela estiver aberta, mesmo com outra janela por cima. */
export function refreshSection(state, id) {
  if (isWindowOpen(id)) updateWindow(id, renderSectionHtml(state, id));
}

export const refreshOpenSections = state => SECTION_IDS.forEach(id => refreshSection(state, id));
