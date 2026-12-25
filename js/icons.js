/* ==========================================================================
   CATÁLOGO NATIVO DE ÍCONES PIXEL-ART 16x16 (ZERO DEPENDÊNCIA DE DOM)
   Sprint 6.5 (v0.8.5): Identidade uniforme entre Windows, Mac, Android e iOS.
   Sprint 8 (v1.0): +7 ícones do Modo Carreira (Diretoria, Caixa, Cartas,
   Contrato, Upgrade, Moral e Mercado). Todos em 16x16, crispEdges e 0 IDs.
   ========================================================================== */

const INK = '#0f172a';

function buildLeagueTrophyBody({ main, hi, mid, shade }) {
  return `
    <rect x="4" y="2" width="8" height="1" fill="${INK}"/>
    <rect x="1" y="3" width="3" height="1" fill="${INK}"/>
    <rect x="12" y="3" width="3" height="1" fill="${INK}"/>
    <rect x="1" y="4" width="1" height="3" fill="${INK}"/>
    <rect x="14" y="4" width="1" height="3" fill="${INK}"/>
    <rect x="2" y="7" width="2" height="1" fill="${INK}"/>
    <rect x="12" y="7" width="2" height="1" fill="${INK}"/>
    <rect x="3" y="3" width="1" height="6" fill="${INK}"/>
    <rect x="12" y="3" width="1" height="6" fill="${INK}"/>
    <rect x="4" y="9" width="2" height="1" fill="${INK}"/>
    <rect x="10" y="9" width="2" height="1" fill="${INK}"/>
    <rect x="6" y="10" width="1" height="2" fill="${INK}"/>
    <rect x="9" y="10" width="1" height="2" fill="${INK}"/>
    <rect x="5" y="12" width="1" height="1" fill="${INK}"/>
    <rect x="10" y="12" width="1" height="1" fill="${INK}"/>
    <rect x="4" y="13" width="1" height="2" fill="${INK}"/>
    <rect x="11" y="13" width="1" height="2" fill="${INK}"/>
    <rect x="4" y="15" width="8" height="1" fill="${INK}"/>
    <rect x="2" y="4" width="1" height="3" fill="${mid}"/>
    <rect x="13" y="4" width="1" height="3" fill="${mid}"/>
    <rect x="4" y="3" width="8" height="1" fill="${hi}"/>
    <rect x="4" y="4" width="2" height="4" fill="${hi}"/>
    <rect x="6" y="4" width="4" height="5" fill="${main}"/>
    <rect x="10" y="4" width="2" height="5" fill="${shade}"/>
    <rect x="4" y="8" width="2" height="1" fill="${main}"/>
    <rect x="6" y="9" width="4" height="1" fill="${mid}"/>
    <rect x="7" y="10" width="2" height="2" fill="${main}"/>
    <rect x="6" y="12" width="4" height="1" fill="${mid}"/>
    <rect x="5" y="13" width="6" height="1" fill="${hi}"/>
    <rect x="5" y="14" width="6" height="1" fill="${shade}"/>
  `;
}

const ICONS = {
  /* ------------------------------------------------------------------------
     BLOCO 1 — TROFÉUS & CONQUISTAS
     ------------------------------------------------------------------------ */
  'trophy-a': buildLeagueTrophyBody({
    main: '#facc15',
    hi: '#fef08a',
    mid: '#eab308',
    shade: '#b45309'
  }),

  'trophy-b': buildLeagueTrophyBody({
    main: '#cbd5e1',
    hi: '#f8fafc',
    mid: '#94a3b8',
    shade: '#64748b'
  }),

  'trophy-c': buildLeagueTrophyBody({
    main: '#d97742',
    hi: '#fdba74',
    mid: '#b4532a',
    shade: '#7c2d12'
  }),

  'trophy-d': buildLeagueTrophyBody({
    main: '#475569',
    hi: '#64748b',
    mid: '#334155',
    shade: '#1e293b'
  }),

  // Copa Nacional: taça dourada larga em formato de cálice (porte equivalente à Série A)
  'trophy-cup': `
    <rect x="3" y="3" width="10" height="1" fill="${INK}"/>
    <rect x="1" y="4" width="2" height="1" fill="${INK}"/>
    <rect x="13" y="4" width="2" height="1" fill="${INK}"/>
    <rect x="1" y="5" width="1" height="3" fill="${INK}"/>
    <rect x="14" y="5" width="1" height="3" fill="${INK}"/>
    <rect x="2" y="8" width="2" height="1" fill="${INK}"/>
    <rect x="12" y="8" width="2" height="1" fill="${INK}"/>
    <rect x="3" y="4" width="1" height="4" fill="${INK}"/>
    <rect x="12" y="4" width="1" height="4" fill="${INK}"/>
    <rect x="4" y="9" width="2" height="1" fill="${INK}"/>
    <rect x="10" y="9" width="2" height="1" fill="${INK}"/>
    <rect x="6" y="10" width="1" height="2" fill="${INK}"/>
    <rect x="9" y="10" width="1" height="2" fill="${INK}"/>
    <rect x="4" y="12" width="2" height="1" fill="${INK}"/>
    <rect x="10" y="12" width="2" height="1" fill="${INK}"/>
    <rect x="3" y="13" width="1" height="2" fill="${INK}"/>
    <rect x="12" y="13" width="1" height="2" fill="${INK}"/>
    <rect x="3" y="15" width="10" height="1" fill="${INK}"/>
    <rect x="2" y="5" width="1" height="3" fill="#eab308"/>
    <rect x="13" y="5" width="1" height="3" fill="#b45309"/>
    <rect x="4" y="4" width="8" height="1" fill="#fef08a"/>
    <rect x="4" y="5" width="2" height="3" fill="#fef08a"/>
    <rect x="6" y="5" width="4" height="4" fill="#facc15"/>
    <rect x="10" y="5" width="2" height="3" fill="#d97706"/>
    <rect x="4" y="8" width="8" height="1" fill="#b45309"/>
    <rect x="6" y="9" width="4" height="1" fill="#eab308"/>
    <rect x="7" y="10" width="2" height="2" fill="#facc15"/>
    <rect x="6" y="12" width="4" height="1" fill="#fef08a"/>
    <rect x="4" y="13" width="8" height="1" fill="#facc15"/>
    <rect x="4" y="14" width="8" height="1" fill="#b45309"/>
  `,

  // Supercopa Nacional: taça mais imponente, com coroa/tampa ornamentada e base de madeira
  'trophy-supercup': `
    <rect x="7" y="0" width="2" height="1" fill="${INK}"/>
    <rect x="6" y="1" width="4" height="1" fill="${INK}"/>
    <rect x="5" y="2" width="6" height="1" fill="${INK}"/>
    <rect x="4" y="3" width="8" height="1" fill="${INK}"/>
    <rect x="1" y="4" width="3" height="1" fill="${INK}"/>
    <rect x="12" y="4" width="3" height="1" fill="${INK}"/>
    <rect x="1" y="5" width="1" height="4" fill="${INK}"/>
    <rect x="14" y="5" width="1" height="4" fill="${INK}"/>
    <rect x="2" y="9" width="2" height="1" fill="${INK}"/>
    <rect x="12" y="9" width="2" height="1" fill="${INK}"/>
    <rect x="3" y="4" width="1" height="6" fill="${INK}"/>
    <rect x="12" y="4" width="1" height="6" fill="${INK}"/>
    <rect x="4" y="10" width="2" height="1" fill="${INK}"/>
    <rect x="10" y="10" width="2" height="1" fill="${INK}"/>
    <rect x="5" y="11" width="1" height="1" fill="${INK}"/>
    <rect x="10" y="11" width="1" height="1" fill="${INK}"/>
    <rect x="3" y="12" width="10" height="1" fill="${INK}"/>
    <rect x="3" y="13" width="1" height="2" fill="${INK}"/>
    <rect x="12" y="13" width="1" height="2" fill="${INK}"/>
    <rect x="2" y="15" width="12" height="1" fill="${INK}"/>
    <rect x="7" y="1" width="2" height="1" fill="#fef08a"/>
    <rect x="6" y="2" width="4" height="1" fill="#facc15"/>
    <rect x="5" y="3" width="6" height="1" fill="#d97706"/>
    <rect x="2" y="5" width="1" height="4" fill="#facc15"/>
    <rect x="13" y="5" width="1" height="4" fill="#d97706"/>
    <rect x="4" y="4" width="8" height="1" fill="#fef08a"/>
    <rect x="4" y="5" width="8" height="1" fill="#b45309"/>
    <rect x="4" y="6" width="2" height="3" fill="#fef08a"/>
    <rect x="6" y="6" width="4" height="4" fill="#facc15"/>
    <rect x="10" y="6" width="2" height="3" fill="#d97706"/>
    <rect x="4" y="9" width="2" height="1" fill="#eab308"/>
    <rect x="10" y="9" width="2" height="1" fill="#b45309"/>
    <rect x="6" y="10" width="4" height="1" fill="#eab308"/>
    <rect x="6" y="11" width="4" height="1" fill="#fef08a"/>
    <rect x="4" y="13" width="8" height="2" fill="#5c2d16"/>
    <rect x="6" y="13" width="4" height="1" fill="#facc15"/>
    <rect x="4" y="14" width="8" height="1" fill="#3b1a0c"/>
  `,

  'star-full': `
    <polygon points="8,1 10,5 15,5 11,9 13,14 8,11 3,14 5,9 1,5 6,5" fill="#facc15" stroke="${INK}" stroke-width="1" stroke-linejoin="miter"/>
    <rect x="7" y="4" width="2" height="4" fill="#fef08a"/>
    <rect x="5" y="6" width="2" height="1" fill="#fef08a"/>
    <rect x="9" y="8" width="2" height="2" fill="#d97706"/>
  `,

  'star-empty': `
    <polygon points="8,1 10,5 15,5 11,9 13,14 8,11 3,14 5,9 1,5 6,5" fill="#e2e8f0" fill-opacity="0.22" stroke="#64748b" stroke-width="1.2" stroke-linejoin="miter"/>
  `,

  /* ------------------------------------------------------------------------
     BLOCO 2 — NAVEGAÇÃO & ABAS
     ------------------------------------------------------------------------ */
  home: `
    <polygon points="8,1 15,7 13,7 13,15 3,15 3,7 1,7" fill="${INK}"/>
    <polygon points="8,2 14,7 2,7" fill="#dc2626"/>
    <rect x="6" y="4" width="4" height="2" fill="#ef4444"/>
    <rect x="11" y="2" width="2" height="3" fill="#cbd5e1"/>
    <rect x="4" y="7" width="8" height="7" fill="#fef3c7"/>
    <rect x="5" y="9" width="3" height="5" fill="#92400e"/>
    <rect x="9" y="9" width="2" height="2" fill="#38bdf8"/>
    <rect x="9" y="10" width="2" height="1" fill="#fde047"/>
    <rect x="2" y="14" width="12" height="1" fill="#16a34a"/>
  `,

  stadium: `
    <rect x="2" y="1" width="3" height="2" fill="#f8fafc" stroke="${INK}" stroke-width="0.8"/>
    <rect x="11" y="1" width="3" height="2" fill="#f8fafc" stroke="${INK}" stroke-width="0.8"/>
    <rect x="3" y="3" width="1" height="2" fill="#64748b"/>
    <rect x="12" y="3" width="1" height="2" fill="#64748b"/>
    <rect x="1" y="5" width="14" height="9" fill="${INK}"/>
    <rect x="2" y="6" width="12" height="7" fill="#94a3b8"/>
    <rect x="3" y="7" width="10" height="4" fill="#16a34a"/>
    <rect x="4" y="8" width="8" height="2" fill="#22c55e"/>
    <rect x="7" y="7" width="1" height="4" fill="#f8fafc"/>
    <rect x="3" y="8" width="1" height="2" fill="#f8fafc"/>
    <rect x="12" y="8" width="1" height="2" fill="#f8fafc"/>
    <rect x="2" y="12" width="12" height="1" fill="#64748b"/>
    <rect x="4" y="12" width="2" height="1" fill="#cbd5e1"/>
    <rect x="10" y="12" width="2" height="1" fill="#cbd5e1"/>
  `,

  table: `
    <rect x="1" y="2" width="14" height="12" fill="${INK}"/>
    <rect x="2" y="3" width="12" height="2" fill="#15803d"/>
    <rect x="2" y="5" width="12" height="8" fill="#f8fafc"/>
    <rect x="3" y="6" width="2" height="1" fill="#facc15"/>
    <rect x="6" y="6" width="5" height="1" fill="#475569"/>
    <rect x="12" y="6" width="1" height="1" fill="#16a34a"/>
    <rect x="3" y="8" width="2" height="1" fill="#38bdf8"/>
    <rect x="6" y="8" width="5" height="1" fill="#64748b"/>
    <rect x="12" y="8" width="1" height="1" fill="#16a34a"/>
    <rect x="3" y="10" width="2" height="1" fill="#94a3b8"/>
    <rect x="6" y="10" width="5" height="1" fill="#64748b"/>
    <rect x="12" y="10" width="1" height="1" fill="#f59e0b"/>
    <rect x="3" y="12" width="2" height="1" fill="#ef4444"/>
    <rect x="6" y="12" width="5" height="1" fill="#64748b"/>
    <rect x="12" y="12" width="1" height="1" fill="#ef4444"/>
  `,

  bracket: `
    <rect x="1" y="3" width="3" height="1" fill="#64748b"/>
    <rect x="1" y="7" width="3" height="1" fill="#64748b"/>
    <rect x="3" y="3" width="1" height="5" fill="#64748b"/>
    <rect x="4" y="5" width="2" height="1" fill="#94a3b8"/>
    <rect x="1" y="10" width="3" height="1" fill="#64748b"/>
    <rect x="1" y="13" width="3" height="1" fill="#64748b"/>
    <rect x="3" y="10" width="1" height="4" fill="#64748b"/>
    <rect x="4" y="11" width="2" height="1" fill="#94a3b8"/>
    <rect x="12" y="3" width="3" height="1" fill="#64748b"/>
    <rect x="12" y="7" width="3" height="1" fill="#64748b"/>
    <rect x="12" y="3" width="1" height="5" fill="#64748b"/>
    <rect x="10" y="5" width="2" height="1" fill="#94a3b8"/>
    <rect x="12" y="10" width="3" height="1" fill="#64748b"/>
    <rect x="12" y="13" width="3" height="1" fill="#64748b"/>
    <rect x="12" y="10" width="1" height="4" fill="#64748b"/>
    <rect x="10" y="11" width="2" height="1" fill="#94a3b8"/>
    <rect x="5" y="8" width="6" height="1" fill="#94a3b8"/>
    <rect x="5" y="1" width="6" height="6" fill="${INK}"/>
    <rect x="6" y="2" width="4" height="3" fill="#facc15"/>
    <rect x="6" y="2" width="1" height="2" fill="#fef08a"/>
    <rect x="7" y="5" width="2" height="1" fill="#eab308"/>
    <rect x="6" y="6" width="4" height="1" fill="#b45309"/>
  `,

  chart: `
    <rect x="1" y="2" width="1" height="12" fill="${INK}"/>
    <rect x="1" y="13" width="14" height="1" fill="${INK}"/>
    <rect x="3" y="10" width="2" height="3" fill="#22c55e"/>
    <rect x="6" y="8" width="2" height="5" fill="#facc15"/>
    <rect x="9" y="9" width="2" height="4" fill="#f97316"/>
    <rect x="12" y="6" width="2" height="7" fill="#ef4444"/>
    <rect x="3" y="7" width="2" height="1" fill="#dc2626"/>
    <rect x="5" y="6" width="2" height="1" fill="#dc2626"/>
    <rect x="7" y="7" width="2" height="1" fill="#dc2626"/>
    <rect x="9" y="5" width="2" height="1" fill="#dc2626"/>
    <rect x="11" y="3" width="3" height="1" fill="#dc2626"/>
    <rect x="13" y="2" width="1" height="3" fill="#dc2626"/>
  `,

  ranking: `
    <rect x="7" y="1" width="2" height="2" fill="#facc15"/>
    <rect x="6" y="2" width="4" height="1" fill="#fef08a"/>
    <rect x="5" y="4" width="6" height="10" fill="${INK}"/>
    <rect x="1" y="8" width="5" height="6" fill="${INK}"/>
    <rect x="10" y="10" width="5" height="4" fill="${INK}"/>
    <rect x="6" y="5" width="4" height="8" fill="#facc15"/>
    <rect x="6" y="5" width="1" height="8" fill="#fef08a"/>
    <rect x="7" y="7" width="2" height="4" fill="#92400e"/>
    <rect x="2" y="9" width="3" height="4" fill="#cbd5e1"/>
    <rect x="2" y="9" width="1" height="4" fill="#f8fafc"/>
    <rect x="11" y="11" width="3" height="2" fill="#d97742"/>
    <rect x="1" y="14" width="14" height="1" fill="${INK}"/>
  `,

  history: `
    <rect x="2" y="1" width="9" height="11" fill="${INK}"/>
    <rect x="3" y="2" width="7" height="9" fill="#f5e6c8"/>
    <rect x="4" y="4" width="5" height="1" fill="#a8a29e"/>
    <rect x="4" y="6" width="4" height="1" fill="#a8a29e"/>
    <rect x="1" y="1" width="2" height="2" fill="#d6b98c"/>
    <rect x="5" y="7" width="10" height="8" fill="${INK}"/>
    <rect x="6" y="8" width="4" height="6" fill="#fef3c7"/>
    <rect x="11" y="8" width="3" height="6" fill="#fde68a"/>
    <rect x="10" y="8" width="1" height="6" fill="#92400e"/>
    <rect x="12" y="8" width="1" height="4" fill="#dc2626"/>
    <rect x="5" y="14" width="10" height="1" fill="#78350f"/>
  `,

  studio: `
    <rect x="2" y="2" width="10" height="9" fill="${INK}"/>
    <rect x="3" y="3" width="8" height="7" fill="#d6a56c"/>
    <rect x="4" y="4" width="2" height="2" fill="#ef4444"/>
    <rect x="7" y="4" width="2" height="2" fill="#facc15"/>
    <rect x="9" y="5" width="2" height="2" fill="#38bdf8"/>
    <rect x="4" y="7" width="2" height="2" fill="#22c55e"/>
    <rect x="8" y="8" width="7" height="7" fill="${INK}"/>
    <rect x="9" y="9" width="5" height="4" fill="#facc15"/>
    <rect x="10" y="10" width="3" height="2" fill="#f8fafc"/>
    <rect x="11" y="10" width="1" height="2" fill="${INK}"/>
    <rect x="10" y="13" width="3" height="1" fill="#dc2626"/>
  `,

  /* ------------------------------------------------------------------------
     BLOCO 3 — AÇÕES, CONTROLES & PREFERÊNCIAS
     ------------------------------------------------------------------------ */
  play: `
    <polygon points="3,2 14,8 3,14" fill="#22c55e" stroke="${INK}" stroke-width="1.3" stroke-linejoin="miter"/>
    <polygon points="4,4 11,8 4,8" fill="#86efac"/>
  `,

  live: `
    <rect x="6" y="1" width="4" height="1" fill="#ef4444"/>
    <rect x="5" y="2" width="1" height="1" fill="#ef4444"/>
    <rect x="10" y="2" width="1" height="1" fill="#ef4444"/>
    <rect x="7" y="3" width="2" height="1" fill="#ef4444"/>
    <rect x="1" y="5" width="14" height="9" fill="${INK}"/>
    <rect x="2" y="6" width="6" height="7" fill="#ef4444"/>
    <rect x="3" y="7" width="2" height="2" fill="#fca5a5"/>
    <rect x="8" y="6" width="6" height="7" fill="#2563eb"/>
    <polygon points="10,7 13,9.5 10,12" fill="#f8fafc"/>
  `,

  'fast-forward': `
    <polygon points="1,3 8,8 1,13" fill="#22c55e" stroke="${INK}" stroke-width="1.1" stroke-linejoin="miter"/>
    <polygon points="8,3 15,8 8,13" fill="#4ade80" stroke="${INK}" stroke-width="1.1" stroke-linejoin="miter"/>
  `,

  pause: `
    <rect x="2" y="2" width="5" height="12" fill="${INK}"/>
    <rect x="3" y="3" width="3" height="10" fill="#10b981"/>
    <rect x="3" y="3" width="1" height="10" fill="#6ee7b7"/>
    <rect x="9" y="2" width="5" height="12" fill="${INK}"/>
    <rect x="10" y="3" width="3" height="10" fill="#10b981"/>
    <rect x="10" y="3" width="1" height="10" fill="#6ee7b7"/>
  `,

  speed: `
    <rect x="4" y="1" width="8" height="1" fill="${INK}"/>
    <rect x="2" y="2" width="2" height="2" fill="${INK}"/>
    <rect x="12" y="2" width="2" height="2" fill="${INK}"/>
    <rect x="1" y="4" width="1" height="8" fill="${INK}"/>
    <rect x="14" y="4" width="1" height="8" fill="${INK}"/>
    <rect x="2" y="12" width="2" height="2" fill="${INK}"/>
    <rect x="12" y="12" width="2" height="2" fill="${INK}"/>
    <rect x="4" y="14" width="8" height="1" fill="${INK}"/>
    <rect x="3" y="3" width="10" height="10" fill="#cbd5e1"/>
    <rect x="4" y="4" width="8" height="8" fill="#f8fafc"/>
    <rect x="7" y="4" width="2" height="1" fill="#64748b"/>
    <rect x="4" y="7" width="1" height="2" fill="#64748b"/>
    <rect x="11" y="7" width="1" height="2" fill="#ef4444"/>
    <rect x="8" y="7" width="2" height="2" fill="#dc2626"/>
    <rect x="9" y="6" width="2" height="1" fill="#dc2626"/>
    <rect x="10" y="5" width="2" height="1" fill="#dc2626"/>
    <rect x="7" y="8" width="2" height="2" fill="${INK}"/>
    <rect x="6" y="11" width="4" height="1" fill="#475569"/>
  `,

  settings: `
    <rect x="6" y="1" width="4" height="2" fill="${INK}"/>
    <rect x="6" y="13" width="4" height="2" fill="${INK}"/>
    <rect x="1" y="6" width="2" height="4" fill="${INK}"/>
    <rect x="13" y="6" width="2" height="4" fill="${INK}"/>
    <rect x="3" y="3" width="10" height="10" fill="${INK}"/>
    <rect x="7" y="2" width="2" height="12" fill="#94a3b8"/>
    <rect x="2" y="7" width="12" height="2" fill="#94a3b8"/>
    <rect x="4" y="4" width="8" height="8" fill="#cbd5e1"/>
    <rect x="4" y="4" width="2" height="2" fill="#f8fafc"/>
    <rect x="6" y="6" width="4" height="4" fill="${INK}"/>
    <rect x="7" y="7" width="2" height="2" fill="#f8fafc"/>
  `,

  manual: `
    <rect x="1" y="3" width="14" height="11" fill="${INK}"/>
    <rect x="2" y="4" width="5" height="8" fill="#fef3c7"/>
    <rect x="9" y="4" width="5" height="8" fill="#fde68a"/>
    <rect x="7" y="4" width="2" height="9" fill="#92400e"/>
    <rect x="3" y="6" width="3" height="1" fill="#78716c"/>
    <rect x="3" y="8" width="3" height="1" fill="#78716c"/>
    <rect x="10" y="6" width="3" height="1" fill="#78716c"/>
    <rect x="10" y="8" width="3" height="1" fill="#78716c"/>
    <rect x="2" y="12" width="12" height="1" fill="#b91c1c"/>
  `,

  'sound-on': `
    <rect x="1" y="5" width="4" height="6" fill="${INK}"/>
    <polygon points="5,5 10,2 10,14 5,11" fill="${INK}"/>
    <rect x="2" y="6" width="3" height="4" fill="#94a3b8"/>
    <polygon points="5,6 9,3.5 9,12.5 5,10" fill="#cbd5e1"/>
    <rect x="11" y="6" width="1" height="4" fill="#38bdf8"/>
    <rect x="13" y="4" width="1" height="8" fill="#0284c7"/>
    <rect x="12" y="5" width="1" height="1" fill="#38bdf8"/>
    <rect x="12" y="10" width="1" height="1" fill="#38bdf8"/>
  `,

  'sound-off': `
    <rect x="1" y="5" width="4" height="6" fill="${INK}"/>
    <polygon points="5,5 10,2 10,14 5,11" fill="${INK}"/>
    <rect x="2" y="6" width="3" height="4" fill="#94a3b8"/>
    <polygon points="5,6 9,3.5 9,12.5 5,10" fill="#cbd5e1"/>
    <rect x="11" y="5" width="1" height="1" fill="#dc2626"/>
    <rect x="14" y="5" width="1" height="1" fill="#dc2626"/>
    <rect x="12" y="6" width="2" height="2" fill="#ef4444"/>
    <rect x="12" y="8" width="2" height="2" fill="#ef4444"/>
    <rect x="11" y="10" width="1" height="1" fill="#dc2626"/>
    <rect x="14" y="10" width="1" height="1" fill="#dc2626"/>
  `,

  sun: `
    <rect x="7" y="1" width="2" height="2" fill="#f59e0b"/>
    <rect x="7" y="13" width="2" height="2" fill="#f59e0b"/>
    <rect x="1" y="7" width="2" height="2" fill="#f59e0b"/>
    <rect x="13" y="7" width="2" height="2" fill="#f59e0b"/>
    <rect x="2" y="2" width="2" height="2" fill="#fbbf24"/>
    <rect x="12" y="2" width="2" height="2" fill="#fbbf24"/>
    <rect x="2" y="12" width="2" height="2" fill="#fbbf24"/>
    <rect x="12" y="12" width="2" height="2" fill="#fbbf24"/>
    <rect x="4" y="4" width="8" height="8" fill="${INK}"/>
    <rect x="5" y="5" width="6" height="6" fill="#facc15"/>
    <rect x="5" y="5" width="3" height="3" fill="#fef08a"/>
    <rect x="8" y="8" width="3" height="3" fill="#f59e0b"/>
  `,

  moon: `
    <rect x="5" y="2" width="5" height="1" fill="${INK}"/>
    <rect x="3" y="3" width="3" height="2" fill="${INK}"/>
    <rect x="2" y="5" width="2" height="6" fill="${INK}"/>
    <rect x="3" y="11" width="3" height="2" fill="${INK}"/>
    <rect x="5" y="13" width="6" height="1" fill="${INK}"/>
    <rect x="10" y="11" width="3" height="2" fill="${INK}"/>
    <rect x="4" y="3" width="5" height="2" fill="#facc15"/>
    <rect x="3" y="5" width="4" height="6" fill="#fde047"/>
    <rect x="4" y="11" width="7" height="2" fill="#facc15"/>
    <rect x="7" y="10" width="4" height="2" fill="#eab308"/>
    <rect x="12" y="3" width="2" height="2" fill="#fde047"/>
    <rect x="11" y="4" width="4" height="1" fill="#fef08a"/>
  `,

  /* ------------------------------------------------------------------------
     BLOCO 4 — PARTIDA, TÁTICAS & LANCES
     ------------------------------------------------------------------------ */
  'tactic-retranca': `
    <rect x="1" y="2" width="3" height="3" fill="${INK}"/>
    <rect x="6" y="2" width="4" height="3" fill="${INK}"/>
    <rect x="12" y="2" width="3" height="3" fill="${INK}"/>
    <rect x="1" y="5" width="14" height="10" fill="${INK}"/>
    <rect x="2" y="3" width="1" height="2" fill="#cbd5e1"/>
    <rect x="7" y="3" width="2" height="2" fill="#cbd5e1"/>
    <rect x="13" y="3" width="1" height="2" fill="#cbd5e1"/>
    <rect x="2" y="6" width="12" height="2" fill="#94a3b8"/>
    <rect x="2" y="9" width="12" height="2" fill="#cbd5e1"/>
    <rect x="2" y="12" width="12" height="2" fill="#94a3b8"/>
    <rect x="6" y="6" width="1" height="2" fill="#475569"/>
    <rect x="10" y="6" width="1" height="2" fill="#475569"/>
    <rect x="4" y="9" width="1" height="2" fill="#475569"/>
    <rect x="8" y="9" width="1" height="2" fill="#475569"/>
    <rect x="12" y="9" width="1" height="2" fill="#475569"/>
    <rect x="6" y="12" width="1" height="2" fill="#475569"/>
    <rect x="10" y="12" width="1" height="2" fill="#475569"/>
  `,

  'tactic-contra': `
    <polygon points="8,1 2,9 7,9 4,15 11,9 11,11 15,7.5 11,4 11,6 8,6" fill="#facc15" stroke="${INK}" stroke-width="1" stroke-linejoin="miter"/>
    <rect x="6" y="4" width="2" height="4" fill="#fef08a"/>
    <rect x="10" y="7" width="3" height="1" fill="#fef08a"/>
  `,

  'tactic-equilibrado': `
    <rect x="7" y="2" width="2" height="10" fill="${INK}"/>
    <rect x="2" y="3" width="12" height="2" fill="${INK}"/>
    <rect x="3" y="4" width="10" height="1" fill="#facc15"/>
    <rect x="7" y="2" width="2" height="9" fill="#eab308"/>
    <rect x="3" y="5" width="1" height="3" fill="#64748b"/>
    <rect x="12" y="5" width="1" height="3" fill="#64748b"/>
    <rect x="1" y="8" width="5" height="2" fill="${INK}"/>
    <rect x="2" y="8" width="3" height="1" fill="#fde047"/>
    <rect x="10" y="8" width="5" height="2" fill="${INK}"/>
    <rect x="11" y="8" width="3" height="1" fill="#fde047"/>
    <rect x="1" y="12" width="14" height="3" fill="${INK}"/>
    <rect x="2" y="13" width="12" height="1" fill="#22c55e"/>
    <rect x="7" y="13" width="2" height="1" fill="#f8fafc"/>
  `,

  'tactic-ofensivo': `
    <polygon points="1,3 5,3 10,8 5,13 1,13 6,8" fill="#f97316" stroke="${INK}" stroke-width="1" stroke-linejoin="miter"/>
    <polygon points="7,3 11,3 15,8 11,13 7,13 11,8" fill="#fb923c" stroke="${INK}" stroke-width="1" stroke-linejoin="miter"/>
  `,

  'tactic-allout': `
    <polygon points="8,1 11,4 12,3 14,7 13,12 10,15 6,15 3,12 2,7 4,4 5,6" fill="#dc2626" stroke="${INK}" stroke-width="1" stroke-linejoin="miter"/>
    <polygon points="8,4 11,8 11,12 8,14 5,12 5,8" fill="#f97316"/>
    <polygon points="8,7 10,10 9,13 7,13 6,10" fill="#fde047"/>
  `,

  goal: `
    <rect x="5" y="1" width="6" height="1" fill="${INK}"/>
    <rect x="3" y="2" width="2" height="1" fill="${INK}"/>
    <rect x="11" y="2" width="2" height="1" fill="${INK}"/>
    <rect x="2" y="3" width="1" height="2" fill="${INK}"/>
    <rect x="13" y="3" width="1" height="2" fill="${INK}"/>
    <rect x="1" y="5" width="1" height="6" fill="${INK}"/>
    <rect x="14" y="5" width="1" height="6" fill="${INK}"/>
    <rect x="2" y="11" width="1" height="2" fill="${INK}"/>
    <rect x="13" y="11" width="1" height="2" fill="${INK}"/>
    <rect x="3" y="13" width="2" height="1" fill="${INK}"/>
    <rect x="11" y="13" width="2" height="1" fill="${INK}"/>
    <rect x="5" y="14" width="6" height="1" fill="${INK}"/>
    <rect x="5" y="2" width="6" height="12" fill="#f8fafc"/>
    <rect x="3" y="3" width="10" height="10" fill="#f8fafc"/>
    <rect x="2" y="5" width="12" height="6" fill="#f8fafc"/>
    <rect x="6" y="6" width="4" height="4" fill="#1e293b"/>
    <rect x="6" y="2" width="4" height="2" fill="#1e293b"/>
    <rect x="2" y="7" width="2" height="3" fill="#1e293b"/>
    <rect x="12" y="7" width="2" height="3" fill="#1e293b"/>
    <rect x="5" y="12" width="2" height="2" fill="#1e293b"/>
    <rect x="9" y="12" width="2" height="2" fill="#1e293b"/>
    <rect x="4" y="4" width="2" height="2" fill="#e2e8f0"/>
  `,

  whistle: `
    <rect x="7" y="3" width="7" height="4" fill="${INK}"/>
    <rect x="4" y="5" width="10" height="7" fill="${INK}"/>
    <rect x="2" y="9" width="4" height="4" fill="${INK}"/>
    <rect x="8" y="4" width="5" height="2" fill="#f8fafc"/>
    <rect x="5" y="6" width="8" height="5" fill="#cbd5e1"/>
    <rect x="6" y="7" width="3" height="3" fill="#64748b"/>
    <rect x="9" y="4" width="2" height="1" fill="${INK}"/>
    <rect x="3" y="10" width="2" height="2" fill="#94a3b8"/>
  `,

  'card-yellow': `
    <rect x="3" y="1" width="10" height="14" fill="${INK}"/>
    <rect x="4" y="2" width="8" height="12" fill="#facc15"/>
    <rect x="4" y="2" width="2" height="10" fill="#fef08a"/>
    <rect x="10" y="4" width="2" height="10" fill="#eab308"/>
  `,

  'card-red': `
    <rect x="3" y="1" width="10" height="14" fill="${INK}"/>
    <rect x="4" y="2" width="8" height="12" fill="#ef4444"/>
    <rect x="4" y="2" width="2" height="10" fill="#f87171"/>
    <rect x="10" y="4" width="2" height="10" fill="#b91c1c"/>
  `,

  penalty: `
    <rect x="4" y="1" width="8" height="14" fill="${INK}"/>
    <rect x="1" y="4" width="14" height="8" fill="${INK}"/>
    <rect x="2" y="2" width="12" height="12" fill="${INK}"/>
    <rect x="3" y="3" width="10" height="10" fill="#ef4444"/>
    <rect x="5" y="5" width="6" height="6" fill="#f8fafc"/>
    <rect x="7" y="7" width="2" height="2" fill="#dc2626"/>
  `,

  warning: `
    <polygon points="8,1 15,14 1,14" fill="#facc15" stroke="${INK}" stroke-width="1.3" stroke-linejoin="miter"/>
    <rect x="7" y="5" width="2" height="5" fill="${INK}"/>
    <rect x="7" y="11" width="2" height="2" fill="${INK}"/>
  `,

  glove: `
    <rect x="3" y="2" width="10" height="12" fill="${INK}"/>
    <rect x="4" y="3" width="2" height="4" fill="#f8fafc"/>
    <rect x="7" y="2" width="2" height="5" fill="#f8fafc"/>
    <rect x="10" y="3" width="2" height="4" fill="#f8fafc"/>
    <rect x="4" y="7" width="8" height="4" fill="#38bdf8"/>
    <rect x="5" y="11" width="6" height="2" fill="#facc15"/>
  `,

  woodwork: `
    <rect x="1" y="2" width="14" height="3" fill="${INK}"/>
    <rect x="1" y="2" width="3" height="13" fill="${INK}"/>
    <rect x="12" y="2" width="3" height="13" fill="${INK}"/>
    <rect x="2" y="3" width="12" height="1" fill="#f8fafc"/>
    <rect x="2" y="3" width="1" height="11" fill="#f8fafc"/>
    <rect x="13" y="3" width="1" height="11" fill="#f8fafc"/>
    <rect x="5" y="5" width="6" height="1" fill="#94a3b8"/>
    <rect x="5" y="8" width="6" height="1" fill="#94a3b8"/>
    <rect x="10" y="1" width="4" height="4" fill="#ef4444"/>
    <rect x="11" y="2" width="2" height="2" fill="#fde047"/>
  `,

  chance: `
    <rect x="1" y="5" width="5" height="1" fill="#38bdf8"/>
    <rect x="2" y="8" width="4" height="1" fill="#38bdf8"/>
    <rect x="1" y="11" width="5" height="1" fill="#38bdf8"/>
    <rect x="7" y="4" width="8" height="8" fill="${INK}"/>
    <rect x="8" y="5" width="6" height="6" fill="#f8fafc"/>
    <rect x="10" y="7" width="2" height="2" fill="#1e293b"/>
    <rect x="12" y="5" width="2" height="2" fill="#1e293b"/>
  `,

  clipboard: `
    <rect x="5" y="1" width="6" height="3" fill="${INK}"/>
    <rect x="2" y="3" width="12" height="12" fill="${INK}"/>
    <rect x="6" y="2" width="4" height="2" fill="#cbd5e1"/>
    <rect x="3" y="4" width="10" height="10" fill="#92400e"/>
    <rect x="4" y="5" width="8" height="8" fill="#16a34a"/>
    <rect x="5" y="7" width="2" height="2" fill="#f8fafc"/>
    <rect x="9" y="10" width="2" height="2" fill="#facc15"/>
    <rect x="7" y="8" width="2" height="2" fill="#f8fafc"/>
  `,

  bulb: `
    <rect x="4" y="1" width="8" height="9" fill="${INK}"/>
    <rect x="5" y="2" width="6" height="7" fill="#facc15"/>
    <rect x="6" y="3" width="2" height="3" fill="#fef08a"/>
    <rect x="5" y="10" width="6" height="4" fill="${INK}"/>
    <rect x="6" y="10" width="4" height="2" fill="#cbd5e1"/>
    <rect x="6" y="12" width="4" height="1" fill="#64748b"/>
  `,

  clock: `
    <rect x="6" y="1" width="4" height="2" fill="${INK}"/>
    <rect x="2" y="3" width="12" height="12" fill="${INK}"/>
    <rect x="3" y="4" width="10" height="10" fill="#cbd5e1"/>
    <rect x="4" y="5" width="8" height="8" fill="#f8fafc"/>
    <rect x="7" y="6" width="2" height="4" fill="${INK}"/>
    <rect x="8" y="8" width="3" height="2" fill="#dc2626"/>
  `,

  flag: `
    <rect x="2" y="1" width="2" height="14" fill="${INK}"/>
    <rect x="4" y="2" width="11" height="8" fill="${INK}"/>
    <rect x="5" y="3" width="3" height="3" fill="#f8fafc"/>
    <rect x="8" y="3" width="3" height="3" fill="#1e293b"/>
    <rect x="11" y="3" width="3" height="3" fill="#f8fafc"/>
    <rect x="5" y="6" width="3" height="3" fill="#1e293b"/>
    <rect x="8" y="6" width="3" height="3" fill="#f8fafc"/>
    <rect x="11" y="6" width="3" height="3" fill="#1e293b"/>
  `,

  megaphone: `
    <polygon points="2,6 13,2 13,12 2,9" fill="#ef4444" stroke="${INK}" stroke-width="1.1" stroke-linejoin="miter"/>
    <rect x="4" y="9" width="3" height="5" fill="#475569" stroke="${INK}" stroke-width="0.9"/>
    <rect x="11" y="3" width="2" height="8" fill="#f8fafc"/>
    <rect x="14" y="5" width="1" height="4" fill="#facc15"/>
  `,

  spark: `
    <polygon points="8,1 10,6 15,8 10,10 8,15 6,10 1,8 6,6" fill="#facc15" stroke="${INK}" stroke-width="1" stroke-linejoin="miter"/>
    <rect x="7" y="6" width="2" height="4" fill="#fef08a"/>
    <rect x="6" y="7" width="4" height="2" fill="#fef08a"/>
  `,

  /* ------------------------------------------------------------------------
     BLOCO 5 — EMISSORAS, JORNAL & UTILIDADES
     ------------------------------------------------------------------------ */
  tv: `
    <rect x="4" y="1" width="1" height="2" fill="#64748b"/>
    <rect x="5" y="2" width="1" height="2" fill="#64748b"/>
    <rect x="11" y="1" width="1" height="2" fill="#64748b"/>
    <rect x="10" y="2" width="1" height="2" fill="#64748b"/>
    <rect x="1" y="4" width="14" height="10" fill="${INK}"/>
    <rect x="2" y="5" width="12" height="8" fill="#92400e"/>
    <rect x="3" y="6" width="7" height="6" fill="#94a3b8"/>
    <rect x="4" y="7" width="5" height="4" fill="#cbd5e1"/>
    <rect x="4" y="7" width="2" height="2" fill="#f8fafc"/>
    <rect x="11" y="6" width="2" height="2" fill="#facc15"/>
    <rect x="11" y="9" width="2" height="1" fill="#475569"/>
    <rect x="11" y="11" width="2" height="1" fill="#475569"/>
    <rect x="3" y="14" width="2" height="1" fill="${INK}"/>
    <rect x="11" y="14" width="2" height="1" fill="${INK}"/>
  `,

  laptop: `
    <rect x="2" y="2" width="12" height="9" fill="${INK}"/>
    <rect x="3" y="3" width="10" height="7" fill="#1e293b"/>
    <rect x="4" y="4" width="8" height="5" fill="#2563eb"/>
    <rect x="4" y="4" width="4" height="3" fill="#38bdf8"/>
    <rect x="1" y="11" width="14" height="3" fill="${INK}"/>
    <rect x="2" y="12" width="12" height="1" fill="#94a3b8"/>
    <rect x="6" y="12" width="4" height="1" fill="#cbd5e1"/>
  `,

  radio: `
    <rect x="4" y="3" width="3" height="1" fill="#94a3b8"/>
    <rect x="7" y="2" width="4" height="1" fill="#cbd5e1"/>
    <rect x="11" y="1" width="3" height="1" fill="#f8fafc"/>
    <rect x="1" y="4" width="14" height="10" fill="${INK}"/>
    <rect x="2" y="5" width="12" height="8" fill="#64748b"/>
    <rect x="3" y="6" width="10" height="2" fill="#f8fafc"/>
    <rect x="9" y="6" width="1" height="2" fill="#dc2626"/>
    <rect x="3" y="9" width="5" height="3" fill="#1e293b"/>
    <rect x="4" y="10" width="3" height="1" fill="#475569"/>
    <rect x="10" y="9" width="3" height="3" fill="#cbd5e1"/>
    <rect x="11" y="10" width="1" height="1" fill="${INK}"/>
  `,

  newspaper: `
    <rect x="1" y="2" width="14" height="12" fill="${INK}"/>
    <rect x="2" y="3" width="12" height="10" fill="#f5eedb"/>
    <rect x="3" y="4" width="10" height="2" fill="#b91c1c"/>
    <rect x="3" y="7" width="4" height="4" fill="#475569"/>
    <rect x="8" y="7" width="5" height="1" fill="#57534e"/>
    <rect x="8" y="9" width="5" height="1" fill="#57534e"/>
    <rect x="8" y="11" width="4" height="1" fill="#57534e"/>
    <rect x="2" y="12" width="12" height="1" fill="#d6ccb5"/>
  `,

  search: `
    <rect x="4" y="1" width="8" height="8" fill="${INK}"/>
    <rect x="5" y="2" width="6" height="6" fill="#bae6fd"/>
    <rect x="5" y="2" width="2" height="2" fill="#f8fafc"/>
    <rect x="3" y="9" width="2" height="2" fill="${INK}"/>
    <rect x="2" y="10" width="2" height="2" fill="#475569"/>
    <rect x="1" y="12" width="3" height="3" fill="${INK}"/>
    <rect x="2" y="12" width="1" height="2" fill="#64748b"/>
  `,

  backup: `
    <rect x="1" y="1" width="12" height="13" fill="${INK}"/>
    <rect x="2" y="2" width="10" height="11" fill="#334155"/>
    <rect x="4" y="2" width="5" height="4" fill="#cbd5e1"/>
    <rect x="7" y="3" width="1" height="2" fill="#334155"/>
    <rect x="3" y="7" width="7" height="5" fill="#f8fafc"/>
    <rect x="8" y="8" width="7" height="7" fill="${INK}"/>
    <rect x="9" y="9" width="5" height="5" fill="#22c55e"/>
    <rect x="10" y="10" width="3" height="3" fill="#0f172a"/>
    <rect x="11" y="9" width="2" height="1" fill="#86efac"/>
    <rect x="10" y="13" width="2" height="1" fill="#86efac"/>
  `,

  /* ------------------------------------------------------------------------
     BLOCO 6 — MODO CARREIRA (DIRETORIA, CAIXA, CARTAS, MERCADO — v1.0)
     ------------------------------------------------------------------------ */
  briefcase: `
    <rect x="5" y="2" width="6" height="2" fill="${INK}"/>
    <rect x="6" y="3" width="4" height="1" fill="#d97706"/>
    <rect x="1" y="4" width="14" height="10" fill="${INK}"/>
    <rect x="2" y="5" width="12" height="8" fill="#92400e"/>
    <rect x="2" y="5" width="12" height="3" fill="#b45309"/>
    <rect x="2" y="8" width="12" height="1" fill="${INK}"/>
    <rect x="6" y="7" width="4" height="3" fill="${INK}"/>
    <rect x="7" y="8" width="2" height="1" fill="#facc15"/>
  `,

  coin: `
    <rect x="5" y="1" width="6" height="1" fill="${INK}"/>
    <rect x="3" y="2" width="2" height="1" fill="${INK}"/>
    <rect x="11" y="2" width="2" height="1" fill="${INK}"/>
    <rect x="2" y="3" width="1" height="10" fill="${INK}"/>
    <rect x="13" y="3" width="1" height="10" fill="${INK}"/>
    <rect x="3" y="13" width="2" height="1" fill="${INK}"/>
    <rect x="11" y="13" width="2" height="1" fill="${INK}"/>
    <rect x="5" y="14" width="6" height="1" fill="${INK}"/>
    <rect x="3" y="3" width="10" height="10" fill="#facc15"/>
    <rect x="4" y="2" width="8" height="12" fill="#facc15"/>
    <rect x="4" y="3" width="3" height="9" fill="#fef08a"/>
    <rect x="10" y="4" width="2" height="8" fill="#d97706"/>
    <rect x="7" y="4" width="2" height="8" fill="#92400e"/>
    <rect x="6" y="5" width="4" height="1" fill="#92400e"/>
    <rect x="6" y="10" width="4" height="1" fill="#92400e"/>
  `,

  card: `
    <rect x="2" y="1" width="12" height="14" fill="${INK}"/>
    <rect x="3" y="2" width="10" height="12" fill="#f8fafc"/>
    <rect x="4" y="3" width="8" height="10" fill="#2563eb"/>
    <polygon points="8,4 11,8 8,12 5,8" fill="#facc15"/>
    <rect x="7" y="7" width="2" height="2" fill="#fef08a"/>
  `,

  contract: `
    <rect x="2" y="1" width="10" height="14" fill="${INK}"/>
    <rect x="3" y="2" width="8" height="12" fill="#fef3c7"/>
    <rect x="4" y="4" width="6" height="1" fill="#78716c"/>
    <rect x="4" y="6" width="6" height="1" fill="#78716c"/>
    <rect x="4" y="8" width="4" height="1" fill="#78716c"/>
    <rect x="4" y="11" width="5" height="1" fill="#2563eb"/>
    <rect x="10" y="9" width="4" height="4" fill="${INK}"/>
    <rect x="11" y="10" width="2" height="2" fill="#dc2626"/>
    <rect x="11" y="13" width="2" height="2" fill="#ef4444"/>
  `,

  upgrade: `
    <rect x="1" y="2" width="14" height="12" fill="${INK}"/>
    <rect x="2" y="3" width="12" height="10" fill="#1e293b"/>
    <polygon points="8,4 13,9 10,9 10,12 6,12 6,9 3,9" fill="#22c55e"/>
    <rect x="7" y="5" width="2" height="5" fill="#86efac"/>
  `,

  morale: `
    <rect x="4" y="1" width="8" height="1" fill="${INK}"/>
    <rect x="2" y="2" width="2" height="2" fill="${INK}"/>
    <rect x="12" y="2" width="2" height="2" fill="${INK}"/>
    <rect x="1" y="4" width="1" height="8" fill="${INK}"/>
    <rect x="14" y="4" width="1" height="8" fill="${INK}"/>
    <rect x="2" y="12" width="2" height="2" fill="${INK}"/>
    <rect x="12" y="12" width="2" height="2" fill="${INK}"/>
    <rect x="4" y="14" width="8" height="1" fill="${INK}"/>
    <rect x="2" y="4" width="12" height="8" fill="#facc15"/>
    <rect x="4" y="2" width="8" height="12" fill="#facc15"/>
    <rect x="4" y="3" width="3" height="3" fill="#fef08a"/>
    <rect x="5" y="5" width="2" height="2" fill="${INK}"/>
    <rect x="9" y="5" width="2" height="2" fill="${INK}"/>
    <rect x="4" y="9" width="2" height="1" fill="${INK}"/>
    <rect x="10" y="9" width="2" height="1" fill="${INK}"/>
    <rect x="6" y="10" width="4" height="1" fill="${INK}"/>
  `,

  handshake: `
    <rect x="1" y="5" width="4" height="6" fill="${INK}"/>
    <rect x="11" y="5" width="4" height="6" fill="${INK}"/>
    <rect x="2" y="6" width="2" height="4" fill="#2563eb"/>
    <rect x="12" y="6" width="2" height="4" fill="#16a34a"/>
    <rect x="4" y="4" width="8" height="8" fill="${INK}"/>
    <rect x="5" y="5" width="6" height="6" fill="#fdba74"/>
    <rect x="5" y="7" width="6" height="1" fill="#c2410c"/>
    <rect x="6" y="9" width="4" height="1" fill="#c2410c"/>
  `,

  /* ------------------------------------------------------------------------
     UTILIDADES COMPLEMENTARES (CONFIGURAÇÕES & OFICINA)
     ------------------------------------------------------------------------ */
  save: `
    <rect x="2" y="1" width="12" height="14" fill="${INK}"/>
    <rect x="3" y="2" width="10" height="12" fill="#2563eb"/>
    <rect x="5" y="2" width="6" height="4" fill="#cbd5e1"/>
    <rect x="9" y="3" width="1" height="2" fill="#1e293b"/>
    <rect x="4" y="8" width="8" height="5" fill="#f8fafc"/>
    <rect x="5" y="10" width="6" height="1" fill="#94a3b8"/>
  `,

  upload: `
    <polygon points="8,1 14,7 10,7 10,11 6,11 6,7 2,7" fill="#22c55e" stroke="${INK}" stroke-width="1" stroke-linejoin="miter"/>
    <rect x="2" y="12" width="12" height="3" fill="${INK}"/>
    <rect x="3" y="13" width="10" height="1" fill="#cbd5e1"/>
  `,

  download: `
    <polygon points="8,11 14,5 10,5 10,1 6,1 6,5 2,5" fill="#38bdf8" stroke="${INK}" stroke-width="1" stroke-linejoin="miter"/>
    <rect x="2" y="12" width="12" height="3" fill="${INK}"/>
    <rect x="3" y="13" width="10" height="1" fill="#cbd5e1"/>
  `,

  'svg-file': `
    <rect x="1" y="2" width="14" height="12" fill="${INK}"/>
    <rect x="2" y="3" width="12" height="10" fill="#7c3aed"/>
    <rect x="4" y="5" width="2" height="2" fill="#f8fafc"/>
    <rect x="3" y="7" width="2" height="2" fill="#f8fafc"/>
    <rect x="4" y="9" width="2" height="2" fill="#f8fafc"/>
    <rect x="10" y="5" width="2" height="2" fill="#f8fafc"/>
    <rect x="11" y="7" width="2" height="2" fill="#f8fafc"/>
    <rect x="10" y="9" width="2" height="2" fill="#f8fafc"/>
    <rect x="7" y="5" width="2" height="6" fill="#fde047"/>
  `,

  shield: `
    <polygon points="3,1 13,1 13,9 8,15 3,9" fill="#38bdf8" stroke="${INK}" stroke-width="1.2" stroke-linejoin="miter"/>
    <polygon points="8,2 12,2 12,8 8,13" fill="#0284c7"/>
    <rect x="6" y="5" width="4" height="2" fill="#f8fafc"/>
  `,

  font: `
    <rect x="1" y="2" width="14" height="12" fill="${INK}"/>
    <rect x="2" y="3" width="12" height="10" fill="#f8fafc"/>
    <rect x="4" y="5" width="3" height="1" fill="${INK}"/>
    <rect x="3" y="6" width="1" height="5" fill="${INK}"/>
    <rect x="7" y="6" width="1" height="5" fill="${INK}"/>
    <rect x="4" y="8" width="3" height="1" fill="${INK}"/>
    <rect x="10" y="7" width="3" height="4" fill="#2563eb"/>
    <rect x="11" y="8" width="1" height="2" fill="#f8fafc"/>
  `,

  crt: `
    <rect x="1" y="2" width="14" height="11" fill="${INK}"/>
    <rect x="2" y="3" width="12" height="9" fill="#052e16"/>
    <rect x="3" y="4" width="10" height="1" fill="#4ade80"/>
    <rect x="3" y="6" width="10" height="1" fill="#22c55e"/>
    <rect x="3" y="8" width="10" height="1" fill="#4ade80"/>
    <rect x="3" y="10" width="10" height="1" fill="#22c55e"/>
    <rect x="5" y="13" width="6" height="2" fill="${INK}"/>
  `,

  reset: `
    <rect x="4" y="2" width="8" height="2" fill="#38bdf8"/>
    <rect x="10" y="4" width="3" height="7" fill="#38bdf8"/>
    <rect x="4" y="11" width="8" height="2" fill="#0284c7"/>
    <rect x="3" y="8" width="2" height="3" fill="#0284c7"/>
    <polygon points="1,5 6,1 6,8" fill="#facc15" stroke="${INK}" stroke-width="0.9" stroke-linejoin="miter"/>
  `,

  trash: `
    <rect x="5" y="1" width="6" height="2" fill="${INK}"/>
    <rect x="2" y="3" width="12" height="2" fill="${INK}"/>
    <rect x="3" y="5" width="10" height="10" fill="${INK}"/>
    <rect x="4" y="6" width="8" height="8" fill="#ef4444"/>
    <rect x="6" y="7" width="1" height="6" fill="#fecaca"/>
    <rect x="9" y="7" width="1" height="6" fill="#fecaca"/>
  `,

  dice: `
    <rect x="2" y="2" width="12" height="12" fill="${INK}"/>
    <rect x="3" y="3" width="10" height="10" fill="#f8fafc"/>
    <rect x="4" y="4" width="2" height="2" fill="${INK}"/>
    <rect x="10" y="4" width="2" height="2" fill="${INK}"/>
    <rect x="7" y="7" width="2" height="2" fill="#dc2626"/>
    <rect x="4" y="10" width="2" height="2" fill="${INK}"/>
    <rect x="10" y="10" width="2" height="2" fill="${INK}"/>
  `,

  plus: `
    <rect x="6" y="2" width="4" height="12" fill="${INK}"/>
    <rect x="2" y="6" width="12" height="4" fill="${INK}"/>
    <rect x="7" y="3" width="2" height="10" fill="#22c55e"/>
    <rect x="3" y="7" width="10" height="2" fill="#22c55e"/>
  `,

  copy: `
    <rect x="2" y="2" width="8" height="10" fill="${INK}"/>
    <rect x="3" y="3" width="6" height="8" fill="#cbd5e1"/>
    <rect x="6" y="4" width="8" height="10" fill="${INK}"/>
    <rect x="7" y="5" width="6" height="8" fill="#f8fafc"/>
    <rect x="8" y="7" width="4" height="1" fill="#64748b"/>
    <rect x="8" y="9" width="4" height="1" fill="#64748b"/>
  `,

  check: `
    <polygon points="1,8 4,6 6,9 12,2 15,4 6,14" fill="#22c55e" stroke="${INK}" stroke-width="1" stroke-linejoin="miter"/>
  `,

  swap: `
    <polygon points="10,1 15,4.5 10,8 10,6 2,6 2,3 10,3" fill="#38bdf8" stroke="${INK}" stroke-width="0.9" stroke-linejoin="miter"/>
    <polygon points="6,8 1,11.5 6,15 6,13 14,13 14,10 6,10" fill="#facc15" stroke="${INK}" stroke-width="0.9" stroke-linejoin="miter"/>
  `,

  info: `
    <rect x="2" y="2" width="12" height="12" fill="${INK}"/>
    <rect x="3" y="3" width="10" height="10" fill="#0284c7"/>
    <rect x="7" y="4" width="2" height="2" fill="#f8fafc"/>
    <rect x="7" y="7" width="2" height="5" fill="#f8fafc"/>
  `
};

const ICON_ALIASES = {
  star: 'star-full',
  tactic_counter: 'tactic-contra'
};

export const ICON_KEYS = Object.keys(ICONS);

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
 * Renderiza um ícone pixel-art SVG 16x16 sem IDs internos.
 */
export function renderIcon(name, options = {}) {
  const resolved = ICON_ALIASES[name] || name;
  const key = ICONS[resolved] ? resolved : 'info';
  const size = Number(options.size) || 16;
  const cls = options.className ? `gm-icon ${options.className}` : 'gm-icon';
  const titleAttr = options.title
    ? ` role="img" aria-label="${escapeAttr(options.title)}"`
    : ' aria-hidden="true"';

  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges" focusable="false"${titleAttr}>${ICONS[key]}</svg>`;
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