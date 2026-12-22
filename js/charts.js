/* ==========================================================================
   GRÁFICOS NATIVOS EM SVG (ZERO BIBLIOTECAS EXTERNAS)
   ========================================================================== */

import { DIV_NAMES } from './config.js';
import { getClubCrestConfig } from './crests.js';
import { getClubById, getNationalRanking } from './engine.js';

function escAttr(str) {
  return String(str).replace(/"/g, '&quot;');
}

/**
 * 1. Gráfico de Evolução de Posição na Temporada (Bump Chart por Divisão)
 */
export function renderPositionEvolutionChart(state, divIdx) {
  const league = state.leagues[divIdx];
  if (!league) return '<p style="color:var(--text-muted)">Sem dados disponíveis.</p>';

  const totalRounds = league.rounds.length;
  const clubCount = league.clubIds.length;
  const rows = Object.values(league.table);
  const playedRounds = rows[0] ? rows[0].posHistory.length : 0;

  if (playedRounds === 0) {
    return '<p style="color:var(--text-muted); padding:20px 0;">Simule pelo menos 1 rodada para ver a evolução de posições rodada a rodada.</p>';
  }

  const W = 760;
  const H = 300;
  const padL = 42;
  const padR = 128;
  const padT = 22;
  const padB = 32;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xFor = r => padL + (totalRounds <= 1 ? 0 : (r / (totalRounds - 1)) * innerW);
  const yFor = pos => padT + ((pos - 1) / Math.max(1, clubCount - 1)) * innerH;

  let gridSvg = '';
  for (let p = 1; p <= clubCount; p++) {
    const y = yFor(p);
    gridSvg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="3,3" />`;
    gridSvg += `<text x="${padL - 10}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="11" font-weight="700">${p}º</text>`;
  }
  for (let r = 0; r < totalRounds; r++) {
    const x = xFor(r);
    gridSvg += `<text x="${x}" y="${H - 10}" text-anchor="middle" fill="var(--text-muted)" font-size="10">R${r + 1}</text>`;
  }

  let linesSvg = '';
  rows.forEach(row => {
    const club = getClubById(state, row.clubId);
    const { c1 } = getClubCrestConfig(club);
    const isFollowed = state.followedClubId === club.id;
    const strokeW = isFollowed ? 3.5 : 2;
    const opacity = state.followedClubId !== null && !isFollowed ? 0.45 : 0.95;

    const pts = row.posHistory.map((pos, rIdx) => `${xFor(rIdx).toFixed(1)},${yFor(pos).toFixed(1)}`).join(' ');
    linesSvg += `<polyline fill="none" stroke="${c1}" stroke-width="${strokeW}" stroke-opacity="${opacity}" points="${pts}" />`;

    row.posHistory.forEach((pos, rIdx) => {
      const cx = xFor(rIdx).toFixed(1);
      const cy = yFor(pos).toFixed(1);
      const tip = escAttr(`<strong>${club.name}</strong><br>Rodada ${rIdx + 1}: ${pos}º lugar`);
      linesSvg += `<circle cx="${cx}" cy="${cy}" r="${isFollowed ? 4.5 : 3.2}" fill="${c1}" stroke="var(--bg-panel)" stroke-width="1" class="svg-tip-target" data-tip="${tip}" />`;
    });

    const lastPos = row.posHistory[row.posHistory.length - 1];
    const lastX = xFor(row.posHistory.length - 1);
    const lastY = yFor(lastPos);
    linesSvg += `<text x="${lastX + 8}" y="${lastY + 4}" fill="${isFollowed ? 'var(--gold)' : 'var(--text-main)'}" font-size="11" font-weight="${isFollowed ? '800' : '600'}">${club.abbr} (${lastPos}º)</text>`;
  });

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:320px; display:block;">
      ${gridSvg}
      ${linesSvg}
    </svg>`;
}

/**
 * 2. Top 12 Ranking Nacional (Barras Horizontais)
 */
export function renderRankingBarChart(state) {
  const top = getNationalRanking(state).slice(0, 12);
  const maxPts = Math.max(1, ...top.map(c => c.rankPoints));
  const W = 680;
  const rowH = 26;
  const padL = 148;
  const padR = 64;
  const padT = 12;
  const H = padT + top.length * rowH + 10;
  const innerW = W - padL - padR;

  let bars = '';
  top.forEach((club, idx) => {
    const y = padT + idx * rowH;
    const barW = Math.max(4, (club.rankPoints / maxPts) * innerW);
    const { c1 } = getClubCrestConfig(club);
    const isFollowed = state.followedClubId === club.id;
    const tip = escAttr(`<strong>${idx + 1}º ${club.name}</strong><br>${club.rankPoints} pts • ${DIV_NAMES[club.div]} (Força ${club.str})`);

    bars += `
      <text x="${padL - 8}" y="${y + 15}" text-anchor="end" fill="${isFollowed ? 'var(--gold)' : 'var(--text-main)'}" font-size="11.5" font-weight="${isFollowed ? '800' : '600'}">${idx + 1}. ${club.name}</text>
      <rect x="${padL}" y="${y + 4}" width="${barW.toFixed(1)}" height="16" rx="4" fill="${c1}" opacity="0.92" class="svg-tip-target" data-tip="${tip}" />
      <text x="${(padL + barW + 6).toFixed(1)}" y="${y + 16}" fill="var(--text-muted)" font-size="11" font-weight="700">${club.rankPoints}</text>`;
  });

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;">
      ${bars}
    </svg>`;
}

/**
 * 3. Quadro Geral de Títulos (Barras Empilhadas)
 */
export function renderTitlesStackedChart(state) {
  const withTitles = state.clubs
    .map(c => ({
      club: c,
      total: c.titles.serieA + c.titles.cup + c.titles.supercup + c.titles.serieB + c.titles.serieC + c.titles.serieD
    }))
    .filter(x => x.total > 0)
    .sort((a, b) =>
      (b.club.titles.serieA * 100 + b.club.titles.cup * 50 + b.total) -
      (a.club.titles.serieA * 100 + a.club.titles.cup * 50 + a.total)
    )
    .slice(0, 12);

  if (withTitles.length === 0) {
    return '<p style="color:var(--text-muted); padding:20px 0;">Nenhum título conquistado ainda. Conclua a temporada para preencher o quadro de troféus.</p>';
  }

  const maxTotal = Math.max(1, ...withTitles.map(x => x.total));
  const W = 680;
  const rowH = 26;
  const padL = 148;
  const padR = 54;
  const padT = 10;
  const H = padT + withTitles.length * rowH + 10;
  const innerW = W - padL - padR;

  let rowsSvg = '';
  withTitles.forEach((item, idx) => {
    const c = item.club;
    const y = padT + idx * rowH;
    const lowerTitles = c.titles.serieB + c.titles.serieC + c.titles.serieD;
    const segments = [
      { count: c.titles.serieA, color: '#f59e0b', label: 'Série A' },
      { count: c.titles.cup, color: '#10b981', label: 'Copa' },
      { count: c.titles.supercup, color: '#a855f7', label: 'Supercopa' },
      { count: lowerTitles, color: '#3b82f6', label: 'Séries B–D' }
    ];

    let curX = padL;
    const tip = escAttr(
      `<strong>${c.name}</strong><br>Série A: ${c.titles.serieA} | Copa: ${c.titles.cup} | Supercopa: ${c.titles.supercup} | B–D: ${lowerTitles}`
    );

    rowsSvg += `<text x="${padL - 8}" y="${y + 15}" text-anchor="end" fill="var(--text-main)" font-size="11.5" font-weight="600">${c.name}</text>`;
    segments.forEach(seg => {
      if (seg.count <= 0) return;
      const segW = (seg.count / maxTotal) * innerW;
      rowsSvg += `<rect x="${curX.toFixed(1)}" y="${y + 4}" width="${segW.toFixed(1)}" height="16" rx="2" fill="${seg.color}" class="svg-tip-target" data-tip="${tip}" />`;
      curX += segW;
    });
    rowsSvg += `<text x="${(curX + 6).toFixed(1)}" y="${y + 16}" fill="var(--text-muted)" font-size="11" font-weight="800">${item.total}</text>`;
  });

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;">
      ${rowsSvg}
    </svg>
    <div class="legend-bar">
      <span class="legend-item"><span class="legend-swatch" style="background:#f59e0b"></span>Série A</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#10b981"></span>Copa</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#a855f7"></span>Supercopa</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#3b82f6"></span>Séries B–D</span>
    </div>`;
}

/**
 * 4. Evolução Histórica de Força & Divisão de um Clube
 */
export function renderClubStrengthHistoryChart(state, clubId) {
  const club = getClubById(state, clubId) || state.clubs[0];
  const hist = club.seasonHistory || [];

  if (hist.length === 0) {
    return `<p style="color:var(--text-muted); padding:20px 0;">Conclua ao menos 1 temporada para acompanhar a curva histórica de força e divisões do <strong>${club.name}</strong>.</p>`;
  }

  const W = 760;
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
  const { c1 } = getClubCrestConfig(club);

  let dots = '';
  const stepLabel = Math.max(1, Math.ceil(hist.length / 12));
  hist.forEach((h, i) => {
    const cx = xFor(i).toFixed(1);
    const cy = yFor(h.str).toFixed(1);
    const color = divColors[h.div] || '#94a3b8';
    const tip = escAttr(`<strong>${club.name} (${h.year})</strong><br>${DIV_NAMES[h.div]} — ${h.pos}º lugar (${h.pts} pts)<br>Força: ${h.str} • Copa: ${h.cup}`);
    dots += `<circle cx="${cx}" cy="${cy}" r="5" fill="${color}" stroke="#fff" stroke-width="1.3" class="svg-tip-target" data-tip="${tip}" />`;
    if (i % stepLabel === 0 || i === hist.length - 1) {
      dots += `<text x="${cx}" y="${H - 10}" text-anchor="middle" fill="var(--text-muted)" font-size="10">${h.year}</text>`;
    }
  });

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:260px; display:block;">
      ${grid}
      <polyline fill="none" stroke="${c1}" stroke-width="2.6" points="${linePts}" />
      ${dots}
    </svg>
    <div class="legend-bar">
      <span class="legend-item"><span class="legend-swatch" style="background:#f59e0b"></span>Série A</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#3b82f6"></span>Série B</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#10b981"></span>Série C</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#94a3b8"></span>Série D</span>
    </div>`;
}