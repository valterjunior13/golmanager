/* ==========================================================================
   MOTOR DE RENDERIZAÇÃO DE ÍCONES VETORIAIS 100x100 COM HALO (ZERO DOM)
   Sprint 10 (v1.2.4): Catálogo completo de 75 ícones em viewBox 0 0 100 100
   com cel-shading em camadas sólidas, zero IDs internos e camada opcional de
   halo (.gm-icon-halo) ativada via CSS no tema escuro e em botões coloridos.
   ========================================================================== */

import { ICON_GRID_SIZE, ICON_GROUPS, ICON_SPRITES } from './icons-data.js';

export { ICON_GRID_SIZE, ICON_GROUPS };

const ICON_ALIASES = {
  star: 'star-full',
  tactic_counter: 'tactic-contra'
};

export const ICON_KEYS = Object.keys(ICON_SPRITES);

export const TROPHY_ICON_MAP = {
  serieA: 'trophy-a',
  serieB: 'trophy-b',
  serieC: 'trophy-c',
  serieD: 'trophy-d',
  cup: 'trophy-cup',
  supercup: 'trophy-supercup'
};

export const TACTIC_ICON_MAP = {
  retranca: 'tactic-retranca',
  contra_ataque: 'tactic-contra',
  equilibrado: 'tactic-equilibrado',
  ofensivo: 'tactic-ofensivo',
  tudo_ou_nada: 'tactic-allout'
};

export const CHANNEL_ICON_MAP = {
  classico: 'tv',
  debochado: 'laptop',
  radio: 'radio'
};

const LEGACY_EMOJI_MAP = [
  ['🥇', 'trophy-a'],
  ['🥈', 'trophy-b'],
  ['🥉', 'trophy-c'],
  ['📈', 'trophy-d'],
  ['🏅', 'trophy-cup'],
  ['🏆', 'trophy-supercup'],
  ['⚽', 'goal'],
  ['⚡', 'tactic-contra'],
  ['🔥', 'tactic-allout'],
  ['🛡️', 'tactic-retranca'],
  ['⚖️', 'tactic-equilibrado'],
  ['⚔️', 'tactic-ofensivo'],
  ['📰', 'newspaper'],
  ['📺', 'tv'],
  ['🎙️', 'laptop'],
  ['📻', 'radio'],
  ['🎯', 'penalty'],
  ['🤯', 'spark'],
  ['⏳', 'clock'],
  ['⏱️', 'clock'],
  ['🏁', 'flag'],
  ['🟨', 'card-yellow'],
  ['🟥', 'card-red'],
  ['🥅', 'woodwork'],
  ['🧤', 'glove'],
  ['💨', 'chance'],
  ['📋', 'clipboard'],
  ['💡', 'bulb'],
  ['📢', 'megaphone'],
  ['⚠️', 'warning'],
  ['⭐', 'star-full'],
  ['🏟️', 'stadium'],
  ['📊', 'table'],
  ['📜', 'history'],
  ['🎨', 'studio'],
  ['📖', 'manual'],
  ['⚙️', 'settings'],
  ['🏠', 'home'],
  ['💾', 'save'],
  ['🔍', 'search'],
  ['🧩', 'svg-file'],
  ['✅', 'check'],
  ['💼', 'briefcase'],
  ['💰', 'coin'],
  ['🃏', 'card']
];

const compiledIconCache = new Map();

function getCompiledIconMarkup(key) {
  let markup = compiledIconCache.get(key);
  if (markup === undefined) {
    const entry = ICON_SPRITES[key] || ICON_SPRITES.info;
    const halo = entry.halo ? `<g class="gm-icon-halo">${entry.halo}</g>` : '';
    markup = `${halo}${entry.body || ''}`;
    compiledIconCache.set(key, markup);
  }
  return markup;
}

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renderiza um ícone vetorial SVG 100x100 sem IDs internos.
 */
export function renderIcon(name, options = {}) {
  const resolved = ICON_ALIASES[name] || name;
  const key = ICON_SPRITES[resolved] ? resolved : 'info';
  const size = Number(options.size) || 16;
  const cls = options.className ? `gm-icon ${options.className}` : 'gm-icon';
  const titleAttr = options.title
    ? ` role="img" aria-label="${escapeAttr(options.title)}"`
    : ' aria-hidden="true"';

  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 ${ICON_GRID_SIZE} ${ICON_GRID_SIZE}" focusable="false"${titleAttr}>${getCompiledIconMarkup(key)}</svg>`;
}

export function renderTrophyIcon(trophyKey, size = 16, options = {}) {
  const iconName = TROPHY_ICON_MAP[trophyKey] || 'trophy-a';
  return renderIcon(iconName, { ...options, size });
}

export function renderTrophyRepeat(trophyKey, count, size = 15, maxVisual = 18) {
  if (!count || count <= 0) return '';
  const visible = Math.min(count, maxVisual);
  const svg = renderTrophyIcon(trophyKey, size);
  let out = '';
  for (let i = 0; i < visible; i++) out += svg;
  if (count > maxVisual) {
    out += `<span class="trophy-overflow-count">+${count - maxVisual}</span>`;
  }
  return out;
}

export function renderStars(filled, total = 5, size = 14) {
  const safeFilled = Math.max(0, Math.min(total, Number(filled) || 0));
  let html = '<span class="gm-stars-row">';
  for (let i = 0; i < total; i++) {
    html += renderIcon(i < safeFilled ? 'star-full' : 'star-empty', { size });
  }
  html += '</span>';
  return html;
}

/**
 * Escapa texto puro e substitui emojis legados (ex.: manchetes antigas do motor/save)
 * por ícones vetoriais SVG seguros apenas na camada de renderização.
 */
export function renderTextWithIcons(rawText, size = 14) {
  let html = escapeHtml(rawText);
  for (const [emoji, iconKey] of LEGACY_EMOJI_MAP) {
    if (html.includes(emoji)) {
      html = html.split(emoji).join(renderIcon(iconKey, { size }));
    }
  }
  return html;
}