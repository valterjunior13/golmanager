/* ==========================================================================
   MOTOR DE RENDERIZAÇÃO DE ÍCONES PIXEL-ART 24x24 HI-BIT SNES (ZERO DOM)
   Sprint 10 (v1.2): Migração completa de 16x16 para 24x24 Hi-Bit SNES
   com sombreamento em múltiplos tons, compilação por cor em <path> únicos
   (DOM ultraleve), crispEdges, zero IDs internos e cache em memória.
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

function compileLayersToSvgBody(layers) {
  let out = '';
  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    const color = layer[0];
    const rects = layer[1];
    const opacity = layer[2];
    if (!rects || rects.length === 0) continue;
    let d = '';
    for (let j = 0; j < rects.length; j++) {
      const r = rects[j];
      d += `M${r[0]} ${r[1]}h${r[2]}v${r[3]}h-${r[2]}z`;
    }
    const opAttr = opacity !== undefined ? ` fill-opacity="${opacity}"` : '';
    out += `<path fill="${color}"${opAttr} d="${d}"/>`;
  }
  return out;
}

function getCompiledIconBody(key) {
  let body = compiledIconCache.get(key);
  if (body === undefined) {
    const layers = ICON_SPRITES[key] || ICON_SPRITES.info;
    body = compileLayersToSvgBody(layers);
    compiledIconCache.set(key, body);
  }
  return body;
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
 * Renderiza um ícone pixel-art SVG 24x24 Hi-Bit sem IDs internos.
 */
export function renderIcon(name, options = {}) {
  const resolved = ICON_ALIASES[name] || name;
  const key = ICON_SPRITES[resolved] ? resolved : 'info';
  const size = Number(options.size) || 16;
  const cls = options.className ? `gm-icon ${options.className}` : 'gm-icon';
  const titleAttr = options.title
    ? ` role="img" aria-label="${escapeAttr(options.title)}"`
    : ' aria-hidden="true"';

  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 ${ICON_GRID_SIZE} ${ICON_GRID_SIZE}" shape-rendering="crispEdges" focusable="false"${titleAttr}>${getCompiledIconBody(key)}</svg>`;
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
 * por ícones pixel-art SVG seguros apenas na camada de renderização.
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