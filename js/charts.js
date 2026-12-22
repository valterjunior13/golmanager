/* ==========================================================================
   GRÁFICOS NATIVOS EM SVG & VISUALIZAÇÕES DE TÍTULOS (ZERO BIBLIOTECAS)
   ========================================================================== */

import { DIV_NAMES } from './config.js';
import { getAccessibleClubColor, renderCrest } from './crests.js';
import { getClubById, getNationalRanking } from './engine.js';

function escAttr(str) {
  return String(str).replace(/"/g, '&quot;');
}

function getCurrentTheme() {
  if (typeof document !== 'undefined' && document.documentElement) {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }
  return 'dark';
}

function repeatTrophyEmoji(emoji, count, maxVisual = 18) {
  if (count <= 0) return '';
  if (count <= maxVisual) return emoji.repeat(count);
  return `${emoji.repeat(maxVisual)}<span style="font-size:11px; font-weight:800; color:var(--text-muted); margin-left:2px;">+${count - maxVisual}</span>`;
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

  const theme = getCurrentTheme();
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
    const lineColor = getAccessibleClubColor(club, theme);
    const isFollowed = state.followedClubId === club.id;
    const strokeW = isFollowed ? 3.5 : 2.2;
    const opacity = state.followedClubId !== null && !isFollowed ? 0.45 : 0.95;

    const pts = row.posHistory.map((pos, rIdx) => `${xFor(rIdx).toFixed(1)},${yFor(pos).toFixed(1)}`).join(' ');
    linesSvg += `<polyline fill="none" stroke="${lineColor}" stroke-width="${strokeW}" stroke-opacity="${opacity}" points="${pts}" />`;

    row.posHistory.forEach((pos, rIdx) => {
      const cx = xFor(rIdx).toFixed(1);
      const cy = yFor(pos).toFixed(1);
      const tip = escAttr(`<strong>${club.name}</strong><br>Rodada ${rIdx + 1}: ${pos}º lugar`);
      linesSvg += `<circle cx="${cx}" cy="${cy}" r="${isFollowed ? 4.5 : 3.4}" fill="${lineColor}" stroke="var(--bg-panel)" stroke-width="1.2" class="svg-tip-target" data-tip="${tip}" />`;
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
 * 2. Top 12 Ranking Nacional (Barras Horizontais com cor acessível ao tema)
 */
export function renderRankingBarChart(state) {
  const top = getNationalRanking(state).slice(0, 12);
  const maxPts = Math.max(1, ...top.map(c => c.rankPoints));
  const theme = getCurrentTheme();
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
    const barColor = getAccessibleClubColor(club, theme);
    const isFollowed = state.followedClubId === club.id;
    const tip = escAttr(`<strong>${idx + 1}º ${club.name}</strong><br>${club.rankPoints} pts • ${DIV_NAMES[club.div]} (Força ${club.str})`);

    bars += `
      <text x="${padL - 8}" y="${y + 15}" text-anchor="end" fill="${isFollowed ? 'var(--gold)' : 'var(--text-main)'}" font-size="11.5" font-weight="${isFollowed ? '800' : '600'}">${idx + 1}. ${club.name}</text>
      <rect x="${padL}" y="${y + 4}" width="${barW.toFixed(1)}" height="16" rx="4" fill="${barColor}" stroke="var(--border)" stroke-width="0.6" opacity="0.92" class="svg-tip-target" data-tip="${tip}" />
      <text x="${(padL + barW + 6).toFixed(1)}" y="${y + 16}" fill="var(--text-muted)" font-size="11" font-weight="700">${club.rankPoints}</text>`;
  });

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;">
      ${bars}
    </svg>`;
}

/**
 * 3. Quadro Geral de Títulos (Vitrine de Troféus por Emojis + Total no fim)
 * Mantém o nome exportado renderTitlesStackedChart para compatibilidade direta com ui.js.
 */
export function renderTitlesStackedChart(state) {
  const withTitles = state.clubs
    .map(c => ({
      club: c,
      total: c.titles.serieA + c.titles.cup + c.titles.supercup + c.titles.serieB + c.titles.serieC + c.titles.serieD
    }))
    .filter(x => x.total > 0)
    .sort((a, b) =>
      (b.club.titles.serieA * 100 + b.club.titles.cup * 50 + b.club.titles.supercup * 15 + b.total) -
      (a.club.titles.serieA * 100 + a.club.titles.cup * 50 + a.club.titles.supercup * 15 + a.total)
    )
    .slice(0, 12);

  if (withTitles.length === 0) {
    return '<p style="color:var(--text-muted); padding:20px 0;">Nenhum título conquistado ainda. Conclua a temporada para preencher o quadro de troféus.</p>';
  }

  const rowsHtml = withTitles.map((item, idx) => {
    const c = item.club;
    const lowerTitles = c.titles.serieB + c.titles.serieC + c.titles.serieD;
    const isFollowed = state.followedClubId === c.id;
    const tip = escAttr(
      `<strong>${c.name}</strong><br>🥇 Série A: ${c.titles.serieA} | 🏆 Copa: ${c.titles.cup} | ⭐ Supercopa: ${c.titles.supercup} | 🥈 Séries B–D: ${lowerTitles}`
    );

    const groups = [];
    if (c.titles.serieA > 0) {
      groups.push(`<span style="display:inline-flex; align-items:center; letter-spacing:1px;">${repeatTrophyEmoji('🥇', c.titles.serieA)}</span>`);
    }
    if (c.titles.cup > 0) {
      groups.push(`<span style="display:inline-flex; align-items:center; letter-spacing:1px;">${repeatTrophyEmoji('🏆', c.titles.cup)}</span>`);
    }
    if (c.titles.supercup > 0) {
      groups.push(`<span style="display:inline-flex; align-items:center; letter-spacing:1px;">${repeatTrophyEmoji('⭐', c.titles.supercup)}</span>`);
    }
    if (lowerTitles > 0) {
      groups.push(`<span style="display:inline-flex; align-items:center; letter-spacing:1px;">${repeatTrophyEmoji('🥈', lowerTitles)}</span>`);
    }

    return `
      <div class="svg-tip-target" data-tip="${tip}" style="
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:10px;
        padding:7px 10px;
        border-radius:8px;
        background:${isFollowed ? 'var(--gold-bg)' : 'var(--bg-card)'};
        border:1px solid ${isFollowed ? 'var(--gold)' : 'var(--border)'};
      ">
        <div style="display:flex; align-items:center; gap:8px; min-width:155px; flex-shrink:0;">
          <span class="num" style="font-size:11px; font-weight:800; color:var(--text-dim); width:18px; text-align:right;">${idx + 1}.</span>
          ${renderCrest(c, 20)}
          <span class="club-link clickable" data-action="open-club-modal" data-club-id="${c.id}" style="font-size:12.5px; font-weight:${isFollowed ? '800' : '600'}; color:${isFollowed ? 'var(--gold)' : 'var(--text-main)'}; white-space:nowrap;">${c.name}</span>
        </div>
        <div style="flex:1; display:flex; flex-wrap:wrap; align-items:center; gap:8px; font-size:14px; line-height:1.25;">
          ${groups.join('')}
        </div>
        <span class="num" style="
          flex-shrink:0;
          min-width:28px;
          text-align:center;
          padding:2px 7px;
          border-radius:999px;
          background:var(--bg-elevated);
          border:1px solid var(--border);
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
      <span class="legend-item">🥇 Série A</span>
      <span class="legend-item">🏆 Copa</span>
      <span class="legend-item">⭐ Supercopa</span>
      <span class="legend-item">🥈 Séries B–D</span>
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

  const theme = getCurrentTheme();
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
  const lineColor = getAccessibleClubColor(club, theme);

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