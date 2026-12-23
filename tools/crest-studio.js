/* ==========================================================================
   OFICINA DE ESCUDOS & MONTADOR DE CATÁLOGO (tools/crest-studio.html)
   Importa diretamente ../js/crests.js e ../js/config.js (zero duplicação).
   Auto-save isolado em golmanager_crest_studio_draft_v1 (não altera o jogo).
   ========================================================================== */

import { DIV_NAMES, DIV_SHORT, INITIAL_CLUBS_DATA } from '../js/config.js';
import {
  CREST_SHAPES,
  CREST_PATTERNS,
  CREST_SYMBOLS,
  CREST_TEXT_MODES,
  isValidHexColor,
  normalizeHex,
  normalizeCrestConfig,
  getAccessibleClubColor,
  renderCrest
} from '../js/crests.js';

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
  filterDiv: 'all', // 'all' | '0' | '1' | '2' | '3' | 'warn'
  searchQuery: '',
  previewBg: 'dark',
  previewStars: 0,
  theme: 'dark',
  lastExport: { filename: 'golmanager_clubs.json', mime: 'application/json', content: '' }
};

let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('studioToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cloneDefaultClubs() {
  return INITIAL_CLUBS_DATA.map(c => ({
    id: c.id,
    name: c.name,
    abbr: c.abbr,
    city: c.city,
    div: c.div,
    str: c.str,
    crest: normalizeCrestConfig(c.crest)
  }));
}

function sanitizeClubEntry(raw, fallbackId) {
  const div = Number.isInteger(raw?.div) && raw.div >= 0 && raw.div <= 3 ? raw.div : 3;
  const str = Number.isFinite(Number(raw?.str))
    ? Math.max(44, Math.min(92, Math.round(Number(raw.str))))
    : 60;
  return {
    id: Number.isInteger(raw?.id) ? raw.id : fallbackId,
    name: String(raw?.name || `Clube ${fallbackId + 1}`).slice(0, 36),
    abbr: String(raw?.abbr || `C${String(fallbackId + 1).padStart(2, '0')}`).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'CLB',
    city: String(raw?.city || 'Brasil/BR').slice(0, 32),
    div,
    str,
    crest: normalizeCrestConfig(raw?.crest || raw)
  };
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(STUDIO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((c, idx) => sanitizeClubEntry(c, idx));
      }
    }
  } catch (e) {
    // Fallback para os 80 clubes padrão
  }
  return cloneDefaultClubs();
}

function saveDraft() {
  try {
    localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(studioState.clubs));
    const badge = document.getElementById('draftBadge');
    if (badge) {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      badge.textContent = `Rascunho salvo às ${hh}:${mm} (${studioState.clubs.length} clubes • isolado do save)`;
    }
  } catch (e) {
    showToast('Aviso: não foi possível salvar o rascunho no localStorage.');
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
   VALIDAÇÃO DO CATÁLOGO (SIGLAS DUPLICADAS, NOMES, FORÇAS E SÉRIES)
   ========================================================================== */
function analyzeCatalog() {
  const abbrCount = new Map();
  const nameCount = new Map();
  const divCounts = [0, 0, 0, 0];

  studioState.clubs.forEach(c => {
    const abbrKey = (c.abbr || '').trim().toUpperCase();
    const nameKey = (c.name || '').trim().toLowerCase();
    abbrCount.set(abbrKey, (abbrCount.get(abbrKey) || 0) + 1);
    nameCount.set(nameKey, (nameCount.get(nameKey) || 0) + 1);
    if (c.div >= 0 && c.div <= 3) divCounts[c.div] += 1;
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
    total: studioState.clubs.length
  };
}

/* ==========================================================================
   GERADOR ALEATÓRIO DE ESCUDOS E EXPANSÃO PARA 80 CLUBES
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
    [72, 85], // Série A
    [64, 74], // Série B
    [56, 65], // Série C
    [48, 57]  // Série D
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
    showToast('Todas as 4 séries já possuem 20 ou mais clubes!');
    return;
  }

  saveDraft();
  renderAll();
  showToast(`${added} espaços adicionados! Catálogo agora com ${studioState.clubs.length} clubes.`);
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

  fillSelect('fieldDiv', DIV_NAMES.map((name, i) => ({ id: i, name })), x => x.id, x => x.name);
  fillSelect('fieldShape', CREST_SHAPES, x => x.id, x => x.label);
  fillSelect('fieldPat', CREST_PATTERNS, x => x.id, x => x.label);
  fillSelect('fieldTextMode', CREST_TEXT_MODES, x => x.id, x => x.label);
  fillSelect('fieldSymbol', CREST_SYMBOLS, x => x.id, x => x.label);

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
   RENDERIZAÇÃO (SEM PERDER FOCO DURANTE DIGITAÇÃO)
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

  setVal('fieldShape', club.crest.shape);
  setVal('fieldPat', club.crest.pat);
  setVal('fieldTextMode', club.crest.textMode);
  setVal('fieldSymbol', club.crest.symbol);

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
}

function renderPreview() {
  const club = getSelectedClub();
  if (!club) return;

  const previewClub = {
    ...club,
    titles: { serieA: studioState.previewStars }
  };

  const titleEl = document.getElementById('previewClubTitle');
  const metaEl = document.getElementById('previewClubMeta');
  if (titleEl) titleEl.textContent = `${club.name} (${club.abbr})`;
  if (metaEl) metaEl.textContent = `${club.city} • ${DIV_NAMES[club.div]} • Força ${club.str}`;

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
    bgBtn.textContent = studioState.previewBg === 'dark' ? 'Fundo: Escuro' : 'Fundo: Claro';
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
    })
  ].join('');

  const alerts = [];
  if (analysis.dupAbbrs.length > 0) {
    alerts.push(`<span class="alert-badge warn">⚠️ Siglas duplicadas: ${escapeHtml(analysis.dupAbbrs.join(', '))}</span>`);
  }
  if (analysis.dupNames.length > 0) {
    alerts.push(`<span class="alert-badge warn">⚠️ Nomes repetidos: ${analysis.dupNames.length}</span>`);
  }
  if (analysis.warningIds.size === 0) {
    alerts.push('<span class="alert-badge ok">✅ Sem siglas duplicadas ou campos inválidos</span>');
  }

  alertsEl.innerHTML = alerts.join('');
}

function renderCatalog(analysis) {
  const filtersEl = document.getElementById('catalogDivFilters');
  const gridEl = document.getElementById('catalogGrid');
  const countEl = document.getElementById('catalogCountLabel');
  if (!filtersEl || !gridEl) return;

  const filterDefs = [
    { key: 'all', label: `Todas (${studioState.clubs.length})` },
    ...DIV_SHORT.map((s, i) => ({ key: String(i), label: `Série ${s} (${analysis.divCounts[i]})` })),
    { key: 'warn', label: `⚠️ Alertas (${analysis.warningIds.size})` }
  ];

  filtersEl.innerHTML = filterDefs.map(f => `
    <button type="button" class="filter-pill ${studioState.filterDiv === f.key ? 'active' : ''}" data-filter-div="${f.key}">
      ${escapeHtml(f.label)}
    </button>
  `).join('');

  const q = studioState.searchQuery.trim().toLowerCase();
  const filtered = studioState.clubs
    .filter(c => {
      if (studioState.filterDiv === 'warn') {
        if (!analysis.warningIds.has(c.id)) return false;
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
    return `
      <button type="button" class="club-item ${isSel ? 'selected' : ''} ${hasWarn ? 'has-warning' : ''}" data-select-club="${c.id}">
        ${renderCrest(c, 30)}
        <div class="club-item-info">
          <div class="club-item-name">${escapeHtml(c.name)}</div>
          <div class="club-item-sub">
            <span class="div-tag div-${c.div}">${DIV_SHORT[c.div]}</span>
            <span>${escapeHtml(c.abbr)}</span>
            <span>• F${c.str}</span>
          </div>
        </div>
        ${hasWarn ? '<span class="warn-icon" title="Verifique sigla duplicada ou dados">⚠️</span>' : ''}
      </button>`;
  }).join('');
}

function renderAll(syncForm = true) {
  const analysis = analyzeCatalog();
  if (syncForm) syncFormFromSelectedClub();
  renderPreview();
  renderStatusBar(analysis);
  renderCatalog(analysis);
}

/* ==========================================================================
   EXPORTAÇÃO (JSON E CÓDIGO JS INITIAL_CLUBS_DATA)
   ========================================================================== */
function getNormalizedExportList() {
  const sorted = [...studioState.clubs].sort((a, b) =>
    a.div !== b.div ? a.div - b.div : b.str - a.str || a.name.localeCompare(b.name, 'pt-BR')
  );
  return sorted.map((c, idx) => ({
    id: idx,
    name: c.name.trim(),
    abbr: c.abbr.trim().toUpperCase(),
    city: c.city.trim(),
    div: c.div,
    str: c.str,
    crest: normalizeCrestConfig(c.crest)
  }));
}

function buildJsExportCode(clubs) {
  const lines = [];
  lines.push(`// Catálogo gerado na Oficina de Escudos (${clubs.length} clubes — contrato v4)`);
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
    lines.push(
      `  { id: ${c.id}, name: ${JSON.stringify(c.name)}, abbr: ${JSON.stringify(c.abbr)}, city: ${JSON.stringify(c.city)}, div: ${c.div}, str: ${c.str}, ` +
      `crest: { shape: ${JSON.stringify(cr.shape)}, c1: ${JSON.stringify(cr.c1)}, c2: ${JSON.stringify(cr.c2)}, c3: ${JSON.stringify(cr.c3)}, pat: ${JSON.stringify(cr.pat)}, symbol: ${JSON.stringify(cr.symbol)}, symbolColor: ${JSON.stringify(cr.symbolColor)}, textMode: ${JSON.stringify(cr.textMode)}, borderColor: ${JSON.stringify(cr.borderColor)} } }${comma}`
    );
  });

  lines.push('];');
  return lines.join('\n');
}

function openExportModal(mode) {
  const list = getNormalizedExportList();
  const modal = document.getElementById('exportModal');
  const titleEl = document.getElementById('exportModalTitle');
  const descEl = document.getElementById('exportModalDesc');
  const areaEl = document.getElementById('exportCodeArea');

  if (mode === 'js') {
    const content = buildJsExportCode(list);
    studioState.lastExport = {
      filename: `golmanager_clubs_${list.length}.js`,
      mime: 'text/javascript',
      content
    };
    titleEl.textContent = `⚡ Exportar Código JS (${list.length} clubes)`;
    descEl.textContent = 'IDs normalizados (0 a N-1) por divisão e força. Pronto para substituir INITIAL_CLUBS_DATA em js/config.js.';
    areaEl.value = content;
  } else {
    const content = JSON.stringify(list, null, 2);
    studioState.lastExport = {
      filename: `golmanager_catalogo_${list.length}.json`,
      mime: 'application/json',
      content
    };
    titleEl.textContent = `💾 Exportar Backup JSON (${list.length} clubes)`;
    descEl.textContent = 'Use este arquivo para salvar seu progresso ou reimportar depois na Oficina de Escudos.';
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
  // Tema da Oficina
  document.getElementById('btnStudioTheme')?.addEventListener('click', () => {
    studioState.theme = studioState.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', studioState.theme);
    const btn = document.getElementById('btnStudioTheme');
    if (btn) btn.textContent = studioState.theme === 'dark' ? '🌙' : '☀️';
  });

  // Preview background & stars
  document.getElementById('previewBgToggle')?.addEventListener('click', () => {
    studioState.previewBg = studioState.previewBg === 'dark' ? 'light' : 'dark';
    renderPreview();
  });

  document.getElementById('previewStarsRange')?.addEventListener('input', e => {
    studioState.previewStars = Number(e.target.value) || 0;
    const lbl = document.getElementById('previewStarsLabel');
    if (lbl) lbl.textContent = String(studioState.previewStars);
    renderPreview();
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

  // Selects do escudo
  const bindCrestSelect = (id, prop) => {
    document.getElementById(id)?.addEventListener('change', e => {
      const club = getSelectedClub();
      if (!club) return;
      club.crest[prop] = e.target.value;
      saveDraft();
      renderAll(false);
    });
  };
  bindCrestSelect('fieldShape', 'shape');
  bindCrestSelect('fieldPat', 'pat');
  bindCrestSelect('fieldTextMode', 'textMode');
  bindCrestSelect('fieldSymbol', 'symbol');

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
    renderAll(true);
  });

  // Ações do editor de escudo
  document.getElementById('btnSwapColors')?.addEventListener('click', () => {
    const club = getSelectedClub();
    if (!club) return;
    const tmp = club.crest.c1;
    club.crest.c1 = club.crest.c2;
    club.crest.c2 = tmp;
    saveDraft();
    renderAll(true);
  });

  document.getElementById('btnRandomCrest')?.addEventListener('click', () => {
    const club = getSelectedClub();
    if (!club) return;
    club.crest = generateRandomCrest();
    saveDraft();
    renderAll(true);
  });

  // Ações de clube (Novo, Duplicar, Remover, Completar 80, Restaurar)
  document.getElementById('btnAddClub')?.addEventListener('click', () => {
    const usedAbbrs = new Set(studioState.clubs.map(c => c.abbr.toUpperCase()));
    const targetDiv = studioState.filterDiv !== 'all' && studioState.filterDiv !== 'warn'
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
    showToast(`Clube "${club.name}" criado!`);
  });

  document.getElementById('btnDuplicateClub')?.addEventListener('click', () => {
    const src = getSelectedClub();
    if (!src) return;
    const usedAbbrs = new Set(studioState.clubs.map(c => c.abbr.toUpperCase()));
    const clone = {
      ...src,
      id: getNextClubId(),
      name: `${src.name} II`.slice(0, 36),
      abbr: generateUniqueAbbr(usedAbbrs, src.div, studioState.clubs.length + 1),
      crest: { ...src.crest }
    };
    studioState.clubs.push(clone);
    studioState.selectedId = clone.id;
    saveDraft();
    renderAll(true);
    showToast('Clube duplicado!');
  });

  document.getElementById('btnDeleteClub')?.addEventListener('click', () => {
    if (studioState.clubs.length <= 1) {
      showToast('Mantenha pelo menos 1 clube no catálogo.');
      return;
    }
    const club = getSelectedClub();
    if (!club) return;
    if (!window.confirm(`Remover "${club.name}" do rascunho da Oficina?`)) return;
    studioState.clubs = studioState.clubs.filter(c => c.id !== club.id);
    studioState.selectedId = studioState.clubs[0].id;
    saveDraft();
    renderAll(true);
    showToast('Clube removido do rascunho.');
  });

  document.getElementById('btnExpand80')?.addEventListener('click', expandTo80Template);

  document.getElementById('btnResetDefaults')?.addEventListener('click', () => {
    const count = INITIAL_CLUBS_DATA.length;
    if (!window.confirm(`Descartar o rascunho atual da Oficina e recarregar os ${count} clubes padrão do jogo?`)) return;
    studioState.clubs = cloneDefaultClubs();
    studioState.selectedId = studioState.clubs[0].id;
    saveDraft();
    renderAll(true);
    showToast(`${count} clubes padrão restaurados.`);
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
    renderCatalog(analyzeCatalog());
  });

  document.getElementById('catalogGrid')?.addEventListener('click', e => {
    const item = e.target.closest('[data-select-club]');
    if (!item) return;
    studioState.selectedId = Number(item.dataset.selectClub);
    renderAll(true);
  });

  // Importação e Exportação
  document.getElementById('importJsonInput')?.addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.clubs) ? parsed.clubs : null);
        if (!list || list.length === 0) throw new Error('Lista de clubes vazia.');
        studioState.clubs = list.map((c, idx) => sanitizeClubEntry(c, idx));
        studioState.selectedId = studioState.clubs[0].id;
        saveDraft();
        renderAll(true);
        showToast(`${studioState.clubs.length} clubes importados com sucesso!`);
      } catch (err) {
        showToast('Erro ao importar JSON: formato inválido.');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  document.getElementById('btnExportJson')?.addEventListener('click', () => openExportModal('json'));
  document.getElementById('btnExportJs')?.addEventListener('click', () => openExportModal('js'));
  document.getElementById('btnCloseExportModal')?.addEventListener('click', closeExportModal);
  document.getElementById('exportModal')?.addEventListener('click', e => {
    if (e.target && e.target.id === 'exportModal') closeExportModal();
  });

  document.getElementById('btnCopyExport')?.addEventListener('click', async () => {
    const area = document.getElementById('exportCodeArea');
    if (!area) return;
    try {
      await navigator.clipboard.writeText(area.value);
      showToast('Código copiado para a área de transferência!');
    } catch (err) {
      area.select();
      document.execCommand('copy');
      showToast('Código selecionado e copiado!');
    }
  });

  document.getElementById('btnDownloadExport')?.addEventListener('click', () => {
    const exp = studioState.lastExport;
    const blob = new Blob([exp.content], { type: exp.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exp.filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Arquivo ${exp.filename} baixado!`);
  });
}

/* ==========================================================================
   BOOT
   ========================================================================== */
initStaticControls();
studioState.clubs = loadDraft();
studioState.selectedId = studioState.clubs[0]?.id ?? 0;
setupEvents();
renderAll(true);
saveDraft();