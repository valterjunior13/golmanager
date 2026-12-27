/* ==========================================================================
   EDITOR DE CAMISAS DA OFICINA
   Mostra sempre Uniforme 1, Uniforme 2 e goleiro. As regras ficam em js/kits.js.
   ========================================================================== */

import {
  KEEPER_COLORS,
  KIT_COLORS,
  KIT_DESIGNS,
  deriveKitsFromCrest,
  getClubKits,
  getKeeperKit,
  getKitDesign,
  isDiagonalDesign,
  isStripedDesign,
  normalizeKit,
  renderShirtSvg,
  renderShortsSvg
} from '../js/kits.js';
import { normalizeHex } from '../js/crests.js';
import { escapeHtml, renderIcon } from '../js/icons.js';

const MAX_EXTRA_COLORS = 12;
const TILE_SIZE = 60;
const PREVIEW_SIZE = 116; // camisa e calção na mesma escala

// Partes que recebem cor: rótulo, leitura e gravação no uniforme
const PARTS = {
  c0: { label: 'Cor 1', get: k => k.c[0], set: (k, hex) => { k.c[0] = hex; } },
  c1: { label: 'Cor 2', get: k => k.c[1], set: (k, hex) => { k.c[1] = hex; } },
  c2: { label: 'Cor 3', get: k => k.c[2], set: (k, hex) => { k.c[2] = hex; } },
  sl: { label: 'Mangas', get: k => k.sl, set: (k, hex) => { k.sl = hex; } },
  col: { label: 'Gola', get: k => k.col, set: (k, hex) => { k.col = hex; } },
  sh0: { label: 'Calção', get: k => k.sh[0], set: (k, hex) => { k.sh[0] = hex; } },
  sh1: { label: 'Faixa do calção', get: k => k.sh[1], set: (k, hex) => { k.sh[1] = hex; } }
};

const view = { slot: 'k1', part: 'c0', clubId: null, renderedKey: '', spareColors: [] };
let host = null; // { getClub, getClubs, onChange }

const root = () => document.getElementById('kitEditor');

function getSpareColor(kit) {
  const used = kit.c;
  return [...view.spareColors, ...KIT_COLORS.map(c => c.hex)].find(hex => hex && !used.includes(hex));
}

/** Aplica uma mudança no uniforme aberto e grava as camisas no clube. */
function updateKit(change) {
  const club = host.getClub();
  if (!club) return;
  const kits = structuredClone(getClubKits(club));
  change(kits[view.slot], kits);
  kits[view.slot] = normalizeKit(kits[view.slot]);
  club.kits = kits;
  host.onChange();
}

/* ==========================================================================
   OPÇÕES (espessura, terceira cor, direção, mangas, gola e calção)
   ========================================================================== */
function setColorCount(kit, count) {
  view.spareColors = [...kit.c, ...view.spareColors.slice(kit.c.length)];
  while (kit.c.length < count) kit.c.push(view.spareColors[kit.c.length] || getSpareColor(kit));
  kit.c.length = count;
}

function getOptionGroups(kit) {
  const design = getKitDesign(kit.d);
  const groups = [];
  if (isStripedDesign(kit.d)) {
    groups.push({ id: 'w', label: 'Espessura', value: kit.w, items: [['f', 'Fina'], ['m', 'Média'], ['l', 'Larga']] });
    groups.push({ id: 'third', label: 'Terceira cor', value: kit.c.length < 3 ? 'no' : kit.fil ? 'fil' : 'yes', items: [['no', 'Sem'], ['yes', 'Listra'], ['fil', 'Filete']] });
  } else if (design.max > design.min) {
    groups.push({ id: 'third', label: 'Faixas', value: kit.c.length < 3 ? 'no' : 'yes', items: [['no', 'Iguais'], ['yes', 'Duas cores']] });
  }
  if (isDiagonalDesign(kit.d)) {
    groups.push({ id: 'dir', label: 'Desce para', value: kit.dir, items: [['l', 'Esquerda'], ['r', 'Direita']] });
  }
  groups.push({ id: 'sl', label: 'Mangas', value: kit.sl ? 'yes' : 'no', items: [['no', 'Como o corpo'], ['yes', 'Outra cor']] });
  groups.push({ id: 'neck', label: 'Gola', value: kit.neck, items: [['r', 'Redonda'], ['v', 'Em V']] });
  groups.push({ id: 'col', label: 'Cor da gola', value: kit.col ? 'yes' : 'no', items: [['no', 'Sem'], ['yes', 'Com']] });
  groups.push({ id: 'sh', label: 'Calção', value: kit.sh.length > 1 ? 'yes' : 'no', items: [['no', 'Cor única'], ['yes', 'Faixa lateral']] });
  return groups;
}

const OPTION_SETTERS = {
  w: (kit, value) => { kit.w = value; },
  dir: (kit, value) => { kit.dir = value; },
  neck: (kit, value) => { kit.neck = value; },
  third: (kit, value) => {
    setColorCount(kit, value === 'no' ? 2 : 3);
    kit.fil = value === 'fil';
    if (value !== 'no') view.part = 'c2';
  },
  sl: (kit, value) => {
    kit.sl = value === 'yes' ? kit.sl || kit.c[1] || kit.sh[0] : null;
    if (value === 'yes') view.part = 'sl';
  },
  col: (kit, value) => {
    kit.col = value === 'yes' ? kit.col || kit.c[1] || kit.sh[0] : null;
    if (value === 'yes') view.part = 'col';
  },
  sh: (kit, value) => {
    kit.sh = value === 'yes' ? [kit.sh[0], kit.sh[1] || kit.c.find(hex => hex !== kit.sh[0]) || getSpareColor({ c: kit.sh })] : [kit.sh[0]];
    if (value === 'yes') view.part = 'sh1';
  }
};

/* ==========================================================================
   RENDERIZAÇÃO
   ========================================================================== */
const swatch = hex => `<span class="kit-swatch-dot" style="background:${hex}"></span>`;

function renderPreviews(kits) {
  const uniform = (slot, label) => `
    <button type="button" class="kit-card ${view.slot === slot ? 'selected' : ''}" data-kit-slot="${slot}" data-kit-key="slot-${slot}" aria-pressed="${view.slot === slot}">
      <strong>${label}</strong>${renderShirtSvg(kits[slot], PREVIEW_SIZE)}${renderShortsSvg(kits[slot], PREVIEW_SIZE)}
      <span class="kit-card-hint">${view.slot === slot ? 'Editando' : 'Editar'}</span>
    </button>`;
  const keeper = getKeeperKit(kits.gk);
  return `${uniform('k1', 'Uniforme 1')}${uniform('k2', 'Uniforme 2')}
    <div class="kit-card">
      <strong>Goleiro</strong>${renderShirtSvg(keeper, PREVIEW_SIZE)}${renderShortsSvg(keeper, PREVIEW_SIZE)}
      <div class="kit-keeper" role="group" aria-label="Camisa do goleiro"><span>Camisa do goleiro:</span>
        ${KEEPER_COLORS.map(k => `<button type="button" class="kit-swatch ${kits.gk === k.id ? 'selected' : ''}" style="background:${k.hex}" data-kit-keeper="${k.id}" data-kit-key="gk-${k.id}" aria-label="${k.label}" title="${k.label}" aria-pressed="${kits.gk === k.id}"></button>`).join('')}
      </div>
    </div>`;
}

/** Cores fora da paleta já usadas nas camisas de outros clubes. */
function getExtraColors(currentClub) {
  const palette = new Set(KIT_COLORS.map(c => c.hex));
  const found = new Set();
  for (const club of host.getClubs()) {
    if (club.id === currentClub.id) continue;
    const { k1, k2 } = club.kits || deriveKitsFromCrest(club);
    for (const hex of [k1, k2].flatMap(k => [...k.c, ...k.sh, k.sl, k.col])) {
      if (hex && !palette.has(hex)) found.add(hex);
      if (found.size === MAX_EXTRA_COLORS) return [...found];
    }
  }
  return [...found];
}

function renderControls(club, kit) {
  const parts = Object.entries(PARTS).filter(([, p]) => p.get(kit));
  if (!parts.some(([id]) => id === view.part)) view.part = 'c0';
  const current = PARTS[view.part].get(kit);
  const colorButton = (hex, label) => `<button type="button" class="kit-swatch ${hex === current ? 'selected' : ''}" style="background:${hex}" data-kit-color="${hex}" data-kit-key="color-${hex}" aria-label="${label}" title="${label}" aria-pressed="${hex === current}"></button>`;
  const extra = getExtraColors(club);
  return `
    <div class="kit-label">Desenho: <strong>${getKitDesign(kit.d).label}</strong></div>
    <div class="kit-designs">
      ${KIT_DESIGNS.map(d => {
        const sample = normalizeKit({ ...kit, d: d.id, c: [...kit.c, ...[kit.sh[0], kit.col, ...KIT_COLORS.map(c => c.hex)].filter(hex => hex && !kit.c.includes(hex))].slice(0, d.max === 3 && d.min === 2 && kit.c.length < 3 ? 2 : d.max) });
        return `<button type="button" class="kit-design ${d.id === kit.d ? 'selected' : ''}" data-kit-design="${d.id}" data-kit-key="design-${d.id}" aria-pressed="${d.id === kit.d}">${renderShirtSvg(sample, TILE_SIZE)}<span>${d.label}</span></button>`;
      }).join('')}
    </div>
    <div class="kit-options">
      ${getOptionGroups(kit).map(g => `
        <div class="kit-option" role="group" aria-label="${g.label}"><div class="kit-label">${g.label}</div><div class="kit-segments">
          ${g.items.map(([value, label]) => `<button type="button" class="${g.value === value ? 'selected' : ''}" data-kit-option="${g.id}" data-kit-value="${value}" data-kit-key="opt-${g.id}-${value}" aria-pressed="${g.value === value}">${label}</button>`).join('')}
        </div></div>`).join('')}
    </div>
    <div class="kit-label">Cores: escolha a parte</div>
    <div class="kit-parts">
      ${parts.map(([id, p]) => `<button type="button" class="kit-part ${id === view.part ? 'selected' : ''}" data-kit-part="${id}" data-kit-key="part-${id}" aria-pressed="${id === view.part}">${swatch(p.get(kit))}${p.label}</button>`).join('')}
    </div>
    <div class="kit-palette">
      ${KIT_COLORS.map(c => colorButton(c.hex, c.label)).join('')}
      <label class="btn btn-xs kit-other-color">${swatch(current)} Outra cor<input type="color" id="kitOtherColor" value="${current}" data-kit-key="other" /></label>
    </div>
    ${extra.length > 0 ? `<div class="kit-label">Cores de outros times</div><div class="kit-palette">${extra.map(hex => colorButton(hex, hex)).join('')}</div>` : ''}`;
}

function renderActions(club) {
  const others = host.getClubs().filter(c => c.id !== club.id).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  return `
    <label class="kit-copy">Copiar Uniforme 1 de
      <select id="kitCopySelect" data-kit-key="copy"><option value="">escolha um time</option>${others.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}</select>
    </label>
    <button type="button" class="btn btn-xs" data-kit-reset data-kit-key="reset" ${club.kits ? '' : 'disabled'}>${renderIcon('reset', { size: 13 })} Refazer pelo escudo</button>
    <span class="kit-origin">${club.kits ? 'Camisas editadas' : 'Camisas tiradas do escudo'}</span>`;
}

/** Redesenha o editor; sem mudança no clube nem na seleção, não faz nada. */
export function renderKitEditor() {
  const el = root();
  const club = host?.getClub();
  if (!el || !club) return;
  if (club.id !== view.clubId) Object.assign(view, { clubId: club.id, slot: 'k1', part: 'c0', spareColors: [] });
  const key = JSON.stringify([club.id, club.kits, club.crest, view.slot, view.part, host.getClubs().length]);
  if (key === view.renderedKey) return;

  const kits = getClubKits(club);
  const focusKey = el.contains(document.activeElement) ? document.activeElement.dataset.kitKey : null;
  el.innerHTML = `
    <div class="kit-previews" id="kitPreviews">${renderPreviews(kits)}</div>
    <div class="kit-controls">${renderControls(club, kits[view.slot])}</div>
    <div class="kit-actions">${renderActions(club)}</div>`;
  view.renderedKey = JSON.stringify([club.id, club.kits, club.crest, view.slot, view.part, host.getClubs().length]);
  if (focusKey) el.querySelector(`[data-kit-key="${focusKey}"]`)?.focus({ preventScroll: true });
}

/* ==========================================================================
   EVENTOS
   ========================================================================== */
function handleClick(e) {
  const btn = e.target.closest('button');
  if (!btn) return;
  const { kitSlot, kitKeeper, kitDesign, kitOption, kitValue, kitPart, kitColor } = btn.dataset;
  if (kitSlot) {
    Object.assign(view, { slot: kitSlot, part: 'c0', spareColors: [] });
    renderKitEditor();
  } else if (kitPart) {
    view.part = kitPart;
    renderKitEditor();
  } else if (kitKeeper) {
    updateKit((_, kits) => { kits.gk = kitKeeper; });
  } else if (kitDesign) {
    const { min, max } = getKitDesign(kitDesign);
    updateKit(kit => {
      setColorCount(kit, Math.max(min, Math.min(max, kit.c.length)));
      kit.d = kitDesign;
    });
  } else if (kitOption) {
    updateKit(kit => OPTION_SETTERS[kitOption](kit, kitValue));
  } else if (kitColor) {
    updateKit(kit => PARTS[view.part].set(kit, kitColor));
  } else if (btn.hasAttribute('data-kit-reset')) {
    delete host.getClub().kits;
    Object.assign(view, { part: 'c0', spareColors: [] });
    host.onChange();
  } else {
    return;
  }
  host.onClick();
}

function handleInput(e) {
  if (e.target.id !== 'kitOtherColor') return;
  // Enquanto o seletor de cor está aberto, atualiza só as camisas: refazer o editor fecharia o seletor
  const club = host.getClub();
  const hex = normalizeHex(e.target.value);
  const kits = structuredClone(getClubKits(club));
  PARTS[view.part].set(kits[view.slot], hex);
  document.getElementById('kitPreviews').innerHTML = renderPreviews(kits);
}

function handleChange(e) {
  if (e.target.id === 'kitOtherColor') {
    const hex = normalizeHex(e.target.value);
    updateKit(kit => PARTS[view.part].set(kit, hex));
  } else if (e.target.id === 'kitCopySelect' && e.target.value !== '') {
    const source = host.getClubs().find(c => c.id === Number(e.target.value));
    if (!source) return;
    updateKit((_, kits) => { kits[view.slot] = structuredClone(getClubKits(source).k1); });
    host.onClick();
  }
}

export function initKitEditor(options) {
  host = options;
  const el = root();
  el?.addEventListener('click', handleClick);
  el?.addEventListener('input', handleInput);
  el?.addEventListener('change', handleChange);
}
