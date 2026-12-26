/* ==========================================================================
   AGREGADOR DE ÍCONES VETORIAIS 100x100 COM HALO (75 ÍCONES — ZERO DOM)
   Une js/icons-data-core.js (10), js/icons-data-a1.js (18),
   js/icons-data-a2.js (15), js/icons-data-b1.js (16) e js/icons-data-b2.js (16).
   ========================================================================== */

import { ICON_SPRITES_CORE } from './icons-data-core.js';
import { ICON_SPRITES_A1 } from './icons-data-a1.js';
import { ICON_SPRITES_A2 } from './icons-data-a2.js';
import { ICON_SPRITES_B1 } from './icons-data-b1.js';
import { ICON_SPRITES_B2 } from './icons-data-b2.js';

export const ICON_GRID_SIZE = 100;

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
  ...ICON_SPRITES_CORE,
  ...ICON_SPRITES_A1,
  ...ICON_SPRITES_A2,
  ...ICON_SPRITES_B1,
  ...ICON_SPRITES_B2
};