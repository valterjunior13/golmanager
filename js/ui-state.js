/* ==========================================================================
   ESTADO COMPARTILHADO DE INTERFACE, TOAST & HELPERS DE NAVEGAÇÃO
   Extraído de js/ui.js na Sprint 9 (v1.1) para eliminar imports circulares.
   ========================================================================== */

import { getClubById, getLastPlayedDateIndex } from './engine.js';
import { getPrefs } from './prefs.js';
import { COMMENTATOR_STYLES } from './commentary.js';
import {
  escapeHtml,
  TACTIC_ICON_MAP,
  CHANNEL_ICON_MAP,
  renderIcon,
  renderTextWithIcons
} from './icons.js';

const LIVE_SPEED_SESSION_KEY = 'golmanager_live_speed_v1';

function loadSessionLiveSpeed() {
  try {
    const raw = Number(sessionStorage.getItem(LIVE_SPEED_SESSION_KEY));
    if (raw === 1 || raw === 2 || raw === 4) return raw;
  } catch (e) {
    // Ignora bloqueios de sessionStorage
  }
  return 1;
}

export const uiState = {
  screen: 'app',              // 'splash' | 'menu' | 'app'
  panelCenter: 'team',        // coluna do centro do painel: 'team' | 'round'
  panelSide: 'summary',       // coluna da direita: 'summary' | 'table' | 'news'
  panelAttribute: 0,          // atributo aberto na coluna da esquerda, na ordem de ATTRIBUTES
  lastResult: null,           // { year, dateIdx, before, after }: posição do clube antes e depois do último jogo
  centralDiv: 0,              // série aberta na aba Rodada: 0 | 1 | 2 | 3
  centralTableDiv: 0,         // 0 | 1 | 2 | 3
  centralDateIndex: null,     // null = data atual | 0..N-1
  agendaFilter: 'all',        // 'all' | 'league' | 'cup' | 'supercup'
  agendaYear: null,           // ano aberto na Agenda; null = o ano em curso
  duelClubId: null,           // adversário aberto no Confronto direto
  rivalSearch: '',            // escolha do rival: busca, aba ('suggested' | '0' a '3' | 'all') e escudo marcado
  rivalDiv: 'suggested',
  rivalPickId: null,
  marketAttribute: 0,         // atributo que o jogador procura no Mercado, na ordem de ATTRIBUTES
  tableDiv: 0,
  tableRound: 0,
  cupView: null,              // null (auto) | 'prelim' | 'final'
  cupPrelimStage: 0,          // 0 | 1 | 2
  cupSearch: '',
  chartDiv: 0,
  chartFilter: 'all',         // 'top' | 'bottom' | 'neighbors' | 'custom' | 'all'
  chartSelectedIds: [],
  chartShowAllColors: false,  // Evolução: só o meu clube em cor (padrão) ou todos; não é salvo
  chartClubId: 0,
  gazettePage: 'front',       // página aberta do Jogada!: 'front' | 'tables' | 'club' | 'tunnel'
  mapDiv: 'all',              // 'all' | 0 | 1 | 2 | 3 (Mapa dos Clubes)
  profileGamesFilter: 'all',  // 'all' | 'league' | 'cup' | 'supercup' (Perfil do Clube)
  rankingMode: 'national',    // 'national' | 'allTime' | 'serieA' | 'cup'
  rankingDivFilter: 'all',    // 'all' | '0' | '1' | '2' | '3'
  rankingSearch: '',
  clubsDiv: '0',              // 'all' | '0' | '1' | '2' | '3' (janela Clubes)
  clubsSearch: '',
  clubsSort: 'pos',           // 'pos' | 'str' | chave de ATTRIBUTES
  selectorSearch: '',
  selectorDivFilter: '0',     // '0' | '1' | '2' | '3' | 'all'
  selectorSelectedId: null,
  selectorHoverId: null,
  pendingClubImport: null,
  legacyBannerDismissed: false,
  theme: 'light',
  fontMode: 'hybrid',
  crestStyle: 'retro',
  scanlines: false,
  soundEnabled: true,
  uiClicksEnabled: true,
  skipIntro: false,
  feedCollapsed: false,       // lance a lance recolhido na Tela de Partida
  liveSpeed: loadSessionLiveSpeed(),
  commentatorStyle: 'classico',
  live: null
};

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

export function syncUiWithPrefs(prefs = getPrefs()) {
  uiState.theme = prefs.theme;
  uiState.fontMode = prefs.fontMode;
  uiState.crestStyle = prefs.crestStyle;
  uiState.scanlines = Boolean(prefs.scanlines);
  uiState.soundEnabled = prefs.soundEnabled;
  uiState.uiClicksEnabled = prefs.uiClicksEnabled;
  uiState.skipIntro = prefs.skipIntro;
  uiState.commentatorStyle = prefs.commentatorStyle;
}

export function renderResponsiveClubName(club, extraClass = '') {
  const cls = extraClass ? ` ${extraClass}` : '';
  return `<span class="club-label-full${cls}">${escapeHtml(club.name)}</span><span class="club-label-short${cls}">${escapeHtml(club.abbr)}</span>`;
}

/** Faz de um elemento com o nome do clube um atalho para o Perfil, pelo mouse e pelo teclado. */
export const clubLinkAttrs = ({ id }) => `role="button" tabindex="0" data-action="open-club-modal" data-club-id="${id}"`;

const CHEVRONS = { '-1': '15 18 9 12 15 6', 1: '9 18 15 12 9 6' };

/** Setas < > em volta de um rótulo. `prev` e `next` dizem o que cada uma faz; hasArrowKeys cita a tecla no aviso. */
export function renderStepperHtml({ action, labelHtml, labelClass = '', prev, next, isFirst, isLast, hasArrowKeys = false }) {
  const button = (delta, label, key, isDisabled) => `
      <button type="button" class="btn stepper-btn" data-action="${action}" data-delta="${delta}" ${isDisabled ? 'disabled' : ''} title="${label}${hasArrowKeys ? ` (${key})` : ''}" aria-label="${label}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="${CHEVRONS[delta]}"></polyline></svg></button>`;
  return `
    <div class="stepper-nav">
      ${button(-1, prev, '←', isFirst)}
      <span class="stepper-label ${labelClass}">${labelHtml}</span>
      ${button(1, next, '→', isLast)}
    </div>`;
}

export function getChannelIconKey(styleId) {
  return COMMENTATOR_STYLES[styleId]?.icon || CHANNEL_ICON_MAP[styleId] || 'tv';
}

export function getTacticIconKey(tacticId) {
  return TACTIC_ICON_MAP[tacticId] || 'tactic-equilibrado';
}

export function matchesClubFilter(club, query, divFilter) {
  if (divFilter !== 'all' && String(club.div) !== divFilter) return false;
  if (!query) return true;
  return (
    club.name.toLowerCase().includes(query) ||
    club.abbr.toLowerCase().includes(query) ||
    (club.city && club.city.toLowerCase().includes(query))
  );
}

export function getDefaultCentralDateIndex(state) {
  const total = Array.isArray(state.calendar) ? state.calendar.length : 0;
  if (total === 0) return 0;
  // Os resultados mais recentes; antes do primeiro jogo do ano, a data que vem
  const lastPlayed = getLastPlayedDateIndex(state);
  return lastPlayed >= 0 ? lastPlayed : state.dateIndex;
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

export function syncUiWithFollowedClub(state) {
  if (state.followedClubId !== null) {
    const club = getClubById(state, state.followedClubId);
    if (club) {
      uiState.centralDiv = club.div;
      uiState.centralTableDiv = club.div;
      uiState.tableDiv = club.div;
      uiState.clubsDiv = String(club.div);
      uiState.chartDiv = club.div;
      uiState.chartClubId = club.id;
    }
  } else if (!getClubById(state, uiState.chartClubId) && state.clubs[0]) {
    uiState.chartClubId = state.clubs[0].id;
  }
  syncTableRoundToLatest(state);
}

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