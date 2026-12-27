/* ==========================================================================
   EDITOR DE CAMISAS DA OFICINA
   Mostra sempre Uniforme 1, Uniforme 2 e goleiro. Abaixo, uma seção por peça
   (camisa, gola, mangas e calção); as cores de cada parte abrem embaixo dela, uma por vez.
   As regras ficam em js/kits.js.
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

const TILE_SIZE = 60;
const PREVIEW_SIZE = 116; // camisa e calção na mesma escala

// Partes que recebem cor: leitura e gravação no uniforme
const PARTS = {
  c0: { get: k => k.c[0], set: (k, hex) => { k.c[0] = hex; } },
  c1: { get: k => k.c[1], set: (k, hex) => { k.c[1] = hex; } },
  c2: { get: k => k.c[2], set: (k, hex) => { k.c[2] = hex; } },
  sl: { get: k => k.sl, set: (k, hex) => { k.sl = hex; } },
  col: { get: k => k.col, set: (k, hex) => { k.col = hex; } },
  sh0: { get: k => k.sh[0], set: (k, hex) => { k.sh[0] = hex; } },
  sh1: { get: k => k.sh[1], set: (k, hex) => { k.sh[1] = hex; } }
};

// Nome de cada cor da camisa, conforme o desenho
const COLOR_LABELS = {
  s: ['Cor'],
  v: ['Listra 1', 'Listra 2', 'Listra 3'],
  h: ['Listra 1', 'Listra 2', 'Listra 3'],
  hb: ['Fundo', 'Faixa de cima', 'Faixa de baixo'],
  vb: ['Fundo', 'Faixa'],
  db: ['Fundo', 'Faixa'],
  d2: ['Fundo', 'Faixa 1', 'Faixa 2'],
  sp: ['Lado esquerdo', 'Lado direito'],
  hh: ['Parte de cima', 'Parte de baixo'],
  ck: ['Quadrado 1', 'Quadrado 2']
};

function getColorLabel(kit, index) {
  if (index === 2 && kit.fil) return 'Filete';
  if (index === 1 && kit.d === 'hb' && kit.c.length < 3) return 'Faixas';
  return COLOR_LABELS[kit.d][index];
}

const view = { slot: 'k1', openPart: null, clubId: null, renderedKey: '', spareColors: [] };
let host = null; // { getClub, getClubs, onChange }

const root = () => document.getElementById('kitEditor');

/** As mangas estão com a cor da gola e o jogador não está escolhendo outra. */
const isSleeveLikeCollar = kit => Boolean(kit.sl) && kit.sl === kit.col && view.openPart !== 'sl';

/** Pinta uma parte. Mangas marcadas como "Igual à gola" acompanham a cor dela. */
function setPartColor(kit, part, hex) {
  const isLinked = part === 'col' && isSleeveLikeCollar(kit);
  PARTS[part].set(kit, hex);
  if (isLinked) kit.sl = hex;
}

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
   OPÇÕES DE CADA PEÇA
   ========================================================================== */
function setColorCount(kit, count) {
  view.spareColors = [...kit.c, ...view.spareColors.slice(kit.c.length)];
  while (kit.c.length < count) kit.c.push(view.spareColors[kit.c.length] || getSpareColor(kit));
  kit.c.length = count;
}

/** Ajustes que só existem em alguns desenhos. */
function getDesignOptions(kit) {
  const design = getKitDesign(kit.d);
  const options = [];
  if (isStripedDesign(kit.d)) {
    options.push({ id: 'w', label: 'Espessura', value: kit.w, items: [['f', 'Fina'], ['m', 'Média'], ['l', 'Larga']] });
    options.push({ id: 'third', label: 'Terceira cor', value: kit.c.length < 3 ? 'no' : kit.fil ? 'fil' : 'yes', items: [['no', 'Sem'], ['yes', 'Listra'], ['fil', 'Filete']] });
  } else if (design.max > design.min) {
    options.push({ id: 'third', label: 'Cor das faixas', value: kit.c.length < 3 ? 'no' : 'yes', items: [['no', 'Iguais'], ['yes', 'Uma de cada']] });
  }
  if (isDiagonalDesign(kit.d)) {
    options.push({ id: 'dir', label: 'Desce para', value: kit.dir, items: [['l', 'Esquerda'], ['r', 'Direita']] });
  }
  return options;
}

const OPTION_SETTERS = {
  w: (kit, value) => { kit.w = value; },
  dir: (kit, value) => { kit.dir = value; },
  neck: (kit, value) => { kit.neck = value; },
  third: (kit, value) => {
    setColorCount(kit, value === 'no' ? 2 : 3);
    kit.fil = value === 'fil';
    view.openPart = value === 'no' ? null : 'c2';
  },
  sl: (kit, value) => {
    if (value === 'collar') kit.sl = kit.col;
    else kit.sl = value === 'yes' ? kit.sl || kit.c[1] || kit.sh[0] : null;
    view.openPart = value === 'yes' ? 'sl' : null;
  },
  col: (kit, value) => {
    kit.col = value === 'yes' ? kit.col || kit.c[1] || kit.sh[0] : null;
    view.openPart = value === 'yes' ? 'col' : null;
  },
  sh: (kit, value) => {
    kit.sh = value === 'yes' ? [kit.sh[0], kit.sh[1] || kit.c.find(hex => hex !== kit.sh[0]) || getSpareColor({ c: kit.sh })] : [kit.sh[0]];
    view.openPart = value === 'yes' ? 'sh1' : null;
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

/** Cores já usadas nos dois uniformes e no escudo do clube, sem repetir. */
function getClubColors(club) {
  const uniforms = [getClubKits(club), deriveKitsFromCrest(club)].flatMap(kits => [kits.k1, kits.k2]);
  return [...new Set(uniforms.flatMap(k => [...k.c, k.col, k.sl, ...k.sh]).filter(Boolean))];
}

const getColorName = hex => KIT_COLORS.find(c => c.hex === hex)?.label || 'Personalizada';

function renderSegments({ id, label, value, items }) {
  return `<div class="kit-segments" role="group" aria-label="${label}">${items.map(([key, text, disabledHint]) => `<button type="button" class="${value === key ? 'selected' : ''}" data-kit-option="${id}" data-kit-value="${key}" data-kit-key="opt-${id}-${key}" aria-pressed="${value === key}" ${disabledHint ? `disabled title="${disabledHint}"` : ''}>${text}</button>`).join('')}</div>`;
}

const renderField = (label, content) => `<div class="kit-field"><span class="kit-field-label">${label}</span><div class="kit-field-body">${content}</div></div>`;

const renderOption = option => renderField(option.label, renderSegments(option));

/** Botão com a cor atual; aberto, mostra a paleta logo abaixo. */
function renderColorPicker(club, kit, part, label) {
  const current = PARTS[part].get(kit);
  const isOpen = view.openPart === part;
  const colorButton = (hex, name, group) => `<button type="button" class="kit-swatch ${hex === current ? 'selected' : ''}" style="background:${hex}" data-kit-color="${hex}" data-kit-key="${group}-${hex}" aria-label="${name}" title="${name}" aria-pressed="${hex === current}"></button>`;
  const panel = isOpen ? `
    <div class="kit-color-panel" role="group" aria-label="${label}">
      <span class="kit-panel-label">Cores deste clube</span>
      <div class="kit-palette" id="kitClubColors">${getClubColors(club).map(hex => colorButton(hex, getColorName(hex), 'club')).join('')}</div>
      <span class="kit-panel-label">Todas as cores</span>
      <div class="kit-palette" id="kitAllColors">
        ${KIT_COLORS.map(c => colorButton(c.hex, c.label, 'color')).join('')}
        <label class="btn btn-xs kit-other-color">${swatch(current)} Mais cores<input type="color" id="kitOtherColor" value="${current}" data-kit-key="other" /></label>
      </div>
    </div>` : '';
  return `<button type="button" class="kit-part ${isOpen ? 'open' : ''}" data-kit-part="${part}" data-kit-key="part-${part}" aria-expanded="${isOpen}" aria-label="${label}: ${getColorName(current)}">${swatch(current)}${getColorName(current)}</button>${panel}`;
}

const renderSection = (title, fields) => `<section class="kit-section"><h4>${title}</h4><div class="kit-fields">${fields.join('')}</div></section>`;

function renderControls(club, kit) {
  if (view.openPart && !PARTS[view.openPart].get(kit)) view.openPart = null;
  const color = (part, label, name = label) => renderField(label, renderColorPicker(club, kit, part, name));
  // Opção de cor própria: ao escolher "Outra cor", o botão da cor aparece ao lado
  const optionalColor = (option, part, name) => renderField(option.label, `${renderSegments(option)}${option.value === 'yes' ? renderColorPicker(club, kit, part, name) : ''}`);

  const designs = `<div class="kit-designs">
      ${KIT_DESIGNS.map(d => {
        const sample = normalizeKit({ ...kit, d: d.id, c: [...kit.c, ...[kit.sh[0], kit.col, ...KIT_COLORS.map(c => c.hex)].filter(hex => hex && !kit.c.includes(hex))].slice(0, d.max === 3 && d.min === 2 && kit.c.length < 3 ? 2 : d.max) });
        return `<button type="button" class="kit-design ${d.id === kit.d ? 'selected' : ''}" data-kit-design="${d.id}" data-kit-key="design-${d.id}" aria-pressed="${d.id === kit.d}">${renderShirtSvg(sample, TILE_SIZE)}<span>${d.label}</span></button>`;
      }).join('')}
    </div>`;
  const collarColor = { id: 'col', label: 'Cor', value: kit.col ? 'yes' : 'no', items: [['no', 'Igual à camisa'], ['yes', 'Outra cor']] };
  const sleeveColor = {
    id: 'sl',
    label: 'Cor',
    value: !kit.sl ? 'no' : isSleeveLikeCollar(kit) ? 'collar' : 'yes',
    items: [['no', 'Igual à camisa'], ['collar', 'Igual à gola', kit.col ? '' : 'Escolha antes uma cor para a gola'], ['yes', 'Outra cor']]
  };
  const shortsModel = { id: 'sh', label: 'Modelo', value: kit.sh.length > 1 ? 'yes' : 'no', items: [['no', 'Cor única'], ['yes', 'Faixa lateral']] };

  return [
    renderSection('Camisa', [designs, ...getDesignOptions(kit).map(renderOption), ...kit.c.map((_, i) => color(`c${i}`, getColorLabel(kit, i)))]),
    renderSection('Gola', [
      renderOption({ id: 'neck', label: 'Formato', value: kit.neck, items: [['r', 'Redonda'], ['v', 'Em V']] }),
      optionalColor(collarColor, 'col', 'Cor da gola')
    ]),
    renderSection('Mangas', [optionalColor(sleeveColor, 'sl', 'Cor das mangas')]),
    renderSection('Calção', [renderOption(shortsModel), color('sh0', 'Cor', 'Cor do calção'), ...(kit.sh.length > 1 ? [color('sh1', 'Faixa', 'Cor da faixa do calção')] : [])])
  ].join('');
}

function renderActions(club) {
  const others = host.getClubs().filter(c => c.id !== club.id).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  return `
    <label class="kit-copy">Copiar o Uniforme 1 de outro time:
      <select id="kitCopySelect" data-kit-key="copy"><option value="">escolha o time</option>${others.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}</select>
    </label>
    <button type="button" class="btn btn-xs" data-kit-reset data-kit-key="reset" ${club.kits ? '' : 'disabled'}>${renderIcon('reset', { size: 13 })} Refazer pelo escudo</button>
    <span class="kit-origin">${club.kits ? 'Camisas próprias' : 'Camisas tiradas do escudo'}</span>`;
}

/** Redesenha o editor; sem mudança no clube nem na seleção, não faz nada. */
export function renderKitEditor() {
  const el = root();
  const club = host?.getClub();
  if (!el || !club) return;
  if (club.id !== view.clubId) Object.assign(view, { clubId: club.id, slot: 'k1', openPart: null, spareColors: [] });
  const key = JSON.stringify([club.id, club.kits, club.crest, view.slot, view.openPart, host.getClubs().length]);
  if (key === view.renderedKey) return;

  const kits = getClubKits(club);
  const focusKey = el.contains(document.activeElement) ? document.activeElement.dataset.kitKey : null;
  el.innerHTML = `
    <div class="kit-previews" id="kitPreviews">${renderPreviews(kits)}</div>
    <div class="kit-editing">Editando: <strong>${view.slot === 'k1' ? 'Uniforme 1' : 'Uniforme 2'}</strong></div>
    <div class="kit-controls">${renderControls(club, kits[view.slot])}</div>
    <div class="kit-actions">${renderActions(club)}</div>`;
  view.renderedKey = JSON.stringify([club.id, club.kits, club.crest, view.slot, view.openPart, host.getClubs().length]);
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
    Object.assign(view, { slot: kitSlot, openPart: null, spareColors: [] });
    renderKitEditor();
  } else if (kitPart) {
    view.openPart = view.openPart === kitPart ? null : kitPart;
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
    updateKit(kit => setPartColor(kit, view.openPart, kitColor));
  } else if (btn.hasAttribute('data-kit-reset')) {
    delete host.getClub().kits;
    Object.assign(view, { openPart: null, spareColors: [] });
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
  setPartColor(kits[view.slot], view.openPart, hex);
  document.getElementById('kitPreviews').innerHTML = renderPreviews(kits);
}

function handleChange(e) {
  if (e.target.id === 'kitOtherColor') {
    const hex = normalizeHex(e.target.value);
    updateKit(kit => setPartColor(kit, view.openPart, hex));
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
