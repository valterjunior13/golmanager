/* ==========================================================================
   PAINEL DE MODO DESENVOLVEDOR (GAVETA LATERAL RECOLHÍVEL + MINI HUD FPS)
   Sprint 9 (v1.1):
   - Ativação discreta: ?dev=1, window.toggleDevMode() ou 5 cliques no BUILD_INFO.
   - Zero overhead quando desligado (sem DOM e sem requestAnimationFrame).
   - Snapshot/Restaurar de segurança, Perf & runDiagnostics(50), Calculadora
     Analítica de Probabilidades, Disparadores de Carreira/Calendário e Visor.
   ========================================================================== */

import { STORIES } from './gazette-stories-texts.js';
import { INTERVIEWS, LETTERS } from './gazette-tunnel-texts.js';
import {
  DIV_NAMES,
  DIV_SHORT,
  TACTICS_ORDER,
  TACTICS_CONFIG,
  CAREER_CONFIG
} from './config.js';
import { BUILD_INFO } from './build-info.js';
import {
  getClubById,
  getClubBadges,
  inspectMatchProbabilities,
  executeCurrentDate,
  getDateTag,
  isMatchDate,
  usesWeekCalendar,
  createLiveMatchSession
} from './engine.js';
import { buildSeasonGoals } from './board-goals.js';
import { getStateStorageStats } from './state.js';
import { trainClub } from './attributes.js';
import {
  ensureCareerState,
  isPureMode,
  formatCash,
  addCardToHand,
  triggerMilestoneEvent,
  triggerStoryNow,
  triggerNextChapter,
  discardPendingEvent,
  buildBoardHearing,
  generateJobOffersAfterFiring,
  processCareerAfterDate,
  getCareerMatchModifiers,
  getDivEconomy
} from './career.js';
import { BROADCAST_LEVELS, MODERN_TV_LEVEL } from './broadcast.js';
import { moveCash } from './finance.js';
import { SPONSOR_BRANDS, renderSponsorLogo } from './sponsor-logos.js';
import { NOVELA_IDS, SURPRISE_IDS, getStoryName } from './career-stories.js';
import {
  COMMENTATOR_ORDER,
  COMMENTATOR_STYLES,
  getVisorSponsorBoards,
  getHalftimeTalk,
  getPreMatchVisorCaption,
  publishRoundGazette
} from './commentary.js';
import { createMatchVisorController } from './match-canvas.js';
import { createMatchField } from './match-field.js';
import {
  runDiagnostics,
  runTacticsBenchmark,
  TACTIC_BENCHMARK_SCENARIOS
} from './diagnostics.js';
import {
  ICON_GRID_SIZE,
  ICON_GROUPS,
  ICON_KEYS,
  escapeHtml,
  renderIcon
} from './icons.js';
import { renderCrest } from './crests.js';
import { getClubKits } from './kits.js';
import {
  loadPrefs,
  updatePref,
  applyPrefsToDocument
} from './prefs.js';

const DEV_SAMPLE_CUSTOM_SVG =
  '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M16,12 L84,12 L84,56 C84,78 50,92 50,92 C50,92 16,78 16,56 Z" fill="#1d4ed8" stroke="#facc15" stroke-width="6"/>' +
  '<path d="M19,44 L81,44 L81,58 L19,58 Z" fill="#facc15"/>' +
  '<polygon points="50,22 55,34 68,35 58,43 61,56 50,49 39,56 42,43 32,35 45,34" fill="#ffffff"/>' +
  '</svg>';

const DEV_SESSION_KEY = 'golmanager_dev_mode_v1';
const DEV_SNAPSHOT_KEY = 'golmanager_dev_snapshot_v1';

const devState = {
  enabled: false,
  collapsed: false,
  goalShift: 0,
  textIdx: -1,        // último texto aberto em "Textos da Página 4"
  activeTab: 'perf', // 'perf' | 'calc' | 'career' | 'visor' | 'visual'
  badgeIdx: -1,       // último clube aberto em "Perfil c/ Selo"
  fpsMonitorOn: false,
  fpsCurrent: null,
  fpsMin: null,
  lastSimMs: null,
  lastRenderMs: null,
  diagRunning: false,
  diagSeasons: 50,
  diagResult: null,
  tacticsBenchRunning: false,
  tacticsBenchRows: null,
  // Estado da Calculadora de Probabilidades
  calc: {
    homeId: 0,
    awayId: 1,
    isNeutral: false,
    tacticSide: 'home',
    tacticId: 'equilibrado',
    fatigue: 0,
    homeCareerDelta: 0,
    awayCareerDelta: 0,
    useCurrentForm: true
  },
  // Estado da bancada do Visor
  visor: {
    homeId: 0,
    awayId: 1,
    channel: 'classico',
    level: MODERN_TV_LEVEL,
    titleKey: 'serieA'
  },
  // Estado da Bancada Visual Sprint 10 (Ícones 100x100 com Halo & Estrelas customSvg)
  visual: {
    iconSize: 36,
    bg: 'light',
    halo: 'auto', // 'auto' | 'on' | 'off'
    group: 'all',
    crestSize: 46,
    crestStyle: ''
  },
  // Contador dos 5 cliques no carimbo BUILD_INFO
  buildTapCount: 0,
  buildTapTimer: null
};

let bridge = null;
let rootEl = null;
let fpsRafId = null;
let fpsFrameCount = 0;
let fpsWindowStart = 0;
let previewVisorCtrl = null;
let previewInPenalties = false;
let listenersBound = false;

/* ==========================================================================
   SNAPSHOT DE SEGURANÇA (PARA TESTES DESTRUTIVOS SEM PERDER O SAVE REAL)
   ========================================================================== */
function getSnapshotMeta() {
  try {
    const raw = sessionStorage.getItem(DEV_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.meta || null;
  } catch (e) {
    return null;
  }
}

function saveDevSnapshot() {
  if (!bridge) return;
  const st = bridge.getState();
  if (!st) return;
  try {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const club = st.followedClubId != null ? getClubById(st, st.followedClubId) : null;
    const payload = {
      meta: {
        savedAt: `${hh}:${mm}`,
        year: st.year,
        dateIndex: st.dateIndex,
        clubAbbr: club ? club.abbr : '—'
      },
      state: st
    };
    sessionStorage.setItem(DEV_SNAPSHOT_KEY, JSON.stringify(payload));
    bridge.showToast(`Snapshot Dev salvo (${st.year} • Data ${st.dateIndex})!`, 'save');
    renderDevTools();
  } catch (e) {
    bridge.showToast('Falha ao salvar snapshot no sessionStorage.', 'warning');
  }
}

function restoreDevSnapshot() {
  if (!bridge) return;
  if (bridge.isLiveRunning()) {
    bridge.showToast('Finalize a partida ao vivo antes de restaurar snapshot.', 'warning');
    return;
  }
  try {
    const raw = sessionStorage.getItem(DEV_SNAPSHOT_KEY);
    if (!raw) {
      bridge.showToast('Nenhum snapshot salvo nesta sessão.', 'warning');
      return;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.state) return;
    bridge.restoreState(parsed.state);
    bridge.showToast(`Snapshot restaurado (${parsed.meta?.year} • Data ${parsed.meta?.dateIndex})!`, 'reset');
    renderDevTools();
  } catch (e) {
    bridge.showToast('Erro ao restaurar snapshot.', 'warning');
  }
}

/* ==========================================================================
   MONITOR DE FPS (SOMENTE ATIVO QUANDO O USUÁRIO LIGAR — ZERO OVERHEAD)
   ========================================================================== */
function updateLiveFpsNodes() {
  const fpsVal = devState.fpsCurrent;
  const cls = fpsVal == null ? '' : fpsVal >= 50 ? '' : fpsVal >= 30 ? 'warn' : 'bad';
  const text = fpsVal == null ? '— FPS' : `${fpsVal} FPS`;

  const hudEl = document.getElementById('devHudFpsValue');
  if (hudEl) {
    hudEl.textContent = text;
    hudEl.className = `dev-hud-fps ${cls}`;
  }
  const kpiEl = document.getElementById('devPerfFpsKpi');
  if (kpiEl) {
    kpiEl.textContent = fpsVal == null
      ? 'Desligado'
      : `${fpsVal} FPS (mín ${devState.fpsMin ?? fpsVal})`;
  }
}

function stopFpsLoop() {
  if (fpsRafId) {
    cancelAnimationFrame(fpsRafId);
    fpsRafId = null;
  }
  devState.fpsCurrent = null;
  devState.fpsMin = null;
  updateLiveFpsNodes();
}

function startFpsLoop() {
  stopFpsLoop();
  if (!devState.enabled || !devState.fpsMonitorOn) return;
  fpsFrameCount = 0;
  fpsWindowStart = performance.now();

  const tick = now => {
    if (!devState.enabled || !devState.fpsMonitorOn) {
      fpsRafId = null;
      return;
    }
    fpsFrameCount += 1;
    const delta = now - fpsWindowStart;
    if (delta >= 500) {
      const fps = Math.round((fpsFrameCount * 1000) / delta);
      devState.fpsCurrent = fps;
      devState.fpsMin = devState.fpsMin == null ? fps : Math.min(devState.fpsMin, fps);
      fpsFrameCount = 0;
      fpsWindowStart = now;
      updateLiveFpsNodes();
    }
    fpsRafId = requestAnimationFrame(tick);
  };
  fpsRafId = requestAnimationFrame(tick);
}

/* ==========================================================================
   CONTROLE DO CANVAS PREVIEW DO VISOR (SOMENTE NA ABA VISOR)
   ========================================================================== */
/** Fila das conversas de intervalo da bancada, separada da partida. */
const previewHalftimeSession = { userSide: 'home', phraseTurns: { matchNumber: 0 } };

function destroyPreviewVisor() {
  if (previewVisorCtrl) {
    previewVisorCtrl.destroy();
    previewVisorCtrl = null;
  }
  previewInPenalties = false;
}

function mountPreviewVisor(isNeutral = false) {
  destroyPreviewVisor();
  if (!devState.enabled || devState.collapsed || devState.activeTab !== 'visor' || !bridge) return;
  const canvas = document.getElementById('devVisorCanvas');
  if (!canvas) return;

  const st = bridge.getState();
  const clubH = getClubById(st, Number(devState.visor.homeId)) || st.clubs[0];
  const clubA = getClubById(st, Number(devState.visor.awayId)) || st.clubs[1];

  previewVisorCtrl = createMatchVisorController(canvas);
  previewVisorCtrl.configure({
    homeClub: clubH,
    awayClub: clubA,
    sponsorBoards: getVisorSponsorBoards(),
    broadcastLevel: devState.visor.level,
    channel: devState.visor.channel,
    isNeutral
  });
  previewVisorCtrl.setMatchState({
    minute: 32,
    hg: 1,
    ag: 1,
    speed: 1,
    paused: false,
    isHalftime: false,
    completed: false
  });
  startPreviewField();
}

/** Lances que a bancada procura numa partida: o letreiro de js/match-field.js e, depois dos dois-pontos, o tipo
 * de gol ou de cena e o lance raro que a partida deve provocar (`wish`, em js/match-sim-core.js). */
const FIELD_MOMENTS = [
  ['goal', 'Gol'], ['goal:chip', 'Gol de Cavadinha'], ['goal:keeper_error', 'Frango'], ['goal:cutback', 'Gol: Passe p/ Trás'],
  ['goal:one_two', 'Gol: Tabela'], ['goal:scramble', 'Gol: Bate-Rebate'],
  ['save', 'Defesa'], ['woodwork', 'Bola na Trave'], ['line', 'Tirada na Linha'], ['wide', 'Chute p/ Fora'],
  ['corner', 'Escanteio'], ['throwIn', 'Lateral'], ['goalKick', 'Tiro de Meta'], ['freeKick', 'Falta'], ['penalty', 'Pênalti'],
  ['goal:volley:volley', 'Gol de Voleio'], ['goal:diving_header:dive', 'Gol de Peixinho'],
  ['goal:bicycle:bike', 'Gol de Bicicleta'], ['goal:own_goal:own', 'Gol Contra'], ['corner::shortCorner', 'Escanteio Curto'],
  ['keeper_up::keeperUp', 'Goleiro na Área'], ['stall::stall', 'Bola Presa no Canto'], ['advantage::advantage', 'Lei da Vantagem'],
  ['yellow_card::protest', 'Cartão com Reclamação'], ['care:medic:medic', 'Atendimento'], ['care:stretcher:stretcher', 'Maca'],
  ['yellow_card', 'Cartão Amarelo'], ['red_card', 'Expulsão'], ['fulltime', 'Fim de Jogo']
];
const MAX_SEEK_MATCHES = 120;
/** Quanto antes do lance a bancada começa a mostrar, em passos. */
const SEEK_LEAD = 150;
let previewLastPlay = null;
/** Último gol da bancada, para o replay automático da Super: `isWaiting` até a festa acabar. */
let previewGoal = null;
let isPreviewReplayOn = false;

function clearPreviewPlays() {
  previewLastPlay = null;
  previewGoal = null;
  isPreviewReplayOn = false;
}

/** Como na partida: o campo espera o replay. */
function playPreviewReplay() {
  previewGoal.isWaiting = false;
  isPreviewReplayOn = Boolean(previewVisorCtrl?.playReplay(previewGoal.play, () => { isPreviewReplayOn = false; }));
  return isPreviewReplayOn;
}

function createPreviewField(tactic, seed, wish = null) {
  const st = bridge.getState();
  const [home, away] = [devState.visor.homeId, devState.visor.awayId].map(id => getClubById(st, Number(id)));
  const session = createLiveMatchSession(home ?? st.clubs[0], away ?? st.clubs[1], { userSide: 'home', initialTactic: tactic });
  return { session, field: createMatchField(session, { seed, wish }) };
}

/** Faz o campo andar no visor da bancada, sem parar no intervalo. */
function showPreviewField({ session, field }) {
  previewVisorCtrl?.setField(field, ticks => {
    if (isPreviewReplayOn || (previewGoal?.isWaiting && field.isPartyEnding() && playPreviewReplay())) return;
    const events = field.advance(ticks);
    if (field.isHalftime()) field.startSecondHalf();
    previewLastPlay = events.findLast(ev => ev.clip !== undefined) ?? previewLastPlay;
    const goal = events.find(ev => ev.type === 'goal');
    if (goal) previewGoal = { play: goal, isWaiting: true };
    previewVisorCtrl?.setMatchState({ minute: session.minute, hg: session.hg, ag: session.ag });
  });
}

function startPreviewField(tactic = 'equilibrado') {
  clearPreviewPlays();
  showPreviewField(createPreviewField(tactic, Math.floor(Math.random() * 1e9)));
}

/** Procura o lance em partidas seguidas e mostra a primeira que o tem, pouco antes dele. */
function showPreviewMoment(id) {
  const [name, kind, wish] = id.split(':');
  const isFound = ({ note } = {}) => note?.name === name && (!kind || [note.kind, note.take].includes(kind));
  clearPreviewPlays();
  const start = Math.floor(Math.random() * 1e9);
  for (let i = 0; i < MAX_SEEK_MATCHES; i++) {
    const { field } = createPreviewField('equilibrado', start + i, wish);
    const { origin } = field.save(); // a sessão sorteia uma variação ao nascer: a segunda volta precisa da mesma
    let ticks = 0;
    while (!field.isOver()) {
      if (field.isHalftime()) field.startSecondHalf();
      field.advance(1);
      ticks += 1;
      if (isFound(field.getMoment().to)) break;
    }
    if (!isFound(field.getMoment().to)) continue;
    const session = structuredClone(origin);
    const found = { session, field: createMatchField(session, { seed: start + i, wish }) };
    for (let left = ticks - SEEK_LEAD; left > 0; left--) {
      if (found.field.isHalftime()) found.field.startSecondHalf();
      found.field.advance(1);
    }
    showPreviewField(found);
    return;
  }
}

/* ==========================================================================
   RENDERIZAÇÃO DAS 4 ABAS DA GAVETA
   ========================================================================== */
function renderClubOptions(state, selectedId) {
  return [...state.clubs]
    .sort((a, b) => (a.div !== b.div ? a.div - b.div : b.str - a.str || a.name.localeCompare(b.name, 'pt-BR')))
    .map(c => `<option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>[${DIV_SHORT[c.div]}] ${escapeHtml(c.name)} (F${c.str})</option>`)
    .join('');
}

function renderPerfTabHtml(state) {
  const storage = getStateStorageStats(state);
  const mem = performance && performance.memory
    ? `${(performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1)} MB`
    : 'N/D neste nav.';
  const fpsTxt = devState.fpsMonitorOn
    ? (devState.fpsCurrent != null ? `${devState.fpsCurrent} FPS (mín ${devState.fpsMin ?? devState.fpsCurrent})` : 'Medindo...')
    : 'Desligado';

  let diagHtml = '<div style="font-size:11.5px; color:var(--text-muted);">Clique acima para executar a bateria completa sem alterar seu save atual.</div>';
  if (devState.diagRunning) {
    diagHtml = '<div class="dev-diag-result"><strong>Executando runDiagnostics...</strong><span>Aguarde alguns milissegundos.</span></div>';
  } else if (devState.diagResult) {
    const r = devState.diagResult;
    diagHtml = `
      <div class="dev-diag-result">
        <span class="dev-diag-badge ${r.passed ? 'ok' : 'fail'}">
          ${r.passed ? '✓ APROVADO' : `✕ FALHOU (${r.errors.length} erro(s))`} • ${r.seasons} temps em ${r.elapsedMs} ms
        </span>
        <div class="dev-diag-list num">
          <div><strong>Build / Save:</strong> ${escapeHtml(BUILD_INFO.version)} • saveVersion = ${state.saveVersion} • Pico ${r.peakJsonKB} KB</div>
          <div><strong>Casa/Fora (10k):</strong> ${r.stats.homeWinPct.toFixed(1)}% / ${r.stats.drawPct.toFixed(1)}% / ${r.stats.awayWinPct.toFixed(1)}%</div>
          <div><strong>Neutro (40k):</strong> Δ ${r.stats.neutralDiffPct.toFixed(2)}% • <strong>Pênaltis (5k):</strong> ${r.visorStats.conversionPct.toFixed(1)}%</div>
          <div><strong>Carreira:</strong> ${r.careerStats.ok ? `OK (~${r.careerStats.careerKB} KB)` : 'FALHOU'} • <strong>Ícones:</strong> ${r.iconsChecked}</div>
          <div><strong>Força A–D:</strong> [${r.initialAvgStr.join('/')}] → [${r.finalAvgStr.join('/')}]</div>
        </div>
        ${r.errors.length > 0 ? `
          <div class="dev-diag-errors">
            ${r.errors.slice(0, 12).map(e => `<div>• ${escapeHtml(e)}</div>`).join('')}
          </div>` : ''}
      </div>`;
  }

  return `
    <div class="dev-section">
      <div class="dev-section-title">
        <span>Telemetria em Tempo Real</span>
        <button type="button" class="btn btn-sm ${devState.fpsMonitorOn ? 'btn-primary' : ''}" data-dev-action="toggle-fps">
          ${devState.fpsMonitorOn ? 'FPS: LIGADO' : 'Ligar Monitor FPS'}
        </button>
      </div>
      <div class="dev-kpi-grid num">
        <div class="dev-kpi">
          <span class="dev-kpi-label">FPS (rAF)</span>
          <span class="dev-kpi-val" id="devPerfFpsKpi">${fpsTxt}</span>
        </div>
        <div class="dev-kpi">
          <span class="dev-kpi-label">localStorage</span>
          <span class="dev-kpi-val">${storage.jsonKB} KB (${storage.pctOf5MB}%)</span>
        </div>
        <div class="dev-kpi">
          <span class="dev-kpi-label">Última Simulação</span>
          <span class="dev-kpi-val">${devState.lastSimMs != null ? `${devState.lastSimMs.toFixed(1)} ms` : '—'}</span>
        </div>
        <div class="dev-kpi">
          <span class="dev-kpi-label">Último Render</span>
          <span class="dev-kpi-val">${devState.lastRenderMs != null ? `${devState.lastRenderMs.toFixed(1)} ms` : '—'}</span>
        </div>
        <div class="dev-kpi" style="grid-column:span 2;">
          <span class="dev-kpi-label">Memória JS Heap (Chromium)</span>
          <span class="dev-kpi-val">${mem}</span>
        </div>
      </div>
    </div>

    <div class="dev-section">
      <div class="dev-section-title">
        <span>Suíte runDiagnostics (Motor &amp; Integridade)</span>
      </div>
      <div class="dev-btn-grid">
        <button type="button" class="btn btn-primary" data-dev-action="run-diag" data-seasons="50" ${devState.diagRunning ? 'disabled' : ''}>Rodar runDiagnostics(50)</button>
        <button type="button" class="btn" data-dev-action="run-diag" data-seasons="10" ${devState.diagRunning ? 'disabled' : ''}>Rápido (10 temps)</button>
      </div>
      ${diagHtml}
    </div>`;
}

function renderTacticsBenchHtml() {
  const rows = devState.tacticsBenchRows;
  const running = devState.tacticsBenchRunning;
  let bodyHtml = '<div style="font-size:11.5px; color:var(--text-muted);">Joga partidas de teste com cada postura e mostra os pontos por jogo, sem alterar seu save.</div>';
  if (running) {
    bodyHtml = '<div class="dev-diag-result"><strong>Simulando partidas...</strong><span>Aguarde alguns segundos.</span></div>';
  } else if (rows) {
    const best = Object.fromEntries(TACTIC_BENCHMARK_SCENARIOS.map(sc => [sc.id, Math.max(...rows.map(r => r.points[sc.id]))]));
    bodyHtml = `
      <div style="overflow-x:auto;">
        <table class="dev-table num">
          <thead>
            <tr>
              <th class="left" style="white-space:normal;">Pontos por jogo</th>
              ${TACTIC_BENCHMARK_SCENARIOS.map(sc => `<th style="white-space:normal;">${escapeHtml(sc.label)}</th>`).join('')}
              <th>Cansaço</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td class="left">${escapeHtml(TACTICS_CONFIG[r.tacticId].shortName)}</td>
                ${TACTIC_BENCHMARK_SCENARIOS.map(sc => {
                  const val = r.points[sc.id].toFixed(2);
                  return `<td>${r.points[sc.id] === best[sc.id] ? `<strong>${val}</strong>` : val}</td>`;
                }).join('')}
                <td>${Math.round(r.endFatigue)}%</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div style="font-size:11px; color:var(--text-muted); line-height:1.45;">Média entre casa e fora, mesma postura até o fim. O cansaço é o do fim dos 90 minutos. Diferenças de até 0,03 podem ser sorte.</div>`;
  }
  return `
    <div class="dev-section">
      <div class="dev-section-title">
        <span>Comparativo das 5 Táticas</span>
        <button type="button" class="btn btn-sm" data-dev-action="run-tactics-bench" ${running ? 'disabled' : ''}>Rodar Comparativo</button>
      </div>
      ${bodyHtml}
    </div>`;
}

function renderCalcTabHtml(state) {
  const cfg = devState.calc;
  const clubH = getClubById(state, Number(cfg.homeId)) || state.clubs[0];
  const clubA = getClubById(state, Number(cfg.awayId)) || state.clubs[1];
  const lgH = cfg.useCurrentForm ? state.leagues[clubH.div] : null;
  const lgA = cfg.useCurrentForm ? state.leagues[clubA.div] : null;

  const res = inspectMatchProbabilities(clubH, clubA, {
    isNeutral: cfg.isNeutral,
    homeLeague: lgH,
    awayLeague: lgA,
    tacticSide: cfg.tacticSide,
    tacticId: cfg.tacticId,
    fatigue: cfg.fatigue,
    homeCareerDelta: cfg.homeCareerDelta,
    awayCareerDelta: cfg.awayCareerDelta
  });

  const tacticOpts = TACTICS_ORDER.map(tid =>
    `<option value="${tid}" ${cfg.tacticId === tid ? 'selected' : ''}>${TACTICS_CONFIG[tid].name}</option>`
  ).join('');

  const fmtSigned = v => (v > 0 ? `+${v}` : String(v));

  return `
    <div class="dev-section">
      <div class="dev-section-title">
        <span>Confronto &amp; Variáveis</span>
        <button type="button" class="btn btn-sm" data-dev-action="calc-load-next">Próximo do Meu Clube</button>
      </div>
      <div class="dev-form-grid">
        <div class="dev-field span-2">
          <label>Mandante (Casa)</label>
          <select class="dev-select" data-dev-calc="homeId">${renderClubOptions(state, clubH.id)}</select>
        </div>
        <div class="dev-field span-2">
          <label>Visitante (Fora)</label>
          <select class="dev-select" data-dev-calc="awayId">${renderClubOptions(state, clubA.id)}</select>
        </div>
        <div class="dev-field">
          <label>Local</label>
          <select class="dev-select" data-dev-calc="isNeutral">
            <option value="false" ${!cfg.isNeutral ? 'selected' : ''}>Casa vs. Fora</option>
            <option value="true" ${cfg.isNeutral ? 'selected' : ''}>Campo Neutro</option>
          </select>
        </div>
        <div class="dev-field">
          <label>Fase Recente (5J)</label>
          <select class="dev-select" data-dev-calc="useCurrentForm">
            <option value="true" ${cfg.useCurrentForm ? 'selected' : ''}>Usar Fase Atual</option>
            <option value="false" ${!cfg.useCurrentForm ? 'selected' : ''}>Zerar Fase (0)</option>
          </select>
        </div>
        <div class="dev-field">
          <label>Aplicar Tática em</label>
          <select class="dev-select" data-dev-calc="tacticSide">
            <option value="none" ${cfg.tacticSide === 'none' ? 'selected' : ''}>Nenhum (Instantâneo)</option>
            <option value="home" ${cfg.tacticSide === 'home' ? 'selected' : ''}>Mandante (${escapeHtml(clubH.abbr)})</option>
            <option value="away" ${cfg.tacticSide === 'away' ? 'selected' : ''}>Visitante (${escapeHtml(clubA.abbr)})</option>
          </select>
        </div>
        <div class="dev-field">
          <label>Postura Tática</label>
          <select class="dev-select" data-dev-calc="tacticId">${tacticOpts}</select>
        </div>
        <div class="dev-field span-2">
          <label>Desgaste Físico do Clube com Tática: <strong class="num">${cfg.fatigue}%</strong></label>
          <input type="range" min="0" max="100" step="5" value="${cfg.fatigue}" data-dev-calc="fatigue" />
        </div>
        <div class="dev-field">
          <label>Carreira ${escapeHtml(clubH.abbr)} (${fmtSigned(cfg.homeCareerDelta)})</label>
          <input type="range" min="-4.5" max="4.5" step="0.5" value="${cfg.homeCareerDelta}" data-dev-calc="homeCareerDelta" />
        </div>
        <div class="dev-field">
          <label>Carreira ${escapeHtml(clubA.abbr)} (${fmtSigned(cfg.awayCareerDelta)})</label>
          <input type="range" min="-4.5" max="4.5" step="0.5" value="${cfg.awayCareerDelta}" data-dev-calc="awayCareerDelta" />
        </div>
      </div>
    </div>

    ${res ? `
      <div class="dev-section">
        <div class="dev-section-title">
          <span>Probabilidades Reais (Poisson Integrado)</span>
          <span class="num" style="font-size:10.5px; color:var(--text-muted);">xG total ${res.goalLines.totalExpectedGoals}</span>
        </div>

        <div class="dev-prob-bar num">
          <div class="dev-prob-seg home" style="width:${res.probs.homeWinPct}%;">${escapeHtml(clubH.abbr)} ${res.probs.homeWinPct}%</div>
          <div class="dev-prob-seg draw" style="width:${res.probs.drawPct}%;">E ${res.probs.drawPct}%</div>
          <div class="dev-prob-seg away" style="width:${res.probs.awayWinPct}%;">${escapeHtml(clubA.abbr)} ${res.probs.awayWinPct}%</div>
        </div>

        <table class="dev-table num">
          <thead>
            <tr>
              <th class="left">Indicador</th>
              <th>${escapeHtml(clubH.abbr)}</th>
              <th>${escapeHtml(clubA.abbr)}</th>
              <th>Δ (C−F)</th>
            </tr>
          </thead>
          <tbody>
            <tr><td class="left">Força Base</td><td>${res.home.baseStr}</td><td>${res.away.baseStr}</td><td>${fmtSigned(res.diff.baseStr)}</td></tr>
            <tr><td class="left">Fase Recente (5J)</td><td>${fmtSigned(res.home.formBonus)}</td><td>${fmtSigned(res.away.formBonus)}</td><td>${fmtSigned(Number((res.home.formBonus - res.away.formBonus).toFixed(2)))}</td></tr>
            <tr><td class="left">Mando de Campo</td><td>${fmtSigned(res.home.homeAdvantage)}</td><td>0</td><td>${fmtSigned(res.home.homeAdvantage)}</td></tr>
            <tr><td class="left">Delta Carreira</td><td>${fmtSigned(res.home.careerDelta)}</td><td>${fmtSigned(res.away.careerDelta)}</td><td>${fmtSigned(Number((res.home.careerDelta - res.away.careerDelta).toFixed(2)))}</td></tr>
            <tr><td class="left"><strong>Força Efetiva</strong></td><td><strong>${res.home.effectiveStr}</strong></td><td><strong>${res.away.effectiveStr}</strong></td><td><strong>${fmtSigned(res.diff.effectiveStr)}</strong></td></tr>
            <tr><td class="left">Mult. Tática/Fadiga</td><td>×${res.home.tacticMult}</td><td>×${res.away.tacticMult}</td><td>—</td></tr>
            <tr><td class="left"><strong>λ Gols Esperados</strong></td><td><strong>${res.home.finalLambda}</strong></td><td><strong>${res.away.finalLambda}</strong></td><td><strong>${fmtSigned(res.diff.lambda)}</strong></td></tr>
            <tr><td class="left">Faixa λ (c/ ruído)</td><td>${res.home.lambdaRange[0]}–${res.home.lambdaRange[1]}</td><td>${res.away.lambdaRange[0]}–${res.away.lambdaRange[1]}</td><td>—</td></tr>
            <tr><td class="left">Pressão Relativa</td><td>${res.home.sharePct}%</td><td>${res.away.sharePct}%</td><td>—</td></tr>
          </tbody>
        </table>

        <div style="font-size:11px; color:var(--text-muted); line-height:1.45;">
          <strong>Over 2.5:</strong> ${res.goalLines.over25Pct}% •
          <strong>Ambos marcam:</strong> ${res.goalLines.bttsPct}% •
          <strong>SG 0 (${escapeHtml(clubH.abbr)}/${escapeHtml(clubA.abbr)}):</strong> ${res.goalLines.cleanSheetHomePct}% / ${res.goalLines.cleanSheetAwayPct}%
          ${res.counterBonusApplied ? ' • <strong>Bônus Contra-ataque ATIVO</strong>' : ''}
          ${res.fatigueAtkPenaltyPct > 0 ? ` • <strong>Fadiga: -${res.fatigueAtkPenaltyPct}% ATA / +${res.fatigueDefPenaltyPct}% RIVAL</strong>` : ''}
        </div>

        <div>
          <div style="font-size:10.5px; font-weight:800; color:var(--text-muted); margin-bottom:4px;">PLACARES MAIS PROVÁVEIS</div>
          <div class="dev-scores-row num">
            ${res.topScores.map(sc => `<span class="dev-score-chip">${sc.hg}×${sc.ag} (${sc.probPct}%)</span>`).join('')}
          </div>
        </div>
      </div>` : ''}
    ${renderTacticsBenchHtml()}`;
}

/**
 * Atualiza rótulos e resultados da calculadora sem recriar o controle deslizante:
 * trocar o elemento no meio do arraste solta o mouse e trava a barra.
 */
function refreshCalcWhileDragging() {
  const body = document.querySelector('#devToolsRoot .dev-body');
  if (!body || !bridge) return;
  const fresh = document.createElement('template');
  fresh.innerHTML = renderCalcTabHtml(bridge.getState());
  const freshLabels = fresh.content.querySelectorAll('.dev-field > label');
  body.querySelectorAll('.dev-field > label').forEach((label, i) => {
    if (freshLabels[i]) label.innerHTML = freshLabels[i].innerHTML;
  });
  const [, ...oldResults] = body.querySelectorAll('.dev-section');
  const [, ...newResults] = fresh.content.querySelectorAll('.dev-section');
  oldResults.forEach(section => section.remove());
  body.append(...newResults);
}

function renderCareerTabHtml(state) {
  const club = state.followedClubId != null ? getClubById(state, state.followedClubId) : null;
  const career = ensureCareerState(state);

  if (!club || !career) {
    return '<div class="dev-section">Escolha um clube primeiro para usar os disparadores de Carreira.</div>';
  }

  const storyOptions = [['Novelas', NOVELA_IDS], ['Surpresas', SURPRISE_IDS]].map(([label, ids]) =>
    `<optgroup label="${label}">${ids.map(id => `<option value="${id}">${escapeHtml(getStoryName(id))}</option>`).join('')}</optgroup>`
  ).join('');
  const cardOptions = Object.values(CAREER_CONFIG.cardsCatalog).map(c =>
    `<option value="${c.id}">${escapeHtml(c.name)} (${c.badge})</option>`
  ).join('');

  const careerToolsHtml = `
    <div class="dev-section">
      <div class="dev-section-title">
        <span>Estado Atual — ${escapeHtml(club.name)}</span>
        <span class="num">${state.year} • ${state.dateIndex < state.calendar.length ? getDateTag(state, state.dateIndex) : 'Encerrada'}</span>
      </div>
      <div style="display:flex; align-items:center; gap:8px; font-size:11.5px;">
        ${renderCrest(club, 26)}
        <div>
          <div>Confiança: <strong class="num">${career.boardTrust}/100</strong> • Moral: <strong class="num">${career.morale > 0 ? '+' + career.morale : career.morale}</strong></div>
          <div>Caixa: <strong class="num">${formatCash(career.cash)}</strong> • Cartas: <strong class="num">${career.cards.length}/${CAREER_CONFIG.maxCardsInHand}</strong></div>
        </div>
      </div>
    </div>

    <div class="dev-section">
      <div class="dev-section-title"><span>Caixa, Confiança &amp; Moral</span></div>
      <div class="dev-btn-grid">
        <button type="button" class="btn" data-dev-action="career-cash" data-delta="500">+R$ 500k</button>
        <button type="button" class="btn" data-dev-action="career-cash" data-delta="2000">+R$ 2 mi</button>
        <button type="button" class="btn" data-dev-action="career-cash" data-delta="-500">-R$ 500k</button>
        <button type="button" class="btn btn-danger" data-dev-action="career-cash-neg">Caixa -R$ 300k</button>
        <button type="button" class="btn" data-dev-action="career-cash-full" title="Seis vezes o caixa inicial da série: a folha pede aumento">Cofre Cheio</button>
        <button type="button" class="btn" data-dev-action="career-wallet">Bolso +R$ 500 mil</button>
      </div>
      <div class="dev-btn-grid">
        <button type="button" class="btn" data-dev-action="career-trust" data-delta="15">Conf +15</button>
        <button type="button" class="btn" data-dev-action="career-trust" data-delta="-15">Conf -15</button>
        <button type="button" class="btn btn-danger" data-dev-action="career-trust-set" data-val="15">Crise (15)</button>
        <button type="button" class="btn" data-dev-action="career-morale" data-delta="5">Moral +5</button>
        <button type="button" class="btn" data-dev-action="career-morale" data-delta="-5">Moral -5</button>
      </div>
    </div>

    <div class="dev-section">
      <div class="dev-section-title"><span>Injetar Carta na Mão</span></div>
      <div style="display:flex; gap:6px;">
        <select class="dev-select" id="devCardSelect" style="flex:1;">${cardOptions}</select>
        <button type="button" class="btn btn-primary btn-sm" data-dev-action="career-add-card">+ Carta</button>
      </div>
      <div class="dev-btn-grid">
        <button type="button" class="btn" data-dev-action="career-clear-cards">Limpar Mão</button>
      </div>
    </div>

    <div class="dev-section">
      <div class="dev-section-title"><span>Disparar Eventos, Audiência &amp; Demissão</span></div>
      <div class="dev-btn-grid">
        <button type="button" class="btn" data-dev-action="trigger-event" data-milestone="preseason">Evento Pré-Temp.</button>
        <button type="button" class="btn" data-dev-action="trigger-event" data-milestone="midseason">Evento Virada</button>
        <button type="button" class="btn" data-dev-action="trigger-event" data-milestone="final_stretch">Evento Reta Final</button>
        <button type="button" class="btn" data-dev-action="trigger-event" data-milestone="gala">Discurso da Gala</button>
        <button type="button" class="btn" data-dev-action="shift-goals">Trocar Metas Extras</button>
        <button type="button" class="btn btn-gold" data-dev-action="trigger-hearing">Forçar Audiência</button>
        <button type="button" class="btn btn-danger" data-dev-action="trigger-fired">Forçar Demissão (3 Propostas)</button>
      </div>
    </div>

    <div class="dev-section">
      <div class="dev-section-title"><span>Novelas &amp; Surpresas</span></div>
      <div style="display:flex; gap:6px;">
        <select class="dev-select" id="devStorySelect" style="flex:1;">${storyOptions}</select>
        <button type="button" class="btn btn-primary btn-sm" data-dev-action="trigger-story">Abrir</button>
      </div>
      <div class="dev-btn-grid">
        <button type="button" class="btn" data-dev-action="next-chapter" data-run="good" title="No capítulo 3, vale como 3 vitórias e 6 gols">Próx. Capítulo (campo bom)</button>
        <button type="button" class="btn" data-dev-action="next-chapter" data-run="bad" title="No capítulo 3, vale como 3 derrotas e nenhum gol">Próx. Capítulo (campo ruim)</button>
      </div>
    </div>

    `;
  const pureNotice = '<div class="dev-section">Modo Só Futebol ligado: os disparadores de Carreira voltam no modo Completo, pelo Menu Inicial.</div>';

  return `${isPureMode(state) ? pureNotice : careerToolsHtml}
    <div class="dev-section">
      <div class="dev-section-title"><span>Saltos Rápidos no Calendário</span></div>
      <div class="dev-btn-grid">
        <button type="button" class="btn" data-dev-action="open-gazette" title="Abre a edição atual, sem fechar o painel">Abrir Jogada!</button>
        <button type="button" class="btn" data-dev-action="next-gazette-text" title="Cada clique mostra a próxima entrevista e a próxima parte das histórias, sem mudar o save">Textos da Página 4 (próximo)</button>
        <button type="button" class="btn" data-dev-action="jump-cal" data-target="r38">Ir p/ 38ª Rodada</button>
        <button type="button" class="btn" data-dev-action="next-club-badge">Perfil c/ Selo (próximo)</button>
        <button type="button" class="btn" data-dev-action="open-prematch">Abrir Pré-Jogo</button>
        <button type="button" class="btn" data-dev-action="all-in" data-fate="fire" title="Na partida ao vivo, liga o Tudo ou Nada do seu clube já sabendo no que vai dar">Tudo ou Nada: Pega Fogo</button>
        <button type="button" class="btn" data-dev-action="all-in" data-fate="bust" title="Na partida ao vivo, liga o Tudo ou Nada do seu clube já sabendo no que vai dar">Tudo ou Nada: Desanda</button>
        ${TACTICS_ORDER.map(id => `<button type="button" class="btn" data-dev-action="rival-tactic" data-tactic="${id}" title="Na partida ao vivo, muda a postura do rival agora. Ele volta a decidir sozinho 8 minutos depois.">Rival: ${TACTICS_CONFIG[id].shortName}</button>`).join('\n        ')}
        ${TACTICS_ORDER.map(id => `<button type="button" class="btn" data-dev-action="train-club" data-tactic="${id}" title="Muda os atributos do seu clube como 10 jogos inteiros nesta postura e abre o Perfil">Treinar 10 Jogos: ${TACTICS_CONFIG[id].shortName}</button>`).join('\n        ')}
        <button type="button" class="btn" data-dev-action="open-prematch-clash" title="O próximo adversário passa a ter as mesmas camisas do seu clube neste save">Pré-Jogo com Camisas Iguais</button>
        <button type="button" class="btn" data-dev-action="jump-cal" data-target="cup_final">Ir p/ Final da Copa</button>
        <button type="button" class="btn" data-dev-action="jump-cal" data-target="supercup">Ir p/ Supercopa</button>
        <button type="button" class="btn" data-dev-action="jump-cal" data-target="special">Próx. Semana sem Jogo</button>
        <button type="button" class="btn btn-primary" data-dev-action="jump-cal" data-target="review">Ir p/ Reunião de Fim de Ano</button>
        <button type="button" class="btn btn-primary" data-dev-action="jump-cal" data-target="end_season">Encerrar Temporada</button>
      </div>
      <div style="font-size:10.5px; color:var(--text-muted);">Simula datas intermediárias com auto-resolve seguro para testar finais, resumos e viradas.</div>
    </div>`;
}

function renderVisorTabHtml(state) {
  const v = devState.visor;
  const channelOpts = COMMENTATOR_ORDER.map(id =>
    `<option value="${id}" ${v.channel === id ? 'selected' : ''}>${escapeHtml(COMMENTATOR_STYLES[id].name)}</option>`
  ).join('');

  return `
    <div class="dev-section">
      <div class="dev-section-title">
        <span>Bancada do Visor (512×256; Super, 1024×512)</span>
        <button type="button" class="btn btn-sm" data-dev-action="visor-clash-test">2 Rubros</button>
      </div>
      <div class="dev-form-grid">
        <div class="dev-field">
          <label>Mandante</label>
          <select class="dev-select" data-dev-visor="homeId">${renderClubOptions(state, Number(v.homeId))}</select>
        </div>
        <div class="dev-field">
          <label>Visitante</label>
          <select class="dev-select" data-dev-visor="awayId">${renderClubOptions(state, Number(v.awayId))}</select>
        </div>
        <div class="dev-field">
          <label>Transmissão</label>
          <select class="dev-select" data-dev-visor="level">${BROADCAST_LEVELS.map(({ name }, level) => `<option value="${level}" ${v.level === level ? 'selected' : ''}>${name}</option>`).join('')}</select>
        </div>
        <div class="dev-field">
          <label>Emissora (Cabine)</label>
          <select class="dev-select" data-dev-visor="channel">${channelOpts}</select>
        </div>
      </div>

      <div class="dev-visor-stage">
        <canvas id="devVisorCanvas" width="512" height="256"></canvas>
      </div>
    </div>

    <div class="dev-section">
      <div class="dev-section-title"><span>Disparar Vinhetas &amp; Lances</span></div>
      <div class="dev-btn-grid">
        <button type="button" class="btn btn-primary" data-dev-action="visor-prematch">Cabine Pré-Jogo</button>
        <button type="button" class="btn" data-dev-action="visor-opening">Abertura do Estádio</button>
        <button type="button" class="btn" data-dev-action="visor-opening" data-neutral="true">Abertura em Campo Neutro</button>
        ${TACTICS_ORDER.map(id => `<button type="button" class="btn" data-dev-action="visor-field" data-tactic="${id}">Partida: Casa ${TACTICS_CONFIG[id].shortName}</button>`).join('\n        ')}
        ${FIELD_MOMENTS.map(([id, label]) => `<button type="button" class="btn" data-dev-action="visor-moment" data-moment="${id}">${label}</button>`).join('\n        ')}
        <button type="button" class="btn" data-dev-action="visor-halftime" data-hg="1" data-ag="0">Intervalo: Vencendo</button>
        <button type="button" class="btn" data-dev-action="visor-halftime" data-hg="0" data-ag="1">Intervalo: Perdendo</button>
        <button type="button" class="btn" data-dev-action="visor-halftime" data-hg="1" data-ag="1">Intervalo: Empate</button>
        <button type="button" class="btn" data-dev-action="visor-halftime" data-hg="0" data-ag="0">Intervalo: 0 a 0</button>
        <button type="button" class="btn" data-dev-action="visor-clip" data-clip="goal">Rever Último Lance (Replay)</button>
        <button type="button" class="btn" data-dev-action="visor-clip" data-clip="auto">Replay Automático do Gol (Super)</button>
        <button type="button" class="btn" data-dev-action="visor-clip" data-clip="penalty">Rever Pênalti (Replay)</button>
      </div>
    </div>

    <div class="dev-section">
      <div class="dev-section-title"><span>Pênaltis &amp; Festa de Título</span></div>
      <div class="dev-btn-grid">
        <button type="button" class="btn" data-dev-action="visor-pen" data-outcome="goal">Pênalti: Gol</button>
        <button type="button" class="btn" data-dev-action="visor-pen" data-outcome="save">Pênalti: Defesa</button>
        <button type="button" class="btn" data-dev-action="visor-pen" data-outcome="save" data-target="center">Pênalti: Defesa no Meio</button>
        <button type="button" class="btn" data-dev-action="visor-pen" data-outcome="goal" data-dive="left">Pênalti: Goleiro Atrasado</button>
        <button type="button" class="btn" data-dev-action="visor-pen" data-outcome="post">Pênalti: Trave</button>
        <button type="button" class="btn" data-dev-action="visor-pen" data-outcome="miss">Pênalti: Fora</button>
      </div>
      <div style="display:flex; gap:6px; margin-top:4px;">
        <select class="dev-select" data-dev-visor="titleKey" style="flex:1;">
          <option value="serieA" ${v.titleKey === 'serieA' ? 'selected' : ''}>Taça Série A</option>
          <option value="cup" ${v.titleKey === 'cup' ? 'selected' : ''}>Taça Copa Nacional</option>
          <option value="supercup" ${v.titleKey === 'supercup' ? 'selected' : ''}>Taça Supercopa</option>
          <option value="serieB" ${v.titleKey === 'serieB' ? 'selected' : ''}>Taça Série B</option>
          <option value="serieC" ${v.titleKey === 'serieC' ? 'selected' : ''}>Taça Série C</option>
          <option value="serieD" ${v.titleKey === 'serieD' ? 'selected' : ''}>Taça Série D</option>
        </select>
        <button type="button" class="btn btn-gold btn-sm" data-dev-action="visor-title-modal">Abrir Festa</button>
      </div>
    </div>`;
}

function renderVisualTabHtml(state) {
  const vis = devState.visual;
  const prefs = loadPrefs();
  const surfCls = `dev-surface-${vis.bg}`;

  const sampleClub = state.clubs[0] || {
    id: 0,
    name: 'Gávea FC',
    abbr: 'GAV',
    crest: { shape: 'shield', c1: '#dc2626', c2: '#111827', c3: '#f8fafc', pat: 'stripes', symbol: 'star', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  };

  const procWithTitles = {
    ...sampleClub,
    titles: { serieA: 3 },
    crest: { ...sampleClub.crest, customSvg: undefined }
  };

  const customWithTitles = {
    ...sampleClub,
    name: 'Escudo SVG Próprio',
    abbr: 'SVG',
    titles: { serieA: 3 },
    crest: { ...sampleClub.crest, customSvg: DEV_SAMPLE_CUSTOM_SVG }
  };

  const groupOpts = [
    `<option value="all" ${vis.group === 'all' ? 'selected' : ''}>Todos (${ICON_KEYS.length})</option>`,
    ...ICON_GROUPS.map(g =>
      `<option value="${g.id}" ${vis.group === g.id ? 'selected' : ''}>${escapeHtml(g.label)} (${g.keys.length})</option>`
    )
  ].join('');

  const activeKeys = vis.group === 'all'
    ? ICON_KEYS
    : (ICON_GROUPS.find(g => g.id === vis.group)?.keys || ICON_KEYS);

  return `
    <div class="dev-section">
      <div class="dev-section-title">
        <span>Tema ISS, Scanlines &amp; Abertura (Splash)</span>
      </div>
      <div class="dev-btn-grid">
        <button type="button" class="btn btn-primary" data-dev-action="visual-toggle-theme">
          Tema: ${prefs.theme === 'dark' ? 'Estádio Noturno' : 'Dia de Jogo'}
        </button>
        <button type="button" class="btn" data-dev-action="visual-toggle-scanlines">
          Scanlines: ${prefs.scanlines ? 'ON' : 'OFF'}
        </button>
        <button type="button" class="btn btn-gold" data-dev-action="visual-replay-splash">
          ▶ Testar Abertura (Splash)
        </button>
      </div>
    </div>

    <div class="dev-section">
      <div class="dev-section-title"><span>Logos dos Patrocinadores (${SPONSOR_BRANDS.length})</span></div>
      <div class="dev-btn-grid">${SPONSOR_BRANDS.map(name => `<span title="${escapeHtml(name)}">${renderSponsorLogo(name, 48)}</span>`).join('')}</div>
    </div>

    <div class="dev-section">
      <div class="dev-section-title">
        <span>Estrelas: Procedural vs. customSvg (3× Série A)</span>
      </div>
      <div class="dev-form-grid">
        <div class="dev-field">
          <label>Tamanho Escudo</label>
          <select class="dev-select" data-dev-visual="crestSize">
            <option value="24" ${vis.crestSize === 24 ? 'selected' : ''}>24px (Tabela)</option>
            <option value="46" ${vis.crestSize === 46 ? 'selected' : ''}>46px (Perfil)</option>
            <option value="64" ${vis.crestSize === 64 ? 'selected' : ''}>64px (Destaque)</option>
          </select>
        </div>
        <div class="dev-field">
          <label>Fundo de Teste</label>
          <select class="dev-select" data-dev-visual="bg">
            <option value="light" ${vis.bg === 'light' ? 'selected' : ''}>Dia de Jogo (Claro)</option>
            <option value="dark" ${vis.bg === 'dark' ? 'selected' : ''}>Estádio Noturno (ISS)</option>
            <option value="royal" ${vis.bg === 'royal' ? 'selected' : ''}>Cabeçalho Royal ISS</option>
            <option value="score" ${vis.bg === 'score' ? 'selected' : ''}>Placar Escuro</option>
          </select>
        </div>
        <div class="dev-field">
          <label>Estilo do Escudo</label>
          <select class="dev-select" data-dev-visual="crestStyle">
            <option value="" ${!vis.crestStyle ? 'selected' : ''}>O de Configurações</option>
            <option value="pixel" ${vis.crestStyle === 'pixel' ? 'selected' : ''}>Pixel 16-bit</option>
            <option value="chunky" ${vis.crestStyle === 'chunky' ? 'selected' : ''}>Pixel Grosso</option>
            <option value="relief" ${vis.crestStyle === 'relief' ? 'selected' : ''}>Relevo Arcade</option>
          </select>
        </div>
      </div>
      <div class="dev-crest-compare">
        <div class="dev-crest-card ${surfCls}">
          ${renderCrest(procWithTitles, vis.crestSize, vis.crestStyle || undefined)}
          <strong>Escudo Padrão</strong>
          <span>3 títulos → 3 estrelas ativas</span>
        </div>
        <div class="dev-crest-card ${surfCls}">
          ${renderCrest(customWithTitles, vis.crestSize, vis.crestStyle || undefined)}
          <strong>SVG Próprio</strong>
          <span>3 títulos → 0 estrelas (box cheio)</span>
        </div>
      </div>
    </div>

    <div class="dev-section">
      <div class="dev-section-title">
        <span>Catálogo ${ICON_GRID_SIZE}×${ICON_GRID_SIZE} Vetorial (${activeKeys.length}/${ICON_KEYS.length})</span>
      </div>
      <div class="dev-form-grid">
        <div class="dev-field">
          <label>Grupo</label>
          <select class="dev-select" data-dev-visual="group">${groupOpts}</select>
        </div>
        <div class="dev-field">
          <label>Tamanho Render</label>
          <select class="dev-select" data-dev-visual="iconSize">
            <option value="20" ${vis.iconSize === 20 ? 'selected' : ''}>20px (Compacto)</option>
            <option value="28" ${vis.iconSize === 28 ? 'selected' : ''}>28px (Abas)</option>
            <option value="36" ${vis.iconSize === 36 ? 'selected' : ''}>36px (Menu)</option>
            <option value="48" ${vis.iconSize === 48 ? 'selected' : ''}>48px (Grande)</option>
            <option value="64" ${vis.iconSize === 64 ? 'selected' : ''}>64px (Destaque)</option>
          </select>
        </div>
        <div class="dev-field span-2">
          <label>Halo para Fundo Escuro</label>
          <select class="dev-select" data-dev-visual="halo">
            <option value="auto" ${vis.halo === 'auto' ? 'selected' : ''}>Automático (conforme fundo)</option>
            <option value="on" ${vis.halo === 'on' ? 'selected' : ''}>Forçar Halo Ligado</option>
            <option value="off" ${vis.halo === 'off' ? 'selected' : ''}>Forçar Halo Desligado</option>
          </select>
        </div>
      </div>
      <div class="dev-icons-grid ${vis.halo === 'on' ? 'gm-icon-halo-on' : vis.halo === 'off' ? 'gm-icon-halo-off' : ''}">
        ${activeKeys.map(key => `
          <div class="dev-icon-tile ${surfCls}" title="${escapeHtml(key)}">
            ${renderIcon(key, { size: vis.iconSize })}
            <span class="dev-icon-key">${escapeHtml(key)}</span>
          </div>`).join('')}
      </div>
    </div>`;
}

function ensureRootEl() {
  if (!rootEl) {
    rootEl = document.getElementById('devToolsRoot');
    if (!rootEl) {
      rootEl = document.createElement('div');
      rootEl.id = 'devToolsRoot';
      rootEl.className = 'dev-tools-root';
      document.body.appendChild(rootEl);
    }
  }
  return rootEl;
}

function renderDevTools() {
  const root = ensureRootEl();
  destroyPreviewVisor();

  if (!devState.enabled || !bridge) {
    root.innerHTML = '';
    return;
  }

  const state = bridge.getState();
  const snap = getSnapshotMeta();
  const fpsVal = devState.fpsCurrent;
  const fpsCls = fpsVal == null ? '' : fpsVal >= 50 ? '' : fpsVal >= 30 ? 'warn' : 'bad';
  const fpsLabel = devState.fpsMonitorOn ? (fpsVal != null ? `${fpsVal} FPS` : '... FPS') : 'FPS OFF';

  const miniHudHtml = `
    <div class="dev-mini-hud">
      <span class="dev-hud-badge">DEV</span>
      <span class="dev-hud-fps ${fpsCls}" id="devHudFpsValue">${fpsLabel}</span>
      <button type="button" class="dev-hud-btn" data-dev-action="toggle-collapse">
        ${devState.collapsed ? 'Abrir Painel' : 'Recolher'}
      </button>
    </div>`;

  if (devState.collapsed) {
    root.innerHTML = miniHudHtml;
    return;
  }

  let tabBodyHtml = '';
  if (devState.activeTab === 'perf') tabBodyHtml = renderPerfTabHtml(state);
  else if (devState.activeTab === 'calc') tabBodyHtml = renderCalcTabHtml(state);
  else if (devState.activeTab === 'career') tabBodyHtml = renderCareerTabHtml(state);
  else if (devState.activeTab === 'visor') tabBodyHtml = renderVisorTabHtml(state);
  else if (devState.activeTab === 'visual') tabBodyHtml = renderVisualTabHtml(state);

  root.innerHTML = `
    ${miniHudHtml}
    <aside class="dev-drawer" aria-label="Painel Modo Desenvolvedor">
      <div class="dev-drawer-header">
        <div class="dev-drawer-title">
          <strong>MODO DEV • ${escapeHtml(BUILD_INFO.version)}</strong>
          <span>${escapeHtml(BUILD_INFO.updatedAt)} (${escapeHtml(BUILD_INFO.timezone)})</span>
        </div>
        <div class="dev-drawer-header-actions">
          <button type="button" class="btn" data-dev-action="toggle-collapse" title="Recolher gaveta">_</button>
          <button type="button" class="btn" data-dev-action="disable-dev" title="Desligar Modo Dev">✕</button>
        </div>
      </div>

      <div class="dev-snapshot-bar">
        <span class="dev-snapshot-meta">
          ${snap ? `Snap: ${snap.clubAbbr} ${snap.year} D${snap.dateIndex} (${snap.savedAt})` : 'Sem snapshot salvo'}
        </span>
        <div class="dev-snapshot-actions">
          <button type="button" class="btn btn-sm" data-dev-action="snap-save">Salvar Snap</button>
          <button type="button" class="btn btn-sm" data-dev-action="snap-restore" ${snap ? '' : 'disabled'}>Restaurar</button>
        </div>
      </div>

      <div class="dev-tabs">
        <button type="button" class="dev-tab ${devState.activeTab === 'perf' ? 'active' : ''}" data-dev-tab="perf">Perf/QA</button>
        <button type="button" class="dev-tab ${devState.activeTab === 'calc' ? 'active' : ''}" data-dev-tab="calc">Probab.</button>
        <button type="button" class="dev-tab ${devState.activeTab === 'career' ? 'active' : ''}" data-dev-tab="career">Carreira</button>
        <button type="button" class="dev-tab ${devState.activeTab === 'visor' ? 'active' : ''}" data-dev-tab="visor">Visor</button>
        <button type="button" class="dev-tab ${devState.activeTab === 'visual' ? 'active' : ''}" data-dev-tab="visual">Visual</button>
      </div>

      <div class="dev-body">
        ${tabBodyHtml}
      </div>
    </aside>`;

  if (devState.activeTab === 'visor') {
    mountPreviewVisor();
  }
}

/** Página 4 com a próxima entrevista e a próxima parte das histórias, para ler todos os textos. */
function showNextGazetteText() {
  const { gazette, clubs } = bridge.getState();
  if (!gazette) {
    bridge.showToast('A primeira edição sai depois da 1ª Rodada.', 'newspaper');
    return;
  }
  devState.textIdx += 1;
  const [clubId, rivalId] = clubs.map(({ id }) => id);
  const score = [clubId, 2, 1, rivalId];
  const parts = STORIES.flatMap(({ id }) => [1, 2, 'good', 'bad'].map(part => ({ id, clubId, rivalId, part, score })));
  const { id } = INTERVIEWS[devState.textIdx % INTERVIEWS.length];
  bridge.previewGazette({
    tunnel: { interview: { id, clubId, rivalId, score, goals: 4, left: 9 }, letters: [devState.textIdx % LETTERS.length], seen: [] },
    story: parts[devState.textIdx % parts.length]
  });
}

/* ==========================================================================
   AÇÕES INTERNAS DA GAVETA (SALTOS, CARREIRA, VISOR & DIAGNÓSTICO)
   ========================================================================== */
function jumpCalendarTo(target) {
  if (!bridge) return;
  if (bridge.isLiveRunning()) {
    bridge.showToast('Finalize a partida ao vivo antes de saltar no calendário.', 'warning');
    return;
  }
  const st = bridge.getState();
  const cal = st.calendar || [];
  let targetIndex = cal.length;

  if (target === 'r38') {
    const idx = cal.findIndex(d => d.type === 'league' && d.round === (st.leagues[0]?.rounds?.length || 38) - 1);
    targetIndex = idx >= 0 ? idx : cal.length;
  } else if (target === 'cup_final') {
    const lastStage = (st.cup?.stages?.length || 7) - 1;
    const idx = cal.findIndex(d => d.type === 'cup' && d.stage === lastStage);
    targetIndex = idx >= 0 ? idx : cal.length;
  } else if (target === 'supercup') {
    const idx = cal.findIndex(d => d.type === 'supercup');
    targetIndex = idx >= 0 ? idx : cal.length;
  } else if (target === 'special') {
    // Se já está numa, vai para a seguinte
    targetIndex = cal.findIndex((d, i) => i > st.dateIndex && !isMatchDate(d));
  } else if (target === 'review') {
    const idx = cal.findIndex(d => d.special === 'balanco');
    targetIndex = idx >= 0 ? idx : cal.length;
  } else if (target === 'end_season') {
    targetIndex = cal.length;
  }

  if (st.dateIndex >= targetIndex) {
    bridge.showToast('O calendário já está neste marco ou adiante.', 'info');
    return;
  }

  let lastPlayedRes = null;
  let count = 0;
  const t0 = performance.now();
  while (st.dateIndex < targetIndex && st.dateIndex < cal.length) {
    const mods = getCareerMatchModifiers(st, st.followedClubId);
    const dateRes = executeCurrentDate(st, null, mods);
    // Na chegada, a decisão ou a oferta de cartas fica para o jogador
    processCareerAfterDate(st, dateRes, { autoResolve: st.dateIndex < targetIndex });
    if (dateRes.type !== 'special') lastPlayedRes = dateRes;
    count += 1;
  }
  recordDevPerfMetric('sim', performance.now() - t0);

  if (lastPlayedRes) {
    publishRoundGazette(st, lastPlayedRes);
  }
  bridge.syncTableRound();
  bridge.persistAndRender();
  bridge.showToast(`Salto Dev: ${count} ${usesWeekCalendar(st) ? 'semana' : 'data'}(s) avançada(s)!`, 'fast-forward');
  renderDevTools();
}

function loadNextClubMatchIntoCalc() {
  if (!bridge) return;
  const st = bridge.getState();
  const nextDate = st.calendar[st.dateIndex];
  if (nextDate && st.followedClubId != null) {
    const info = bridge.findFollowedMatch(nextDate);
    if (info) {
      devState.calc.homeId = info.homeId;
      devState.calc.awayId = info.awayId;
      devState.calc.isNeutral = Boolean(info.isNeutral);
      devState.calc.tacticSide = info.userSide || 'home';
      const mods = getCareerMatchModifiers(st, st.followedClubId);
      const delta = mods ? mods.strDelta : 0;
      devState.calc.homeCareerDelta = info.userSide === 'home' ? delta : 0;
      devState.calc.awayCareerDelta = info.userSide === 'away' ? delta : 0;
      renderDevTools();
      return;
    }
  }
  bridge.showToast('Seu clube não atua na data atual — mantendo clubes selecionados.', 'info');
}

function bindDevListeners() {
  if (listenersBound) return;
  listenersBound = true;

  document.addEventListener('click', evt => {
    const root = document.getElementById('devToolsRoot');
    if (!root || !root.contains(evt.target)) return;

    const tabBtn = evt.target.closest('[data-dev-tab]');
    if (tabBtn) {
      devState.activeTab = tabBtn.dataset.devTab;
      renderDevTools();
      return;
    }

    const actBtn = evt.target.closest('[data-dev-action]');
    if (!actBtn || !bridge) return;
    const act = actBtn.dataset.devAction;
    const st = bridge.getState();

    switch (act) {
      case 'toggle-collapse':
        devState.collapsed = !devState.collapsed;
        renderDevTools();
        break;

      case 'disable-dev':
        toggleDevMode(false);
        break;

      case 'snap-save':
        saveDevSnapshot();
        break;

      case 'snap-restore':
        restoreDevSnapshot();
        break;

      case 'toggle-fps':
        devState.fpsMonitorOn = !devState.fpsMonitorOn;
        if (devState.fpsMonitorOn) startFpsLoop();
        else stopFpsLoop();
        renderDevTools();
        break;

      case 'run-diag': {
        const seasons = Number(actBtn.dataset.seasons) || 50;
        devState.diagRunning = true;
        devState.diagSeasons = seasons;
        renderDevTools();
        setTimeout(() => {
          try {
            devState.diagResult = runDiagnostics(seasons);
          } finally {
            devState.diagRunning = false;
            renderDevTools();
          }
        }, 30);
        break;
      }

      case 'run-tactics-bench':
        devState.tacticsBenchRunning = true;
        renderDevTools();
        setTimeout(() => {
          try {
            devState.tacticsBenchRows = runTacticsBenchmark(10000);
          } finally {
            devState.tacticsBenchRunning = false;
            renderDevTools();
          }
        }, 30);
        break;

      case 'calc-load-next':
        loadNextClubMatchIntoCalc();
        break;

      case 'career-cash': {
        const career = ensureCareerState(st);
        if (!career) break;
        moveCash(st, Number(actBtn.dataset.delta) > 0 ? 'gain' : 'loss', Number(actBtn.dataset.delta), 'Painel Dev');
        bridge.persistAndRender();
        renderDevTools();
        break;
      }

      case 'career-wallet':
        ensureCareerState(st).managerStats.wallet += 500;
        bridge.persistAndRender();
        renderDevTools();
        break;

      case 'career-cash-full':
        ensureCareerState(st).cash = getDivEconomy(getClubById(st, st.followedClubId).div).startingCash * 6;
        bridge.persistAndRender();
        renderDevTools();
        break;

      case 'career-cash-neg': {
        const career = ensureCareerState(st);
        if (!career) break;
        career.cash = -300;
        bridge.persistAndRender();
        renderDevTools();
        break;
      }

      case 'career-trust': {
        const career = ensureCareerState(st);
        if (!career) break;
        career.boardTrust = Math.max(0, Math.min(100, career.boardTrust + (Number(actBtn.dataset.delta) || 0)));
        bridge.persistAndRender();
        renderDevTools();
        break;
      }

      case 'career-trust-set': {
        const career = ensureCareerState(st);
        if (!career) break;
        career.boardTrust = Number(actBtn.dataset.val) || 15;
        bridge.persistAndRender();
        renderDevTools();
        break;
      }

      case 'career-morale': {
        const career = ensureCareerState(st);
        if (!career) break;
        career.morale = Math.max(-10, Math.min(10, career.morale + (Number(actBtn.dataset.delta) || 0)));
        bridge.persistAndRender();
        renderDevTools();
        break;
      }

      case 'career-add-card': {
        const career = ensureCareerState(st);
        const sel = document.getElementById('devCardSelect');
        if (!career || !sel) break;
        const res = addCardToHand(career, sel.value);
        bridge.showToast(res.ok ? `Carta "${res.card.name}" adicionada!` : res.reason, res.ok ? 'card' : 'warning');
        bridge.persistAndRender();
        renderDevTools();
        break;
      }

      case 'career-clear-cards': {
        const career = ensureCareerState(st);
        if (!career) break;
        career.cards = [];
        career.activeMatchCard = null;
        bridge.persistAndRender();
        renderDevTools();
        break;
      }

      case 'trigger-event': {
        if (bridge.isLiveRunning()) {
          bridge.showToast('Finalize a partida ao vivo primeiro.', 'warning');
          break;
        }
        const career = ensureCareerState(st);
        const ms = actBtn.dataset.milestone || 'midseason';
        if (!career) break;
        discardPendingEvent(career);
        career.pendingHearing = null;
        career.firedState = null;
        career.triggeredMilestones = (career.triggeredMilestones || []).filter(m => m !== ms);
        const ev = triggerMilestoneEvent(st, ms, { autoResolve: false });
        if (ev) {
          bridge.persistAndRender();
          bridge.openCareerEvent();
        }
        break;
      }

      case 'trigger-story':
      case 'next-chapter': {
        if (bridge.isLiveRunning()) {
          bridge.showToast('Finalize a partida ao vivo primeiro.', 'warning');
          break;
        }
        if (!ensureCareerState(st)) break;
        const ev = act === 'trigger-story'
          ? triggerStoryNow(st, document.getElementById('devStorySelect').value)
          : triggerNextChapter(st, actBtn.dataset.run === 'good');
        bridge.persistAndRender();
        if (ev) bridge.openCareerEvent();
        else bridge.showToast('Nenhuma novela em andamento. Abra uma na lista acima.', 'info');
        renderDevTools();
        break;
      }

      case 'trigger-hearing': {
        if (bridge.isLiveRunning()) {
          bridge.showToast('Finalize a partida ao vivo primeiro.', 'warning');
          break;
        }
        const career = ensureCareerState(st);
        if (!career) break;
        discardPendingEvent(career);
        career.firedState = null;
        career.boardTrust = Math.min(career.boardTrust, 18);
        career.pendingHearing = buildBoardHearing(st, 'Audiência disparada manualmente pelo Painel Modo Dev.');
        bridge.persistAndRender();
        bridge.openBoardHearing();
        renderDevTools();
        break;
      }

      case 'trigger-fired': {
        if (bridge.isLiveRunning()) {
          bridge.showToast('Finalize a partida ao vivo primeiro.', 'warning');
          break;
        }
        const career = ensureCareerState(st);
        const club = getClubById(st, career?.clubId);
        if (!career || !club) break;
        discardPendingEvent(career);
        career.pendingHearing = null;
        career.firedState = {
          year: st.year,
          clubId: club.id,
          clubName: club.name,
          seasonsAtClub: career.seasonsAtClub,
          finalTrust: career.boardTrust,
          reason: 'Demissão simulada pelo Painel Modo Dev.',
          offers: generateJobOffersAfterFiring(st, club.id)
        };
        bridge.persistAndRender();
        bridge.openFiredModal();
        renderDevTools();
        break;
      }

      case 'open-prematch-clash': {
        const mine = st.followedClubId != null ? getClubById(st, st.followedClubId) : null;
        const next = st.calendar.slice(st.dateIndex).map(d => bridge.findFollowedMatch(d)).find(Boolean);
        if (!mine || !next || bridge.isLiveRunning()) {
          bridge.showToast('Siga um clube com jogo pela frente e sem partida ao vivo em andamento.', 'warning');
          break;
        }
        const rival = getClubById(st, next.homeId === mine.id ? next.awayId : next.homeId);
        rival.kits = structuredClone(getClubKits(mine));
        bridge.openPreMatch();
        renderDevTools();
        break;
      }

      case 'all-in':
        if (!bridge.forceAllIn(actBtn.dataset.fate)) {
          bridge.showToast('Comece uma partida ao vivo em que o Tudo ou Nada ainda não foi usado.', 'warning');
        }
        break;

      case 'rival-tactic':
        if (!bridge.forceRivalTactic(actBtn.dataset.tactic)) {
          bridge.showToast('Comece uma partida ao vivo e escolha outra postura para o rival.', 'warning');
        }
        break;

      case 'train-club': {
        const club = getClubById(st, st.followedClubId);
        if (!club || bridge.isLiveRunning()) {
          bridge.showToast('Siga um clube e termine a partida ao vivo antes de treinar.', 'warning');
          break;
        }
        for (let i = 0; i < 10; i++) trainClub(club, { minutes: { [actBtn.dataset.tactic]: 90 }, isUser: true });
        bridge.persistAndRender();
        bridge.openClubProfile(club.id);
        break;
      }

      case 'open-prematch':
        if (bridge.isLiveRunning()) {
          bridge.showToast('Finalize a partida ao vivo antes de abrir outro pré-jogo.', 'warning');
          break;
        }
        bridge.openPreMatch();
        renderDevTools();
        break;

      case 'next-club-badge': {
        const withBadge = st.clubs.filter(c => {
          const { titleKeys, climb } = getClubBadges(st, c);
          return titleKeys.length > 0 || climb;
        });
        if (withBadge.length === 0) {
          bridge.showToast('Nenhum clube com selo. Encerre uma temporada e avance para a próxima.', 'info');
          break;
        }
        devState.badgeIdx = (devState.badgeIdx + 1) % withBadge.length;
        bridge.openClubProfile(withBadge[devState.badgeIdx].id);
        break;
      }

      case 'shift-goals':
        devState.goalShift += 1;
        bridge.getState().career.goals = buildSeasonGoals(bridge.getState(), getClubById(bridge.getState(), bridge.getState().followedClubId), devState.goalShift);
        bridge.persistAndRender();
        bridge.showToast('Metas extras trocadas.', 'penalty');
        break;

      case 'open-gazette':
        if (bridge.getState().gazette) bridge.openGazette();
        else bridge.showToast('A primeira edição sai depois da 1ª Rodada.', 'newspaper');
        break;

      case 'next-gazette-text':
        showNextGazetteText();
        break;

      case 'jump-cal':
        jumpCalendarTo(actBtn.dataset.target);
        break;

      case 'visor-clash-test': {
        // Gávea FC x Triunfo Baiano: os dois de vermelho e preto
        devState.visor.homeId = 0;
        devState.visor.awayId = 13;
        renderDevTools();
        bridge.showToast('Choque de uniformes carregado (GAV × TRI — Uniforme 2 ativo)!', 'tv');
        break;
      }

      case 'visor-prematch': {
        if (!previewVisorCtrl) mountPreviewVisor();
        if (!previewVisorCtrl) break;
        const cH = getClubById(st, Number(devState.visor.homeId)) || st.clubs[0];
        const cA = getClubById(st, Number(devState.visor.awayId)) || st.clubs[1];
        const cap = getPreMatchVisorCaption({
          homeName: cH.name,
          awayName: cA.name,
          homeAbbr: cH.abbr,
          awayAbbr: cA.abbr,
          compLabel: 'Série A — Bancada Dev'
        }, devState.visor.channel);
        previewVisorCtrl.setMatchState({ paused: false, isHalftime: false });
        previewVisorCtrl.playPreMatch(cap, 3200);
        break;
      }

      case 'visor-opening': {
        mountPreviewVisor(Boolean(actBtn.dataset.neutral));
        previewVisorCtrl?.playOpening();
        break;
      }

      case 'visor-field':
        mountPreviewVisor();
        startPreviewField(actBtn.dataset.tactic);
        break;

      case 'visor-moment':
        mountPreviewVisor();
        showPreviewMoment(actBtn.dataset.moment);
        break;

      case 'visor-halftime': {
        // Cada clique mostra a conversa seguinte da fila
        mountPreviewVisor();
        if (!previewVisorCtrl) break;
        const score = { hg: Number(actBtn.dataset.hg), ag: Number(actBtn.dataset.ag) };
        Object.assign(previewHalftimeSession, score, { halftimeTalk: null });
        previewVisorCtrl.setMatchState({ minute: 45, ...score, paused: true, isHalftime: true });
        previewVisorCtrl.showHalftime(getHalftimeTalk(previewHalftimeSession, devState.visor.channel), 'home');
        break;
      }

      case 'visor-clip': {
        if (!previewVisorCtrl) mountPreviewVisor();
        const kick = { round: 1, side: 'home', scorer: 'Rafael', scored: true, outcome: 'goal', targetCorner: 'left', keeperDive: 'right', phAfter: 1, paAfter: 0 };
        if (actBtn.dataset.clip === 'penalty') previewVisorCtrl?.playClip({ kick });
        else if (actBtn.dataset.clip === 'auto') {
          // Sem gol na bancada, mostra um: o replay entra sozinho no fim da festa
          if (previewGoal) playPreviewReplay();
          else showPreviewMoment('goal');
        } else if (previewLastPlay) previewVisorCtrl?.playClip(previewLastPlay);
        break;
      }

      case 'visor-pen': {
        if (!previewVisorCtrl) mountPreviewVisor();
        if (!previewVisorCtrl) break;
        const outcome = actBtn.dataset.outcome || 'goal';
        const targetCorner = actBtn.dataset.target ?? 'left';
        previewInPenalties = true;
        previewVisorCtrl.startPenaltyShootout('TESTE DE PENALTI!');
        previewVisorCtrl.playPenaltyKick({
          index: 0,
          round: 1,
          isSuddenDeath: false,
          side: 'home',
          scorer: 'Rafael',
          scored: outcome === 'goal',
          outcome,
          targetCorner,
          keeperDive: outcome === 'save' ? targetCorner : actBtn.dataset.dive ?? 'right',
          phAfter: outcome === 'goal' ? 1 : 0,
          paAfter: 0
        }, 2100);
        break;
      }

      case 'visor-title-modal': {
        const clubId = Number(devState.visor.homeId);
        const key = devState.visor.titleKey || 'serieA';
        const compNames = {
          serieA: DIV_NAMES[0],
          serieB: DIV_NAMES[1],
          serieC: DIV_NAMES[2],
          serieD: DIV_NAMES[3],
          cup: 'Copa Nacional',
          supercup: 'Supercopa Nacional'
        };
        bridge.openTitleCelebration({
          clubId,
          titleKey: key,
          competitionName: compNames[key] || 'Campeonato Nacional',
          year: st.year,
          broadcastLevel: devState.visor.level
        });
        break;
      }

      case 'visual-toggle-theme': {
        const cur = loadPrefs();
        const next = updatePref('theme', cur.theme === 'dark' ? 'light' : 'dark');
        applyPrefsToDocument(next);
        renderDevTools();
        break;
      }

      case 'visual-toggle-scanlines': {
        const cur = loadPrefs();
        const next = updatePref('scanlines', !cur.scanlines);
        applyPrefsToDocument(next);
        renderDevTools();
        break;
      }

      case 'visual-replay-splash': {
        const splash = document.getElementById('splashScreen');
        if (!splash) break;
        splash.classList.remove('hidden', 'fade-out');
        const fill = splash.querySelector('.splash-bar-fill');
        if (fill) {
          fill.style.animation = 'none';
          void fill.offsetWidth;
          fill.style.animation = '';
        }
        setTimeout(() => {
          if (!splash.classList.contains('hidden')) {
            splash.classList.add('fade-out');
            setTimeout(() => splash.classList.add('hidden'), 260);
          }
        }, 1350);
        break;
      }

      default:
        break;
    }
  });

  const handleFieldUpdate = evt => {
    const root = document.getElementById('devToolsRoot');
    if (!root || !root.contains(evt.target)) return;

    const calcKey = evt.target.dataset.devCalc;
    if (calcKey) {
      const raw = evt.target.value;
      if (calcKey === 'isNeutral' || calcKey === 'useCurrentForm') {
        devState.calc[calcKey] = raw === 'true';
      } else if (calcKey === 'tacticSide' || calcKey === 'tacticId') {
        devState.calc[calcKey] = raw;
      } else {
        devState.calc[calcKey] = Number(raw);
      }
      renderDevTools();
      return;
    }

    const visorKey = evt.target.dataset.devVisor;
    if (visorKey) {
      devState.visor[visorKey] = ['homeId', 'awayId', 'level'].includes(visorKey)
        ? Number(evt.target.value)
        : evt.target.value;
      renderDevTools();
      return;
    }

    const visualKey = evt.target.dataset.devVisual;
    if (visualKey) {
      devState.visual[visualKey] = (visualKey === 'iconSize' || visualKey === 'crestSize')
        ? Number(evt.target.value)
        : evt.target.value;
      renderDevTools();
    }
  };

  document.addEventListener('change', handleFieldUpdate);
  document.addEventListener('input', evt => {
    if (evt.target && evt.target.type === 'range' && evt.target.dataset.devCalc) {
      devState.calc[evt.target.dataset.devCalc] = Number(evt.target.value);
      refreshCalcWhileDragging();
    }
  });
}

/* ==========================================================================
   API PÚBLICA PARA js/main.js E CONSOLE (F12)
   ========================================================================== */
export function recordDevPerfMetric(kind, ms) {
  if (!Number.isFinite(ms)) return;
  if (kind === 'sim') devState.lastSimMs = ms;
  else if (kind === 'render') devState.lastRenderMs = ms;
}

export function toggleDevMode(forceState = null) {
  const next = typeof forceState === 'boolean' ? forceState : !devState.enabled;
  devState.enabled = next;
  if (next) devState.collapsed = false;
  try {
    if (next) sessionStorage.setItem(DEV_SESSION_KEY, '1');
    else sessionStorage.removeItem(DEV_SESSION_KEY);
  } catch (e) {
    // Ignora bloqueio de sessionStorage
  }

  if (!next) {
    devState.fpsMonitorOn = false;
    stopFpsLoop();
    destroyPreviewVisor();
  } else if (devState.fpsMonitorOn) {
    startFpsLoop();
  }

  renderDevTools();
  if (bridge) {
    bridge.showToast(
      next ? `Modo Desenvolvedor ativado (${BUILD_INFO.version})` : 'Modo Desenvolvedor desativado.',
      'settings'
    );
  }
  return devState.enabled;
}

export function handleBuildTagTap() {
  devState.buildTapCount += 1;
  clearTimeout(devState.buildTapTimer);
  devState.buildTapTimer = setTimeout(() => {
    devState.buildTapCount = 0;
  }, 2400);

  if (devState.buildTapCount >= 5) {
    devState.buildTapCount = 0;
    clearTimeout(devState.buildTapTimer);
    toggleDevMode();
  }
}

export function initDevTools(appBridge) {
  bridge = appBridge;
  bindDevListeners();
  window.toggleDevMode = toggleDevMode;

  const params = new URLSearchParams(window.location.search);
  const urlRequested = params.get('dev') === '1' || params.get('dev') === 'true';
  let sessionActive = false;
  try {
    sessionActive = sessionStorage.getItem(DEV_SESSION_KEY) === '1';
  } catch (e) {
    sessionActive = false;
  }

  if (urlRequested || sessionActive) {
    devState.enabled = true;
    devState.collapsed = false;
    if (urlRequested) {
      try {
        sessionStorage.setItem(DEV_SESSION_KEY, '1');
      } catch (e) {
        // Ignora
      }
    }
    renderDevTools();
  }
}