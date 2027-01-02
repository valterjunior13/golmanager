/* ==========================================================================
   CLASSIFICAÇÃO NA TELA
   A tabela, inteira ou resumida, e a posição do clube. Usada pelo painel e pela janela Tabelas.
   ========================================================================== */

import { DIV_NAMES } from './config.js';
import { renderCrest } from './crests.js';
import { getClubById, getDivisionsConfig, getSortedStandings } from './engine.js';
import { escapeHtml } from './icons.js';
import { clubLinkAttrs, renderResponsiveClubName } from './ui-state.js';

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

/** Posição de cada clube antes da última rodada disputada, ou null até a segunda. Map de id para posição. */
function getPreviousPositions(league, clubs) {
  const last = league.rounds.findLastIndex(round => round.some(({ played }) => played));
  if (last < 1) return null;
  const table = Object.fromEntries(Object.entries(league.table).map(([id, row]) => [id, { ...row }]));
  for (const { homeId, awayId, hg, ag, played } of league.rounds[last]) {
    if (!played) continue;
    for (const [id, own, other] of [[homeId, hg, ag], [awayId, ag, hg]]) {
      const row = table[id];
      row.gp -= own;
      row.gc -= other;
      row.j -= 1;
      row[own > other ? 'v' : own === other ? 'e' : 'd'] -= 1;
      row.pts -= own > other ? 3 : own === other ? 1 : 0;
    }
  }
  return new Map(getSortedStandings({ ...league, table }, clubs).map(({ clubId }, i) => [clubId, i + 1]));
}

/** Seta de quem subiu ou caiu na última rodada, e quadrado cinza de quem ficou no lugar. */
function renderMoveCell(previous, clubId, position) {
  if (!previous) return '<td class="move-cell"></td>';
  const change = previous.get(clubId) - position;
  const [className, sign, text] = change > 0
    ? ['move-up', '▲', `Subiu ${change}`]
    : change < 0 ? ['move-down', '▼', `Caiu ${-change}`] : ['move-same', '■', 'Manteve a posição'];
  return `<td class="move-cell"><span class="${className}" role="img" aria-label="${text}" title="${text}">${sign}</span></td>`;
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

  const previous = getPreviousPositions(league, state.clubs);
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
            <span class="club-cell clickable" ${clubLinkAttrs(club)} title="${escapeHtml(club.name)}">
              ${renderCrest(club, 19)}<span class="club-link">${escapeHtml(club.name)}</span>
            </span>
          </td>
          ${renderMoveCell(previous, club.id, pos)}
          <td class="num"><strong>${row.pts}</strong></td>
          <td class="num">${row.j}</td>
          <td class="num">${sg > 0 ? '+' + sg : sg}</td>
        </tr>`;
    }

    return `
      <tr class="${zoneCls} ${isFollowed ? 'followed-row' : ''}">
        <td class="pos-cell num">${pos}</td>
        <td class="left">
          <div class="club-cell clickable" ${clubLinkAttrs(club)} title="${escapeHtml(club.name)}">
            ${renderCrest(club, 22)}
            ${renderResponsiveClubName(club, 'club-link')}
          </div>
        </td>
        ${renderMoveCell(previous, club.id, pos)}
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
            <th class="move-cell"><span class="visually-hidden">Mudança na última rodada</span></th>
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
