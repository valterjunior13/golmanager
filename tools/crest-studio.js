/* ==========================================================================
   OFICINA DE ESCUDOS & MONTADOR DE CATÁLOGO (tools/crest-studio.html)
   Sprint 6.5 (v0.8.5): Visual Modern Retro SNES sincronizado com js/prefs.js,
   áudio tátil 16-bit (js/audio.js) e ícones pixel-art 16x16 (js/icons.js).
   Auto-save isolado em golmanager_crest_studio_draft_v1.
   ========================================================================== */

import { INITIAL_YEAR, DIV_NAMES, DIV_SHORT, INITIAL_CLUBS_DATA } from '../js/config.js';
import {
  CREST_SHAPES,
  CREST_PATTERNS,
  CREST_SYMBOLS,
  CREST_TEXT_MODES,
  isValidHexColor,
  normalizeHex,
  normalizeCrestConfig,
  renderCrest
} from '../js/crests.js';
import {
  SVG_LIMITS,
  sanitizeCustomSvg,
  getSvgSizeInfo
} from '../js/svg-utils.js';
import {
  sanitizeClubPayload,
  createNewUniverse,
  createUniverseWithCustomClub,
  injectClubIntoExistingState,
  validateLeaguePack80,
  buildSingleClubExport,
  buildLeaguePackExport,
  parseClubOrPackJson,
  loadExistingStateOrNull,
  saveState
} from '../js/state.js';
import {
  loadPrefs,
  applyPrefsToDocument,
  updatePref
} from '../js/prefs.js';
import {
  unlockAudio,
  playClickSound,
  playConfirmSound,
  playCancelSound
} from '../js/audio.js';
import {
  escapeHtml,
  renderIcon,
  renderTextWithIcons
} from '../js/icons.js';
import { renderManualModalHtml } from '../js/manuals.js';
import { downloadTextFile } from '../js/download.js';
import { getAccessibleClubColor } from '../js/club-colors.js';
import { ATTRIBUTES, createAttributes, getClubNature, pickClubNature, withClubNature } from '../js/attributes.js';
import { RIVAL_STYLES } from '../js/rival-brain.js';
import { normalizeClubKits } from '../js/kits.js';
import { initKitEditor, renderKitEditor } from './kit-editor.js';
import {
  findMatchingClub,
  initStrengthChoice,
  readSelectedClub,
  readStrengthChoice,
  refreshStrengthChoice,
  renderNewUniverseOptionsHtml,
  renderSaveClubOptionsHtml,
  renderStrengthChoiceHtml
} from '../js/strength-choice.js';

const STUDIO_STORAGE_KEY = 'golmanager_crest_studio_draft_v1';

const COLOR_PALETTES = [
  { name: 'Rubro-Negro',   c1: '#d90429', c2: '#111827', c3: '#f8fafc', sym: '#facc15', border: '#e2e8f0' },
  { name: 'Alviverde',     c1: '#15803d', c2: '#f8fafc', c3: '#14532d', sym: '#f8fafc', border: '#e2e8f0' },
  { name: 'Alvinegro',     c1: '#111827', c2: '#f8fafc', c3: '#94a3b8', sym: '#facc15', border: '#e2e8f0' },
  { name: 'Celeste',       c1: '#0284c7', c2: '#ffffff', c3: '#0c4a6e', sym: '#facc15', border: '#f8fafc' },
  { name: 'Tricolor SP',   c1: '#dc2626', c2: '#ffffff', c3: '#111827', sym: '#facc15', border: '#e2e8f0' },
  { name: 'Tricolor RJ',   c1: '#991b1b', c2: '#ffffff', c3: '#15803d', sym: '#facc15', border: '#e2e8f0' },
  { name: 'Tricolor BA',   c1: '#2563eb', c2: '#ffffff', c3: '#ef4444', sym: '#facc15', border: '#f8fafc' },
  { name: 'Aurinegro',     c1: '#eab308', c2: '#111827', c3: '#fef08a', sym: '#ffffff', border: '#facc15' },
  { name: 'Grená',         c1: '#7f1d1d', c2: '#f8fafc', c3: '#f59e0b', sym: '#facc15', border: '#f59e0b' },
  { name: 'Roxo & Ouro',   c1: '#6d28d9', c2: '#f8fafc', c3: '#facc15', sym: '#facc15', border: '#e2e8f0' },
  { name: 'Esmeralda',     c1: '#059669', c2: '#facc15', c3: '#064e3b', sym: '#ffffff', border: '#facc15' },
  { name: 'Laranja Naval', c1: '#ea580c', c2: '#1e3a8a', c3: '#f8fafc', sym: '#facc15', border: '#f8fafc' }
];

const BRAZILIAN_CITIES_POOL = [
  'São Paulo/SP', 'Rio de Janeiro/RJ', 'Belo Horizonte/MG', 'Porto Alegre/RS',
  'Curitiba/PR', 'Salvador/BA', 'Fortaleza/CE', 'Recife/PE', 'Goiânia/GO',
  'Florianópolis/SC', 'Santos/SP', 'Campinas/SP', 'Manaus/AM', 'Belém/PA',
  'Brasília/DF', 'Vitória/ES', 'Natal/RN', 'Maceió/AL', 'João Pessoa/PB',
  'Cuiabá/MT', 'Campo Grande/MS', 'São Luís/MA', 'Teresina/PI', 'Aracaju/SE',
  'Londrina/PR', 'Joinville/SC', 'Caxias do Sul/RS', 'Ribeirão Preto/SP',
  'Juiz de Fora/MG', 'Niterói/RJ', 'Pelotas/RS', 'Uberlândia/MG',
  'Sorocaba/SP', 'Maringá/PR', 'Blumenau/SC', 'Caruaru/PE', 'Feira de Santana/BA',
  'Juazeiro do Norte/CE', 'Anápolis/GO', 'Macapá/AP', 'Palmas/TO', 'Boa Vista/RR'
];

const studioState = {
  clubs: [],
  selectedId: 0,
  designMode: 'procedural', // 'procedural' | 'svg'
  filterDiv: 'all',         // 'all' | '0' | '1' | '2' | '3' | 'svg' | 'warn'
  searchQuery: '',
  previewBg: 'light',
  previewStars: 0,
  theme: 'light',
  cachedGameSave: null,
  lastExport: { filename: 'golmanager_clubs.json', mime: 'application/json', content: '' }
};

let toastTimer = null;

function mountStudioIcons(root = document) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('.icon-slot[data-icon]').forEach(slot => {
    const iconName = slot.dataset.icon;
    const size = Number(slot.dataset.size) || 14;
    slot.innerHTML = renderIcon(iconName, { size });
  });
}

function updateThemeButtonIcon() {
  const btn = document.getElementById('btnStudioTheme');
  if (!btn) return;
  const isDark = studioState.theme === 'dark';
  btn.innerHTML = renderIcon(isDark ? 'moon' : 'sun', { size: 15 });
  btn.title = isDark
    ? 'Tema atual: Estádio Noturno (clique para Dia de Jogo)'
    : 'Tema atual: Dia de Jogo (clique para Estádio Noturno)';
}

function showToast(msg, iconName = null) {
  const el = document.getElementById('studioToast');
  if (!el) return;
  if (iconName) {
    el.innerHTML = `${renderIcon(iconName, { size: 15 })}<span>${escapeHtml(msg)}</span>`;
  } else {
    el.innerHTML = `<span>${renderTextWithIcons(msg, 14)}</span>`;
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function cloneDefaultClubs() {
  return INITIAL_CLUBS_DATA.map(c => ({
    id: c.id,
    name: c.name,
    abbr: c.abbr,
    city: c.city,
    div: c.div,
    str: c.str,
    crest: normalizeCrestConfig(c.crest),
    ...(c.kits ? { kits: normalizeClubKits(c.kits) } : {})
  }));
}

function sanitizeDraftClub(raw, fallbackId) {
  const div = Number.isInteger(Number(raw?.div)) && Number(raw.div) >= 0 && Number(raw.div) <= 3
    ? Number(raw.div)
    : 3;
  const str = Number.isFinite(Number(raw?.str))
    ? Math.max(44, Math.min(92, Math.round(Number(raw.str))))
    : 60;
  const kits = normalizeClubKits(raw?.kits);
  return {
    id: Number.isInteger(raw?.id) ? raw.id : fallbackId,
    name: String(raw?.name || `Clube ${fallbackId + 1}`).slice(0, 36),
    abbr: String(raw?.abbr || `C${String(fallbackId + 1).padStart(2, '0')}`).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'CLB',
    city: String(raw?.city || 'Brasil/BR').slice(0, 32),
    div,
    str,
    crest: normalizeCrestConfig(raw?.crest || raw),
    ...pickClubNature(raw),
    ...(kits ? { kits } : {})
  };
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(STUDIO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((c, idx) => sanitizeDraftClub(c, idx));
      }
    }
  } catch (e) {
    // Fallback para os 80 clubes padrão
  }
  return cloneDefaultClubs();
}

function saveDraft() {
  try {
    const payload = JSON.stringify(studioState.clubs);
    localStorage.setItem(STUDIO_STORAGE_KEY, payload);
    const badge = document.getElementById('draftBadge');
    if (badge) {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const kb = (payload.length / 1024).toFixed(1);
      badge.textContent = `Rascunho salvo às ${hh}:${mm} (${studioState.clubs.length} clubes • ${kb} KB • isolado do save)`;
    }
  } catch (e) {
    showToast('Limite do navegador atingido ao salvar rascunho. Exporte um backup JSON.', 'warning');
  }
}

function getSelectedClub() {
  let club = studioState.clubs.find(c => c.id === studioState.selectedId);
  if (!club && studioState.clubs.length > 0) {
    club = studioState.clubs[0];
    studioState.selectedId = club.id;
  }
  return club || null;
}

function getNextClubId() {
  if (studioState.clubs.length === 0) return 0;
  return Math.max(...studioState.clubs.map(c => c.id)) + 1;
}

/* ==========================================================================
   VALIDAÇÃO DO CATÁLOGO
   ========================================================================== */
function analyzeCatalog() {
  const abbrCount = new Map();
  const nameCount = new Map();
  const divCounts = [0, 0, 0, 0];
  let customSvgCount = 0;

  studioState.clubs.forEach(c => {
    const abbrKey = (c.abbr || '').trim().toUpperCase();
    const nameKey = (c.name || '').trim().toLowerCase();
    abbrCount.set(abbrKey, (abbrCount.get(abbrKey) || 0) + 1);
    nameCount.set(nameKey, (nameCount.get(nameKey) || 0) + 1);
    if (c.div >= 0 && c.div <= 3) divCounts[c.div] += 1;
    if (c.crest && c.crest.customSvg) customSvgCount += 1;
  });

  const warningIds = new Set();
  const dupAbbrs = new Set();
  const dupNames = new Set();

  studioState.clubs.forEach(c => {
    const abbrKey = (c.abbr || '').trim().toUpperCase();
    const nameKey = (c.name || '').trim().toLowerCase();
    let hasWarn = false;

    if (!abbrKey || abbrKey.length < 2) hasWarn = true;
    if (!nameKey) hasWarn = true;
    if (abbrCount.get(abbrKey) > 1) {
      hasWarn = true;
      dupAbbrs.add(abbrKey);
    }
    if (nameCount.get(nameKey) > 1) {
      hasWarn = true;
      dupNames.add(c.name);
    }
    if (c.str < 44 || c.str > 92) hasWarn = true;

    if (hasWarn) warningIds.add(c.id);
  });

  return {
    divCounts,
    warningIds,
    dupAbbrs: [...dupAbbrs],
    dupNames: [...dupNames],
    customSvgCount,
    total: studioState.clubs.length
  };
}

/* ==========================================================================
   GERADOR ALEATÓRIO & EXPANSÃO PARA 80 CLUBES
   ========================================================================== */
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateRandomCrest() {
  const pal = pickRandom(COLOR_PALETTES);
  return normalizeCrestConfig({
    shape: pickRandom(CREST_SHAPES).id,
    c1: pal.c1,
    c2: pal.c2,
    c3: pal.c3,
    pat: pickRandom(CREST_PATTERNS).id,
    symbol: pickRandom(CREST_SYMBOLS).id,
    symbolColor: pal.sym,
    textMode: pickRandom(CREST_TEXT_MODES).id,
    borderColor: pal.border
  });
}

function generateUniqueAbbr(usedSet, divIdx, num) {
  const prefixes = ['A', 'B', 'C', 'D'];
  let attempt = num;
  while (attempt < 999) {
    const candidate = `${prefixes[divIdx]}${String(attempt).padStart(2, '0')}`;
    if (!usedSet.has(candidate)) {
      usedSet.add(candidate);
      return candidate;
    }
    attempt += 1;
  }
  return `C${Math.floor(Math.random() * 90 + 10)}`;
}

function expandTo80Template() {
  const usedAbbrs = new Set(studioState.clubs.map(c => c.abbr.toUpperCase()));
  const targetPerDiv = 20;
  const strRanges = [
    [72, 85],
    [64, 74],
    [56, 65],
    [48, 57]
  ];

  let added = 0;
  for (let divIdx = 0; divIdx < 4; divIdx++) {
    const existing = studioState.clubs.filter(c => c.div === divIdx).length;
    const missing = Math.max(0, targetPerDiv - existing);
    const [minS, maxS] = strRanges[divIdx];

    for (let i = 0; i < missing; i++) {
      const slotNum = existing + i + 1;
      const str = Math.round(maxS - ((maxS - minS) * (i / Math.max(1, missing - 1 || 1))));
      const newClub = {
        id: getNextClubId(),
        name: `Clube ${DIV_SHORT[divIdx]}${String(slotNum).padStart(2, '0')} Paródia`,
        abbr: generateUniqueAbbr(usedAbbrs, divIdx, slotNum),
        city: BRAZILIAN_CITIES_POOL[(divIdx * 11 + slotNum) % BRAZILIAN_CITIES_POOL.length],
        div: divIdx,
        str,
        crest: generateRandomCrest()
      };
      studioState.clubs.push(newClub);
      added += 1;
    }
  }

  if (added === 0) {
    showToast('Todas as 4 séries já possuem 20 ou mais clubes!', 'check');
    return;
  }

  saveDraft();
  renderAll();
  playConfirmSound();
  showToast(`${added} espaços adicionados! Catálogo agora com ${studioState.clubs.length} clubes.`, 'table');
}

/* ==========================================================================
   MODO SVG PRÓPRIO (SANITIZAÇÃO, MEDIDOR DE KB E FEEDBACK)
   ========================================================================== */
function setDesignMode(mode) {
  studioState.designMode = mode === 'svg' ? 'svg' : 'procedural';
  const btnProc = document.getElementById('btnModeProcedural');
  const btnSvg = document.getElementById('btnModeCustomSvg');
  const panelProc = document.getElementById('panelProcedural');
  const panelSvg = document.getElementById('panelCustomSvg');

  if (btnProc) btnProc.classList.toggle('active', studioState.designMode === 'procedural');
  if (btnSvg) btnSvg.classList.toggle('active', studioState.designMode === 'svg');
  if (panelProc) panelProc.classList.toggle('hidden', studioState.designMode !== 'procedural');
  if (panelSvg) panelSvg.classList.toggle('hidden', studioState.designMode !== 'svg');
}

function updateSvgMeter(svgText) {
  const badge = document.getElementById('svgMeterBadge');
  const fill = document.getElementById('svgMeterBarFill');
  if (!badge || !fill) return;

  if (!svgText || !svgText.trim()) {
    badge.textContent = 'Sem SVG próprio (0 KB)';
    badge.className = 'svg-meter-badge';
    fill.style.width = '0%';
    fill.style.background = 'var(--accent)';
    return;
  }

  const info = getSvgSizeInfo(svgText);
  const pct = Math.min(100, Math.round((info.kb / SVG_LIMITS.maxKB) * 100));
  const dotMap = {
    ok: 'ok',
    warn: 'warn',
    high: 'high',
    'too-large': 'err'
  };
  const labels = {
    ok: `${info.kb} KB — Ideal`,
    warn: `${info.kb} KB — Aceitável`,
    high: `${info.kb} KB — Pesado`,
    'too-large': `${info.kb} KB — Acima do limite (${SVG_LIMITS.maxKB} KB)`
  };
  const colors = {
    ok: 'var(--accent)',
    warn: 'var(--gold)',
    high: '#f97316',
    'too-large': 'var(--red)'
  };

  const dotCls = dotMap[info.level] || 'ok';
  badge.innerHTML = `<span class="manual-dot ${dotCls}"></span><span>${escapeHtml(labels[info.level] || `${info.kb} KB`)}</span>`;
  badge.className = `svg-meter-badge ${info.level}`;
  fill.style.width = `${Math.max(4, pct)}%`;
  fill.style.background = colors[info.level] || 'var(--accent)';
}

function showSvgFeedback(tone, lines) {
  const box = document.getElementById('svgFeedbackBox');
  if (!box) return;
  if (!lines || lines.length === 0) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  const leadIcon = tone === 'error' ? 'warning' : tone === 'warn' ? 'warning' : 'check';
  box.className = `svg-feedback ${tone}`;
  box.innerHTML = lines.map((l, idx) =>
    `<div>${idx === 0 ? `${renderIcon(leadIcon, { size: 13 })} ` : ''}${renderTextWithIcons(l, 13)}</div>`
  ).join('');
  box.classList.remove('hidden');
}

function applyCustomSvgToSelectedClub(rawSvgText) {
  const club = getSelectedClub();
  if (!club) return;

  const res = sanitizeCustomSvg(rawSvgText);
  if (!res.ok) {
    updateSvgMeter(rawSvgText);
    showSvgFeedback('error', [res.error, ...res.warnings]);
    showToast('Não foi possível aplicar o SVG. Veja o aviso abaixo.', 'warning');
    return;
  }

  club.crest.customSvg = res.svg;
  const textarea = document.getElementById('customSvgInput');
  if (textarea) textarea.value = res.svg;

  const savedBytes = Math.max(0, res.rawBytes - res.bytes);
  const rawKB = (res.rawBytes / 1024).toFixed(2);
  const summaryLine = savedBytes > 80
    ? `SVG sanitizado e minificado: ${rawKB} KB → ${res.kb} KB.`
    : `SVG aplicado com segurança (${res.kb} KB).`;

  updateSvgMeter(res.svg);
  showSvgFeedback(res.warnings.length > 0 ? 'warn' : 'ok', [summaryLine, ...res.warnings]);
  saveDraft();
  renderAll(false);
  playConfirmSound();
  showToast(`Escudo SVG aplicado em "${club.name}"!`, 'svg-file');
}

/* ==========================================================================
   POPULAÇÃO INICIAL DOS SELECTS E PALETAS
   ========================================================================== */
function initStaticControls() {
  const fillSelect = (id, list, getVal, getLabel) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    sel.innerHTML = list.map(item => `<option value="${escapeHtml(getVal(item))}">${escapeHtml(getLabel(item))}</option>`).join('');
  };

  const divList = DIV_NAMES.map((name, i) => ({ id: i, name }));
  fillSelect('fieldDiv', divList, x => x.id, x => x.name);
  fillSelect('sendNewDivSelect', divList, x => x.id, x => x.name);
  fillSelect('sendReplaceDivSelect', divList, x => x.id, x => x.name);
  renderCrestPickerButtons();

  const palWrap = document.getElementById('palettePresets');
  if (palWrap) {
    palWrap.innerHTML = COLOR_PALETTES.map((p, idx) => `
      <button type="button" class="palette-btn" data-palette-idx="${idx}">
        <span class="palette-dots">
          <span class="palette-dot" style="background:${p.c1}"></span>
          <span class="palette-dot" style="background:${p.c2}"></span>
          <span class="palette-dot" style="background:${p.c3}"></span>
        </span>
        ${escapeHtml(p.name)}
      </button>
    `).join('');
  }
}

/* ==========================================================================
   MINIATURAS DO ESCUDO (FORMATO, PADRÃO, SÍMBOLO E SIGLA)
   ========================================================================== */
// `base` simplifica as outras camadas, para a miniatura destacar só o que está sendo escolhido
const CREST_PICKERS = [
  { prop: 'shape', label: 'Formato', options: CREST_SHAPES, base: { symbol: 'none', textMode: 'clean' } },
  { prop: 'pat', label: 'Padrão', options: CREST_PATTERNS, base: { symbol: 'none', textMode: 'clean' } },
  { prop: 'symbol', label: 'Símbolo', options: CREST_SYMBOLS, base: { pat: 'solid', textMode: 'clean' } },
  { prop: 'textMode', label: 'Sigla', options: CREST_TEXT_MODES, base: {} }
];
const CREST_THUMB_SIZE = 40;
let lastCrestThumbsKey = '';

function renderCrestPickerButtons() {
  const wrap = document.getElementById('crestPickers');
  if (!wrap) return;
  wrap.innerHTML = CREST_PICKERS.map(({ prop, label, options }) => `
    <div class="crest-picker">
      <div class="crest-picker-label" id="crestPickerLabel-${prop}">${label}: <strong id="crestPickerValue-${prop}"></strong></div>
      <div class="crest-tiles" role="group" aria-labelledby="crestPickerLabel-${prop}">
        ${options.map(o => `<button type="button" class="crest-tile" data-crest-prop="${prop}" data-crest-value="${o.id}" aria-label="${escapeHtml(o.label)}" title="${escapeHtml(o.label)}"></button>`).join('')}
      </div>
    </div>`).join('');
}

/** Redesenha as miniaturas com o escudo do clube; sem mudança nele, não faz nada. */
function syncCrestPickers(club) {
  const { customSvg, ...crest } = club.crest;
  const key = JSON.stringify([club.abbr, crest]);
  if (key === lastCrestThumbsKey) return;
  lastCrestThumbsKey = key;

  CREST_PICKERS.forEach(({ prop, options }) => {
    const valueEl = document.getElementById(`crestPickerValue-${prop}`);
    if (valueEl) valueEl.textContent = options.find(o => o.id === crest[prop])?.label || '';
  });
  document.querySelectorAll('#crestPickers .crest-tile').forEach(btn => {
    const { crestProp: prop, crestValue: value } = btn.dataset;
    const { base } = CREST_PICKERS.find(p => p.prop === prop);
    const isSelected = crest[prop] === value;
    btn.classList.toggle('selected', isSelected);
    btn.setAttribute('aria-pressed', String(isSelected));
    btn.innerHTML = renderCrest({ id: club.id, abbr: club.abbr, crest: { ...crest, ...base, [prop]: value } }, CREST_THUMB_SIZE);
  });
}

/* ==========================================================================
   RENDERIZAÇÃO
   ========================================================================== */
function syncFormFromSelectedClub() {
  const club = getSelectedClub();
  if (!club) return;

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };

  setVal('fieldName', club.name);
  setVal('fieldAbbr', club.abbr);
  setVal('fieldCity', club.city);
  setVal('fieldDiv', String(club.div));
  setVal('fieldStr', String(club.str));
  const strLbl = document.getElementById('fieldStrVal');
  if (strLbl) strLbl.textContent = String(club.str);

  const syncColor = (pickerId, hexId, hex) => {
    const norm = normalizeHex(hex, '#1e293b');
    setVal(pickerId, norm);
    setVal(hexId, norm);
  };

  syncColor('fieldC1', 'fieldC1Hex', club.crest.c1);
  syncColor('fieldC2', 'fieldC2Hex', club.crest.c2);
  syncColor('fieldC3', 'fieldC3Hex', club.crest.c3);
  syncColor('fieldSymColor', 'fieldSymColorHex', club.crest.symbolColor);
  syncColor('fieldBorderColor', 'fieldBorderColorHex', club.crest.borderColor);

  const hasCustomSvg = Boolean(club.crest.customSvg);
  setVal('customSvgInput', club.crest.customSvg || '');
  updateSvgMeter(club.crest.customSvg || '');
  showSvgFeedback('ok', []);
  setDesignMode(hasCustomSvg ? 'svg' : 'procedural');
}

/** Estilo do clube e os cinco atributos com que ele entra no jogo. */
function renderClubStyle(club) {
  const { style } = getClubNature(club);
  const select = document.getElementById('fieldStyle');
  if (!select.options.length) {
    select.innerHTML = Object.entries(RIVAL_STYLES).map(([id, { name }]) => `<option value="${id}">${name}</option>`).join('');
  }
  select.value = style;
  document.getElementById('styleHabit').textContent = `Como rival, ${RIVAL_STYLES[style].habit}.`;
  const values = createAttributes(club);
  document.getElementById('styleAttributes').innerHTML = ATTRIBUTES.map(({ name, summary }, i) =>
    `<div title="${summary}">${name}<strong class="${values[i] > club.str ? 'is-high' : ''}">${values[i]}</strong></div>`).join('');
}

function renderPreview() {
  const club = getSelectedClub();
  if (!club) return;

  const hasCustomSvg = Boolean(club.crest.customSvg);
  const previewClub = {
    ...club,
    titles: { serieA: studioState.previewStars }
  };

  const titleEl = document.getElementById('previewClubTitle');
  const metaEl = document.getElementById('previewClubMeta');
  const svgBadge = document.getElementById('previewSvgBadge');
  const procNotice = document.getElementById('proceduralSvgNotice');
  const starsControl = document.getElementById('previewStarsControl');
  const starsRange = document.getElementById('previewStarsRange');
  const starsLabel = document.getElementById('previewStarsLabel');

  syncCrestPickers(club);
  renderClubStyle(club);
  if (titleEl) titleEl.textContent = `${club.name} (${club.abbr})`;
  if (metaEl) metaEl.textContent = `${club.city} • ${DIV_NAMES[club.div]} • Força ${club.str}`;
  if (svgBadge) svgBadge.classList.toggle('hidden', !hasCustomSvg);
  if (procNotice) procNotice.classList.toggle('hidden', !hasCustomSvg);
  if (starsRange) starsRange.disabled = hasCustomSvg;
  if (starsControl) {
    starsControl.classList.toggle('is-disabled-svg', hasCustomSvg);
    starsControl.title = hasCustomSvg
      ? 'Estrelas automáticas de título ficam desativadas em clubes com SVG Próprio'
      : 'Simular estrelas de título da Série A acima do escudo';
  }
  if (starsLabel) {
    starsLabel.textContent = hasCustomSvg ? 'OFF' : String(studioState.previewStars);
  }

  const slots = [
    ['previewSize128', 112],
    ['previewSize46', 46],
    ['previewSize24', 24],
    ['previewSize18', 18]
  ];
  slots.forEach(([id, size]) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = renderCrest(previewClub, size);
  });

  const stage = document.getElementById('previewStage');
  if (stage) {
    stage.classList.toggle('theme-dark', studioState.previewBg === 'dark');
    stage.classList.toggle('theme-light', studioState.previewBg === 'light');
  }

  const bgBtn = document.getElementById('previewBgToggle');
  if (bgBtn) {
    bgBtn.innerHTML = studioState.previewBg === 'dark'
      ? `${renderIcon('moon', { size: 12 })} Fundo: Escuro`
      : `${renderIcon('sun', { size: 12 })} Fundo: Claro`;
  }

  const darkCol = getAccessibleClubColor(club, 'dark');
  const lightCol = getAccessibleClubColor(club, 'light');
  const darkEl = document.getElementById('previewContrastDark');
  const lightEl = document.getElementById('previewContrastLight');

  if (darkEl) {
    darkEl.innerHTML = `<span class="contrast-line" style="background:${darkCol}"></span><span>${darkCol}</span>`;
  }
  if (lightEl) {
    lightEl.innerHTML = `<span class="contrast-line" style="background:${lightCol}"></span><span>${lightCol}</span>`;
  }
}

function renderStatusBar(analysis) {
  const countersEl = document.getElementById('statusCounters');
  const alertsEl = document.getElementById('statusAlerts');
  if (!countersEl || !alertsEl) return;

  const target = analysis.total > 32 ? 20 : 8;
  countersEl.innerHTML = [
    `<span class="counter-pill">Total: ${analysis.total}</span>`,
    ...DIV_NAMES.map((name, idx) => {
      const count = analysis.divCounts[idx];
      const ok = count === target;
      return `<span class="counter-pill ${ok ? 'ok' : ''}">${name}: ${count}/${target}</span>`;
    }),
    analysis.customSvgCount > 0
      ? `<span class="counter-pill">${renderIcon('svg-file', { size: 12 })} SVGs: ${analysis.customSvgCount}</span>`
      : ''
  ].join('');

  const alerts = [];
  if (analysis.dupAbbrs.length > 0) {
    alerts.push(`<span class="alert-badge warn">${renderIcon('warning', { size: 13 })} Siglas duplicadas: ${escapeHtml(analysis.dupAbbrs.join(', '))}</span>`);
  }
  if (analysis.dupNames.length > 0) {
    alerts.push(`<span class="alert-badge warn">${renderIcon('warning', { size: 13 })} Nomes repetidos: ${analysis.dupNames.length}</span>`);
  }
  if (analysis.warningIds.size === 0) {
    alerts.push(`<span class="alert-badge ok">${renderIcon('check', { size: 13 })} Sem siglas duplicadas ou campos inválidos</span>`);
  }

  alertsEl.innerHTML = alerts.join('');
}

function renderCatalog(analysis) {
  const filtersEl = document.getElementById('catalogDivFilters');
  const gridEl = document.getElementById('catalogGrid');
  const countEl = document.getElementById('catalogCountLabel');
  if (!filtersEl || !gridEl) return;

  const filterDefs = [
    { key: 'all', icon: null, label: `Todas (${studioState.clubs.length})` },
    ...DIV_SHORT.map((s, i) => ({ key: String(i), icon: null, label: `Série ${s} (${analysis.divCounts[i]})` })),
    { key: 'svg', icon: 'svg-file', label: `SVG (${analysis.customSvgCount})` },
    { key: 'warn', icon: 'warning', label: `Alertas (${analysis.warningIds.size})` }
  ];

  filtersEl.innerHTML = filterDefs.map(f => `
    <button type="button" class="filter-pill ${studioState.filterDiv === f.key ? 'active' : ''}" data-filter-div="${f.key}">
      ${f.icon ? `${renderIcon(f.icon, { size: 12 })} ` : ''}${escapeHtml(f.label)}
    </button>
  `).join('');

  const q = studioState.searchQuery.trim().toLowerCase();
  const filtered = studioState.clubs
    .filter(c => {
      if (studioState.filterDiv === 'warn') {
        if (!analysis.warningIds.has(c.id)) return false;
      } else if (studioState.filterDiv === 'svg') {
        if (!c.crest || !c.crest.customSvg) return false;
      } else if (studioState.filterDiv !== 'all') {
        if (String(c.div) !== studioState.filterDiv) return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.abbr.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => (a.div !== b.div ? a.div - b.div : b.str - a.str || a.name.localeCompare(b.name, 'pt-BR')));

  if (countEl) {
    countEl.textContent = `${filtered.length} de ${studioState.clubs.length} clubes`;
  }

  if (filtered.length === 0) {
    gridEl.innerHTML = '<div style="grid-column:1/-1; color:var(--text-muted); font-size:13px; padding:18px; text-align:center;">Nenhum clube encontrado para este filtro.</div>';
    return;
  }

  gridEl.innerHTML = filtered.map(c => {
    const isSel = c.id === studioState.selectedId;
    const hasWarn = analysis.warningIds.has(c.id);
    const hasSvg = Boolean(c.crest && c.crest.customSvg);
    return `
      <button type="button" class="club-item ${isSel ? 'selected' : ''} ${hasWarn ? 'has-warning' : ''}" data-select-club="${c.id}">
        ${renderCrest(c, 30)}
        <div class="club-item-info">
          <div class="club-item-name">${escapeHtml(c.name)}</div>
          <div class="club-item-sub">
            <span class="div-tag div-${c.div}">${DIV_SHORT[c.div]}</span>
            <span>${escapeHtml(c.abbr)}</span>
            <span>• F${c.str}</span>
            ${hasSvg ? '<span class="svg-mini-tag">SVG</span>' : ''}
          </div>
        </div>
        ${hasWarn ? `<span class="warn-icon" title="Verifique sigla duplicada ou dados">${renderIcon('warning', { size: 14 })}</span>` : ''}
      </button>`;
  }).join('');
}

function renderAll(syncForm = true) {
  const analysis = analyzeCatalog();
  if (syncForm) syncFormFromSelectedClub();
  renderPreview();
  renderKitEditor();
  renderStatusBar(analysis);
  renderCatalog(analysis);
}

/* ==========================================================================
   FLUXO "ENVIAR CLUBE PARA O JOGO" (NOVO UNIVERSO / PACK 80 / SAVE ATUAL)
   ========================================================================== */
function fillNewUniverseOptions(divIdx) {
  const sel = document.getElementById('sendNewSlotSelect');
  if (sel) sel.innerHTML = renderNewUniverseOptionsHtml(INITIAL_CLUBS_DATA, getSelectedClub(), divIdx);
}

/** Lista do save atual, já no clube que está aberto no Editor. */
function fillReplaceOptions(divIdx) {
  const sel = document.getElementById('sendReplaceSlotSelect');
  if (sel) sel.innerHTML = renderSaveClubOptionsHtml(studioState.cachedGameSave, getSelectedClub(), divIdx);
}

/** Clube do save escolhido para dar lugar ao do Editor. */
const getClubToReplace = () => readSelectedClub(studioState.cachedGameSave, 'sendReplaceSlotSelect');

function openSendToGameModal() {
  const club = getSelectedClub();
  if (!club) return;

  const modal = document.getElementById('sendGameModal');
  const previewEl = document.getElementById('sendModalClubPreview');
  const newDivSel = document.getElementById('sendNewDivSelect');
  const fullPackBox = document.getElementById('sendFullPackBox');
  const replaceStatus = document.getElementById('sendReplaceStatus');
  const replaceFields = document.getElementById('sendReplaceFields');
  const replaceDivSel = document.getElementById('sendReplaceDivSelect');
  const replaceBtn = document.getElementById('btnConfirmSendReplace');
  const strengthBox = document.getElementById('sendReplaceStrength');

  const hasSvg = Boolean(club.crest && club.crest.customSvg);
  if (previewEl) {
    previewEl.innerHTML = `
      ${renderCrest(club, 54)}
      <div>
        <div style="font-size:16px; font-weight:800;">${escapeHtml(club.name)} (${escapeHtml(club.abbr)})</div>
        <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
          ${escapeHtml(club.city)} • ${DIV_NAMES[club.div]} • Força <strong>${club.str}</strong>
          ${hasSvg ? ` • <span class="svg-active-pill">${renderIcon('svg-file', { size: 12 })} SVG Próprio</span>` : ''}
        </div>
      </div>`;
  }

  // Opção 1: Novo universo (slots dos 80 clubes padrão)
  if (newDivSel) newDivSel.value = String(club.div);
  fillNewUniverseOptions(club.div);

  // Opção bônus: enviar catálogo completo se tiver 80 clubes válidos (20 por série)
  const packValid = validateLeaguePack80(studioState.clubs).ok;
  if (fullPackBox) fullPackBox.classList.toggle('hidden', !packValid);

  // Opção 2: Atualizar identidade no save atual
  const existingSave = loadExistingStateOrNull();
  studioState.cachedGameSave = existingSave;

  if (existingSave && Array.isArray(existingSave.clubs) && existingSave.clubs.length > 0) {
    if (replaceStatus) {
      replaceStatus.textContent = `Save ativo encontrado (Temporada ${existingSave.year} • ${existingSave.clubs.length} clubes). Atualiza nome, sigla, cidade, escudo e camisas, preservando tabela e histórico.`;
    }
    if (replaceFields) replaceFields.classList.remove('hidden');
    const replaceDiv = (findMatchingClub(existingSave, club) || club).div;
    if (replaceDivSel) replaceDivSel.value = String(replaceDiv);
    fillReplaceOptions(replaceDiv);
    if (strengthBox) {
      strengthBox.innerHTML = renderStrengthChoiceHtml();
      initStrengthChoice(getClubToReplace, club, existingSave);
    }
    if (replaceBtn) replaceBtn.disabled = false;
  } else {
    if (replaceStatus) {
      replaceStatus.textContent = 'Nenhum save ativo encontrado neste navegador ainda. Use a opção "Iniciar Novo Universo" acima para começar!';
    }
    if (replaceFields) replaceFields.classList.add('hidden');
    if (strengthBox) strengthBox.innerHTML = '';
    if (replaceBtn) replaceBtn.disabled = true;
  }

  if (modal) modal.classList.remove('hidden');
}

function closeSendToGameModal() {
  const modal = document.getElementById('sendGameModal');
  if (modal) modal.classList.add('hidden');
}

/* ==========================================================================
   MANUAL MODAL
   ========================================================================== */
function openStudioManualModal(topicId = 'svg') {
  const modal = document.getElementById('manualModal');
  const box = document.getElementById('manualModalBox');
  if (!modal || !box) return;
  box.innerHTML = renderManualModalHtml(topicId);
  modal.classList.remove('hidden');
}

function closeStudioManualModal() {
  const modal = document.getElementById('manualModal');
  if (modal) modal.classList.add('hidden');
}

/* ==========================================================================
   EXPORTAÇÃO (CLUBE ÚNICO, PACK DE LIGA JSON E CÓDIGO JS)
   ========================================================================== */
function getNormalizedExportList() {
  const sorted = [...studioState.clubs].sort((a, b) =>
    a.div !== b.div ? a.div - b.div : b.str - a.str || a.name.localeCompare(b.name, 'pt-BR')
  );
  return sorted.map((c, idx) => sanitizeClubPayload(withClubNature(c), idx));
}

function buildJsExportCode(clubs) {
  const lines = [];
  lines.push(`// Catálogo gerado no Editor (${clubs.length} clubes — contrato v8)`);
  lines.push('export const INITIAL_CLUBS_DATA = [');

  let currentDiv = -1;
  clubs.forEach((c, idx) => {
    if (c.div !== currentDiv) {
      currentDiv = c.div;
      const countInDiv = clubs.filter(x => x.div === currentDiv).length;
      if (idx > 0) lines.push('');
      lines.push(`  // ${DIV_NAMES[currentDiv].toUpperCase()} (${countInDiv} clubes)`);
    }
    const comma = idx < clubs.length - 1 ? ',' : '';
    const cr = c.crest;
    const svgPart = cr.customSvg ? `, customSvg: ${JSON.stringify(cr.customSvg)}` : '';
    const kitsPart = c.kits ? `, kits: ${JSON.stringify(c.kits)}` : '';
    const naturePart = c.nature ? `, nature: ${JSON.stringify(c.nature)}` : '';
    lines.push(
      `  { id: ${c.id}, name: ${JSON.stringify(c.name)}, abbr: ${JSON.stringify(c.abbr)}, city: ${JSON.stringify(c.city)}, div: ${c.div}, str: ${c.str}, ` +
      `crest: { shape: ${JSON.stringify(cr.shape)}, c1: ${JSON.stringify(cr.c1)}, c2: ${JSON.stringify(cr.c2)}, c3: ${JSON.stringify(cr.c3)}, pat: ${JSON.stringify(cr.pat)}, symbol: ${JSON.stringify(cr.symbol)}, symbolColor: ${JSON.stringify(cr.symbolColor)}, textMode: ${JSON.stringify(cr.textMode)}, borderColor: ${JSON.stringify(cr.borderColor)}${svgPart} }${naturePart}${kitsPart} }${comma}`
    );
  });

  lines.push('];');
  return lines.join('\n');
}

function openExportModal(mode) {
  const modal = document.getElementById('exportModal');
  const titleEl = document.getElementById('exportModalTitle');
  const descEl = document.getElementById('exportModalDesc');
  const areaEl = document.getElementById('exportCodeArea');

  if (mode === 'club') {
    const club = getSelectedClub();
    if (!club) return;
    const payload = buildSingleClubExport(withClubNature(club));
    const content = JSON.stringify(payload, null, 2);
    const safeAbbr = (club.abbr || 'clube').toLowerCase().replace(/[^a-z0-9]/g, '');
    studioState.lastExport = {
      filename: `golmanager_clube_${safeAbbr}.json`,
      mime: 'application/json',
      content
    };
    titleEl.innerHTML = `${renderIcon('shield', { size: 15 })} Exportar Clube Único — ${escapeHtml(club.name)}`;
    descEl.textContent = 'Arquivo leve com dados e escudo deste clube (incluindo SVG próprio). Pode ser importado em Opções no jogo ou no Editor.';
    areaEl.value = content;
  } else if (mode === 'js') {
    const list = getNormalizedExportList();
    const content = buildJsExportCode(list);
    studioState.lastExport = {
      filename: `golmanager_clubs_${list.length}.js`,
      mime: 'text/javascript',
      content
    };
    titleEl.innerHTML = `${renderIcon('tactic-contra', { size: 15 })} Exportar Código JS (${list.length} clubes)`;
    descEl.textContent = 'IDs normalizados (0 a N-1) por divisão e força. Pronto para substituir INITIAL_CLUBS_DATA em js/config.js.';
    areaEl.value = content;
  } else {
    const list = getNormalizedExportList();
    const packObj = buildLeaguePackExport(list);
    const content = JSON.stringify(packObj, null, 2);
    studioState.lastExport = {
      filename: `golmanager_pack_${list.length}.json`,
      mime: 'application/json',
      content
    };
    titleEl.innerHTML = `${renderIcon('download', { size: 15 })} Exportar Pack de Liga JSON (${list.length} clubes)`;
    descEl.textContent = 'Salve seu catálogo completo ou importe diretamente em Opções no jogo (quando tiver 80 clubes, 20 por série).';
    areaEl.value = content;
  }

  modal.classList.remove('hidden');
}

function closeExportModal() {
  const modal = document.getElementById('exportModal');
  if (modal) modal.classList.add('hidden');
}

/* ==========================================================================
   EVENTOS
   ========================================================================== */
function bindColorPair(pickerId, hexId, prop) {
  const picker = document.getElementById(pickerId);
  const hexInput = document.getElementById(hexId);
  if (!picker || !hexInput) return;

  picker.addEventListener('input', () => {
    const club = getSelectedClub();
    if (!club) return;
    const val = normalizeHex(picker.value, club.crest[prop]);
    club.crest[prop] = val;
    hexInput.value = val;
    saveDraft();
    renderAll(false);
  });

  hexInput.addEventListener('input', () => {
    const club = getSelectedClub();
    if (!club) return;
    const raw = hexInput.value.trim();
    if (isValidHexColor(raw)) {
      const val = normalizeHex(raw, club.crest[prop]);
      club.crest[prop] = val;
      picker.value = val;
      saveDraft();
      renderAll(false);
    }
  });
}

function setupEvents() {
  // Desbloqueio silencioso do áudio 16-bit no 1º gesto
  const unlockOnce = () => {
    unlockAudio();
    document.removeEventListener('pointerdown', unlockOnce);
    document.removeEventListener('keydown', unlockOnce);
  };
  document.addEventListener('pointerdown', unlockOnce, { passive: true });
  document.addEventListener('keydown', unlockOnce);

  // Tema do Editor (sincronizado com golmanager_prefs_v1 e fundo do preview)
  document.getElementById('btnStudioTheme')?.addEventListener('click', () => {
    const nextTheme = studioState.theme === 'dark' ? 'light' : 'dark';
    const nextPrefs = updatePref('theme', nextTheme);
    studioState.theme = nextPrefs.theme;
    studioState.previewBg = nextPrefs.theme;
    updateThemeButtonIcon();
    renderPreview();
    playClickSound();
    showToast(
      studioState.theme === 'dark' ? 'Tema: Estádio Noturno' : 'Tema: Dia de Jogo',
      studioState.theme === 'dark' ? 'moon' : 'sun'
    );
  });

  // Botões do Sistema de Manuais
  document.getElementById('btnStudioManual')?.addEventListener('click', () => {
    playClickSound();
    openStudioManualModal('overview');
  });
  document.getElementById('btnManualSvgHeader')?.addEventListener('click', () => {
    playClickSound();
    openStudioManualModal('svg');
  });
  document.getElementById('btnManualSvgInline')?.addEventListener('click', () => {
    playClickSound();
    openStudioManualModal('svg');
  });
  document.getElementById('btnManualSendModal')?.addEventListener('click', () => {
    playClickSound();
    openStudioManualModal('club-to-league');
  });

  document.getElementById('manualModal')?.addEventListener('click', e => {
    if (e.target && e.target.id === 'manualModal') {
      playCancelSound();
      closeStudioManualModal();
      return;
    }
    const tabBtn = e.target.closest('[data-manual-tab]');
    if (tabBtn) {
      playClickSound();
      openStudioManualModal(tabBtn.dataset.manualTab);
      return;
    }
    if (e.target.closest('[data-manual-close]')) {
      playCancelSound();
      closeStudioManualModal();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    // Só a janela de cima: o Manual pode estar aberto sobre o envio
    const closers = { manualModal: closeStudioManualModal, sendGameModal: closeSendToGameModal, exportModal: closeExportModal };
    const topId = Object.keys(closers).find(id => !document.getElementById(id)?.classList.contains('hidden'));
    closers[topId]?.();
  });

  // Preview background & stars
  document.getElementById('previewBgToggle')?.addEventListener('click', () => {
    studioState.previewBg = studioState.previewBg === 'dark' ? 'light' : 'dark';
    playClickSound();
    renderPreview();
  });

  document.getElementById('previewStarsRange')?.addEventListener('input', e => {
    studioState.previewStars = Number(e.target.value) || 0;
    const lbl = document.getElementById('previewStarsLabel');
    if (lbl) lbl.textContent = String(studioState.previewStars);
    renderPreview();
  });

  // Alternador Procedural vs SVG Próprio
  document.getElementById('btnModeProcedural')?.addEventListener('click', () => {
    playClickSound();
    setDesignMode('procedural');
  });
  document.getElementById('btnModeCustomSvg')?.addEventListener('click', () => {
    playClickSound();
    setDesignMode('svg');
  });
  document.getElementById('btnSwitchToSvgNotice')?.addEventListener('click', () => {
    playClickSound();
    setDesignMode('svg');
  });

  // Upload de arquivo .svg
  document.getElementById('uploadSvgInput')?.addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const area = document.getElementById('customSvgInput');
      if (area) area.value = raw;
      applyCustomSvgToSelectedClub(raw);
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // Medidor em tempo real enquanto cola/digita SVG
  document.getElementById('customSvgInput')?.addEventListener('input', e => {
    updateSvgMeter(e.target.value);
  });

  document.getElementById('btnApplyCustomSvg')?.addEventListener('click', () => {
    const area = document.getElementById('customSvgInput');
    if (!area) return;
    applyCustomSvgToSelectedClub(area.value);
  });

  document.getElementById('btnRemoveCustomSvg')?.addEventListener('click', () => {
    const club = getSelectedClub();
    if (!club) return;
    delete club.crest.customSvg;
    const area = document.getElementById('customSvgInput');
    if (area) area.value = '';
    updateSvgMeter('');
    showSvgFeedback('ok', []);
    saveDraft();
    renderAll(false);
    setDesignMode('procedural');
    playClickSound();
    showToast('SVG próprio removido. Usando escudo procedural.', 'reset');
  });

  // Campos de texto/número do clube
  document.getElementById('fieldName')?.addEventListener('input', e => {
    const club = getSelectedClub();
    if (!club) return;
    club.name = e.target.value;
    saveDraft();
    renderAll(false);
  });

  document.getElementById('fieldAbbr')?.addEventListener('input', e => {
    const club = getSelectedClub();
    if (!club) return;
    const clean = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    e.target.value = clean;
    club.abbr = clean;
    saveDraft();
    renderAll(false);
  });

  document.getElementById('fieldCity')?.addEventListener('input', e => {
    const club = getSelectedClub();
    if (!club) return;
    club.city = e.target.value;
    saveDraft();
    renderAll(false);
  });

  document.getElementById('fieldDiv')?.addEventListener('change', e => {
    const club = getSelectedClub();
    if (!club) return;
    club.div = Number(e.target.value) || 0;
    saveDraft();
    renderAll(false);
  });

  document.getElementById('fieldStr')?.addEventListener('input', e => {
    const club = getSelectedClub();
    if (!club) return;
    club.str = Number(e.target.value) || 60;
    const lbl = document.getElementById('fieldStrVal');
    if (lbl) lbl.textContent = String(club.str);
    saveDraft();
    renderAll(false);
  });

  document.getElementById('fieldStyle')?.addEventListener('change', e => {
    const club = getSelectedClub();
    if (!club) return;
    club.nature = { ...getClubNature(club), style: e.target.value };
    saveDraft();
    renderAll(false);
    playClickSound();
  });

  // Miniaturas do escudo procedural
  document.getElementById('crestPickers')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-crest-value]');
    const club = getSelectedClub();
    if (!btn || !club) return;
    club.crest[btn.dataset.crestProp] = btn.dataset.crestValue;
    saveDraft();
    playClickSound();
    renderAll(false);
  });

  // Cores do escudo
  bindColorPair('fieldC1', 'fieldC1Hex', 'c1');
  bindColorPair('fieldC2', 'fieldC2Hex', 'c2');
  bindColorPair('fieldC3', 'fieldC3Hex', 'c3');
  bindColorPair('fieldSymColor', 'fieldSymColorHex', 'symbolColor');
  bindColorPair('fieldBorderColor', 'fieldBorderColorHex', 'borderColor');

  // Paletas rápidas
  document.getElementById('palettePresets')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-palette-idx]');
    const club = getSelectedClub();
    if (!btn || !club) return;
    const pal = COLOR_PALETTES[Number(btn.dataset.paletteIdx)];
    if (!pal) return;
    club.crest.c1 = pal.c1;
    club.crest.c2 = pal.c2;
    club.crest.c3 = pal.c3;
    club.crest.symbolColor = pal.sym;
    club.crest.borderColor = pal.border;
    saveDraft();
    playClickSound();
    renderAll(true);
  });

  // Ações do editor procedural
  document.getElementById('btnSwapColors')?.addEventListener('click', () => {
    const club = getSelectedClub();
    if (!club) return;
    const tmp = club.crest.c1;
    club.crest.c1 = club.crest.c2;
    club.crest.c2 = tmp;
    saveDraft();
    playClickSound();
    renderAll(true);
  });

  document.getElementById('btnRandomCrest')?.addEventListener('click', () => {
    const club = getSelectedClub();
    if (!club) return;
    const keepSvg = club.crest.customSvg;
    club.crest = generateRandomCrest();
    if (keepSvg) club.crest.customSvg = keepSvg;
    saveDraft();
    playClickSound();
    renderAll(true);
  });

  // Enviar Clube para o Jogo
  document.getElementById('btnSendToGame')?.addEventListener('click', () => {
    playClickSound();
    openSendToGameModal();
  });
  document.getElementById('btnSendClubQuick')?.addEventListener('click', () => {
    playClickSound();
    openSendToGameModal();
  });
  document.getElementById('btnCloseSendModal')?.addEventListener('click', () => {
    playCancelSound();
    closeSendToGameModal();
  });
  document.getElementById('sendGameModal')?.addEventListener('click', e => {
    if (e.target && e.target.id === 'sendGameModal') {
      playCancelSound();
      closeSendToGameModal();
    }
  });

  document.getElementById('sendNewDivSelect')?.addEventListener('change', e => {
    fillNewUniverseOptions(Number(e.target.value) || 0);
  });

  document.getElementById('sendReplaceDivSelect')?.addEventListener('change', e => {
    const save = studioState.cachedGameSave;
    if (save && Array.isArray(save.clubs)) {
      fillReplaceOptions(Number(e.target.value) || 0);
      refreshStrengthChoice();
    }
  });
  document.getElementById('sendReplaceSlotSelect')?.addEventListener('change', refreshStrengthChoice);

  document.getElementById('btnConfirmSendNew')?.addEventListener('click', () => {
    const club = getSelectedClub();
    const slotSel = document.getElementById('sendNewSlotSelect');
    if (!club || !slotSel) return;
    const slotId = Number(slotSel.value);

    const existing = loadExistingStateOrNull();
    if (existing && !window.confirm(`Iniciar um novo universo em ${INITIAL_YEAR} com "${club.name}"? O save atual (Temporada ${existing.year}) será substituído.`)) {
      return;
    }

    const created = createUniverseWithCustomClub(withClubNature(club), slotId);
    const saved = saveState(created.state);
    if (!saved.ok) {
      showToast('Erro ao salvar no localStorage (espaço insuficiente). Reduza o peso do SVG.', 'warning');
      return;
    }
    window.location.href = `../index.html?pickClub=${created.injectedClubId}`;
  });

  document.getElementById('btnConfirmSendFullPack')?.addEventListener('click', () => {
    const check = validateLeaguePack80(studioState.clubs.map(withClubNature));
    if (!check.ok) {
      showToast(`Catálogo inválido: ${check.errors[0]}`, 'warning');
      return;
    }
    if (!window.confirm(`Iniciar um novo universo em ${INITIAL_YEAR} usando todos os 80 clubes do Editor? O save atual será substituído.`)) {
      return;
    }
    const selected = getSelectedClub();
    const nextState = createNewUniverse(check.normalizedClubs, { needsClubSelection: true });
    const saved = saveState(nextState);
    if (!saved.ok) {
      showToast('Erro ao salvar o pack de 80 clubes no localStorage (espaço insuficiente).', 'warning');
      return;
    }
    const matchClub = selected
      ? nextState.clubs.find(c => c.name === selected.name.trim()) || nextState.clubs[0]
      : nextState.clubs[0];
    window.location.href = `../index.html?pickClub=${matchClub.id}`;
  });

  document.getElementById('btnConfirmSendReplace')?.addEventListener('click', () => {
    const club = getSelectedClub();
    const save = studioState.cachedGameSave;
    if (!club || !save) return;
    const target = getClubToReplace();
    if (!target) {
      showToast('Escolha o clube do save que vai mudar.', 'warning');
      return;
    }

    const res = injectClubIntoExistingState(save, withClubNature(club), target.id, { newStrength: readStrengthChoice() });
    if (!res.ok) {
      showToast(res.error || 'Não foi possível atualizar o clube.', 'warning');
      return;
    }
    const saved = saveState(save);
    if (!saved.ok) {
      showToast('Erro ao gravar no localStorage (espaço insuficiente).', 'warning');
      return;
    }
    window.location.href = `../index.html?updatedClub=${res.club.id}`;
  });

  // Ações de clube (Novo, Duplicar, Remover, Completar 80, Restaurar)
  document.getElementById('btnAddClub')?.addEventListener('click', () => {
    const usedAbbrs = new Set(studioState.clubs.map(c => c.abbr.toUpperCase()));
    const targetDiv =
      studioState.filterDiv !== 'all' &&
      studioState.filterDiv !== 'warn' &&
      studioState.filterDiv !== 'svg'
        ? Number(studioState.filterDiv)
        : 3;
    const newId = getNextClubId();
    const club = {
      id: newId,
      name: `Novo Clube ${newId + 1}`,
      abbr: generateUniqueAbbr(usedAbbrs, targetDiv, studioState.clubs.length + 1),
      city: pickRandom(BRAZILIAN_CITIES_POOL),
      div: targetDiv,
      str: [78, 70, 61, 52][targetDiv],
      crest: generateRandomCrest()
    };
    studioState.clubs.push(club);
    studioState.selectedId = club.id;
    saveDraft();
    renderAll(true);
    playConfirmSound();
    showToast(`Clube "${club.name}" criado!`, 'plus');
  });

  document.getElementById('btnDuplicateClub')?.addEventListener('click', () => {
    const src = getSelectedClub();
    if (!src) return;
    const usedAbbrs = new Set(studioState.clubs.map(c => c.abbr.toUpperCase()));
    const clone = {
      ...withClubNature(src),
      id: getNextClubId(),
      name: `${src.name} II`.slice(0, 36),
      abbr: generateUniqueAbbr(usedAbbrs, src.div, studioState.clubs.length + 1),
      crest: { ...src.crest },
      ...(src.kits ? { kits: structuredClone(src.kits) } : {})
    };
    studioState.clubs.push(clone);
    studioState.selectedId = clone.id;
    saveDraft();
    renderAll(true);
    playClickSound();
    showToast('Clube duplicado!', 'copy');
  });

  document.getElementById('btnDeleteClub')?.addEventListener('click', () => {
    if (studioState.clubs.length <= 1) {
      showToast('Mantenha pelo menos 1 clube no catálogo.', 'warning');
      return;
    }
    const club = getSelectedClub();
    if (!club) return;
    if (!window.confirm(`Remover "${club.name}" do rascunho do Editor?`)) return;
    studioState.clubs = studioState.clubs.filter(c => c.id !== club.id);
    studioState.selectedId = studioState.clubs[0].id;
    saveDraft();
    renderAll(true);
    playCancelSound();
    showToast('Clube removido do rascunho.', 'trash');
  });

  document.getElementById('btnExpand80')?.addEventListener('click', expandTo80Template);

  document.getElementById('btnResetDefaults')?.addEventListener('click', () => {
    const count = INITIAL_CLUBS_DATA.length;
    if (!window.confirm(`Descartar o rascunho atual do Editor e recarregar os ${count} clubes padrão do jogo?`)) return;
    studioState.clubs = cloneDefaultClubs();
    studioState.selectedId = studioState.clubs[0].id;
    saveDraft();
    renderAll(true);
    playConfirmSound();
    showToast(`${count} clubes padrão restaurados.`, 'reset');
  });

  // Catálogo (busca, filtro e seleção)
  document.getElementById('catalogSearch')?.addEventListener('input', e => {
    studioState.searchQuery = e.target.value;
    renderCatalog(analyzeCatalog());
  });

  document.getElementById('catalogDivFilters')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-filter-div]');
    if (!btn) return;
    studioState.filterDiv = btn.dataset.filterDiv;
    playClickSound();
    renderCatalog(analyzeCatalog());
  });

  document.getElementById('catalogGrid')?.addEventListener('click', e => {
    const item = e.target.closest('[data-select-club]');
    if (!item) return;
    studioState.selectedId = Number(item.dataset.selectClub);
    playClickSound();
    renderAll(true);
  });

  // Importação (Clube Único ou Pack de Liga JSON) e Exportação
  document.getElementById('importJsonInput')?.addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const res = parseClubOrPackJson(reader.result);
        if (res.kind === 'club') {
          const imported = {
            ...res.club,
            id: getNextClubId()
          };
          studioState.clubs.push(imported);
          studioState.selectedId = imported.id;
          saveDraft();
          renderAll(true);
          playConfirmSound();
          showToast(`Clube "${imported.name}" adicionado ao catálogo do Editor!`, 'upload');
        } else if (res.kind === 'pack') {
          studioState.clubs = res.clubs.map((c, idx) => sanitizeDraftClub(c, idx));
          studioState.selectedId = studioState.clubs[0]?.id ?? 0;
          saveDraft();
          renderAll(true);
          playConfirmSound();
          showToast(`${studioState.clubs.length} clubes importados para o Editor!`, 'backup');
        } else {
          showToast('Este arquivo é um Save Completo. Importe-o em Opções no jogo.', 'warning');
        }
      } catch (err) {
        showToast('Erro ao importar JSON: formato inválido.', 'warning');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  document.getElementById('btnExportSingleClub')?.addEventListener('click', () => {
    playClickSound();
    openExportModal('club');
  });
  document.getElementById('btnExportJson')?.addEventListener('click', () => {
    playClickSound();
    openExportModal('json');
  });
  document.getElementById('btnExportJs')?.addEventListener('click', () => {
    playClickSound();
    openExportModal('js');
  });
  document.getElementById('btnCloseExportModal')?.addEventListener('click', () => {
    playCancelSound();
    closeExportModal();
  });
  document.getElementById('exportModal')?.addEventListener('click', e => {
    if (e.target && e.target.id === 'exportModal') {
      playCancelSound();
      closeExportModal();
    }
  });

  document.getElementById('btnCopyExport')?.addEventListener('click', async () => {
    const area = document.getElementById('exportCodeArea');
    if (!area) return;
    try {
      await navigator.clipboard.writeText(area.value);
      playConfirmSound();
      showToast('Código copiado para a área de transferência!', 'copy');
    } catch (err) {
      area.select();
      document.execCommand('copy');
      playConfirmSound();
      showToast('Código selecionado e copiado!', 'copy');
    }
  });

  document.getElementById('btnDownloadExport')?.addEventListener('click', () => {
    const exp = studioState.lastExport;
    downloadTextFile(exp.filename, exp.content, exp.mime);
    playConfirmSound();
    showToast(`Arquivo ${exp.filename} baixado!`, 'download');
  });
}

/* ==========================================================================
   BOOT SINCRONIZADO COM PREFERÊNCIAS DO JOGO (golmanager_prefs_v1)
   ========================================================================== */
const initialPrefs = loadPrefs();
applyPrefsToDocument(initialPrefs);
studioState.theme = initialPrefs.theme;
studioState.previewBg = initialPrefs.theme;

mountStudioIcons(document);
updateThemeButtonIcon();
initStaticControls();
studioState.clubs = loadDraft();
studioState.selectedId = studioState.clubs[0]?.id ?? 0;
setupEvents();
initKitEditor({
  getClub: getSelectedClub,
  getClubs: () => studioState.clubs,
  onClick: playClickSound,
  onChange: () => {
    saveDraft();
    renderKitEditor();
  }
});
renderAll(true);
saveDraft();