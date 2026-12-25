/* ==========================================================================
   CAMADA DE INTERFACE (SNES ANOS 90, ÍCONES PIXEL-ART 16x16, VISOR & MODAIS)
   Sprint 7 (v0.9): Moldura do Visor Canvas 2D na Tela de Partida, placar de
   pênaltis cobrança a cobrança, Modal de Comemoração de Título (qualquer
   campeão no Resumo Anual) e preferência do Visor em Configurações.
   ========================================================================== */

import {
  DIV_NAMES,
  DIV_SHORT,
  TACTICS_ORDER,
  TACTICS_CONFIG
} from './config.js';
import { renderCrest } from './crests.js';
import {
  escapeHtml,
  TACTIC_ICON_MAP,
  CHANNEL_ICON_MAP,
  renderIcon,
  renderTrophyIcon,
  renderStars,
  renderTextWithIcons
} from './icons.js';
import { renderManualModalHtml } from './manuals.js';
import {
  COMMENTATOR_STYLES,
  COMMENTATOR_ORDER,
  generatePreMatchIntro
} from './commentary.js';
import {
  resolveMatchKitColors,
  createTitleCelebrationController
} from './match-canvas.js';
import {
  getDivisionsConfig,
  getCupFormat,
  getClubById,
  getNationalRanking,
  getSortedStandings,
  simulateMatchResult,
  createLiveMatchSession
} from './engine.js';
import { isLegacyUniverse, getStateStorageStats } from './state.js';
import {
  renderPositionEvolutionChart,
  renderRankingBarChart,
  renderTitlesStackedChart,
  renderClubStrengthHistoryChart
} from './charts.js';
import {
  getPrefs,
  FONT_MODES,
  CREST_STYLES
} from './prefs.js';
import {
  ensureCareerState,
  getCareerMatchModifiers,
  getCareerPendingBadgeCount
} from './career.js';
import {
  renderCareerMiniStripHtml,
  renderMatchCareerStripHtml,
  renderBoardTabHtml,
  renderCareerEventModalHtml,
  renderBoardHearingModalHtml,
  renderFiredModalHtml,
  renderClubTransferModalHtml
} from './career-ui.js';

const LIVE_SPEED_SESSION_KEY = 'golmanager_live_speed_v1';

const CHEVRON_LEFT_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>';
const CHEVRON_RIGHT_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>';

let brandSvgUid = 0;
let activeCelebrationCtrl = null;

function destroyCelebrationController() {
  if (activeCelebrationCtrl) {
    activeCelebrationCtrl.destroy();
    activeCelebrationCtrl = null;
  }
}

function renderResponsiveClubName(club, extraClass = '') {
  const cls = extraClass ? ` ${extraClass}` : '';
  return `<span class="club-label-full${cls}">${escapeHtml(club.name)}</span><span class="club-label-short${cls}">${escapeHtml(club.abbr)}</span>`;
}

function getChannelIconKey(styleId) {
  return COMMENTATOR_STYLES[styleId]?.icon || CHANNEL_ICON_MAP[styleId] || 'tv';
}

function getTacticIconKey(tacticId) {
  return TACTIC_ICON_MAP[tacticId] || 'tactic-equilibrado';
}

function loadSessionLiveSpeed() {
  try {
    const raw = Number(sessionStorage.getItem(LIVE_SPEED_SESSION_KEY));
    if (raw === 1 || raw === 2 || raw === 4) return raw;
  } catch (e) {
    // Ignora bloqueios de sessionStorage
  }
  return 1;
}

export function setLiveSpeed(speed) {
  const valid = speed === 2 || speed === 4 ? speed : 1;
  uiState.liveSpeed = valid;
  try {
    sessionStorage.setItem(LIVE_SPEED_SESSION_KEY, String(valid));
  } catch (e) {
    // Ignora bloqueios de sessionStorage
  }
  return valid;
}

export const uiState = {
  screen: 'app',              // 'splash' | 'menu' | 'app'
  activeTab: 'central',
  centralDiv: 'all',          // 'all' | 0 | 1 | 2 | 3
  centralTableDiv: 0,         // 0 | 1 | 2 | 3
  centralDateIndex: null,     // null = data atual | 0..N-1
  tableDiv: 0,
  tableRound: 0,
  cupView: null,              // null (auto) | 'prelim' | 'final'
  cupPrelimStage: 0,          // 0 | 1 | 2
  cupSearch: '',
  chartDiv: 0,
  chartFilter: 'top',         // 'top' | 'bottom' | 'neighbors' | 'custom' | 'all'
  chartSelectedIds: [],
  chartClubId: 0,
  rankingMode: 'national',    // 'national' | 'allTime' | 'serieA' | 'cup'
  rankingDivFilter: 'all',    // 'all' | '0' | '1' | '2' | '3'
  rankingSearch: '',
  selectorSearch: '',
  selectorDivFilter: '0',     // '0' | '1' | '2' | '3' | 'all'
  selectorSelectedId: null,
  selectorHoverId: null,
  selectorIsInitial: false,
  modalLocked: false,
  pendingClubImport: null,
  legacyBannerDismissed: false,
  theme: 'light',
  fontMode: 'hybrid',
  crestStyle: 'retro',
  scanlines: false,
  soundEnabled: true,
  uiClicksEnabled: true,
  skipIntro: false,
  matchVisor: true,
  visorCollapsed: false,
  liveSpeed: loadSessionLiveSpeed(),
  commentatorStyle: 'classico',
  lastTactic: 'equilibrado',
  live: null
};

export function syncUiWithPrefs(prefs = getPrefs()) {
  uiState.theme = prefs.theme;
  uiState.fontMode = prefs.fontMode;
  uiState.crestStyle = prefs.crestStyle;
  uiState.scanlines = Boolean(prefs.scanlines);
  uiState.soundEnabled = prefs.soundEnabled;
  uiState.uiClicksEnabled = prefs.uiClicksEnabled;
  uiState.skipIntro = prefs.skipIntro;
  uiState.matchVisor = prefs.matchVisor !== false;
  uiState.commentatorStyle = prefs.commentatorStyle;
}

/* ==========================================================================
   LOGO VETORIAL ESTILIZADA DO GOLMANAGER & MONTAGEM DE ÍCONES ESTÁTICOS
   ========================================================================== */
export function renderBrandEmblemSvg(size = 34) {
  brandSvgUid += 1;
  const bgId = `gmLogoBg_${brandSvgUid}`;
  const goldId = `gmLogoGold_${brandSvgUid}`;

  return `
    <svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" style="display:block; flex-shrink:0;">
      <defs>
        <linearGradient id="${bgId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#10b981"/>
          <stop offset="100%" stop-color="#047857"/>
        </linearGradient>
        <linearGradient id="${goldId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#d97706"/>
        </linearGradient>
      </defs>
      <path d="M12 8 H56 V36 C56 49 34 60 34 60 C34 60 12 49 12 36 Z" fill="#050911"/>
      <path d="M9 5 H53 V33 C53 46 31 57 31 57 C31 57 9 46 9 33 Z" fill="url(#${goldId})" stroke="#0b1220" stroke-width="2.5" stroke-linejoin="miter"/>
      <path d="M14 10 H48 V32 C48 42 31 51 31 51 C31 51 14 42 14 32 Z" fill="url(#${bgId})" stroke="#0b1220" stroke-width="2"/>
      <rect x="14" y="21" width="34" height="14" fill="#0f172a"/>
      <rect x="14" y="21" width="34" height="2" fill="#facc15"/>
      <rect x="14" y="33" width="34" height="2" fill="#facc15"/>
      <circle cx="31" cy="15.5" r="4.2" fill="#f8fafc" stroke="#0f172a" stroke-width="1.4"/>
      <polygon points="31,13 33,14.5 32.2,17 29.8,17 29,14.5" fill="#0f172a"/>
      <text x="31" y="31.5" text-anchor="middle" fill="#fde047" font-family="monospace" font-weight="900" font-size="11.5" letter-spacing="0.5">GM</text>
      <polygon points="31,38.5 32.4,41.6 35.8,41.9 33.2,44.1 34,47.4 31,45.6 28,47.4 28.8,44.1 26.2,41.9 29.6,41.6" fill="#fde047"/>
    </svg>`;
}

export function mountStaticIcons(root = document) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('.icon-slot[data-icon]').forEach(slot => {
    const iconName = slot.dataset.icon;
    const size = Number(slot.dataset.size) || 16;
    slot.innerHTML = renderIcon(iconName, { size });
  });
}

export function mountStaticBrandLogos() {
  const topSlot = document.getElementById('topbarLogoSlot');
  if (topSlot) {
    topSlot.innerHTML = renderBrandEmblemSvg(34);
  }
  const splashSlot = document.getElementById('splashLogoSlot');
  if (splashSlot) {
    splashSlot.innerHTML = `
      ${renderBrandEmblemSvg(84)}
      <div class="start-menu-title" style="margin-top:4px;">GolManager</div>
    `;
  }
  mountStaticIcons(document);
}

/* ==========================================================================
   LOGOTIPO "jogada!" (FAIXA VERDE ESPORTIVA) & ILUSTRAÇÕES PIXEL-ART DO JORNAL
   ========================================================================== */
function renderJogadaWordmarkHtml(size = 'lg') {
  const isLg = size === 'lg';
  const shieldW = isLg ? 26 : 17;
  const shieldH = isLg ? 29 : 19;
  const fontSize = isLg ? 36 : 21;
  const letterSp = isLg ? '-1.4px' : '-0.8px';
  const bangW = isLg ? 18 : 11;
  const bangH = isLg ? 34 : 21;

  return `
    <span class="jogada-wordmark" aria-label="Jogada!">
      <svg width="${shieldW}" height="${shieldH}" viewBox="0 0 28 32" fill="none" aria-hidden="true">
        <path d="M14 2.5 C19.2 2.5 23.6 3.9 25 5.4 L25 14.8 C25 22.4 19.4 27.6 14 29.7 C8.6 27.6 3 22.4 3 14.8 L3 5.4 C4.4 3.9 8.8 2.5 14 2.5 Z" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>
      </svg>
      <span style="display:inline-flex; align-items:center; gap:${isLg ? 3 : 2}px;">
        <span style="font-family:var(--font-sans); font-size:${fontSize}px; font-weight:900; color:#ffffff; letter-spacing:${letterSp}; line-height:0.95;">jogada</span>
        <svg width="${bangW}" height="${bangH}" viewBox="0 0 18 34" fill="none" aria-hidden="true" style="margin-top:${isLg ? -2 : -1}px;">
          <polygon points="6.2,1 16.4,2.8 11.4,22.4 4.4,21.2" fill="#ffee00"/>
          <circle cx="6.7" cy="28.2" r="4.1" fill="#ffee00"/>
        </svg>
      </span>
    </span>`;
}

function renderShinKickPixelSvg(size = 112) {
  return `
    <svg viewBox="0 0 24 24" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true" style="display:block;">
      <rect x="2" y="2" width="4" height="4" fill="#f5c29b"/>
      <rect x="1" y="3" width="1" height="2" fill="#7c2d12"/>
      <rect x="6" y="3" width="1" height="3" fill="#7c2d12"/>
      <rect x="2" y="1" width="4" height="1" fill="#7c2d12"/>
      <rect x="3" y="6" width="4" height="7" fill="#dc2626"/>
      <rect x="3" y="7" width="4" height="1" fill="#f8fafc"/>
      <rect x="3" y="9" width="4" height="1" fill="#f8fafc"/>
      <rect x="2" y="6" width="1" height="7" fill="#1e293b"/>
      <rect x="7" y="6" width="1" height="6" fill="#1e293b"/>
      <rect x="4" y="12" width="10" height="4" fill="#1d4ed8"/>
      <rect x="7" y="13" width="5" height="1" fill="#f8fafc"/>
      <rect x="3" y="13" width="1" height="3" fill="#0f172a"/>
      <rect x="4" y="16" width="9" height="1" fill="#0f172a"/>
      <rect x="5" y="17" width="1" height="1" fill="#94a3b8"/>
      <rect x="8" y="17" width="1" height="1" fill="#94a3b8"/>
      <rect x="11" y="17" width="1" height="1" fill="#94a3b8"/>
      <rect x="16" y="2" width="5" height="4" fill="#f5c29b"/>
      <rect x="15" y="2" width="1" height="4" fill="#7c2d12"/>
      <rect x="21" y="2" width="1" height="4" fill="#7c2d12"/>
      <rect x="16" y="1" width="5" height="1" fill="#7c2d12"/>
      <rect x="16" y="6" width="5" height="11" fill="#15803d"/>
      <rect x="16" y="8" width="5" height="1" fill="#facc15"/>
      <rect x="16" y="10" width="5" height="1" fill="#facc15"/>
      <rect x="15" y="6" width="1" height="11" fill="#0f172a"/>
      <rect x="21" y="6" width="1" height="11" fill="#0f172a"/>
      <rect x="12" y="17" width="10" height="4" fill="#111827"/>
      <rect x="15" y="18" width="4" height="1" fill="#facc15"/>
      <rect x="11" y="18" width="1" height="3" fill="#0f172a"/>
      <rect x="12" y="21" width="10" height="1" fill="#ca8a04"/>
      <rect x="13" y="22" width="1" height="1" fill="#0f172a"/>
      <rect x="16" y="22" width="1" height="1" fill="#0f172a"/>
      <rect x="20" y="22" width="1" height="1" fill="#0f172a"/>
      <rect x="13" y="11" width="3" height="5" fill="#f97316"/>
      <rect x="14" y="12" width="2" height="3" fill="#fef08a"/>
      <rect x="11" y="10" width="2" height="1" fill="#facc15"/>
      <rect x="13" y="9" width="1" height="2" fill="#facc15"/>
      <rect x="11" y="15" width="1" height="1" fill="#facc15"/>
      <rect x="16" y="11" width="1" height="1" fill="#fef08a"/>
      <rect x="16" y="15" width="1" height="1" fill="#f97316"/>
    </svg>`;
}

function renderGazetteEditorialArt(headline) {
  const txt = `${headline?.badge || ''} ${headline?.title || ''} ${headline?.subtitle || ''}`.toLowerCase();

  if (
    headline?.tone === 'red' ||
    txt.includes('lógica') ||
    txt.includes('anomalia') ||
    txt.includes('rebaix') ||
    txt.includes('z4') ||
    txt.includes('tudo ou nada') ||
    txt.includes('retranca') ||
    txt.includes('expuls') ||
    txt.includes('drama') ||
    txt.includes('crise')
  ) {
    return {
      svg: renderShinKickPixelSvg(114),
      caption: 'Ilustração da Redação: "Na dúvida, tira o pé... ou não!"'
    };
  }

  if (
    headline?.tone === 'gold' ||
    txt.includes('campe') ||
    txt.includes('título') ||
    txt.includes('taça') ||
    txt.includes('supercopa') ||
    txt.includes('final')
  ) {
    return {
      svg: `
        <svg viewBox="0 0 24 24" width="114" height="114" shape-rendering="crispEdges" aria-hidden="true" style="display:block;">
          <rect x="3" y="3" width="2" height="2" fill="#dc2626"/>
          <rect x="19" y="4" width="2" height="2" fill="#2563eb"/>
          <rect x="5" y="15" width="2" height="2" fill="#10b981"/>
          <rect x="18" y="14" width="2" height="2" fill="#f59e0b"/>
          <rect x="7" y="4" width="10" height="2" fill="#facc15"/>
          <rect x="6" y="5" width="12" height="6" fill="#eab308"/>
          <rect x="8" y="5" width="3" height="5" fill="#fef08a"/>
          <rect x="4" y="6" width="2" height="4" fill="#ca8a04"/>
          <rect x="18" y="6" width="2" height="4" fill="#ca8a04"/>
          <rect x="7" y="11" width="10" height="2" fill="#ca8a04"/>
          <rect x="9" y="13" width="6" height="2" fill="#eab308"/>
          <rect x="10" y="15" width="4" height="3" fill="#ca8a04"/>
          <rect x="8" y="18" width="8" height="2" fill="#78350f"/>
          <rect x="6" y="20" width="12" height="2" fill="#451a03"/>
          <rect x="10" y="19" width="4" height="1" fill="#facc15"/>
        </svg>`,
      caption: 'Edição Histórica: "Faixa no peito e festa na avenida!"'
    };
  }

  if (
    txt.includes('goleada') ||
    txt.includes('atropel') ||
    txt.includes('show') ||
    txt.includes('massacre') ||
    txt.includes('passeio') ||
    txt.includes('chuva de gols')
  ) {
    return {
      svg: `
        <svg viewBox="0 0 24 24" width="114" height="114" shape-rendering="crispEdges" aria-hidden="true" style="display:block;">
          <rect x="2" y="10" width="6" height="5" fill="#ef4444"/>
          <rect x="4" y="8" width="6" height="8" fill="#f97316"/>
          <rect x="6" y="10" width="6" height="4" fill="#facc15"/>
          <rect x="2" y="8" width="3" height="2" fill="#f97316"/>
          <rect x="3" y="15" width="4" height="2" fill="#dc2626"/>
          <rect x="12" y="7" width="8" height="10" fill="#0f172a"/>
          <rect x="11" y="8" width="10" height="8" fill="#0f172a"/>
          <rect x="13" y="8" width="6" height="8" fill="#f8fafc"/>
          <rect x="12" y="9" width="8" height="6" fill="#f8fafc"/>
          <rect x="15" y="11" width="2" height="2" fill="#0f172a"/>
          <rect x="14" y="8" width="3" height="1" fill="#1e293b"/>
          <rect x="18" y="12" width="2" height="2" fill="#1e293b"/>
          <rect x="13" y="14" width="2" height="1" fill="#cbd5e1"/>
        </svg>`,
      caption: 'Chuva de Gols: "A rede ainda está balançando até agora!"'
    };
  }

  if (
    txt.includes('zebra') ||
    txt.includes('surpresa') ||
    txt.includes('choque') ||
    txt.includes('derruba') ||
    txt.includes('gigante')
  ) {
    return {
      svg: `
        <svg viewBox="0 0 24 24" width="114" height="114" shape-rendering="crispEdges" aria-hidden="true" style="display:block;">
          <rect x="7" y="4" width="10" height="12" fill="#0f172a"/>
          <rect x="8" y="5" width="8" height="10" fill="#f8fafc"/>
          <rect x="7" y="2" width="2" height="3" fill="#0f172a"/>
          <rect x="15" y="2" width="2" height="3" fill="#0f172a"/>
          <rect x="8" y="6" width="3" height="2" fill="#111827"/>
          <rect x="13" y="7" width="3" height="2" fill="#111827"/>
          <rect x="8" y="10" width="4" height="2" fill="#111827"/>
          <rect x="14" y="11" width="2" height="2" fill="#111827"/>
          <rect x="9" y="8" width="2" height="2" fill="#facc15"/>
          <rect x="13" y="8" width="2" height="2" fill="#facc15"/>
          <rect x="9" y="13" width="6" height="4" fill="#334155"/>
          <rect x="10" y="14" width="1" height="1" fill="#f8fafc"/>
          <rect x="13" y="14" width="1" height="1" fill="#f8fafc"/>
          <rect x="19" y="4" width="2" height="6" fill="#dc2626"/>
          <rect x="19" y="11" width="2" height="2" fill="#dc2626"/>
          <rect x="4" y="19" width="16" height="2" fill="#15803d"/>
        </svg>`,
      caption: 'Zebra Solta na Rodada: "Os palpites foram todos para o ralo!"'
    };
  }

  return {
    svg: `
      <svg viewBox="0 0 24 24" width="114" height="114" shape-rendering="crispEdges" aria-hidden="true" style="display:block;">
        <rect x="3" y="4" width="18" height="2" fill="#475569"/>
        <rect x="3" y="6" width="2" height="12" fill="#475569"/>
        <rect x="19" y="6" width="2" height="12" fill="#475569"/>
        <rect x="7" y="6" width="1" height="10" fill="#cbd5e1"/>
        <rect x="11" y="6" width="1" height="10" fill="#cbd5e1"/>
        <rect x="15" y="6" width="1" height="10" fill="#cbd5e1"/>
        <rect x="5" y="9" width="14" height="1" fill="#cbd5e1"/>
        <rect x="5" y="13" width="14" height="1" fill="#cbd5e1"/>
        <rect x="2" y="17" width="20" height="4" fill="#15803d"/>
        <rect x="4" y="18" width="16" height="2" fill="#10b981"/>
        <rect x="9" y="11" width="6" height="6" fill="#0f172a"/>
        <rect x="10" y="12" width="4" height="4" fill="#f8fafc"/>
        <rect x="11" y="13" width="2" height="2" fill="#0f172a"/>
      </svg>`,
    caption: 'Cobertura Especial: "A bola rolou e a tabela mexeu!"'
  };
}

/* ==========================================================================
   MENU INICIAL ESTILO SUPER NINTENDO (ÍCONES 36px SEM SETA LATERAL)
   ========================================================================== */
export function renderStartMenu(state) {
  const container = document.getElementById('startMenuScreen');
  if (!container) return;

  const prefs = getPrefs();
  const club = state.followedClubId !== null ? getClubById(state, state.followedClubId) : null;
  const totalDates = Array.isArray(state.calendar) ? state.calendar.length : 46;
  const seasonDone = state.dateIndex >= totalDates;
  const currentDateLabel = seasonDone
    ? `Temporada ${state.year} encerrada`
    : (state.calendar[state.dateIndex]?.label || `Data ${state.dateIndex + 1}/${totalDates}`);

  const hasProgress = Boolean(
    club ||
    state.dateIndex > 0 ||
    (Array.isArray(state.history) && state.history.length > 0)
  );

  let posLabel = '—';
  let rankLabel = '—';
  if (club) {
    const lg = state.leagues[club.div];
    if (lg) {
      const sorted = getSortedStandings(lg, state.clubs);
      const pos = sorted.findIndex(r => r.clubId === club.id) + 1;
      if (pos > 0) posLabel = `${pos}º na ${DIV_NAMES[club.div]}`;
    }
    const rank = getNationalRanking(state);
    const rPos = rank.findIndex(c => c.id === club.id) + 1;
    if (rPos > 0) rankLabel = `#${rPos} de ${state.clubs.length}`;
  }

  const fontName = FONT_MODES[prefs.fontMode]?.name || 'Híbrida SNES';
  const themeBtnHtml = prefs.theme === 'dark'
    ? `${renderIcon('moon', { size: 18 })} Estádio Noturno`
    : `${renderIcon('sun', { size: 18 })} Dia de Jogo`;
  const soundBtnHtml = prefs.soundEnabled
    ? `${renderIcon('sound-on', { size: 18 })} Som: ON`
    : `${renderIcon('sound-off', { size: 18 })} Som: OFF`;
  const crtBtnHtml = `${renderIcon('crt', { size: 18 })} CRT: ${prefs.scanlines ? 'ON' : 'OFF'}`;

  const saveCardHtml = club
    ? `
      <div class="save-slot-hero">
        ${renderCrest(club, 64)}
        <div class="save-slot-club">${escapeHtml(club.name)}</div>
        <div class="save-slot-meta">
          <span class="div-badge div-${club.div}">${DIV_NAMES[club.div]}</span>
          <span>${escapeHtml(club.city)}</span>
          <span>• Força <strong>${club.str}</strong></span>
        </div>
      </div>
      <div class="save-slot-stats">
        <div class="save-slot-stat">
          <span class="save-slot-stat-label">Temporada</span>
          <span class="save-slot-stat-value num">${state.year} (${state.dateIndex}/${totalDates})</span>
        </div>
        <div class="save-slot-stat">
          <span class="save-slot-stat-label">Situação Atual</span>
          <span class="save-slot-stat-value">${escapeHtml(posLabel)}</span>
        </div>
        <div class="save-slot-stat">
          <span class="save-slot-stat-label">Ranking Nacional</span>
          <span class="save-slot-stat-value num">${rankLabel}</span>
        </div>
        <div class="save-slot-stat">
          <span class="save-slot-stat-label">Próximo Marco</span>
          <span class="save-slot-stat-value">${escapeHtml(currentDateLabel)}</span>
        </div>
      </div>`
    : `
      <div class="save-slot-hero">
        ${renderBrandEmblemSvg(58)}
        <div class="save-slot-club">Novo Campeonato Pronto</div>
        <div class="save-slot-meta">
          <span>80 Clubes • 4 Séries de 20 • Copa em 7 Fases</span>
        </div>
      </div>
      <div class="save-slot-stats">
        <div class="save-slot-stat">
          <span class="save-slot-stat-label">Temporada Inicial</span>
          <span class="save-slot-stat-value num">${state.year}</span>
        </div>
        <div class="save-slot-stat">
          <span class="save-slot-stat-label">Status</span>
          <span class="save-slot-stat-value">Escolha seu clube</span>
        </div>
      </div>`;

  container.innerHTML = `
    <div class="start-menu-wrap">
      <header class="start-menu-hero">
        <div class="start-menu-brand">
          ${renderBrandEmblemSvg(60)}
          <div class="start-menu-logo-text">
            <h1 class="start-menu-title">GolManager</h1>
            <div class="start-menu-subtitle">Simulador Clássico de Futebol Brasileiro • Edição 16-Bit</div>
          </div>
        </div>
        <div class="start-menu-badges">
          <span class="snes-pill gold">v1.0 CARREIRA</span>
          <span class="snes-pill pitch">80 CLUBES</span>
          <span class="snes-pill">DIRETORIA &amp; CARTAS</span>
        </div>
      </header>

      <div class="start-menu-grid">
        <div class="snes-menu-panel">
          <div class="snes-panel-kicker">${renderIcon('play', { size: 16 })} MENU PRINCIPAL</div>
          <div class="snes-menu-list">
            <button type="button" class="snes-menu-btn is-primary" data-action="menu-continue">
              <span class="snes-menu-icon">${renderIcon('goal', { size: 36 })}</span>
              <span class="snes-menu-copy">
                <span class="snes-menu-label">${hasProgress ? 'Continuar Carreira' : 'Iniciar Campeonato'}</span>
                <span class="snes-menu-desc">
                  ${club ? `${escapeHtml(club.name)} • Temporada ${state.year} (${escapeHtml(currentDateLabel)})` : 'Abrir a Tela Clássica de Seleção e escolher seu clube'}
                </span>
              </span>
            </button>

            <button type="button" class="snes-menu-btn" data-action="menu-new-universe">
              <span class="snes-menu-icon">${renderIcon('spark', { size: 36 })}</span>
              <span class="snes-menu-copy">
                <span class="snes-menu-label">Novo Universo (2026)</span>
                <span class="snes-menu-desc">Começar do zero com os 80 clubes e escolher um novo desafio</span>
              </span>
            </button>

            <a class="snes-menu-btn" href="./tools/crest-studio.html">
              <span class="snes-menu-icon">${renderIcon('studio', { size: 36 })}</span>
              <span class="snes-menu-copy">
                <span class="snes-menu-label">Oficina de Escudos &amp; Clubes</span>
                <span class="snes-menu-desc">Criar times, escudos procedurais ou SVG próprio e enviar para a liga</span>
              </span>
            </a>

            <label class="snes-menu-btn">
              <span class="snes-menu-icon">${renderIcon('backup', { size: 36 })}</span>
              <span class="snes-menu-copy">
                <span class="snes-menu-label">Importar Save, Clube ou Pack (.json)</span>
                <span class="snes-menu-desc">Carregar um backup salvo, um clube individual ou pack de 80 clubes</span>
              </span>
              <input type="file" accept=".json" id="menuImportInput" class="hidden" />
            </label>

            <button type="button" class="snes-menu-btn" data-action="open-settings">
              <span class="snes-menu-icon">${renderIcon('settings', { size: 36 })}</span>
              <span class="snes-menu-copy">
                <span class="snes-menu-label">Configurações (Visual, Visor &amp; Áudio)</span>
                <span class="snes-menu-desc">Tipografia, visor pixel-art, escudos 16-bit, CRT, emissora e backups</span>
              </span>
            </button>

            <button type="button" class="snes-menu-btn" data-action="open-manual" data-topic="overview">
              <span class="snes-menu-icon">${renderIcon('manual', { size: 36 })}</span>
              <span class="snes-menu-copy">
                <span class="snes-menu-label">Manual do GolManager</span>
                <span class="snes-menu-desc">Regras das ligas, Copa 7 fases, visor pixel-art, 5 táticas e atalhos</span>
              </span>
            </button>
          </div>
        </div>

        <aside class="snes-menu-panel start-menu-save-card">
          <div class="snes-panel-kicker">${renderIcon('save', { size: 17 })} CARTUCHO ATUAL (SAVE v${state.saveVersion})</div>
          ${saveCardHtml}
        </aside>
      </div>

      <footer class="start-menu-footer">
        <span>100% no navegador • Sem clubes ou atletas reais • Auto-save ativo</span>
        <div class="start-menu-quick-toggles">
          <button type="button" class="btn btn-sm" data-action="toggle-theme">${themeBtnHtml}</button>
          <button type="button" class="btn btn-sm" data-action="toggle-sound">${soundBtnHtml}</button>
          <button type="button" class="btn btn-sm" data-action="cycle-font-mode" title="Alternar tipografia entre Híbrida SNES, 100% Pixel e Moderna Limpa">${renderIcon('font', { size: 18 })} ${escapeHtml(fontName)}</button>
          <button type="button" class="btn btn-sm" data-action="toggle-pref" data-pref-key="scanlines" title="Ligar/desligar linhas CRT 16-bit">${crtBtnHtml}</button>
        </div>
      </footer>
    </div>
  `;
}

/* ==========================================================================
   AUXILIARES DE SINCRONIZAÇÃO DE UI & NAVEGAÇÃO DE DATAS
   ========================================================================== */
export function getDefaultCentralDateIndex(state) {
  const total = Array.isArray(state.calendar) ? state.calendar.length : 0;
  if (total === 0) return 0;
  if (state.dateIndex <= 0) return 0;
  return Math.min(state.dateIndex - 1, total - 1);
}

export function getCentralViewDateIndex(state) {
  const total = Array.isArray(state.calendar) ? state.calendar.length : 0;
  if (total === 0) return 0;
  if (uiState.centralDateIndex === null) {
    return getDefaultCentralDateIndex(state);
  }
  return Math.max(0, Math.min(total - 1, uiState.centralDateIndex));
}

export function getLatestPlayedRoundIndex(state, divIdx = 0) {
  const league = state.leagues[divIdx] || state.leagues[0];
  if (!league || !Array.isArray(league.rounds) || league.rounds.length === 0) return 0;
  for (let r = league.rounds.length - 1; r >= 0; r--) {
    if (league.rounds[r].some(m => m.played)) return r;
  }
  return 0;
}

export function syncTableRoundToLatest(state) {
  uiState.tableRound = getLatestPlayedRoundIndex(state, uiState.tableDiv);
}

export function syncUiWithFollowedClub(state, updateCentralFilter = false) {
  if (state.followedClubId !== null) {
    const club = getClubById(state, state.followedClubId);
    if (club) {
      if (updateCentralFilter && uiState.centralDiv !== 'all') {
        uiState.centralDiv = club.div;
      }
      uiState.centralTableDiv = club.div;
      uiState.tableDiv = club.div;
      uiState.chartDiv = club.div;
      uiState.chartClubId = club.id;
    }
  } else if (!getClubById(state, uiState.chartClubId) && state.clubs[0]) {
    uiState.chartClubId = state.clubs[0].id;
  }
  syncTableRoundToLatest(state);
}

/* ==========================================================================
   TOAST SEGURO COM ÍCONE PIXEL-ART OPCIONAL
   ========================================================================== */
let toastTimer = null;

export function showToast(msg, iconName = null) {
  const el = document.getElementById('toast');
  if (!el) return;
  if (iconName) {
    el.innerHTML = `${renderIcon(iconName, { size: 17 })}<span>${escapeHtml(msg)}</span>`;
  } else {
    el.innerHTML = `<span>${renderTextWithIcons(msg, 16)}</span>`;
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

/* ==========================================================================
   MODO AO VIVO HÍBRIDO (TELA DE PARTIDA INTERATIVA + VISOR + PÊNALTIS)
   ========================================================================== */
export function findFollowedMatchOnDate(state, dateObj) {
  if (state.followedClubId === null || !dateObj) return null;
  const fid = state.followedClubId;

  if (dateObj.type === 'league') {
    const r = dateObj.round;
    for (const lg of state.leagues) {
      const roundMatches = lg.rounds[r] || [];
      for (let idx = 0; idx < roundMatches.length; idx++) {
        const m = roundMatches[idx];
        if (m.homeId === fid || m.awayId === fid) {
          return {
            key: `L_${lg.div}_${idx}`,
            div: lg.div,
            compLabel: `${lg.name} — ${r + 1}ª Rodada`,
            homeId: m.homeId,
            awayId: m.awayId,
            isNeutral: false,
            isKnockout: false,
            userSide: m.homeId === fid ? 'home' : 'away',
            homeLeague: lg,
            awayLeague: lg
          };
        }
      }
    }
    return null;
  }

  if (dateObj.type === 'cup') {
    const sIdx = dateObj.stage;
    const stage = state.cup.stages[sIdx];
    if (!stage || !Array.isArray(stage.matches)) return null;
    for (let idx = 0; idx < stage.matches.length; idx++) {
      const m = stage.matches[idx];
      if (m.homeId === fid || m.awayId === fid) {
        const cH = getClubById(state, m.homeId);
        const cA = getClubById(state, m.awayId);
        return {
          key: `C_${sIdx}_${idx}`,
          div: -1,
          compLabel: `Copa Nacional — ${stage.name}`,
          homeId: m.homeId,
          awayId: m.awayId,
          isNeutral: Boolean(m.isNeutral),
          isKnockout: true,
          userSide: m.homeId === fid ? 'home' : 'away',
          homeLeague: state.leagues[cH?.div] || null,
          awayLeague: state.leagues[cA?.div] || null
        };
      }
    }
    return null;
  }

  if (dateObj.type === 'supercup') {
    const sc = state.supercup;
    if (sc && (sc.homeId === fid || sc.awayId === fid)) {
      const cH = getClubById(state, sc.homeId);
      const cA = getClubById(state, sc.awayId);
      return {
        key: 'SC_0',
        div: -2,
        compLabel: 'Supercopa Nacional — Decisão',
        homeId: sc.homeId,
        awayId: sc.awayId,
        isNeutral: true,
        isKnockout: true,
        userSide: sc.homeId === fid ? 'home' : 'away',
        homeLeague: state.leagues[cH?.div] || null,
        awayLeague: state.leagues[cA?.div] || null
      };
    }
  }

  return null;
}

export function prepareLiveSimulation(state) {
  if (state.dateIndex >= state.calendar.length) return null;
  const dateObj = state.calendar[state.dateIndex];
  const precomputed = {};
  const liveMatches = [];

  const userMatchInfo = findFollowedMatchOnDate(state, dateObj);
  let matchSession = null;
  let feed = [];

  if (userMatchInfo) {
    const clubH = getClubById(state, userMatchInfo.homeId);
    const clubA = getClubById(state, userMatchInfo.awayId);
    const careerMods = getCareerMatchModifiers(state, state.followedClubId);
    matchSession = createLiveMatchSession(clubH, clubA, {
      matchKey: userMatchInfo.key,
      compLabel: userMatchInfo.compLabel,
      isNeutral: userMatchInfo.isNeutral,
      isKnockout: userMatchInfo.isKnockout,
      userSide: userMatchInfo.userSide,
      homeLeague: userMatchInfo.homeLeague,
      awayLeague: userMatchInfo.awayLeague,
      initialTactic: uiState.lastTactic || 'equilibrado',
      careerMods
    });
    const introLines = generatePreMatchIntro(matchSession, uiState.commentatorStyle);
    feed = [...introLines].reverse();
  }

  if (dateObj.type === 'league') {
    const r = dateObj.round;
    state.leagues.forEach(lg => {
      lg.rounds[r].forEach((m, idx) => {
        const key = `L_${lg.div}_${idx}`;
        if (userMatchInfo && userMatchInfo.key === key) return;
        const clubH = getClubById(state, m.homeId);
        const clubA = getClubById(state, m.awayId);
        const res = simulateMatchResult(clubH, clubA, false, false, lg, lg);
        precomputed[key] = res;
        liveMatches.push({
          key,
          div: lg.div,
          homeId: m.homeId,
          awayId: m.awayId,
          isKnockout: false,
          res,
          curH: 0,
          curA: 0,
          shownEvents: [],
          flash: false
        });
      });
    });
  } else if (dateObj.type === 'cup') {
    const sIdx = dateObj.stage;
    const stage = state.cup.stages[sIdx];
    stage.matches.forEach((m, idx) => {
      const key = `C_${sIdx}_${idx}`;
      if (userMatchInfo && userMatchInfo.key === key) return;
      const clubH = getClubById(state, m.homeId);
      const clubA = getClubById(state, m.awayId);
      const res = simulateMatchResult(
        clubH,
        clubA,
        m.isNeutral,
        true,
        state.leagues[clubH.div] || null,
        state.leagues[clubA.div] || null
      );
      precomputed[key] = res;
      liveMatches.push({
        key,
        div: -1,
        homeId: m.homeId,
        awayId: m.awayId,
        isKnockout: true,
        res,
        curH: 0,
        curA: 0,
        shownEvents: [],
        flash: false
      });
    });
  } else if (dateObj.type === 'supercup') {
    const sc = state.supercup;
    const key = 'SC_0';
    if (!userMatchInfo || userMatchInfo.key !== key) {
      const clubH = getClubById(state, sc.homeId);
      const clubA = getClubById(state, sc.awayId);
      const res = simulateMatchResult(
        clubH,
        clubA,
        true,
        true,
        state.leagues[clubH.div] || null,
        state.leagues[clubA.div] || null
      );
      precomputed[key] = res;
      liveMatches.push({
        key,
        div: -2,
        homeId: sc.homeId,
        awayId: sc.awayId,
        isKnockout: true,
        res,
        curH: 0,
        curA: 0,
        shownEvents: [],
        flash: false
      });
    }
  }

  return {
    isMatchScreen: Boolean(matchSession),
    completed: false,
    isHalftime: false,
    dateObj,
    minute: 0,
    paused: false,
    speed: uiState.liveSpeed,
    timerId: null,
    precomputed,
    matchSession,
    feed,
    feedDirty: true,
    showOthers: false,
    goalFlash: false,
    decidedTitle: null,
    matches: liveMatches
  };
}

export function stopLiveTimer() {
  if (uiState.live && uiState.live.timerId) {
    clearInterval(uiState.live.timerId);
    uiState.live.timerId = null;
  }
}

function renderCommentaryFeedItemsHtml(feed) {
  if (!Array.isArray(feed) || feed.length === 0) {
    return '<div class="feed-empty">Aguardando o apito inicial...</div>';
  }
  return feed.map(item => {
    const minBadge = item.type === 'penalty_kick' ? 'PÊN' : (item.min > 0 ? `${item.min}'` : 'PRÉ');
    const toneCls = item.tone ? `feed-tone-${item.tone}` : 'feed-tone-neutral';
    const iconHtml = item.icon
      ? `<span class="feed-icon">${renderIcon(item.icon, { size: 17 })}</span>`
      : '';
    return `
      <div class="feed-item ${toneCls}">
        <span class="feed-min num">${minBadge}</span>
        <span class="feed-text">${iconHtml}${renderTextWithIcons(item.text, 16)}</span>
      </div>`;
  }).join('');
}

function renderMatchCardsTags(yellows, reds) {
  const parts = [];
  if (yellows > 0) parts.push(`<span class="card-pill yellow">${renderIcon('card-yellow', { size: 14 })} ${yellows}</span>`);
  if (reds > 0) parts.push(`<span class="card-pill red">${renderIcon('card-red', { size: 14 })} ${reds}</span>`);
  return parts.join(' ');
}

function renderPenaltyProgressRowsHtml(state, s) {
  if (!s || !Array.isArray(s.penaltyKicks) || s.penaltyKicks.length === 0) return '';

  const clubH = getClubById(state, s.homeId);
  const clubA = getClubById(state, s.awayId);
  const revealed = s.penaltyKicks.slice(0, s.penaltyKickIndex || 0);
  const homeKicks = revealed.filter(k => k.side === 'home');
  const awayKicks = revealed.filter(k => k.side === 'away');

  const homeScore = homeKicks.filter(k => k.scored).length;
  const awayScore = awayKicks.filter(k => k.scored).length;
  const slots = Math.max(5, homeKicks.length, awayKicks.length);

  const renderDots = list => {
    let out = '';
    for (let i = 0; i < slots; i++) {
      const k = list[i];
      if (!k) {
        out += '<span class="pen-dot pending">•</span>';
      } else if (k.scored) {
        out += `<span class="pen-dot goal" title="${escapeHtml(k.scorer)}: Gol">✓</span>`;
      } else {
        const missLabel = k.outcome === 'save' ? 'Defesa' : k.outcome === 'post' ? 'Trave' : 'Fora';
        out += `<span class="pen-dot miss" title="${escapeHtml(k.scorer)}: ${missLabel}">✕</span>`;
      }
    }
    return out;
  };

  return `
    <div class="pen-team-row">
      <span class="pen-team-id">${clubH ? renderCrest(clubH, 18) : ''} ${escapeHtml(s.homeAbbr)}</span>
      <div class="pen-dots-row">${renderDots(homeKicks)}</div>
      <span class="pen-team-score num">${homeScore}</span>
    </div>
    <div class="pen-team-row">
      <span class="pen-team-id">${clubA ? renderCrest(clubA, 18) : ''} ${escapeHtml(s.awayAbbr)}</span>
      <div class="pen-dots-row">${renderDots(awayKicks)}</div>
      <span class="pen-team-score num">${awayScore}</span>
    </div>`;
}

function getPartialPenaltyScore(s) {
  if (!s || !Array.isArray(s.penaltyKicks)) return null;
  if (s.finished && s.ph != null && s.pa != null) {
    return { ph: s.ph, pa: s.pa };
  }
  const revealed = s.penaltyKicks.slice(0, s.penaltyKickIndex || 0);
  let ph = 0;
  let pa = 0;
  for (const k of revealed) {
    if (k.scored) {
      if (k.side === 'home') ph += 1;
      else pa += 1;
    }
  }
  return { ph, pa };
}

function renderMatchScreenOtherGamesHtml(state, live) {
  if (!live || !Array.isArray(live.matches) || live.matches.length === 0) {
    return '<div style="color:var(--text-muted); font-size:12.5px; padding:10px 0;">Nenhum outro jogo simultâneo nesta data.</div>';
  }

  const userDiv = live.matchSession?.userSide === 'home'
    ? live.matchSession.homeDiv
    : live.matchSession?.awayDiv;

  if (live.dateObj.type === 'league') {
    const sameDiv = live.matches.filter(m => m.div === userDiv);
    const otherDivs = live.matches.filter(m => m.div !== userDiv);
    const ordered = [...sameDiv, ...otherDivs];
    return `
      <div class="other-live-grid">
        ${ordered.map(lm => {
          const cH = getClubById(state, lm.homeId);
          const cA = getClubById(state, lm.awayId);
          return `
            <div class="other-live-row ${lm.flash ? 'goal-flash' : ''}" title="${escapeHtml(cH.name)} x ${escapeHtml(cA.name)}">
              <span class="div-badge div-${lm.div}">${DIV_SHORT[lm.div]}</span>
              <span class="other-live-team home">${escapeHtml(cH.abbr)} ${renderCrest(cH, 16)}</span>
              <span class="other-live-score num">${lm.curH} x ${lm.curA}</span>
              <span class="other-live-team away">${renderCrest(cA, 16)} ${escapeHtml(cA.abbr)}</span>
            </div>`;
        }).join('')}
      </div>`;
  }

  return `
    <div class="other-live-grid">
      ${live.matches.map(lm => {
        const cH = getClubById(state, lm.homeId);
        const cA = getClubById(state, lm.awayId);
        const penTxt = live.completed && lm.res.ph != null ? ` (${lm.res.ph}x${lm.res.pa})` : '';
        return `
          <div class="other-live-row ${lm.flash ? 'goal-flash' : ''}" title="${escapeHtml(cH.name)} x ${escapeHtml(cA.name)}">
            <span class="other-live-team home">${escapeHtml(cH.abbr)} ${renderCrest(cH, 16)}</span>
            <span class="other-live-score num">${lm.curH} x ${lm.curA}${penTxt}</span>
            <span class="other-live-team away">${renderCrest(cA, 16)} ${escapeHtml(cA.abbr)}</span>
          </div>`;
      }).join('')}
    </div>`;
}

function normalizeHex6(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  }
  return null;
}

function hexToRgb(hex) {
  const h = normalizeHex6(hex);
  if (!h) return { r: 128, g: 128, b: 128 };
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16)
  };
}

function colorDistanceRgb(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function rgbToHex(r, g, b) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

function extractColorsFromCustomSvg(svgStr) {
  if (typeof svgStr !== 'string' || !svgStr) return [];
  const counts = new Map();
  const addColor = hex => {
    const norm = normalizeHex6(hex);
    if (!norm) return;
    counts.set(norm, (counts.get(norm) || 0) + 1);
  };

  const hexMatches = svgStr.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F])/g) || [];
  hexMatches.forEach(addColor);

  const rgbRegex = /rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)/gi;
  let m;
  while ((m = rgbRegex.exec(svgStr)) !== null) {
    addColor(rgbToHex(Number(m[1]), Number(m[2]), Number(m[3])));
  }

  const scored = [...counts.entries()].map(([hex, count]) => {
    const { r, g, b } = hexToRgb(hex);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const isNearWhite = lum > 232 && sat < 0.15;
    const isChromatic = sat >= 0.22 && lum > 22 && lum < 235;
    const tier = isChromatic ? 3 : !isNearWhite ? 2 : 1;
    return { hex, count, tier };
  });

  scored.sort((a, b) => (b.tier !== a.tier ? b.tier - a.tier : b.count - a.count));
  return scored.map(item => item.hex);
}

function getClubColorCandidates(club) {
  const list = [];
  const pushUnique = hex => {
    const norm = normalizeHex6(hex);
    if (norm && !list.includes(norm)) list.push(norm);
  };

  if (club?.crest?.customSvg) {
    extractColorsFromCustomSvg(club.crest.customSvg).forEach(pushUnique);
  }
  pushUnique(club?.crest?.c1);
  pushUnique(club?.crest?.c2);
  pushUnique(club?.crest?.c3);
  return list;
}

function resolveMomentumBarColors(clubH, clubA) {
  const candsH = getClubColorCandidates(clubH);
  const candsA = getClubColorCandidates(clubA);

  const home = candsH[0] || '#10b981';
  let away = candsA.find(hex => colorDistanceRgb(home, hex) >= 55) || null;

  if (!away) {
    const fallbacks = ['#3b82f6', '#f59e0b', '#ef4444', '#f8fafc', '#111827'];
    away = fallbacks.reduce((best, cand) =>
      colorDistanceRgb(home, cand) > colorDistanceRgb(home, best) ? cand : best
    , fallbacks[0]);
  }

  return { home, away };
}

function renderPauseButtonInner(live) {
  if (live.isHalftime) return `${renderIcon('play', { size: 16 })} Iniciar 2º Tempo`;
  if (live.paused) return `${renderIcon('play', { size: 16 })} Retomar`;
  return `${renderIcon('pause', { size: 16 })} Pausar`;
}

function renderInteractiveMatchScreen(state, live) {
  const s = live.matchSession;
  const clubH = getClubById(state, s.homeId);
  const clubA = getClubById(state, s.awayId);
  const activeTac = TACTICS_CONFIG[s.tactic] || TACTICS_CONFIG.equilibrado;
  const activeChannel = COMMENTATOR_STYLES[uiState.commentatorStyle] || COMMENTATOR_STYLES.classico;
  const channelIcon = getChannelIconKey(activeChannel.id);
  const barColors = resolveMomentumBarColors(clubH, clubA);
  const kits = resolveMatchKitColors(clubH, clubA);
  const momH = Math.max(0, Math.min(100, s.momentum));
  const momA = 100 - momH;
  const fatiguePct = Math.round(s.fatigue);
  const fatigueColor = fatiguePct >= 70 ? 'var(--red)' : fatiguePct >= 45 ? 'var(--gold)' : 'var(--pitch)';
  const fatigueLabel = fatiguePct >= 70 ? 'Crítico' : fatiguePct >= 45 ? 'Alto' : 'Bom';

  const venueBadge = s.isNeutral
    ? `<span class="venue-badge neutral">${renderIcon('tactic-equilibrado', { size: 15 })} Campo Neutro</span>`
    : s.userSide === 'home'
      ? `<span class="venue-badge home">${renderIcon('stadium', { size: 15 })} Em Casa</span>`
      : `<span class="venue-badge away">${renderIcon('fast-forward', { size: 15 })} Fora de Casa</span>`;

  const homeEv = s.events.filter(e => e.side === 'home').map(e => `${e.scorer} ${e.min}'`).join(', ');
  const awayEv = s.events.filter(e => e.side === 'away').map(e => `${e.scorer} ${e.min}'`).join(', ');

  const clockLabel = live.completed ? 'FIM' : s.inPenalties ? 'PÊN' : live.isHalftime ? 'INT' : `${s.minute}'`;
  const isPausedNow = Boolean(live.paused || live.isHalftime);
  const miniPauseTitle = live.isHalftime
    ? 'Iniciar 2º Tempo (Espaço)'
    : live.paused
      ? 'Retomar partida (Espaço)'
      : 'Pausar partida (Espaço)';

  const tacticsDisabled = Boolean(live.completed || s.inPenalties);
  const tacticButtonsHtml = TACTICS_ORDER.map(tid => {
    const t = TACTICS_CONFIG[tid];
    const isVetoed = Boolean(s.vetoedTactic && s.vetoedTactic === tid);
    return `
      <button
        type="button"
        class="tactic-btn ${s.tactic === tid ? 'active' : ''} ${isVetoed ? 'is-vetoed' : ''}"
        data-action="set-live-tactic"
        data-tactic="${tid}"
        ${tacticsDisabled || isVetoed ? 'disabled' : ''}
        title="${isVetoed ? 'Postura vetada temporariamente por evento da temporada.' : escapeHtml(t.summary)}"
      >
        <div class="tactic-btn-top">
          <span class="tactic-icon">${renderIcon(getTacticIconKey(tid), { size: 22 })}</span>
          <span class="tactic-name">${t.shortName}</span>
          ${isVetoed ? '<span class="tactic-veto-tag">Vetada</span>' : `<span class="tactic-key">${t.hotkey}</span>`}
        </div>
        <div class="tactic-badge">${isVetoed ? 'Bloqueada neste jogo' : t.badge}</div>
      </button>`;
  }).join('');

  const showPenPanel = Boolean(s.inPenalties || (live.completed && s.ph != null && s.pa != null && Array.isArray(s.penaltyKicks)));
  const penScore = getPartialPenaltyScore(s);
  const penHtml = (s.inPenalties || (s.ph != null && s.pa != null)) && penScore
    ? `<div class="match-pen-banner" id="matchPenTag">${renderIcon('penalty', { size: 15 })} Pênaltis: ${penScore.ph} x ${penScore.pa}</div>`
    : '<div class="match-pen-banner hidden" id="matchPenTag"></div>';

  const visorCardHtml = uiState.matchVisor
    ? `
      <div class="card match-visor-card ${uiState.visorCollapsed ? 'is-collapsed' : ''}" id="matchVisorCard">
        <div class="match-visor-header">
          <div class="match-visor-title">
            ${renderIcon(channelIcon, { size: 16 })}
            <span>VISOR AO VIVO 16-BIT</span>
          </div>
          <div class="match-visor-meta">
            <span class="visor-kit-pill" title="Uniformes em campo">
              <span class="visor-kit-swatch" style="background:${kits.home.shirt};"></span>${escapeHtml(kits.home.abbr)}
              <span style="opacity:0.5;">×</span>
              <span class="visor-kit-swatch" style="background:${kits.away.shirt};"></span>${escapeHtml(kits.away.abbr)}${kits.clashResolved ? ' (Unif. 2)' : ''}
            </span>
            <button type="button" class="btn btn-sm" data-action="toggle-visor-collapsed">
              ${uiState.visorCollapsed ? '▼ Mostrar Visor' : '▲ Recolher'}
            </button>
          </div>
        </div>
        <div id="matchVisorBody" class="${uiState.visorCollapsed ? 'hidden' : ''}">
          <div class="match-visor-stage">
            <canvas id="matchVisorCanvas" width="256" height="128" data-action="visor-click" title="Clique no visor para pular a cabine pré-jogo"></canvas>
          </div>
          <div class="match-visor-hint">Clique no visor para pular a cabine pré-jogo • Desative permanentemente em Configurações</div>
        </div>
      </div>`
    : '';

  const penaltyPanelHtml = `
    <div class="match-penalty-panel ${showPenPanel ? '' : 'hidden'}" id="matchPenaltyPanel">
      <div class="match-penalty-top">
        <span class="match-penalty-title">${renderIcon('penalty', { size: 16 })} DISPUTA DE PÊNALTIS COBRANÇA A COBRANÇA</span>
        ${live.completed ? '' : `
          <button type="button" class="btn btn-sm btn-primary" data-action="live-skip">
            ${renderIcon('fast-forward', { size: 15 })} Pular Pênaltis
          </button>`}
      </div>
      <div class="match-penalty-rows" id="matchPenaltyRows">
        ${showPenPanel ? renderPenaltyProgressRowsHtml(state, s) : ''}
      </div>
    </div>`;

  const halftimeBannerHtml = `
    <div class="match-halftime-banner ${live.isHalftime && !live.completed ? '' : 'hidden'}" id="matchHalftimeBanner">
      <div>
        <div class="match-halftime-title">${renderIcon('clock', { size: 18 })} Intervalo (45') — Pausa Tática</div>
        <div class="match-halftime-sub">Reavalie o placar, o desgaste e a postura do seu clube antes de voltar para o 2º tempo.</div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-action="live-toggle-pause">${renderIcon('play', { size: 16 })} Iniciar 2º Tempo</button>
    </div>`;

  const celebrateBtnHtml = live.completed && live.decidedTitle
    ? `<button type="button" class="btn btn-gold" data-action="open-title-celebration" data-club-id="${live.decidedTitle.clubId}" data-title-key="${live.decidedTitle.titleKey}" data-comp-name="${escapeHtml(live.decidedTitle.competitionName)}" data-year="${live.decidedTitle.year}">${renderTrophyIcon(live.decidedTitle.titleKey, 17)} Ver Festa</button>`
    : '';

  const finishedBannerHtml = live.completed
    ? `
      <div class="match-finished-banner" id="matchFinishedBanner">
        <div>
          <div class="match-finished-title">${renderIcon('flag', { size: 18 })} Apito Final — Resultados Consolidados</div>
          <div class="match-finished-sub">
            ${s.anomaly
              ? `${renderIcon('spark', { size: 16 })} <strong>${escapeHtml(s.anomaly.label)}:</strong> ${escapeHtml(s.anomaly.summary)}`
              : 'A tabela, o ranking e a edição do Jogada! já foram atualizados.'}
          </div>
        </div>
        <div class="match-finished-actions">
          ${celebrateBtnHtml}
          <button type="button" class="btn btn-gold" data-action="live-open-gazette">${renderIcon('newspaper', { size: 17 })} Ler Jogada!</button>
          <button type="button" class="btn btn-primary" data-action="live-exit">${renderIcon('check', { size: 16 })} Voltar à Central</button>
        </div>
      </div>`
    : '';

  return `
    <div class="match-screen">
      <div class="match-topbar">
        <div class="match-topbar-left">
          <span class="live-clock num ${live.completed ? 'done' : ''}" id="matchClockValue">${clockLabel}</span>
          <div>
            <div class="match-comp-title">${escapeHtml(s.compLabel)} ${venueBadge}</div>
            <div class="broadcast-badge">${renderIcon(channelIcon, { size: 18 })} ${escapeHtml(activeChannel.name)} • altere a emissora em Configurações</div>
          </div>
        </div>
        <div class="match-topbar-controls">
          ${live.completed ? '' : `
            <button type="button" class="btn btn-sm" id="btnLivePause" data-action="live-toggle-pause">${renderPauseButtonInner(live)}</button>
            <button type="button" class="btn btn-sm" id="btnLiveSpeed" data-action="live-cycle-speed">${renderIcon('speed', { size: 16 })} Velocidade: ${live.speed}x</button>
            <button type="button" class="btn btn-sm btn-primary" id="btnLiveSkip" data-action="live-skip" title="Simula até o final mantendo o placar parcial e sua tática ativa">${renderIcon('fast-forward', { size: 16 })} ${s.inPenalties ? 'Pular Pênaltis' : 'Ir p/ Final'}</button>
          `}
        </div>
      </div>

      ${halftimeBannerHtml}
      ${finishedBannerHtml}

      <div class="match-scoreboard ${live.goalFlash ? 'goal-flash' : ''}" id="matchScoreboardCard">
        <div class="scoreboard-side home ${s.userSide === 'home' ? 'is-user' : ''}">
          <div class="scoreboard-meta">
            <div class="scoreboard-name">${escapeHtml(clubH.name)}</div>
            <div class="scoreboard-sub">
              <span class="div-badge div-${clubH.div}">${DIV_SHORT[clubH.div]}</span>
              <span>F${clubH.str}</span>
              ${s.userSide === 'home' ? `<span class="user-star-tag">${renderIcon('star-full', { size: 13 })} Seu Clube</span>` : ''}
              <span id="matchCardsHome">${renderMatchCardsTags(s.yellowHome, s.redHome)}</span>
            </div>
          </div>
          ${renderCrest(clubH, 52)}
        </div>

        <div class="scoreboard-center">
          <div class="scoreboard-digits num">
            <span id="matchScoreH">${s.hg}</span>
            <span class="scoreboard-x">x</span>
            <span id="matchScoreA">${s.ag}</span>
          </div>
          ${penHtml}
        </div>

        <div class="scoreboard-side away ${s.userSide === 'away' ? 'is-user' : ''}">
          ${renderCrest(clubA, 52)}
          <div class="scoreboard-meta">
            <div class="scoreboard-name">${escapeHtml(clubA.name)}</div>
            <div class="scoreboard-sub">
              <span class="div-badge div-${clubA.div}">${DIV_SHORT[clubA.div]}</span>
              <span>F${clubA.str}</span>
              ${s.userSide === 'away' ? `<span class="user-star-tag">${renderIcon('star-full', { size: 13 })} Seu Clube</span>` : ''}
              <span id="matchCardsAway">${renderMatchCardsTags(s.yellowAway, s.redAway)}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="scoreboard-scorers" id="matchScorersRow">
        <div class="events-home">${homeEv ? `${renderIcon('goal', { size: 12 })} ${escapeHtml(homeEv)}` : ''}</div>
        <div class="events-away">${awayEv ? `${renderIcon('goal', { size: 12 })} ${escapeHtml(awayEv)}` : ''}</div>
      </div>

      ${visorCardHtml}
      ${penaltyPanelHtml}

      <div class="match-main-grid">
        <div class="card match-tactics-card">
          <div class="card-header">
            <div class="card-title">${renderIcon('clipboard', { size: 18 })} Prancheta ao Vivo</div>
            <div class="tactics-header-actions">
              ${live.completed ? '' : `
                <button
                  type="button"
                  class="btn btn-mini-sq ${isPausedNow ? 'is-paused' : ''}"
                  id="btnMiniPause"
                  data-action="live-toggle-pause"
                  title="${miniPauseTitle}"
                  aria-label="Pausar ou retomar partida"
                >${renderIcon(isPausedNow ? 'play' : 'pause', { size: 16 })}</button>
                <button
                  type="button"
                  class="btn btn-mini-sq num"
                  id="btnMiniSpeed"
                  data-action="live-cycle-speed"
                  title="Alternar velocidade (1x / 2x / 4x)"
                  aria-label="Alternar velocidade"
                >${live.speed}x</button>
              `}
              <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="tactics" title="Entender trade-offs das 5 táticas">${renderIcon('manual', { size: 15 })} Guia</button>
            </div>
          </div>

          ${renderMatchCareerStripHtml(s)}

          <div class="tactics-grid" id="matchTacticsGrid">
            ${tacticButtonsHtml}
          </div>

          <div class="tactic-active-desc" id="activeTacticSummary">
            ${renderIcon(getTacticIconKey(s.tactic), { size: 17 })} <strong>${activeTac.name}:</strong> ${escapeHtml(activeTac.summary)}
          </div>

          <div class="match-meters">
            <div class="meter-block">
              <div class="meter-header momentum-header">
                <span class="momentum-side-tag" title="${escapeHtml(clubH.name)}">
                  <span class="momentum-swatch" style="background:${barColors.home};"></span>
                  <strong>${escapeHtml(clubH.abbr)}</strong>
                  <span class="num" id="matchMomentumPctH">${momH}%</span>
                </span>
                <span class="momentum-center-label">${renderIcon('tactic-contra', { size: 15 })} Pressão</span>
                <span class="momentum-side-tag" title="${escapeHtml(clubA.name)}">
                  <span class="num" id="matchMomentumPctA">${momA}%</span>
                  <strong>${escapeHtml(clubA.abbr)}</strong>
                  <span class="momentum-swatch" style="background:${barColors.away};"></span>
                </span>
              </div>
              <div class="momentum-bar">
                <div class="momentum-fill-home" id="matchMomentumFillHome" style="width:${momH}%; background:${barColors.home};"></div>
                <div class="momentum-fill-away" id="matchMomentumFillAway" style="width:${momA}%; background:${barColors.away};"></div>
              </div>
            </div>

            <div class="meter-block">
              <div class="meter-header">
                <span>${renderIcon('warning', { size: 15 })} Desgaste Físico (Seu Clube)</span>
                <strong class="num" id="matchFatigueValue" style="color:${fatigueColor};">${fatiguePct}% (${fatigueLabel})</strong>
              </div>
              <div class="fatigue-bar">
                <div class="fatigue-fill" id="matchFatigueFill" style="width:${fatiguePct}%; background:${fatigueColor};"></div>
              </div>
            </div>
          </div>

          <div class="match-stats-mini" id="matchStatsMini">
            <span>${renderIcon('penalty', { size: 15 })} Perigo: <strong class="num">${s.chancesHome}</strong> x <strong class="num">${s.chancesAway}</strong></span>
            <span>${renderIcon('woodwork', { size: 15 })} Trave: <strong class="num">${s.woodworkHome}</strong> x <strong class="num">${s.woodworkAway}</strong></span>
            <span>${renderIcon('glove', { size: 15 })} Defesas: <strong class="num">${s.savesAway}</strong> x <strong class="num">${s.savesHome}</strong></span>
          </div>
        </div>

        <div class="card match-feed-card">
          <div class="card-header">
            <div class="card-title">${renderIcon(channelIcon, { size: 18 })} Lance a Lance (${escapeHtml(activeChannel.name)})</div>
            <span style="font-size:11.5px; color:var(--text-muted);">Mais recentes no topo</span>
          </div>
          <div class="commentary-feed" id="matchCommentaryFeed">
            ${renderCommentaryFeedItemsHtml(live.feed)}
          </div>
        </div>
      </div>

      <div class="card match-others-card">
        <div class="match-others-header">
          <button type="button" class="btn btn-sm" data-action="toggle-live-others">
            ${live.showOthers ? '▼ Ocultar' : '▶ Espiar'} Outros Jogos da Rodada (${live.matches.length})
          </button>
          <span style="font-size:12px; color:var(--text-muted);">Atualizados em paralelo ao seu jogo</span>
        </div>
        <div id="matchOtherGamesList" class="${live.showOthers ? '' : 'hidden'}" style="margin-top:10px;">
          ${live.showOthers ? renderMatchScreenOtherGamesHtml(state, live) : ''}
        </div>
      </div>
    </div>`;
}

function renderLiveMatchesHtml(state) {
  const live = uiState.live;
  if (!live) return '';

  if (live.dateObj.type === 'league') {
    if (uiState.centralDiv === 'all') {
      return `
        <div class="league-groups-stack">
          ${state.leagues.map(lg => {
            const divMatches = live.matches.filter(m => m.div === lg.div);
            return `
              <div class="league-group">
                <div class="league-group-header">
                  <span class="div-badge div-${lg.div}">${lg.name}</span>
                  <span class="league-group-meta">${divMatches.length} jogos</span>
                </div>
                <div class="matches-list">
                  ${divMatches.map(lm => renderMatchCard(state, lm, {
                    isLive: true,
                    curH: lm.curH,
                    curA: lm.curA,
                    shownEvents: lm.shownEvents,
                    flash: lm.flash
                  })).join('')}
                </div>
              </div>`;
          }).join('')}
        </div>`;
    }

    const filtered = live.matches.filter(m => m.div === uiState.centralDiv);
    return filtered.map(lm => renderMatchCard(state, lm, {
      isLive: true,
      curH: lm.curH,
      curA: lm.curA,
      shownEvents: lm.shownEvents,
      flash: lm.flash
    })).join('');
  }

  return live.matches.map(lm => renderMatchCard(state, lm, {
    isLive: true,
    curH: lm.curH,
    curA: lm.curA,
    shownEvents: lm.shownEvents,
    flash: lm.flash,
    showDivTag: true
  })).join('');
}

export function updateLiveView(state) {
  const live = uiState.live;
  if (!live) return;

  if (live.isMatchScreen && live.matchSession) {
    const s = live.matchSession;
    const activeTac = TACTICS_CONFIG[s.tactic] || TACTICS_CONFIG.equilibrado;

    const clockEl = document.getElementById('matchClockValue');
    if (clockEl) {
      clockEl.textContent = live.completed ? 'FIM' : s.inPenalties ? 'PÊN' : live.isHalftime ? 'INT' : `${s.minute}'`;
      clockEl.classList.toggle('done', Boolean(live.completed));
    }

    const halftimeBanner = document.getElementById('matchHalftimeBanner');
    if (halftimeBanner) {
      halftimeBanner.classList.toggle('hidden', !live.isHalftime || Boolean(live.completed));
    }

    const scoreHEl = document.getElementById('matchScoreH');
    const scoreAEl = document.getElementById('matchScoreA');
    if (scoreHEl) scoreHEl.textContent = String(s.hg);
    if (scoreAEl) scoreAEl.textContent = String(s.ag);

    const penEl = document.getElementById('matchPenTag');
    const penScore = getPartialPenaltyScore(s);
    if (penEl) {
      if ((s.inPenalties || (s.ph != null && s.pa != null)) && penScore) {
        penEl.innerHTML = `${renderIcon('penalty', { size: 15 })} Pênaltis: ${penScore.ph} x ${penScore.pa}`;
        penEl.classList.remove('hidden');
      } else {
        penEl.classList.add('hidden');
      }
    }

    const penPanel = document.getElementById('matchPenaltyPanel');
    const penRows = document.getElementById('matchPenaltyRows');
    const showPenPanel = Boolean(s.inPenalties || (live.completed && s.ph != null && s.pa != null && Array.isArray(s.penaltyKicks)));
    if (penPanel) {
      penPanel.classList.toggle('hidden', !showPenPanel);
    }
    if (penRows && showPenPanel) {
      penRows.innerHTML = renderPenaltyProgressRowsHtml(state, s);
    }

    const skipBtn = document.getElementById('btnLiveSkip');
    if (skipBtn) {
      skipBtn.innerHTML = `${renderIcon('fast-forward', { size: 16 })} ${s.inPenalties ? 'Pular Pênaltis' : 'Ir p/ Final'}`;
    }

    const sbCard = document.getElementById('matchScoreboardCard');
    if (sbCard) {
      sbCard.classList.toggle('goal-flash', Boolean(live.goalFlash));
    }

    const cardsH = document.getElementById('matchCardsHome');
    const cardsA = document.getElementById('matchCardsAway');
    if (cardsH) cardsH.innerHTML = renderMatchCardsTags(s.yellowHome, s.redHome);
    if (cardsA) cardsA.innerHTML = renderMatchCardsTags(s.yellowAway, s.redAway);

    const scorersEl = document.getElementById('matchScorersRow');
    if (scorersEl) {
      const homeEv = s.events.filter(e => e.side === 'home').map(e => `${e.scorer} ${e.min}'`).join(', ');
      const awayEv = s.events.filter(e => e.side === 'away').map(e => `${e.scorer} ${e.min}'`).join(', ');
      scorersEl.innerHTML = `
        <div class="events-home">${homeEv ? `${renderIcon('goal', { size: 12 })} ${escapeHtml(homeEv)}` : ''}</div>
        <div class="events-away">${awayEv ? `${renderIcon('goal', { size: 12 })} ${escapeHtml(awayEv)}` : ''}</div>`;
    }

    const isPausedNow = Boolean(live.paused || live.isHalftime);
    const pauseBtn = document.getElementById('btnLivePause');
    if (pauseBtn) {
      pauseBtn.innerHTML = renderPauseButtonInner(live);
    }

    const miniPauseBtn = document.getElementById('btnMiniPause');
    if (miniPauseBtn) {
      miniPauseBtn.innerHTML = renderIcon(isPausedNow ? 'play' : 'pause', { size: 16 });
      miniPauseBtn.classList.toggle('is-paused', isPausedNow);
      miniPauseBtn.title = live.isHalftime
        ? 'Iniciar 2º Tempo (Espaço)'
        : live.paused
          ? 'Retomar partida (Espaço)'
          : 'Pausar partida (Espaço)';
    }

    const speedBtn = document.getElementById('btnLiveSpeed');
    if (speedBtn) speedBtn.innerHTML = `${renderIcon('speed', { size: 16 })} Velocidade: ${live.speed}x`;

    const miniSpeedBtn = document.getElementById('btnMiniSpeed');
    if (miniSpeedBtn) miniSpeedBtn.textContent = `${live.speed}x`;

    const momH = Math.max(0, Math.min(100, s.momentum));
    const momA = 100 - momH;
    const momFillH = document.getElementById('matchMomentumFillHome');
    const momFillA = document.getElementById('matchMomentumFillAway');
    const momPctH = document.getElementById('matchMomentumPctH');
    const momPctA = document.getElementById('matchMomentumPctA');
    if (momFillH) momFillH.style.width = `${momH}%`;
    if (momFillA) momFillA.style.width = `${momA}%`;
    if (momPctH) momPctH.textContent = `${momH}%`;
    if (momPctA) momPctA.textContent = `${momA}%`;

    const fatiguePct = Math.round(s.fatigue);
    const fatigueColor = fatiguePct >= 70 ? 'var(--red)' : fatiguePct >= 45 ? 'var(--gold)' : 'var(--pitch)';
    const fatigueLabel = fatiguePct >= 70 ? 'Crítico' : fatiguePct >= 45 ? 'Alto' : 'Bom';
    const fatFill = document.getElementById('matchFatigueFill');
    const fatVal = document.getElementById('matchFatigueValue');
    if (fatFill) {
      fatFill.style.width = `${fatiguePct}%`;
      fatFill.style.background = fatigueColor;
    }
    if (fatVal) {
      fatVal.textContent = `${fatiguePct}% (${fatigueLabel})`;
      fatVal.style.color = fatigueColor;
    }

    const statsMini = document.getElementById('matchStatsMini');
    if (statsMini) {
      statsMini.innerHTML = `
        <span>${renderIcon('penalty', { size: 15 })} Perigo: <strong class="num">${s.chancesHome}</strong> x <strong class="num">${s.chancesAway}</strong></span>
        <span>${renderIcon('woodwork', { size: 15 })} Trave: <strong class="num">${s.woodworkHome}</strong> x <strong class="num">${s.woodworkAway}</strong></span>
        <span>${renderIcon('glove', { size: 15 })} Defesas: <strong class="num">${s.savesAway}</strong> x <strong class="num">${s.savesHome}</strong></span>`;
    }

    const tacticsDisabled = Boolean(live.completed || s.inPenalties);
    document.querySelectorAll('#matchTacticsGrid .tactic-btn').forEach(btn => {
      const isVetoed = Boolean(s.vetoedTactic && s.vetoedTactic === btn.dataset.tactic);
      btn.classList.toggle('active', btn.dataset.tactic === s.tactic);
      btn.classList.toggle('is-vetoed', isVetoed);
      btn.disabled = tacticsDisabled || isVetoed;
    });

    const tacSummaryEl = document.getElementById('activeTacticSummary');
    if (tacSummaryEl) {
      tacSummaryEl.innerHTML = `${renderIcon(getTacticIconKey(s.tactic), { size: 17 })} <strong>${activeTac.name}:</strong> ${escapeHtml(activeTac.summary)}`;
    }

    if (live.feedDirty) {
      const feedEl = document.getElementById('matchCommentaryFeed');
      if (feedEl) {
        feedEl.innerHTML = renderCommentaryFeedItemsHtml(live.feed);
      }
      live.feedDirty = false;
    }

    if (live.showOthers) {
      const othersEl = document.getElementById('matchOtherGamesList');
      if (othersEl) {
        othersEl.innerHTML = renderMatchScreenOtherGamesHtml(state, live);
      }
    }
    return;
  }

  const clockEl = document.getElementById('liveClockValue');
  if (clockEl) clockEl.textContent = `${live.minute}'`;

  const pauseBtn = document.getElementById('btnLivePause');
  if (pauseBtn) pauseBtn.innerHTML = renderPauseButtonInner(live);

  const speedBtn = document.getElementById('btnLiveSpeed');
  if (speedBtn) speedBtn.innerHTML = `${renderIcon('speed', { size: 16 })} Velocidade: ${live.speed}x`;

  const listEl = document.getElementById('liveMatchesList');
  if (listEl) listEl.innerHTML = renderLiveMatchesHtml(state);
}

/* ==========================================================================
   CARD FIXO "PRÓXIMO JOGO DO SEU CLUBE" & JOGADA! (FAIXA VERDE + FOLHA JORNAL)
   ========================================================================== */
function renderClubFormMini(state, clubId) {
  const club = getClubById(state, clubId);
  if (!club) return '';
  const league = state.leagues[club.div];
  const form = league?.table?.[clubId]?.form?.slice(-5) || [];
  if (form.length === 0) return '<span style="color:var(--text-dim); font-size:11px;">Estreia</span>';
  return `<div class="form-dots">${form.map(f => `<span class="dot dot-${f}">${f}</span>`).join('')}</div>`;
}

function getLeaguePosLabel(state, clubId) {
  const club = getClubById(state, clubId);
  if (!club) return '';
  const league = state.leagues[club.div];
  if (!league) return '';
  const sorted = getSortedStandings(league, state.clubs);
  const pos = sorted.findIndex(r => r.clubId === clubId) + 1;
  return pos > 0 ? `${pos}º na ${DIV_NAMES[club.div]}` : DIV_NAMES[club.div];
}

function renderFollowedClubNextMatchCard(state) {
  if (state.followedClubId === null || state.dateIndex >= state.calendar.length) return '';
  const club = getClubById(state, state.followedClubId);
  if (!club) return '';

  const nextDate = state.calendar[state.dateIndex];
  const matchInfo = findFollowedMatchOnDate(state, nextDate);

  if (!matchInfo) {
    let reason = `Seu clube não entra em campo na data atual (${nextDate.label}).`;
    if (nextDate.type === 'cup') {
      const seeded = new Set(state.cup?.seededSerieAIds || []);
      if (seeded.has(club.id) && nextDate.stage < 2) {
        reason = `${club.name} é remanescente da Série A e estreia direto em casa na 3ª Fase da Copa Nacional.`;
      } else {
        reason = `${club.name} já se despediu desta edição da Copa Nacional.`;
      }
    } else if (nextDate.type === 'supercup') {
      reason = `${club.name} não disputa a decisão da Supercopa Nacional ${state.year}.`;
    }

    return `
      <div class="next-match-hero idle">
        <div class="next-match-idle-left">
          ${renderCrest(club, 36)}
          <div>
            <div class="next-match-kicker">${renderIcon('star-full', { size: 15 })} SEU CLUBE • ${escapeHtml(nextDate.label)}</div>
            <div style="font-size:13px; color:var(--text-muted);">${escapeHtml(reason)}</div>
          </div>
        </div>
        <div class="next-match-actions">
          <button type="button" class="btn btn-primary btn-sm" data-action="skip-to-next-club-match">${renderIcon('fast-forward', { size: 16 })} Pular p/ Próximo Jogo</button>
          <button type="button" class="btn btn-sm" data-action="sim-round">${renderIcon('play', { size: 15 })} Simular Data</button>
          <button type="button" class="btn btn-live btn-sm" data-action="watch-live">${renderIcon('live', { size: 17 })} Assistir Rodada</button>
        </div>
        <div style="width:100%;">${renderCareerMiniStripHtml(state)}</div>
      </div>`;
  }

  const clubH = getClubById(state, matchInfo.homeId);
  const clubA = getClubById(state, matchInfo.awayId);
  const venueHtml = matchInfo.isNeutral
    ? `${renderIcon('tactic-equilibrado', { size: 15 })} Campo Neutro`
    : matchInfo.userSide === 'home'
      ? `${renderIcon('stadium', { size: 15 })} Mandante (Em Casa)`
      : `${renderIcon('fast-forward', { size: 15 })} Visitante (Fora)`;

  return `
    <div class="next-match-hero">
      <div class="next-match-top">
        <span class="next-match-kicker">${renderIcon('star-full', { size: 15 })} PRÓXIMO JOGO DO SEU CLUBE • ${escapeHtml(matchInfo.compLabel)}</span>
        <span class="next-match-venue">${venueHtml}</span>
      </div>

      <div class="next-match-body">
        <div class="next-match-team home ${matchInfo.userSide === 'home' ? 'is-user' : ''}">
          <div class="next-match-team-info">
            <div class="next-match-team-name clickable" data-action="open-club-modal" data-club-id="${clubH.id}">${escapeHtml(clubH.name)}</div>
            <div class="next-match-team-meta">${getLeaguePosLabel(state, clubH.id)} • Força <strong>${clubH.str}</strong></div>
            <div class="next-match-form">${renderClubFormMini(state, clubH.id)}</div>
          </div>
          ${renderCrest(clubH, 44)}
        </div>

        <div class="next-match-vs">
          <span class="vs-pill">VS</span>
          <span class="vs-str-diff num">F${clubH.str} × F${clubA.str}</span>
        </div>

        <div class="next-match-team away ${matchInfo.userSide === 'away' ? 'is-user' : ''}">
          ${renderCrest(clubA, 44)}
          <div class="next-match-team-info">
            <div class="next-match-team-name clickable" data-action="open-club-modal" data-club-id="${clubA.id}">${escapeHtml(clubA.name)}</div>
            <div class="next-match-team-meta">${getLeaguePosLabel(state, clubA.id)} • Força <strong>${clubA.str}</strong></div>
            <div class="next-match-form">${renderClubFormMini(state, clubA.id)}</div>
          </div>
        </div>
      </div>

      <div class="next-match-actions">
        <button type="button" class="btn btn-live" data-action="watch-live">${renderIcon('live', { size: 18 })} Comandar Ao Vivo (Táticas)</button>
        <button type="button" class="btn btn-primary" data-action="sim-round">${renderIcon('play', { size: 17 })} Simular Rápido</button>
      </div>

      ${renderCareerMiniStripHtml(state)}
    </div>`;
}

function renderGazetteBadgeHtml(headline) {
  const iconHtml = headline?.icon ? `${renderIcon(headline.icon, { size: 14 })} ` : '';
  return `${iconHtml}${renderTextWithIcons(headline?.badge || 'JOGADA!', 14)}`;
}

function renderGazetteCoverCard(state) {
  const g = state.gazette;
  if (!g || !g.headline) return '';

  const cH = g.headline.homeId != null ? getClubById(state, g.headline.homeId) : null;
  const cA = g.headline.awayId != null ? getClubById(state, g.headline.awayId) : null;
  const toneCls = g.headline.tone ? `tone-${g.headline.tone}` : '';

  return `
    <div class="gazette-card ${toneCls}">
      <div class="gazette-masthead">
        ${renderJogadaWordmarkHtml('sm')}
        <span class="gazette-edition num">Ed. #${g.editionNumber} • ${g.year}</span>
      </div>
      <div class="gazette-badge-row">
        <span class="gazette-kicker">${renderGazetteBadgeHtml(g.headline)}</span>
        ${g.headline.score ? `<span class="gazette-score-chip num">${escapeHtml(g.headline.score)}</span>` : ''}
      </div>
      <h3 class="gazette-headline">${escapeHtml(g.headline.title)}</h3>
      <p class="gazette-sub">${escapeHtml(g.headline.subtitle)}</p>
      <div class="gazette-cover-footer">
        <div class="gazette-crests-mini">
          ${cH ? renderCrest(cH, 22) : ''}
          ${cH && cA ? '<span style="font-size:11px; color:#57534e; font-weight:800;">×</span>' : ''}
          ${cA ? renderCrest(cA, 22) : ''}
        </div>
        <button type="button" class="btn btn-sm btn-primary" data-action="open-gazette">${renderIcon('newspaper', { size: 16 })} Abrir Jornal</button>
      </div>
    </div>`;
}

export function openGazetteModal(state) {
  const g = state.gazette;
  if (!g || !g.headline) return;

  const cH = g.headline.homeId != null ? getClubById(state, g.headline.homeId) : null;
  const cA = g.headline.awayId != null ? getClubById(state, g.headline.awayId) : null;
  const art = renderGazetteEditorialArt(g.headline);
  const yearNum = Math.max(1, (g.year || 2026) - 2025);

  const storiesHtml = (g.stories || []).map(st => `
    <article class="gazette-column-item">
      <span class="gazette-story-tag">${escapeHtml(st.tag)}</span>
      <h4>${escapeHtml(st.title)}</h4>
      <p>${escapeHtml(st.text)}</p>
    </article>`).join('');

  const bottomGridHtml = (g.corneta || g.sponsor) ? `
    <div class="gazette-bottom-row">
      ${g.corneta ? `
        <aside class="gazette-corneta-box">
          <div class="gazette-corneta-icon" title="Selo Oficial da Corneta da Redação">
            ${renderShinKickPixelSvg(48)}
          </div>
          <div>
            <div class="gazette-corneta-label">${renderIcon('megaphone', { size: 15 })} CORNETA DA REDAÇÃO</div>
            <div class="gazette-corneta-text">
              <strong>${escapeHtml(g.corneta.title)}:</strong> ${escapeHtml(g.corneta.text)}
            </div>
          </div>
        </aside>` : ''}

      ${g.sponsor ? `
        <footer class="gazette-classifieds">
          <span class="gazette-ad-tag">CLASSIFICADOS</span>
          <div class="gazette-ad-brand">${escapeHtml(g.sponsor.brand)}</div>
          <div class="gazette-ad-quote">"${escapeHtml(g.sponsor.tagline)}"</div>
        </footer>` : ''}
    </div>` : '';

  openModal(`
    <div class="gazette-paper">
      <header class="gazette-paper-header jogada-banner">
        <div class="gazette-ear">
          <strong>EDIÇÃO #${g.editionNumber}</strong>
          <span>Ano ${yearNum} • ${g.year}</span>
        </div>
        <div class="gazette-masthead-center">
          ${renderJogadaWordmarkHtml('lg')}
          <div class="gazette-paper-motto">"O diário esportivo que nunca perde a piada — desde 1994"</div>
        </div>
        <div class="gazette-ear">
          <strong>EXEMPLAR</strong>
          <span>Cr$ 16,00 • Nacional</span>
        </div>
        <button type="button" class="gazette-close-paper" data-action="close-modal" aria-label="Fechar Jogada!">✕</button>
      </header>

      <div class="gazette-dateline">
        <span>${renderIcon('clock', { size: 14 })} ${escapeHtml(g.dateLabel)} • Temporada ${g.year}</span>
        <span>CADERNO DE ESPORTES • 80 CLUBES</span>
        <span>${renderGazetteBadgeHtml(g.headline)}</span>
      </div>

      <section class="gazette-front-grid">
        <div class="gazette-lead-col">
          <div class="gazette-badge-row">
            <span class="gazette-kicker">${renderGazetteBadgeHtml(g.headline)}</span>
            ${g.headline.score ? `<span class="gazette-score-chip num">${escapeHtml(g.headline.score)}</span>` : ''}
          </div>
          <h2 class="gazette-lead-title">${escapeHtml(g.headline.title)}</h2>
          <p class="gazette-lead-sub">${escapeHtml(g.headline.subtitle)}</p>
          ${(cH || cA) ? `
            <div class="gazette-lead-clubs">
              ${cH ? `<span class="clickable" data-action="open-club-modal" data-club-id="${cH.id}">${renderCrest(cH, 28)} <strong>${escapeHtml(cH.name)}</strong></span>` : ''}
              ${cH && cA ? '<span style="opacity:0.55; font-weight:900;">VS</span>' : ''}
              ${cA ? `<span class="clickable" data-action="open-club-modal" data-club-id="${cA.id}">${renderCrest(cA, 28)} <strong>${escapeHtml(cA.name)}</strong></span>` : ''}
            </div>` : ''}
        </div>

        <figure class="gazette-art-frame">
          <div class="gazette-art-stage">
            ${art.svg}
          </div>
          <figcaption class="gazette-art-caption">${escapeHtml(art.caption)}</figcaption>
        </figure>
      </section>

      ${storiesHtml ? `<div class="gazette-columns">${storiesHtml}</div>` : ''}

      ${bottomGridHtml}
    </div>
  `, { wide: true, gazette: true });
}

/* ==========================================================================
   MODAL DE COMEMORAÇÃO DE TÍTULO (CANVAS PIXEL-ART + ESCUDO + TAÇA OFICIAL)
   ========================================================================== */
export function openTitleCelebrationModal(state, config = {}) {
  const club = getClubById(state, config.clubId);
  if (!club) return;

  const titleKey = config.titleKey || 'serieA';
  const competitionName = config.competitionName || 'Campeonato Nacional';
  const year = config.year || state.year;
  const returnToSummary = Boolean(config.returnToSummary);
  const isUserClub = state.followedClubId === club.id;

  openModal(`
    <div class="title-celebration-wrap">
      <div class="modal-header" style="margin-bottom:0;">
        <div>
          <h3>${renderTrophyIcon(titleKey, 20)} Festa do Campeão — ${escapeHtml(competitionName)} ${year}</h3>
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
            ${isUserClub ? 'Conquista sob o seu comando!' : `Comemoração oficial de ${escapeHtml(club.name)}`}
          </div>
        </div>
        <button type="button" class="modal-close" data-action="close-modal">✕</button>
      </div>

      <div class="title-celebration-stage">
        <canvas id="titleCelebrationCanvas" width="256" height="128"></canvas>
      </div>

      <div class="title-celebration-hero">
        ${renderCrest(club, 56)}
        <div class="title-celebration-copy">
          <span class="title-celebration-kicker">${renderTrophyIcon(titleKey, 16)} CAMPEÃO • ${escapeHtml(competitionName.toUpperCase())} ${year}</span>
          <div class="title-celebration-club">${escapeHtml(club.name)}</div>
          <div class="title-celebration-sub">
            ${escapeHtml(club.city)} • Força <strong>${club.str}</strong>
            ${isUserClub ? ` • ${renderIcon('star-full', { size: 13 })} Seu Clube` : ''}
          </div>
        </div>
        ${renderTrophyIcon(titleKey, 42)}
      </div>

      <div class="title-celebration-footer">
        ${returnToSummary
          ? `<button type="button" class="btn" data-action="open-season-summary">${renderIcon('flag', { size: 16 })} Voltar ao Resumo de ${year}</button>`
          : ''}
        <button type="button" class="btn btn-primary" data-action="close-modal">${renderIcon('check', { size: 16 })} Fechar Festa</button>
      </div>
    </div>
  `, { wide: true });

  const canvas = document.getElementById('titleCelebrationCanvas');
  if (canvas) {
    activeCelebrationCtrl = createTitleCelebrationController(canvas, {
      club,
      titleKey,
      competitionName,
      year
    });
    activeCelebrationCtrl.start();
  }
}

/* ==========================================================================
   MODAL DE RESUMO DE FIM DE TEMPORADA (COM "VER FESTA" PARA OS 6 CAMPEÕES)
   ========================================================================== */
function getClubCupCampaignLabel(state, clubId) {
  if (!state.cup || !Array.isArray(state.cup.stages)) return '—';
  if (state.cup.championId === clubId) return 'Campeão da Copa Nacional';

  for (let i = state.cup.stages.length - 1; i >= 0; i--) {
    const st = state.cup.stages[i];
    if (!st || !Array.isArray(st.matches)) continue;
    const hit = st.matches.find(m => m.homeId === clubId || m.awayId === clubId);
    if (hit) {
      if (i === state.cup.stages.length - 1) return 'Vice-Campeão da Copa';
      return `Eliminado em ${st.name}`;
    }
  }
  return '—';
}

export function openSeasonSummaryModal(state) {
  const divsCfg = getDivisionsConfig(state);
  const standingsByDiv = state.leagues.map(lg => getSortedStandings(lg, state.clubs));

  const champA = getClubById(state, standingsByDiv[0]?.[0]?.clubId);
  const champB = getClubById(state, standingsByDiv[1]?.[0]?.clubId);
  const champC = getClubById(state, standingsByDiv[2]?.[0]?.clubId);
  const champD = getClubById(state, standingsByDiv[3]?.[0]?.clubId);
  const champCup = getClubById(state, state.cup?.championId);
  const champSC = getClubById(state, state.supercup?.winnerId);

  const userClub = state.followedClubId !== null ? getClubById(state, state.followedClubId) : null;
  let userHeroHtml = '';
  let focusDiv = 0;

  if (userClub) {
    focusDiv = userClub.div;
    const userDivCfg = divsCfg[userClub.div];
    const userStandings = standingsByDiv[userClub.div] || [];
    const userIdx = userStandings.findIndex(r => r.clubId === userClub.id);
    const userPos = userIdx >= 0 ? userIdx + 1 : 0;
    const row = userIdx >= 0 ? userStandings[userIdx] : null;
    const sg = row ? row.gp - row.gc : 0;
    const cupLabel = getClubCupCampaignLabel(state, userClub.id);

    const wonSerieA = userClub.div === 0 && userPos === 1;
    const wonLowerDiv = userClub.div > 0 && userPos === 1;
    const promoted = userClub.div > 0 && userPos > 0 && userPos <= userDivCfg.promoteCount;
    const relegated = userDivCfg.relegateCount > 0 && userPos > userDivCfg.clubCount - userDivCfg.relegateCount;
    const wonCup = champCup && champCup.id === userClub.id;
    const wonSC = champSC && champSC.id === userClub.id;

    let verdictHtml = `${renderIcon('check', { size: 16 })} Permanência Garantida`;
    let verdictTone = 'pitch';
    if (wonSerieA && wonCup) {
      verdictHtml = `${renderTrophyIcon('supercup', 18)} DOBRADINHA HISTÓRICA!`;
      verdictTone = 'gold';
    } else if (wonSerieA) {
      verdictHtml = `${renderTrophyIcon('serieA', 18)} CAMPEÃO DA SÉRIE A!`;
      verdictTone = 'gold';
    } else if (wonCup) {
      verdictHtml = `${renderTrophyIcon('cup', 18)} CAMPEÃO DA COPA!`;
      verdictTone = 'gold';
    } else if (wonLowerDiv) {
      const divKey = ['serieA', 'serieB', 'serieC', 'serieD'][userClub.div] || 'serieB';
      verdictHtml = `${renderTrophyIcon(divKey, 18)} CAMPEÃO DA ${DIV_NAMES[userClub.div].toUpperCase()}!`;
      verdictTone = 'gold';
    } else if (promoted) {
      verdictHtml = `${renderIcon('upload', { size: 16 })} ACESSO GARANTIDO (G${userDivCfg.promoteCount})!`;
      verdictTone = 'blue';
    } else if (relegated) {
      verdictHtml = `${renderIcon('warning', { size: 16 })} REBAIXADO (Z${userDivCfg.relegateCount})`;
      verdictTone = 'red';
    } else if (wonSC) {
      verdictHtml = `${renderTrophyIcon('supercup', 18)} CAMPEÃO DA SUPERCOPA!`;
      verdictTone = 'gold';
    }

    userHeroHtml = `
      <div class="season-summary-hero">
        <div class="season-summary-club-left">
          ${renderCrest(userClub, 58)}
          <div>
            <div class="season-summary-club-kicker">${renderIcon('star-full', { size: 15 })} BALANÇO DO SEU CLUBE • ${state.year}</div>
            <div class="season-summary-club-name">${escapeHtml(userClub.name)}</div>
            <div class="season-summary-club-line">
              <strong>${userPos}º na ${DIV_NAMES[userClub.div]}</strong>
              ${row ? ` • ${row.pts} pts (${row.v}V ${row.e}E ${row.d}D • SG ${sg > 0 ? '+' + sg : sg})` : ''}
            </div>
            <div class="season-summary-club-line">
              Copa Nacional: <strong>${escapeHtml(cupLabel)}</strong>${wonSC ? ` • ${renderTrophyIcon('supercup', 14)} Campeão da Supercopa` : ''}
            </div>
          </div>
        </div>
        <div class="season-verdict-badge ${verdictTone}">${verdictHtml}</div>
      </div>`;
  }

  const champCards = [
    { key: 'serieA', label: 'Campeão Série A', compName: 'Série A', club: champA, hi: true },
    { key: 'cup', label: 'Copa Nacional', compName: 'Copa Nacional', club: champCup, hi: true },
    { key: 'supercup', label: 'Supercopa Nacional', compName: 'Supercopa Nacional', club: champSC, hi: true },
    { key: 'serieB', label: 'Campeão Série B', compName: 'Série B', club: champB, hi: false },
    { key: 'serieC', label: 'Campeão Série C', compName: 'Série C', club: champC, hi: false },
    { key: 'serieD', label: 'Campeão Série D', compName: 'Série D', club: champD, hi: false }
  ].map(item => `
    <div class="summary-champ-card ${item.hi ? 'highlight' : ''}">
      <div class="summary-champ-top">
        <span class="summary-champ-label">${renderTrophyIcon(item.key, 18)} ${item.label}</span>
        ${item.club ? `
          <button
            type="button"
            class="btn btn-sm btn-celebrate-mini"
            data-action="open-title-celebration"
            data-club-id="${item.club.id}"
            data-title-key="${item.key}"
            data-comp-name="${escapeHtml(item.compName)}"
            data-year="${state.year}"
            data-return-summary="true"
            title="Assistir comemoração pixel-art de ${escapeHtml(item.club.name)}"
          >${renderIcon('spark', { size: 12 })} Festa</button>` : ''}
      </div>
      <div class="summary-champ-club">
        ${item.club ? `${renderCrest(item.club, 24)} <span>${escapeHtml(item.club.name)}</span>` : '<span>—</span>'}
      </div>
    </div>`).join('');

  const promoSourceDiv = focusDiv === 0 ? 1 : focusDiv;
  const promoCfg = divsCfg[promoSourceDiv];
  const promoList = (standingsByDiv[promoSourceDiv] || []).slice(0, promoCfg.promoteCount);
  const promoTitle = `${renderIcon('upload', { size: 16 })} Sobem da ${DIV_NAMES[promoSourceDiv]} → ${DIV_NAMES[promoSourceDiv - 1]}`;

  const relegSourceDiv = focusDiv === 3 ? 2 : focusDiv;
  const relegCfg = divsCfg[relegSourceDiv];
  const relegList = (standingsByDiv[relegSourceDiv] || []).slice(-relegCfg.relegateCount);
  const relegTitle = `${renderIcon('warning', { size: 16 })} Caem da ${DIV_NAMES[relegSourceDiv]} → ${DIV_NAMES[relegSourceDiv + 1]}`;

  const renderMoverRows = list => list.map(row => {
    const c = getClubById(state, row.clubId);
    if (!c) return '';
    return `
      <div class="summary-mover-item">
        ${renderCrest(c, 20)}
        <span>${escapeHtml(c.name)}</span>
        <span class="num" style="margin-left:auto; font-size:11.5px; color:var(--text-muted);">${row.pts} pts</span>
      </div>`;
  }).join('');

  openModal(`
    <div class="season-summary-wrap">
      <div class="modal-header" style="margin-bottom:0;">
        <div>
          <h3>${renderIcon('flag', { size: 18 })} Resumo Oficial da Temporada ${state.year}</h3>
          <div style="font-size:12px; color:var(--text-muted); margin-top:3px;">Confira todos os campeões (clique em "Festa" para ver a comemoração 16-bit) antes de iniciar ${state.year + 1}.</div>
        </div>
        <button type="button" class="modal-close" data-action="close-modal">✕</button>
      </div>

      ${userHeroHtml}

      <div>
        <div class="settings-section-title" style="margin-bottom:8px;">
          <span>${renderTrophyIcon('supercup', 18)} Quadro de Campeões de ${state.year}</span>
        </div>
        <div class="season-summary-champions">
          ${champCards}
        </div>
      </div>

      <div class="season-summary-movers">
        <div class="summary-mover-box promo">
          <div class="summary-mover-title">${promoTitle}</div>
          <div class="summary-mover-list">${renderMoverRows(promoList)}</div>
        </div>
        <div class="summary-mover-box releg">
          <div class="summary-mover-title">${relegTitle}</div>
          <div class="summary-mover-list">${renderMoverRows(relegList)}</div>
        </div>
      </div>

      <div class="season-summary-footer">
        <button type="button" class="btn" data-action="close-modal">Continuar Conferindo ${state.year}</button>
        <button type="button" class="btn btn-gold" data-action="next-season">${renderIcon('play', { size: 16 })} Iniciar Temporada ${state.year + 1}</button>
      </div>
    </div>
  `, { wide: true });
}

/* ==========================================================================
   COMPONENTES AUXILIARES DE RENDERIZAÇÃO
   ========================================================================== */
function renderZoneClass(divIdx, pos, divCfg) {
  if (divIdx === 0 && pos === 1) return 'zone-champ';
  if (divIdx > 0 && pos <= divCfg.promoteCount) return 'zone-promo';
  if (divCfg.relegateCount > 0 && pos > divCfg.clubCount - divCfg.relegateCount) return 'zone-releg';
  return '';
}

function renderStandingsTable(state, divIdx, compact = false) {
  const league = state.leagues[divIdx];
  const divCfg = getDivisionsConfig(state)[divIdx];
  const sorted = getSortedStandings(league, state.clubs);

  const rowsHtml = sorted.map((row, idx) => {
    const pos = idx + 1;
    const club = getClubById(state, row.clubId);
    const sg = row.gp - row.gc;
    const pct = row.j > 0 ? ((row.pts / (row.j * 3)) * 100).toFixed(0) : '0';
    const isFollowed = state.followedClubId === club.id;
    const zoneCls = renderZoneClass(divIdx, pos, divCfg);
    const formHtml = row.form.slice(-5).map(f => `<span class="dot dot-${f}">${f}</span>`).join('');

    if (compact) {
      return `
        <tr class="${zoneCls} ${isFollowed ? 'followed-row' : ''}">
          <td class="pos-cell num">${pos}</td>
          <td class="left">
            <div class="club-cell clickable" data-action="open-club-modal" data-club-id="${club.id}" title="${escapeHtml(club.name)}">
              ${renderCrest(club, 19)}
              ${renderResponsiveClubName(club, 'club-link')}
            </div>
          </td>
          <td class="num"><strong>${row.pts}</strong></td>
          <td class="num">${row.j}</td>
          <td class="num">${row.v}</td>
          <td class="num">${sg > 0 ? '+' + sg : sg}</td>
        </tr>`;
    }

    return `
      <tr class="${zoneCls} ${isFollowed ? 'followed-row' : ''}">
        <td class="pos-cell num">${pos}</td>
        <td class="left">
          <div class="club-cell clickable" data-action="open-club-modal" data-club-id="${club.id}">
            ${renderCrest(club, 22)}
            <span class="club-link">${escapeHtml(club.name)}</span>
          </div>
        </td>
        <td class="num"><strong>${row.pts}</strong></td>
        <td class="num">${row.j}</td>
        <td class="num">${row.v}</td>
        <td class="num">${row.e}</td>
        <td class="num">${row.d}</td>
        <td class="num">${row.gp}</td>
        <td class="num">${row.gc}</td>
        <td class="num">${sg > 0 ? '+' + sg : sg}</td>
        <td class="num">${pct}%</td>
        <td><div class="form-dots">${formHtml || '<span style="color:var(--text-dim)">—</span>'}</div></td>
      </tr>`;
  }).join('');

  const promoLabel = divCfg.promoteCount > 1 ? `Acesso (G${divCfg.promoteCount})` : 'Acesso';
  const relegLabel = divCfg.relegateCount > 1 ? `Rebaixamento (Z${divCfg.relegateCount})` : 'Rebaixamento';

  return `
    <div class="table-wrap">
      <table class="${compact ? 'table-compact' : ''}">
        <thead>
          <tr>
            <th>#</th>
            <th class="left">Clube</th>
            <th>P</th>
            <th>J</th>
            <th>V</th>
            ${compact ? '<th>SG</th>' : '<th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th><th>%</th><th>Forma</th>'}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
    <div class="legend-bar">
      ${divIdx === 0 ? '<span class="legend-item"><span class="legend-swatch" style="background:var(--gold)"></span>Campeão</span>' : ''}
      ${divIdx > 0 && divCfg.promoteCount > 0 ? `<span class="legend-item"><span class="legend-swatch" style="background:var(--blue)"></span>${promoLabel}</span>` : ''}
      ${divCfg.relegateCount > 0 ? `<span class="legend-item"><span class="legend-swatch" style="background:var(--red)"></span>${relegLabel}</span>` : ''}
    </div>`;
}

function renderMatchCard(state, m, options = {}) {
  const clubH = getClubById(state, m.homeId);
  const clubA = getClubById(state, m.awayId);
  if (!clubH || !clubA) return '';

  const isFollowed = state.followedClubId === clubH.id || state.followedClubId === clubA.id;
  const isLive = Boolean(options.isLive);
  const scoreH = isLive ? options.curH : (m.played ? m.hg : '–');
  const scoreA = isLive ? options.curA : (m.played ? m.ag : '–');
  const events = isLive ? options.shownEvents : (m.events || []);

  const homeEv = events.filter(e => e.side === 'home').map(e => `${e.scorer} ${e.min}'`).join(', ');
  const awayEv = events.filter(e => e.side === 'away').map(e => `${e.scorer} ${e.min}'`).join(', ');
  const showDivTag = Boolean(options.showDivTag);
  const hasPenalties = !isLive && m.played && m.ph != null && m.pa != null;
  const penInfo = hasPenalties
    ? `<div style="text-align:center; margin-top:4px;"><span class="pen-tag">Pênaltis: ${m.ph} x ${m.pa}</span></div>`
    : '';

  return `
    <div class="match-card ${isFollowed ? 'followed-match' : ''} ${options.flash ? 'goal-flash' : ''}">
      <div class="match-row">
        <div class="team-side home">
          ${showDivTag ? `<span class="team-div-tag">${DIV_SHORT[clubH.div]}</span>` : ''}
          <span class="team-name" data-action="open-club-modal" data-club-id="${clubH.id}" title="${escapeHtml(clubH.name)}">${renderResponsiveClubName(clubH)}</span>
          ${renderCrest(clubH, 24)}
        </div>
        <div class="score-box num ${isLive ? 'live' : ''}">
          <span>${scoreH}</span>
          <span style="opacity:0.45; font-size:11px;">x</span>
          <span>${scoreA}</span>
        </div>
        <div class="team-side away">
          ${renderCrest(clubA, 24)}
          <span class="team-name" data-action="open-club-modal" data-club-id="${clubA.id}" title="${escapeHtml(clubA.name)}">${renderResponsiveClubName(clubA)}</span>
          ${showDivTag ? `<span class="team-div-tag">${DIV_SHORT[clubA.div]}</span>` : ''}
        </div>
      </div>
      ${penInfo}
      ${(homeEv || awayEv) ? `
        <div class="match-events">
          <div class="events-home">${homeEv ? `${renderIcon('goal', { size: 11 })} ${escapeHtml(homeEv)}` : ''}</div>
          <div class="events-away">${awayEv ? `${renderIcon('goal', { size: 11 })} ${escapeHtml(awayEv)}` : ''}</div>
        </div>` : ''}
    </div>`;
}

function renderCentralLeagueSubtabs() {
  const allBtn = `<button class="subtab ${uiState.centralDiv === 'all' ? 'active' : ''}" data-action="set-central-div" data-div="all">Todas as Ligas</button>`;
  const divBtns = DIV_NAMES.map((name, i) =>
    `<button class="subtab ${uiState.centralDiv === i ? 'active' : ''}" data-action="set-central-div" data-div="${i}">${name}</button>`
  ).join('');
  return `<div class="subtabs">${allBtn}${divBtns}</div>`;
}

function renderLeagueRoundMatches(state, roundIdx) {
  if (uiState.centralDiv === 'all') {
    return `
      <div class="league-groups-stack">
        ${state.leagues.map(lg => {
          const roundMatches = lg.rounds[roundIdx] || [];
          return `
            <div class="league-group">
              <div class="league-group-header">
                <span class="div-badge div-${lg.div}">${lg.name}</span>
                <span class="league-group-meta">${roundIdx + 1}ª Rodada (${roundMatches.length} jogos)</span>
              </div>
              <div class="matches-list">
                ${roundMatches.map(m => renderMatchCard(state, m)).join('')}
              </div>
            </div>`;
        }).join('')}
      </div>`;
  }

  const league = state.leagues[uiState.centralDiv] || state.leagues[0];
  const roundMatches = league.rounds[roundIdx] || [];
  return `
    <div class="matches-list">
      ${roundMatches.map(m => renderMatchCard(state, m)).join('')}
    </div>`;
}

function getDateDescription(state, dateObj) {
  if (!dateObj) return '';
  if (dateObj.type === 'league') {
    return 'Todos os jogos das Séries A, B, C e D acontecem nesta data.';
  }
  if (dateObj.type === 'cup') {
    const cupFormat = getCupFormat(state);
    if (dateObj.stage === state.cup.stages.length - 1) {
      return 'Jogo único em campo neutro. Empate vai para os pênaltis.';
    }
    if (cupFormat.mode === '80-7' && dateObj.stage === 2) {
      return 'Jogo único eliminatório. Entrada dos 16 remanescentes da Série A, que jogam em casa.';
    }
    return 'Jogo único eliminatório. Clube de divisão superior (ou melhor ranqueado na mesma divisão) joga em casa.';
  }
  return 'Decisão única em campo neutro entre o Campeão da Série A e o Campeão da Copa.';
}

function renderCentralDateNavigator(viewIdx, totalDates, isViewingDefault, compact = false) {
  const prevDisabled = viewIdx <= 0 ? 'disabled' : '';
  const nextDisabled = viewIdx >= totalDates - 1 ? 'disabled' : '';
  const labelCls = compact ? 'stepper-label--date-compact' : 'stepper-label--date';
  const labelText = compact ? `${viewIdx + 1}/${totalDates}` : `Data ${viewIdx + 1}/${totalDates}`;
  const returnClass = isViewingDefault ? 'btn btn-return-current' : 'btn btn-primary btn-return-current';
  const returnDisabled = isViewingDefault ? 'disabled' : '';

  return `
    <div class="date-nav-group">
      <button class="${returnClass}" data-action="reset-central-date" ${returnDisabled} title="${isViewingDefault ? 'Você já está na data atual' : 'Voltar direto para a data atual'}">↩ Atual</button>
      <div class="stepper-nav">
        <button class="btn stepper-btn" data-action="step-central-date" data-delta="-1" ${prevDisabled} title="Data anterior (←)" aria-label="Data anterior">${CHEVRON_LEFT_SVG}</button>
        <span class="stepper-label ${labelCls} num">${labelText}</span>
        <button class="btn stepper-btn" data-action="step-central-date" data-delta="1" ${nextDisabled} title="Próxima data (→)" aria-label="Próxima data">${CHEVRON_RIGHT_SVG}</button>
      </div>
    </div>`;
}

function renderLegacyUniverseBanner(state) {
  if (!isLegacyUniverse(state) || uiState.legacyBannerDismissed) return '';
  return `
    <div class="legacy-banner">
      <div class="legacy-banner-text">
        ${renderIcon('info', { size: 17 })} <strong>Save legado detectado (${state.clubs.length} clubes • 4×8):</strong>
        seu campeonato antigo continua 100% jogável. Para estrear a expansão de <strong>80 clubes (4 Séries de 20, 38 rodadas e Copa em 7 fases)</strong>, salve um backup e inicie um novo universo.
      </div>
      <div class="legacy-banner-actions">
        <button class="btn btn-sm" data-action="export-save">${renderIcon('save', { size: 15 })} Backup</button>
        <button class="btn btn-sm btn-primary" data-action="start-80-universe">${renderIcon('spark', { size: 15 })} Iniciar 80 Clubes</button>
        <button class="btn btn-sm" data-action="dismiss-legacy-banner" title="Ocultar aviso nesta sessão">✕</button>
      </div>
    </div>`;
}

/* ==========================================================================
   RENDERIZAÇÃO DAS 6 ABAS
   ========================================================================== */
function renderCentralTab(state) {
  const live = uiState.live;

  if (live && live.isMatchScreen && live.matchSession) {
    return renderInteractiveMatchScreen(state, live);
  }

  const totalDates = state.calendar.length;
  const seasonFinished = state.dateIndex >= totalDates;
  const defaultIdx = getDefaultCentralDateIndex(state);
  const viewIdx = getCentralViewDateIndex(state);
  const isViewingDefault = viewIdx === defaultIdx;

  const displayDate = live ? live.dateObj : state.calendar[viewIdx];
  const nextSimDate = seasonFinished ? null : state.calendar[state.dateIndex];
  const isViewedDatePlayed = !live && viewIdx < state.dateIndex;
  const isViewedDateNext = !live && !seasonFinished && viewIdx === state.dateIndex;
  const isViewedDateFuture = !live && !seasonFinished && viewIdx > state.dateIndex;

  const progressPct = Math.round((state.dateIndex / Math.max(1, totalDates)) * 100);

  let bannerTitle = '';
  let bannerSub = '';
  let bannerExtraClass = '';

  if (live) {
    bannerTitle = `${renderIcon('live', { size: 19 })} Data ${state.dateIndex + 1}/${totalDates} — ${live.dateObj.label}`;
    bannerSub = getDateDescription(state, live.dateObj);
  } else if (seasonFinished && isViewingDefault) {
    const standingsA = getSortedStandings(state.leagues[0], state.clubs);
    const champA = getClubById(state, standingsA[0].clubId);
    const champCup = getClubById(state, state.cup.championId);
    const champSC = getClubById(state, state.supercup.winnerId);
    bannerTitle = `${renderIcon('flag', { size: 19 })} Temporada ${state.year} Encerrada!`;
    bannerSub = `Série A: ${escapeHtml(champA.name)} • Copa: ${escapeHtml(champCup.name)} • Supercopa: ${escapeHtml(champSC.name)}`;
  } else if (isViewedDatePlayed) {
    bannerTitle = `${renderIcon('check', { size: 18 })} Data ${viewIdx + 1}/${totalDates} — ${displayDate.label} <span class="date-status-badge done">Encerrada</span>`;
    bannerSub = seasonFinished
      ? `Consultando resultados da temporada ${state.year}. Clique em Atual para retornar ao encerramento.`
      : `Próxima data a simular: Data ${state.dateIndex + 1}/${totalDates} (${nextSimDate.label}).`;
  } else if (isViewedDateNext) {
    bannerExtraClass = state.dateIndex > 0 ? 'preview-next' : '';
    const nextBadge = state.dateIndex > 0 ? ' <span class="date-status-badge next">Próxima</span>' : '';
    bannerTitle = `${renderIcon('stadium', { size: 19 })} Data ${viewIdx + 1}/${totalDates} — ${displayDate.label}${nextBadge}`;
    bannerSub = getDateDescription(state, displayDate);
  } else if (isViewedDateFuture) {
    bannerExtraClass = 'preview-future';
    bannerTitle = `${renderIcon('clock', { size: 18 })} Data ${viewIdx + 1}/${totalDates} — ${displayDate.label} <span class="date-status-badge future">Futura</span>`;
    bannerSub = `Consultando calendário futuro • Próxima data a simular: Data ${state.dateIndex + 1}/${totalDates} (${nextSimDate.label}).`;
  }

  const bannerDateNavHtml = live ? '' : renderCentralDateNavigator(viewIdx, totalDates, isViewingDefault, false);
  const cardDateNavHtml = live ? '' : renderCentralDateNavigator(viewIdx, totalDates, isViewingDefault, true);

  let liveBarHtml = '';
  if (live) {
    liveBarHtml = `
      <div class="live-bar">
        <div style="display:flex; align-items:center; gap:12px;">
          <span class="live-clock num" id="liveClockValue">${live.minute}'</span>
          <div>
            <strong>AO VIVO — ${live.dateObj.label}</strong>
            <div style="font-size:11.5px; opacity:0.85;">Acompanhe os placares da rodada em tempo real</div>
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn btn-sm" id="btnLivePause" data-action="live-toggle-pause">${renderPauseButtonInner(live)}</button>
          <button class="btn btn-sm" id="btnLiveSpeed" data-action="live-cycle-speed">${renderIcon('speed', { size: 16 })} Velocidade: ${live.speed}x</button>
          <button class="btn btn-sm btn-primary" data-action="live-skip">${renderIcon('fast-forward', { size: 16 })} Ir p/ Final</button>
        </div>
      </div>`;
  }

  let matchesCardTitle = `${renderIcon('goal', { size: 18 })} Jogos da Data`;
  let matchesSectionHtml = '';

  if (live) {
    matchesCardTitle = `${renderIcon('live', { size: 18 })} Jogos Ao Vivo`;
    if (live.dateObj.type === 'league') {
      matchesSectionHtml = `
        ${renderCentralLeagueSubtabs()}
        <div class="matches-list" id="liveMatchesList">
          ${renderLiveMatchesHtml(state)}
        </div>`;
    } else {
      matchesSectionHtml = `
        <div class="matches-list" id="liveMatchesList">
          ${renderLiveMatchesHtml(state)}
        </div>`;
    }
  } else if (displayDate.type === 'league') {
    matchesCardTitle = isViewedDatePlayed
      ? `${renderIcon('check', { size: 17 })} Resultados — ${displayDate.round + 1}ª Rodada`
      : isViewedDateNext
        ? `${renderIcon('stadium', { size: 18 })} Próximos Jogos — ${displayDate.round + 1}ª Rodada`
        : `${renderIcon('clock', { size: 17 })} Jogos Futuros — ${displayDate.round + 1}ª Rodada`;
    matchesSectionHtml = `
      ${renderCentralLeagueSubtabs()}
      ${renderLeagueRoundMatches(state, displayDate.round)}`;
  } else if (displayDate.type === 'cup') {
    const stage = state.cup.stages[displayDate.stage];
    const hasMatches = stage && Array.isArray(stage.matches) && stage.matches.length > 0;
    matchesCardTitle = isViewedDatePlayed
      ? `${renderIcon('check', { size: 17 })} Resultados — Copa (${stage.name})`
      : `${renderTrophyIcon('cup', 18)} Copa Nacional — ${stage.name}`;

    if (hasMatches) {
      matchesSectionHtml = `
        <div class="matches-list">
          ${stage.matches.map(m => renderMatchCard(state, m, { showDivTag: true })).join('')}
        </div>`;
    } else {
      matchesSectionHtml = `
        <div class="tbd-notice">
          <div class="tbd-notice-icon">${renderTrophyIcon('cup', 32)}</div>
          <div class="tbd-notice-title">Confrontos da fase "${stage.name}" ainda não definidos</div>
          <p class="tbd-notice-text">
            Os clubes e mandos de campo desta fase serão definidos automaticamente assim que a fase anterior da Copa Nacional for concluída. Você pode continuar avançando para consultar as próximas rodadas das ligas.
          </p>
          <button class="btn btn-sm" data-action="switch-tab" data-tab="cup">${renderIcon('bracket', { size: 16 })} Ver Chaveamento da Copa</button>
        </div>`;
    }
  } else if (displayDate.type === 'supercup') {
    const sc = state.supercup;
    const hasTeams = sc && sc.homeId != null && sc.awayId != null;
    matchesCardTitle = seasonFinished && isViewingDefault
      ? `${renderTrophyIcon('supercup', 18)} Último Jogo da Temporada`
      : isViewedDatePlayed
        ? `${renderIcon('check', { size: 17 })} Resultado — Supercopa Nacional`
        : `${renderTrophyIcon('supercup', 18)} Supercopa Nacional`;

    if (hasTeams) {
      matchesSectionHtml = `
        <div class="matches-list">
          ${renderMatchCard(state, sc, { showDivTag: true })}
        </div>
        ${seasonFinished && isViewingDefault ? `
          <div style="text-align:center; padding:14px 12px 4px;">
            <button class="btn btn-gold" data-action="open-season-summary">${renderTrophyIcon('supercup', 18)} Ver Resumo de ${state.year} e Avançar</button>
          </div>` : ''}`;
    } else {
      matchesSectionHtml = `
        <div class="tbd-notice">
          <div class="tbd-notice-icon">${renderTrophyIcon('supercup', 34)}</div>
          <div class="tbd-notice-title">Finalistas da Supercopa ${state.year} ainda não definidos</div>
          <p class="tbd-notice-text">
            A decisão única em campo neutro reunirá o Campeão da Série A e o Campeão da Copa Nacional (ou o Vice da Série A, caso o mesmo clube conquiste os dois títulos).
          </p>
          <button class="btn btn-sm" data-action="switch-tab" data-tab="cup">${renderIcon('bracket', { size: 16 })} Ver Copa &amp; Supercopa</button>
        </div>`;
    }
  }

  const totalDivs = state.leagues.length;
  const miniTableDiv = state.leagues[uiState.centralTableDiv] ? uiState.centralTableDiv : 0;
  const prevDivDisabled = miniTableDiv <= 0 ? 'disabled' : '';
  const nextDivDisabled = miniTableDiv >= totalDivs - 1 ? 'disabled' : '';

  const miniTableStepperHtml = `
    <div class="stepper-nav">
      <button class="btn stepper-btn" data-action="step-central-table-div" data-delta="-1" ${prevDivDisabled} title="Divisão anterior" aria-label="Divisão anterior">${CHEVRON_LEFT_SVG}</button>
      <span class="stepper-label stepper-label--div">${DIV_NAMES[miniTableDiv]}</span>
      <button class="btn stepper-btn" data-action="step-central-table-div" data-delta="1" ${nextDivDisabled} title="Próxima divisão" aria-label="Próxima divisão">${CHEVRON_RIGHT_SVG}</button>
    </div>`;

  const headlinesHtml = (state.headlines || []).slice(0, 6).map(h => {
    const text = typeof h === 'string' ? h : h.text;
    const tone = typeof h === 'string' ? '' : (h.tone || '');
    return `<div class="headline-item ${tone}">${renderTextWithIcons(text, 15)}</div>`;
  }).join('');

  return `
    ${renderLegacyUniverseBanner(state)}
    <div class="date-banner ${bannerExtraClass}">
      <div>
        <h2>${bannerTitle}</h2>
        <div style="font-size:12px; color:var(--text-muted); margin-top:3px;">${bannerSub}</div>
      </div>
      <div class="date-banner-right">
        ${bannerDateNavHtml}
        <div class="date-progress-wrap">
          <span style="font-size:11.5px; color:var(--text-muted); font-weight:700;" class="num">${progressPct}%</span>
          <div class="progress-bar"><div class="progress-fill" style="width:${progressPct}%"></div></div>
        </div>
      </div>
    </div>

    ${live ? liveBarHtml : renderFollowedClubNextMatchCard(state)}

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div class="card-title">${matchesCardTitle}</div>
          <div class="card-header-actions">
            ${cardDateNavHtml}
            <span style="font-size:12px; color:var(--text-muted);">Temporada ${state.year}</span>
          </div>
        </div>
        ${matchesSectionHtml}
      </div>

      <div style="display:flex; flex-direction:column; gap:16px;">
        ${renderGazetteCoverCard(state)}

        <div class="card">
          <div class="card-header">
            <div class="card-title">${renderIcon('table', { size: 18 })} Classificação${!isViewingDefault ? ' <span class="date-status-badge done">Atual</span>' : ''}</div>
            <div class="card-header-actions">
              ${miniTableStepperHtml}
              <button class="btn btn-sm" data-action="switch-tab" data-tab="tables">Completa</button>
            </div>
          </div>
          ${renderStandingsTable(state, miniTableDiv, true)}
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${renderIcon('megaphone', { size: 18 })} Plantão da Temporada</div>
          </div>
          <div class="headline-list">${headlinesHtml}</div>
        </div>
      </div>
    </div>`;
}

function renderTablesTab(state) {
  const league = state.leagues[uiState.tableDiv];
  const totalRounds = league.rounds.length;
  if (uiState.tableRound < 0 || uiState.tableRound >= totalRounds) {
    uiState.tableRound = getLatestPlayedRoundIndex(state, uiState.tableDiv);
  }

  const subtabs = DIV_NAMES.map((name, i) =>
    `<button class="subtab ${uiState.tableDiv === i ? 'active' : ''}" data-action="set-table-div" data-div="${i}">${name}</button>`
  ).join('');

  const roundMatches = league.rounds[uiState.tableRound] || [];
  const isPlayed = roundMatches.some(m => m.played);
  const prevDisabled = uiState.tableRound <= 0 ? 'disabled' : '';
  const nextDisabled = uiState.tableRound >= totalRounds - 1 ? 'disabled' : '';
  const statusDot = `<span class="stepper-done-dot ${isPlayed ? '' : 'pending'}" title="${isPlayed ? 'Rodada encerrada' : 'Rodada ainda não disputada'}"></span>`;

  return `
    <div class="subtabs">${subtabs}</div>
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('table', { size: 18 })} Classificação — ${league.name} (${state.year})</div>
          <span style="font-size:12px; color:var(--text-muted);">Turno e Returno (${totalRounds} rodadas • ${league.clubIds.length} clubes)</span>
        </div>
        ${renderStandingsTable(state, uiState.tableDiv, false)}
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('clock', { size: 18 })} Jogos por Rodada</div>
          <div class="stepper-nav">
            <button class="btn stepper-btn" data-action="step-table-round" data-delta="-1" ${prevDisabled} title="Rodada anterior (←)" aria-label="Rodada anterior">${CHEVRON_LEFT_SVG}</button>
            <span class="stepper-label stepper-label--round num">${statusDot}${uiState.tableRound + 1}ª Rodada</span>
            <button class="btn stepper-btn" data-action="step-table-round" data-delta="1" ${nextDisabled} title="Próxima rodada (→)" aria-label="Próxima rodada">${CHEVRON_RIGHT_SVG}</button>
          </div>
        </div>
        <div class="matches-list">
          ${roundMatches.map(m => renderMatchCard(state, m)).join('')}
        </div>
      </div>
    </div>`;
}

/* ==========================================================================
   ABA COPA & SUPERCOPA
   ========================================================================== */
function renderBracketColumns(state, stagesList) {
  return stagesList.map(stage => {
    const tiesHtml = stage.matches.length === 0
      ? '<div style="text-align:center; color:var(--text-dim); font-size:12px; padding:18px 8px;">Aguardando fase anterior</div>'
      : stage.matches.map(m => {
          const cH = getClubById(state, m.homeId);
          const cA = getClubById(state, m.awayId);
          if (!cH || !cA) return '';
          const isFollowed = state.followedClubId === cH.id || state.followedClubId === cA.id;
          const winH = m.played && m.winnerId === cH.id;
          const winA = m.played && m.winnerId === cA.id;

          return `
            <div class="bracket-tie ${isFollowed ? 'followed-match' : ''}">
              <div class="bracket-team ${winH ? 'winner' : ''}">
                <div class="bracket-team-left clickable" data-action="open-club-modal" data-club-id="${cH.id}" title="${escapeHtml(cH.name)} (${escapeHtml(cH.abbr)})">
                  ${renderCrest(cH, 18)}
                  ${renderResponsiveClubName(cH, 'bracket-team-name')}
                </div>
                <span class="num" style="font-weight:800;">
                  ${m.played ? m.hg : '–'}${m.ph != null ? ` <small class="pen-tag">(${m.ph})</small>` : ''}
                </span>
              </div>
              <div class="bracket-team ${winA ? 'winner' : ''}">
                <div class="bracket-team-left clickable" data-action="open-club-modal" data-club-id="${cA.id}" title="${escapeHtml(cA.name)} (${escapeHtml(cA.abbr)})">
                  ${renderCrest(cA, 18)}
                  ${renderResponsiveClubName(cA, 'bracket-team-name')}
                </div>
                <span class="num" style="font-weight:800;">
                  ${m.played ? m.ag : '–'}${m.pa != null ? ` <small class="pen-tag">(${m.pa})</small>` : ''}
                </span>
              </div>
            </div>`;
        }).join('');

    return `
      <div>
        <div class="bracket-col-title">${stage.name}</div>
        <div class="bracket-matches">${tiesHtml}</div>
      </div>`;
  }).join('');
}

function renderCupPrelimMatchesHtml(state) {
  const sIdx = Math.max(0, Math.min(2, uiState.cupPrelimStage));
  const stage = state.cup.stages[sIdx];
  if (!stage || stage.matches.length === 0) {
    return `
      <div class="tbd-notice">
        <div class="tbd-notice-icon">${renderTrophyIcon('cup', 32)}</div>
        <div class="tbd-notice-title">Confrontos da ${stage ? stage.name : 'Fase'} ainda não definidos</div>
        <p class="tbd-notice-text">
          Os duelos desta fase serão gerados automaticamente após a conclusão da fase anterior da Copa Nacional.
        </p>
      </div>`;
  }

  const q = uiState.cupSearch.trim().toLowerCase();
  const filtered = stage.matches.filter(m => {
    if (!q) return true;
    const cH = getClubById(state, m.homeId);
    const cA = getClubById(state, m.awayId);
    return (
      (cH && (cH.name.toLowerCase().includes(q) || cH.abbr.toLowerCase().includes(q))) ||
      (cA && (cA.name.toLowerCase().includes(q) || cA.abbr.toLowerCase().includes(q)))
    );
  });

  if (filtered.length === 0) {
    return '<div style="text-align:center; color:var(--text-muted); padding:20px;">Nenhum confronto encontrado para esta busca.</div>';
  }

  return `
    <div class="cup-prelim-grid">
      ${filtered.map(m => renderMatchCard(state, m, { showDivTag: true })).join('')}
    </div>`;
}

export function updateCupPrelimView(state) {
  const container = document.getElementById('cupPrelimMatchesContainer');
  if (container) {
    container.innerHTML = renderCupPrelimMatchesHtml(state);
  }
}

function renderCupTab(state) {
  const sc = state.supercup;
  const scH = sc.homeId != null ? getClubById(state, sc.homeId) : null;
  const scA = sc.awayId != null ? getClubById(state, sc.awayId) : null;
  const cupFormat = getCupFormat(state);

  const supercupHtml = `
    <div class="supercup-hero">
      <h3 style="display:inline-flex; align-items:center; gap:8px;">${renderTrophyIcon('supercup', 22)} Supercopa Nacional ${state.year}</h3>
      <div style="font-size:12px; color:var(--text-muted);">Campo Neutro • Campeão da Série A vs. Campeão da Copa Nacional</div>
      ${scH && scA ? `
        <div class="supercup-match">
          <div class="supercup-team clickable" data-action="open-club-modal" data-club-id="${scH.id}">
            ${renderCrest(scH, 42)}
            <strong>${escapeHtml(scH.name)}</strong>
            <span style="font-size:11px; color:var(--text-muted);">${sc.homeLabel}</span>
          </div>
          <div class="supercup-score num">
            ${sc.played ? `${sc.hg} x ${sc.ag}` : 'VS'}
            ${sc.played && sc.ph != null && sc.pa != null ? `<div class="pen-tag">Pênaltis: ${sc.ph} x ${sc.pa}</div>` : ''}
          </div>
          <div class="supercup-team clickable" data-action="open-club-modal" data-club-id="${scA.id}">
            ${renderCrest(scA, 42)}
            <strong>${escapeHtml(scA.name)}</strong>
            <span style="font-size:11px; color:var(--text-muted);">${sc.awayLabel}</span>
          </div>
        </div>` : `<p style="margin-top:10px; color:var(--text-muted);">Os finalistas serão definidos após a rodada final da Série A e a Final da Copa.</p>`}
    </div>`;

  if (cupFormat.mode !== '80-7') {
    return `
      ${supercupHtml}
      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderTrophyIcon('cup', 18)} Chaveamento da Copa Nacional (${state.year})</div>
          <div class="card-header-actions">
            <span style="font-size:12px; color:var(--text-muted);">Jogo único • Mando da divisão superior / Ranking</span>
            <button class="btn btn-manual-ctx" data-action="open-manual" data-topic="cup" title="Abrir regras da Copa no Manual">${renderIcon('manual', { size: 15 })} Regras</button>
          </div>
        </div>
        <div class="bracket-scroll">
          <div class="bracket-grid">${renderBracketColumns(state, state.cup.stages)}</div>
        </div>
      </div>`;
  }

  const hasFinalBracket = state.cup.stages[3] && state.cup.stages[3].matches.length > 0;
  const activeView = uiState.cupView || (hasFinalBracket ? 'final' : 'prelim');
  const prelimIdx = Math.max(0, Math.min(2, uiState.cupPrelimStage));

  const prelimNotes = [
    '1ª Fase (64 clubes → 32 jogos): 4 recém-promovidos à Série A + 60 clubes das Séries B, C e D. Divisão superior (ou melhor Ranking na mesma série) joga em casa.',
    '2ª Fase (32 clubes → 16 jogos): os 32 vencedores da 1ª Fase. Divisão superior (ou melhor Ranking na mesma série) joga em casa.',
    '3ª Fase (32 clubes → 16 jogos): entram os 16 remanescentes da Série A do ano anterior — todos os 16 jogam em casa contra os classificados da 2ª Fase.'
  ];

  const viewSwitchHtml = `
    <div class="subtabs" style="margin-bottom:12px;">
      <button class="subtab ${activeView === 'prelim' ? 'active' : ''}" data-action="set-cup-view" data-view="prelim">${renderIcon('tactic-ofensivo', { size: 16 })} Fases Preliminares (1ª a 3ª)</button>
      <button class="subtab ${activeView === 'final' ? 'active' : ''}" data-action="set-cup-view" data-view="final">${renderIcon('bracket', { size: 16 })} Fase Final (Oitavas → Final)</button>
    </div>`;

  let cupBodyHtml = '';
  if (activeView === 'prelim') {
    const stagePills = [0, 1, 2].map(idx => {
      const st = state.cup.stages[idx];
      const countTxt = idx === 0 ? '32 jogos' : '16 jogos';
      const done = st && st.matches.length > 0 && st.matches.every(m => m.played);
      return `
        <button class="subtab ${prelimIdx === idx ? 'active' : ''}" data-action="set-cup-prelim-stage" data-stage="${idx}">
          ${done ? `${renderIcon('check', { size: 14 })} ` : ''}${st.name} (${countTxt})
        </button>`;
    }).join('');

    cupBodyHtml = `
      <div class="search-toolbar">
        <div class="subtabs" style="margin-bottom:0;">${stagePills}</div>
        <input
          type="search"
          id="cupSearchInput"
          class="search-input"
          value="${escapeHtml(uiState.cupSearch)}"
          placeholder="Buscar clube na fase..."
        />
      </div>
      <div class="cup-stage-note">${prelimNotes[prelimIdx]}</div>
      <div id="cupPrelimMatchesContainer">
        ${renderCupPrelimMatchesHtml(state)}
      </div>`;
  } else {
    cupBodyHtml = `
      <div class="cup-stage-note">
        Oitavas, Quartas e Semifinais em jogo único com mando do clube de divisão superior (ou melhor Ranking Nacional na mesma série). Grande Final em campo neutro.
      </div>
      <div class="bracket-scroll">
        <div class="bracket-grid-4">${renderBracketColumns(state, state.cup.stages.slice(3))}</div>
      </div>`;
  }

  return `
    ${supercupHtml}
    <div class="card">
      <div class="card-header">
        <div class="card-title">${renderTrophyIcon('cup', 18)} Copa Nacional — 80 Clubes (${state.year})</div>
        <div class="card-header-actions">
          <span style="font-size:12px; color:var(--text-muted);">7 fases • Jogo único eliminatório</span>
          <button class="btn btn-manual-ctx" data-action="open-manual" data-topic="cup" title="Ler regras completas da Copa e Supercopa">${renderIcon('manual', { size: 15 })} Regras</button>
        </div>
      </div>
      ${viewSwitchHtml}
      ${cupBodyHtml}
    </div>`;
}

/* ==========================================================================
   ABA GRÁFICOS & ANÁLISES (FILTROS PARA 20 CLUBES)
   ========================================================================== */
function renderChartsTab(state) {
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
        ${filterBarHtml}
        ${customChipsHtml}
        <div class="chart-box">
          ${renderPositionEvolutionChart(state, uiState.chartDiv, {
            filter: isLargeLeague ? uiState.chartFilter : 'all',
            selectedClubIds: uiState.chartSelectedIds
          })}
        </div>
      </div>

      <div class="grid-equal">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${renderIcon('ranking', { size: 18 })} Top 12 — Ranking Nacional</div>
          </div>
          <div class="chart-box">${renderRankingBarChart(state)}</div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${renderTrophyIcon('supercup', 18)} Quadro Geral de Títulos</div>
          </div>
          <div class="chart-box">${renderTitlesStackedChart(state)}</div>
        </div>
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
   ABA RANKING & TABELA HISTÓRICA
   ========================================================================== */
function matchesClubFilter(club, query, divFilter) {
  if (divFilter !== 'all' && String(club.div) !== divFilter) return false;
  if (!query) return true;
  return (
    club.name.toLowerCase().includes(query) ||
    club.abbr.toLowerCase().includes(query) ||
    (club.city && club.city.toLowerCase().includes(query))
  );
}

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
            <div class="club-cell clickable" data-action="open-club-modal" data-club-id="${c.id}">
              ${renderCrest(c, 22)}
              <span class="club-link">${escapeHtml(c.name)}</span>
            </div>
          </td>
          <td><span class="div-badge div-${c.div}">${DIV_NAMES[c.div]}</span></td>
          <td class="num"><strong>${c.rankPoints}</strong></td>
          <td class="num">${c.str}</td>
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
          <div class="club-cell clickable" data-action="open-club-modal" data-club-id="${c.id}">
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

export function updateRankingTableView(state) {
  const tbody = document.getElementById('rankingTableBody');
  if (tbody) {
    tbody.innerHTML = renderRankingTableBodyHtml(state);
  }
}

function renderRankingTab(state) {
  const modes = [
    { key: 'national', icon: 'ranking', label: 'Ranking Nacional' },
    { key: 'allTime', icon: 'table', label: 'Tabela Histórica Geral' },
    { key: 'serieA', icon: 'trophy-a', label: 'Histórica da Série A' },
    { key: 'cup', icon: 'trophy-cup', label: 'Histórica da Copa' }
  ];

  const subtabs = modes.map(m =>
    `<button class="subtab ${uiState.rankingMode === m.key ? 'active' : ''}" data-action="set-ranking-mode" data-mode="${m.key}">${renderIcon(m.icon, { size: 16 })} ${m.label}</button>`
  ).join('');

  const divFilterPills = [
    { key: 'all', label: `Todas (${state.clubs.length})` },
    ...DIV_SHORT.map((s, i) => ({ key: String(i), label: `Série ${s}` }))
  ].map(f => `
    <button class="subtab ${uiState.rankingDivFilter === f.key ? 'active' : ''}" data-action="set-ranking-div" data-div="${f.key}">
      ${f.label}
    </button>`).join('');

  const toolbarHtml = `
    <div class="search-toolbar">
      <div class="subtabs" style="margin-bottom:0;">${divFilterPills}</div>
      <input
        type="search"
        id="rankingSearchInput"
        class="search-input"
        value="${escapeHtml(uiState.rankingSearch)}"
        placeholder="Buscar clube, sigla ou cidade..."
      />
    </div>`;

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

function renderHistoryTab(state) {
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
          ? `<div class="club-cell clickable" data-action="open-club-modal" data-club-id="${c.id}" title="${escapeHtml(c.name)}">${renderCrest(c, 18)}<span class="club-link">${escapeHtml(c.abbr)}</span></div>`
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
   MODAIS BASE, MANUAL E PERFIL DO CLUBE
   ========================================================================== */
export function openModal(html, options = {}) {
  destroyCelebrationController();
  const backdrop = document.getElementById('modalBackdrop');
  const box = document.getElementById('modalBox');
  if (!backdrop || !box) return;
  uiState.modalLocked = Boolean(options.locked);
  box.classList.toggle('modal-wide', Boolean(options.wide));
  box.classList.toggle('modal-gazette', Boolean(options.gazette));
  box.innerHTML = html;
  backdrop.classList.remove('hidden');
}

export function closeModal() {
  destroyCelebrationController();
  uiState.modalLocked = false;
  const backdrop = document.getElementById('modalBackdrop');
  const box = document.getElementById('modalBox');
  if (box) {
    box.classList.remove('modal-wide');
    box.classList.remove('modal-gazette');
  }
  if (backdrop) backdrop.classList.add('hidden');
}

export function openManualModal(topicId = 'overview') {
  openModal(renderManualModalHtml(topicId), { wide: true });
}

export function openCareerEventModal(state) {
  const html = renderCareerEventModalHtml(state);
  if (html) openModal(html, { locked: true });
}

export function openBoardHearingModal(state) {
  const html = renderBoardHearingModalHtml(state);
  if (html) openModal(html, { locked: true });
}

export function openFiredModal(state) {
  const html = renderFiredModalHtml(state);
  if (html) openModal(html, { wide: true, locked: true });
}

export function openClubTransferModal(state, targetClubId) {
  const html = renderClubTransferModalHtml(state, targetClubId);
  if (html) openModal(html);
}

export function openClubModal(state, clubId) {
  const club = getClubById(state, clubId);
  if (!club) return;

  const ranking = getNationalRanking(state);
  const rankPos = ranking.findIndex(c => c.id === club.id) + 1;
  const isFollowed = state.followedClubId === club.id;
  const histRows = [...club.seasonHistory].reverse().slice(0, 12).map(h => `
    <tr>
      <td class="num"><strong>${h.year}</strong></td>
      <td><span class="div-badge div-${h.div}">${DIV_NAMES[h.div]}</span></td>
      <td class="num">${h.pos}º</td>
      <td class="num">${h.pts}</td>
      <td class="num">${h.str}</td>
      <td>${escapeHtml(h.cup)}</td>
    </tr>`).join('');

  openModal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:12px;">
        ${renderCrest(club, 46)}
        <div>
          <h2 style="font-size:20px; font-weight:800;">${escapeHtml(club.name)}</h2>
          <div style="font-size:12.5px; color:var(--text-muted);">
            ${escapeHtml(club.city)} • <span class="div-badge div-${club.div}">${DIV_NAMES[club.div]}</span> • Força <strong>${club.str}</strong> • Ranking <strong>#${rankPos}</strong>
          </div>
        </div>
      </div>
      <button class="modal-close" data-action="close-modal">✕</button>
    </div>

    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px; align-items:center; justify-content:space-between;">
      <div style="display:flex; flex-wrap:wrap; gap:6px;">
        <span class="trophy-pill">${renderTrophyIcon('serieA', 16)} Série A: ${club.titles.serieA}</span>
        <span class="trophy-pill">${renderTrophyIcon('cup', 16)} Copa: ${club.titles.cup}</span>
        <span class="trophy-pill">${renderTrophyIcon('supercup', 16)} Supercopa: ${club.titles.supercup}</span>
        <span class="trophy-pill">${renderTrophyIcon('serieB', 16)} Série B: ${club.titles.serieB}</span>
        <span class="trophy-pill">${renderTrophyIcon('serieC', 16)} Série C: ${club.titles.serieC}</span>
        <span class="trophy-pill">${renderTrophyIcon('serieD', 16)} Série D: ${club.titles.serieD}</span>
      </div>
      ${isFollowed
        ? `<button class="btn" data-action="open-club-selector">${renderIcon('swap', { size: 16 })} Trocar de Clube</button>`
        : `<button class="btn btn-primary" data-action="follow-club" data-club-id="${club.id}">${renderIcon('star-full', { size: 16 })} Comandar Clube</button>`}
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Ano</th>
            <th>Divisão</th>
            <th>Posição</th>
            <th>Pts</th>
            <th>Força</th>
            <th>Copa Nacional</th>
          </tr>
        </thead>
        <tbody>
          ${histRows || '<tr><td colspan="6" style="color:var(--text-muted); padding:16px;">Nenhuma temporada finalizada ainda.</td></tr>'}
        </tbody>
      </table>
    </div>
  `);
}

/* ==========================================================================
   TELA CLÁSSICA DE SELEÇÃO DE CLUBE (GRADE DE ESCUDOS + DOSSIÊ NO HOVER)
   ========================================================================== */
function getClubDossierProfile(state, club) {
  const sameDiv = state.clubs
    .filter(c => c.div === club.div)
    .sort((a, b) => b.str - a.str || a.id - b.id);
  const divRank = sameDiv.findIndex(c => c.id === club.id) + 1;
  const totalInDiv = Math.max(1, sameDiv.length);
  const relPos = divRank / totalInDiv;

  let expectationHtml = `${renderIcon('tactic-equilibrado', { size: 15 })} Meio de Tabela`;
  if (club.div === 0) {
    if (relPos <= 0.25) expectationHtml = `${renderTrophyIcon('serieA', 15)} Favorito ao Título`;
    else if (relPos <= 0.55) expectationHtml = `${renderIcon('tactic-ofensivo', { size: 15 })} Parte de Cima`;
    else if (relPos <= 0.80) expectationHtml = `${renderIcon('tactic-retranca', { size: 15 })} Permanência na Elite`;
    else expectationHtml = `${renderIcon('tactic-allout', { size: 15 })} Luta contra o Z4`;
  } else {
    if (relPos <= 0.25) expectationHtml = `${renderIcon('upload', { size: 15 })} Favorito ao Acesso (G4)`;
    else if (relPos <= 0.55) expectationHtml = `${renderIcon('chart', { size: 15 })} Briga pelo Acesso`;
    else if (relPos <= 0.80 || club.div === 3) expectationHtml = club.div === 3
      ? `${renderIcon('spark', { size: 15 })} Projeto de Escalada`
      : `${renderIcon('tactic-equilibrado', { size: 15 })} Meio de Tabela`;
    else expectationHtml = `${renderIcon('tactic-allout', { size: 15 })} Luta contra o Z4`;
  }

  let difficultyCount = 3;
  if (club.div === 0) {
    difficultyCount = relPos <= 0.25 ? 1 : relPos <= 0.60 ? 2 : 3;
  } else if (club.div === 1) {
    difficultyCount = relPos <= 0.30 ? 2 : relPos <= 0.75 ? 3 : 4;
  } else if (club.div === 2) {
    difficultyCount = relPos <= 0.35 ? 3 : 4;
  } else {
    difficultyCount = relPos <= 0.35 ? 4 : 5;
  }
  const difficultyLabels = ['', 'Muito Acessível', 'Equilibrado', 'Moderado', 'Difícil', 'Lendário'];

  const ranking = getNationalRanking(state);
  const rankPos = ranking.findIndex(c => c.id === club.id) + 1;

  const cupFormat = getCupFormat(state);
  const seeded = new Set(state.cup?.seededSerieAIds || state.cupQualification?.serieASeededIds || []);
  const cupEntry = cupFormat.mode === '80-7'
    ? (seeded.has(club.id) ? '3ª Fase (entra em casa)' : '1ª Fase (mata-mata inicial)')
    : '16-avos de Final';

  const totalTitles =
    (club.titles?.serieA || 0) +
    (club.titles?.serieB || 0) +
    (club.titles?.serieC || 0) +
    (club.titles?.serieD || 0) +
    (club.titles?.cup || 0) +
    (club.titles?.supercup || 0);

  return {
    divRank,
    totalInDiv,
    rankPos,
    expectationHtml,
    difficultyStarsHtml: renderStars(difficultyCount, 5, 14),
    difficultyLabel: difficultyLabels[difficultyCount],
    cupEntry,
    totalTitles,
    strPct: Math.max(8, Math.min(100, Math.round(((club.str - 44) / (92 - 44)) * 100)))
  };
}

function getFilteredPickerClubs(state) {
  const q = uiState.selectorSearch.trim().toLowerCase();
  const divF = uiState.selectorDivFilter;
  const activeDivFilter = q ? 'all' : divF;

  return state.clubs
    .filter(c => matchesClubFilter(c, q, activeDivFilter))
    .sort((a, b) => (a.div !== b.div ? a.div - b.div : b.str - a.str || a.name.localeCompare(b.name, 'pt-BR')));
}

function renderClubDossierHtml(state, displayClubId) {
  const displayClub = getClubById(state, displayClubId) || state.clubs[0];
  if (!displayClub) return '';

  const selectedClub = getClubById(state, uiState.selectorSelectedId) || displayClub;
  const isHoverPreview = uiState.selectorHoverId != null && uiState.selectorHoverId !== selectedClub.id;

  const info = getClubDossierProfile(state, displayClub);
  const hasCustomSvg = Boolean(displayClub.crest && displayClub.crest.customSvg);
  const confirmBtnHtml = uiState.selectorIsInitial
    ? `${renderIcon('goal', { size: 17 })} Começar com ${escapeHtml(selectedClub.name)}`
    : `${renderIcon('star-full', { size: 17 })} Comandar ${escapeHtml(selectedClub.name)}`;
  const statusPill = isHoverPreview
    ? `<span class="dossier-status-pill preview">${renderIcon('search', { size: 13 })} Prévia (clique no escudo para selecionar)</span>`
    : `<span class="dossier-status-pill selected">${renderIcon('check', { size: 13 })} Clube Selecionado</span>`;

  return `
    <div class="dossier-hero">
      ${statusPill}
      ${renderCrest(displayClub, 82)}
      <div class="dossier-club-name">${escapeHtml(displayClub.name)}</div>
      <div class="dossier-club-sub">
        <span class="div-badge div-${displayClub.div}">${DIV_NAMES[displayClub.div]}</span>
        <span>${escapeHtml(displayClub.abbr)}</span>
        <span>•</span>
        <span>${escapeHtml(displayClub.city)}</span>
      </div>
      ${hasCustomSvg ? `<span class="dossier-svg-pill">${renderIcon('svg-file', { size: 13 })} Escudo SVG Próprio</span>` : ''}
    </div>

    <div class="dossier-str-box">
      <div class="dossier-str-header">
        <span style="color:var(--text-muted); font-weight:700;">Força do Elenco</span>
        <strong class="num" style="font-size:15px;">${displayClub.str} / 92</strong>
      </div>
      <div class="dossier-str-bar">
        <div class="dossier-str-fill" style="width:${info.strPct}%;"></div>
      </div>
    </div>

    <div class="dossier-stats-grid">
      <div class="dossier-stat">
        <span class="dossier-stat-label">Ranking Nacional</span>
        <span class="dossier-stat-value num">#${info.rankPos} de ${state.clubs.length}</span>
      </div>
      <div class="dossier-stat">
        <span class="dossier-stat-label">Força na Série</span>
        <span class="dossier-stat-value num">${info.divRank}º de ${info.totalInDiv}</span>
      </div>
      <div class="dossier-stat span-2">
        <span class="dossier-stat-label">Expectativa na Temporada</span>
        <span class="dossier-stat-value">${info.expectationHtml}</span>
      </div>
      <div class="dossier-stat span-2">
        <span class="dossier-stat-label">Dificuldade do Desafio</span>
        <span class="dossier-stat-value">${info.difficultyStarsHtml} <span style="font-weight:600; color:var(--text-muted);">(${info.difficultyLabel})</span></span>
      </div>
      <div class="dossier-stat span-2">
        <span class="dossier-stat-label">Copa Nacional</span>
        <span class="dossier-stat-value">${info.cupEntry}</span>
      </div>
      ${info.totalTitles > 0 ? `
        <div class="dossier-stat span-2">
          <span class="dossier-stat-label">Títulos no Save</span>
          <span class="dossier-stat-value" style="display:flex; flex-wrap:wrap; align-items:center; gap:7px;">
            <span>${renderTrophyIcon('serieA', 13)} ${displayClub.titles.serieA}</span>
            <span>${renderTrophyIcon('cup', 13)} ${displayClub.titles.cup}</span>
            <span>${renderTrophyIcon('supercup', 13)} ${displayClub.titles.supercup}</span>
            <span>${renderTrophyIcon('serieB', 13)} ${displayClub.titles.serieB}</span>
            <span>${renderTrophyIcon('serieC', 13)} ${displayClub.titles.serieC}</span>
            <span>${renderTrophyIcon('serieD', 13)} ${displayClub.titles.serieD}</span>
          </span>
        </div>` : ''}
    </div>

    <div class="dossier-actions">
      <button class="btn btn-primary" style="width:100%; padding:10px 14px; font-size:13.5px;" data-action="follow-club" data-club-id="${selectedClub.id}">
        ${confirmBtnHtml}
      </button>
      <div class="dossier-hint">1 clique fixa o clube • 2 cliques começa direto</div>
    </div>
  `;
}

function renderClubPickerGridHtml(state) {
  const clubs = getFilteredPickerClubs(state);
  if (clubs.length === 0) {
    return '<div style="grid-column:1/-1; color:var(--text-muted); text-align:center; padding:26px;">Nenhum clube encontrado para esta busca.</div>';
  }

  const selectedId = uiState.selectorSelectedId;
  const hoveredId = uiState.selectorHoverId;
  const showingAll = uiState.selectorDivFilter === 'all' || uiState.selectorSearch.trim().length > 0;

  return clubs.map(c => {
    const isSelected = c.id === selectedId;
    const isHovered = hoveredId != null && c.id === hoveredId && !isSelected;
    const isCurrent = state.followedClubId === c.id;
    const hasCustomSvg = Boolean(c.crest && c.crest.customSvg);
    const badgeHtml = hasCustomSvg
      ? '<span class="club-crest-tile-badge svg-tag" title="Escudo SVG Próprio">SVG</span>'
      : showingAll
        ? `<span class="club-crest-tile-badge">${DIV_SHORT[c.div]}</span>`
        : '';

    return `
      <button
        type="button"
        class="club-crest-tile ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''} ${isCurrent ? 'is-current' : ''}"
        data-action="select-picker-club"
        data-hover-club="${c.id}"
        data-club-id="${c.id}"
        title="${escapeHtml(c.name)} (${escapeHtml(c.city)}) • Força ${c.str}"
      >
        ${badgeHtml}
        ${renderCrest(c, 42)}
        <span class="club-crest-tile-abbr">${escapeHtml(c.abbr)}</span>
        <span class="club-crest-tile-name">${escapeHtml(c.name)}</span>
      </button>`;
  }).join('');
}

function syncPickerTileStates() {
  document.querySelectorAll('#clubSelectorGrid .club-crest-tile').forEach(tile => {
    const tid = Number(tile.dataset.clubId);
    const isSel = tid === uiState.selectorSelectedId;
    const isHov = uiState.selectorHoverId != null && tid === uiState.selectorHoverId && !isSel;
    tile.classList.toggle('is-selected', isSel);
    tile.classList.toggle('is-hovered', isHov);
  });
}

export function selectClubInPicker(state, clubId) {
  const numId = Number(clubId);
  if (Number.isNaN(numId)) return;
  const club = getClubById(state, numId);
  if (!club) return;

  uiState.selectorSelectedId = numId;
  uiState.selectorHoverId = null;

  const dossierEl = document.getElementById('clubSelectorDossier');
  if (dossierEl) {
    dossierEl.innerHTML = renderClubDossierHtml(state, numId);
  }
  syncPickerTileStates();
}

export function hoverClubInPicker(state, clubId) {
  const numId = Number(clubId);
  if (Number.isNaN(numId) || uiState.selectorHoverId === numId) return;
  const club = getClubById(state, numId);
  if (!club) return;

  uiState.selectorHoverId = numId;

  const dossierEl = document.getElementById('clubSelectorDossier');
  if (dossierEl) {
    dossierEl.innerHTML = renderClubDossierHtml(state, numId);
  }
  syncPickerTileStates();
}

export function clearClubPickerHover(state) {
  if (uiState.selectorHoverId === null) return;
  uiState.selectorHoverId = null;

  const dossierEl = document.getElementById('clubSelectorDossier');
  if (dossierEl && uiState.selectorSelectedId != null) {
    dossierEl.innerHTML = renderClubDossierHtml(state, uiState.selectorSelectedId);
  }
  syncPickerTileStates();
}

export function updateClubSelectorView(state) {
  uiState.selectorHoverId = null;

  const gridEl = document.getElementById('clubSelectorGrid');
  if (gridEl) {
    gridEl.innerHTML = renderClubPickerGridHtml(state);
  }

  const dossierEl = document.getElementById('clubSelectorDossier');
  if (dossierEl && uiState.selectorSelectedId != null) {
    dossierEl.innerHTML = renderClubDossierHtml(state, uiState.selectorSelectedId);
  }
}

export function openClubSelectorModal(state, options = {}) {
  const isInitial = Boolean(options.isInitialSetup);
  uiState.selectorIsInitial = isInitial;
  uiState.selectorSearch = '';
  uiState.selectorHoverId = null;

  const preferredClub =
    (options.highlightClubId != null ? getClubById(state, Number(options.highlightClubId)) : null) ||
    (state.followedClubId != null ? getClubById(state, state.followedClubId) : null) ||
    state.clubs.find(c => c.div === 0) ||
    state.clubs[0];

  if (preferredClub) {
    uiState.selectorDivFilter = String(preferredClub.div);
    uiState.selectorSelectedId = preferredClub.id;
  } else {
    uiState.selectorDivFilter = '0';
    uiState.selectorSelectedId = 0;
  }

  const divPills = [
    ...DIV_NAMES.map((name, i) => ({ key: String(i), label: name })),
    { key: 'all', label: `Todos (${state.clubs.length})` }
  ].map(f => `
    <button type="button" class="subtab ${uiState.selectorDivFilter === f.key ? 'active' : ''}" data-action="set-selector-div" data-div="${f.key}">
      ${f.label}
    </button>`).join('');

  const headerTitle = isInitial
    ? `${renderIcon('goal', { size: 18 })} Escolha seu Clube — Temporada ${state.year}`
    : `${renderIcon('star-full', { size: 18 })} Trocar de Clube`;
  const headerSub = isInitial
    ? 'Passe o mouse para ver detalhes, clique 1× para fixar seu clube e confirme no botão (ou 2× para começar direto).'
    : 'Passe o mouse para comparar, clique 1× para selecionar ou 2× para assumir o comando direto.';

  openModal(`
    <div class="modal-header">
      <div>
        <h3>${headerTitle}</h3>
        <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${headerSub}</div>
      </div>
      <div class="modal-header-actions">
        <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="overview" title="Abrir guia no Manual">${renderIcon('manual', { size: 16 })}</button>
        ${isInitial ? '' : '<button type="button" class="modal-close" data-action="close-modal">✕</button>'}
      </div>
    </div>

    <div class="club-picker-toolbar">
      <div class="subtabs" id="clubSelectorDivTabs" style="margin-bottom:0;">${divPills}</div>
      <input
        type="search"
        id="clubSelectorSearch"
        class="search-input"
        value=""
        placeholder="Buscar clube, sigla ou cidade..."
      />
    </div>

    <div class="club-picker-layout">
      <div class="club-picker-grid" id="clubSelectorGrid">
        ${renderClubPickerGridHtml(state)}
      </div>
      <aside class="club-dossier" id="clubSelectorDossier">
        ${renderClubDossierHtml(state, uiState.selectorSelectedId)}
      </aside>
    </div>
  `, { wide: true });
}

/* ==========================================================================
   MODAL DE CONFIGURAÇÕES EXPANDIDO (COM VISOR PIXEL-ART)
   ========================================================================== */
export function openSettingsModal(state) {
  const prefs = getPrefs();
  const stats = getStateStorageStats(state);
  const legacy = isLegacyUniverse(state);
  const meterColor = stats.pctOf5MB > 75 ? 'var(--red)' : stats.pctOf5MB > 45 ? 'var(--gold)' : 'var(--pitch)';

  const themeCardsHtml = [
    { id: 'light', icon: 'sun', title: 'Dia de Jogo', desc: 'Visual claro limpo com molduras sólidas 16-bit (padrão).' },
    { id: 'dark', icon: 'moon', title: 'Estádio Noturno', desc: 'Contraste arcade escuro de refletores.' }
  ].map(t => `
    <button
      type="button"
      class="settings-choice-card ${prefs.theme === t.id ? 'active' : ''}"
      data-action="set-pref"
      data-pref-key="theme"
      data-pref-val="${t.id}"
    >
      <span class="settings-choice-title">${renderIcon(t.icon, { size: 20 })} ${t.title}</span>
      <span class="settings-choice-desc">${t.desc}</span>
    </button>`).join('');

  const fontCardsHtml = Object.values(FONT_MODES).map(f => `
    <button
      type="button"
      class="settings-choice-card ${prefs.fontMode === f.id ? 'active' : ''}"
      data-action="set-pref"
      data-pref-key="fontMode"
      data-pref-val="${f.id}"
    >
      <span class="settings-choice-title">${renderIcon('font', { size: 20 })} ${escapeHtml(f.name)}</span>
      <span class="settings-choice-desc">${escapeHtml(f.desc)}</span>
    </button>`).join('');

  const crestCardsHtml = Object.values(CREST_STYLES).map(cs => `
    <button
      type="button"
      class="settings-choice-card ${prefs.crestStyle === cs.id ? 'active' : ''}"
      data-action="set-pref"
      data-pref-key="crestStyle"
      data-pref-val="${cs.id}"
    >
      <span class="settings-choice-title">${renderIcon('shield', { size: 20 })} ${escapeHtml(cs.name)}</span>
      <span class="settings-choice-desc">${escapeHtml(cs.desc)}</span>
    </button>`).join('');

  const channelsHtml = COMMENTATOR_ORDER.map(cid => {
    const st = COMMENTATOR_STYLES[cid];
    const isActive = prefs.commentatorStyle === cid;
    return `
      <button
        type="button"
        class="settings-channel-card ${isActive ? 'active' : ''}"
        data-action="set-pref"
        data-pref-key="commentatorStyle"
        data-pref-val="${cid}"
      >
        <span class="settings-channel-title">${renderIcon(getChannelIconKey(cid), { size: 20 })} ${escapeHtml(st.name)}</span>
        <span class="settings-channel-desc">${escapeHtml(st.desc)}</span>
      </button>`;
  }).join('');

  openModal(`
    <div class="modal-header">
      <h3>${renderIcon('settings', { size: 19 })} Configurações, Visual SNES &amp; Save</h3>
      <div class="modal-header-actions">
        <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="visual-qol" title="Guia de Visual SNES e Atalhos">${renderIcon('manual', { size: 15 })} Visual &amp; Atalhos</button>
        <button type="button" class="modal-close" data-action="close-modal">✕</button>
      </div>
    </div>

    <div class="settings-section-title">
      <span>${renderIcon('crt', { size: 17 })} Identidade Visual, Tipografia &amp; Escudos</span>
      <button type="button" class="btn btn-sm" data-action="reset-prefs" title="Voltar para Dia de Jogo + Híbrida SNES + Escudos 16-bit + Visor Ligado">${renderIcon('reset', { size: 15 })} Restaurar Padrões</button>
    </div>

    <div class="settings-pref-grid-2">
      ${themeCardsHtml}
    </div>

    <div class="settings-pref-grid-3">
      ${fontCardsHtml}
    </div>

    <div class="settings-pref-grid-2">
      ${crestCardsHtml}
    </div>

    <div class="settings-toggles-list">
      <button type="button" class="settings-toggle-row" data-action="toggle-pref" data-pref-key="matchVisor">
        <span class="settings-toggle-info">
          <span class="settings-toggle-title">${renderIcon('tv', { size: 20 })} Visor Pixel-Art (Canvas 2D na Partida)</span>
          <span class="settings-toggle-desc">Cabine pré-jogo, melhores momentos, placas paródia e pênaltis em tempo real.</span>
        </span>
        <span class="settings-toggle-pill ${prefs.matchVisor ? 'on' : ''}">${prefs.matchVisor ? 'LIGADO' : 'OCULTO'}</span>
      </button>

      <button type="button" class="settings-toggle-row" data-action="toggle-pref" data-pref-key="scanlines">
        <span class="settings-toggle-info">
          <span class="settings-toggle-title">${renderIcon('crt', { size: 20 })} Scanlines (Filtro CRT 16-bit)</span>
          <span class="settings-toggle-desc">Adiciona ou remove linhas sutis de TV de tubo sobre qualquer modo de tipografia.</span>
        </span>
        <span class="settings-toggle-pill ${prefs.scanlines ? 'on' : ''}">${prefs.scanlines ? 'ATIVADO' : 'OFF'}</span>
      </button>

      <button type="button" class="settings-toggle-row" data-action="toggle-pref" data-pref-key="soundEnabled">
        <span class="settings-toggle-info">
          <span class="settings-toggle-title">${renderIcon(prefs.soundEnabled ? 'sound-on' : 'sound-off', { size: 20 })} Áudio 16-bit (Web Audio API)</span>
          <span class="settings-toggle-desc">Apitos, gols, trave, defesas, cartões, cobranças de pênalti e fanfarra de título.</span>
        </span>
        <span class="settings-toggle-pill ${prefs.soundEnabled ? 'on' : ''}">${prefs.soundEnabled ? 'ATIVADO' : 'MUDO'}</span>
      </button>

      <button type="button" class="settings-toggle-row" data-action="toggle-pref" data-pref-key="uiClicksEnabled">
        <span class="settings-toggle-info">
          <span class="settings-toggle-title">${renderIcon('whistle', { size: 20 })} Cliques Retrô de Menu &amp; Abas</span>
          <span class="settings-toggle-desc">Desative se quiser manter só os sons da partida (apitos, gols e lances).</span>
        </span>
        <span class="settings-toggle-pill ${prefs.uiClicksEnabled ? 'on' : ''}">${prefs.uiClicksEnabled ? 'ATIVADO' : 'OFF'}</span>
      </button>

      <button type="button" class="settings-toggle-row" data-action="toggle-pref" data-pref-key="skipIntro">
        <span class="settings-toggle-info">
          <span class="settings-toggle-title">${renderIcon('tactic-contra', { size: 20 })} Pular Tela de Abertura (Splash)</span>
          <span class="settings-toggle-desc">Vai direto para o Menu Inicial sem exibir a vinheta de 1,2s ao abrir o jogo.</span>
        </span>
        <span class="settings-toggle-pill ${prefs.skipIntro ? 'on' : ''}">${prefs.skipIntro ? 'PULAR' : 'EXIBIR'}</span>
      </button>
    </div>

    <hr class="settings-divider" />

    <div class="settings-section-title">
      <span>${renderIcon('briefcase', { size: 17 })} Regras do Modo Carreira</span>
      <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="career">${renderIcon('manual', { size: 15 })} Sobre</button>
    </div>
    <div class="settings-toggles-list">
      <button type="button" class="settings-toggle-row" data-action="toggle-firing-mode">
        <span class="settings-toggle-info">
          <span class="settings-toggle-title">${renderIcon('warning', { size: 20 })} Risco de Demissão pela Diretoria</span>
          <span class="settings-toggle-desc">Desative para jogar em <strong>Modo Livre</strong> (sem demissão e troca de clube livre sem vazamento).</span>
        </span>
        <span class="settings-toggle-pill ${ensureCareerState(state)?.firingEnabled ? 'on' : ''}">${ensureCareerState(state)?.firingEnabled ? 'ATIVADO' : 'MODO LIVRE'}</span>
      </button>
    </div>

    <hr class="settings-divider" />

    <div class="settings-section-title">
      <span>${renderIcon('radio', { size: 17 })} Canal de Transmissão (Narração &amp; Cabine Ao Vivo)</span>
      <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="tactics">${renderIcon('manual', { size: 15 })} Sobre</button>
    </div>
    <div class="settings-channels-grid">
      ${channelsHtml}
    </div>

    <hr class="settings-divider" />

    <div class="settings-section-title">
      <span>${renderIcon('fast-forward', { size: 17 })} Avanço Rápido &amp; Ferramentas</span>
    </div>
    <div style="display:flex; flex-wrap:wrap; gap:8px;">
      <button type="button" class="btn btn-primary" data-action="sim-multi-seasons" data-count="5" title="Simula 5 temporadas completas rapidamente">${renderIcon('fast-forward', { size: 17 })} +5 Temporadas</button>
      <a class="btn" href="./tools/crest-studio.html">${renderIcon('studio', { size: 17 })} Abrir Oficina de Escudos</a>
      <button type="button" class="btn" data-action="open-start-menu">${renderIcon('home', { size: 17 })} Ir para Menu Inicial</button>
    </div>

    <hr class="settings-divider" />

    <p style="color:var(--text-muted); font-size:12.5px; margin-bottom:10px;">
      Save automático ativo • Contrato <strong>v${state.saveVersion}</strong> • Temporada <strong>${state.year}</strong> • Universo: <strong>${legacy ? `${state.clubs.length} clubes (legado 4×8)` : `${state.clubs.length} clubes (4 Séries de 20)`}</strong>.
    </p>

    <div class="storage-meter">
      <div class="storage-meter-header">
        <span>${renderIcon('save', { size: 16 })} Espaço ocupado no navegador (localStorage)</span>
        <strong class="num">${stats.jsonKB} KB (${stats.pctOf5MB}% de ~5 MB)</strong>
      </div>
      <div class="storage-bar">
        <div class="storage-bar-fill" style="width:${Math.max(2, stats.pctOf5MB)}%; background:${meterColor};"></div>
      </div>
    </div>

    <div class="settings-section-title">
      <span>${renderIcon('backup', { size: 17 })} Save do Campeonato &amp; Clubes/Packs (.json)</span>
      <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="save-packs">${renderIcon('manual', { size: 15 })} Ajuda</button>
    </div>
    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
      <button type="button" class="btn btn-primary" data-action="export-save">${renderIcon('download', { size: 16 })} Exportar Save (.json)</button>
      <label class="btn clickable">
        ${renderIcon('backup', { size: 16 })} Importar Save (.json)
        <input type="file" accept=".json" id="importSaveInput" class="hidden" />
      </label>
      <label class="btn clickable">
        ${renderIcon('upload', { size: 16 })} Importar Clube ou Pack (.json)
        <input type="file" accept=".json" id="importClubOrPackInput" class="hidden" />
      </label>
      <button type="button" class="btn btn-danger" data-action="reset-universe">${renderIcon('trash', { size: 16 })} Reiniciar Universo (80)</button>
    </div>

    <div style="background:var(--bg-card); border:1.5px solid var(--border); border-radius:4px; padding:11px; font-size:12px; color:var(--text-muted);">
      <strong>Diagnóstico do Motor (F12):</strong> Abra o Console do navegador e execute <code>runDiagnostics(50)</code> para validar 50 temporadas completas (Modo Carreira/Diretoria, 75 ícones pixel-art, visor pixel-art, 5.000 disputas de pênaltis, 80 clubes, Berger, Copa 7 fases, motor ao vivo + 5 táticas, 3 canais, Jogada!, SVG próprio, storage, migração v7 e calibração de 10.000 partidas).
    </div>
  `, { wide: true });
}

function renderSlotOptionsHtml(state, divIdx) {
  return state.clubs
    .filter(c => c.div === Number(divIdx))
    .sort((a, b) => b.str - a.str || a.name.localeCompare(b.name, 'pt-BR'))
    .map(c => `<option value="${c.id}">${escapeHtml(c.name)} (${escapeHtml(c.abbr)} • Força ${c.str})</option>`)
    .join('');
}

export function updateImportClubSlotOptions(state, divIdx) {
  const sel = document.getElementById('importClubSlotSelect');
  if (sel) {
    sel.innerHTML = renderSlotOptionsHtml(state, divIdx);
  }
}

export function openImportClubModal(state, clubData) {
  uiState.pendingClubImport = clubData;
  const targetDiv = Number.isInteger(clubData.div) && clubData.div >= 0 && clubData.div <= 3 ? clubData.div : 0;
  const hasCustomSvg = Boolean(clubData.crest && clubData.crest.customSvg);

  const divOptions = DIV_NAMES.map((n, i) =>
    `<option value="${i}" ${i === targetDiv ? 'selected' : ''}>${n}</option>`
  ).join('');

  openModal(`
    <div class="modal-header">
      <h3>${renderIcon('upload', { size: 18 })} Colocar Clube Importado na Liga</h3>
      <button type="button" class="modal-close" data-action="close-modal">✕</button>
    </div>

    <div class="import-club-preview">
      ${renderCrest(clubData, 58)}
      <div>
        <div style="font-size:16px; font-weight:800;">${escapeHtml(clubData.name)} (${escapeHtml(clubData.abbr)})</div>
        <div style="font-size:12.5px; color:var(--text-muted); margin-top:2px;">
          ${escapeHtml(clubData.city)} • Força <strong>${clubData.str}</strong>
          ${hasCustomSvg ? ` • <span class="dossier-svg-pill">${renderIcon('svg-file', { size: 13 })} SVG Próprio</span>` : ''}
        </div>
      </div>
    </div>

    <div class="import-club-form">
      <div class="import-club-field">
        <label for="importClubDivSelect">Divisão onde vai jogar</label>
        <select id="importClubDivSelect" class="input-select" data-action="change-import-club-div">
          ${divOptions}
        </select>
      </div>
      <div class="import-club-field">
        <label for="importClubSlotSelect">Substituir qual clube da divisão?</label>
        <select id="importClubSlotSelect" class="input-select">
          ${renderSlotOptionsHtml(state, targetDiv)}
        </select>
      </div>
    </div>

    <div style="display:flex; flex-direction:column; gap:8px;">
      <button type="button" class="btn btn-primary" data-action="confirm-import-club-new">
        ${renderIcon('play', { size: 16 })} Iniciar Novo Universo (2026) com este Clube
      </button>
      <button type="button" class="btn" data-action="confirm-import-club-replace">
        ${renderIcon('swap', { size: 16 })} Apenas atualizar identidade desse slot no Save Atual (mantém tabela e histórico)
      </button>
    </div>
  `);
}

/* ==========================================================================
   RENDER PRINCIPAL (TOPBAR ENXUTA + TRAVA DURANTE PARTIDA + ABA ATIVA)
   ========================================================================== */
export function renderApp(state) {
  const seasonLabel = document.getElementById('topbarSeasonLabel');
  if (seasonLabel) seasonLabel.textContent = `Temporada ${state.year}`;

  const seasonFinished = state.dateIndex >= state.calendar.length;
  const isLiveRunning = Boolean(uiState.live && !uiState.live.completed);
  const isFiredLocked = Boolean(state.career?.firedState);

  const pill = document.getElementById('followedPill');
  if (pill) {
    pill.classList.toggle('is-locked', isLiveRunning);
    if (state.followedClubId !== null) {
      const c = getClubById(state, state.followedClubId);
      pill.innerHTML = c
        ? `${renderCrest(c, 20)} <strong>${escapeHtml(c.name)}</strong> <span class="div-badge div-${c.div}">${DIV_SHORT[c.div]}</span>`
        : `${renderIcon('goal', { size: 16 })} <strong>Escolher Clube</strong>`;
    } else {
      pill.innerHTML = `${renderIcon('goal', { size: 16 })} <strong>Escolher Clube</strong>`;
    }
  }

  const btnOpenStartMenu = document.getElementById('btnOpenStartMenu');
  const btnSimRound = document.getElementById('btnSimRound');
  const btnWatchLive = document.getElementById('btnWatchLive');
  const btnSimSeason = document.getElementById('btnSimSeason');
  const btnNextSeason = document.getElementById('btnNextSeason');
  const btnSettings = document.getElementById('btnSettings');

  if (btnOpenStartMenu) {
    btnOpenStartMenu.disabled = isLiveRunning;
  }
  if (btnSimRound) {
    btnSimRound.disabled = seasonFinished || isLiveRunning;
    btnSimRound.classList.toggle('hidden', seasonFinished);
  }
  if (btnWatchLive) {
    btnWatchLive.disabled = seasonFinished || isLiveRunning;
    btnWatchLive.classList.toggle('hidden', seasonFinished);
  }
  if (btnSimSeason) {
    btnSimSeason.disabled = seasonFinished || isLiveRunning;
    btnSimSeason.classList.toggle('hidden', seasonFinished);
  }
  if (btnNextSeason) {
    btnNextSeason.classList.toggle('hidden', !seasonFinished);
    btnNextSeason.disabled = isLiveRunning;
  }
  if (btnSettings) {
    btnSettings.disabled = isLiveRunning;
  }

  const badgeEl = document.getElementById('boardNavBadge');
  if (badgeEl) {
    const pendingCount = getCareerPendingBadgeCount(state);
    badgeEl.textContent = pendingCount > 0 ? String(pendingCount) : '';
    badgeEl.classList.toggle('hidden', pendingCount <= 0);
  }

  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.tab === uiState.activeTab);
    tab.disabled = isLiveRunning;
  });

  const main = document.getElementById('mainContent');
  if (!main) return;

  if (uiState.activeTab === 'central') main.innerHTML = renderCentralTab(state);
  else if (uiState.activeTab === 'board') main.innerHTML = renderBoardTabHtml(state);
  else if (uiState.activeTab === 'tables') main.innerHTML = renderTablesTab(state);
  else if (uiState.activeTab === 'cup') main.innerHTML = renderCupTab(state);
  else if (uiState.activeTab === 'charts') main.innerHTML = renderChartsTab(state);
  else if (uiState.activeTab === 'ranking') main.innerHTML = renderRankingTab(state);
  else if (uiState.activeTab === 'history') main.innerHTML = renderHistoryTab(state);
}