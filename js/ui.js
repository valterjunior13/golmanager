/* ==========================================================================
   CAMADA DE INTERFACE PRINCIPAL (MENU SNES, ABAS, MODAIS & CONFIGURAÇÕES)
   Sprint 9 (v1.1): Modularizado em ui-state.js, match-ui.js e gazette-ui.js,
   com carimbo BUILD_INFO no Menu Inicial e INITIAL_YEAR (2027).
   ========================================================================== */

import {
  INITIAL_YEAR,
  INITIAL_CLUBS_DATA,
  DIV_NAMES,
  DIV_SHORT
} from './config.js';
import { BUILD_INFO } from './build-info.js';
import { renderCrest } from './crests.js';
import {
  escapeHtml,
  renderIcon,
  renderTrophyIcon,
  renderStars,
  renderTextWithIcons
} from './icons.js';
import { renderManualModalHtml } from './manuals.js';
import { getClubNature, getShownAttributes } from './attributes.js';
import { RIVAL_STYLES } from './rival-brain.js';
import {
  COMMENTATOR_STYLES,
  COMMENTATOR_ORDER
} from './commentary.js';
import { createTitleCelebrationController } from './match-canvas.js';
import {
  getDivisionsConfig,
  getCupFormat,
  getClubById,
  getNationalRanking,
  getSortedStandings,
  getClubBadges,
  getClubSeasonGames,
  getCupEliminationStage,
  summarizeClubGames,
  getDateTag,
  isMatchDate
} from './engine.js';
import {
  renderSeasonStrip,
  renderSpecialWeekCard,
  renderUpcomingWeeks,
  getSpecialWeekSummary
} from './calendar-ui.js';
import { BRAZIL_STATES, getClubUf, renderStateHighlightMap } from './brazil-map.js';
import { isLegacyUniverse, getStateStorageStats, loadModeState } from './state.js';
import {
  renderPositionEvolutionChart,
  canHighlightFollowedClub,
  renderClubsMap,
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
  getCareerPendingBadgeCount,
  isPureMode,
  formatCash
} from './career.js';
import {
  renderCareerMiniStripHtml,
  renderBoardTabHtml,
  renderCareerEventModalHtml,
  renderBoardHearingModalHtml,
  renderFiredModalHtml,
  renderClubTransferModalHtml,
  renderBoardReviewHtml
} from './career-ui.js';
import {
  uiState,
  syncUiWithPrefs,
  setLiveSpeed,
  renderResponsiveClubName,
  getChannelIconKey,
  matchesClubFilter,
  getDefaultCentralDateIndex,
  getCentralViewDateIndex,
  getLatestPlayedRoundIndex,
  syncTableRoundToLatest,
  syncUiWithFollowedClub,
  showToast
} from './ui-state.js';
import {
  renderGazetteCoverCard,
  buildGazetteModalHtml
} from './gazette-ui.js';
import {
  renderMatchCard,
  findFollowedMatchOnDate,
  prepareLiveSimulation,
  refreshPreMatchSession,
  refreshPreMatchIntro,
  setMatchKitChoice,
  getFeedToggleLabel,
  markFeedPlay,
  getOthersToggleLabel,
  stopLiveTimer,
  renderPauseButtonInner,
  renderInteractiveMatchScreen,
  renderLiveMatchesHtml,
  updateLiveView
} from './match-ui.js';
import {
  findMatchingClub,
  initStrengthChoice,
  readSelectedClub,
  refreshStrengthChoice,
  renderNewUniverseOptionsHtml,
  renderSaveClubOptionsHtml,
  renderStrengthChoiceHtml
} from './strength-choice.js';

// Re-exportações para manter contrato estável com js/main.js e js/dev-tools.js
export {
  uiState,
  syncUiWithPrefs,
  setLiveSpeed,
  getDefaultCentralDateIndex,
  getCentralViewDateIndex,
  getLatestPlayedRoundIndex,
  syncTableRoundToLatest,
  syncUiWithFollowedClub,
  showToast,
  findFollowedMatchOnDate,
  prepareLiveSimulation,
  refreshPreMatchSession,
  refreshPreMatchIntro,
  setMatchKitChoice,
  getFeedToggleLabel,
  markFeedPlay,
  getOthersToggleLabel,
  stopLiveTimer,
  updateLiveView
};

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
  const splashTag = document.getElementById('splashTagline');
  if (splashTag) {
    splashTag.textContent = `16-BIT FOOTBALL MANAGER • 80 CLUBES • ${BUILD_INFO.version.toUpperCase()}`;
  }
  mountStaticIcons(document);
}

/* ==========================================================================
   MENU INICIAL ESTILO SUPER NINTENDO (COM CARIMBO BUILD_INFO DISCRETO)
   ========================================================================== */
const GAME_MODES = [
  { id: 'futebol', isPure: true, name: 'Só Futebol', iconKey: 'goal', desc: 'Jogos, táticas, tabelas e animações. Mais nada.' },
  { id: 'completo', isPure: false, name: 'Completo', iconKey: 'briefcase', desc: 'Tudo isso, mais Diretoria, dinheiro, cartas e histórias.' }
];

/** Escolha do modo de jogo: cada um tem o próprio campeonato. */
function renderModePicker(state) {
  const cards = GAME_MODES.map(mode => {
    const isActive = mode.isPure === isPureMode(state);
    const save = isActive ? state : loadModeState(mode.isPure);
    const club = save && save.followedClubId !== null ? getClubById(save, save.followedClubId) : null;
    return `
      <button type="button" class="mode-card ${isActive ? 'is-active' : ''}" data-action="switch-mode" data-mode="${mode.id}" aria-pressed="${isActive}">
        <span class="mode-card-name">${renderIcon(mode.iconKey, { size: 24 })} ${mode.name}</span>
        <span class="mode-card-desc">${mode.desc}</span>
        <span class="mode-card-save">${club ? `${renderCrest(club, 22)} <strong>${escapeHtml(club.name)}</strong> ${save.year}` : 'Campeonato novo'}</span>
      </button>`;
  }).join('');
  return `<div class="mode-picker" role="group" aria-label="Modo de jogo">${cards}</div>`;
}

export function renderStartMenu(state) {
  const container = document.getElementById('startMenuScreen');
  if (!container) return;

  const prefs = getPrefs();
  const club = state.followedClubId !== null ? getClubById(state, state.followedClubId) : null;
  const totalDates = Array.isArray(state.calendar) ? state.calendar.length : 46;
  const seasonDone = state.dateIndex >= totalDates;
  const currentDateLabel = seasonDone
    ? `Temporada ${state.year} encerrada`
    : (state.calendar[state.dateIndex]?.label || getDateTag(state, state.dateIndex));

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

  const isPure = isPureMode(state);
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
          <span class="snes-pill gold">${escapeHtml(BUILD_INFO.version.toUpperCase())}${isPure ? '' : ' CARREIRA'}</span>
          <span class="snes-pill pitch">80 CLUBES</span>
          <span class="snes-pill">${isPure ? 'SÓ FUTEBOL' : 'DIRETORIA &amp; CARTAS'}</span>
        </div>
      </header>

      <div class="start-menu-grid">
        <div class="snes-menu-panel">
          <div class="snes-panel-kicker">${renderIcon('play', { size: 16 })} MENU PRINCIPAL</div>
          ${renderModePicker(state)}
          <div class="snes-menu-list">
            <button type="button" class="snes-menu-btn is-primary" data-action="menu-continue">
              <span class="snes-menu-icon">${renderIcon('goal', { size: 36 })}</span>
              <span class="snes-menu-copy">
                <span class="snes-menu-label">${hasProgress ? (isPure ? 'Continuar Campeonato' : 'Continuar Carreira') : 'Iniciar Campeonato'}</span>
                <span class="snes-menu-desc">
                  ${club ? `${escapeHtml(club.name)} • Temporada ${state.year} (${escapeHtml(currentDateLabel)})` : 'Abrir a Tela Clássica de Seleção e escolher seu clube'}
                </span>
              </span>
            </button>

            <button type="button" class="snes-menu-btn" data-action="menu-new-universe">
              <span class="snes-menu-icon">${renderIcon('spark', { size: 36 })}</span>
              <span class="snes-menu-copy">
                <span class="snes-menu-label">Novo Universo (${INITIAL_YEAR})</span>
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
                <span class="snes-menu-label">Configurações (Visual &amp; Áudio)</span>
                <span class="snes-menu-desc">Tipografia, escudos 16-bit, CRT, emissora e backups</span>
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
          <div class="snes-panel-kicker">${renderIcon('save', { size: 17 })} CARTUCHO ${isPure ? 'FUTEBOL' : 'COMPLETO'} (SAVE v${state.saveVersion})</div>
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

      <div class="start-menu-build-row">
        <button
          type="button"
          class="start-menu-build-tag num"
          id="buildInfoTag"
          data-action="dev-build-tap"
          title="Build ${escapeHtml(BUILD_INFO.label)} (${escapeHtml(BUILD_INFO.timezone)})"
        >${escapeHtml(BUILD_INFO.label)}</button>
      </div>
    </div>
  `;
}

/* ==========================================================================
   CARD FIXO "PRÓXIMO JOGO DO SEU CLUBE"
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
  if (!isMatchDate(nextDate)) return renderSpecialWeekCard(state, club, getCentralViewDateIndex(state) === state.dateIndex);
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

export function openGazetteModal(state, pageId = 'front') {
  const html = buildGazetteModalHtml(state, pageId);
  if (!html) return;
  uiState.gazettePage = pageId;
  openModal(html, { wide: true, gazette: true });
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
        <canvas id="titleCelebrationCanvas" width="512" height="256"></canvas>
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
      ${userClub && !isPureMode(state) ? renderBoardReviewHtml(state) : ''}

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

  const promoLabel = divCfg.promoteCount > 1 ? `Acesso (G${divCfg.promoteCount})` : 'Acesso';
  const relegLabel = divCfg.relegateCount > 1 ? `Rebaixamento (Z${divCfg.relegateCount})` : 'Rebaixamento';

  return `
    <div class="table-wrap">
      <table class="${compact ? 'table-compact' : 'table-standings'}">
        <thead>
          <tr>
            <th>#</th>
            <th class="left">Clube</th>
            <th>P</th>
            <th>J</th>
            <th>V</th>
            ${compact ? '<th>SG</th>' : '<th>E</th><th>D</th><th class="col-extra">GP</th><th class="col-extra">GC</th><th>SG</th><th class="col-extra">%</th><th class="col-extra">Forma</th>'}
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
  if (!isMatchDate(dateObj)) return getSpecialWeekSummary(state, dateObj);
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

function renderCentralDateNavigator(state, viewIdx, isViewingDefault, compact = false) {
  const totalDates = state.calendar.length;
  const prevDisabled = viewIdx <= 0 ? 'disabled' : '';
  const nextDisabled = viewIdx >= totalDates - 1 ? 'disabled' : '';
  const labelCls = compact ? 'stepper-label--date-compact' : 'stepper-label--date';
  const labelText = compact ? `${viewIdx + 1}/${totalDates}` : getDateTag(state, viewIdx);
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
   RENDERIZAÇÃO DAS ABAS (CENTRAL, TABELAS, COPA, GRÁFICOS, RANKING, HISTÓRICO)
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


  let bannerTitle = '';
  let bannerSub = '';
  let bannerExtraClass = '';

  if (live) {
    bannerTitle = `${renderIcon('live', { size: 19 })} ${getDateTag(state, state.dateIndex)} — ${live.dateObj.label}`;
    bannerSub = getDateDescription(state, live.dateObj);
  } else if (seasonFinished && isViewingDefault) {
    const standingsA = getSortedStandings(state.leagues[0], state.clubs);
    const champA = getClubById(state, standingsA[0].clubId);
    const champCup = getClubById(state, state.cup.championId);
    const champSC = getClubById(state, state.supercup.winnerId);
    bannerTitle = `${renderIcon('flag', { size: 19 })} Temporada ${state.year} Encerrada!`;
    bannerSub = `Série A: ${escapeHtml(champA.name)} • Copa: ${escapeHtml(champCup.name)} • Supercopa: ${escapeHtml(champSC.name)}`;
  } else if (isViewedDatePlayed) {
    bannerTitle = `${renderIcon('check', { size: 18 })} ${getDateTag(state, viewIdx)} — ${displayDate.label} <span class="date-status-badge done">Encerrada</span>`;
    bannerSub = seasonFinished
      ? `Consultando resultados da temporada ${state.year}. Clique em Atual para retornar ao encerramento.`
      : `A seguir: ${getDateTag(state, state.dateIndex)} (${nextSimDate.label}).`;
  } else if (isViewedDateNext) {
    bannerExtraClass = state.dateIndex > 0 ? 'preview-next' : '';
    const nextBadge = state.dateIndex > 0 ? ' <span class="date-status-badge next">Próxima</span>' : '';
    bannerTitle = `${renderIcon('stadium', { size: 19 })} ${getDateTag(state, viewIdx)} — ${displayDate.label}${nextBadge}`;
    bannerSub = getDateDescription(state, displayDate);
  } else if (isViewedDateFuture) {
    bannerExtraClass = 'preview-future';
    bannerTitle = `${renderIcon('clock', { size: 18 })} ${getDateTag(state, viewIdx)} — ${displayDate.label} <span class="date-status-badge future">Futura</span>`;
    bannerSub = `Consultando calendário futuro • A seguir: ${getDateTag(state, state.dateIndex)} (${nextSimDate.label}).`;
  }

  const bannerDateNavHtml = live ? '' : renderCentralDateNavigator(state, viewIdx, isViewingDefault, false);
  const cardDateNavHtml = live ? '' : renderCentralDateNavigator(state, viewIdx, isViewingDefault, true);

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
  } else if (!isMatchDate(displayDate)) {
    matchesCardTitle = `${renderIcon('clock', { size: 18 })} Próximas Semanas`;
    matchesSectionHtml = renderUpcomingWeeks(state, viewIdx);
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
      </div>
      ${renderSeasonStrip(state, live ? state.dateIndex : viewIdx)}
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
   ABA RANKING & TABELA HISTÓRICA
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
   MODAIS BASE, MANUAL, CARREIRA E PERFIL DO CLUBE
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
  box.scrollTop = 0;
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

const COMPETITIONS = [
  { key: 'serieA', shortName: 'Série A', fullName: 'Série A' },
  { key: 'cup', shortName: 'Copa', fullName: 'Copa Nacional' },
  { key: 'supercup', shortName: 'Supercopa', fullName: 'Supercopa' },
  { key: 'serieB', shortName: 'Série B', fullName: 'Série B' },
  { key: 'serieC', shortName: 'Série C', fullName: 'Série C' },
  { key: 'serieD', shortName: 'Série D', fullName: 'Série D' }
];

function renderClubBadgesHtml(state, club) {
  const { titleKeys, climb } = getClubBadges(state, club);
  const badges = COMPETITIONS
    .filter(c => titleKeys.includes(c.key))
    .map(c => `<span class="club-badge club-badge--champion">${renderTrophyIcon(c.key, 17)} Atual campeão da ${c.fullName}</span>`);
  if (climb) {
    const text = climb === 'first' ? 'Primeira vez na' : 'De volta à';
    badges.push(`<span class="club-badge club-badge--climb">${renderIcon('spark', { size: 16 })} ${text} ${DIV_NAMES[club.div]}</span>`);
  }
  return badges.length > 0 ? `<div class="club-profile-row">${badges.join('')}</div>` : '';
}

function renderClubGameRowHtml(state, clubId, { kind, label, match }) {
  const rowClass = kind === 'league' ? 'season-game' : 'season-game season-game--cup';
  const trophy = kind === 'league' ? '' : `${renderTrophyIcon(kind, 12)} `;
  const labelHtml = `<span class="season-game-label">${trophy}${label.replace(' de Final', '')}</span>`;
  if (!match) {
    return `
      <div class="${rowClass}">
        ${labelHtml}<span class="season-game-venue">—</span>
        <span class="season-game-tbd">Adversário a definir</span>
        <span class="season-game-score">–</span><span></span>
      </div>`;
  }

  const isHome = match.homeId === clubId;
  const opponent = getClubById(state, isHome ? match.awayId : match.homeId);
  const venue = match.isNeutral ? 'Neutro' : isHome ? 'Casa' : 'Fora';
  let scoreHtml = '–';
  let resultHtml = '<span></span>';
  if (match.played) {
    const [gf, ga] = isHome ? [match.hg, match.ag] : [match.ag, match.hg];
    const [penFor, penAgainst] = isHome ? [match.ph, match.pa] : [match.pa, match.ph];
    const result = gf > ga ? 'V' : gf < ga ? 'D' : 'E';
    const penHtml = penFor != null
      ? ` <small class="pen-tag" title="Pênaltis: ${penFor} x ${penAgainst}">(${penFor}-${penAgainst})</small>`
      : '';
    scoreHtml = `${gf} x ${ga}${penHtml}`;
    resultHtml = `<span class="dot dot-${result}">${result}</span>`;
  }
  return `
    <div class="${rowClass}">
      ${labelHtml}<span class="season-game-venue">${venue}</span>
      <span class="season-game-club clickable" data-action="open-club-modal" data-club-id="${opponent.id}" title="${escapeHtml(opponent.name)}">
        ${renderCrest(opponent, 18)}<span class="club-link">${escapeHtml(opponent.name)}</span>
      </span>
      <span class="season-game-score num">${scoreHtml}</span>${resultHtml}
    </div>`;
}

function renderClubGamesListHtml(state, clubId, title, games, emptyText) {
  const drawnCount = games.filter(g => g.match).length;
  return `
    <div class="season-games">
      <div class="season-games-head"><span>${title}</span><span class="num">${drawnCount}</span></div>
      <div class="season-games-scroll" tabindex="0" role="region" aria-label="${title}">
        ${games.map(g => renderClubGameRowHtml(state, clubId, g)).join('') || `<div class="season-games-empty">${escapeHtml(emptyText)}</div>`}
      </div>
    </div>`;
}

function renderClubSeasonHtml(state, club) {
  const allGames = getClubSeasonGames(state, club.id);
  const filters = [
    { key: 'all', icon: renderIcon('table', { size: 14 }), label: 'Todas' },
    { key: 'league', icon: renderTrophyIcon(getDivisionsConfig(state)[club.div].key, 14), label: DIV_NAMES[club.div] },
    { key: 'cup', icon: renderTrophyIcon('cup', 14), label: 'Copa' },
    { key: 'supercup', icon: renderTrophyIcon('supercup', 14), label: 'Supercopa' }
  ].filter(f => f.key !== 'supercup' || allGames.some(g => g.kind === 'supercup'));
  const active = filters.some(f => f.key === uiState.profileGamesFilter) ? uiState.profileGamesFilter : 'all';
  const games = active === 'all' ? allGames : allGames.filter(g => g.kind === active);
  const played = games.filter(g => g.match && g.match.played).reverse();
  const upcoming = games.filter(g => !g.match || !g.match.played);

  const s = summarizeClubGames(games, club.id);
  const balance = s.gp - s.gc;
  const pct = s.j > 0 ? `${Math.round(((s.v * 3 + s.e) / (s.j * 3)) * 100)}%` : '—';
  const summary = [
    ['Jogos', s.j], ['Vitórias', s.v], ['Empates', s.e], ['Derrotas', s.d],
    ['Gols pró', s.gp], ['Gols contra', s.gc], ['Saldo', balance > 0 ? `+${balance}` : balance], ['Aproveit.', pct]
  ];

  const eliminated = getCupEliminationStage(state, club.id);
  const noUpcomingText = active === 'cup' && eliminated ? `Eliminado na Copa: ${eliminated}` : 'Nenhum jogo pela frente';
  const row = state.leagues[club.div].table[club.id];
  const pos = getSortedStandings(state.leagues[club.div], state.clubs).findIndex(r => r.clubId === club.id) + 1;

  return `
    <div class="club-season-head">
      <h3 class="card-title">Temporada ${state.year}</h3>
      <div class="subtabs">
        ${filters.map(f => `<button class="subtab ${f.key === active ? 'active' : ''}" data-action="set-profile-games-filter" data-filter="${f.key}" data-club-id="${club.id}">${f.icon} ${f.label}</button>`).join('')}
      </div>
    </div>
    <div class="club-season-summary">
      ${summary.map(([label, value]) => `<div><strong class="num">${value}</strong>${label}</div>`).join('')}
    </div>
    <div class="club-season-lists">
      ${renderClubGamesListHtml(state, club.id, 'Jogos disputados', played, 'Nenhum jogo disputado ainda')}
      ${renderClubGamesListHtml(state, club.id, 'Próximos jogos', upcoming, noUpcomingText)}
    </div>
    <div class="club-profile-row">
      <button class="btn btn-sm" data-action="open-club-table" data-club-id="${club.id}">${renderIcon('table', { size: 15 })} Ver tabela da ${DIV_NAMES[club.div]}${row.j > 0 ? ` (${pos}º)` : ''}</button>
      <button class="btn btn-sm" data-action="open-club-cup" data-club-id="${club.id}">${renderIcon('bracket', { size: 15 })} Ver chave da Copa</button>
    </div>`;
}

/** Troca o filtro de jogos do Perfil sem redesenhar a janela, para não perder a rolagem. */
export function setProfileGamesFilter(state, clubId, filter) {
  uiState.profileGamesFilter = filter;
  const section = document.getElementById('clubSeasonSection');
  const club = getClubById(state, clubId);
  if (section && club) section.innerHTML = renderClubSeasonHtml(state, club);
}

/** Os cinco atributos do clube no Perfil; o risco na barra marca a força, que é a média deles. */
function renderClubAttributesHtml(club) {
  return `
    <section class="club-attributes" style="--club-strength:${club.str}%">
      <div class="club-attributes-head">
        <h3 class="card-title">Atributos</h3>
        <span>Estilo natural: <strong>${RIVAL_STYLES[getClubNature(club).style].name}</strong> • A força <strong class="num">${club.str}</strong> é a média dos cinco</span>
      </div>
      <div class="club-attributes-list">
        ${getShownAttributes(club).map(({ name, summary, value, change }) => `
          <div class="club-attribute" title="${summary}">
            <span>${name}</span>
            <div class="club-attribute-bar ${value > club.str ? 'is-high' : ''}"><i style="width:${value}%"></i></div>
            <strong class="num">${value}</strong>
            <span class="club-attribute-change num ${change > 0 ? 'is-up' : 'is-down'}">${change ? `${change > 0 ? '▲' : '▼'}${Math.abs(change)}` : ''}</span>
          </div>`).join('')}
      </div>
      <p>Cada jogo aprimora o atributo da tática usada: Ofensivo, Pontaria; Retranca, Defesa; Contra-ataque, Velocidade; Equilibrado, Psicológico; Tudo ou Nada, Garra. As setas mostram o que já mudou em relação à característica natural do clube.</p>
    </section>`;
}

export function openClubModal(state, clubId) {
  const club = getClubById(state, clubId);
  if (!club) return;
  uiState.profileGamesFilter = 'all';

  const ranking = getNationalRanking(state);
  const rankPos = ranking.findIndex(c => c.id === club.id) + 1;
  const isFollowed = state.followedClubId === club.id;
  const uf = getClubUf(club);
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

    <div class="club-profile-top">
      <div class="club-profile-info">
        ${renderClubBadgesHtml(state, club)}
        <div class="club-profile-row">
          ${COMPETITIONS.map(c => `<span class="trophy-pill">${renderTrophyIcon(c.key, 16)} ${c.shortName}: ${club.titles[c.key]}</span>`).join('')}
        </div>
        <div class="club-profile-row">
          ${isFollowed
            ? `<button class="btn" data-action="open-club-selector">${renderIcon('swap', { size: 16 })} Trocar de Clube</button>`
            : `<button class="btn btn-primary" data-action="follow-club" data-club-id="${club.id}">${renderIcon('star-full', { size: 16 })} Comandar Clube</button>`}
        </div>
      </div>
      <div class="club-profile-map">
        ${renderStateHighlightMap(uf)}
        <span>${uf ? BRAZIL_STATES[uf].name : 'Sem estado'}</span>
      </div>
    </div>

    ${renderClubAttributesHtml(club)}

    <section class="club-season" id="clubSeasonSection">${renderClubSeasonHtml(state, club)}</section>

    <h3 class="card-title club-history-title">Temporadas anteriores</h3>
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
   MODAL DE CONFIGURAÇÕES EXPANDIDO (VISUAL, CARREIRA & SAVE)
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

  const followed = getClubById(state, state?.followedClubId);
  const previewClub = followed && !followed.crest?.customSvg
    ? followed
    : state?.clubs?.find(c => !c.crest?.customSvg) || null;
  const crestPreviewHtml = styleId => previewClub
    ? `<span class="crest-style-preview ${styleId === 'crisp' ? 'is-crisp' : ''}" ${styleId === 'retro' ? 'data-crest-style="retro"' : ''}>${renderCrest(previewClub, 46, styleId)}${renderCrest(previewClub, 22, styleId)}</span>`
    : '';
  const crestCardsHtml = Object.values(CREST_STYLES).map(cs => `
    <button
      type="button"
      class="settings-choice-card ${prefs.crestStyle === cs.id ? 'active' : ''}"
      data-action="set-pref"
      data-pref-key="crestStyle"
      data-pref-val="${cs.id}"
    >
      ${crestPreviewHtml(cs.id)}
      <span class="settings-choice-title">${escapeHtml(cs.name)}</span>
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
      <button type="button" class="btn btn-sm" data-action="reset-prefs" title="Voltar para Dia de Jogo + Híbrida SNES + Escudos 16-bit">${renderIcon('reset', { size: 15 })} Restaurar Padrões</button>
    </div>

    <div class="settings-pref-grid-2">
      ${themeCardsHtml}
    </div>

    <div class="settings-pref-grid-3">
      ${fontCardsHtml}
    </div>

    <div class="settings-crest-grid">
      ${crestCardsHtml}
    </div>
    <p class="settings-choice-note">Pixel e Relevo valem para os escudos padrão. Escudos com SVG próprio não mudam.</p>

    <div class="settings-toggles-list">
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

    ${isPureMode(state) ? '' : `<hr class="settings-divider" />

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
    </div>`}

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
      Build <strong>${escapeHtml(BUILD_INFO.label)}</strong> • Save <strong>v${state.saveVersion}</strong> • Temporada <strong>${state.year}</strong> • Universo: <strong>${legacy ? `${state.clubs.length} clubes (legado 4×8)` : `${state.clubs.length} clubes (4 Séries de 20)`}</strong>.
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
      <strong>Diagnóstico do Motor (F12):</strong> Abra o Console do navegador e execute <code>runDiagnostics(50)</code> (ou ative o Painel Modo Dev via <code>?dev=1</code> / <code>toggleDevMode()</code>) para validar 50 temporadas completas, Modo Carreira, ícones, visor pixel-art, pênaltis, táticas e calibração.
    </div>
  `, { wide: true });
}

/**
 * Bloco da janela de importação (target: 'new' ou 'replace'), com a própria lista de clubes:
 * 'new' usa as divisões originais, porque é assim que um novo universo começa;
 * 'replace' usa as divisões do save em andamento.
 */
function renderImportClubOptionHtml({ target, optionsHtml, divIdx, icon, title, divLabel, slotLabel, buttonIcon, buttonText, extraHtml = '' }) {
  const isNew = target === 'new';
  const divOptions = DIV_NAMES.map((n, i) =>
    `<option value="${i}" ${i === divIdx ? 'selected' : ''}>${n}</option>`
  ).join('');

  return `
    <div style="background:var(--bg-card); border:2px solid var(${isNew ? '--pitch' : '--border'}); border-radius:var(--radius-sm); padding:12px; margin-bottom:10px;">
      <div style="display:flex; align-items:center; gap:6px; font-size:13.5px; font-weight:800; margin-bottom:8px;">${renderIcon(icon, { size: 18 })} ${title}</div>
      <div class="import-club-form" style="margin-bottom:10px;">
        <div class="import-club-field">
          <label for="importClubDiv-${target}">${divLabel}</label>
          <select id="importClubDiv-${target}" class="input-select" data-action="change-import-club-div" data-import-target="${target}">
            ${divOptions}
          </select>
        </div>
        <div class="import-club-field">
          <label for="importClubSlot-${target}">${slotLabel}</label>
          <select id="importClubSlot-${target}" class="input-select">
            ${optionsHtml}
          </select>
        </div>
      </div>
      ${extraHtml}
      <button type="button" class="btn ${isNew ? 'btn-primary' : ''}" data-action="confirm-import-club-${target}">
        ${renderIcon(buttonIcon, { size: 16 })} ${buttonText}
      </button>
    </div>`;
}

export function updateImportClubSlotOptions(state, target, divIdx) {
  const sel = document.getElementById(`importClubSlot-${target}`);
  if (sel) {
    sel.innerHTML = target === 'new'
      ? renderNewUniverseOptionsHtml(INITIAL_CLUBS_DATA, uiState.pendingClubImport, divIdx)
      : renderSaveClubOptionsHtml(state, uiState.pendingClubImport, divIdx);
  }
  refreshStrengthChoice();
}

export function openImportClubModal(state, clubData) {
  uiState.pendingClubImport = clubData;
  const targetDiv = Number.isInteger(clubData.div) && clubData.div >= 0 && clubData.div <= 3 ? clubData.div : 0;
  const replaceDiv = findMatchingClub(state, clubData)?.div ?? targetDiv;
  const hasCustomSvg = Boolean(clubData.crest && clubData.crest.customSvg);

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

    ${renderImportClubOptionHtml({
      target: 'new',
      optionsHtml: renderNewUniverseOptionsHtml(INITIAL_CLUBS_DATA, clubData, targetDiv),
      divIdx: targetDiv,
      icon: 'spark',
      title: `Iniciar Novo Universo (${INITIAL_YEAR}) com este Clube`,
      divLabel: 'Divisão de estreia',
      slotLabel: 'Substituir qual clube?',
      buttonIcon: 'play',
      buttonText: 'Criar Novo Universo'
    })}
    ${renderImportClubOptionHtml({
      target: 'replace',
      optionsHtml: renderSaveClubOptionsHtml(state, clubData, replaceDiv),
      divIdx: replaceDiv,
      icon: 'swap',
      title: 'Atualizar Clube no Save Atual (mantém tabela e histórico)',
      divLabel: 'Divisão no save atual',
      slotLabel: 'Clube a atualizar',
      buttonIcon: 'swap',
      buttonText: 'Atualizar no Save Atual',
      extraHtml: renderStrengthChoiceHtml()
    })}
  `);

  document.getElementById('importClubSlot-replace')?.addEventListener('change', refreshStrengthChoice);
  initStrengthChoice(() => readSelectedClub(state, 'importClubSlot-replace'), clubData, state);
}

/* ==========================================================================
   RENDER PRINCIPAL (TOPBAR ENXUTA + TRAVA DURANTE PARTIDA + ABA ATIVA)
   ========================================================================== */
export function renderApp(state) {
  const seasonLabel = document.getElementById('topbarSeasonLabel');
  if (seasonLabel) seasonLabel.textContent = `Temporada ${state.year}`;

  const seasonFinished = state.dateIndex >= state.calendar.length;
  const isLiveRunning = Boolean(uiState.live && !uiState.live.completed);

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

  const walletPill = document.getElementById('walletPill');
  if (walletPill) {
    const hasWallet = !isPureMode(state) && state.followedClubId !== null;
    walletPill.classList.toggle('hidden', !hasWallet);
    walletPill.classList.toggle('is-locked', isLiveRunning);
    if (hasWallet) walletPill.innerHTML = `${renderIcon('coin', { size: 18 })} <span>Seu bolso</span> <strong class="num">${formatCash(state.career.managerStats.wallet)}</strong>`;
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
    btnWatchLive.disabled = seasonFinished || isLiveRunning || !isMatchDate(state.calendar[state.dateIndex]);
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
    if (tab.dataset.tab === 'board') tab.classList.toggle('hidden', isPureMode(state));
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