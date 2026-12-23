/* ==========================================================================
   PONTO DE ENTRADA (INICIALIZAÇÃO, EVENTOS E EXPOSIÇÃO DE DIAGNÓSTICOS)
   ========================================================================== */

import {
  loadState,
  saveState,
  createNewUniverse,
  parseImportedSave
} from './state.js';
import {
  executeCurrentDate,
  simulateRemainingSeason,
  advanceToNextSeason,
  simulateMultipleSeasons,
  getClubById
} from './engine.js';
import { runDiagnostics } from './diagnostics.js';
import {
  uiState,
  renderApp,
  updateLiveView,
  syncTableRoundToLatest,
  syncUiWithFollowedClub,
  getDefaultCentralDateIndex,
  getCentralViewDateIndex,
  setLiveSpeed,
  applyTheme,
  updateSoundButton,
  showToast,
  playWhistleSound,
  playGoalSound,
  prepareLiveSimulation,
  stopLiveTimer,
  openClubModal,
  openClubSelectorModal,
  openSettingsModal,
  closeModal
} from './ui.js';

let state = loadState();

// Expõe suíte de validação no Console (F12)
window.runDiagnostics = runDiagnostics;

function persistAndRender() {
  saveState(state);
  renderApp(state);
}

/* ==========================================================================
   CONTROLE DO MODO AO VIVO
   ========================================================================== */
function finishLiveSimulation() {
  if (!uiState.live) return;
  const precomputed = uiState.live.precomputed;
  stopLiveTimer();
  uiState.live = null;
  executeCurrentDate(state, precomputed);
  uiState.centralDateIndex = null;
  syncTableRoundToLatest(state);
  playWhistleSound();
  showToast('Fim de jogo! Resultados consolidados.');
  persistAndRender();
}

function tickLiveSimulation() {
  const live = uiState.live;
  if (!live || live.paused) return;

  live.minute += 1;
  let anyGoal = false;

  live.matches.forEach(lm => {
    lm.flash = false;
    const newGoals = lm.res.events.filter(ev => ev.min === live.minute);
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

  if (anyGoal) playGoalSound();

  if (live.minute >= 90) {
    finishLiveSimulation();
    return;
  }

  updateLiveView(state);
}

function restartLiveInterval() {
  stopLiveTimer();
  if (!uiState.live) return;
  const ms = Math.round(160 / uiState.live.speed);
  uiState.live.timerId = setInterval(tickLiveSimulation, ms);
}

function startWatchLive() {
  if (state.dateIndex >= state.calendar.length || uiState.live) return;
  uiState.activeTab = 'central';
  uiState.centralDateIndex = null;
  uiState.live = prepareLiveSimulation(state);
  if (!uiState.live) return;
  playWhistleSound();
  renderApp(state);
  restartLiveInterval();
}

/* ==========================================================================
   EXPORTAÇÃO E IMPORTAÇÃO DE SAVE JSON
   ========================================================================== */
function exportSaveJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `golmanager_save_${state.year}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Save exportado com sucesso!');
}

function handleImportFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = parseImportedSave(reader.result);
      stopLiveTimer();
      uiState.live = null;
      state = imported;
      uiState.centralDateIndex = null;
      syncUiWithFollowedClub(state, true);
      closeModal();
      persistAndRender();
      showToast(`Save importado (Temporada ${state.year}, v${state.saveVersion})!`);
    } catch (err) {
      showToast('Erro ao importar arquivo JSON.');
    }
  };
  reader.readAsText(file);
}

/* ==========================================================================
   DELEGAÇÃO GLOBAL DE EVENTOS (ZERO ONCLICK INLINE)
   ========================================================================== */
function setupEventListeners() {
  document.addEventListener('click', evt => {
    // Fechar modal clicando no backdrop
    if (evt.target && evt.target.id === 'modalBackdrop') {
      closeModal();
      return;
    }

    const target = evt.target.closest('[data-action]');
    if (!target) return;

    const action = target.dataset.action;

    switch (action) {
      case 'sim-round':
        if (state.dateIndex < state.calendar.length && !uiState.live) {
          executeCurrentDate(state);
          uiState.centralDateIndex = null;
          syncTableRoundToLatest(state);
          playWhistleSound();
          persistAndRender();
        }
        break;

      case 'watch-live':
        startWatchLive();
        break;

      case 'live-toggle-pause':
        if (uiState.live) {
          uiState.live.paused = !uiState.live.paused;
          updateLiveView(state);
        }
        break;

      case 'live-cycle-speed':
        if (uiState.live) {
          const nextSpeed = uiState.live.speed === 1 ? 2 : uiState.live.speed === 2 ? 4 : 1;
          uiState.live.speed = setLiveSpeed(nextSpeed);
          restartLiveInterval();
          updateLiveView(state);
        }
        break;

      case 'live-skip':
        finishLiveSimulation();
        break;

      case 'sim-season':
        if (!uiState.live) {
          simulateRemainingSeason(state);
          uiState.centralDateIndex = null;
          syncTableRoundToLatest(state);
          playWhistleSound();
          showToast(`Temporada ${state.year} concluída!`);
          persistAndRender();
        }
        break;

      case 'next-season':
        if (!uiState.live) {
          advanceToNextSeason(state);
          uiState.centralDateIndex = null;
          syncUiWithFollowedClub(state, true);
          showToast(`Temporada ${state.year} iniciada!`);
          persistAndRender();
        }
        break;

      case 'sim-multi-seasons':
        if (!uiState.live) {
          const count = Number(target.dataset.count) || 5;
          simulateMultipleSeasons(state, count);
          uiState.centralDateIndex = null;
          syncUiWithFollowedClub(state, true);
          showToast(`${count} temporadas simuladas! Bem-vindo a ${state.year}.`);
          persistAndRender();
        }
        break;

      case 'toggle-sound':
        uiState.soundEnabled = !uiState.soundEnabled;
        updateSoundButton();
        showToast(uiState.soundEnabled ? 'Som ativado' : 'Som silenciado');
        break;

      case 'toggle-theme':
        applyTheme(uiState.theme === 'dark' ? 'light' : 'dark');
        if (!uiState.live) renderApp(state);
        break;

      case 'switch-tab': {
        const nextTab = target.dataset.tab || 'central';
        uiState.activeTab = nextTab;
        if (nextTab === 'tables') {
          syncTableRoundToLatest(state);
        }
        renderApp(state);
        break;
      }

      case 'step-central-date': {
        if (uiState.live) break;
        const totalDates = state.calendar.length;
        if (totalDates === 0) break;
        const delta = Number(target.dataset.delta) || 0;
        const currentView = getCentralViewDateIndex(state);
        const nextIdx = Math.max(0, Math.min(totalDates - 1, currentView + delta));
        uiState.centralDateIndex = nextIdx === getDefaultCentralDateIndex(state) ? null : nextIdx;
        renderApp(state);
        break;
      }

      case 'reset-central-date':
        if (!uiState.live) {
          uiState.centralDateIndex = null;
          renderApp(state);
        }
        break;

      case 'step-central-table-div': {
        const totalDivs = state.leagues.length;
        if (totalDivs === 0) break;
        const delta = Number(target.dataset.delta) || 0;
        uiState.centralTableDiv = Math.max(0, Math.min(totalDivs - 1, uiState.centralTableDiv + delta));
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
        renderApp(state);
        break;
      }

      case 'step-table-round': {
        const league = state.leagues[uiState.tableDiv];
        const totalRounds = league && Array.isArray(league.rounds) ? league.rounds.length : 1;
        const delta = Number(target.dataset.delta) || 0;
        uiState.tableRound = Math.max(0, Math.min(totalRounds - 1, uiState.tableRound + delta));
        renderApp(state);
        break;
      }

      case 'set-ranking-mode':
        uiState.rankingMode = target.dataset.mode || 'national';
        renderApp(state);
        break;

      case 'open-club-modal':
        openClubModal(state, Number(target.dataset.clubId));
        break;

      case 'open-club-selector':
        openClubSelectorModal(state);
        break;

      case 'open-settings':
        openSettingsModal(state);
        break;

      case 'close-modal':
        closeModal();
        break;

      case 'follow-club': {
        const rawId = target.dataset.clubId;
        if (rawId === '' || rawId === undefined) {
          state.followedClubId = null;
          showToast('Modo Comissário ativado.');
        } else {
          const club = getClubById(state, Number(rawId));
          if (club) {
            state.followedClubId = club.id;
            uiState.centralTableDiv = club.div;
            if (uiState.centralDiv !== 'all') {
              uiState.centralDiv = club.div;
            }
            uiState.tableDiv = club.div;
            uiState.chartDiv = club.div;
            uiState.chartClubId = club.id;
            showToast(`Acompanhando ${club.name}!`);
          }
        }
        closeModal();
        persistAndRender();
        break;
      }

      case 'export-save':
        exportSaveJson();
        break;

      case 'reset-universe':
        if (window.confirm('Tem certeza que deseja apagar o histórico atual e iniciar um novo universo em 2026?')) {
          stopLiveTimer();
          uiState.live = null;
          state = createNewUniverse();
          uiState.centralDateIndex = null;
          uiState.centralTableDiv = 0;
          syncTableRoundToLatest(state);
          closeModal();
          persistAndRender();
          showToast('Novo universo iniciado!');
        }
        break;

      default:
        break;
    }
  });

  document.addEventListener('change', evt => {
    const target = evt.target;
    if (!target) return;

    if (target.id === 'importSaveInput' && target.files && target.files[0]) {
      handleImportFile(target.files[0]);
      return;
    }

    const action = target.dataset.action;
    if (action === 'set-chart-div') {
      uiState.chartDiv = Number(target.value) || 0;
      renderApp(state);
    } else if (action === 'set-chart-club') {
      uiState.chartClubId = Number(target.value) || 0;
      renderApp(state);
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
   BOOT
   ========================================================================== */
applyTheme('dark');
updateSoundButton();
syncUiWithFollowedClub(state, false);
setupEventListeners();
renderApp(state);