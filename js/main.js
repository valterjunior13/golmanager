/* ==========================================================================
   PONTO DE ENTRADA (SPLASH, MENU INICIAL SNES, EVENTOS, ÁUDIO 16-BIT & ATALHOS)
   Sprint 6.5 (v0.8.5): Toasts com ícones pixel-art (js/icons.js), montagem de
   slots SVG no boot e textos atualizados para Jogada! e as 3 emissoras.
   ========================================================================== */

import { TACTICS_ORDER } from './config.js';
import {
  loadState,
  saveState,
  createNewUniverse,
  createUniverseWithCustomClub,
  injectClubIntoExistingState,
  validateLeaguePack80,
  parseImportedSave,
  parseClubOrPackJson
} from './state.js';
import {
  executeCurrentDate,
  simulateRemainingSeason,
  advanceToNextSeason,
  simulateMultipleSeasons,
  getClubById,
  setLiveMatchTactic,
  stepLiveMatchMinute,
  finalizeLiveMatch
} from './engine.js';
import {
  COMMENTATOR_STYLES,
  narrateMatchEvent,
  evaluateMatchAnomaly,
  buildRoundGazette
} from './commentary.js';
import { runDiagnostics } from './diagnostics.js';
import {
  FONT_MODES,
  CREST_STYLES,
  loadPrefs,
  getPrefs,
  applyPrefsToDocument,
  updatePref,
  resetPrefsToDefault
} from './prefs.js';
import {
  unlockAudio,
  playClickSound,
  playConfirmSound,
  playCancelSound,
  playTacticSound,
  playWhistleSound,
  playGoalSound,
  playIntroJingle,
  playTitleFanfare
} from './audio.js';
import {
  uiState,
  syncUiWithPrefs,
  mountStaticBrandLogos,
  renderStartMenu,
  findFollowedMatchOnDate,
  renderApp,
  updateLiveView,
  updateCupPrelimView,
  updateRankingTableView,
  updateClubSelectorView,
  selectClubInPicker,
  hoverClubInPicker,
  clearClubPickerHover,
  updateImportClubSlotOptions,
  syncTableRoundToLatest,
  syncUiWithFollowedClub,
  getDefaultCentralDateIndex,
  getCentralViewDateIndex,
  setLiveSpeed,
  showToast,
  prepareLiveSimulation,
  stopLiveTimer,
  openClubModal,
  openClubSelectorModal,
  openManualModal,
  openGazetteModal,
  openSeasonSummaryModal,
  openImportClubModal,
  openSettingsModal,
  closeModal
} from './ui.js';

const ACTIVE_MATCH_KEY = 'golmanager_active_match_v1';

let state = loadState();
let splashHoldTimer = null;
let splashFadeTimer = null;

// Expõe suíte de validação no Console (F12)
window.runDiagnostics = runDiagnostics;

function isActiveLiveMatchRunning() {
  return Boolean(uiState.live && !uiState.live.completed);
}

/* ==========================================================================
   CONTROLE DE TELAS (SPLASH → MENU INICIAL SNES → APP DO CAMPEONATO)
   ========================================================================== */
function clearSplashTimers() {
  if (splashHoldTimer) {
    clearTimeout(splashHoldTimer);
    splashHoldTimer = null;
  }
  if (splashFadeTimer) {
    clearTimeout(splashFadeTimer);
    splashFadeTimer = null;
  }
}

function setActiveScreen(screenName) {
  uiState.screen = screenName;
  const splashEl = document.getElementById('splashScreen');
  const menuEl = document.getElementById('startMenuScreen');
  const appEl = document.getElementById('appShell');

  if (splashEl) {
    splashEl.classList.toggle('hidden', screenName !== 'splash');
    if (screenName !== 'splash') {
      splashEl.classList.remove('fade-out');
    }
  }
  if (menuEl) {
    menuEl.classList.toggle('hidden', screenName !== 'menu');
  }
  if (appEl) {
    appEl.classList.toggle('hidden', screenName !== 'app');
  }
}

function showStartMenu() {
  clearSplashTimers();
  closeModal();
  setActiveScreen('menu');
  renderStartMenu(state);
}

function enterGameApp(options = {}) {
  clearSplashTimers();
  setActiveScreen('app');
  renderApp(state);

  const missingClub = state.followedClubId === null || !getClubById(state, state.followedClubId);
  if (options.highlightClubId != null) {
    openClubSelectorModal(state, {
      isInitialSetup: Boolean(state.needsClubSelection || missingClub),
      highlightClubId: options.highlightClubId
    });
  } else if (state.needsClubSelection || missingClub) {
    openClubSelectorModal(state, { isInitialSetup: true });
  }
}

function startSplashSequence() {
  clearSplashTimers();
  setActiveScreen('splash');
  playIntroJingle();

  const splashEl = document.getElementById('splashScreen');
  splashHoldTimer = setTimeout(() => {
    if (uiState.screen !== 'splash') return;
    if (splashEl) splashEl.classList.add('fade-out');
    splashFadeTimer = setTimeout(() => {
      if (uiState.screen === 'splash') {
        showStartMenu();
      }
    }, 240);
  }, 1250);
}

function skipSplashToMenu() {
  if (uiState.screen !== 'splash') return;
  clearSplashTimers();
  playClickSound();
  showStartMenu();
}

function refreshActiveSurfaceAfterPrefChange(reopenSettings = false) {
  const modalBox = document.getElementById('modalBox');
  const prevScrollTop = modalBox ? modalBox.scrollTop : 0;

  if (uiState.screen === 'menu') {
    renderStartMenu(state);
  } else if (uiState.screen === 'app' && (!uiState.live || uiState.live.completed)) {
    renderApp(state);
  }

  if (reopenSettings) {
    openSettingsModal(state);
    const updatedBox = document.getElementById('modalBox');
    if (updatedBox) updatedBox.scrollTop = prevScrollTop;
  }
}

/* ==========================================================================
   PERSISTÊNCIA ANTI-F5 DA PARTIDA EM ANDAMENTO (ZERO SAVE-SCUM)
   ========================================================================== */
function saveActiveMatchSnapshot() {
  const live = uiState.live;
  if (!live || !live.isMatchScreen || !live.matchSession || live.completed) return;
  try {
    const payload = {
      year: state.year,
      dateIndex: state.dateIndex,
      followedClubId: state.followedClubId,
      live: {
        isMatchScreen: true,
        completed: false,
        dateObj: live.dateObj,
        minute: live.minute,
        paused: Boolean(live.paused),
        isHalftime: Boolean(live.isHalftime),
        speed: live.speed,
        precomputed: live.precomputed,
        matchSession: live.matchSession,
        feed: live.feed,
        showOthers: Boolean(live.showOthers),
        matches: live.matches
      }
    };
    localStorage.setItem(ACTIVE_MATCH_KEY, JSON.stringify(payload));
  } catch (e) {
    // Ignora bloqueios ou quota de storage
  }
}

function clearActiveMatchSnapshot() {
  try {
    localStorage.removeItem(ACTIVE_MATCH_KEY);
  } catch (e) {
    // Ignora
  }
}

function restoreActiveMatchSnapshot() {
  try {
    const raw = localStorage.getItem(ACTIVE_MATCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      parsed.year !== state.year ||
      parsed.dateIndex !== state.dateIndex ||
      parsed.followedClubId !== state.followedClubId ||
      state.dateIndex >= state.calendar.length ||
      !parsed.live ||
      !parsed.live.matchSession
    ) {
      clearActiveMatchSnapshot();
      return null;
    }
    return {
      ...parsed.live,
      paused: true,
      timerId: null,
      feedDirty: true,
      goalFlash: false
    };
  } catch (e) {
    clearActiveMatchSnapshot();
    return null;
  }
}

function persistAndRender() {
  const res = saveState(state);
  if (res && !res.ok && res.quotaExceeded) {
    showToast('Limite do localStorage atingido! Exporte um backup em Configurações.', 'warning');
  }
  if (uiState.screen === 'menu') {
    renderStartMenu(state);
  } else {
    renderApp(state);
  }
}

function resetUiToFreshUniverse(nextState, highlightClubId = null) {
  stopLiveTimer();
  clearActiveMatchSnapshot();
  uiState.live = null;
  state = nextState;
  uiState.activeTab = 'central';
  uiState.centralDateIndex = null;
  uiState.centralTableDiv = 0;
  uiState.tableDiv = 0;
  uiState.cupView = null;
  uiState.cupPrelimStage = 0;
  uiState.cupSearch = '';
  uiState.chartDiv = 0;
  uiState.chartSelectedIds = [];
  uiState.chartClubId = state.clubs[0]?.id ?? 0;
  uiState.legacyBannerDismissed = false;
  syncTableRoundToLatest(state);
  closeModal();
  setActiveScreen('app');
  persistAndRender();

  if (state.needsClubSelection || state.followedClubId === null) {
    openClubSelectorModal(state, { isInitialSetup: true, highlightClubId });
  }
}

/* ==========================================================================
   CONTROLE DO MODO AO VIVO (HÍBRIDO + INTERVALO 45' + ANTI-F5)
   ========================================================================== */
function pushFeedLines(live, lines) {
  if (!live || !Array.isArray(lines) || lines.length === 0) return;
  for (let i = 0; i < lines.length; i++) {
    live.feed.unshift(lines[i]);
  }
  if (live.feed.length > 85) {
    live.feed.length = 85;
  }
  live.feedDirty = true;
}

function advanceParallelMatchesToMinute(live, targetMinute) {
  let anyGoal = false;
  live.matches.forEach(lm => {
    lm.flash = false;
    const newGoals = lm.res.events.filter(ev => ev.min === targetMinute);
    if (newGoals.length > 0) {
      newGoals.forEach(ev => {
        if (ev.side === 'home') lm.curH += 1;
        else lm.curA += 1;
        lm.shownEvents.push(ev);
      });
      lm.flash = true;
      anyGoal = true;
    }
  });
  return anyGoal;
}

function finishLiveSimulation() {
  const live = uiState.live;
  if (!live || live.completed) return;

  stopLiveTimer();
  clearActiveMatchSnapshot();

  if (live.isMatchScreen && live.matchSession) {
    const s = live.matchSession;
    const wasSkipped = s.minute < 90;
    const finalRes = finalizeLiveMatch(s);
    s.anomaly = evaluateMatchAnomaly(s);

    const importantTypes = new Set(['goal', 'red_card', 'penalties', 'fulltime']);
    for (const ev of finalRes.extraEvents) {
      if (!wasSkipped || importantTypes.has(ev.type)) {
        const lines = narrateMatchEvent(ev, s, uiState.commentatorStyle);
        pushFeedLines(live, lines);
      }
    }

    live.matches.forEach(lm => {
      lm.curH = lm.res.hg;
      lm.curA = lm.res.ag;
      lm.shownEvents = [...lm.res.events];
      lm.flash = false;
    });

    live.precomputed[s.matchKey] = {
      hg: finalRes.hg,
      ag: finalRes.ag,
      ph: finalRes.ph,
      pa: finalRes.pa,
      winnerId: finalRes.winnerId,
      events: finalRes.events
    };

    const dateRes = executeCurrentDate(state, live.precomputed);
    if (dateRes) {
      state.gazette = buildRoundGazette(state, dateRes, {
        matchAnomaly: s.anomaly,
        liveSession: s
      });
    }

    live.minute = 90;
    live.paused = false;
    live.isHalftime = false;
    live.completed = true;
    live.goalFlash = false;
    uiState.centralDateIndex = null;
    syncTableRoundToLatest(state);
    playWhistleSound();
    showToast('Fim de jogo! Confira a repercussão no Jogada!.', 'newspaper');
    persistAndRender();
    return;
  }

  // Ao Vivo da rodada quando o clube do jogador não entra em campo
  const precomputed = live.precomputed;
  uiState.live = null;
  const dateRes = executeCurrentDate(state, precomputed);
  if (dateRes) {
    state.gazette = buildRoundGazette(state, dateRes);
  }
  uiState.centralDateIndex = null;
  syncTableRoundToLatest(state);
  playWhistleSound();
  showToast('Fim de jogo! Resultados consolidados.', 'flag');
  persistAndRender();
}

function tickLiveSimulation() {
  const live = uiState.live;
  if (!live || live.paused || live.completed) return;

  live.minute += 1;

  if (live.isMatchScreen && live.matchSession) {
    live.goalFlash = false;
    const stepEvs = stepLiveMatchMinute(live.matchSession);
    let userScored = false;
    let oppScored = false;
    let isHalftime = false;

    for (const ev of stepEvs) {
      if (ev.type === 'goal') {
        live.goalFlash = true;
        if (ev.side === live.matchSession.userSide) userScored = true;
        else oppScored = true;
      } else if (ev.type === 'halftime') {
        isHalftime = true;
      }
      const lines = narrateMatchEvent(ev, live.matchSession, uiState.commentatorStyle);
      pushFeedLines(live, lines);
    }

    advanceParallelMatchesToMinute(live, live.minute);

    if (userScored) playGoalSound(true);
    else if (oppScored) playGoalSound(false);

    // Pausa automática no intervalo (45') para ajustes táticos do 2º tempo
    if (isHalftime) {
      live.paused = true;
      live.isHalftime = true;
      playWhistleSound();
      saveActiveMatchSnapshot();
      updateLiveView(state);
      showToast('Intervalo (45\')! Ajuste sua tática e clique para iniciar o 2º tempo.', 'clock');
      return;
    }

    if (live.minute >= 90) {
      finishLiveSimulation();
      return;
    }

    saveActiveMatchSnapshot();
    updateLiveView(state);
    return;
  }

  // Ao Vivo da rodada (data em que o clube do jogador não atua)
  const anyGoal = advanceParallelMatchesToMinute(live, live.minute);
  if (anyGoal) playGoalSound(true);

  if (live.minute >= 90) {
    finishLiveSimulation();
    return;
  }

  updateLiveView(state);
}

function restartLiveInterval() {
  stopLiveTimer();
  if (!uiState.live || uiState.live.completed) return;
  // Modo Comandar mais cadenciado (420ms = ~38s em 1x, ~19s em 2x, ~9.5s em 4x)
  const baseMs = uiState.live.isMatchScreen ? 420 : 160;
  const ms = Math.round(baseMs / uiState.live.speed);
  uiState.live.timerId = setInterval(tickLiveSimulation, ms);
}

function startWatchLive() {
  if (state.dateIndex >= state.calendar.length) return;
  if (isActiveLiveMatchRunning()) return;
  if (uiState.live && uiState.live.completed) {
    uiState.live = null;
  }

  uiState.activeTab = 'central';
  uiState.centralDateIndex = null;
  uiState.live = prepareLiveSimulation(state);
  if (!uiState.live) return;
  saveActiveMatchSnapshot();
  playWhistleSound();
  renderApp(state);
  restartLiveInterval();
}

function toggleLivePause() {
  const live = uiState.live;
  if (!live || live.completed) return;

  if (live.isHalftime) {
    live.isHalftime = false;
    live.paused = false;
    playWhistleSound();
  } else {
    live.paused = !live.paused;
    playClickSound();
  }

  saveActiveMatchSnapshot();
  updateLiveView(state);
}

function applyLiveTacticChange(tacticId) {
  const live = uiState.live;
  if (!live || !live.isMatchScreen || !live.matchSession || live.completed) return;

  const res = setLiveMatchTactic(live.matchSession, tacticId);
  if (!res.changed) return;

  uiState.lastTactic = tacticId;
  playTacticSound();
  if (res.shouldLog) {
    const lines = narrateMatchEvent(
      {
        type: 'tactic_change',
        min: live.matchSession.minute,
        side: live.matchSession.userSide,
        tacticId
      },
      live.matchSession,
      uiState.commentatorStyle
    );
    pushFeedLines(live, lines);
  }
  saveActiveMatchSnapshot();
  updateLiveView(state);
}

function runQuickSimRound() {
  if (uiState.live && uiState.live.completed) {
    uiState.live = null;
  }
  if (state.dateIndex >= state.calendar.length || uiState.live) return;

  const dateRes = executeCurrentDate(state);
  if (dateRes) {
    state.gazette = buildRoundGazette(state, dateRes);
  }
  uiState.centralDateIndex = null;
  syncTableRoundToLatest(state);
  playWhistleSound();
  persistAndRender();
}

function skipToNextFollowedClubMatch() {
  if (uiState.live && uiState.live.completed) {
    uiState.live = null;
  }
  if (isActiveLiveMatchRunning() || state.dateIndex >= state.calendar.length) return;
  if (state.followedClubId === null) return;

  let skipped = 0;
  let lastRes = null;

  while (state.dateIndex < state.calendar.length) {
    const nextDate = state.calendar[state.dateIndex];
    if (findFollowedMatchOnDate(state, nextDate)) {
      break;
    }
    lastRes = executeCurrentDate(state);
    skipped += 1;
  }

  if (skipped === 0) return;

  if (lastRes) {
    state.gazette = buildRoundGazette(state, lastRes);
  }

  uiState.centralDateIndex = null;
  syncTableRoundToLatest(state);
  playWhistleSound();

  if (state.dateIndex >= state.calendar.length) {
    showToast(`${skipped} data(s) simulada(s) — Temporada ${state.year} encerrada!`, 'flag');
  } else {
    showToast(`${skipped} data(s) simulada(s) — Próximo jogo do seu clube pronto!`, 'fast-forward');
  }
  persistAndRender();
}

/* ==========================================================================
   EXPORTAÇÃO, IMPORTAÇÃO (SAVE, CLUBE ÚNICO & PACK DE LIGA)
   ========================================================================== */
function exportSaveJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `golmanager_save_${state.year}.json`;
  a.click();
  URL.revokeObjectURL(url);
  playConfirmSound();
  showToast('Save exportado com sucesso!', 'download');
}

function handleImportFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = parseImportedSave(reader.result);
      stopLiveTimer();
      clearActiveMatchSnapshot();
      uiState.live = null;
      state = imported;
      uiState.centralDateIndex = null;
      uiState.cupView = null;
      uiState.cupPrelimStage = 0;
      uiState.chartSelectedIds = [];
      uiState.legacyBannerDismissed = false;
      syncUiWithFollowedClub(state, true);
      closeModal();
      setActiveScreen('app');
      persistAndRender();
      playConfirmSound();
      showToast(`Save importado (Temporada ${state.year}, v${state.saveVersion})!`, 'backup');
      if (state.followedClubId === null || !getClubById(state, state.followedClubId)) {
        openClubSelectorModal(state, { isInitialSetup: true });
      }
    } catch (err) {
      showToast('Erro ao importar arquivo JSON de save.', 'warning');
    }
  };
  reader.readAsText(file);
}

function handleImportClubOrPackFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const res = parseClubOrPackJson(reader.result);
      if (res.kind === 'save') {
        stopLiveTimer();
        clearActiveMatchSnapshot();
        uiState.live = null;
        state = res.state;
        syncUiWithFollowedClub(state, true);
        closeModal();
        setActiveScreen('app');
        persistAndRender();
        playConfirmSound();
        showToast(`Save completo importado (Temporada ${state.year})!`, 'backup');
        if (state.followedClubId === null || !getClubById(state, state.followedClubId)) {
          openClubSelectorModal(state, { isInitialSetup: true });
        }
        return;
      }

      if (res.kind === 'club') {
        playClickSound();
        openImportClubModal(state, res.club);
        return;
      }

      if (res.kind === 'pack') {
        const check = validateLeaguePack80(res.clubs);
        if (!check.ok) {
          showToast(`Pack inválido: ${check.errors[0]}`, 'warning');
          return;
        }
        if (!window.confirm('Iniciar um novo universo em 2026 com este Pack de 80 clubes (20 por série)? O save atual será substituído.')) {
          return;
        }
        const nextState = createNewUniverse(check.normalizedClubs, { needsClubSelection: true });
        resetUiToFreshUniverse(nextState);
        playConfirmSound();
        showToast('Pack de 80 clubes carregado! Escolha seu clube.', 'check');
      }
    } catch (err) {
      showToast('Erro ao importar arquivo: formato JSON inválido.', 'warning');
    }
  };
  reader.readAsText(file);
}

function resetToFresh80Universe(confirmMessage) {
  if (confirmMessage && !window.confirm(confirmMessage)) return;
  const nextState = createNewUniverse(null, { needsClubSelection: true });
  resetUiToFreshUniverse(nextState);
  playConfirmSound();
  showToast('Novo universo de 80 clubes iniciado! Escolha seu time.', 'spark');
}

function applyClubSelection(rawClubId) {
  const club = getClubById(state, Number(rawClubId));
  if (!club) return;

  state.needsClubSelection = false;
  state.followedClubId = club.id;
  uiState.centralTableDiv = club.div;
  if (uiState.centralDiv !== 'all') {
    uiState.centralDiv = club.div;
  }
  uiState.tableDiv = club.div;
  uiState.chartDiv = club.div;
  uiState.chartClubId = club.id;
  uiState.selectorIsInitial = false;
  closeModal();
  setActiveScreen('app');
  persistAndRender();
  playConfirmSound();
  showToast(`Comandando ${club.name}!`, 'star-full');
}

function stepCentralDate(delta) {
  if (uiState.live) return;
  const totalDates = state.calendar.length;
  if (totalDates === 0) return;
  const currentView = getCentralViewDateIndex(state);
  const nextIdx = Math.max(0, Math.min(totalDates - 1, currentView + delta));
  if (nextIdx === currentView) return;
  uiState.centralDateIndex = nextIdx === getDefaultCentralDateIndex(state) ? null : nextIdx;
  playClickSound();
  renderApp(state);
}

function stepTableRound(delta) {
  const league = state.leagues[uiState.tableDiv];
  const totalRounds = league && Array.isArray(league.rounds) ? league.rounds.length : 1;
  const nextRound = Math.max(0, Math.min(totalRounds - 1, uiState.tableRound + delta));
  if (nextRound === uiState.tableRound) return;
  uiState.tableRound = nextRound;
  playClickSound();
  renderApp(state);
}

/* ==========================================================================
   DELEGAÇÃO GLOBAL DE EVENTOS (ZERO ONCLICK INLINE)
   ========================================================================== */
function setupEventListeners() {
  // Desbloqueio silencioso do Web Audio API no primeiro gesto do usuário
  const unlockOnce = () => {
    unlockAudio();
    document.removeEventListener('pointerdown', unlockOnce);
    document.removeEventListener('keydown', unlockOnce);
  };
  document.addEventListener('pointerdown', unlockOnce, { passive: true });
  document.addEventListener('keydown', unlockOnce);

  document.addEventListener('click', evt => {
    if (evt.target && evt.target.id === 'modalBackdrop') {
      if (!uiState.selectorIsInitial) {
        playCancelSound();
        closeModal();
      }
      return;
    }

    const target = evt.target.closest('[data-action]');
    if (!target) return;

    const action = target.dataset.action;

    switch (action) {
      case 'skip-splash':
        skipSplashToMenu();
        break;

      case 'open-start-menu':
        if (isActiveLiveMatchRunning()) {
          showToast('Finalize a partida em andamento antes de voltar ao Menu Inicial.', 'warning');
          break;
        }
        if (uiState.live && uiState.live.completed) {
          uiState.live = null;
        }
        playClickSound();
        showStartMenu();
        break;

      case 'menu-continue':
        playConfirmSound();
        enterGameApp();
        break;

      case 'menu-new-universe': {
        const hasProgress = Boolean(
          state.dateIndex > 0 ||
          state.history.length > 0 ||
          state.followedClubId !== null
        );
        resetToFresh80Universe(
          hasProgress
            ? 'Iniciar um Novo Universo em 2026 com 80 clubes? O campeonato atual salvo no navegador será substituído.'
            : null
        );
        break;
      }

      case 'set-pref': {
        const key = target.dataset.prefKey;
        const val = target.dataset.prefVal;
        if (!key) break;
        const next = updatePref(key, val);
        syncUiWithPrefs(next);
        playClickSound();
        const modalOpen = !document.getElementById('modalBackdrop')?.classList.contains('hidden');
        refreshActiveSurfaceAfterPrefChange(modalOpen);

        if (key === 'commentatorStyle' && COMMENTATOR_STYLES[next.commentatorStyle]) {
          const ch = COMMENTATOR_STYLES[next.commentatorStyle];
          showToast(`Canal de transmissão: ${ch.name}`, ch.icon || 'tv');
        } else if (key === 'fontMode' && FONT_MODES[next.fontMode]) {
          showToast(`Tipografia: ${FONT_MODES[next.fontMode].name}`, 'font');
        } else if (key === 'crestStyle' && CREST_STYLES[next.crestStyle]) {
          showToast(`Escudos: ${CREST_STYLES[next.crestStyle].name}`, 'shield');
        } else if (key === 'theme') {
          showToast(
            next.theme === 'dark' ? 'Tema: Estádio Noturno' : 'Tema: Dia de Jogo',
            next.theme === 'dark' ? 'moon' : 'sun'
          );
        }
        break;
      }

      case 'toggle-pref': {
        const key = target.dataset.prefKey;
        if (!key) break;
        const cur = getPrefs();
        const next = updatePref(key, !cur[key]);
        syncUiWithPrefs(next);
        if (key === 'soundEnabled' && next.soundEnabled) {
          unlockAudio();
          playConfirmSound();
        } else {
          playClickSound();
        }
        const modalOpen = !document.getElementById('modalBackdrop')?.classList.contains('hidden');
        refreshActiveSurfaceAfterPrefChange(modalOpen);

        if (key === 'scanlines') {
          showToast(next.scanlines ? 'Scanlines CRT ativadas' : 'Scanlines CRT desativadas', 'crt');
        }
        break;
      }

      case 'reset-prefs': {
        const next = resetPrefsToDefault();
        syncUiWithPrefs(next);
        unlockAudio();
        playConfirmSound();
        const modalOpen = !document.getElementById('modalBackdrop')?.classList.contains('hidden');
        refreshActiveSurfaceAfterPrefChange(modalOpen);
        showToast('Padrões restaurados: Dia de Jogo • Híbrida SNES • Escudos 16-bit!', 'reset');
        break;
      }

      case 'toggle-sound': {
        const cur = getPrefs();
        const next = updatePref('soundEnabled', !cur.soundEnabled);
        syncUiWithPrefs(next);
        if (next.soundEnabled) {
          unlockAudio();
          playConfirmSound();
        }
        refreshActiveSurfaceAfterPrefChange(false);
        showToast(
          next.soundEnabled ? 'Áudio 16-bit ativado' : 'Áudio silenciado',
          next.soundEnabled ? 'sound-on' : 'sound-off'
        );
        break;
      }

      case 'toggle-theme': {
        const cur = getPrefs();
        const next = updatePref('theme', cur.theme === 'dark' ? 'light' : 'dark');
        syncUiWithPrefs(next);
        playClickSound();
        refreshActiveSurfaceAfterPrefChange(false);
        showToast(
          next.theme === 'dark' ? 'Tema: Estádio Noturno' : 'Tema: Dia de Jogo',
          next.theme === 'dark' ? 'moon' : 'sun'
        );
        break;
      }

      case 'cycle-font-mode': {
        const order = ['hybrid', 'pixel', 'clean'];
        const cur = getPrefs();
        const nextFont = order[(order.indexOf(cur.fontMode) + 1) % order.length];
        const next = updatePref('fontMode', nextFont);
        syncUiWithPrefs(next);
        playClickSound();
        refreshActiveSurfaceAfterPrefChange(false);
        showToast(`Tipografia: ${FONT_MODES[next.fontMode].name}`, 'font');
        break;
      }

      case 'sim-round':
        runQuickSimRound();
        break;

      case 'skip-to-next-club-match':
        skipToNextFollowedClubMatch();
        break;

      case 'watch-live':
        startWatchLive();
        break;

      case 'live-toggle-pause':
        toggleLivePause();
        break;

      case 'live-cycle-speed':
        if (uiState.live && !uiState.live.completed) {
          const nextSpeed = uiState.live.speed === 1 ? 2 : uiState.live.speed === 2 ? 4 : 1;
          uiState.live.speed = setLiveSpeed(nextSpeed);
          playClickSound();
          restartLiveInterval();
          saveActiveMatchSnapshot();
          updateLiveView(state);
        }
        break;

      case 'live-skip':
        finishLiveSimulation();
        break;

      case 'live-exit':
        stopLiveTimer();
        clearActiveMatchSnapshot();
        uiState.live = null;
        uiState.centralDateIndex = null;
        playClickSound();
        renderApp(state);
        break;

      case 'live-open-gazette':
        stopLiveTimer();
        clearActiveMatchSnapshot();
        uiState.live = null;
        uiState.centralDateIndex = null;
        playClickSound();
        renderApp(state);
        openGazetteModal(state);
        break;

      case 'set-live-tactic':
        applyLiveTacticChange(target.dataset.tactic);
        break;

      case 'toggle-live-others':
        if (uiState.live && uiState.live.isMatchScreen) {
          uiState.live.showOthers = !uiState.live.showOthers;
          playClickSound();
          const container = document.getElementById('matchOtherGamesList');
          if (container) {
            container.classList.toggle('hidden', !uiState.live.showOthers);
          }
          target.textContent = `${uiState.live.showOthers ? '▼ Ocultar' : '▶ Espiar'} Outros Jogos da Rodada (${uiState.live.matches.length})`;
          if (uiState.live.showOthers) {
            updateLiveView(state);
          }
        }
        break;

      case 'open-gazette':
        playClickSound();
        openGazetteModal(state);
        break;

      case 'sim-season': {
        if (uiState.live && uiState.live.completed) {
          uiState.live = null;
        }
        if (!uiState.live) {
          const lastRes = simulateRemainingSeason(state);
          if (lastRes) {
            state.gazette = buildRoundGazette(state, lastRes);
          }
          uiState.centralDateIndex = null;
          syncTableRoundToLatest(state);
          playTitleFanfare();
          showToast(`Temporada ${state.year} concluída! Clique em Encerrar Temporada.`, 'trophy-supercup');
          persistAndRender();
        }
        break;
      }

      case 'open-season-summary':
        if (isActiveLiveMatchRunning()) break;
        if (uiState.live && uiState.live.completed) {
          uiState.live = null;
        }
        if (state.dateIndex >= state.calendar.length) {
          playTitleFanfare();
          openSeasonSummaryModal(state);
        }
        break;

      case 'next-season': {
        if (uiState.live && uiState.live.completed) {
          uiState.live = null;
        }
        if (!uiState.live) {
          closeModal();
          advanceToNextSeason(state);
          uiState.centralDateIndex = null;
          uiState.cupView = null;
          uiState.cupPrelimStage = 0;
          uiState.chartSelectedIds = [];
          syncUiWithFollowedClub(state, true);
          playConfirmSound();
          showToast(`Temporada ${state.year} iniciada!`, 'play');
          persistAndRender();
        }
        break;
      }

      case 'sim-multi-seasons': {
        if (uiState.live && uiState.live.completed) {
          uiState.live = null;
        }
        if (!uiState.live) {
          const count = Number(target.dataset.count) || 5;
          closeModal();
          setActiveScreen('app');
          simulateMultipleSeasons(state, count);
          uiState.centralDateIndex = null;
          uiState.cupView = null;
          uiState.cupPrelimStage = 0;
          uiState.chartSelectedIds = [];
          syncUiWithFollowedClub(state, true);
          playWhistleSound();
          showToast(`${count} temporadas simuladas! Bem-vindo a ${state.year}.`, 'fast-forward');
          persistAndRender();
        }
        break;
      }

      case 'open-manual':
        uiState.selectorIsInitial = false;
        playClickSound();
        openManualModal(target.dataset.topic || 'overview');
        break;

      case 'switch-manual-tab':
        playClickSound();
        openManualModal(target.dataset.manualTab || 'overview');
        break;

      case 'switch-tab': {
        if (isActiveLiveMatchRunning()) {
          showToast('Finalize a partida em andamento antes de trocar de aba.', 'warning');
          break;
        }
        if (uiState.live && uiState.live.completed) {
          uiState.live = null;
        }
        const nextTab = target.dataset.tab || 'central';
        uiState.activeTab = nextTab;
        if (nextTab === 'tables') {
          syncTableRoundToLatest(state);
        }
        playClickSound();
        renderApp(state);
        break;
      }

      case 'step-central-date':
        stepCentralDate(Number(target.dataset.delta) || 0);
        break;

      case 'reset-central-date':
        if (!uiState.live) {
          uiState.centralDateIndex = null;
          playClickSound();
          renderApp(state);
        }
        break;

      case 'step-central-table-div': {
        const totalDivs = state.leagues.length;
        if (totalDivs === 0) break;
        const delta = Number(target.dataset.delta) || 0;
        uiState.centralTableDiv = Math.max(0, Math.min(totalDivs - 1, uiState.centralTableDiv + delta));
        playClickSound();
        renderApp(state);
        break;
      }

      case 'set-central-div': {
        const rawDiv = target.dataset.div;
        if (rawDiv === 'all') {
          uiState.centralDiv = 'all';
        } else {
          const divNum = Number(rawDiv);
          uiState.centralDiv = Number.isNaN(divNum) ? 0 : divNum;
          uiState.centralTableDiv = uiState.centralDiv;
        }
        playClickSound();
        renderApp(state);
        break;
      }

      case 'set-table-div': {
        uiState.tableDiv = Number(target.dataset.div) || 0;
        const league = state.leagues[uiState.tableDiv];
        const totalRounds = league && Array.isArray(league.rounds) ? league.rounds.length : 1;
        if (uiState.tableRound >= totalRounds) {
          uiState.tableRound = Math.max(0, totalRounds - 1);
        }
        playClickSound();
        renderApp(state);
        break;
      }

      case 'step-table-round':
        stepTableRound(Number(target.dataset.delta) || 0);
        break;

      case 'set-cup-view':
        uiState.cupView = target.dataset.view === 'final' ? 'final' : 'prelim';
        playClickSound();
        renderApp(state);
        break;

      case 'set-cup-prelim-stage':
        uiState.cupPrelimStage = Math.max(0, Math.min(2, Number(target.dataset.stage) || 0));
        playClickSound();
        renderApp(state);
        break;

      case 'set-chart-filter':
        uiState.chartFilter = target.dataset.filter || 'top';
        playClickSound();
        renderApp(state);
        break;

      case 'toggle-chart-club': {
        const cid = Number(target.dataset.clubId);
        const idx = uiState.chartSelectedIds.indexOf(cid);
        if (idx >= 0) {
          uiState.chartSelectedIds.splice(idx, 1);
        } else {
          if (uiState.chartSelectedIds.length >= 6) {
            showToast('Selecione no máximo 6 clubes simultâneos.', 'warning');
            break;
          }
          uiState.chartSelectedIds.push(cid);
        }
        playClickSound();
        renderApp(state);
        break;
      }

      case 'set-ranking-mode':
        uiState.rankingMode = target.dataset.mode || 'national';
        playClickSound();
        renderApp(state);
        break;

      case 'set-ranking-div':
        uiState.rankingDivFilter = target.dataset.div || 'all';
        playClickSound();
        renderApp(state);
        break;

      case 'set-selector-div': {
        uiState.selectorDivFilter = target.dataset.div || '0';
        document.querySelectorAll('#clubSelectorDivTabs [data-action="set-selector-div"]').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.div === uiState.selectorDivFilter);
        });
        playClickSound();
        updateClubSelectorView(state);
        break;
      }

      case 'select-picker-club':
        playClickSound();
        selectClubInPicker(state, Number(target.dataset.clubId));
        break;

      case 'dismiss-legacy-banner':
        uiState.legacyBannerDismissed = true;
        playClickSound();
        renderApp(state);
        break;

      case 'start-80-universe':
        resetToFresh80Universe(
          'Iniciar um novo universo em 2026 com 80 clubes (4 Séries de 20, 38 rodadas e Copa em 7 fases)? Se quiser preservar o save atual de 32 clubes, clique em Cancelar e use Backup primeiro.'
        );
        break;

      case 'open-club-modal':
        playClickSound();
        openClubModal(state, Number(target.dataset.clubId));
        break;

      case 'open-club-selector':
        if (isActiveLiveMatchRunning()) {
          showToast('Finalize a partida em andamento antes de trocar de clube.', 'warning');
          break;
        }
        playClickSound();
        openClubSelectorModal(state, { isInitialSetup: false });
        break;

      case 'open-settings':
        if (isActiveLiveMatchRunning()) {
          showToast('Finalize a partida em andamento antes de abrir Configurações.', 'warning');
          break;
        }
        playClickSound();
        openSettingsModal(state);
        break;

      case 'close-modal':
        uiState.selectorIsInitial = false;
        playCancelSound();
        closeModal();
        break;

      case 'follow-club':
        if (isActiveLiveMatchRunning()) {
          showToast('Finalize a partida em andamento antes de trocar de clube.', 'warning');
          break;
        }
        applyClubSelection(target.dataset.clubId);
        break;

      case 'confirm-import-club-new': {
        const clubData = uiState.pendingClubImport;
        const slotSel = document.getElementById('importClubSlotSelect');
        if (!clubData || !slotSel) break;
        const slotId = Number(slotSel.value);
        if (!window.confirm(`Iniciar um novo universo em 2026 com "${clubData.name}" substituindo o clube selecionado?`)) {
          break;
        }
        const created = createUniverseWithCustomClub(clubData, slotId);
        uiState.pendingClubImport = null;
        resetUiToFreshUniverse(created.state, created.injectedClubId);
        playConfirmSound();
        showToast(
          created.adjustedAbbr
            ? `"${clubData.name}" entrou na liga (sigla ajustada para ${created.adjustedAbbr})!`
            : `"${clubData.name}" pronto na liga! Confirme seu clube.`,
          'check'
        );
        break;
      }

      case 'confirm-import-club-replace': {
        const clubData = uiState.pendingClubImport;
        const slotSel = document.getElementById('importClubSlotSelect');
        if (!clubData || !slotSel) break;
        const slotId = Number(slotSel.value);
        const res = injectClubIntoExistingState(state, clubData, slotId, { updateStrength: false });
        if (!res.ok) {
          showToast(res.error || 'Erro ao atualizar clube.', 'warning');
          break;
        }
        uiState.pendingClubImport = null;
        closeModal();
        setActiveScreen('app');
        persistAndRender();
        playConfirmSound();
        showToast(
          res.adjustedAbbr
            ? `Identidade atualizada para "${res.club.name}" (sigla ${res.adjustedAbbr})!`
            : `Identidade de "${res.club.name}" atualizada no save atual!`,
          'swap'
        );
        break;
      }

      case 'export-save':
        exportSaveJson();
        break;

      case 'reset-universe':
        resetToFresh80Universe(
          'Tem certeza que deseja apagar o histórico atual e iniciar um novo universo em 2026 com 80 clubes?'
        );
        break;

      default:
        break;
    }
  });

  // Prévia no hover na Tela Clássica (PC) sem alterar o clube fixado no botão
  document.addEventListener('mouseover', evt => {
    const tile = evt.target && evt.target.closest ? evt.target.closest('[data-hover-club]') : null;
    if (tile) {
      hoverClubInPicker(state, Number(tile.dataset.hoverClub));
    }
  });

  document.addEventListener('mouseout', evt => {
    const fromGrid = evt.target && evt.target.closest ? evt.target.closest('#clubSelectorGrid') : null;
    if (!fromGrid) return;
    const toGrid = evt.relatedTarget && evt.relatedTarget.closest ? evt.relatedTarget.closest('#clubSelectorGrid') : null;
    if (!toGrid) {
      clearClubPickerHover(state);
    }
  });

  document.addEventListener('focusin', evt => {
    const tile = evt.target && evt.target.closest ? evt.target.closest('[data-hover-club]') : null;
    if (tile) {
      hoverClubInPicker(state, Number(tile.dataset.hoverClub));
    }
  });

  document.addEventListener('dblclick', evt => {
    const tile = evt.target && evt.target.closest ? evt.target.closest('[data-hover-club]') : null;
    if (tile) {
      applyClubSelection(tile.dataset.clubId);
    }
  });

  // Atalhos de Teclado no PC (Splash, Modais, Tela de Partida e Navegação)
  document.addEventListener('keydown', evt => {
    if (uiState.screen === 'splash') {
      if (evt.code === 'Space' || evt.key === 'Enter') evt.preventDefault();
      skipSplashToMenu();
      return;
    }

    if (evt.key === 'Escape' && !uiState.selectorIsInitial) {
      const modalOpen = !document.getElementById('modalBackdrop')?.classList.contains('hidden');
      if (modalOpen) {
        playCancelSound();
        closeModal();
      }
      return;
    }

    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

    const modalOpen = !document.getElementById('modalBackdrop')?.classList.contains('hidden');
    if (modalOpen || uiState.screen !== 'app') return;

    // Tela de Partida ao Vivo: 1–5 (táticas) e Espaço (pausar/retomar)
    if (uiState.live && uiState.live.isMatchScreen && !uiState.live.completed) {
      if (evt.key >= '1' && evt.key <= '5') {
        const idx = Number(evt.key) - 1;
        if (TACTICS_ORDER[idx]) {
          applyLiveTacticChange(TACTICS_ORDER[idx]);
        }
      } else if (evt.code === 'Space') {
        evt.preventDefault();
        toggleLivePause();
      }
      return;
    }

    if (isActiveLiveMatchRunning() || evt.ctrlKey || evt.metaKey || evt.altKey) return;

    // Navegação rápida com setas ← / → na Central e em Tabelas (A–D)
    if (evt.key === 'ArrowLeft') {
      if (uiState.activeTab === 'central' && !uiState.live) {
        evt.preventDefault();
        stepCentralDate(-1);
      } else if (uiState.activeTab === 'tables') {
        evt.preventDefault();
        stepTableRound(-1);
      }
    } else if (evt.key === 'ArrowRight') {
      if (uiState.activeTab === 'central' && !uiState.live) {
        evt.preventDefault();
        stepCentralDate(1);
      } else if (uiState.activeTab === 'tables') {
        evt.preventDefault();
        stepTableRound(1);
      }
    } else if (evt.key === 's' || evt.key === 'S') {
      if (state.dateIndex < state.calendar.length) {
        runQuickSimRound();
      }
    } else if (evt.key === 'l' || evt.key === 'L') {
      if (state.dateIndex < state.calendar.length) {
        startWatchLive();
      }
    }
  });

  // Atualizações cirúrgicas de busca (sem perder foco ao digitar)
  document.addEventListener('input', evt => {
    const target = evt.target;
    if (!target) return;

    if (target.id === 'rankingSearchInput') {
      uiState.rankingSearch = target.value;
      updateRankingTableView(state);
    } else if (target.id === 'cupSearchInput') {
      uiState.cupSearch = target.value;
      updateCupPrelimView(state);
    } else if (target.id === 'clubSelectorSearch') {
      uiState.selectorSearch = target.value;
      updateClubSelectorView(state);
    }
  });

  document.addEventListener('change', evt => {
    const target = evt.target;
    if (!target) return;

    if (target.id === 'importSaveInput' && target.files && target.files[0]) {
      handleImportFile(target.files[0]);
      target.value = '';
      return;
    }

    if (
      (target.id === 'importClubOrPackInput' || target.id === 'menuImportInput') &&
      target.files &&
      target.files[0]
    ) {
      handleImportClubOrPackFile(target.files[0]);
      target.value = '';
      return;
    }

    const action = target.dataset.action;
    if (action === 'set-chart-div') {
      uiState.chartDiv = Number(target.value) || 0;
      uiState.chartSelectedIds = [];
      playClickSound();
      renderApp(state);
    } else if (action === 'set-chart-club') {
      uiState.chartClubId = Number(target.value) || 0;
      playClickSound();
      renderApp(state);
    } else if (action === 'change-import-club-div') {
      updateImportClubSlotOptions(state, Number(target.value) || 0);
    }
  });

  // Tooltip global para gráficos SVG
  const tooltip = document.getElementById('svgTooltip');
  document.addEventListener('mousemove', evt => {
    if (!tooltip) return;
    const tipEl = evt.target && evt.target.closest ? evt.target.closest('.svg-tip-target') : null;
    if (tipEl && tipEl.dataset.tip) {
      tooltip.innerHTML = tipEl.dataset.tip;
      tooltip.style.display = 'block';
      tooltip.style.left = `${Math.min(window.innerWidth - 270, evt.clientX + 14)}px`;
      tooltip.style.top = `${Math.min(window.innerHeight - 90, evt.clientY + 14)}px`;
    } else {
      tooltip.style.display = 'none';
    }
  });
}

/* ==========================================================================
   BOOT INTELIGENTE (PREFS → ANTI-F5 → OFICINA → SPLASH → MENU INICIAL)
   ========================================================================== */
const initialPrefs = loadPrefs();
applyPrefsToDocument(initialPrefs);
syncUiWithPrefs(initialPrefs);
mountStaticBrandLogos();
syncUiWithFollowedClub(state, false);
setupEventListeners();

// 1) Exceção prioritária: partida em andamento (Anti-F5)
const restoredLive = restoreActiveMatchSnapshot();
if (restoredLive) {
  uiState.activeTab = 'central';
  uiState.live = restoredLive;
  setActiveScreen('app');
  renderApp(state);
  restartLiveInterval();
  showToast(`Partida restaurada aos ${restoredLive.minute}'! Retome para continuar.`, 'warning');
} else {
  // 2) Exceção de retorno da Oficina (?pickClub=ID)
  const urlParams = new URLSearchParams(window.location.search);
  const pickClubParam = urlParams.get('pickClub');
  const hasPickClub = pickClubParam !== null && pickClubParam !== '' && !Number.isNaN(Number(pickClubParam));

  if (hasPickClub) {
    const cleanUrl = window.location.pathname + window.location.hash;
    window.history.replaceState({}, document.title, cleanUrl);
    enterGameApp({ highlightClubId: Number(pickClubParam) });
  } else if (initialPrefs.skipIntro) {
    // 3) Boot normal sem abertura -> direto para o Menu Inicial SNES
    showStartMenu();
  } else {
    // 4) Boot normal com abertura rápida (1,25s, pulável em 1 clique/tecla)
    startSplashSequence();
  }
}