/* ==========================================================================
   PREFERÊNCIAS VISUAIS, ÁUDIO & TRANSMISSÃO (golmanager_prefs_v1)
   Padrão oficial: Dia de Jogo (Claro) + Híbrida SNES + Escudos Retrô 16-bit
   + Visor Pixel-Art ligado (Sprint 7).
   Armazenadas separadamente do save do campeonato (zero impacto no saveVersion).
   ========================================================================== */

import { BROADCAST_LEVELS, MODERN_TV_LEVEL } from './broadcast.js';

export const PREFS_STORAGE_KEY = 'golmanager_prefs_v1';
export const LEGACY_COMMENTATOR_KEY = 'golmanager_commentator_style_v1';

export const FONT_MODES = {
  hybrid: {
    id: 'hybrid',
    name: 'Híbrida SNES',
    desc: 'Logo, títulos e placares em 16-bit com tabelas e textos nítidos (padrão).'
  },
  pixel: {
    id: 'pixel',
    name: '100% Pixel',
    desc: 'Estética arcade retrô completa em toda a interface (com proteção em tabelas).'
  },
  clean: {
    id: 'clean',
    name: 'Moderna Limpa',
    desc: 'Tipografia moderna de alta densidade mantendo o visual de estádio.'
  }
};

export const CREST_STYLES = {
  retro: {
    id: 'retro',
    name: 'Retrô 16-bit',
    desc: 'Paleta quantizada em degraus 16-bit com sombra sólida arcade (padrão).'
  },
  pixel: {
    id: 'pixel',
    name: 'Pixel 16-bit',
    desc: 'Pixels de verdade, luz e sombra em três tons e sigla em letra pixelada.'
  },
  chunky: {
    id: 'chunky',
    name: 'Pixel Grosso',
    desc: 'Como o Pixel 16-bit, com pixels maiores nos escudos de destaque.'
  },
  relief: {
    id: 'relief',
    name: 'Relevo Arcade',
    desc: 'Desenho liso com contorno escuro, luz e sombra marcadas.'
  },
  crisp: {
    id: 'crisp',
    name: 'Nítido (Vetorial)',
    desc: 'Renderização SVG cristalina sem filtro retrô.'
  }
};

export const DEFAULT_PREFS = {
  theme: 'light',
  fontMode: 'hybrid',
  crestStyle: 'retro',
  scanlines: false,
  skipIntro: false,
  soundEnabled: true,
  uiClicksEnabled: true,
  crowdSound: true,
  commentatorStyle: 'classico',
  tvLevel: MODERN_TV_LEVEL
};

let currentPrefs = null;

export function sanitizePrefs(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};

  let fallbackCommentator = DEFAULT_PREFS.commentatorStyle;
  try {
    const legacyStyle = localStorage.getItem(LEGACY_COMMENTATOR_KEY);
    if (legacyStyle === 'classico' || legacyStyle === 'debochado' || legacyStyle === 'radio') {
      fallbackCommentator = legacyStyle;
    }
  } catch (e) {
    // Ignora bloqueios de localStorage
  }

  const theme = src.theme === 'dark' ? 'dark' : src.theme === 'light' ? 'light' : DEFAULT_PREFS.theme;
  const fontMode = FONT_MODES[src.fontMode] ? src.fontMode : DEFAULT_PREFS.fontMode;
  const crestStyle = CREST_STYLES[src.crestStyle] ? src.crestStyle : DEFAULT_PREFS.crestStyle;
  const scanlines = src.scanlines !== undefined ? Boolean(src.scanlines) : DEFAULT_PREFS.scanlines;
  const skipIntro = src.skipIntro !== undefined ? Boolean(src.skipIntro) : DEFAULT_PREFS.skipIntro;
  const soundEnabled = src.soundEnabled !== undefined ? Boolean(src.soundEnabled) : DEFAULT_PREFS.soundEnabled;
  const uiClicksEnabled = src.uiClicksEnabled !== undefined ? Boolean(src.uiClicksEnabled) : DEFAULT_PREFS.uiClicksEnabled;
  const crowdSound = src.crowdSound !== undefined ? Boolean(src.crowdSound) : DEFAULT_PREFS.crowdSound;
  const commentatorStyle =
    src.commentatorStyle === 'classico' || src.commentatorStyle === 'debochado' || src.commentatorStyle === 'radio'
      ? src.commentatorStyle
      : fallbackCommentator;
  // Os botões de preferência mandam texto
  const tvLevel = Object.keys(BROADCAST_LEVELS).includes(String(src.tvLevel)) ? Number(src.tvLevel) : DEFAULT_PREFS.tvLevel;

  return {
    theme,
    fontMode,
    crestStyle,
    scanlines,
    skipIntro,
    soundEnabled,
    uiClicksEnabled,
    crowdSound,
    commentatorStyle,
    tvLevel
  };
}

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    currentPrefs = sanitizePrefs(raw ? JSON.parse(raw) : null);
  } catch (e) {
    currentPrefs = sanitizePrefs(null);
  }
  return { ...currentPrefs };
}

export function getPrefs() {
  if (!currentPrefs) {
    return loadPrefs();
  }
  return { ...currentPrefs };
}

export function savePrefs(nextPrefs) {
  currentPrefs = sanitizePrefs(nextPrefs);
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(currentPrefs));
    localStorage.setItem(LEGACY_COMMENTATOR_KEY, currentPrefs.commentatorStyle);
  } catch (e) {
    // Ignora bloqueios ou quota de storage
  }
  return { ...currentPrefs };
}

export function applyPrefsToDocument(prefs = getPrefs()) {
  const root = document.documentElement;
  if (!root) return;
  root.setAttribute('data-theme', prefs.theme);
  root.setAttribute('data-font', prefs.fontMode);
  // Os filtros CSS só conhecem retro/crisp. Os outros estilos são desenhados em
  // js/crests.js e mantêm "retro" aqui para o SVG próprio continuar como sempre foi.
  root.setAttribute('data-crest-style', prefs.crestStyle === 'crisp' ? 'crisp' : 'retro');
  root.setAttribute('data-scanlines', prefs.scanlines ? 'on' : 'off');
}

export function updatePref(key, value) {
  const next = { ...getPrefs(), [key]: value };
  const saved = savePrefs(next);
  applyPrefsToDocument(saved);
  return saved;
}

export function resetPrefsToDefault() {
  const saved = savePrefs({ ...DEFAULT_PREFS });
  applyPrefsToDocument(saved);
  return saved;
}