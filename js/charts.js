/* ==========================================================================
   GRÁFICOS NATIVOS EM SVG & VISUALIZAÇÕES DE TÍTULOS (ZERO BIBLIOTECAS)
   Adaptado para ligas de 20 clubes (filtros Top 6 / Z4 / Vizinhos / Seleção / Todos).
   ========================================================================== */

import { DIV_NAMES } from './config.js';
import { assignClubLines, getAccessibleClubColor } from './club-colors.js';
import { renderCrest } from './crests.js';
import { escapeHtml, renderTrophyIcon, renderTrophyRepeat } from './icons.js';
import {
  getDivisionsConfig,
  getClubById,
  getSortedStandings
} from './engine.js';
import { HEAT_LEVELS, getClubGeography, renderClubHeatMap } from './brazil-map.js';

/**
 * Protege um trecho HTML para uso em data-tip. O navegador desfaz um nível de
 * escape ao ler o atributo, então "&" também precisa ser escapado aqui.
 */
function escAttr(html) {
  return String(html).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function getCurrentTheme() {
  if (typeof document !== 'undefined' && document.documentElement) {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }
  return 'dark';
}

const CHART_COMPACT_WIDTH = 820;

/**
 * Largura de desenho dos gráficos de linha. No computador, acompanha o cartão dentro da janela (até
 * 1240px, com 93px de margens); em telas menores, mantém o desenho compacto, que encolhe junto.
 */
export function getLineChartWidth() {
  const viewport = typeof window !== 'undefined' ? window.innerWidth : 0;
  return viewport >= 1100 ? Math.min(viewport - 32, 1240) - 93 : CHART_COMPACT_WIDTH;
}

/**
 * Seleciona quais linhas (clubes) entram no Gráfico de Evolução conforme o filtro ativo.
 */
function selectEvolutionRows(state, league, sortedRows, filter, selectedClubIds) {
  const clubCount = sortedRows.length;
  const effectiveFilter = clubCount <= 10 && filter === 'top' ? 'all' : filter;
  const chosenIds = new Set();

  if (effectiveFilter === 'all') {
    sortedRows.forEach(r => chosenIds.add(r.clubId));
  } else if (effectiveFilter === 'top') {
    sortedRows.slice(0, Math.min(6, clubCount)).forEach(r => chosenIds.add(r.clubId));
  } else if (effectiveFilter === 'bottom') {
    sortedRows.slice(Math.max(0, clubCount - 6)).forEach(r => chosenIds.add(r.clubId));
  } else if (effectiveFilter === 'neighbors') {
    let centerIdx = sortedRows.findIndex(r => r.clubId === state.followedClubId);
    if (centerIdx === -1) centerIdx = 0;
    const windowSize = Math.min(6, clubCount);
    const start = Math.max(0, Math.min(clubCount - windowSize, centerIdx - 2));
    sortedRows.slice(start, start + windowSize).forEach(r => chosenIds.add(r.clubId));
  } else if (effectiveFilter === 'custom') {
    const validInLeague = new Set(league.clubIds);
    (selectedClubIds || []).forEach(id => {
      if (validInLeague.has(id)) chosenIds.add(id);
    });
    if (chosenIds.size === 0) {
      sortedRows.slice(0, Math.min(4, clubCount)).forEach(r => chosenIds.add(r.clubId));
    }
  } else {
    sortedRows.slice(0, Math.min(6, clubCount)).forEach(r => chosenIds.add(r.clubId));
  }

  // Inclui o clube acompanhado caso pertença à divisão e não seja seleção manual explícita
  if (
    effectiveFilter !== 'custom' &&
    state.followedClubId !== null &&
    league.table[state.followedClubId]
  ) {
    chosenIds.add(state.followedClubId);
  }

  return sortedRows.filter(r => chosenIds.has(r.clubId));
}

/** Cinza das linhas de fundo quando só o clube do jogador fica em destaque. */
export const CHART_NEUTRAL_COLORS = { light: '#94a3b8', dark: '#7e8ea8' };

/**
 * Diz se o destaque de um clube só faz sentido: o clube do jogador precisa estar na divisão
 * exibida e o filtro não pode ser a Seleção, em que o jogador escolhe quem comparar.
 */
export function canHighlightFollowedClub(state, divIdx, filter) {
  const league = state.leagues[divIdx];
  return Boolean(league && league.table[state.followedClubId]) && filter !== 'custom';
}

/**
 * Linha de cada clube da divisão, tirada das camisas. O clube do jogador escolhe primeiro; os
 * demais seguem a ordem fixa do campeonato, para a cor não mudar com o filtro nem com a rodada.
 */
function getDivisionLines(state, league, followedClub, theme) {
  const others = league.clubIds.filter(id => id !== followedClub?.id).map(id => getClubById(state, id));
  const clubs = [followedClub, ...others].filter(Boolean);
  return assignClubLines(clubs, theme, CHART_NEUTRAL_COLORS[theme]);
}

/**
 * 1. Gráfico de Evolução de Posição na Temporada (Bump Chart por Divisão)
 */
export function renderPositionEvolutionChart(state, divIdx, options = {}) {
  const league = state.leagues[divIdx];
  if (!league) return '<p style="color:var(--text-muted)">Sem dados disponíveis.</p>';

  const divCfg = getDivisionsConfig(state)[divIdx];
  const totalRounds = league.rounds.length;
  const clubCount = league.clubIds.length;
  const sortedRows = getSortedStandings(league, state.clubs);
  const playedRounds = sortedRows[0] ? sortedRows[0].posHistory.length : 0;

  if (playedRounds === 0) {
    return '<p style="color:var(--text-muted); padding:20px 0;">Simule pelo menos 1 rodada para ver a evolução de posições rodada a rodada.</p>';
  }

  const filter = options.filter || (clubCount > 10 ? 'top' : 'all');
  const visibleRows = selectEvolutionRows(state, league, sortedRows, filter, options.selectedClubIds);
  const isCrowded = visibleRows.length > 10;
  const highlightOnly = !options.showAllColors && canHighlightFollowedClub(state, divIdx, filter);
  const followedClub = league.table[state.followedClubId] ? getClubById(state, state.followedClubId) : null;

  const theme = getCurrentTheme();
  const lines = getDivisionLines(state, league, followedClub, theme);
  const W = getLineChartWidth();
  const H = clubCount > 10 ? 410 : 300;
  const padL = 42;
  const padR = 112;
  const padT = 22;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xFor = r => padL + (totalRounds <= 1 ? 0 : (r / (totalRounds - 1)) * innerW);
  const yFor = pos => padT + ((pos - 1) / Math.max(1, clubCount - 1)) * innerH;
  const stepY = clubCount > 1 ? innerH / (clubCount - 1) : innerH;

  // Faixas sutis de zona (Campeão/Acesso e Rebaixamento)
  let zonesSvg = '';
  if (divIdx === 0) {
    zonesSvg += `<rect x="${padL}" y="${(padT - stepY * 0.45).toFixed(1)}" width="${innerW}" height="${(stepY * 0.9).toFixed(1)}" fill="var(--gold-bg)" opacity="0.65" />`;
  } else if (divCfg && divCfg.promoteCount > 0) {
    const promoH = (divCfg.promoteCount - 1) * stepY + stepY * 0.9;
    zonesSvg += `<rect x="${padL}" y="${(padT - stepY * 0.45).toFixed(1)}" width="${innerW}" height="${promoH.toFixed(1)}" fill="var(--blue-bg)" opacity="0.55" />`;
  }
  if (divCfg && divCfg.relegateCount > 0) {
    const startPos = clubCount - divCfg.relegateCount + 1;
    const relegY = yFor(startPos) - stepY * 0.45;
    const relegH = (divCfg.relegateCount - 1) * stepY + stepY * 0.9;
    zonesSvg += `<rect x="${padL}" y="${relegY.toFixed(1)}" width="${innerW}" height="${relegH.toFixed(1)}" fill="var(--red-bg)" opacity="0.55" />`;
  }

  let gridSvg = '';
  for (let p = 1; p <= clubCount; p++) {
    const y = yFor(p);
    gridSvg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3,3" stroke-opacity="0.7" />`;
    gridSvg += `<text x="${padL - 10}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="var(--text-muted)" font-size="${clubCount > 10 ? 10 : 11}" font-weight="700">${p}º</text>`;
  }

  const xLabelStep = totalRounds > 16 ? Math.ceil(totalRounds / (W > CHART_COMPACT_WIDTH ? 19 : 13)) : 1;
  for (let r = 0; r < totalRounds; r++) {
    if (r === 0 || r === totalRounds - 1 || (r + 1) % xLabelStep === 0) {
      const x = xFor(r);
      gridSvg += `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="var(--text-muted)" font-size="10">R${r + 1}</text>`;
    }
  }

  // Renderiza linhas com clube acompanhado por cima
  const drawOrder = [...visibleRows].sort((a, b) => {
    const aFol = a.clubId === state.followedClubId ? 1 : 0;
    const bFol = b.clubId === state.followedClubId ? 1 : 0;
    return aFol - bFol;
  });

  let linesSvg = '';
  drawOrder.forEach(row => {
    const club = getClubById(state, row.clubId);
    if (!club) return;
    const isFollowed = state.followedClubId === club.id;
    const isBackground = highlightOnly && !isFollowed;
    const { color: lineColor, stripe } = isBackground ? { color: CHART_NEUTRAL_COLORS[theme], stripe: null } : lines.get(club.id);
    const strokeW = isFollowed ? 3.8 : isBackground && isCrowded ? 1.7 : 2.4;
    // Transparência só nas linhas de fundo: nas demais, ela misturaria a cor do clube com o fundo
    const opacity = isBackground ? (isCrowded ? 0.5 : 0.7) : 1;
    let dotRadius = isFollowed ? 4.2 : (isCrowded ? 2.3 : 3.4);
    if (isBackground) dotRadius = 1.6;
    // Bolinha de fundo é pequena: a borda invisível mantém fácil passar o mouse nela
    const dotStroke = isBackground
      ? 'stroke="transparent" stroke-width="7"'
      : `stroke="var(--bg-panel)" stroke-width="${isCrowded ? 0.7 : 1.1}"`;

    const pts = row.posHistory
      .map((pos, rIdx) => `${xFor(rIdx).toFixed(1)},${yFor(pos).toFixed(1)}`)
      .join(' ');
    linesSvg += `<polyline data-club-id="${club.id}" fill="none" stroke="${lineColor}" stroke-width="${strokeW}" stroke-opacity="${opacity}" points="${pts}" />`;
    if (stripe) linesSvg += `<polyline class="club-line-stripe" fill="none" stroke="${stripe}" stroke-width="${strokeW}" stroke-dasharray="6,6" points="${pts}" />`;

    row.posHistory.forEach((pos, rIdx) => {
      const cx = xFor(rIdx).toFixed(1);
      const cy = yFor(pos).toFixed(1);
      const tip = escAttr(`<strong>${escapeHtml(club.name)}</strong><br>Rodada ${rIdx + 1}: ${pos}º lugar`);
      linesSvg += `<circle cx="${cx}" cy="${cy}" r="${dotRadius}" fill="${lineColor}" ${dotStroke} opacity="${opacity}" class="svg-tip-target" data-tip="${tip}" />`;
    });

    const lastPos = row.posHistory[row.posHistory.length - 1];
    const lastX = xFor(row.posHistory.length - 1);
    const lastY = yFor(lastPos);
    linesSvg += `<text x="${(lastX + 8).toFixed(1)}" y="${(lastY + 3.5).toFixed(1)}" fill="${isFollowed ? 'var(--gold)' : 'var(--text-main)'}" font-size="${isCrowded ? 10 : 11}" font-weight="${isFollowed ? '800' : '600'}">${escapeHtml(club.abbr)} (${lastPos}º)</text>`;
  });

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:${clubCount > 10 ? 430 : 320}px; display:block;">
      ${zonesSvg}
      ${gridSvg}
      ${linesSvg}
    </svg>`;
}

/**
 * 2. Mapa dos Clubes: mapa de calor por estado e números por estado, região e cidade.
 * `divFilter`: 'all' ou o índice da divisão.
 */
export function renderClubsMap(state, divFilter) {
  const clubs = divFilter === 'all' ? state.clubs : state.clubs.filter(c => c.div === divFilter);
  const geo = getClubGeography(clubs);
  const statesWithClubs = geo.states.filter(st => st.clubs.length > 0);
  const repeatedCities = geo.cities.filter(city => city.clubs.length > 1);
  const maxOf = list => Math.max(1, ...list.map(item => item.clubs.length));

  const countLabel = n => `${n} ${n === 1 ? 'clube' : 'clubes'}`;
  const getTip = item => escAttr(
    `<strong>${escapeHtml(item.name)}</strong> — ${countLabel(item.clubs.length)}` +
    (item.clubs.length > 0 ? `<br>${item.clubs.map(c => escapeHtml(c.name)).join(', ')}` : '')
  );
  // Líder da lista; em caso de empate, diz quantos mais têm o mesmo número
  const leaderLabel = (list, getName) => {
    if (list.length === 0) return '—';
    const top = list[0].clubs.length;
    const tied = list.filter(item => item.clubs.length === top).length - 1;
    return `${escapeHtml(getName(list[0]))}${tied > 0 ? ` e mais ${tied}` : ''} (${top})`;
  };
  const renderBars = (list, max) => list.map(item => `
    <div class="geo-bar svg-tip-target" data-tip="${getTip(item)}">
      <span class="geo-bar-name">${escapeHtml(item.name)}</span>
      <span class="geo-bar-track"><i style="width:${((item.clubs.length / max) * 100).toFixed(1)}%"></i></span>
      <span class="num">${item.clubs.length}</span>
    </div>`).join('');

  const kpis = [
    [`${statesWithClubs.length} de ${geo.states.length}`, 'Estados com clube'],
    [leaderLabel(statesWithClubs, st => st.name), 'Estado com mais clubes'],
    [repeatedCities.length > 0 ? leaderLabel(repeatedCities, city => city.name.slice(0, -3)) : 'Nenhuma repetida', 'Cidade com mais clubes'],
    [geo.cities.length, 'Cidades diferentes']
  ];
  const stateRows = geo.unknown.length > 0
    ? [...statesWithClubs, { name: 'Sem estado', clubs: geo.unknown }]
    : statesWithClubs;

  return `
    <div class="geo-grid">
      <div>
        ${renderClubHeatMap(geo.states, getTip)}
        <div class="legend-bar geo-legend">
          ${[...HEAT_LEVELS].reverse().map(h => `<span class="legend-item"><span class="legend-swatch br-heat-swatch-${h.level}"></span>${h.label}</span>`).join('')}
        </div>
      </div>
      <div>
        <div class="geo-kpis">
          ${kpis.map(([value, label]) => `<div><strong>${value}</strong>${label}</div>`).join('')}
        </div>
        <div class="geo-lists">
          <section>
            <h3 class="card-title">Clubes por estado</h3>
            <div class="geo-scroll" tabindex="0" role="region" aria-label="Clubes por estado">${renderBars(stateRows, maxOf(stateRows))}</div>
          </section>
          <section>
            <h3 class="card-title">Clubes por região</h3>
            ${renderBars(geo.regions, maxOf(geo.regions))}
            <h3 class="card-title">Cidades com mais clubes</h3>
            ${repeatedCities.length > 0
              ? renderBars(repeatedCities.slice(0, 4), maxOf(repeatedCities))
              : '<p class="geo-empty">Nenhuma cidade tem mais de um clube.</p>'}
          </section>
        </div>
      </div>
    </div>`;
}

/**
 * 3. Quadro Geral de Títulos (Vitrine com os 6 Troféus Pixel-Art 16x16 + Total)
 * Ligas: Ouro (A) | Prata (B) | Bronze (C) | Ferro (D) + Copa + Supercopa
 */
export function renderTitlesStackedChart(state) {
  const withTitles = state.clubs
    .map(c => ({
      club: c,
      total: c.titles.serieA + c.titles.cup + c.titles.supercup + c.titles.serieB + c.titles.serieC + c.titles.serieD
    }))
    .filter(x => x.total > 0)
    .sort((a, b) => {
      const weight = t =>
        t.serieA * 1000 +
        t.cup * 500 +
        t.supercup * 150 +
        t.serieB * 20 +
        t.serieC * 8 +
        t.serieD * 3;
      const diff = weight(b.club.titles) - weight(a.club.titles);
      return diff !== 0 ? diff : b.total - a.total;
    })
    .slice(0, 12);

  if (withTitles.length === 0) {
    return '<p style="color:var(--text-muted); padding:20px 0;">Nenhum título conquistado ainda. Conclua a temporada para preencher o quadro de troféus.</p>';
  }

  const rowsHtml = withTitles.map((item, idx) => {
    const c = item.club;
    const isFollowed = state.followedClubId === c.id;
    const tip = escAttr(
      `<strong>${escapeHtml(c.name)}</strong><br>Série A: ${c.titles.serieA} | Copa: ${c.titles.cup} | Supercopa: ${c.titles.supercup}<br>Série B: ${c.titles.serieB} | Série C: ${c.titles.serieC} | Série D: ${c.titles.serieD}`
    );

    const groups = [];
    if (c.titles.supercup > 0) {
      groups.push(`<span class="trophy-icon-group" title="Supercopa Nacional: ${c.titles.supercup}">${renderTrophyRepeat('supercup', c.titles.supercup, 16)}</span>`);
    }
    if (c.titles.serieA > 0) {
      groups.push(`<span class="trophy-icon-group" title="Série A: ${c.titles.serieA}">${renderTrophyRepeat('serieA', c.titles.serieA, 15)}</span>`);
    }
    if (c.titles.cup > 0) {
      groups.push(`<span class="trophy-icon-group" title="Copa Nacional: ${c.titles.cup}">${renderTrophyRepeat('cup', c.titles.cup, 15)}</span>`);
    }
    if (c.titles.serieB > 0) {
      groups.push(`<span class="trophy-icon-group" title="Série B: ${c.titles.serieB}">${renderTrophyRepeat('serieB', c.titles.serieB, 15)}</span>`);
    }
    if (c.titles.serieC > 0) {
      groups.push(`<span class="trophy-icon-group" title="Série C: ${c.titles.serieC}">${renderTrophyRepeat('serieC', c.titles.serieC, 15)}</span>`);
    }
    if (c.titles.serieD > 0) {
      groups.push(`<span class="trophy-icon-group" title="Série D: ${c.titles.serieD}">${renderTrophyRepeat('serieD', c.titles.serieD, 15)}</span>`);
    }

    return `
      <div class="svg-tip-target" data-tip="${tip}" style="
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:10px;
        padding:7px 10px;
        border-radius:6px;
        background:${isFollowed ? 'var(--gold-bg)' : 'var(--bg-card)'};
        border:1.5px solid ${isFollowed ? 'var(--gold)' : 'var(--border)'};
      ">
        <div style="display:flex; align-items:center; gap:8px; min-width:155px; flex-shrink:0;">
          <span class="num" style="font-size:11px; font-weight:800; color:var(--text-dim); width:18px; text-align:right;">${idx + 1}.</span>
          ${renderCrest(c, 20)}
          <span class="club-link clickable" data-action="open-club-modal" data-club-id="${c.id}" style="font-size:12.5px; font-weight:${isFollowed ? '800' : '600'}; color:${isFollowed ? 'var(--gold)' : 'var(--text-main)'}; white-space:nowrap;">${escapeHtml(c.name)}</span>
        </div>
        <div style="flex:1; display:flex; flex-wrap:wrap; align-items:center; gap:9px; line-height:1;">
          ${groups.join('')}
        </div>
        <span class="num" style="
          flex-shrink:0;
          min-width:28px;
          text-align:center;
          padding:2px 7px;
          border-radius:4px;
          background:var(--bg-elevated);
          border:1.5px solid var(--border);
          font-size:12px;
          font-weight:800;
          color:var(--text-main);
        ">${item.total}</span>
      </div>`;
  }).join('');

  return `
    <div style="display:flex; flex-direction:column; gap:6px;">
      ${rowsHtml}
    </div>
    <div class="legend-bar">
      <span class="legend-item">${renderTrophyIcon('supercup', 15)} Supercopa</span>
      <span class="legend-item">${renderTrophyIcon('serieA', 15)} Série A (Ouro)</span>
      <span class="legend-item">${renderTrophyIcon('cup', 15)} Copa Nacional</span>
      <span class="legend-item">${renderTrophyIcon('serieB', 15)} Série B (Prata)</span>
      <span class="legend-item">${renderTrophyIcon('serieC', 15)} Série C (Bronze)</span>
      <span class="legend-item">${renderTrophyIcon('serieD', 15)} Série D (Ferro)</span>
    </div>`;
}

/**
 * 4. Evolução Histórica de Força & Divisão de um Clube
 */
export function renderClubStrengthHistoryChart(state, clubId) {
  const club = getClubById(state, clubId) || state.clubs[0];
  const hist = club.seasonHistory || [];

  if (hist.length === 0) {
    return `<p style="color:var(--text-muted); padding:20px 0;">Conclua ao menos 1 temporada para acompanhar a curva histórica de força e divisões do <strong>${escapeHtml(club.name)}</strong>.</p>`;
  }

  const theme = getCurrentTheme();
  const W = getLineChartWidth();
  const H = 240;
  const padL = 44;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const minStr = 42;
  const maxStr = 94;
  const xFor = i => padL + (hist.length === 1 ? innerW / 2 : (i / (hist.length - 1)) * innerW);
  const yFor = s => padT + ((maxStr - s) / (maxStr - minStr)) * innerH;
  const divColors = ['#f59e0b', '#3b82f6', '#10b981', '#94a3b8'];

  let grid = '';
  [50, 60, 70, 80, 90].forEach(val => {
    const y = yFor(val);
    grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="3,3" />`;
    grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10.5">${val}</text>`;
  });

  const linePts = hist.map((h, i) => `${xFor(i).toFixed(1)},${yFor(h.str).toFixed(1)}`).join(' ');
  const lineColor = getAccessibleClubColor(club, theme);

  let dots = '';
  const stepLabel = Math.max(1, Math.ceil(hist.length / 12));
  hist.forEach((h, i) => {
    const cx = xFor(i).toFixed(1);
    const cy = yFor(h.str).toFixed(1);
    const color = divColors[h.div] || '#94a3b8';
    const tip = escAttr(`<strong>${escapeHtml(club.name)} (${h.year})</strong><br>${DIV_NAMES[h.div]} — ${h.pos}º lugar (${h.pts} pts)<br>Força: ${h.str} • Copa: ${escapeHtml(h.cup)}`);
    dots += `<circle cx="${cx}" cy="${cy}" r="5" fill="${color}" stroke="#fff" stroke-width="1.3" class="svg-tip-target" data-tip="${tip}" />`;
    if (i % stepLabel === 0 || i === hist.length - 1) {
      dots += `<text x="${cx}" y="${H - 10}" text-anchor="middle" fill="var(--text-muted)" font-size="10">${h.year}</text>`;
    }
  });

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:260px; display:block;">
      ${grid}
      <polyline fill="none" stroke="${lineColor}" stroke-width="2.6" points="${linePts}" />
      ${dots}
    </svg>
    <div class="legend-bar">
      <span class="legend-item"><span class="legend-swatch" style="background:#f59e0b"></span>Série A</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#3b82f6"></span>Série B</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#10b981"></span>Série C</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#94a3b8"></span>Série D</span>
    </div>`;
}