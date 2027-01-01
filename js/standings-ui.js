/* ==========================================================================
   CLASSIFICAÇÃO NA TELA
   A tabela, inteira ou resumida, e a posição do clube. Usada pelo painel e pela página Tabelas.
   ========================================================================== */

import { DIV_NAMES } from './config.js';
import { renderCrest } from './crests.js';
import { getClubById, getDivisionsConfig, getSortedStandings } from './engine.js';
import { escapeHtml } from './icons.js';
import { renderResponsiveClubName } from './ui-state.js';

const AROUND_ROWS = 5;

/** Posição do clube na série dele, a partir de 1. */
export function getLeaguePosition(state, clubId) {
  const league = state.leagues[getClubById(state, clubId).div];
  return getSortedStandings(league, state.clubs).findIndex(row => row.clubId === clubId) + 1;
}

export const getPositionLabel = (state, clubId) =>
  `${getLeaguePosition(state, clubId)}º na ${DIV_NAMES[getClubById(state, clubId).div]}`;

/** Últimos resultados do clube na liga, em quadrinhos. */
export function renderFormDots(state, clubId, size = 5) {
  const { form } = state.leagues[getClubById(state, clubId).div].table[clubId];
  return form.length
    ? `<span class="form-dots">${form.slice(-size).map(f => `<span class="dot dot-${f}">${f}</span>`).join('')}</span>`
    : '<span class="form-empty">Estreia</span>';
}

function renderZoneClass(divIdx, pos, divCfg) {
  if (divIdx === 0 && pos === 1) return 'zone-champ';
  if (divIdx > 0 && pos <= divCfg.promoteCount) return 'zone-promo';
  if (divCfg.relegateCount > 0 && pos > divCfg.clubCount - divCfg.relegateCount) return 'zone-releg';
  return '';
}

/**
 * isCompact: só posição, pontos, jogos e saldo, para a coluna estreita do painel.
 * aroundClubId: só as cinco linhas em volta deste clube, sem a legenda.
 */
export function renderStandingsTable(state, divIdx, { isCompact = false, aroundClubId = null } = {}) {
  const league = state.leagues[divIdx];
  const divCfg = getDivisionsConfig(state)[divIdx];
  const sorted = getSortedStandings(league, state.clubs);

  const first = aroundClubId === null
    ? 0
    : Math.max(0, Math.min(sorted.length - AROUND_ROWS, sorted.findIndex(row => row.clubId === aroundClubId) - 2));
  const shown = aroundClubId === null ? sorted : sorted.slice(first, first + AROUND_ROWS);

  const rowsHtml = shown.map((row, idx) => {
    const pos = first + idx + 1;
    const club = getClubById(state, row.clubId);
    const sg = row.gp - row.gc;
    const pct = row.j > 0 ? ((row.pts / (row.j * 3)) * 100).toFixed(0) : '0';
    const isFollowed = state.followedClubId === club.id;
    const zoneCls = renderZoneClass(divIdx, pos, divCfg);
    const formHtml = row.form.slice(-5).map(f => `<span class="dot dot-${f}">${f}</span>`).join('');

    if (isCompact) {
      return `
        <tr class="${zoneCls} ${isFollowed ? 'followed-row' : ''}">
          <td class="pos-cell num">${pos}</td>
          <td class="left">
            <span class="club-cell clickable" role="button" tabindex="0" data-action="open-club-modal" data-club-id="${club.id}" title="${escapeHtml(club.name)}">
              ${renderCrest(club, 19)}<span class="club-link">${escapeHtml(club.name)}</span>
            </span>
          </td>
          <td class="num"><strong>${row.pts}</strong></td>
          <td class="num">${row.j}</td>
          <td class="num">${sg > 0 ? '+' + sg : sg}</td>
        </tr>`;
    }

    return `
      <tr class="${zoneCls} ${isFollowed ? 'followed-row' : ''}">
        <td class="pos-cell num">${pos}</td>
        <td class="left">
          <div class="club-cell clickable" data-action="open-club-modal" data-club-id="${club.id}" title="${escapeHtml(club.name)}">
            ${renderCrest(club, 22)}
            ${renderResponsiveClubName(club, 'club-link')}
          </div>
        </td>
        <td class="num"><strong>${row.pts}</strong></td>
        <td class="num">${row.j}</td>
        <td class="num">${row.v}</td>
        <td class="num">${row.e}</td>
        <td class="num">${row.d}</td>
        <td class="num col-extra">${row.gp}</td>
        <td class="num col-extra">${row.gc}</td>
        <td class="num">${sg > 0 ? '+' + sg : sg}</td>
        <td class="num col-extra">${pct}%</td>
        <td class="col-extra"><div class="form-dots">${formHtml || '<span style="color:var(--text-dim)">—</span>'}</div></td>
      </tr>`;
  }).join('');

  return `
    <div class="table-wrap">
      <table class="${isCompact ? 'table-compact' : 'table-standings'}">
        <thead>
          <tr>
            <th>#</th>
            <th class="left">Clube</th>
            <th>P</th>
            <th>J</th>
            ${isCompact ? '<th>SG</th>' : '<th>V</th><th>E</th><th>D</th><th class="col-extra">GP</th><th class="col-extra">GC</th><th>SG</th><th class="col-extra">%</th><th class="col-extra">Forma</th>'}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
    ${aroundClubId === null ? renderLegend(divIdx, divCfg) : ''}`;
}

function renderLegend(divIdx, divCfg) {
  const promoLabel = divCfg.promoteCount > 1 ? `Acesso (G${divCfg.promoteCount})` : 'Acesso';
  const relegLabel = divCfg.relegateCount > 1 ? `Rebaixamento (Z${divCfg.relegateCount})` : 'Rebaixamento';
  return `
    <div class="legend-bar">
      ${divIdx === 0 ? '<span class="legend-item"><span class="legend-swatch" style="background:var(--gold)"></span>Campeão</span>' : ''}
      ${divIdx > 0 && divCfg.promoteCount > 0 ? `<span class="legend-item"><span class="legend-swatch" style="background:var(--blue)"></span>${promoLabel}</span>` : ''}
      ${divCfg.relegateCount > 0 ? `<span class="legend-item"><span class="legend-swatch" style="background:var(--red)"></span>${relegLabel}</span>` : ''}
    </div>`;
}
