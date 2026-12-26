/* ==========================================================================
   VISOR RETRÔ EM CANVAS 2D PIXEL-ART (256x128 • ZERO GIFs / ZERO LIBS)
   Sprint 7 (v0.9): Pré-jogo por emissora, animação idle com Pressão/Momento
   e placas paródia, melhores momentos (gols, trave, defesas, cartões),
   disputa de pênaltis cobrança a cobrança e comemoração de títulos.
   ========================================================================== */

const LOGICAL_W = 256;
const LOGICAL_H = 128;
// O ritmo das animações é medido em "ticks" de tempo (30 por segundo). A tela é
// desenhada em todos os quadros do monitor (60 em telas de 60 Hz) sem que a
// velocidade dependa disso; acima de 90 Hz, os quadros excedentes são pulados.
const TICK_MS = 1000 / 30;
const MIN_FRAME_MS = 1000 / 90;
const MAX_FRAME_GAP_MS = 100;

const DEFAULT_SPONSORS = [
  { brand: 'Pneus Carecaço', short: 'PNEUS CARECACO', bg: '#1e293b', fg: '#facc15' },
  { brand: 'Baterias Choque-Forte', short: 'CHOQUE-FORTE', bg: '#7f1d1d', fg: '#fef08a' },
  { brand: 'Pastelaria Óleo de Ouro', short: 'PASTEL DE OURO', bg: '#b45309', fg: '#fef9c3' },
  { brand: 'Colchões Insônia Zero', short: 'INSONIA ZERO', bg: '#1e3a8a', fg: '#e0f2fe' },
  { brand: 'Café Virado no Jiraya', short: 'CAFE JIRAYA', bg: '#451a03', fg: '#fde047' },
  { brand: 'Auto Peças Quebra-Galho', short: 'QUEBRA-GALHO', bg: '#0f172a', fg: '#38bdf8' }
];

/**
 * Marca o compasso do visor: devolve quantos ticks se passaram desde o último
 * desenho, ou 0 quando ainda não é hora de desenhar (telas acima de 60 Hz).
 */
function createFrameClock() {
  let lastTs = null;
  return ts => {
    if (lastTs === null) {
      lastTs = ts;
      return 1;
    }
    const elapsed = ts - lastTs;
    if (elapsed < MIN_FRAME_MS - 0.5) return 0;
    lastTs = ts;
    return Math.min(elapsed, MAX_FRAME_GAP_MS) / TICK_MS;
  };
}

/* ==========================================================================
   UTILITÁRIOS DE CORES & RESOLVEDOR DE CHOQUE DE UNIFORMES (PURO)
   ========================================================================== */
function normalizeHex6(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  }
  return null;
}

function hexToRgb(hex) {
  const h = normalizeHex6(hex);
  if (!h) return { r: 128, g: 128, b: 128 };
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16)
  };
}

function rgbToHex(r, g, b) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

function colorDist(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function getLum(hex) {
  const { r, g, b } = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function extractSvgColors(svgStr) {
  if (typeof svgStr !== 'string' || !svgStr) return [];
  const counts = new Map();
  const push = hex => {
    const n = normalizeHex6(hex);
    if (!n) return;
    counts.set(n, (counts.get(n) || 0) + 1);
  };
  (svgStr.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F])/g) || []).forEach(push);
  const rgbRe = /rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)/gi;
  let m;
  while ((m = rgbRe.exec(svgStr)) !== null) {
    push(rgbToHex(Number(m[1]), Number(m[2]), Number(m[3])));
  }
  return [...counts.entries()]
    .map(([hex, count]) => {
      const { r, g, b } = hexToRgb(hex);
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const tier = (sat >= 0.22 && lum > 22 && lum < 235) ? 3 : lum <= 232 ? 2 : 1;
      return { hex, count, tier };
    })
    .sort((a, b) => (b.tier !== a.tier ? b.tier - a.tier : b.count - a.count))
    .map(i => i.hex);
}

function getClubPaletteCandidates(club) {
  const out = [];
  const add = hex => {
    const n = normalizeHex6(hex);
    if (n && !out.includes(n)) out.push(n);
  };
  if (club?.crest?.customSvg) {
    extractSvgColors(club.crest.customSvg).forEach(add);
  }
  add(club?.crest?.c1);
  add(club?.crest?.c2);
  add(club?.crest?.c3);
  return out;
}

function pickKeeperColor(...otherShirts) {
  const candidates = ['#facc15', '#38bdf8', '#f97316', '#a855f7', '#ec4899', '#e2e8f0'];
  let best = candidates[0];
  let bestScore = -1;
  for (const cand of candidates) {
    const score = Math.min(...otherShirts.map(shirt => colorDist(cand, shirt)));
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}

/**
 * Resolve cores de uniforme para mandante e visitante no gramado pixel-art.
 * Se houver choque de camisas (distância RGB < 95), troca o visitante para
 * cor alternativa (Uniforme 2) de alto contraste e marca `clashResolved: true`.
 */
export function resolveMatchKitColors(homeClub, awayClub) {
  const hCands = getClubPaletteCandidates(homeClub);
  const aCands = getClubPaletteCandidates(awayClub);

  const homeShirt = hCands[0] || '#dc2626';
  const homeTrim = hCands[1] || (getLum(homeShirt) > 165 ? '#111827' : '#f8fafc');
  const homeShorts = getLum(homeShirt) > 175 ? '#111827' : '#f8fafc';

  const awayPrimary = aCands[0] || '#2563eb';
  let awayShirt = awayPrimary;
  let awayTrim = aCands[1] || (getLum(awayPrimary) > 165 ? '#111827' : '#f8fafc');
  let clashResolved = false;

  if (colorDist(homeShirt, awayShirt) < 95) {
    clashResolved = true;
    const altFromClub = aCands.slice(1).find(c => colorDist(homeShirt, c) >= 115);
    if (altFromClub) {
      awayShirt = altFromClub;
      awayTrim = awayPrimary;
    } else {
      const awayFallbacks = ['#f8fafc', '#1e293b', '#facc15', '#0284c7', '#ef4444'];
      awayShirt = awayFallbacks.reduce((best, cand) =>
        colorDist(homeShirt, cand) > colorDist(homeShirt, best) ? cand : best
      , awayFallbacks[0]);
      awayTrim = awayPrimary;
    }
  }

  const awayShorts = getLum(awayShirt) > 175 ? '#0f172a' : '#f8fafc';
  const homeKeeper = pickKeeperColor(homeShirt, awayShirt);
  const awayKeeper = pickKeeperColor(awayShirt, homeKeeper, homeShirt);

  return {
    home: {
      shirt: homeShirt,
      trim: homeTrim,
      shorts: homeShorts,
      keeper: homeKeeper,
      abbr: (homeClub?.abbr || 'MAN').toUpperCase()
    },
    away: {
      shirt: awayShirt,
      trim: awayTrim,
      shorts: awayShorts,
      keeper: awayKeeper,
      abbr: (awayClub?.abbr || 'VIS').toUpperCase()
    },
    clashResolved
  };
}

/**
 * Mapeia eventos puros do motor minuto a minuto para vinhetas do visor com
 * prioridade (impede atrasos em 2x/4x — eventos críticos interrompem menores).
 */
export function mapEventToVisorScene(ev) {
  if (!ev || !ev.type) return null;

  if (ev.type === 'goal') {
    return {
      scene: 'goal',
      subtype: ev.kind || 'placed',
      side: ev.side === 'away' ? 'away' : 'home',
      actor: ev.scorer || '',
      min: ev.min || 0,
      priority: 90,
      durationMs: 2800
    };
  }

  if (ev.type === 'red_card') {
    return {
      scene: 'card',
      subtype: 'red',
      side: ev.side === 'away' ? 'away' : 'home',
      actor: ev.actor || '',
      min: ev.min || 0,
      priority: 85,
      durationMs: 2500
    };
  }

  if (ev.type === 'chance') {
    if (ev.kind === 'woodwork') {
      return {
        scene: 'post',
        subtype: 'woodwork',
        side: ev.side === 'away' ? 'away' : 'home',
        actor: ev.actor || '',
        min: ev.min || 0,
        priority: 65,
        durationMs: 2200
      };
    }
    if (ev.kind === 'save') {
      return {
        scene: 'save',
        subtype: 'save',
        side: ev.side === 'away' ? 'away' : 'home',
        actor: ev.actor || '',
        min: ev.min || 0,
        priority: 62,
        durationMs: 2100
      };
    }
    return null;
  }

  if (ev.type === 'yellow_card') {
    return {
      scene: 'card',
      subtype: 'yellow',
      side: ev.side === 'away' ? 'away' : 'home',
      actor: ev.actor || '',
      min: ev.min || 0,
      priority: 55,
      durationMs: 1900
    };
  }

  if (ev.type === 'halftime') {
    return {
      scene: 'whistle',
      subtype: 'halftime',
      side: 'home',
      actor: '',
      min: 45,
      priority: 80,
      durationMs: 2400
    };
  }

  if (ev.type === 'fulltime') {
    return {
      scene: 'whistle',
      subtype: 'fulltime',
      side: 'home',
      actor: '',
      min: 90,
      priority: 95,
      durationMs: 3200
    };
  }

  return null;
}

/* ==========================================================================
   PRIMITIVAS PIXEL-ART 2D (COORDENADAS INTEIRAS, ZERO BORRÃO)
   ========================================================================== */
function cleanAscii(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function pxText(ctx, text, x, y, color = '#ffffff', size = 8, align = 'center', shadow = true) {
  ctx.font = `bold ${size}px "Courier New", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (shadow) {
    ctx.fillStyle = '#090f1d';
    ctx.fillText(text, rx + 1, ry + 1);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, rx, ry);
}

function drawBall(ctx, x, y, spin = 0, scale = 1) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const s = Math.max(1, Math.round(scale));
  // Sombra no chão quando perto do gramado
  pxRect(ctx, rx - 2 * s, ry - 2 * s, 4 * s, 4 * s, '#0f172a');
  pxRect(ctx, rx - 1 * s, ry - 2 * s, 2 * s, 4 * s, '#f8fafc');
  pxRect(ctx, rx - 2 * s, ry - 1 * s, 4 * s, 2 * s, '#f8fafc');
  const dotOff = (Math.floor(spin) % 2) === 0 ? 0 : -1 * s;
  pxRect(ctx, rx + dotOff, ry - 1 * s, 1 * s, 1 * s, '#0f172a');
  pxRect(ctx, rx - 1 * s - dotOff, ry, 1 * s, 1 * s, '#0f172a');
}

function drawPlayer(ctx, x, y, kit, options = {}) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const step = Math.floor(options.step || 0) % 4;
  const facing = options.facing || 1;
  const armsUp = Boolean(options.armsUp);
  const dive = options.dive || 0; // -1 esq, 1 dir
  const skin = options.skin || '#f4c29f';
  const hair = options.hair || '#291c14';
  const shirt = options.isKeeper ? kit.keeper : kit.shirt;
  const trim = options.isKeeper ? '#0f172a' : kit.trim;
  const shorts = options.isKeeper ? '#0f172a' : kit.shorts;

  if (dive !== 0) {
    // Goleiro em ponte horizontal
    const dir = dive > 0 ? 1 : -1;
    pxRect(ctx, rx - 8, ry + 5, 16, 2, 'rgba(0,0,0,0.28)');
    pxRect(ctx, rx - 6, ry - 2, 12, 5, '#0f172a');
    pxRect(ctx, rx - 5, ry - 1, 10, 3, shirt);
    // Cabeça
    pxRect(ctx, rx + dir * 5, ry - 3, 4, 4, skin);
    pxRect(ctx, rx + dir * 5, ry - 4, 4, 2, hair);
    // Luvas esticadas
    pxRect(ctx, rx + dir * 9, ry - 4, 3, 3, '#f8fafc');
    // Pernas
    pxRect(ctx, rx - dir * 8, ry, 4, 2, shorts);
    pxRect(ctx, rx - dir * 10, ry + 1, 3, 2, '#f8fafc');
    return;
  }

  // Sombra
  pxRect(ctx, rx - 4, ry + 1, 8, 2, 'rgba(0,0,0,0.32)');

  // Pernas (ciclo de corrida 4 frames)
  const legOffL = step === 1 ? -1 : step === 3 ? 1 : 0;
  const legOffR = -legOffL;
  pxRect(ctx, rx - 3, ry - 4 + legOffL, 2, 4, skin);
  pxRect(ctx, rx + 1, ry - 4 + legOffR, 2, 4, skin);
  pxRect(ctx, rx - 3, ry - 1 + legOffL, 2, 2, '#111827');
  pxRect(ctx, rx + 1, ry - 1 + legOffR, 2, 2, '#111827');

  // Calção
  pxRect(ctx, rx - 4, ry - 7, 8, 3, '#0f172a');
  pxRect(ctx, rx - 3, ry - 6, 6, 2, shorts);

  // Camisa (com detalhe de listra/faixa)
  pxRect(ctx, rx - 4, ry - 13, 8, 6, '#0f172a');
  pxRect(ctx, rx - 3, ry - 12, 6, 5, shirt);
  pxRect(ctx, rx - 3, ry - 10, 6, 1, trim);

  // Braços
  if (armsUp) {
    pxRect(ctx, rx - 6, ry - 16, 2, 5, shirt);
    pxRect(ctx, rx + 4, ry - 16, 2, 5, shirt);
    pxRect(ctx, rx - 6, ry - 17, 2, 2, options.isKeeper ? '#f8fafc' : skin);
    pxRect(ctx, rx + 4, ry - 17, 2, 2, options.isKeeper ? '#f8fafc' : skin);
  } else {
    pxRect(ctx, rx - 5, ry - 12, 1, 4, shirt);
    pxRect(ctx, rx + 4, ry - 12, 1, 4, shirt);
    if (options.isKeeper) {
      pxRect(ctx, rx - 6, ry - 9, 2, 2, '#f8fafc');
      pxRect(ctx, rx + 4, ry - 9, 2, 2, '#f8fafc');
    }
  }

  // Cabeça
  pxRect(ctx, rx - 3, ry - 18, 6, 5, '#0f172a');
  pxRect(ctx, rx - 2, ry - 17, 4, 4, skin);
  pxRect(ctx, rx - 2, ry - 18, 4, 2, hair);
  // Olho indicando direção
  pxRect(ctx, rx + (facing > 0 ? 1 : -2), ry - 15, 1, 1, '#0f172a');
}

function drawReferee(ctx, x, y, cardType = 'yellow', raised = false) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxRect(ctx, rx - 4, ry + 1, 8, 2, 'rgba(0,0,0,0.34)');
  pxRect(ctx, rx - 3, ry - 4, 2, 5, '#111827');
  pxRect(ctx, rx + 1, ry - 4, 2, 5, '#111827');
  pxRect(ctx, rx - 4, ry - 7, 8, 3, '#0f172a');
  pxRect(ctx, rx - 4, ry - 13, 8, 6, '#0f172a');
  pxRect(ctx, rx - 3, ry - 12, 6, 5, '#1e293b');
  pxRect(ctx, rx - 1, ry - 12, 2, 5, '#facc15');
  pxRect(ctx, rx - 3, ry - 18, 6, 5, '#0f172a');
  pxRect(ctx, rx - 2, ry - 17, 4, 4, '#f4c29f');
  pxRect(ctx, rx - 2, ry - 18, 4, 2, '#334155');

  if (raised) {
    pxRect(ctx, rx + 4, ry - 18, 2, 7, '#1e293b');
    const cardColor = cardType === 'red' ? '#ef4444' : '#facc15';
    pxRect(ctx, rx + 3, ry - 25, 6, 8, '#0f172a');
    pxRect(ctx, rx + 4, ry - 24, 4, 6, cardColor);
  }
}

/* ==========================================================================
   CENÁRIO DE ESTÁDIO 16-BIT + ARQUIBANCADA + PLACAS PARÓDIA ROTATIVAS
   ========================================================================== */
function drawStadiumBackdrop(ctx, tick, kits, sponsors, options = {}) {
  const scrollBoards = options.scrollBoards !== false;
  const cheer = Boolean(options.cheer);

  // Céu noturno/entardecer SNES
  pxRect(ctx, 0, 0, LOGICAL_W, 18, '#0b1530');
  pxRect(ctx, 0, 14, LOGICAL_W, 6, '#13244a');

  // Refletores
  [28, 128, 228].forEach(lx => {
    pxRect(ctx, lx - 6, 2, 12, 4, '#475569');
    pxRect(ctx, lx - 5, 3, 10, 2, '#fef9c3');
    pxRect(ctx, lx - 1, 6, 2, 8, '#334155');
  });

  // Arquibancada com torcedores pixelados nas cores dos dois clubes
  pxRect(ctx, 0, 18, LOGICAL_W, 20, '#1e293b');
  pxRect(ctx, 0, 24, LOGICAL_W, 1, '#334155');
  pxRect(ctx, 0, 31, LOGICAL_W, 1, '#334155');

  const crowdColors = [
    kits.home.shirt,
    kits.home.trim,
    kits.away.shirt,
    kits.away.trim,
    '#facc15',
    '#e2e8f0',
    '#94a3b8'
  ];
  for (let row = 0; row < 3; row++) {
    const baseY = 20 + row * 6;
    for (let x = 2; x < LOGICAL_W - 2; x += 5) {
      const seed = (x * 7 + row * 19) % crowdColors.length;
      const jump = cheer
        ? (((tick >> 2) + x + row) % 2 === 0 ? -1 : 0)
        : (((tick >> 4) + x + row) % 5 === 0 ? -1 : 0);
      pxRect(ctx, x, baseY + jump, 3, 3, crowdColors[seed]);
      pxRect(ctx, x + 1, baseY - 1 + jump, 1, 1, '#f4c29f');
    }
  }

  // Faixa de placas publicitárias paródia à beira do gramado (y = 38..49)
  pxRect(ctx, 0, 38, LOGICAL_W, 12, '#090f1d');
  const list = sponsors && sponsors.length > 0 ? sponsors : DEFAULT_SPONSORS;
  const boardW = 86;
  const totalW = list.length * boardW;
  const offset = scrollBoards ? Math.floor((tick * 0.65) % totalW) : 0;

  for (let i = -1; i <= Math.ceil(LOGICAL_W / boardW) + 1; i++) {
    const idx = ((i % list.length) + list.length) % list.length;
    const bx = i * boardW - (offset % boardW);
    const sp = list[(idx + Math.floor(offset / boardW)) % list.length];
    if (bx + boardW < 0 || bx > LOGICAL_W) continue;
    pxRect(ctx, bx + 1, 39, boardW - 2, 10, sp.bg || '#1e293b');
    pxRect(ctx, bx + 1, 39, boardW - 2, 1, '#64748b');
    pxText(ctx, cleanAscii(sp.short || sp.brand).slice(0, 14), bx + boardW / 2, 44.5, sp.fg || '#facc15', 6.5, 'center', false);
  }
  pxRect(ctx, 0, 49, LOGICAL_W, 1, '#e2e8f0');

  // Gramado listrado em 2 tons de verde SNES (y = 50..128)
  const stripeW = 24;
  for (let x = 0; x < LOGICAL_W; x += stripeW) {
    const isLight = ((x / stripeW) | 0) % 2 === 0;
    pxRect(ctx, x, 50, stripeW, LOGICAL_H - 50, isLight ? '#15803d' : '#166534');
  }

  // Linha lateral superior e marcação central
  pxRect(ctx, 0, 52, LOGICAL_W, 1, 'rgba(255,255,255,0.65)');
  pxRect(ctx, 0, 124, LOGICAL_W, 1, 'rgba(255,255,255,0.45)');
}

function drawSideGoalPost(ctx, side, shakeX = 0) {
  // side === 'right' (gol na direita) ou 'left' (gol na esquerda)
  if (side === 'right') {
    const gx = 232 + shakeX;
    // Rede
    pxRect(ctx, gx + 2, 62, 18, 42, 'rgba(241, 245, 249, 0.22)');
    for (let y = 65; y < 104; y += 5) pxRect(ctx, gx + 2, y, 18, 1, 'rgba(255,255,255,0.35)');
    for (let x = gx + 5; x < gx + 20; x += 5) pxRect(ctx, x, 62, 1, 42, 'rgba(255,255,255,0.35)');
    // Traves brancas com contorno
    pxRect(ctx, gx, 60, 3, 45, '#f8fafc');
    pxRect(ctx, gx, 60, 20, 3, '#f8fafc');
    pxRect(ctx, gx + 18, 60, 2, 45, '#cbd5e1');
  } else {
    const gx = 6 + shakeX;
    pxRect(ctx, gx, 62, 18, 42, 'rgba(241, 245, 249, 0.22)');
    for (let y = 65; y < 104; y += 5) pxRect(ctx, gx, y, 18, 1, 'rgba(255,255,255,0.35)');
    for (let x = gx + 3; x < gx + 18; x += 5) pxRect(ctx, x, 62, 1, 42, 'rgba(255,255,255,0.35)');
    pxRect(ctx, gx + 17, 60, 3, 45, '#f8fafc');
    pxRect(ctx, gx, 60, 20, 3, '#f8fafc');
    pxRect(ctx, gx, 60, 2, 45, '#cbd5e1');
  }
}

/* ==========================================================================
   CENAS INDIVIDUAIS DO VISOR DE PARTIDA
   ========================================================================== */
function drawPreMatchScene(ctx, tick, kits, caption) {
  const style = caption?.style || 'classico';

  if (style === 'debochado') {
    // JoséTV: Estúdio/Live moderno roxo-escuro com chat colorido rolando à direita
    pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#140c29');
    pxRect(ctx, 0, 0, LOGICAL_W, 18, '#2e1065');
    pxRect(ctx, 0, 18, LOGICAL_W, 2, '#a855f7');

    // Badge AO VIVO
    if ((tick >> 3) % 2 === 0) {
      pxRect(ctx, 8, 5, 36, 9, '#dc2626');
      pxText(ctx, 'LIVE', 26, 9.5, '#ffffff', 7, 'center', false);
    }
    pxText(ctx, cleanAscii(caption?.channelName || 'JOSETV AO VIVO'), 136, 9.5, '#facc15', 8, 'center');

    // Parede gamer LED
    pxRect(ctx, 10, 26, 152, 62, '#1e1b4b');
    pxRect(ctx, 10, 26, 152, 2, '#38bdf8');
    // Prateleira com troféu mini
    pxRect(ctx, 20, 42, 34, 3, '#475569');
    pxRect(ctx, 32, 33, 8, 9, '#facc15');
    // Apresentador com headset e boné
    const mouth = (tick >> 2) % 2 === 0 ? 2 : 1;
    pxRect(ctx, 64, 52, 34, 36, '#0f172a');
    pxRect(ctx, 66, 54, 30, 34, '#3b82f6');
    pxRect(ctx, 72, 34, 18, 18, '#f4c29f');
    pxRect(ctx, 70, 30, 22, 6, '#dc2626'); // Boné
    pxRect(ctx, 88, 34, 8, 2, '#dc2626');
    pxRect(ctx, 70, 38, 3, 9, '#0f172a'); // Fone
    pxRect(ctx, 89, 38, 3, 9, '#0f172a');
    pxRect(ctx, 76, 40, 2, 2, '#0f172a');
    pxRect(ctx, 84, 40, 2, 2, '#0f172a');
    pxRect(ctx, 78, 46, 6, mouth, '#7f1d1d');
    // Microfone condensador
    pxRect(ctx, 102, 64, 6, 12, '#334155');
    pxRect(ctx, 104, 76, 2, 12, '#94a3b8');

    // Painel de Chat da Live à direita
    pxRect(ctx, 168, 26, 80, 62, '#090d1a');
    pxRect(ctx, 168, 26, 80, 10, '#312e81');
    pxText(ctx, 'CHAT AO VIVO', 208, 31, '#e0e7ff', 6.5, 'center', false);
    const chatCols = ['#38bdf8', '#4ade80', '#facc15', '#f472b6', '#fb923c'];
    for (let i = 0; i < 6; i++) {
      const cy = 40 + ((i * 8 + (tick >> 2)) % 46);
      pxRect(ctx, 172, cy, 14, 3, chatCols[i % chatCols.length]);
      pxRect(ctx, 189, cy, 40 + ((i * 11) % 16), 3, '#cbd5e1');
    }
  } else if (style === 'radio') {
    // Transatlântica 100,3: Cabine de rádio vintage com dial e VU Meter pulsando
    pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#1c1208');
    pxRect(ctx, 0, 0, LOGICAL_W, 18, '#78350f');
    pxRect(ctx, 0, 18, LOGICAL_W, 2, '#facc15');
    pxText(ctx, 'TRANSATLANTICA 100,3 FM', 128, 9.5, '#fef08a', 8, 'center');

    // Janela da cabine para o estádio
    pxRect(ctx, 12, 24, 232, 26, '#0f172a');
    pxRect(ctx, 14, 42, 228, 8, '#15803d');
    // Locutor empolgado + microfone de mesa
    const talk = (tick >> 1) % 2 === 0 ? 3 : 1;
    pxRect(ctx, 26, 54, 34, 34, '#334155');
    pxRect(ctx, 34, 36, 18, 18, '#f4c29f');
    pxRect(ctx, 32, 34, 22, 5, '#475569'); // Fone de cabine
    pxRect(ctx, 32, 39, 3, 8, '#0f172a');
    pxRect(ctx, 51, 39, 3, 8, '#0f172a');
    pxRect(ctx, 38, 42, 2, 2, '#0f172a');
    pxRect(ctx, 45, 42, 2, 2, '#0f172a');
    pxRect(ctx, 39, 48, 7, talk, '#991b1b');
    // Microfone espuma vermelha
    pxRect(ctx, 64, 58, 8, 11, '#dc2626');
    pxRect(ctx, 67, 69, 2, 19, '#cbd5e1');

    // Painel do Dial + VU Meter pulsando
    pxRect(ctx, 88, 54, 154, 34, '#090d16');
    pxRect(ctx, 90, 56, 150, 12, '#1e293b');
    pxText(ctx, 'FM 88  94  [100.3]  104  108', 165, 62, '#facc15', 6.5, 'center', false);
    for (let b = 0; b < 14; b++) {
      const h = 3 + Math.abs(Math.round(Math.sin(tick * 0.45 + b * 0.8) * 11));
      const col = h > 11 ? '#ef4444' : h > 7 ? '#facc15' : '#22c55e';
      pxRect(ctx, 94 + b * 10, 85 - h, 7, h, col);
    }
  } else {
    // Rede Blob: Bancada de TV aberta clássica azul/prata anos 90
    pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#0c1c3a');
    for (let y = 20; y < 90; y += 6) {
      pxRect(ctx, 0, y, LOGICAL_W, 2, 'rgba(56, 189, 248, 0.12)');
    }
    pxRect(ctx, 0, 0, LOGICAL_W, 18, '#1d4ed8');
    pxRect(ctx, 0, 18, LOGICAL_W, 2, '#facc15');
    // Logo estilizado Rede Blob
    pxRect(ctx, 10, 4, 10, 10, '#f8fafc');
    pxRect(ctx, 12, 6, 6, 6, '#38bdf8');
    pxRect(ctx, 14, 8, 2, 2, '#facc15');
    pxText(ctx, 'REDE BLOB ESPORTES', 132, 9.5, '#ffffff', 8, 'center');

    // Telão atrás com cores dos dois clubes
    pxRect(ctx, 16, 28, 72, 42, '#090f1d');
    pxRect(ctx, 18, 30, 32, 38, kits.home.shirt);
    pxRect(ctx, 54, 30, 32, 38, kits.away.shirt);
    pxText(ctx, kits.home.abbr, 34, 49, getLum(kits.home.shirt) > 165 ? '#0f172a' : '#ffffff', 8, 'center', false);
    pxText(ctx, kits.away.abbr, 70, 49, getLum(kits.away.shirt) > 165 ? '#0f172a' : '#ffffff', 8, 'center', false);

    // Narrador de terno na bancada
    const mouth = (tick >> 2) % 2 === 0 ? 2 : 1;
    pxRect(ctx, 126, 52, 40, 28, '#1e293b'); // Terno
    pxRect(ctx, 142, 52, 8, 16, '#f8fafc'); // Camisa
    pxRect(ctx, 145, 54, 2, 13, '#dc2626'); // Gravata
    pxRect(ctx, 137, 32, 18, 20, '#f4c29f');
    pxRect(ctx, 136, 29, 20, 6, '#64748b'); // Cabelo grisalho clássico
    pxRect(ctx, 141, 39, 2, 2, '#0f172a');
    pxRect(ctx, 149, 39, 2, 2, '#0f172a');
    pxRect(ctx, 143, 46, 6, mouth, '#7f1d1d');
    // Bancada
    pxRect(ctx, 96, 76, 148, 14, '#334155');
    pxRect(ctx, 96, 76, 148, 2, '#94a3b8');
  }

  // Tarja inferior de legenda da cabine
  pxRect(ctx, 0, 90, LOGICAL_W, 38, '#050a14');
  pxRect(ctx, 0, 90, LOGICAL_W, 2, '#facc15');
  pxText(ctx, cleanAscii(caption?.line1 || `${kits.home.abbr} x ${kits.away.abbr}`), 128, 103, '#4ade80', 8.5, 'center');
  pxText(ctx, cleanAscii(caption?.line2 || 'TRANSMISSAO AO VIVO!'), 128, 117, '#f8fafc', 7.5, 'center');
}

function drawIdleMatchScene(ctx, tick, kits, matchState, sponsors) {
  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: true, cheer: false });

  // Linhas de meio-campo e áreas
  pxRect(ctx, 128, 52, 1, 73, 'rgba(255,255,255,0.6)');
  pxRect(ctx, 116, 76, 25, 1, 'rgba(255,255,255,0.45)');
  pxRect(ctx, 116, 100, 25, 1, 'rgba(255,255,255,0.45)');
  pxRect(ctx, 116, 76, 1, 25, 'rgba(255,255,255,0.45)');
  pxRect(ctx, 140, 76, 1, 25, 'rgba(255,255,255,0.45)');

  drawSideGoalPost(ctx, 'left');
  drawSideGoalPost(ctx, 'right');

  // Centro de ação responde à Pressão/Momento (momentum 0..100)
  const mom = Math.max(15, Math.min(85, matchState.momentum ?? 50));
  const actionCenterX = 48 + ((mom - 15) / 70) * 160;
  const ballX = actionCenterX + Math.sin(tick * 0.14) * 34;
  const ballY = 88 + Math.cos(tick * 0.19) * 17;

  // Goleiros nas duas pontas
  drawPlayer(ctx, 26, 86 + Math.sin(tick * 0.08) * 5, kits.home, { isKeeper: true, facing: 1 });
  drawPlayer(ctx, 230, 86 + Math.cos(tick * 0.08) * 5, kits.away, { isKeeper: true, facing: -1 });

  // 3 jogadores de linha de cada lado acompanhando a bola
  const step = tick * 0.25;
  const homePositions = [
    { x: Math.max(46, ballX - 28), y: 74 + Math.sin(tick * 0.12) * 8 },
    { x: Math.max(54, ballX - 9), y: ballY + 2 },
    { x: Math.min(208, actionCenterX + 18), y: 106 + Math.cos(tick * 0.11) * 6 }
  ];
  const awayPositions = [
    { x: Math.min(210, ballX + 26), y: 76 + Math.cos(tick * 0.13) * 8 },
    { x: Math.min(204, ballX + 11), y: ballY - 2 },
    { x: Math.max(48, actionCenterX - 20), y: 108 + Math.sin(tick * 0.1) * 6 }
  ];

  const allPlayers = [
    ...homePositions.map((p, i) => ({ ...p, kit: kits.home, facing: 1, step: step + i })),
    ...awayPositions.map((p, i) => ({ ...p, kit: kits.away, facing: -1, step: step + i + 1 }))
  ].sort((a, b) => a.y - b.y);

  for (const p of allPlayers) {
    drawPlayer(ctx, p.x, p.y, p.kit, { facing: p.facing, step: p.step });
  }

  drawBall(ctx, ballX, ballY - 2, tick * 0.4, 1);

  // Selo discreto de publicidade paródia no canto superior direito a cada ciclo
  const adCycle = tick % 240;
  if (adCycle >= 140 && adCycle <= 230) {
    const list = sponsors && sponsors.length > 0 ? sponsors : DEFAULT_SPONSORS;
    const sp = list[Math.floor(tick / 240) % list.length];
    pxRect(ctx, 144, 4, 108, 12, 'rgba(5, 10, 20, 0.88)');
    pxRect(ctx, 144, 4, 108, 1, '#facc15');
    pxText(ctx, `OF.: ${cleanAscii(sp.short || sp.brand).slice(0, 14)}`, 198, 10.5, '#fef08a', 6.5, 'center', false);
  }
}

function drawGoalScene(ctx, progress, tick, kits, v, sponsors) {
  const isHome = v.side === 'home';
  const atkKit = isHome ? kits.home : kits.away;
  const defKit = isHome ? kits.away : kits.home;
  const sub = v.subtype || 'placed';

  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false, cheer: progress > 0.52 });

  // Área do gol na direita (câmera de ataque unificada para máxima clareza)
  pxRect(ctx, 178, 56, 56, 1, 'rgba(255,255,255,0.65)');
  pxRect(ctx, 178, 116, 56, 1, 'rgba(255,255,255,0.65)');
  pxRect(ctx, 178, 56, 1, 61, 'rgba(255,255,255,0.65)');
  drawSideGoalPost(ctx, 'right');

  const hitT = 0.56;
  const pMove = Math.min(1, progress / hitT);
  const scored = progress >= hitT;

  // Trajetória específica por tipo de gol
  let strikerX = 110 + pMove * 64;
  let strikerY = 92;
  let ballX = strikerX + 8;
  let ballY = strikerY - 2;
  let keeperDive = 0;

  if (sub === 'long_shot') {
    strikerX = 68 + Math.min(1, pMove * 2) * 18;
    strikerY = 94;
    const bT = Math.max(0, (progress - 0.16) / (hitT - 0.16));
    ballX = 88 + Math.min(1, bT) * 154;
    ballY = 92 - Math.sin(Math.min(1, bT) * Math.PI) * 26 - Math.min(1, bT) * 14;
    if (bT > 0.15 && !scored) {
      pxRect(ctx, ballX - 18, ballY - 1, 14, 2, '#f97316');
      pxRect(ctx, ballX - 10, ballY, 8, 2, '#facc15');
    }
    keeperDive = bT > 0.45 ? 1 : 0;
  } else if (sub === 'header') {
    const crossT = Math.min(1, progress / 0.34);
    const jumpOff = progress > 0.25 && progress < 0.58 ? -12 : 0;
    strikerX = 188;
    strikerY = 88 + jumpOff;
    drawPlayer(ctx, 128, 114, atkKit, { facing: 1, step: tick * 0.2 });
    if (progress < 0.34) {
      ballX = 132 + crossT * 58;
      ballY = 110 - Math.sin(crossT * Math.PI) * 44 - crossT * 34;
    } else {
      const hT = Math.min(1, (progress - 0.34) / (hitT - 0.34));
      ballX = 190 + hT * 52;
      ballY = 74 + hT * 18;
    }
    keeperDive = progress > 0.4 ? -1 : 0;
  } else if (sub === 'counter') {
    strikerX = 42 + pMove * 140;
    strikerY = 88;
    drawPlayer(ctx, Math.max(20, strikerX - 28), 94, defKit, { facing: 1, step: tick * 0.45 });
    const sT = Math.max(0, (progress - 0.36) / (hitT - 0.36));
    ballX = progress < 0.36 ? strikerX + 7 : 152 + Math.min(1, sT) * 90;
    ballY = 88 - Math.min(1, sT) * 12;
    keeperDive = sT > 0.35 ? 1 : 0;
  } else if (sub === 'penalty') {
    pxRect(ctx, 186, 87, 3, 2, '#ffffff');
    strikerX = 158 + Math.min(1, progress / 0.28) * 26;
    strikerY = 88;
    const pT = Math.max(0, (progress - 0.28) / (hitT - 0.28));
    ballX = progress < 0.28 ? 186 : 186 + Math.min(1, pT) * 56;
    ballY = 87 - Math.min(1, pT) * 15;
    keeperDive = pT > 0.2 ? -1 : 0;
  } else if (sub === 'keeper_error') {
    strikerX = 132 + Math.min(1, pMove * 1.4) * 24;
    strikerY = 92;
    const kT = Math.max(0, (progress - 0.2) / (hitT - 0.2));
    ballX = 156 + Math.min(1, kT) * 86;
    ballY = 93;
    keeperDive = 0;
  } else {
    strikerX = 128 + Math.min(1, pMove * 1.3) * 44;
    strikerY = 90;
    const cT = Math.max(0, (progress - 0.26) / (hitT - 0.26));
    ballX = progress < 0.26 ? strikerX + 6 : 166 + Math.min(1, cT) * 76;
    ballY = 90 - Math.min(1, cT) * 16;
    keeperDive = cT > 0.3 ? 1 : 0;
  }

  // Zagueiro + Goleiro + Atacante
  if (sub !== 'penalty') {
    drawPlayer(ctx, 166, 102, defKit, { facing: -1, step: tick * 0.2 });
  }
  drawPlayer(ctx, 224, keeperDive !== 0 ? 92 : 86, defKit, { isKeeper: true, facing: -1, dive: keeperDive });
  drawPlayer(ctx, strikerX, strikerY, atkKit, { facing: 1, step: tick * 0.35, armsUp: scored });

  // Bola no fundo da rede após o impacto
  drawBall(ctx, scored ? 241 : ballX, scored ? 82 + Math.sin(tick * 0.5) * 3 : ballY, tick * 0.6, 1);

  if (scored) {
    // Flash na rede + confetes + banner GOOOOL!
    if (progress < 0.72) {
      pxRect(ctx, 234, 62, 18, 42, 'rgba(250, 204, 21, 0.38)');
    }
    const confettiColors = [atkKit.shirt, atkKit.trim, '#facc15', '#ffffff'];
    for (let i = 0; i < 24; i++) {
      const cx = (i * 19 + tick * 3) % LOGICAL_W;
      const cy = (i * 13 + tick * 2) % 90;
      pxRect(ctx, cx, cy, 3, 2, confettiColors[i % confettiColors.length]);
    }

    const bannerBg = atkKit.shirt;
    const bannerFg = getLum(bannerBg) > 165 ? '#0f172a' : '#ffffff';
    pxRect(ctx, 22, 18, 212, 30, '#090f1d');
    pxRect(ctx, 24, 20, 208, 26, bannerBg);
    pxRect(ctx, 24, 20, 208, 2, '#facc15');
    pxRect(ctx, 24, 44, 208, 2, '#facc15');
    pxText(ctx, `GOOOOL DO ${atkKit.abbr}!`, 128, 30, bannerFg, 11, 'center', getLum(bannerBg) <= 165);
    const subTxt = v.actor ? `${cleanAscii(v.actor)} ${v.min}'` : `${v.min}'`;
    pxText(ctx, subTxt, 128, 40, '#fef08a', 7.5, 'center');
  }
}

function drawPostScene(ctx, progress, tick, kits, v, sponsors) {
  const isHome = v.side === 'home';
  const atkKit = isHome ? kits.home : kits.away;
  const defKit = isHome ? kits.away : kits.home;
  const hitT = 0.48;
  const shakeX = progress >= hitT && progress < 0.78 ? ((Math.floor(tick) % 2 === 0) ? 2 : -2) : 0;

  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false });
  drawSideGoalPost(ctx, 'right', shakeX);

  drawPlayer(ctx, 134, 92, atkKit, { facing: 1, step: tick * 0.3 });
  drawPlayer(ctx, 224, 88, defKit, { isKeeper: true, facing: -1, dive: progress > 0.35 ? 1 : 0 });

  let bx;
  let by;
  if (progress < hitT) {
    const t = progress / hitT;
    bx = 142 + t * 90;
    by = 90 - t * 28;
  } else {
    const t = (progress - hitT) / (1 - hitT);
    bx = 232 - t * 44;
    by = 62 + t * 38;
  }
  drawBall(ctx, bx, by, tick * 0.7, 1);

  if (progress >= hitT && progress < 0.74) {
    // Faíscas do impacto metálico na trave
    pxRect(ctx, 228, 56, 4, 4, '#facc15');
    pxRect(ctx, 236, 58, 3, 3, '#ffffff');
    pxRect(ctx, 226, 65, 3, 3, '#f97316');
  }

  if (progress >= hitT) {
    pxRect(ctx, 56, 20, 144, 24, '#090f1d');
    pxRect(ctx, 58, 22, 140, 20, '#b45309');
    pxText(ctx, 'NA TRAVE!!', 128, 32, '#fef08a', 10.5, 'center');
  }
}

function drawSaveScene(ctx, progress, tick, kits, v, sponsors) {
  const isHome = v.side === 'home';
  const atkKit = isHome ? kits.home : kits.away;
  const defKit = isHome ? kits.away : kits.home;
  const saveT = 0.46;

  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false });
  drawSideGoalPost(ctx, 'right');

  drawPlayer(ctx, 142, 92, atkKit, { facing: 1, step: tick * 0.25 });

  const keeperY = progress > 0.25 ? 78 : 88;
  drawPlayer(ctx, 222, keeperY, defKit, { isKeeper: true, facing: -1, dive: progress > 0.25 ? 1 : 0 });

  let bx;
  let by;
  if (progress < saveT) {
    const t = progress / saveT;
    bx = 148 + t * 78;
    by = 90 - t * 14;
  } else {
    const t = (progress - saveT) / (1 - saveT);
    bx = 226 - t * 28;
    by = 76 - t * 36;
  }
  drawBall(ctx, bx, by, tick * 0.7, 1);

  if (progress >= saveT) {
    if (progress < 0.68) {
      pxRect(ctx, 224, 71, 8, 8, 'rgba(255,255,255,0.75)');
    }
    pxRect(ctx, 48, 20, 160, 24, '#090f1d');
    pxRect(ctx, 50, 22, 156, 20, '#0284c7');
    pxText(ctx, `DEFESACA ${defKit.abbr}!`, 128, 32, '#ffffff', 9.5, 'center');
  }
}

function drawCardScene(ctx, progress, tick, kits, v, sponsors) {
  const isHome = v.side === 'home';
  const targetKit = isHome ? kits.home : kits.away;
  const isRed = v.subtype === 'red';

  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false });

  // Câmera fechada no gramado: árbitro avança e ergue o cartão
  const refX = 86 + Math.min(1, progress * 2.1) * 32;
  const raised = progress >= 0.36;
  drawReferee(ctx, refX, 94, isRed ? 'red' : 'yellow', raised);
  drawPlayer(ctx, 154, 94, targetKit, { facing: -1, step: 0 });

  if (raised) {
    // Cartão ampliado em destaque à direita
    pxRect(ctx, 196, 56, 24, 34, '#090f1d');
    pxRect(ctx, 198, 58, 20, 30, isRed ? '#ef4444' : '#facc15');
    pxRect(ctx, 200, 60, 5, 10, 'rgba(255,255,255,0.35)');

    pxRect(ctx, 36, 18, 184, 26, '#090f1d');
    pxRect(ctx, 38, 20, 180, 22, isRed ? '#b91c1c' : '#a16207');
    pxText(ctx, isRed ? `EXPULSO! (${targetKit.abbr})` : `AMARELO (${targetKit.abbr})`, 128, 28, '#ffffff', 8.5, 'center');
    if (v.actor) {
      pxText(ctx, cleanAscii(v.actor), 128, 38, '#fef08a', 7, 'center');
    }
  }
}

function drawWhistleScene(ctx, tick, kits, v, matchState, sponsors) {
  const isFull = v.subtype === 'fulltime';
  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false, cheer: isFull });
  drawReferee(ctx, 128, 98, 'yellow', false);

  pxRect(ctx, 32, 22, 192, 42, '#090f1d');
  pxRect(ctx, 34, 24, 188, 38, isFull ? '#065f46' : '#1e3a8a');
  pxRect(ctx, 34, 24, 188, 2, '#facc15');
  pxRect(ctx, 34, 60, 188, 2, '#facc15');
  pxText(ctx, isFull ? 'FIM DE JOGO!' : 'INTERVALO (45\')', 128, 36, '#facc15', 10, 'center');
  pxText(ctx, `${kits.home.abbr} ${matchState.hg} x ${matchState.ag} ${kits.away.abbr}`, 128, 51, '#ffffff', 9.5, 'center');
}

/* ==========================================================================
   DISPUTA DE PÊNALTIS COBRANÇA A COBRANÇA (CÂMERA CLÁSSICA ATRÁS DO BATEDOR)
   ========================================================================== */
function drawPenaltyShootoutScene(ctx, tick, kits, penState, sponsors) {
  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false, cheer: penState.phase === 'result' && penState.lastKick?.scored });

  // Trave frontal centralizada (câmera atrás do batedor)
  const gx = 74;
  const gy = 38;
  const gw = 108;
  const gh = 40;

  // Rede frontal
  pxRect(ctx, gx + 2, gy + 2, gw - 4, gh - 2, 'rgba(15, 23, 42, 0.38)');
  for (let x = gx + 8; x < gx + gw - 4; x += 8) pxRect(ctx, x, gy + 2, 1, gh - 2, 'rgba(255,255,255,0.28)');
  for (let y = gy + 6; y < gy + gh; y += 6) pxRect(ctx, gx + 2, y, gw - 4, 1, 'rgba(255,255,255,0.28)');

  // Postes e travessão
  const postShake = penState.phase === 'result' && penState.lastKick?.outcome === 'post' && penState.progress < 0.7
    ? ((Math.floor(tick) % 2 === 0) ? 2 : -2)
    : 0;
  pxRect(ctx, gx + postShake, gy, 4, gh, '#f8fafc');
  pxRect(ctx, gx + gw - 4 + postShake, gy, 4, gh, '#f8fafc');
  pxRect(ctx, gx + postShake, gy, gw, 4, '#f8fafc');

  // Linha de gol e marca da cal
  pxRect(ctx, 20, 78, 216, 1, 'rgba(255,255,255,0.75)');
  pxRect(ctx, 125, 108, 6, 3, '#ffffff');

  const kick = penState.activeKick;
  if (!kick) {
    // Tela de abertura ou encerramento dos pênaltis
    pxRect(ctx, 34, 10, 188, 24, '#090f1d');
    pxRect(ctx, 36, 12, 184, 20, '#0f172a');
    pxRect(ctx, 36, 12, 184, 2, '#facc15');
    pxText(ctx, cleanAscii(penState.bannerTitle || 'DISPUTA DE PENALTIS!'), 128, 22, '#facc15', 8.5, 'center');
    return;
  }

  const isHomeKick = kick.side === 'home';
  const kickerKit = isHomeKick ? kits.home : kits.away;
  const keeperKit = isHomeKick ? kits.away : kits.home;

  const p = penState.progress; // 0..1 durante o chute
  const kickT = 0.34;
  const impactT = 0.62;

  const cornerX = { left: 90, center: 128, right: 166 };
  const targetX = cornerX[kick.targetCorner] || 128;
  const diveX = cornerX[kick.keeperDive] || 128;

  // Goleiro se movendo na linha antes do chute e saltando depois
  let keeperX = 128 + Math.sin(tick * 0.25) * 8;
  let keeperY = 77;
  let keeperDive = 0;

  if (p >= kickT) {
    const t = Math.min(1, (p - kickT) / (impactT - kickT));
    keeperX = 128 + (diveX - 128) * t;
    if (kick.keeperDive === 'left') keeperDive = -1;
    else if (kick.keeperDive === 'right') keeperDive = 1;
    keeperY = 74;
  }
  drawPlayer(ctx, keeperX, keeperY, keeperKit, { isKeeper: true, dive: keeperDive });

  // Batedor correndo até a marca da cal
  const runT = Math.min(1, p / kickT);
  const kickerX = 124 + runT * 2;
  const kickerY = 126 - runT * 14;
  drawPlayer(ctx, kickerX, kickerY, kickerKit, {
    facing: 1,
    step: p < kickT ? tick * 0.45 : 0,
    armsUp: p >= impactT && kick.scored
  });

  // Bola
  let bx = 128;
  let by = 108;
  let bScale = 1;
  if (p >= kickT) {
    const flightT = Math.min(1, (p - kickT) / (impactT - kickT));
    bx = 128 + (targetX - 128) * flightT;
    let endY = 56;
    if (kick.outcome === 'miss') endY = 22;
    else if (kick.outcome === 'post') {
      bx = 128 + ((kick.targetCorner === 'left' ? gx + 2 : gx + gw - 2) - 128) * flightT;
      endY = 46;
    } else if (kick.outcome === 'save') {
      endY = 66;
    }
    by = 108 + (endY - 108) * flightT;
    bScale = flightT < 0.5 ? 1 : 1;

    if (p >= impactT) {
      const postT = (p - impactT) / (1 - impactT);
      if (kick.outcome === 'save') {
        bx += (kick.keeperDive === 'left' ? -22 : 22) * postT;
        by += 10 * postT;
      } else if (kick.outcome === 'post') {
        bx += (kick.targetCorner === 'left' ? -18 : 18) * postT;
        by += 22 * postT;
      } else if (kick.outcome === 'miss') {
        by -= 16 * postT;
      } else {
        by += 12 * postT;
      }
    }
  }
  drawBall(ctx, bx, by, tick * 0.7, bScale);

  // Banner superior com cobrador e resultado
  pxRect(ctx, 18, 5, 220, 18, 'rgba(5, 10, 20, 0.92)');
  pxRect(ctx, 18, 5, 220, 1, kickerKit.shirt);
  const kickLabel = kick.isSuddenDeath ? `ALT #${kick.round - 5}` : `${kick.round}a COBR.`;
  if (p < impactT) {
    pxText(ctx, `${kickLabel} • ${kickerKit.abbr}: ${cleanAscii(kick.scorer)}`, 128, 14, '#f8fafc', 7.5, 'center', false);
  } else {
    const resMap = {
      goal: { txt: `GOL! ${kickerKit.abbr} (${kick.phAfter}x${kick.paAfter})`, col: '#4ade80' },
      save: { txt: `DEFENDEU ${keeperKit.abbr}! (${kick.phAfter}x${kick.paAfter})`, col: '#38bdf8' },
      post: { txt: `NA TRAVE! (${kick.phAfter}x${kick.paAfter})`, col: '#facc15' },
      miss: { txt: `PARA FORA! (${kick.phAfter}x${kick.paAfter})`, col: '#f43f5e' }
    };
    const r = resMap[kick.outcome] || resMap.goal;
    pxText(ctx, r.txt, 128, 14, r.col, 8, 'center', false);
  }
}

/* ==========================================================================
   CONTROLADOR PRINCIPAL DO VISOR DE PARTIDA
   ========================================================================== */
export function createMatchVisorController(canvasEl) {
  let canvas = canvasEl || null;
  let ctx = canvas ? canvas.getContext('2d') : null;
  if (ctx) ctx.imageSmoothingEnabled = false;

  let rafId = null;
  let nextTicks = createFrameClock();
  let tick = 0;
  let destroyed = false;

  let kits = resolveMatchKitColors(null, null);
  let sponsors = DEFAULT_SPONSORS;
  let matchState = {
    minute: 0,
    hg: 0,
    ag: 0,
    momentum: 50,
    speed: 1,
    paused: false,
    isHalftime: false,
    completed: false
  };

  let activeVignette = null; // { scene, subtype, side, actor, min, priority, startedAt, durationMs, caption }
  let penaltyMode = false;
  let penaltyState = {
    activeKick: null,
    lastKick: null,
    phase: 'intro',
    startedAt: 0,
    durationMs: 2000,
    progress: 0,
    bannerTitle: 'DISPUTA DE PENALTIS!'
  };

  function setupCanvas(el) {
    canvas = el || null;
    if (!canvas) {
      ctx = null;
      return;
    }
    if (canvas.width !== LOGICAL_W) canvas.width = LOGICAL_W;
    if (canvas.height !== LOGICAL_H) canvas.height = LOGICAL_H;
    ctx = canvas.getContext('2d');
    if (ctx) ctx.imageSmoothingEnabled = false;
  }

  function renderFrame(now) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    if (penaltyMode) {
      if (penaltyState.activeKick) {
        const elapsed = now - penaltyState.startedAt;
        penaltyState.progress = Math.max(0, Math.min(1, elapsed / Math.max(400, penaltyState.durationMs)));
        if (penaltyState.progress >= 0.62) {
          penaltyState.phase = 'result';
          penaltyState.lastKick = penaltyState.activeKick;
        }
      }
      drawPenaltyShootoutScene(ctx, tick, kits, penaltyState, sponsors);
      return;
    }

    if (activeVignette) {
      const elapsed = now - activeVignette.startedAt;
      const progress = Math.max(0, Math.min(1, elapsed / Math.max(400, activeVignette.durationMs)));

      if (activeVignette.scene === 'prematch') {
        drawPreMatchScene(ctx, tick, kits, activeVignette.caption);
      } else if (activeVignette.scene === 'goal') {
        drawGoalScene(ctx, progress, tick, kits, activeVignette, sponsors);
      } else if (activeVignette.scene === 'post') {
        drawPostScene(ctx, progress, tick, kits, activeVignette, sponsors);
      } else if (activeVignette.scene === 'save') {
        drawSaveScene(ctx, progress, tick, kits, activeVignette, sponsors);
      } else if (activeVignette.scene === 'card') {
        drawCardScene(ctx, progress, tick, kits, activeVignette, sponsors);
      } else if (activeVignette.scene === 'whistle') {
        drawWhistleScene(ctx, tick, kits, activeVignette, matchState, sponsors);
      }

      if (elapsed >= activeVignette.durationMs && activeVignette.scene !== 'whistle') {
        activeVignette = null;
      }
      return;
    }

    drawIdleMatchScene(ctx, tick, kits, matchState, sponsors);
  }

  function loop(ts) {
    if (destroyed) return;
    rafId = window.requestAnimationFrame(loop);
    const ticks = nextTicks(ts);
    if (ticks === 0) return;
    if (!matchState.paused || penaltyMode || activeVignette?.scene === 'prematch' || activeVignette?.scene === 'whistle') {
      tick += ticks;
    }
    renderFrame(ts);
  }

  function ensureRunning() {
    if (destroyed || rafId !== null || !canvas) return;
    nextTicks = createFrameClock();
    rafId = window.requestAnimationFrame(loop);
  }

  setupCanvas(canvasEl);

  return {
    attachCanvas(el) {
      setupCanvas(el);
      if (el) ensureRunning();
    },

    configure(cfg = {}) {
      kits = resolveMatchKitColors(cfg.homeClub, cfg.awayClub);
      if (Array.isArray(cfg.sponsorBoards) && cfg.sponsorBoards.length > 0) {
        sponsors = cfg.sponsorBoards;
      }
      ensureRunning();
    },

    setMatchState(next = {}) {
      matchState = { ...matchState, ...next };
      if (next.isHalftime === false && activeVignette?.subtype === 'halftime') {
        activeVignette = null;
      }
    },

    playPreMatch(caption, durationMs = 2600) {
      penaltyMode = false;
      activeVignette = {
        scene: 'prematch',
        subtype: caption?.style || 'classico',
        priority: 45,
        startedAt: performance.now(),
        durationMs,
        caption
      };
      ensureRunning();
    },

    skipPreMatch() {
      if (activeVignette && activeVignette.scene === 'prematch') {
        activeVignette = null;
      }
    },

    triggerEvent(ev) {
      if (penaltyMode) return;
      const mapped = mapEventToVisorScene(ev);
      if (!mapped) return;

      const now = performance.now();
      const speedFactor = matchState.speed >= 4 ? 0.55 : matchState.speed >= 2 ? 0.78 : 1;
      const scaledDuration = Math.max(950, Math.round(mapped.durationMs * speedFactor));

      if (activeVignette) {
        const elapsed = now - activeVignette.startedAt;
        const stillPlaying = elapsed < activeVignette.durationMs;
        if (stillPlaying && mapped.priority < activeVignette.priority) {
          return;
        }
      }

      activeVignette = {
        ...mapped,
        startedAt: now,
        durationMs: scaledDuration
      };
      ensureRunning();
    },

    startPenaltyShootout(bannerTitle = 'DISPUTA DE PENALTIS!') {
      penaltyMode = true;
      activeVignette = null;
      penaltyState = {
        activeKick: null,
        lastKick: null,
        phase: 'intro',
        startedAt: performance.now(),
        durationMs: 1200,
        progress: 0,
        bannerTitle
      };
      ensureRunning();
    },

    playPenaltyKick(kick, durationMs = 2100) {
      penaltyMode = true;
      activeVignette = null;
      penaltyState = {
        activeKick: kick,
        lastKick: penaltyState.lastKick,
        phase: 'kick',
        startedAt: performance.now(),
        durationMs,
        progress: 0,
        bannerTitle: ''
      };
      ensureRunning();
    },

    finishPenaltyShootout(winnerAbbr, ph, pa) {
      penaltyMode = true;
      penaltyState = {
        activeKick: null,
        lastKick: { scored: true },
        phase: 'result',
        startedAt: performance.now(),
        durationMs: 3000,
        progress: 1,
        bannerTitle: `${winnerAbbr} VENCE (${ph}x${pa})!`
      };
      ensureRunning();
    },

    getKitSummary() {
      return kits;
    },

    destroy() {
      destroyed = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      canvas = null;
      ctx = null;
    }
  };
}

/* ==========================================================================
   PALCO PIXEL-ART DE COMEMORAÇÃO DE TÍTULO (TODAS AS COMPETIÇÕES)
   ========================================================================== */
function drawPixelTrophy(ctx, cx, bottomY, titleKey) {
  const paletteMap = {
    serieA:   { main: '#facc15', hi: '#fef08a', dark: '#ca8a04', base: '#78350f', crown: false },
    serieB:   { main: '#cbd5e1', hi: '#f8fafc', dark: '#64748b', base: '#334155', crown: false },
    serieC:   { main: '#d97706', hi: '#fdba74', dark: '#92400e', base: '#451a03', crown: false },
    serieD:   { main: '#94a3b8', hi: '#cbd5e1', dark: '#475569', base: '#1e293b', crown: false },
    cup:      { main: '#f59e0b', hi: '#fef08a', dark: '#b45309', base: '#1e293b', crown: false, cupStyle: true },
    supercup: { main: '#facc15', hi: '#ffffff', dark: '#b45309', base: '#451a03', crown: true }
  };
  const pal = paletteMap[titleKey] || paletteMap.serieA;

  // Pedestal
  pxRect(ctx, cx - 12, bottomY - 5, 24, 5, '#0f172a');
  pxRect(ctx, cx - 11, bottomY - 4, 22, 3, pal.base);
  pxRect(ctx, cx - 5, bottomY - 3, 10, 1, pal.main);

  // Haste
  pxRect(ctx, cx - 3, bottomY - 13, 6, 8, pal.dark);
  pxRect(ctx, cx - 2, bottomY - 13, 3, 8, pal.main);

  if (pal.crown) {
    // Supercopa imponente com coroa no topo
    pxRect(ctx, cx - 13, bottomY - 30, 26, 17, '#0f172a');
    pxRect(ctx, cx - 12, bottomY - 29, 24, 15, pal.main);
    pxRect(ctx, cx - 9, bottomY - 28, 5, 13, pal.hi);
    pxRect(ctx, cx - 16, bottomY - 27, 4, 10, pal.dark);
    pxRect(ctx, cx + 12, bottomY - 27, 4, 10, pal.dark);
    // Coroa
    pxRect(ctx, cx - 9, bottomY - 35, 18, 5, pal.main);
    pxRect(ctx, cx - 9, bottomY - 38, 3, 3, pal.hi);
    pxRect(ctx, cx - 1, bottomY - 39, 3, 4, pal.hi);
    pxRect(ctx, cx + 6, bottomY - 38, 3, 3, pal.hi);
  } else if (pal.cupStyle) {
    // Copa Nacional (cálice dourado esguio com alças altas)
    pxRect(ctx, cx - 10, bottomY - 31, 20, 18, '#0f172a');
    pxRect(ctx, cx - 9, bottomY - 30, 18, 16, pal.main);
    pxRect(ctx, cx - 6, bottomY - 29, 4, 14, pal.hi);
    pxRect(ctx, cx - 14, bottomY - 29, 4, 11, pal.main);
    pxRect(ctx, cx + 10, bottomY - 29, 4, 11, pal.main);
    pxRect(ctx, cx - 12, bottomY - 32, 24, 3, pal.hi);
  } else {
    // Taças das Séries A, B, C e D (mesma silhueta mudando metal)
    pxRect(ctx, cx - 11, bottomY - 29, 22, 16, '#0f172a');
    pxRect(ctx, cx - 10, bottomY - 28, 20, 14, pal.main);
    pxRect(ctx, cx - 7, bottomY - 27, 4, 12, pal.hi);
    pxRect(ctx, cx - 15, bottomY - 26, 4, 8, pal.dark);
    pxRect(ctx, cx + 11, bottomY - 26, 4, 8, pal.dark);
    pxRect(ctx, cx - 11, bottomY - 30, 22, 2, pal.hi);
  }
}

export function createTitleCelebrationController(canvasEl, config = {}) {
  const canvas = canvasEl;
  const ctx = canvas ? canvas.getContext('2d') : null;
  if (canvas) {
    canvas.width = LOGICAL_W;
    canvas.height = LOGICAL_H;
  }
  if (ctx) ctx.imageSmoothingEnabled = false;

  const club = config.club || { name: 'Campeão', abbr: 'CMP', crest: { c1: '#10b981', c2: '#facc15', c3: '#ffffff' } };
  const cands = getClubPaletteCandidates(club);
  const c1 = cands[0] || '#10b981';
  const c2 = cands[1] || '#facc15';
  const c3 = cands[2] || '#f8fafc';
  const kit = { shirt: c1, trim: c2, shorts: getLum(c1) > 175 ? '#111827' : '#f8fafc', keeper: '#facc15' };
  const titleKey = config.titleKey || 'serieA';
  const compLabel = cleanAscii(config.competitionName || 'CAMPEAO NACIONAL');
  const clubLabel = cleanAscii(club.name || 'CAMPEAO').slice(0, 22);
  const yearLabel = String(config.year || 2026);

  const confetti = Array.from({ length: 48 }, (_, i) => ({
    x: (i * 23) % LOGICAL_W,
    y: (i * 17) % LOGICAL_H,
    vy: 0.7 + (i % 4) * 0.35,
    vx: ((i % 3) - 1) * 0.3,
    col: [c1, c2, c3, '#facc15', '#ffffff'][i % 5]
  }));

  const fireworks = [
    { x: 46, y: 26, phase: 0, col: '#facc15' },
    { x: 210, y: 24, phase: 16, col: c1 },
    { x: 128, y: 18, phase: 32, col: '#38bdf8' },
    { x: 82, y: 30, phase: 48, col: c2 },
    { x: 176, y: 30, phase: 60, col: '#4ade80' }
  ];

  let rafId = null;
  let nextTicks = createFrameClock();
  let tick = 0;
  let destroyed = false;

  function draw(ticks) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    // Céu festivo de estádio
    pxRect(ctx, 0, 0, LOGICAL_W, 56, '#070d1f');
    pxRect(ctx, 0, 40, LOGICAL_W, 16, '#0f1c3d');

    // Fogos de artifício pixel-art
    for (const fw of fireworks) {
      const fTick = (tick + fw.phase) % 70;
      if (fTick < 30) {
        const radius = fTick * 0.85;
        for (let a = 0; a < 8; a++) {
          const ang = (a * Math.PI) / 4;
          const fx = fw.x + Math.cos(ang) * radius;
          const fy = fw.y + Math.sin(ang) * radius;
          pxRect(ctx, fx, fy, 2, 2, fTick % 4 < 2 ? fw.col : '#ffffff');
        }
      }
    }

    // Arquibancada vibrando
    pxRect(ctx, 0, 56, LOGICAL_W, 18, '#1e293b');
    for (let x = 2; x < LOGICAL_W - 2; x += 6) {
      const jump = ((tick >> 2) + x) % 2 === 0 ? -1 : 0;
      pxRect(ctx, x, 60 + jump, 4, 4, (x % 12 === 2) ? c1 : c2);
      pxRect(ctx, x + 2, 67 - jump, 3, 4, (x % 18 === 2) ? '#facc15' : '#f8fafc');
    }

    // Gramado
    for (let x = 0; x < LOGICAL_W; x += 24) {
      pxRect(ctx, x, 74, 24, 54, ((x / 24) | 0) % 2 === 0 ? '#15803d' : '#166534');
    }

    // Palco / Pódio retrô central
    pxRect(ctx, 52, 82, 152, 20, '#090f1d');
    pxRect(ctx, 54, 84, 148, 16, c1);
    pxRect(ctx, 54, 84, 148, 3, '#facc15');
    pxRect(ctx, 54, 97, 148, 3, c2);
    pxText(ctx, `${cleanAscii(club.abbr)} • ${yearLabel}`, 128, 92, getLum(c1) > 165 ? '#0f172a' : '#ffffff', 8, 'center', getLum(c1) <= 165);

    // Jogadores comemorando em cima do palco
    const jumpA = (tick >> 2) % 2 === 0 ? -3 : 0;
    const jumpB = ((tick >> 2) + 1) % 2 === 0 ? -3 : 0;
    drawPlayer(ctx, 76, 84 + jumpA, kit, { armsUp: true, facing: 1 });
    drawPlayer(ctx, 98, 84 + jumpB, kit, { armsUp: true, facing: 1 });
    drawPlayer(ctx, 158, 84 + jumpB, kit, { armsUp: true, facing: -1 });
    drawPlayer(ctx, 180, 84 + jumpA, kit, { armsUp: true, facing: -1 });

    // Taça pixel-art oficial no centro do palco com brilho pulsando
    const trophyLift = (tick >> 3) % 2 === 0 ? -1 : 0;
    drawPixelTrophy(ctx, 128, 84 + trophyLift, titleKey);
    if ((tick >> 2) % 3 === 0) {
      pxRect(ctx, 114, 50, 2, 2, '#ffffff');
      pxRect(ctx, 142, 54, 2, 2, '#fef08a');
    }

    // Chuva contínua de confetes
    for (const cf of confetti) {
      cf.y += cf.vy * ticks;
      cf.x += (cf.vx + Math.sin(tick * 0.08 + cf.y * 0.1) * 0.25) * ticks;
      if (cf.y > LOGICAL_H) {
        cf.y = -2;
        cf.x = Math.random() * LOGICAL_W;
      }
      if (cf.x < 0) cf.x = LOGICAL_W - 1;
      if (cf.x >= LOGICAL_W) cf.x = 0;
      pxRect(ctx, cf.x, cf.y, 2, 2, cf.col);
    }

    // Faixa inferior CAMPEÃO
    pxRect(ctx, 0, 104, LOGICAL_W, 24, '#050a14');
    pxRect(ctx, 0, 104, LOGICAL_W, 2, '#facc15');
    pxText(ctx, `${compLabel} ${yearLabel}`, 128, 112, '#facc15', 7.5, 'center');
    pxText(ctx, clubLabel, 128, 121, '#ffffff', 8.5, 'center');
  }

  function loop(ts) {
    if (destroyed) return;
    rafId = window.requestAnimationFrame(loop);
    const ticks = nextTicks(ts);
    if (ticks === 0) return;
    tick += ticks;
    draw(ticks);
  }

  return {
    start() {
      if (destroyed || !canvas || rafId !== null) return;
      nextTicks = createFrameClock();
      rafId = window.requestAnimationFrame(loop);
    },
    destroy() {
      destroyed = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  };
}