/* ==========================================================================
   PONTO DE ENTRADA (ABERTURA, MENU PRINCIPAL, VISOR PIXEL-ART & PÊNALTIS)
   ========================================================================== */

import { INITIAL_YEAR, DIV_NAMES, TACTICS_ORDER } from './config.js';
import { getLineChartWidth } from './charts.js';
import {
  loadState,
  saveState,
  createNewUniverse,
  createUniverseWithCustomClub,
  injectClubIntoExistingState,
  validateLeaguePack80,
  parseImportedSave,
  parseClubOrPackJson,
  consumeUnreadableSaveFlag
} from './state.js';
import {
  executeCurrentDate,
  advanceToNextSeason,
  getClubById,
  getSortedStandings,
  setLiveMatchTactic,
  resolveLiveMatchPenalties,
  finalizeLiveMatch,
  isMatchDate,
  skipWeeksWithoutGames,
  usesWeekCalendar
} from './engine.js';
import {
  COMMENTATOR_STYLES,
  getVisorSponsorBoards,
  getPreMatchVisorCaption,
  getHalftimeTalk,
  joinPhraseQueue,
  narrateMatchEvent,
  narratePenaltyKick,
  evaluateMatchAnomaly,
  publishRoundGazette
} from './commentary.js';
import { createMatchVisorController } from './match-canvas.js';
import { ALL_IN } from './all-in.js';
import { getTalkReaction, giveOrder, giveTeamTalk, ORDER_IDS } from './bench.js';
import { getCrowdLevels } from './attendance.js';
import { getCrowdReaction, getKickReaction } from './crowd-sound.js';
import { createMatchField, restoreMatchField } from './match-field.js';
import { TICKS_PER_SECOND } from './match-sim.js';
import { loadSprites } from './visor-sprites.js';
import { BROADCAST_LEVELS } from './broadcast.js';
import { downloadTextFile } from './download.js';
import { readSelectedClub, readStrengthChoice } from './strength-choice.js';
import { runDiagnostics } from './diagnostics.js';
import {
  initDevTools,
  handleBuildTagTap,
  recordDevPerfMetric
} from './dev-tools.js';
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
  playPostSound,
  playSaveSound,
  playCardSound,
  playPenaltyKickSound,
  playCrowdReaction,
  startCrowdSound,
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
  refreshPreMatchIntro,
  setMatchKitChoice,
  getFeedToggleLabel,
  markFeedPlay,
  getOthersToggleLabel,
  stopLiveTimer,
  openClubModal,
  setProfileGamesFilter,
  isChoosingFirstClub,
  openClubSelectorModal,
  openManualModal,
  openGazetteModal,
  openSeasonSummaryModal,
  openTitleCelebrationModal,
  openImportClubModal,
  openSettingsModal
} from './ui.js';
import {
  canDismissWindow,
  closeAllWindows,
  closeTopWindow,
  isAnyWindowOpen,
  isOutsideWindow,
  isTopWindow,
  keepTabInside,
  onWindowsChange
} from './windows.js';
import { getAgendaYears, updateCupPrelimView } from './competition-ui.js';
import { updateClubsView, updateRankingTableView } from './history-ui.js';
import { openSection, refreshSection } from './sections.js';
import { ATTRIBUTES, getShownStrength, setStartTactic } from './attributes.js';
import { formatCash } from './finance.js';
import { buyPlayer, getSalePrice, ROLES, sellPlayer } from './market.js';
import { buildNextWork, getShownWorks, setTicket } from './stadium.js';
import { openMatchDayWindow } from './panel-ui.js';
import { getLeaguePosition } from './standings-ui.js';
import { getAdjacentGazettePage } from './gazette-ui.js';
import { openReportWindow } from './match-report-ui.js';
import { chooseRival, needsRival } from './rivals.js';
import { openRivalPicker, updateRivalPicker } from './rivals-ui.js';

const ACTIVE_MATCH_KEY = 'golmanager_active_match_v1';

let state = loadState();

let splashHoldTimer = null;
let splashFadeTimer = null;

// Controladores do Visor Pixel-Art e timers da Disputa de Pênaltis
let matchVisorCtrl = null;
let penaltyKickTimerId = null;
let penaltyAudioTimerId = null;
let penaltyImpactTimerId = null;
let autoCelebrationTimerId = null;

// Expõe suíte de validação no Console (F12)
window.runDiagnostics = runDiagnostics;

function isActiveLiveMatchRunning() {
  return Boolean(uiState.live && !uiState.live.completed);
}

/** Joga a data atual, e as semanas sem jogo que vierem em seguida passam sozinhas. */
function playDate(precomputed = null) {
  const { year, dateIndex: dateIdx, followedClubId: clubId } = state;
  const hasOwnMatch = Boolean(findFollowedMatchOnDate(state, state.calendar[dateIdx]));
  const before = hasOwnMatch ? getLeaguePosition(state, clubId) : 0;
  const dateRes = executeCurrentDate(state, precomputed);
  if (hasOwnMatch) uiState.lastResult = { year, dateIdx, clubId, before, after: getLeaguePosition(state, clubId) };
  skipWeeksWithoutGames(state);
  return dateRes;
}

/** Leva o painel aos resultados da data que acabou de ser jogada. */
function showLatestRound() {
  uiState.panelCenter = 'round';
  uiState.centralDateIndex = null;
}

/** Depois de um avanço, o foco fica no botão que avança de novo. */
function focusAdvanceButton() {
  document.querySelector('.panel-advance')?.focus({ preventScroll: true });
}

/* ==========================================================================
   CONTROLE DO VISOR PIXEL-ART & TIMERS DE PÊNALTIS (ZERO VAZAMENTO DE rAF)
   ========================================================================== */
function clearPenaltyTimers() {
  if (penaltyKickTimerId) {
    clearTimeout(penaltyKickTimerId);
    penaltyKickTimerId = null;
  }
  if (penaltyAudioTimerId) {
    clearTimeout(penaltyAudioTimerId);
    penaltyAudioTimerId = null;
  }
  if (penaltyImpactTimerId) {
    clearTimeout(penaltyImpactTimerId);
    penaltyImpactTimerId = null;
  }
}

function clearAutoCelebrationTimer() {
  if (autoCelebrationTimerId) {
    clearTimeout(autoCelebrationTimerId);
    autoCelebrationTimerId = null;
  }
}

function destroyMatchVisor() {
  clearPenaltyTimers();
  clearAutoCelebrationTimer();
  if (matchVisorCtrl) {
    matchVisorCtrl.destroy();
    matchVisorCtrl = null;
  }
}

function syncVisorMatchState(live) {
  if (!matchVisorCtrl || !live || !live.matchSession) return;
  const s = live.matchSession;
  matchVisorCtrl.setMatchState({
    minute: s.minute,
    hg: s.hg,
    ag: s.ag,
    speed: live.speed,
    paused: Boolean(live.paused || live.isHalftime),
    isHalftime: Boolean(live.isHalftime),
    completed: Boolean(live.completed)
  });
}

/** Desenha a tela de partida do começo e religa o visor. */
function renderMatchScreenFromTop() {
  renderApp(state);
  mountMatchVisor(uiState.live);
  window.scrollTo(0, 0);
}

/** Cena do intervalo da emissora. A conversa fica na partida: gravar o snapshot depois. */
function showHalftimeOnVisor({ matchSession }) {
  matchVisorCtrl?.showHalftime(getHalftimeTalk(matchSession, uiState.commentatorStyle), matchSession.userSide);
}

/** Momento da partida para o som da torcida; null fora dela. */
function getCrowdMood() {
  const { live, screen } = uiState;
  if (!live?.isMatchScreen || live.isPreMatch || screen !== 'app') return null;
  if (document.hidden || isAnyWindowOpen()) return 'silent';
  if (live.completed) return 'over';
  if (live.isHalftime) return 'halftime';
  return live.paused ? 'silent' : 'play';
}

function mountMatchVisor(live) {
  if (live) live.clipItem = null;
  if (matchVisorCtrl) {
    matchVisorCtrl.destroy();
    matchVisorCtrl = null;
  }
  if (!live || !live.isMatchScreen || !live.matchSession) return;

  const canvas = document.getElementById('matchVisorCanvas');
  if (!canvas) return;

  const s = live.matchSession;
  if (!live.isPreMatch && !live.completed) startCrowdSound(s, getCrowdMood);
  const clubH = getClubById(state, s.homeId);
  const clubA = getClubById(state, s.awayId);

  matchVisorCtrl = createMatchVisorController(canvas);
  matchVisorCtrl.configure({
    homeClub: clubH,
    awayClub: clubA,
    kitChoice: live.kitChoice,
    keeperDraw: live.keeperDraw,
    crowd: s.crowd,
    works: getShownWorks(state, s),
    isNeutral: s.isNeutral,
    sponsorBoards: getVisorSponsorBoards(),
    broadcastLevel: getPrefs().tvLevel,
    channel: uiState.commentatorStyle
  });
  matchVisorCtrl.setField(live.field, ticks => advanceLiveField(live, ticks * live.speed));
  syncVisorMatchState(live);

  if (s.inPenalties) {
    matchVisorCtrl.startPenaltyShootout(
      live.paused ? 'PENALTIS PAUSADOS — RETOMAR' : 'DISPUTA DE PENALTIS!'
    );
  } else if (live.completed) {
    if (s.ph != null && s.pa != null) {
      const winAbbr = s.winnerId === s.homeId ? s.homeAbbr : s.awayAbbr;
      matchVisorCtrl.finishPenaltyShootout(winAbbr, s.ph, s.pa);
    }
  } else if (live.isPreMatch) {
    // A cabine fica no ar até o jogador começar a partida (ou clicar no visor)
    const cap = getPreMatchVisorCaption(s, uiState.commentatorStyle);
    matchVisorCtrl.playPreMatch(cap, Number.POSITIVE_INFINITY);
  } else if (live.isHalftime) {
    showHalftimeOnVisor(live);
  }
}

/* ==========================================================================
   CONTROLE DE TELAS (SPLASH → MENU PRINCIPAL SNES → APP DO CAMPEONATO)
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
  destroyMatchVisor();
  closeAllWindows();
  setActiveScreen('menu');
  renderStartMenu(state);
}

function enterGameApp(options = {}) {
  clearSplashTimers();
  setActiveScreen('app');
  renderApp(state);

  if (options.highlightClubId != null || isChoosingFirstClub(state)) {
    openClubSelectorModal(state, { highlightClubId: options.highlightClubId });
  } else {
    askForRival();
  }
}

/** Todo clube comandado tem um rival escolhido pelo jogador: sem ele, o calendário não anda. Diz se a janela abriu. */
function askForRival() {
  if (isActiveLiveMatchRunning() || !needsRival(state, getClubById(state, state.followedClubId))) return false;
  openRivalPicker(state);
  return true;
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

function refreshActiveSurfaceAfterPrefChange() {
  if (uiState.screen === 'menu') {
    renderStartMenu(state);
  } else if (uiState.screen === 'app' && uiState.live?.isPreMatch) {
    refreshPreMatchIntro(uiState.live);
    renderApp(state);
    mountMatchVisor(uiState.live);
  } else if (uiState.screen === 'app' && (!uiState.live || uiState.live.completed)) {
    renderApp(state);
    if (uiState.live && uiState.live.completed && uiState.live.isMatchScreen) {
      mountMatchVisor(uiState.live);
    }
  }

  if (isTopWindow('settings')) openSettingsModal(state);
}

/* ==========================================================================
   PERSISTÊNCIA ANTI-F5 DA PARTIDA EM ANDAMENTO (INCLUINDO PÊNALTIS)
   ========================================================================== */
function saveActiveMatchSnapshot() {
  const live = uiState.live;
  // No pré-jogo nada aconteceu ainda: recarregar a página volta ao menu, sem perda
  if (!live || !live.isMatchScreen || !live.matchSession || live.completed || live.isPreMatch) return;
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
        field: live.field.save(),
        kitChoice: live.kitChoice,
        keeperDraw: live.keeperDraw,
        pressure: live.pressure,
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
    const { matchSession } = parsed.live;
    joinPhraseQueue(matchSession, state.dateIndex);
    // Partida interrompida na v1.46 trazia a lotação fora da sessão; antes dela, não trazia
    matchSession.crowd ??= parsed.live.crowd ?? getCrowdLevels(state, state.calendar[state.dateIndex], matchSession);
    let field = restoreMatchField(matchSession, parsed.live.field);
    if (!field) {
      // O campo não pôde ser refeito igual: segue do mesmo minuto e placar, sem os replays de antes
      field = createMatchField(matchSession);
      parsed.live.feed.forEach(item => {
        if (item.play?.type !== 'penalty_kick') delete item.play;
      });
    }
    return {
      ...parsed.live,
      field,
      paused: true,
      timerId: null,
      feedDirty: true,
      goalFlash: false,
      decidedTitle: null
    };
  } catch (e) {
    clearActiveMatchSnapshot();
    return null;
  }
}

function persistAndRender() {
  const res = saveState(state);
  if (res && !res.ok) {
    showToast(
      res.quotaExceeded
        ? 'Limite do localStorage atingido! Exporte um backup em Opções.'
        : 'O navegador não deixou salvar o jogo! Exporte um backup em Opções.',
      'warning'
    );
  }
  const tRender0 = performance.now();
  if (uiState.screen === 'menu') {
    renderStartMenu(state);
  } else {
    renderApp(state);
  }
  recordDevPerfMetric('render', performance.now() - tRender0);
}

/** Abre outro universo, sem nada na tela que seja do anterior. */
function resetUiToUniverse(nextState) {
  stopLiveTimer();
  destroyMatchVisor();
  clearActiveMatchSnapshot();
  uiState.live = null;
  state = nextState;
  uiState.panelCenter = 'team';
  uiState.lastResult = null;
  uiState.agendaYear = null;
  uiState.duelClubId = null;
  uiState.centralDateIndex = null;
  uiState.centralDiv = 0;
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
  closeAllWindows();
}

function resetUiToFreshUniverse(nextState, highlightClubId = null) {
  resetUiToUniverse(nextState);
  setActiveScreen('app');
  persistAndRender();

  if (isChoosingFirstClub(state)) openClubSelectorModal(state, { highlightClubId });
}

/* ==========================================================================
   DETECÇÃO DE TÍTULO DECIDIDO NA PARTIDA AO VIVO
   ========================================================================== */
function detectDecidedTitleAfterDate(dateRes) {
  if (!dateRes) return null;

  if (dateRes.type === 'supercup' && state.supercup?.played && state.supercup.winnerId != null) {
    return {
      clubId: state.supercup.winnerId,
      titleKey: 'supercup',
      competitionName: 'Supercopa Nacional',
      year: state.year
    };
  }

  if (
    dateRes.type === 'cup' &&
    dateRes.stage === state.cup.stages.length - 1 &&
    state.cup.championId != null
  ) {
    return {
      clubId: state.cup.championId,
      titleKey: 'cup',
      competitionName: 'Copa Nacional',
      year: state.year
    };
  }

  if (dateRes.type === 'league') {
    const totalRounds = state.leagues[0]?.rounds?.length || 38;
    if (dateRes.round === totalRounds - 1) {
      const userClub = state.followedClubId != null ? getClubById(state, state.followedClubId) : null;
      const targetDiv = userClub ? userClub.div : 0;
      const league = state.leagues[targetDiv] || state.leagues[0];
      if (league) {
        const sorted = getSortedStandings(league, state.clubs);
        const champId = sorted[0]?.clubId;
        if (champId != null) {
          const keyMap = ['serieA', 'serieB', 'serieC', 'serieD'];
          return {
            clubId: champId,
            titleKey: keyMap[targetDiv] || 'serieA',
            competitionName: DIV_NAMES[targetDiv] || 'Série A',
            year: state.year
          };
        }
      }
    }
  }

  return null;
}

/* ==========================================================================
   DISPUTA DE PÊNALTIS COBRANÇA A COBRANÇA (COPA & SUPERCOPA)
   ========================================================================== */
function runNextPenaltyKick() {
  clearPenaltyTimers();
  const live = uiState.live;
  if (!live || !live.isMatchScreen || !live.matchSession || live.completed) return;

  const s = live.matchSession;
  if (!s.inPenalties || live.paused) return;

  const kicks = Array.isArray(s.penaltyKicks) ? s.penaltyKicks : [];
  if (s.penaltyKickIndex >= kicks.length) {
    finishLiveSimulation({ fromPenaltyComplete: true });
    return;
  }

  const kick = kicks[s.penaltyKickIndex];
  const speedScale = live.speed >= 4 ? 0.48 : live.speed >= 2 ? 0.70 : 1;
  const kickDurationMs = Math.max(950, Math.round(2200 * speedScale));

  if (matchVisorCtrl) {
    matchVisorCtrl.playPenaltyKick(kick, kickDurationMs);
  }

  penaltyAudioTimerId = setTimeout(() => {
    playPenaltyKickSound('kick');
  }, Math.round(kickDurationMs * 0.34));

  penaltyImpactTimerId = setTimeout(() => {
    const curLive = uiState.live;
    if (!curLive || curLive.completed || !curLive.matchSession || !curLive.matchSession.inPenalties) return;

    curLive.matchSession.penaltyKickIndex += 1;
    const line = narratePenaltyKick(kick, curLive.matchSession, uiState.commentatorStyle);
    pushFeedLines(curLive, [{ ...line, play: { type: 'penalty_kick', kick } }]);

    if (kick.outcome === 'goal') {
      playGoalSound(kick.side === curLive.matchSession.userSide);
    } else {
      playPenaltyKickSound(kick.outcome);
    }
    playCrowdReaction(getKickReaction(kick));

    saveActiveMatchSnapshot();
    updateLiveView(state);

    penaltyKickTimerId = setTimeout(() => {
      runNextPenaltyKick();
    }, Math.round(kickDurationMs * 0.44));
  }, Math.round(kickDurationMs * 0.62));
}

function startInteractivePenaltyShootout() {
  const live = uiState.live;
  if (!live || !live.isMatchScreen || !live.matchSession) return;

  stopLiveTimer();
  clearPenaltyTimers();

  const s = live.matchSession;
  resolveLiveMatchPenalties(s);

  live.matches.forEach(lm => {
    lm.curH = lm.res.hg;
    lm.curA = lm.res.ag;
    lm.shownEvents = [...lm.res.events];
    lm.flash = false;
  });

  const introLines = narrateMatchEvent({ type: 'penalties_start', min: 90 }, s, uiState.commentatorStyle);
  pushFeedLines(live, introLines);

  live.minute = 90;
  live.paused = false;
  live.isHalftime = false;
  playWhistleSound();
  saveActiveMatchSnapshot();
  updateLiveView(state);

  if (matchVisorCtrl) {
    syncVisorMatchState(live);
    matchVisorCtrl.startPenaltyShootout('DISPUTA DE PENALTIS!');
  }

  showToast('Empate aos 90\'! Vai começar a disputa de pênaltis!', 'penalty');
  penaltyKickTimerId = setTimeout(() => {
    runNextPenaltyKick();
  }, 1100);
}

/* ==========================================================================
   CONTROLE DO MODO AO VIVO (HÍBRIDO + INTERVALO 45' + VISOR + CARREIRA)
   ========================================================================== */
function pushFeedLines(live, lines) {
  if (!live || !Array.isArray(lines) || lines.length === 0) return;
  for (let i = 0; i < lines.length; i++) {
    live.feed.unshift(lines[i]);
  }
  if (live.feed.length > 90) {
    live.feed.length = 90;
  }
  live.feedDirty = true;
}

/** Narra o lance na lista. A linha principal guarda o trecho do campo, para revê-lo. */
function narrateToFeed(live, ev) {
  const lines = narrateMatchEvent(ev, live.matchSession, uiState.commentatorStyle);
  if (lines.length > 0 && ev.clip !== undefined) {
    lines[0].play = ev;
    if (ev.type === 'goal') live.goalItem = lines[0];
  }
  pushFeedLines(live, lines);
}

/** Revê no visor um lance da lista. O campo espera até o fim dele. */
function watchFeedPlay(index) {
  const live = uiState.live;
  const item = live?.feed[index];
  if (!item?.play || !matchVisorCtrl || live.matchSession?.inPenalties) return;
  const isSameItem = live.clipItem === item;
  playClickSound();
  matchVisorCtrl.stopClip();
  if (isSameItem) return;

  live.clipItem = item;
  matchVisorCtrl.playClip(item.play, () => {
    live.clipItem = null;
    markFeedPlay(live);
  });
  markFeedPlay(live);

  const stage = document.querySelector('.match-visor-stage');
  if (!stage) return;
  // O topo do jogo é fixo e cobre parte da janela
  const { top, bottom } = stage.getBoundingClientRect();
  const headerBottom = Math.max(0, document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0);
  if (top >= headerBottom && bottom <= window.innerHeight) return;
  window.scrollBy({ top: top - headerBottom - 12, behavior: 'smooth' });
}

/** Fim da festa do gol: na Super Transmissão, em 1x, ele passa de novo antes da saída de bola. O campo espera. */
function playGoalReplay(live) {
  const item = live.goalItem;
  live.goalItem = null;
  if (live.speed !== 1 || document.hidden || !matchVisorCtrl) return false;
  const isOnAir = matchVisorCtrl.playReplay(item.play, () => {
    live.clipItem = null;
    markFeedPlay(live);
  });
  if (!isOnAir) return false;
  live.clipItem = item;
  markFeedPlay(live);
  return true;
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

function finishLiveSimulation(options = {}) {
  const live = uiState.live;
  if (!live || live.completed || live.isPreMatch) return;

  stopLiveTimer();
  clearPenaltyTimers();
  clearActiveMatchSnapshot();

  if (live.isMatchScreen && live.matchSession) {
    const s = live.matchSession;
    const { tactic } = s; // a postura do fim, para a súmula
    const wasSkipped = !live.field.isOver() || (s.inPenalties && !options.fromPenaltyComplete);
    const fieldEvents = live.field.finish();
    const finalRes = finalizeLiveMatch(s);
    s.anomaly = evaluateMatchAnomaly(s);

    const importantTypes = new Set(['goal', 'red_card', 'penalties', 'fulltime']);
    for (const ev of [...fieldEvents, ...finalRes.extraEvents]) {
      if (!wasSkipped || importantTypes.has(ev.type)) {
        narrateToFeed(live, ev);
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
      events: finalRes.events,
      tacticMinutes: finalRes.tacticMinutes
    };

    live.precomputed.report = { stats: live.field.getStats(), tactic, cards: s.cards ?? [] };

    const dateRes = playDate(live.precomputed);
    if (dateRes) {
      publishRoundGazette(state, dateRes, {
        matchAnomaly: s.anomaly,
        liveSession: s
      });
    }

    const decidedTitle = detectDecidedTitleAfterDate(dateRes);

    live.minute = 90;
    live.paused = false;
    live.isHalftime = false;
    live.completed = true;
    live.goalFlash = false;
    live.decidedTitle = decidedTitle;
    showLatestRound();
    syncTableRoundToLatest(state);

    const userWonTitle = Boolean(decidedTitle && decidedTitle.clubId === state.followedClubId);
    if (userWonTitle) {
      playTitleFanfare();
      showToast(`CAMPEÃO! Festa garantida na ${decidedTitle.competitionName}!`, 'trophy-supercup');
    } else {
      playWhistleSound();
      showToast('Fim de jogo! Confira a repercussão no Jogada!.', 'newspaper');
    }

    persistAndRender();
    mountMatchVisor(live);

    if (userWonTitle) {
      clearAutoCelebrationTimer();
      autoCelebrationTimerId = setTimeout(() => {
        if (uiState.live === live && uiState.screen === 'app') {
          openTitleCelebrationModal(state, decidedTitle);
        }
      }, 950);
    }
    return;
  }

  // Ao Vivo da rodada quando o clube do jogador não entra em campo
  const precomputed = live.precomputed;
  uiState.live = null;
  const dateRes = playDate(precomputed);
  if (dateRes) {
    publishRoundGazette(state, dateRes);
  }
  showLatestRound();
  syncTableRoundToLatest(state);
  playWhistleSound();
  showToast('Fim de jogo! Resultados consolidados.', 'flag');
  persistAndRender();
  focusAdvanceButton();
}

/** O juiz apitou o intervalo: a partida espera o jogador. */
function startHalftime(live) {
  live.paused = true;
  live.isHalftime = true;
  playWhistleSound();
  syncVisorMatchState(live);
  showHalftimeOnVisor(live);
  saveActiveMatchSnapshot();
  updateLiveView(state);
  showToast('Intervalo! Fale com o time, ajuste a tática e inicie o 2º tempo.', 'clock');
}

/** Fim dos 90 minutos: pênaltis, no mata-mata empatado, ou apito final. */
function endNormalTime({ matchSession: { isKnockout, hg, ag } }) {
  if (isKnockout && hg === ag) startInteractivePenaltyShootout();
  else finishLiveSimulation();
}

/** Sons do que aconteceu em campo, o da jogada e o da torcida. Só o mais importante, quando há mais de um. */
function playEventSound(events, userSide) {
  const find = (type, kind) => events.find(ev => ev.type === type && (!kind || ev.kind === kind));
  const goal = find('goal');
  if (goal) playGoalSound(goal.side === userSide);
  else if (find('red_card')) playCardSound(true);
  else if (find('chance', 'woodwork')) playPostSound();
  else if (find('chance', 'save') || find('chance', 'line')) playSaveSound();
  else if (find('yellow_card')) playCardSound(false);

  const main = goal ?? find('red_card') ?? find('chance') ?? find('yellow_card');
  if (main) playCrowdReaction(getCrowdReaction(main));
}

/** Leva os outros jogos da rodada até o minuto do campo. */
function followFieldMinute(live) {
  while (live.minute < live.matchSession.minute) {
    live.minute += 1;
    live.goalFlash = false;
    advanceParallelMatchesToMinute(live, live.minute);
  }
}

/** Faz o campo andar e leva à tela o que aconteceu nele. */
function advanceLiveField(live, ticks) {
  const { field, matchSession } = live;
  if (live.completed) {
    field.advance(ticks); // só a festa de fim de jogo
    return;
  }
  // Espera a abertura do estádio e o lance revisto a pedido
  if (live.paused || matchSession.inPenalties || live.clipItem || matchVisorCtrl?.isInOpening()) return;
  if (live.goalItem && field.isPartyEnding() && playGoalReplay(live)) return;

  const events = field.advance(ticks);
  const isNewMinute = matchSession.minute > live.minute;
  if (!isNewMinute && !events.length && !field.isHalftime() && !field.isOver()) return;

  followFieldMinute(live);
  if (events.some(({ type }) => type === 'goal')) live.goalFlash = true;
  events.forEach(ev => narrateToFeed(live, ev));
  playEventSound(events, matchSession.userSide);
  live.pressure = field.getPressure();
  syncVisorMatchState(live);
  if (field.isOver()) {
    endNormalTime(live);
    return;
  }
  if (field.isHalftime()) {
    startHalftime(live);
    return;
  }
  saveActiveMatchSnapshot();
  updateLiveView(state);
}

/** Com a página em segundo plano, o navegador não desenha: o campo anda por aqui. */
function tickHiddenField(live, elapsedMs) {
  if (!document.hidden) return;
  matchVisorCtrl?.skipReplay();
  advanceLiveField(live, (elapsedMs / 1000) * TICKS_PER_SECOND * live.speed);
}

/** Um minuto da rodada, na data em que o clube do jogador não atua. */
function tickLiveSimulation() {
  const live = uiState.live;
  if (!live || live.paused || live.completed) return;
  live.minute += 1;
  if (advanceParallelMatchesToMinute(live, live.minute)) playGoalSound(true);
  if (live.minute >= 90) finishLiveSimulation();
  else updateLiveView(state);
}

/** Tempo entre dois minutos da rodada, em 1x, e entre duas conferidas da página em segundo plano. */
const ROUND_MINUTE_MS = 160;
const HIDDEN_CHECK_MS = 500;

function restartLiveInterval() {
  stopLiveTimer();
  const { live } = uiState;
  if (!live || live.completed || live.matchSession?.inPenalties) return;
  if (!live.isMatchScreen) {
    live.timerId = setInterval(tickLiveSimulation, Math.round(ROUND_MINUTE_MS / live.speed));
    return;
  }
  let last = performance.now();
  live.timerId = setInterval(() => {
    const now = performance.now();
    const elapsed = now - last;
    last = now;
    tickHiddenField(live, elapsed);
  }, HIDDEN_CHECK_MS);
}

function startWatchLive() {
  if (state.dateIndex >= state.calendar.length) return;
  if (isActiveLiveMatchRunning() || askForRival()) return;
  closeAllWindows();
  if (!isMatchDate(state.calendar[state.dateIndex])) {
    showToast('Ninguém joga nesta semana. Avance para a próxima.', 'info');
    return;
  }
  if (uiState.live && uiState.live.completed) {
    destroyMatchVisor();
    uiState.live = null;
  }

  uiState.centralDateIndex = null;
  uiState.live = prepareLiveSimulation(state);
  if (!uiState.live) return;
  if (uiState.live.isPreMatch) {
    playClickSound();
    renderMatchScreenFromTop();
    return;
  }
  playWhistleSound();
  renderApp(state);
  restartLiveInterval();
}

/** Sai do pré-jogo: apito, relógio rodando e proteção contra recarregamento. */
function kickOffLiveMatch() {
  const live = uiState.live;
  if (!live || !live.isPreMatch) return;
  live.isPreMatch = false;
  live.paused = false;
  live.field = createMatchField(live.matchSession); // só agora: até aqui, a postura ainda muda a sessão
  saveActiveMatchSnapshot();
  renderMatchScreenFromTop();
  // Em 1x, a câmera desce do céu até a torcida, e o apito vem no fim; o relógio espera
  if (live.speed === 1 && matchVisorCtrl) matchVisorCtrl.playOpening(playWhistleSound);
  else playWhistleSound();
  restartLiveInterval();
}

/** Volta ao painel sem jogar. A data e os resultados continuam como estavam. */
function leavePreMatch() {
  if (!uiState.live || !uiState.live.isPreMatch) return;
  destroyMatchVisor();
  uiState.live = null;
  playClickSound();
  renderApp(state);
  window.scrollTo(0, 0);
}

function setLivePaused(live, isPaused) {
  live.paused = isPaused;
  if (live.matchSession?.inPenalties) {
    if (isPaused) clearPenaltyTimers();
    else runNextPenaltyKick();
  }
  syncVisorMatchState(live);
  saveActiveMatchSnapshot();
  updateLiveView(state);
}

/** Janela aberta segura a partida. Ao fechar, só volta a andar o que a janela parou. */
function holdMatchForWindows(isOpen) {
  const { live } = uiState;
  if (!live || live.completed || live.isPreMatch) return;
  if (isOpen && !live.paused) {
    live.isHeldByWindow = true;
    setLivePaused(live, true);
  } else if (!isOpen && live.isHeldByWindow) {
    live.isHeldByWindow = false;
    setLivePaused(live, false);
  }
}

function toggleLivePause() {
  const live = uiState.live;
  if (!live || live.completed) return;
  if (live.isPreMatch) {
    kickOffLiveMatch();
    return;
  }
  matchVisorCtrl?.stopClip();

  if (live.isHalftime) {
    live.isHalftime = false;
    live.field.startSecondHalf();
    playWhistleSound();
    setLivePaused(live, false);
    return;
  }
  playClickSound();
  setLivePaused(live, !live.paused);
}

function applyLiveTacticChange(tacticId) {
  const live = uiState.live;
  if (!live || !live.isMatchScreen || !live.matchSession || live.completed) return;
  if (live.matchSession.inPenalties) return;

  const res = setLiveMatchTactic(live.matchSession, tacticId);
  if (res.blocked) {
    playCancelSound();
    showToast(res.reason || 'Postura bloqueada nesta partida.', 'warning');
    return;
  }
  if (!res.changed) return;

  playTacticSound();
  // A barra responde na hora, sem esperar o minuto seguinte. No pré-jogo, ainda não há campo
  if (live.field) live.pressure = live.field.getPressure();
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

/** O banco manda uma ordem por cima da postura. */
function giveLiveOrder(orderId) {
  const live = uiState.live;
  if (!live?.field || live.completed) return;
  const { given, reason } = giveOrder(live.matchSession, orderId);
  if (!given) {
    playCancelSound();
    showToast(reason, 'warning');
    return;
  }
  const { minute, userSide } = live.matchSession;
  playTacticSound();
  live.pressure = live.field.getPressure();
  narrateToFeed(live, { type: 'order', orderId, side: userSide, min: minute });
  saveActiveMatchSnapshot();
  updateLiveView(state);
}

/** A conversa de intervalo. Depois dela, o foco vai para o botão que começa o 2º tempo. */
function giveLiveTeamTalk(talkId) {
  const live = uiState.live;
  if (!live?.isHalftime || live.completed || !giveTeamTalk(live.matchSession, talkId)) return;
  const { minute, userSide, teamTalk } = live.matchSession;
  playTacticSound();
  narrateToFeed(live, { type: 'team_talk', reaction: getTalkReaction(teamTalk), side: userSide, min: minute });
  saveActiveMatchSnapshot();
  updateLiveView(state);
  document.getElementById('btnStartSecondHalf')?.focus({ preventScroll: true });
}

/** O botão único: encerra o ano, abre o Dia de jogo ou avança a semana em que o clube não joga. */
function advanceCalendar() {
  if (isActiveLiveMatchRunning() || askForRival()) return;
  if (state.dateIndex >= state.calendar.length) {
    openSeasonSummary();
  } else if (findFollowedMatchOnDate(state, state.calendar[state.dateIndex])) {
    playClickSound();
    openMatchDayWindow(state);
  } else {
    runQuickSimRound();
  }
}

function openSeasonSummary() {
  if (isActiveLiveMatchRunning() || state.dateIndex < state.calendar.length) return;
  if (uiState.live) {
    destroyMatchVisor();
    uiState.live = null;
  }
  playTitleFanfare();
  openSeasonSummaryModal(state);
}

function runQuickSimRound() {
  closeAllWindows();
  if (uiState.live && uiState.live.completed) {
    destroyMatchVisor();
    uiState.live = null;
  }
  if (state.dateIndex >= state.calendar.length || uiState.live || askForRival()) return;

  const tSim0 = performance.now();
  const dateRes = playDate();
  if (dateRes) {
    publishRoundGazette(state, dateRes);
  }
  recordDevPerfMetric('sim', performance.now() - tSim0);
  showLatestRound();
  syncTableRoundToLatest(state);
  if (dateRes && dateRes.type === 'special') playClickSound();
  else playWhistleSound();
  persistAndRender();
  focusAdvanceButton();
}

function skipToNextFollowedClubMatch() {
  if (uiState.live && uiState.live.completed) {
    destroyMatchVisor();
    uiState.live = null;
  }
  if (isActiveLiveMatchRunning() || state.dateIndex >= state.calendar.length) return;
  if (state.followedClubId === null || askForRival()) return;

  let skipped = 0;
  let lastPlayedRes = null;

  while (state.dateIndex < state.calendar.length) {
    const nextDate = state.calendar[state.dateIndex];
    if (findFollowedMatchOnDate(state, nextDate)) {
      break;
    }
    const dateRes = playDate();
    if (dateRes.type !== 'special') lastPlayedRes = dateRes;
    skipped += 1;
  }

  if (skipped === 0) return;

  if (lastPlayedRes) {
    publishRoundGazette(state, lastPlayedRes);
  }

  showLatestRound();
  syncTableRoundToLatest(state);
  playWhistleSound();

  const skippedLabel = usesWeekCalendar(state) ? `${skipped} semana(s) avançada(s)` : `${skipped} data(s) simulada(s)`;
  if (state.dateIndex >= state.calendar.length) {
    showToast(`${skippedLabel} — Temporada ${state.year} encerrada!`, 'flag');
  } else {
    showToast(`${skippedLabel} — Próximo jogo do seu clube pronto!`, 'fast-forward');
  }
  persistAndRender();
  focusAdvanceButton();
}

function simulateRestOfSeason() {
  let lastPlayedRes = null;
  while (state.dateIndex < state.calendar.length) {
    const dateRes = playDate();
    if (dateRes.type !== 'special') lastPlayedRes = dateRes;
  }
  return lastPlayedRes;
}

/* ==========================================================================
   EXPORTAÇÃO, IMPORTAÇÃO (SAVE, CLUBE ÚNICO & PACK DE LIGA)
   ========================================================================== */
function exportSaveJson() {
  downloadTextFile(`golmanager_save_${state.year}.json`, JSON.stringify(state, null, 2));
  playConfirmSound();
  showToast('Save exportado com sucesso!', 'download');
}

/** Troca o jogo atual por um save importado e zera filtros que apontavam para o antigo. */
function applyImportedSave(imported) {
  stopLiveTimer();
  destroyMatchVisor();
  clearActiveMatchSnapshot();
  uiState.live = null;
  state = imported;
  uiState.centralDateIndex = null;
  uiState.agendaYear = null;
  uiState.duelClubId = null;
  uiState.cupView = null;
  uiState.cupPrelimStage = 0;
  uiState.chartSelectedIds = [];
  uiState.legacyBannerDismissed = false;
  syncUiWithFollowedClub(state);
  closeAllWindows();
  setActiveScreen('app');
  persistAndRender();
  playConfirmSound();
  showToast(`Save importado (Temporada ${state.year}, v${state.saveVersion})!`, 'backup');
  if (isChoosingFirstClub(state)) openClubSelectorModal(state);
  else askForRival();
}

function handleImportFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      applyImportedSave(parseImportedSave(reader.result));
    } catch (err) {
      console.warn('[GolManager] Importação de save recusada:', err);
      showToast('Erro ao importar arquivo JSON de save.', 'warning');
    }
  };
  reader.onerror = () => showToast('Não foi possível ler o arquivo escolhido.', 'warning');
  reader.readAsText(file);
}

function handleImportClubOrPackFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const res = parseClubOrPackJson(reader.result);
      if (res.kind === 'save') {
        applyImportedSave(res.state);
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
        if (!window.confirm(`Iniciar um novo universo em ${INITIAL_YEAR} com este Pack de 80 clubes (20 por série)? O save atual será substituído.`)) {
          return;
        }
        const nextState = createNewUniverse(check.normalizedClubs, { needsClubSelection: true });
        resetUiToFreshUniverse(nextState);
        playConfirmSound();
        showToast('Pack de 80 clubes carregado! Escolha seu clube.', 'check');
      }
    } catch (err) {
      console.warn('[GolManager] Importação recusada:', err);
      showToast('Erro ao importar arquivo: formato JSON inválido.', 'warning');
    }
  };
  reader.onerror = () => showToast('Não foi possível ler o arquivo escolhido.', 'warning');
  reader.readAsText(file);
}

function resetToFresh80Universe(confirmMessage) {
  if (confirmMessage && !window.confirm(confirmMessage)) return;
  const nextState = createNewUniverse(null, { needsClubSelection: true });
  resetUiToFreshUniverse(nextState);
  playConfirmSound();
  showToast('Novo universo de 80 clubes iniciado! Escolha seu time.', 'spark');
}

/** Abre uma seção em janela. Com a bola rolando, só o Manual e os Perfis abrem. */
function showSection(id) {
  if (isActiveLiveMatchRunning()) {
    showToast('Termine a partida em andamento para abrir esta janela.', 'warning');
    return;
  }
  playClickSound();
  if (id === 'tables') syncTableRoundToLatest(state);
  openSection(state, id);
}

/** Muda o que uma seção mostra e a redesenha no lugar. */
function changeSection(id, changes) {
  Object.assign(uiState, changes);
  playClickSound();
  refreshSection(state, id);
}

/** Fecha um negócio no Mercado, grava e mostra o que o reforço rendeu. */
function makeDeal(deal) {
  if (!deal) return;
  playConfirmSound();
  persistAndRender();
  const { type, attribute, points } = deal;
  const club = getClubById(state, state.followedClubId);
  const result = `${points > 0 ? '+' : ''}${points} em ${ATTRIBUTES[attribute].name}`;
  const text = type === 'venda' ? `Venda fechada: ${result}.` : points ? `O ${ROLES[attribute]} chegou: ${result}.` : `O ${ROLES[attribute]} não rendeu nada.`;
  showToast(`${text} Força ${getShownStrength(club)}.`, 'handshake');
}

/** Vira a página do Jogada! e deixa o foco na aba dela, para seguir pelo teclado. */
function turnGazettePage(page) {
  playClickSound();
  openGazetteModal(state, page);
  document.querySelector('.gz-tabs [aria-current]')?.focus({ preventScroll: true });
}

/** Assume um clube: a escolha do começo ou uma troca no meio do campeonato. */
function requestClubSelection(rawClubId) {
  const club = getClubById(state, Number(rawClubId));
  if (!club) return;

  state.needsClubSelection = false;
  state.followedClubId = club.id;
  skipWeeksWithoutGames(state);
  syncUiWithFollowedClub(state);
  uiState.panelCenter = 'team';
  closeAllWindows();
  setActiveScreen('app');
  persistAndRender();
  playConfirmSound();
  showToast(`Comandando ${club.name}! Bom jogo.`, 'star-full');
  askForRival();
}

function confirmRival() {
  const club = getClubById(state, state.followedClubId);
  if (!chooseRival(state, club, uiState.rivalPickId)) return;
  closeTopWindow();
  persistAndRender();
  playConfirmSound();
  showToast(`${club.name} x ${getClubById(state, club.rivalId).name}: clássico para sempre!`, 'tactic-allout');
}

/** Fecha a janela de cima por ação do jogador. A escolha do primeiro clube não fecha. */
function dismissWindow() {
  if (!canDismissWindow()) return;
  playCancelSound();
  closeTopWindow();
}

/** As setas do teclado só mudam a data com a Rodada à vista. */
const canStepDates = () =>
  uiState.panelCenter === 'round' && !uiState.live && !isAnyWindowOpen();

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
  changeSection('tables', { tableRound: nextRound });
}

/* ==========================================================================
   DELEGAÇÃO GLOBAL DE EVENTOS (ZERO ONCLICK INLINE)
   ========================================================================== */
/** Fecha o menu suspenso aberto, a não ser que o clique seja no botão dele. Diz se havia um aberto. */
function closeTopMenu(clicked = null) {
  const menu = document.querySelector('.top-menu[open]');
  const summary = menu?.querySelector('summary');
  if (!menu || clicked === summary) return false;
  if (menu.contains(document.activeElement)) summary.focus({ preventScroll: true });
  menu.open = false;
  return true;
}

/** Esc numa busca com texto só limpa a busca. Diz se havia o que limpar. */
function clearSearch(evt) {
  const input = evt.target;
  if (!input.matches?.('.search-input') || !input.value) return false;
  evt.preventDefault();
  input.value = '';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

/** Seta do teclado: -1, 1 ou 0. Com Ctrl, Alt ou Cmd, a tecla é do navegador. */
const getArrowDelta = evt => (evt.ctrlKey || evt.metaKey || evt.altKey ? 0 : { ArrowLeft: -1, ArrowRight: 1 }[evt.key] ?? 0);

function setupEventListeners() {
  const unlockOnce = () => {
    unlockAudio();
    document.removeEventListener('pointerdown', unlockOnce);
    document.removeEventListener('keydown', unlockOnce);
  };
  document.addEventListener('pointerdown', unlockOnce, { passive: true });
  document.addEventListener('keydown', unlockOnce);
  onWindowsChange(holdMatchForWindows);

  document.addEventListener('click', evt => {
    if (isOutsideWindow(evt.target)) {
      dismissWindow();
      return;
    }

    const target = evt.target.closest('[data-action]');
    closeTopMenu(target);
    if (!target) return;

    const action = target.dataset.action;

    switch (action) {
      case 'skip-splash':
        skipSplashToMenu();
        break;

      case 'dev-build-tap':
        handleBuildTagTap();
        break;

      case 'open-start-menu':
        if (isActiveLiveMatchRunning()) {
          showToast('Finalize a partida em andamento antes de voltar ao Menu Principal.', 'warning');
          break;
        }
        if (uiState.live && uiState.live.completed) {
          destroyMatchVisor();
          uiState.live = null;
        }
        playClickSound();
        showStartMenu();
        break;

      case 'menu-continue':
        playConfirmSound();
        enterGameApp();
        break;

      case 'open-editor':
        window.location.href = './tools/crest-studio.html';
        break;

      case 'menu-new-universe': {
        const hasProgress = Boolean(
          state.dateIndex > 0 ||
          state.history.length > 0 ||
          state.followedClubId !== null
        );
        resetToFresh80Universe(
          hasProgress
            ? `Começar um jogo novo em ${INITIAL_YEAR}? O campeonato atual será apagado.`
            : null
        );
        break;
      }

      /* --------------------------------------------------------------------
         PREFERÊNCIAS VISUAIS & ÁUDIO
         -------------------------------------------------------------------- */
      case 'set-pref': {
        const key = target.dataset.prefKey;
        const val = target.dataset.prefVal;
        if (!key) break;
        const next = updatePref(key, val);
        syncUiWithPrefs(next);
        playClickSound();
        refreshActiveSurfaceAfterPrefChange();

        if (key === 'commentatorStyle' && COMMENTATOR_STYLES[next.commentatorStyle]) {
          const ch = COMMENTATOR_STYLES[next.commentatorStyle];
          showToast(`Canal de transmissão: ${ch.name}`, ch.icon || 'tv');
        } else if (key === 'fontMode' && FONT_MODES[next.fontMode]) {
          showToast(`Tipografia: ${FONT_MODES[next.fontMode].name}`, 'font');
        } else if (key === 'tvLevel') {
          showToast(`Sua TV: ${BROADCAST_LEVELS[next.tvLevel].name}`, BROADCAST_LEVELS[next.tvLevel].iconKey);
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
        refreshActiveSurfaceAfterPrefChange();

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
        refreshActiveSurfaceAfterPrefChange();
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

      /* --------------------------------------------------------------------
         VISOR, TELA DE PARTIDA & SIMULAÇÃO
         -------------------------------------------------------------------- */
      case 'visor-click':
        if (matchVisorCtrl) {
          matchVisorCtrl.skipPreMatch();
          if (matchVisorCtrl.skipOpening()) break;
          if (uiState.live?.clipItem) matchVisorCtrl.stopClip();
        }
        break;

      case 'watch-feed-play':
        watchFeedPlay(Number(target.dataset.feedIndex));
        break;

      case 'toggle-match-feed': {
        uiState.feedCollapsed = !uiState.feedCollapsed;
        playClickSound();
        document.getElementById('matchCommentaryFeed')?.classList.toggle('hidden', uiState.feedCollapsed);
        target.textContent = getFeedToggleLabel();
        target.setAttribute('aria-expanded', String(!uiState.feedCollapsed));
        break;
      }

      case 'open-title-celebration': {
        const clubId = Number(target.dataset.clubId);
        const titleKey = target.dataset.titleKey || 'serieA';
        const competitionName = target.dataset.compName || 'Campeonato Nacional';
        const year = Number(target.dataset.year) || state.year;
        playTitleFanfare();
        openTitleCelebrationModal(state, {
          clubId,
          titleKey,
          competitionName,
          year
        });
        break;
      }

      case 'advance':
        advanceCalendar();
        break;

      case 'sim-round':
        runQuickSimRound();
        break;

      case 'skip-to-next-club-match':
        skipToNextFollowedClubMatch();
        break;

      case 'watch-live':
        startWatchLive();
        break;

      case 'live-kickoff':
        kickOffLiveMatch();
        break;

      case 'live-leave-prematch':
        leavePreMatch();
        break;

      case 'live-toggle-pause':
        toggleLivePause();
        break;

      case 'live-cycle-speed':
        if (uiState.live && !uiState.live.completed) {
          const nextSpeed = uiState.live.speed === 1 ? 2 : uiState.live.speed === 2 ? 4 : 1;
          uiState.live.speed = setLiveSpeed(nextSpeed);
          playClickSound();
          if (!uiState.live.matchSession?.inPenalties) {
            restartLiveInterval();
          }
          syncVisorMatchState(uiState.live);
          saveActiveMatchSnapshot();
          updateLiveView(state);
        }
        break;

      case 'live-skip':
        finishLiveSimulation();
        break;

      case 'live-exit':
        stopLiveTimer();
        destroyMatchVisor();
        clearActiveMatchSnapshot();
        uiState.live = null;
        uiState.centralDateIndex = null;
        playClickSound();
        renderApp(state);
        break;

      case 'live-open-gazette':
        stopLiveTimer();
        destroyMatchVisor();
        clearActiveMatchSnapshot();
        uiState.live = null;
        uiState.centralDateIndex = null;
        playClickSound();
        renderApp(state);
        openGazetteModal(state);
        break;

      case 'set-match-kit': {
        const side = target.dataset.kitSide || null;
        if (!setMatchKitChoice(state, uiState.live, side, Number(target.dataset.kitUniform))) break;
        playClickSound();
        renderApp(state);
        mountMatchVisor(uiState.live);
        const again = side ? `[data-kit-side="${side}"][data-kit-uniform="${target.dataset.kitUniform}"]` : '[data-kit-side]';
        document.querySelector(`[data-action="set-match-kit"]${again}`)?.focus({ preventScroll: true });
        break;
      }

      case 'set-live-tactic':
        applyLiveTacticChange(target.dataset.tactic);
        break;

      case 'give-team-talk':
        giveLiveTeamTalk(target.dataset.talk);
        break;

      case 'give-order':
        giveLiveOrder(target.dataset.order);
        break;

      case 'toggle-live-others':
        if (uiState.live && uiState.live.isMatchScreen) {
          uiState.live.showOthers = !uiState.live.showOthers;
          playClickSound();
          const container = document.getElementById('matchOtherGamesList');
          if (container) {
            container.classList.toggle('hidden', !uiState.live.showOthers);
          }
          target.textContent = getOthersToggleLabel(state, uiState.live);
          if (uiState.live.showOthers) {
            updateLiveView(state);
          }
        }
        break;

      case 'open-gazette':
        playClickSound();
        openGazetteModal(state);
        break;

      case 'set-gazette-page':
        turnGazettePage(target.dataset.page);
        break;

      case 'sim-season': {
        if (uiState.live && uiState.live.completed) {
          destroyMatchVisor();
          uiState.live = null;
        }
        if (!uiState.live && state.dateIndex < state.calendar.length) {
          closeAllWindows();
          setActiveScreen('app');
          const lastPlayedRes = simulateRestOfSeason();
          if (lastPlayedRes) {
            publishRoundGazette(state, lastPlayedRes);
          }
          showLatestRound();
          syncTableRoundToLatest(state);
          playTitleFanfare();
          showToast(`Temporada ${state.year} concluída! Clique em Encerrar temporada.`, 'trophy-supercup');
          persistAndRender();
        }
        break;
      }

      case 'open-season-summary':
        openSeasonSummary();
        break;

      case 'next-season': {
        if (uiState.live && uiState.live.completed) {
          destroyMatchVisor();
          uiState.live = null;
        }
        if (!uiState.live) {
          closeAllWindows();
          advanceToNextSeason(state);
          skipWeeksWithoutGames(state);
          uiState.panelCenter = 'team';
          uiState.centralDateIndex = null;
          uiState.cupView = null;
          uiState.cupPrelimStage = 0;
          uiState.chartSelectedIds = [];
          syncUiWithFollowedClub(state);
          playConfirmSound();
          showToast(`Temporada ${state.year} iniciada!`, 'play');
          persistAndRender();
        }
        break;
      }

      case 'sim-multi-seasons': {
        if (uiState.live && uiState.live.completed) {
          destroyMatchVisor();
          uiState.live = null;
        }
        if (!uiState.live) {
          const count = Number(target.dataset.count) || 5;
          closeAllWindows();
          setActiveScreen('app');
          for (let i = 0; i < count; i++) {
            simulateRestOfSeason();
            advanceToNextSeason(state);
            skipWeeksWithoutGames(state);
          }
          uiState.panelCenter = 'team';
          uiState.centralDateIndex = null;
          uiState.cupView = null;
          uiState.cupPrelimStage = 0;
          uiState.chartSelectedIds = [];
          syncUiWithFollowedClub(state);
          playWhistleSound();
          showToast(`${count} temporadas simuladas! Bem-vindo a ${state.year}.`, 'fast-forward');
          persistAndRender();
        }
        break;
      }

      /* --------------------------------------------------------------------
         NAVEGAÇÃO, FILTROS & JANELAS
         -------------------------------------------------------------------- */
      case 'open-manual':
        playClickSound();
        openManualModal(target.dataset.topic || 'overview');
        break;

      case 'switch-manual-tab':
        playClickSound();
        openManualModal(target.dataset.manualTab || 'overview');
        break;

      case 'open-section':
        if (target.dataset.div) uiState.tableDiv = Number(target.dataset.div);
        showSection(target.dataset.section);
        break;

      case 'set-panel-center':
        uiState.panelCenter = target.dataset.view;
        playClickSound();
        renderApp(state);
        break;

      case 'set-panel-side':
        uiState.panelSide = target.dataset.view;
        if (target.dataset.view === 'table') uiState.centralTableDiv = getClubById(state, state.followedClubId)?.div ?? 0;
        playClickSound();
        renderApp(state);
        document.querySelector(`.panel-tabs [data-action="set-panel-side"][data-view="${uiState.panelSide}"]`)?.focus({ preventScroll: true });
        break;

      case 'select-attribute':
        uiState.panelAttribute = Number(target.dataset.index);
        playClickSound();
        renderApp(state);
        break;

      case 'set-profile-games-filter':
        playClickSound();
        setProfileGamesFilter(state, Number(target.dataset.clubId), target.dataset.filter);
        break;

      case 'open-club-table':
        uiState.tableDiv = getClubById(state, Number(target.dataset.clubId)).div;
        showSection('tables');
        break;

      case 'open-club-cup': {
        const clubId = Number(target.dataset.clubId);
        const lastStage = state.cup.stages.reduce(
          (last, stage, idx) => (stage.matches.some(m => m.homeId === clubId || m.awayId === clubId) ? idx : last),
          0
        );
        uiState.cupView = lastStage >= 3 ? 'final' : 'prelim';
        uiState.cupPrelimStage = Math.min(2, lastStage);
        showSection('cup');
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

      case 'set-central-div':
        uiState.centralDiv = Number(target.dataset.div);
        uiState.centralTableDiv = uiState.centralDiv;
        playClickSound();
        renderApp(state);
        break;

      case 'set-table-div': {
        const tableDiv = Number(target.dataset.div);
        const lastRound = state.leagues[tableDiv].rounds.length - 1;
        changeSection('tables', { tableDiv, tableRound: Math.min(uiState.tableRound, lastRound) });
        break;
      }

      case 'step-table-round':
        stepTableRound(Number(target.dataset.delta) || 0);
        break;

      case 'set-cup-view':
        changeSection('cup', { cupView: target.dataset.view });
        break;

      case 'set-cup-prelim-stage':
        changeSection('cup', { cupPrelimStage: Number(target.dataset.stage) });
        break;

      case 'set-market-attribute':
        changeSection('market', { marketAttribute: Number(target.dataset.attribute) });
        break;

      case 'buy-player':
        makeDeal(buyPlayer(state, getClubById(state, state.followedClubId), target.dataset.tier, uiState.marketAttribute));
        break;

      case 'sell-player': {
        const club = getClubById(state, state.followedClubId);
        if (window.confirm(`Vender um ${ROLES[uiState.marketAttribute]} por ${formatCash(getSalePrice(club))}? A venda não tem volta.`)) {
          makeDeal(sellPlayer(state, club, uiState.marketAttribute));
        }
        break;
      }

      case 'build-work': {
        const work = buildNextWork(state, getClubById(state, state.followedClubId));
        if (!work) break;
        playConfirmSound();
        persistAndRender();
        showToast(`Obra pronta: ${work.name}.`, 'stadium');
        break;
      }

      case 'set-start-tactic':
        if (!setStartTactic(getClubById(state, state.followedClubId), target.dataset.tactic)) break;
        playTacticSound();
        persistAndRender();
        break;

      case 'set-ticket':
        if (!setTicket(state, getClubById(state, state.followedClubId), target.dataset.ticket)) break;
        playConfirmSound();
        persistAndRender();
        break;

      case 'open-duel':
        uiState.duelClubId = Number(target.dataset.clubId);
        showSection('duel');
        break;

      case 'open-report':
        playClickSound();
        openReportWindow(state, Number(target.dataset.report));
        break;

      case 'set-rival-div':
        uiState.rivalDiv = target.dataset.div;
        playClickSound();
        updateRivalPicker(state);
        break;

      case 'select-rival':
        uiState.rivalPickId = Number(target.dataset.clubId);
        playClickSound();
        updateRivalPicker(state);
        break;

      case 'confirm-rival':
        confirmRival();
        break;

      case 'step-agenda-year': {
        const years = getAgendaYears(state);
        const index = years.indexOf(uiState.agendaYear ?? state.year) + Number(target.dataset.delta);
        changeSection('agenda', { agendaYear: years[index] ?? null });
        break;
      }

      case 'set-agenda-filter':
        changeSection('agenda', { agendaFilter: target.dataset.filter });
        break;

      case 'set-chart-filter':
        changeSection('charts', { chartFilter: target.dataset.filter });
        break;

      case 'set-map-div':
        changeSection('charts', { mapDiv: target.dataset.div === 'all' ? 'all' : Number(target.dataset.div) });
        break;

      case 'toggle-chart-colors':
        changeSection('charts', { chartShowAllColors: !uiState.chartShowAllColors });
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
        changeSection('charts');
        break;
      }

      case 'set-ranking-mode':
        changeSection('ranking', { rankingMode: target.dataset.mode });
        break;

      case 'set-ranking-div':
        changeSection('ranking', { rankingDivFilter: target.dataset.div });
        break;

      case 'set-clubs-div':
        changeSection('clubs', { clubsDiv: target.dataset.div });
        break;

      case 'sort-clubs':
        changeSection('clubs', { clubsSort: target.dataset.key });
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
          `Iniciar um novo universo em ${INITIAL_YEAR} com 80 clubes (4 Séries de 20, 38 rodadas e Copa em 7 fases)? Se quiser preservar o save atual de 32 clubes, clique em Cancelar e use Backup primeiro.`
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
        openClubSelectorModal(state);
        break;

      case 'open-settings':
        if (isActiveLiveMatchRunning()) {
          showToast('Finalize a partida em andamento antes de abrir as Opções.', 'warning');
          break;
        }
        playClickSound();
        openSettingsModal(state);
        break;

      case 'close-modal':
        dismissWindow();
        break;

      case 'follow-club':
        if (isActiveLiveMatchRunning()) {
          showToast('Finalize a partida em andamento antes de trocar de clube.', 'warning');
          break;
        }
        requestClubSelection(target.dataset.clubId);
        break;

      case 'confirm-import-club-new': {
        const clubData = uiState.pendingClubImport;
        const slotSel = document.getElementById('importClubSlot-new');
        if (!clubData || !slotSel) break;
        const slotId = Number(slotSel.value);
        if (!window.confirm(`Iniciar um novo universo em ${INITIAL_YEAR} com "${clubData.name}"? O save atual (Temporada ${state.year}) será substituído.`)) {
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
        if (!clubData) break;
        const replacedClub = readSelectedClub(state, 'importClubSlot-replace');
        if (!replacedClub) {
          showToast('Escolha o clube do save que vai mudar.', 'warning');
          break;
        }
        const newStrength = readStrengthChoice();
        const res = injectClubIntoExistingState(state, clubData, replacedClub.id, { newStrength });
        if (!res.ok) {
          showToast(res.error || 'Erro ao atualizar clube.', 'warning');
          break;
        }
        uiState.pendingClubImport = null;
        closeAllWindows();
        setActiveScreen('app');
        persistAndRender();
        playConfirmSound();
        showToast(
          res.adjustedAbbr
            ? `Identidade atualizada para "${res.club.name}" (sigla ${res.adjustedAbbr})!`
            : `"${res.club.name}" atualizado no save atual${newStrength === null ? '' : `, com força ${getShownStrength(res.club)}`}!`,
          'swap'
        );
        break;
      }

      case 'export-save':
        exportSaveJson();
        break;

      case 'reset-universe':
        resetToFresh80Universe(
          `Tem certeza que deseja apagar o histórico atual e iniciar um novo universo em ${INITIAL_YEAR} com 80 clubes?`
        );
        break;

      default:
        break;
    }
  });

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
      requestClubSelection(tile.dataset.clubId);
    }
  });

  document.addEventListener('keydown', evt => {
    if (uiState.screen === 'splash') {
      if (evt.code === 'Space' || evt.key === 'Enter') evt.preventDefault();
      skipSplashToMenu();
      return;
    }

    if (evt.key === 'Escape') {
      if (!closeTopMenu() && !clearSearch(evt)) dismissWindow();
      return;
    }
    if (evt.key === 'Tab') {
      keepTabInside(evt);
      return;
    }
    // Nomes de clubes que não são botões de verdade, mas abrem o Perfil
    if ((evt.key === 'Enter' || evt.code === 'Space') && evt.target.matches?.('[role="button"][data-action]')) {
      evt.preventDefault();
      evt.target.click();
      return;
    }

    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

    const arrow = getArrowDelta(evt);
    if (arrow && isTopWindow('tables')) {
      evt.preventDefault();
      stepTableRound(arrow);
      return;
    }
    const gazettePage = arrow && isTopWindow('gazette') && getAdjacentGazettePage(state, uiState.gazettePage, arrow);
    if (gazettePage) {
      evt.preventDefault();
      turnGazettePage(gazettePage);
      return;
    }
    if ((isAnyWindowOpen() && !isTopWindow('match-day')) || uiState.screen !== 'app') return;

    if (uiState.live && uiState.live.isMatchScreen && !uiState.live.completed) {
      if (!uiState.live.matchSession?.inPenalties && evt.key >= '1' && evt.key <= '5') {
        const idx = Number(evt.key) - 1;
        if (TACTICS_ORDER[idx]) {
          applyLiveTacticChange(TACTICS_ORDER[idx]);
        }
      } else if (evt.key >= '6' && evt.key <= '8') {
        giveLiveOrder(ORDER_IDS[Number(evt.key) - 6]);
      } else if (evt.code === 'Space') {
        evt.preventDefault();
        if (matchVisorCtrl?.skipOpening()) return;
        matchVisorCtrl?.skipPreMatch();
        toggleLivePause();
      }
      return;
    }

    if (isActiveLiveMatchRunning() || evt.ctrlKey || evt.metaKey || evt.altKey) return;

    if (arrow) {
      if (!canStepDates()) return;
      evt.preventDefault();
      stepCentralDate(arrow);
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

  document.addEventListener('input', evt => {
    const target = evt.target;
    if (!target) return;

    if (target.id === 'rankingSearchInput') {
      uiState.rankingSearch = target.value;
      updateRankingTableView(state);
    } else if (target.id === 'cupSearchInput') {
      uiState.cupSearch = target.value;
      updateCupPrelimView(state);
    } else if (target.id === 'clubsSearchInput') {
      uiState.clubsSearch = target.value;
      updateClubsView(state);
    } else if (target.id === 'rivalSearchInput') {
      uiState.rivalSearch = target.value;
      updateRivalPicker(state);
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
      target.id === 'importClubOrPackInput' &&
      target.files &&
      target.files[0]
    ) {
      handleImportClubOrPackFile(target.files[0]);
      target.value = '';
      return;
    }

    const action = target.dataset.action;
    if (action === 'set-chart-div') {
      changeSection('charts', { chartDiv: Number(target.value), chartSelectedIds: [] });
    } else if (action === 'set-chart-club') {
      changeSection('charts', { chartClubId: Number(target.value) });
    } else if (action === 'set-duel-club') {
      changeSection('duel', { duelClubId: Number(target.value) });
    } else if (action === 'change-import-club-div') {
      updateImportClubSlotOptions(state, target.dataset.importTarget, Number(target.value) || 0);
    }
  });

  // Os gráficos de linha são desenhados na largura da janela: redesenha quando ela muda
  let drawnChartWidth = getLineChartWidth();
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (getLineChartWidth() === drawnChartWidth) return;
      drawnChartWidth = getLineChartWidth();
      refreshSection(state, 'charts');
    }, 150);
  });

  const tooltip = document.getElementById('svgTooltip');
  document.addEventListener('mousemove', evt => {
    if (!tooltip) return;
    const tipEl = evt.target && evt.target.closest ? evt.target.closest('.svg-tip-target') : null;
    if (tipEl && tipEl.dataset.tip) {
      tooltip.innerHTML = tipEl.dataset.tip;
      tooltip.style.display = 'block';
      tooltip.style.left = `${Math.min(window.innerWidth - 270, evt.clientX + 14)}px`;
      tooltip.style.top = `${Math.max(8, Math.min(window.innerHeight - tooltip.offsetHeight - 10, evt.clientY + 14))}px`;
    } else {
      tooltip.style.display = 'none';
    }
  });
}

/* ==========================================================================
   BOOT INTELIGENTE (PREFS → ANTI-F5 → EDITOR → SPLASH → MENU PRINCIPAL)
   ========================================================================== */
const initialPrefs = loadPrefs();
applyPrefsToDocument(initialPrefs);
syncUiWithPrefs(initialPrefs);
mountStaticBrandLogos();
syncUiWithFollowedClub(state);
setupEventListeners();
// Os jogadores do visor chegam antes da primeira partida, sem disputar a rede com a abertura da página
window.setTimeout(loadSprites, 1500);

// 1) Exceção prioritária: partida em andamento ou disputa de pênaltis (Anti-F5)
const restoredLive = restoreActiveMatchSnapshot();
if (restoredLive) {
  uiState.live = restoredLive;
  setActiveScreen('app');
  renderApp(state);
  mountMatchVisor(restoredLive);
  if (!restoredLive.matchSession?.inPenalties) {
    restartLiveInterval();
  }
  const toastMsg = restoredLive.matchSession?.inPenalties
    ? 'Disputa de pênaltis restaurada! Clique em Retomar para continuar.'
    : `Partida restaurada aos ${restoredLive.minute}'! Retome para continuar.`;
  showToast(toastMsg, 'warning');
} else {
  // 2) Exceção de retorno do Editor (?pickClub=ID)
  const urlParams = new URLSearchParams(window.location.search);
  const pickClubParam = urlParams.get('pickClub');
  const hasPickClub = pickClubParam !== null && pickClubParam !== '' && !Number.isNaN(Number(pickClubParam));

  if (hasPickClub) {
    const cleanUrl = window.location.pathname + window.location.hash;
    try {
      window.history.replaceState({}, document.title, cleanUrl);
    } catch (e) {
      // Alguns navegadores podem recusar a troca da URL; o jogo segue normalmente
    }
    enterGameApp({ highlightClubId: Number(pickClubParam) });
  } else if (initialPrefs.skipIntro || urlParams.has('updatedClub')) {
    showStartMenu();
  } else {
    startSplashSequence();
  }
}

// Retorno do Editor depois de atualizar um clube do save (?updatedClub=ID)
const updatedClubParam = new URLSearchParams(window.location.search).get('updatedClub');
if (updatedClubParam) {
  window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
  const updatedClub = state.clubs.find(c => c.id === Number(updatedClubParam));
  if (updatedClub) showToast(`${updatedClub.name} atualizado no save, com força ${Math.round(updatedClub.str)}.`, 'swap');
}

if (consumeUnreadableSaveFlag()) {
  showToast('Seu save não pôde ser aberto. Uma cópia dele foi guardada no navegador.', 'warning');
}

// 3) Inicializa ponte do Painel Modo Desenvolvedor (inativo por padrão)
initDevTools({
  getState: () => state,
  isLiveRunning: isActiveLiveMatchRunning,
  restoreState: snapState => {
    stopLiveTimer();
    destroyMatchVisor();
    clearActiveMatchSnapshot();
    uiState.live = null;
    state = structuredClone(snapState);
    uiState.centralDateIndex = null;
    syncUiWithFollowedClub(state);
    closeAllWindows();
    persistAndRender();
  },
  persistAndRender,
  syncTableRound: () => syncTableRoundToLatest(state),
  findFollowedMatch: dateObj => findFollowedMatchOnDate(state, dateObj),
  showToast,
  /** Liga o Tudo ou Nada do jogador com o destino escolhido. */
  forceAllIn: fate => {
    const session = uiState.live?.matchSession;
    if (!uiState.live?.field || session.allIn?.[session.userSide] || session.tactic === ALL_IN) return false;
    session.allInWish = fate;
    applyLiveTacticChange(ALL_IN);
    return true;
  },
  /** Leva a partida em andamento até o intervalo. */
  skipToHalftime: () => {
    const live = uiState.live;
    if (!live?.field || live.completed || live.matchSession.minute >= 45) return false;
    matchVisorCtrl?.skipOpening();
    live.paused = false;
    while (!live.isHalftime) advanceLiveField(live, 1);
    return true;
  },
  /** Devolve as ordens do banco, para testar de novo na mesma partida. */
  resetOrders: () => {
    const live = uiState.live;
    if (!live?.field || live.completed) return false;
    live.matchSession.orders = [];
    saveActiveMatchSnapshot();
    updateLiveView(state);
    return true;
  },
  /** Troca a postura do rival na partida em andamento, com a frase e a etiqueta de sempre. */
  forceRivalTactic: tacticId => {
    const live = uiState.live;
    const session = live?.matchSession;
    if (!session?.rival || !live.field || live.completed || session.inPenalties || session.rival.tactic === tacticId) return false;
    Object.assign(session.rival, { tactic: tacticId, changedAt: session.minute });
    narrateToFeed(live, { type: 'rival_tactic', side: session.userSide === 'home' ? 'away' : 'home', min: session.minute, tacticId });
    live.pressure = live.field.getPressure();
    updateLiveView(state);
    return true;
  },
  openPreMatch: () => {
    skipToNextFollowedClubMatch();
    if (findFollowedMatchOnDate(state, state.calendar[state.dateIndex])) startWatchLive();
    else showToast('Nenhum jogo do seu clube disponível nesta data.', 'info');
  },
  // Sempre um perfil novo, para mostrar o que o painel acabou de mudar
  openClubProfile: clubId => {
    if (canDismissWindow()) closeAllWindows();
    openClubModal(state, clubId);
  },
  openGazette: () => openGazetteModal(state),
  // Mostra outros textos na página 4 sem mudar a edição guardada
  previewGazette: texts => openGazetteModal({ ...state, gazette: { ...state.gazette, ...texts } }, 'tunnel'),
  openTitleCelebration: cfg => openTitleCelebrationModal(state, cfg)
});