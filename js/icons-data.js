/* ==========================================================================
   AGREGADOR DE SPRITES PIXEL-ART 24x24 HI-BIT SNES (75 ÍCONES — ZERO DOM)
   Une js/icons-data-a.js (47 ícones) e js/icons-data-b.js (28 ícones).
   ========================================================================== */

import { ICON_SPRITES_A } from './icons-data-a.js';
import { ICON_SPRITES_B } from './icons-data-b.js';

export const ICON_GRID_SIZE = 24;

export const ICON_GROUPS = [
  {
    id: 'trophies',
    label: 'Troféus & Conquistas',
    keys: ['trophy-a', 'trophy-b', 'trophy-c', 'trophy-d', 'trophy-cup', 'trophy-supercup', 'star-full', 'star-empty']
  },
  {
    id: 'nav',
    label: 'Navegação & Abas',
    keys: ['home', 'stadium', 'table', 'bracket', 'chart', 'ranking', 'history', 'studio']
  },
  {
    id: 'controls',
    label: 'Ações & Preferências',
    keys: ['play', 'live', 'fast-forward', 'pause', 'speed', 'settings', 'manual', 'sound-on', 'sound-off', 'sun', 'moon']
  },
  {
    id: 'match',
    label: 'Partida, Táticas & Lances',
    keys: [
      'tactic-retranca', 'tactic-contra', 'tactic-equilibrado', 'tactic-ofensivo', 'tactic-allout',
      'goal', 'whistle', 'card-yellow', 'card-red', 'penalty', 'warning', 'glove', 'woodwork',
      'chance', 'clipboard', 'bulb', 'clock', 'flag', 'megaphone', 'spark'
    ]
  },
  {
    id: 'media',
    label: 'Emissoras, Jornal & Busca',
    keys: ['tv', 'laptop', 'radio', 'newspaper', 'search', 'backup']
  },
  {
    id: 'career',
    label: 'Modo Carreira (Diretoria)',
    keys: ['briefcase', 'coin', 'card', 'contract', 'upgrade', 'morale', 'handshake']
  },
  {
    id: 'utils',
    label: 'Utilidades & Oficina',
    keys: ['save', 'upload', 'download', 'svg-file', 'shield', 'font', 'crt', 'reset', 'trash', 'dice', 'plus', 'copy', 'check', 'swap', 'info']
  }
];

export const ICON_SPRITES = {
  ...ICON_SPRITES_A,
  ...ICON_SPRITES_B
};