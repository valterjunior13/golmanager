/* ==========================================================================
   JANELAS DA MEMÓRIA DO JOGO: CAMPEÕES, RANKING, GRÁFICOS E CLUBES
   Só montam o conteúdo. Quem abre e redesenha as janelas é js/sections.js.
   ========================================================================== */

import { ATTRIBUTES, getClubNature, getShownAttributes, getShownStrength } from './attributes.js';
import {
  canHighlightFollowedClub,
  renderClubsMap,
  renderClubStrengthHistoryChart,
  renderPositionEvolutionChart,
  renderTitlesStackedChart
} from './charts.js';
import { DIV_NAMES, DIV_SHORT } from './config.js';
import { renderCrest } from './crests.js';
import { getClubById, getNationalRanking, getSortedStandings } from './engine.js';
import { escapeHtml, renderIcon, renderTrophyIcon } from './icons.js';
import { RIVAL_STYLES } from './rival-brain.js';
import { clubLinkAttrs, matchesClubFilter, renderResponsiveClubName, uiState } from './ui-state.js';
import { getTopWindowBox } from './windows.js';

/** Séries e busca, no alto das listas com os 80 clubes. */
const renderClubToolbar = (state, { action, div, inputId, search }) => `
  <div class="search-toolbar">
    <div class="subtabs" style="margin-bottom:0;">
      ${[{ key: 'all', label: `Todas (${state.clubs.length})` }, ...DIV_NAMES.map((label, i) => ({ key: String(i), label }))].map(({ key, label }) =>
        `<button type="button" class="subtab ${div === key ? 'active' : ''}" data-action="${action}" data-div="${key}">${label}</button>`).join('')}
    </div>
    <input type="search" id="${inputId}" class="search-input" value="${escapeHtml(search)}" placeholder="Buscar clube, sigla ou cidade..." aria-label="Buscar clube" />
  </div>`;

/* ==========================================================================
   GRÁFICOS E MAPA (FILTROS PARA 20 CLUBES)
   ========================================================================== */
export function renderChartsHtml(state) {
  const league = state.leagues[uiState.chartDiv] || state.leagues[0];
  const isLargeLeague = league && league.clubIds.length > 10;

  const divOptions = DIV_NAMES.map((n, i) =>
    `<option value="${i}" ${uiState.chartDiv === i ? 'selected' : ''}>${n}</option>`
  ).join('');

  const clubOptions = [...state.clubs]
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map(c => `<option value="${c.id}" ${uiState.chartClubId === c.id ? 'selected' : ''}>${escapeHtml(c.name)} (${DIV_NAMES[c.div]})</option>`)
    .join('');

  const filterDefs = [
    { key: 'top', icon: 'ranking', label: 'Top 6' },
    { key: 'bottom', icon: 'warning', label: 'Z4 / Baixo' },
    { key: 'neighbors', icon: 'penalty', label: 'Vizinhos' },
    { key: 'custom', icon: 'settings', label: 'Seleção (até 6)' },
    { key: 'all', icon: 'table', label: `Todos (${league.clubIds.length})` }
  ];

  const filterBarHtml = isLargeLeague ? `
    <div class="chart-filter-bar">
      ${filterDefs.map(f => `
        <button class="subtab ${uiState.chartFilter === f.key ? 'active' : ''}" data-action="set-chart-filter" data-filter="${f.key}">
          ${renderIcon(f.icon, { size: 15 })} ${f.label}
        </button>`).join('')}
    </div>` : '';

  const evolutionFilter = isLargeLeague ? uiState.chartFilter : 'all';
  const canHighlight = canHighlightFollowedClub(state, uiState.chartDiv, evolutionFilter);
  const allColorsOn = uiState.chartShowAllColors || !canHighlight;
  const colorSwitchTitle = canHighlight
    ? 'Ligada: cada clube na sua cor. Desligada: só o seu clube em cor.'
    : 'Sempre ligada na Seleção e nas séries em que o seu clube não joga.';
  const colorSwitchHtml = `
    <button type="button" class="chart-color-switch ${allColorsOn ? 'on' : ''}" role="switch" aria-checked="${allColorsOn}" data-action="toggle-chart-colors" title="${colorSwitchTitle}" ${canHighlight ? '' : 'disabled'}>
      <span class="chart-color-switch-track" aria-hidden="true"></span> Cores de todos os clubes
    </button>`;

  let customChipsHtml = '';
  if (isLargeLeague && uiState.chartFilter === 'custom') {
    const sorted = getSortedStandings(league, state.clubs);
    const selectedSet = new Set(uiState.chartSelectedIds);
    customChipsHtml = `
      <div class="chart-club-chips">
        ${sorted.map((row, idx) => {
          const c = getClubById(state, row.clubId);
          const active = selectedSet.has(c.id);
          return `
            <button class="club-chip ${active ? 'active' : ''}" data-action="toggle-chart-club" data-club-id="${c.id}" title="${escapeHtml(c.name)}">
              ${renderCrest(c, 16)}
              <span>${idx + 1}º ${escapeHtml(c.abbr)}</span>
            </button>`;
        }).join('')}
      </div>`;
  }

  return `
    <div style="display:flex; flex-direction:column; gap:16px;">
      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('chart', { size: 18 })} Evolução de Posições na Temporada (${state.year})</div>
          <div class="chart-controls" style="margin:0;">
            <select class="input-select" data-action="set-chart-div">${divOptions}</select>
          </div>
        </div>
        <div class="chart-toolbar">
          ${filterBarHtml}
          ${colorSwitchHtml}
        </div>
        ${customChipsHtml}
        <div class="chart-box">
          ${renderPositionEvolutionChart(state, uiState.chartDiv, {
            filter: evolutionFilter,
            selectedClubIds: uiState.chartSelectedIds,
            showAllColors: uiState.chartShowAllColors
          })}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('stadium', { size: 18 })} Mapa dos Clubes</div>
          <div class="subtabs" style="margin:0;">
            ${['all', ...DIV_NAMES.keys()].map(div => `<button class="subtab ${uiState.mapDiv === div ? 'active' : ''}" data-action="set-map-div" data-div="${div}">${div === 'all' ? 'Todas' : DIV_NAMES[div]}</button>`).join('')}
          </div>
        </div>
        ${renderClubsMap(state, uiState.mapDiv)}
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('chart', { size: 18 })} Curva Histórica de Força &amp; Divisões</div>
          <div class="chart-controls" style="margin:0;">
            <select class="input-select" data-action="set-chart-club">${clubOptions}</select>
          </div>
        </div>
        <div class="chart-box">${renderClubStrengthHistoryChart(state, uiState.chartClubId)}</div>
      </div>
    </div>`;
}

/* ==========================================================================
   RANKING E TABELA HISTÓRICA
   ========================================================================== */
function renderRankingTableBodyHtml(state) {
  const q = uiState.rankingSearch.trim().toLowerCase();
  const divF = uiState.rankingDivFilter;

  if (uiState.rankingMode === 'national') {
    const ranked = getNationalRanking(state);
    const filtered = ranked
      .map((club, idx) => ({ club, pos: idx + 1 }))
      .filter(item => matchesClubFilter(item.club, q, divF));

    if (filtered.length === 0) {
      return '<tr><td colspan="9" style="color:var(--text-muted); padding:20px;">Nenhum clube encontrado para este filtro.</td></tr>';
    }

    return filtered.map(({ club: c, pos }) => {
      const diff = (c.prevRankPos || pos) - pos;
      const trendHtml = diff > 0
        ? `<span class="trend-up">▲ ${diff}</span>`
        : diff < 0
          ? `<span class="trend-down">▼ ${Math.abs(diff)}</span>`
          : `<span class="trend-same">•</span>`;
      const isFollowed = state.followedClubId === c.id;

      return `
        <tr class="${isFollowed ? 'followed-row' : ''}">
          <td class="num"><strong>${pos}º</strong></td>
          <td>${trendHtml}</td>
          <td class="left">
            <div class="club-cell clickable" ${clubLinkAttrs(c)}>
              ${renderCrest(c, 22)}
              <span class="club-link">${escapeHtml(c.name)}</span>
            </div>
          </td>
          <td><span class="div-badge div-${c.div}">${DIV_NAMES[c.div]}</span></td>
          <td class="num"><strong>${c.rankPoints}</strong></td>
          <td class="num">${getShownStrength(c)}</td>
          <td class="num">${c.titles.serieA}</td>
          <td class="num">${c.titles.cup}</td>
          <td class="num">${c.titles.supercup}</td>
        </tr>`;
    }).join('');
  }

  const statProp = uiState.rankingMode === 'allTime'
    ? 'allTime'
    : uiState.rankingMode === 'serieA'
      ? 'serieAStats'
      : 'cupStats';

  const sorted = [...state.clubs].sort((a, b) => {
    const sa = a[statProp];
    const sb = b[statProp];
    const ptsA = sa.v * 3 + sa.e;
    const ptsB = sb.v * 3 + sb.e;
    if (ptsB !== ptsA) return ptsB - ptsA;
    if (sb.v !== sa.v) return sb.v - sa.v;
    return (sb.gp - sb.gc) - (sa.gp - sa.gc);
  });

  const filtered = sorted
    .map((club, idx) => ({ club, pos: idx + 1 }))
    .filter(item => matchesClubFilter(item.club, q, divF));

  if (filtered.length === 0) {
    return '<tr><td colspan="12" style="color:var(--text-muted); padding:20px;">Nenhum clube encontrado para este filtro.</td></tr>';
  }

  return filtered.map(({ club: c, pos }) => {
    const s = c[statProp];
    const pts = s.v * 3 + s.e;
    const sg = s.gp - s.gc;
    const pct = s.j > 0 ? ((pts / (s.j * 3)) * 100).toFixed(1) : '0.0';
    const isFollowed = state.followedClubId === c.id;

    return `
      <tr class="${isFollowed ? 'followed-row' : ''}">
        <td class="num"><strong>${pos}º</strong></td>
        <td class="left">
          <div class="club-cell clickable" ${clubLinkAttrs(c)}>
            ${renderCrest(c, 22)}
            <span class="club-link">${escapeHtml(c.name)}</span>
          </div>
        </td>
        <td><span class="div-badge div-${c.div}">${DIV_SHORT[c.div]}</span></td>
        <td class="num"><strong>${pts}</strong></td>
        <td class="num">${s.j}</td>
        <td class="num">${s.v}</td>
        <td class="num">${s.e}</td>
        <td class="num">${s.d}</td>
        <td class="num">${s.gp}</td>
        <td class="num">${s.gc}</td>
        <td class="num">${sg > 0 ? '+' + sg : sg}</td>
        <td class="num">${pct}%</td>
      </tr>`;
  }).join('');
}

/** Refaz só as linhas, para a busca não perder o cursor. */
export function updateRankingTableView(state) {
  const tbody = getTopWindowBox()?.querySelector('#rankingTableBody');
  if (tbody) tbody.innerHTML = renderRankingTableBodyHtml(state);
}

export function renderRankingHtml(state) {
  const modes = [
    { key: 'national', icon: 'ranking', label: 'Ranking Nacional' },
    { key: 'allTime', icon: 'table', label: 'Tabela Histórica Geral' },
    { key: 'serieA', icon: 'trophy-a', label: 'Histórica da Série A' },
    { key: 'cup', icon: 'trophy-cup', label: 'Histórica da Copa' }
  ];

  const subtabs = modes.map(m =>
    `<button class="subtab ${uiState.rankingMode === m.key ? 'active' : ''}" data-action="set-ranking-mode" data-mode="${m.key}">${renderIcon(m.icon, { size: 16 })} ${m.label}</button>`
  ).join('');

  const toolbarHtml = renderClubToolbar(state, {
    action: 'set-ranking-div',
    div: uiState.rankingDivFilter,
    inputId: 'rankingSearchInput',
    search: uiState.rankingSearch
  });

  if (uiState.rankingMode === 'national') {
    return `
      <div class="subtabs">${subtabs}</div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('ranking', { size: 18 })} Ranking Nacional de Clubes (${state.year})</div>
          <span style="font-size:12px; color:var(--text-muted);">Define o mando da Copa em duelos da mesma divisão</span>
        </div>
        ${toolbarHtml}
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Var</th>
                <th class="left">Clube</th>
                <th>Divisão</th>
                <th>Pontos</th>
                <th>Força</th>
                <th>Série A</th>
                <th>Copa</th>
                <th>Supercopa</th>
              </tr>
            </thead>
            <tbody id="rankingTableBody">${renderRankingTableBodyHtml(state)}</tbody>
          </table>
        </div>
      </div>`;
  }

  const activeMode = modes.find(m => m.key === uiState.rankingMode) || modes[1];
  return `
    <div class="subtabs">${subtabs}</div>
    <div class="card">
      <div class="card-header">
        <div class="card-title">${renderIcon(activeMode.icon, { size: 18 })} ${activeMode.label}</div>
      </div>
      ${toolbarHtml}
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th class="left">Clube</th>
              <th>Div</th>
              <th>P</th>
              <th>J</th>
              <th>V</th>
              <th>E</th>
              <th>D</th>
              <th>GP</th>
              <th>GC</th>
              <th>SG</th>
              <th>%</th>
            </tr>
          </thead>
          <tbody id="rankingTableBody">${renderRankingTableBodyHtml(state)}</tbody>
        </table>
      </div>
    </div>`;
}

/* ==========================================================================
   CAMPEÕES E RECORDES
   ========================================================================== */
export function renderChampionsHtml(state) {
  const topA = [...state.clubs].sort((a, b) => b.titles.serieA - a.titles.serieA)[0];
  const topCup = [...state.clubs].sort((a, b) => b.titles.cup - a.titles.cup)[0];
  const maxPts = state.records.maxPoints;
  const bigWin = state.records.biggestWin;

  const maxPtsClub = maxPts ? getClubById(state, maxPts.clubId) : null;
  const bigWClub = bigWin ? getClubById(state, bigWin.winnerId) : null;
  const bigLClub = bigWin ? getClubById(state, bigWin.loserId) : null;

  const recordsHtml = `
    <div class="grid-records">
      <div class="record-card">
        <span class="record-label">${renderTrophyIcon('serieA', 16)} Maior Campeão — Série A</span>
        <span class="record-value">${topA && topA.titles.serieA > 0 ? `${escapeHtml(topA.name)} (${topA.titles.serieA})` : '—'}</span>
      </div>
      <div class="record-card">
        <span class="record-label">${renderTrophyIcon('cup', 16)} Maior Campeão — Copa</span>
        <span class="record-value">${topCup && topCup.titles.cup > 0 ? `${escapeHtml(topCup.name)} (${topCup.titles.cup})` : '—'}</span>
      </div>
      <div class="record-card">
        <span class="record-label">${renderIcon('chart', { size: 16 })} Recorde de Pontos (Série A)</span>
        <span class="record-value">${maxPtsClub ? `${maxPts.pts} pts — ${escapeHtml(maxPtsClub.name)} (${maxPts.year})` : '—'}</span>
      </div>
      <div class="record-card">
        <span class="record-label">${renderIcon('goal', { size: 16 })} Maior Goleada</span>
        <span class="record-value" title="${bigWClub && bigLClub ? `${escapeHtml(bigWClub.name)} ${bigWin.gf}x${bigWin.ga} ${escapeHtml(bigLClub.name)}` : ''}">${bigWClub ? `${escapeHtml(bigWClub.abbr)} ${bigWin.gf}x${bigWin.ga} ${escapeHtml(bigLClub.abbr)} (${bigWin.year})` : '—'}</span>
      </div>
    </div>`;

  const historyRows = state.history.length === 0
    ? '<tr><td colspan="7" style="color:var(--text-muted); padding:20px;">Nenhuma temporada concluída ainda.</td></tr>'
    : state.history.map(h => {
        const cA = getClubById(state, h.serieA);
        const cB = getClubById(state, h.serieB);
        const cC = getClubById(state, h.serieC);
        const cD = getClubById(state, h.serieD);
        const cCup = getClubById(state, h.cup);
        const cSC = getClubById(state, h.supercup);

        const cell = c => c
          ? `<div class="club-cell clickable" ${clubLinkAttrs(c)} title="${escapeHtml(c.name)}">${renderCrest(c, 18)}<span class="club-link">${escapeHtml(c.abbr)}</span></div>`
          : '—';

        return `
          <tr>
            <td class="num"><strong>${h.year}</strong></td>
            <td class="left">${cell(cA)}</td>
            <td class="left">${cell(cCup)}</td>
            <td class="left">${cell(cSC)}</td>
            <td class="left">${cell(cB)}</td>
            <td class="left">${cell(cC)}</td>
            <td class="left">${cell(cD)}</td>
          </tr>`;
      }).join('');

  return `
    ${recordsHtml}
    <div class="card" style="margin-bottom:16px;">
      <div class="card-header">
        <div class="card-title">${renderTrophyIcon('supercup', 18)} Quadro Geral de Títulos</div>
      </div>
      <div class="chart-box">${renderTitlesStackedChart(state)}</div>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="card-title">${renderIcon('history', { size: 18 })} Campeões por Temporada</div>
        <span style="font-size:12px; color:var(--text-muted);">${state.history.length} temporada(s) concluída(s)</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Ano</th>
              <th class="left">${renderTrophyIcon('serieA', 13)} Série A</th>
              <th class="left">${renderTrophyIcon('cup', 13)} Copa</th>
              <th class="left">${renderTrophyIcon('supercup', 13)} Supercopa</th>
              <th class="left">${renderTrophyIcon('serieB', 13)} Série B</th>
              <th class="left">${renderTrophyIcon('serieC', 13)} Série C</th>
              <th class="left">${renderTrophyIcon('serieD', 13)} Série D</th>
            </tr>
          </thead>
          <tbody>${historyRows}</tbody>
        </table>
      </div>
    </div>`;
}

/* ==========================================================================
   CLUBES: OS 80 LADO A LADO, PARA COMPARAR
   ========================================================================== */
/** Colunas que ordenam a lista. Todas do maior para o menor, menos a posição. */
const CLUB_SORTS = [
  { key: 'pos', label: 'Posição', short: '#', get: ({ club, pos }) => -(club.div * 100 + pos) },
  { key: 'str', label: 'Força', short: 'For', get: ({ club }) => club.str },
  ...ATTRIBUTES.map(({ key, name }, i) => ({ key, label: name, short: name.slice(0, 3), get: ({ attributes }) => attributes[i].value }))
];

function getListedClubs(state) {
  const query = uiState.clubsSearch.trim().toLowerCase();
  const sort = CLUB_SORTS.find(({ key }) => key === uiState.clubsSort) ?? CLUB_SORTS[0];
  const byPosition = CLUB_SORTS[0].get;
  return state.leagues
    .flatMap(league => getSortedStandings(league, state.clubs).map(({ clubId }, i) => ({ club: getClubById(state, clubId), pos: i + 1 })))
    .filter(({ club }) => matchesClubFilter(club, query, uiState.clubsDiv))
    .map(item => ({ ...item, attributes: getShownAttributes(item.club) }))
    .sort((a, b) => sort.get(b) - sort.get(a) || byPosition(b) - byPosition(a));
}

function renderClubRowsHtml(state) {
  const rows = getListedClubs(state).map(({ club, pos, attributes }) => {
    const best = Math.max(...attributes.map(({ value }) => value));
    return `
      <tr class="${club.id === state.followedClubId ? 'followed-row' : ''}">
        <td class="num"><strong>${pos}º</strong></td>
        <td class="left"><div class="club-cell clickable" ${clubLinkAttrs(club)} title="${escapeHtml(club.name)}">${renderCrest(club, 22)}${renderResponsiveClubName(club, 'club-link')}</div></td>
        <td class="clubs-div"><span class="div-badge div-${club.div}">${DIV_SHORT[club.div]}</span></td>
        <td class="left clubs-style">${RIVAL_STYLES[getClubNature(club).style].name}</td>
        <td class="num"><strong>${getShownStrength(club)}</strong></td>
        ${attributes.map(({ value }) => `<td class="num ${value === best ? 'is-best' : ''}">${value}</td>`).join('')}
      </tr>`;
  });
  return rows.join('') || '<tr><td colspan="10" class="clubs-empty">Nenhum clube encontrado.</td></tr>';
}

/** Refaz só as linhas, para a busca não perder o cursor. */
export function updateClubsView(state) {
  const tbody = getTopWindowBox()?.querySelector('#clubsTableBody');
  if (tbody) tbody.innerHTML = renderClubRowsHtml(state);
}

export function renderClubsHtml(state) {
  const sortHead = ({ key, label, short }) => {
    const isCurrent = key === uiState.clubsSort;
    return `<th ${isCurrent ? `aria-sort="${key === 'pos' ? 'ascending' : 'descending'}"` : ''}><button type="button" data-action="sort-clubs" data-key="${key}" title="Ordenar por ${label.toLowerCase()}"><span class="club-label-full">${label}</span><span class="club-label-short">${short}</span></button></th>`;
  };
  const [position, ...values] = CLUB_SORTS;
  return `
    ${renderClubToolbar(state, { action: 'set-clubs-div', div: uiState.clubsDiv, inputId: 'clubsSearchInput', search: uiState.clubsSearch })}
    <div class="table-wrap">
      <table class="clubs-table">
        <thead><tr>${sortHead(position)}<th class="left">Clube</th><th class="clubs-div">Série</th><th class="left clubs-style">Estilo natural</th>${values.map(sortHead).join('')}</tr></thead>
        <tbody id="clubsTableBody">${renderClubRowsHtml(state)}</tbody>
      </table>
    </div>
    <p class="section-note">Clique no título de uma coluna para ordenar por ela. Em verde, o ponto mais forte de cada clube.</p>`;
}
