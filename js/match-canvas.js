/* ==========================================================================
   VISOR RETRÔ EM CANVAS 2D PIXEL-ART (512x256 • ZERO GIFs / ZERO LIBS)
   Sprint 7 (v0.9): Pré-jogo por emissora, animação idle com Pressão/Momento
   e placas paródia, melhores momentos (gols, trave, defesas, cartões),
   disputa de pênaltis cobrança a cobrança e comemoração de títulos.
   ========================================================================== */

import { COLOR_TV_LEVEL, OLD_TV_LEVEL, RADIO_LEVEL, SUPER_LEVEL } from './broadcast.js';
import { hexToRgb, renderCrest } from './crests.js';
import { getClubKits, getKeeperKit, getKitPixelRuns, getSleeveColors, normalizeKit, renderShirtSvg, resolveMatchKits } from './kits.js';

// As cenas são posicionadas em 256 x 128 unidades; cada unidade tem 2 x 2 pixels do canvas.
// Desenho em meia unidade (0,5) usa a resolução inteira, de 512 x 256.
const LOGICAL_W = 256;
const LOGICAL_H = 128;
const PIXEL_SCALE = 2;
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
   CORES E UNIFORMES DA PARTIDA
   ========================================================================== */
const INK = '#0f172a';

function getLum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
}

/** Uniforme pronto para o visor: shirt e trim colorem torcida e faixas; o resto veste os jogadores. */
function buildSprite(kit) {
  return {
    kit,
    shirt: kit.c[0],
    trim: kit.c[1] || kit.col || kit.sh[0],
    runs: getKitPixelRuns(kit),
    sleeves: getSleeveColors(kit),
    socks: kit.c[0]
  };
}

/** Uniformes, goleiros e juiz da partida, no formato usado pelas cenas do visor. */
export function resolveMatchKitColors(homeClub, awayClub, kitChoice = null) {
  const match = resolveMatchKits(homeClub, awayClub, kitChoice);
  const side = ({ uniform, kit, keeperHex }, club, fallbackAbbr) => ({
    ...buildSprite(kit),
    uniform,
    keeper: buildSprite(getKeeperKit(null, keeperHex)),
    club,
    abbr: (club?.abbr || fallbackAbbr).toUpperCase()
  });
  return {
    home: side(match.home, homeClub, 'MAN'),
    away: side(match.away, awayClub, 'VIS'),
    referee: { ...buildSprite(normalizeKit({ d: 's', c: [match.refereeHex], sh: ['#111827'] })), socks: '#111827' },
    isSimilar: match.isSimilar,
    clashResolved: match.home.uniform === 2 || match.away.uniform === 2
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

const snap = v => Math.round(v * PIXEL_SCALE) / PIXEL_SCALE;

function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(snap(x), snap(y), snap(w), snap(h));
}

/** Prepara o canvas em resolução inteira, com as coordenadas em unidades da cena. */
function prepareCanvas(canvas) {
  const width = LOGICAL_W * PIXEL_SCALE;
  const height = LOGICAL_H * PIXEL_SCALE;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(PIXEL_SCALE, 0, 0, PIXEL_SCALE, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  return ctx;
}

/** Contorno de elipse feito de pixels (círculo central e brilho dos refletores). */
function pxEllipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  const seen = new Set();
  const steps = Math.ceil((rx + ry) * 7);
  for (let i = 0; i < steps; i++) {
    const ang = (i / steps) * Math.PI * 2;
    const x = snap(cx + Math.cos(ang) * rx);
    const y = snap(cy + Math.sin(ang) * ry);
    const key = x * 1000 + y;
    if (seen.has(key)) continue;
    seen.add(key);
    ctx.fillRect(x, y, 0.5, 0.5);
  }
}

function pxText(ctx, text, x, y, color = '#ffffff', size = 8, align = 'center', shadow = true) {
  ctx.font = `bold ${size}px "Courier New", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const rx = snap(x);
  const ry = snap(y);
  if (shadow) {
    ctx.fillStyle = '#090f1d';
    ctx.fillText(text, rx + 1, ry + 1);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, rx, ry);
}

const BALL_ROWS = ['..####..', '.#wwww#.', '#wwwwww#', '#wwwwww#', '#wwwwwg#', '#wwwwgg#', '.#gggg#.', '..####..'];
const BALL_PATCHES = [[[3, 3], [1, 2], [6, 5]], [[4, 2], [2, 5], [6, 3]], [[4, 4], [2, 2], [5, 6]], [[3, 4], [5, 2], [1, 5]]];

function drawBall(ctx, x, y, spin = 0, scale = 1) {
  const s = Math.max(1, Math.round(scale)) / 2;
  const left = snap(x) - 4 * s;
  const top = snap(y) - 4 * s;
  const inks = { '#': INK, w: '#f8fafc', g: '#cbd5e1' };
  BALL_ROWS.forEach((row, j) => {
    for (let i = 0; i < 8; i++) if (inks[row[i]]) pxRect(ctx, left + i * s, top + j * s, s, s, inks[row[i]]);
  });
  const frame = ((Math.floor(spin) % 4) + 4) % 4;
  BALL_PATCHES[frame].forEach(([i, j], n) => pxRect(ctx, left + i * s, top + j * s, n === 0 ? 2 * s : s, n === 0 ? 2 * s : s, INK));
}

// Aparências de jogador e torcedor: pele, sombra da pele e cabelo
const LOOKS = [
  { skin: '#f4c29f', shade: '#d99a73', hair: '#291c14' },
  { skin: '#8d5a3a', shade: '#6f4329', hair: '#120c08' },
  { skin: '#d9a066', shade: '#b57d47', hair: '#1c1410' },
  { skin: '#5f3b26', shade: '#472a1a', hair: '#0b0705' },
  { skin: '#f0c8a8', shade: '#d19f7a', hair: '#a16207' }
];

const LIGHT = 'rgba(255,255,255,0.22)';
const SHADE = 'rgba(8,12,28,0.24)';

/**
 * Jogador ou juiz, com 2 pixels por unidade. (x, y) é o ponto entre os pés.
 * options: facing (1 ou -1), step (fase da corrida), armsUp, dive (-1, 0 ou 1),
 * isKeeper, look (índice de LOOKS), card (cor do cartão erguido).
 */
function drawPlayer(ctx, x, y, side, options = {}) {
  const sprite = options.isKeeper ? side.keeper : side;
  const { kit, runs, sleeves, socks } = sprite;
  const look = LOOKS[(options.look || 0) % LOOKS.length];
  const originX = snap(x);
  const originY = snap(y);
  // Medidas em pixels do canvas, a partir de (x, y)
  const px = (dx, dy, w, h, color) => pxRect(ctx, originX + dx / 2, originY + dy / 2, w / 2, h / 2, color);

  if (options.dive) {
    drawDivingKeeper(px, options.dive > 0 ? 1 : -1, sprite, look);
    return;
  }

  const facing = options.facing === -1 ? -1 : 1;
  const flip = (dx, dy, w, h, color) => px(facing > 0 ? dx : -dx - w, dy, w, h, color);
  const phase = Math.floor(options.step || 0) % 4;
  const stride = phase === 1 ? 1 : phase === 3 ? -1 : 0;
  const bob = stride === 0 ? 0 : -1; // o corpo sobe 1 pixel na passada

  // Sombra
  px(-9, 1, 18, 3, 'rgba(0,0,0,0.30)');
  px(-6, 0, 12, 5, 'rgba(0,0,0,0.18)');

  // Pernas: a de trás primeiro
  const leg = (dx, swing) => {
    const lift = swing < 0 ? -2 : 0;
    const foot = dx + swing * 3;
    flip(dx - 1, -9, 5, 5, INK);
    flip(foot - 1, -5 + lift, 5, 6, INK);
    flip(dx, -9, 3, 4, look.skin);
    flip(foot, -5 + lift, 3, 4, socks);
    flip(foot, -1 + lift, 4, 2, '#0b0f1a');
    flip(foot + 3, -1 + lift, 1, 1, '#64748b');
  };
  leg(-4, -stride);
  leg(1, stride);

  // Calção
  const [shorts, stripe] = kit.sh;
  px(-7, -16 + bob, 14, 9, INK);
  px(-6, -15 + bob, 12, 7, shorts);
  if (stripe) {
    px(-6, -15 + bob, 2, 7, stripe);
    px(4, -15 + bob, 2, 7, stripe);
  }
  px(-1, -10 + bob, 2, 3, INK);
  px(-6, -9 + bob, 5, 1, SHADE);
  px(1, -9 + bob, 5, 1, SHADE);

  // Braços
  const hand = options.isKeeper ? '#f8fafc' : look.skin;
  const armDown = (dx, sleeve, swing) => {
    px(dx - 1, -26 + bob, 5, 12 + swing, INK);
    px(dx, -25 + bob, 3, 5, sleeve);
    px(dx, -20 + bob, 3, 3 + swing, look.skin);
    px(dx, -17 + bob + swing, 3, 2, hand);
  };
  const armUp = (dx, sleeve) => {
    px(dx - 1, -37, 5, 15, INK);
    px(dx, -28, 3, 5, sleeve);
    px(dx, -34, 3, 6, look.skin);
    px(dx, -36, 3, 3, hand);
  };
  if (options.armsUp) armUp(-10, sleeves[0]);
  else armDown(-10, sleeves[0], stride > 0 ? 1 : 0);
  if (options.armsUp || options.card) armUp(7, sleeves[1]);
  else armDown(7, sleeves[1], stride < 0 ? 1 : 0);

  // Camisa
  px(-7, -27 + bob, 14, 12, INK);
  for (const run of runs) px(-6 + run.x, -26 + bob + run.y, run.w, 1, run.hex);
  px(-6, -26 + bob, 1, 10, LIGHT);
  if (getLum(kit.c[0]) < 45 && kit.c.length === 1) {
    // Camisa preta lisa: um pouco de luz nos ombros e no peito, para não virar um borrão
    px(-6, -26 + bob, 12, 2, LIGHT);
    px(-5, -24 + bob, 4, 5, 'rgba(255,255,255,0.12)');
  }
  px(4, -26 + bob, 2, 10, SHADE);
  px(-6, -17 + bob, 12, 1, SHADE);
  if (kit.col) {
    px(-3, -26 + bob, 6, 1, kit.col);
    if (kit.neck === 'v') px(-1, -25 + bob, 2, 1, kit.col);
  }

  // Cabeça
  px(-3, -28 + bob, 6, 2, look.shade);
  px(-6, -38 + bob, 12, 11, INK);
  px(-5, -36 + bob, 10, 8, look.skin);
  flip(-5, -36 + bob, 2, 7, look.shade);
  px(-5, -37 + bob, 10, 3, look.hair);
  flip(-5, -35 + bob, 3, 4, look.hair);
  flip(-3, -32 + bob, 1, 2, look.shade);
  flip(0, -33 + bob, 1, 2, INK);
  flip(3, -33 + bob, 1, 2, INK);
  flip(1, -29 + bob, 3, 1, look.shade);

  if (options.card) {
    px(5, -49, 8, 12, INK);
    px(6, -48, 6, 10, options.card);
    px(7, -47, 1, 6, 'rgba(255,255,255,0.5)');
  }
}

/** Goleiro na horizontal, esticado para o lado do salto. */
function drawDivingKeeper(px, dir, { kit, sleeves, socks, shirt }, look) {
  const to = (dx, dy, w, h, color) => px(dir > 0 ? dx : -dx - w, dy, w, h, color);
  px(-17, 11, 34, 3, 'rgba(0,0,0,0.26)');
  // Pernas, a de cima dobrada
  to(-22, -4, 12, 5, INK);
  to(-21, -3, 4, 3, '#0b0f1a');
  to(-18, -3, 5, 3, socks);
  to(-13, -3, 4, 3, look.skin);
  to(-20, 1, 11, 5, INK);
  to(-19, 2, 3, 3, '#0b0f1a');
  to(-16, 2, 4, 3, socks);
  to(-12, 2, 3, 3, look.skin);
  // Calção e camisa
  to(-11, -6, 8, 13, INK);
  to(-10, -5, 7, 11, kit.sh[0]);
  to(-4, -7, 14, 14, INK);
  to(-3, -6, 12, 12, shirt);
  to(-3, -6, 12, 1, LIGHT);
  to(-3, 4, 12, 2, SHADE);
  // Braços e luvas
  to(8, -10, 13, 5, INK);
  to(8, -9, 5, 3, sleeves[0]);
  to(13, -9, 4, 3, look.skin);
  to(17, -10, 5, 5, INK);
  to(18, -9, 3, 3, '#f8fafc');
  to(8, 2, 11, 5, INK);
  to(8, 3, 4, 3, sleeves[1]);
  to(12, 3, 3, 3, look.skin);
  to(15, 2, 5, 5, INK);
  to(16, 3, 3, 3, '#f8fafc');
  // Cabeça
  to(8, -6, 11, 10, INK);
  to(9, -5, 9, 8, look.skin);
  to(9, -5, 9, 2, look.hair);
  to(9, -5, 2, 6, look.hair);
  to(13, -1, 1, 2, INK);
  to(16, -1, 1, 2, INK);
}

function drawReferee(ctx, x, y, referee, card = null) {
  drawPlayer(ctx, x, y, referee, { look: 2, facing: 1, card });
}

/* ==========================================================================
   CENÁRIO DE ESTÁDIO 16-BIT + ARQUIBANCADA + PLACAS PARÓDIA ROTATIVAS
   ========================================================================== */
const GRASS = [
  { base: '#15803d', dark: '#127036', light: '#1f9449' },
  { base: '#166534', dark: '#12562b', light: '#1c7a40' }
];

/** Número fixo entre 0 e 1 para cada posição: a textura não muda entre quadros. */
const noise = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function drawGrass(ctx, top) {
  const stripeW = 24;
  for (let x = 0; x < LOGICAL_W; x += stripeW) {
    const tone = GRASS[(x / stripeW) % 2];
    pxRect(ctx, x, top, stripeW, LOGICAL_H - top, tone.base);
  }
  for (let y = top; y < LOGICAL_H; y += 1) {
    for (let x = 0; x < LOGICAL_W; x += 1) {
      const n = noise(x, y);
      if (n > 0.16) continue;
      const tone = GRASS[Math.floor(x / stripeW) % 2];
      pxRect(ctx, x, y, 0.5, n < 0.08 ? 1 : 0.5, n < 0.1 ? tone.dark : tone.light);
    }
  }
  // Transição pontilhada entre as faixas do corte
  for (let x = stripeW; x < LOGICAL_W; x += stripeW) {
    const tone = GRASS[(x / stripeW) % 2];
    for (let y = top; y < LOGICAL_H; y += 1) pxRect(ctx, x - 0.5, y + (y % 2) * 0.5, 0.5, 0.5, tone.base);
  }
}

/** Parte fixa do estádio (céu, refletores, arquibancada vazia, gramado e linhas laterais). */
function drawStaticStadium(ctx) {
  const sky = ['#070d20', '#0a1228', '#0d1832', '#10203f', '#13284d', '#17305b'];
  sky.forEach((color, i) => {
    pxRect(ctx, 0, i * 3, LOGICAL_W, 3, color);
    if (i > 0) for (let x = 0; x < LOGICAL_W; x += 1) pxRect(ctx, x, i * 3 - 0.5, 0.5, 0.5, color);
  });
  for (let i = 0; i < 26; i++) pxRect(ctx, noise(i, 1) * LOGICAL_W, noise(i, 2) * 12, 0.5, 0.5, '#94a3b8');

  [28, 128, 228].forEach(lx => {
    for (let r = 9; r >= 5; r -= 2) pxRect(ctx, lx - r * 1.4, 4 - r * 0.5, r * 2.8, r, 'rgba(254,249,195,0.06)');
    pxRect(ctx, lx - 1, 6, 2, 12, '#334155');
    pxRect(ctx, lx - 1, 6, 0.5, 12, '#64748b');
    pxRect(ctx, lx - 8, 1.5, 16, 5, INK);
    pxRect(ctx, lx - 7.5, 2, 15, 4, '#475569');
    for (let i = 0; i < 5; i++) {
      pxRect(ctx, lx - 7 + i * 3, 2.5, 2, 1.5, '#fef9c3');
      pxRect(ctx, lx - 7 + i * 3, 4.5, 2, 1, '#fde68a');
    }
  });

  // Degraus da arquibancada
  pxRect(ctx, 0, 18, LOGICAL_W, 20, '#1e293b');
  [18, 24, 30, 36].forEach(y => {
    pxRect(ctx, 0, y, LOGICAL_W, 0.5, '#475569');
    pxRect(ctx, 0, y + 0.5, LOGICAL_W, 1, '#263449');
  });
  for (let x = 42; x < LOGICAL_W; x += 86) pxRect(ctx, x, 18, 3, 20, '#334155');

  drawGrass(ctx, 50);
  pxRect(ctx, 0, 50, LOGICAL_W, 1.5, 'rgba(0,0,0,0.22)');
  pxRect(ctx, 0, 52, LOGICAL_W, 1, 'rgba(255,255,255,0.72)');
  pxRect(ctx, 0, 124, LOGICAL_W, 1, 'rgba(255,255,255,0.55)');
}

let staticStadium = null;

function getStaticStadium() {
  if (!staticStadium) {
    staticStadium = document.createElement('canvas');
    drawStaticStadium(prepareCanvas(staticStadium));
  }
  return staticStadium;
}

/** Torcida: a do mandante à esquerda, a do visitante à direita, com um pouco de mistura. */
function drawCrowd(ctx, tick, home, away, cheer, top = 19.5) {
  const others = ['#facc15', '#e2e8f0', '#94a3b8'];
  for (let row = 0; row < 3; row++) {
    const baseY = top + row * 6;
    for (let x = 2; x < LOGICAL_W - 3; x += 5) {
      if ((x - 42) % 86 >= 0 && (x - 42) % 86 < 3) continue; // corredor
      const n = noise(x, row);
      const pick = noise(x + 0.5, row + 7);
      const team = (x < LOGICAL_W / 2) === (n > 0.12) ? home : away;
      const color = pick < 0.55 ? team.shirt : pick < 0.85 ? team.trim : others[Math.floor(n * 30) % others.length];
      const look = LOOKS[Math.floor(n * 50) % LOOKS.length];
      const beat = cheer ? (tick >> 2) + x + row : (tick >> 4) + x + row;
      const isUp = cheer ? beat % 2 === 0 : beat % 5 === 0;
      const y = baseY - (isUp ? 1 : 0);
      const left = x + (n > 0.5 ? 0.5 : 0);
      pxRect(ctx, left, y + 1.5, 3.5, 3.5, color);
      pxRect(ctx, left, y + 4, 3.5, 1, SHADE);
      if (cheer && isUp) {
        pxRect(ctx, left - 0.5, y - 0.5, 0.5, 2.5, look.skin);
        pxRect(ctx, left + 3.5, y - 0.5, 0.5, 2.5, look.skin);
      }
      pxRect(ctx, left + 1, y, 1.5, 1.5, look.skin);
      pxRect(ctx, left + 1, y - 0.5, 1.5, 0.5, look.hair);
    }
  }
}

function drawStadiumBackdrop(ctx, tick, kits, sponsors, options = {}) {
  const scrollBoards = options.scrollBoards !== false;
  ctx.drawImage(getStaticStadium(), 0, 0, LOGICAL_W, LOGICAL_H);
  drawCrowd(ctx, tick, kits.home, kits.away, Boolean(options.cheer));

  // Faixa de placas publicitárias paródia à beira do gramado (y = 38..49)
  pxRect(ctx, 0, 38, LOGICAL_W, 12, '#090f1d');
  const list = sponsors && sponsors.length > 0 ? sponsors : DEFAULT_SPONSORS;
  const boardW = 86;
  const totalW = list.length * boardW;
  const offset = scrollBoards ? (tick * 0.65) % totalW : 0;

  for (let i = -1; i <= Math.ceil(LOGICAL_W / boardW) + 1; i++) {
    const idx = ((i % list.length) + list.length) % list.length;
    const bx = i * boardW - (offset % boardW);
    const sp = list[(idx + Math.floor(offset / boardW)) % list.length];
    if (bx + boardW < 0 || bx > LOGICAL_W) continue;
    pxRect(ctx, bx + 1, 39, boardW - 2, 10, sp.bg || '#1e293b');
    pxRect(ctx, bx + 1, 39, boardW - 2, 0.5, 'rgba(255,255,255,0.45)');
    pxRect(ctx, bx + 1, 48, boardW - 2, 1, 'rgba(0,0,0,0.3)');
    pxText(ctx, cleanAscii(sp.short || sp.brand).slice(0, 14), bx + boardW / 2, 44.5, sp.fg || '#facc15', 6.5, 'center', false);
  }
  pxRect(ctx, 0, 49, LOGICAL_W, 1, '#e2e8f0');
}

/** Gol visto de lado: side 'right' (à direita) ou 'left' (à esquerda). */
function drawSideGoalPost(ctx, side, shakeX = 0) {
  const isRight = side === 'right';
  const gx = (isRight ? 232 : 4) + shakeX;
  const mirror = (dx, w) => (isRight ? gx + dx : gx + 20 - dx - w);
  // Rede
  pxRect(ctx, mirror(2, 18), 62, 18, 42, 'rgba(241,245,249,0.14)');
  for (let y = 63.5; y < 104; y += 2.5) pxRect(ctx, mirror(2, 18), y, 18, 0.5, 'rgba(255,255,255,0.34)');
  for (let dx = 4; dx < 20; dx += 2.5) pxRect(ctx, mirror(dx, 0.5), 62, 0.5, 42, 'rgba(255,255,255,0.34)');
  // Traves: luz em cima, sombra embaixo e atrás
  pxRect(ctx, mirror(18.5, 1.5), 60, 1.5, 45, '#94a3b8');
  pxRect(ctx, gx, 60, 20, 2.5, '#f8fafc');
  pxRect(ctx, gx, 62, 20, 0.5, '#94a3b8');
  pxRect(ctx, mirror(0, 3), 60, 3, 45, '#f8fafc');
  pxRect(ctx, mirror(2.5, 0.5), 62.5, 0.5, 42.5, '#94a3b8');
  pxRect(ctx, mirror(-1, 5), 104.5, 5, 1, 'rgba(0,0,0,0.3)');
}

/* ==========================================================================
   CENAS INDIVIDUAIS DO VISOR DE PARTIDA
   ========================================================================== */
const MAX_SVG_SPRITES = 24;
const svgSprites = new Map();

/**
 * Desenho SVG do jogo convertido em sprite do visor, um pixel do canvas por ponto, com cache.
 * A conversão é assíncrona: devolve null até ficar pronta (alguns quadros) ou se falhar.
 * @param {string[]} [palette] cores permitidas; sem ela, valem as do próprio desenho
 */
function getSvgSprite(key, renderSvg, width, height, palette) {
  if (svgSprites.has(key)) return svgSprites.get(key);
  if (svgSprites.size >= MAX_SVG_SPRITES) svgSprites.clear();
  svgSprites.set(key, null);

  const image = new Image();
  image.onload = () => {
    const sprite = document.createElement('canvas');
    sprite.width = width;
    sprite.height = height;
    const spriteCtx = sprite.getContext('2d', { willReadFrequently: true });
    spriteCtx.drawImage(image, 0, 0, width, height);
    hardenPixels(spriteCtx, width, height, palette);
    svgSprites.set(key, sprite);
  };
  image.onerror = () => console.warn('[Visor] Desenho não pôde ser convertido:', key.slice(0, 40));
  const markup = renderSvg().trim().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  return null;
}

/** Tira a suavização das bordas: cada ponto fica cheio ou vazio e, com paleta, em uma das cores dela. */
function hardenPixels(ctx, width, height, palette) {
  const image = ctx.getImageData(0, 0, width, height);
  const colors = palette?.map(hexToRgb);
  for (let i = 0; i < image.data.length; i += 4) {
    const isSolid = image.data[i + 3] >= 128;
    image.data[i + 3] = isSolid ? 255 : 0;
    if (!isSolid || !colors) continue;
    const distance = c => (c.r - image.data[i]) ** 2 + (c.g - image.data[i + 1]) ** 2 + (c.b - image.data[i + 2]) ** 2;
    const nearest = colors.reduce((best, c) => (distance(c) < distance(best) ? c : best));
    image.data.set([nearest.r, nearest.g, nearest.b], i);
  }
  ctx.putImageData(image, 0, 0);
}

const BIG_SHIRT = { w: 30, h: 26.5 };
const BIG_CREST = { w: 30, h: 34.5 };

function drawSprite(ctx, sprite, cx, top, size) {
  if (sprite) ctx.drawImage(sprite, snap(cx - size.w / 2), snap(top), size.w, size.h);
}

/** Camisa no telão do pré-jogo: o mesmo desenho da Oficina. */
function drawBigShirt(ctx, cx, top, { kit }) {
  const width = BIG_SHIRT.w * PIXEL_SCALE;
  const palette = [...new Set([...kit.c, kit.sl, kit.col, INK].filter(Boolean))];
  const sprite = getSvgSprite(`camisa:${JSON.stringify(kit)}`, () => renderShirtSvg(kit, width), width, BIG_SHIRT.h * PIXEL_SCALE, palette);
  drawSprite(ctx, sprite, cx, top, BIG_SHIRT);
}

/** Escudo no telão do pré-jogo, em pixel-art; SVG próprio aparece como é. */
function drawBigCrest(ctx, cx, top, { club }) {
  if (!club) return;
  const width = BIG_CREST.w * PIXEL_SCALE;
  const key = `escudo:${club.abbr}:${JSON.stringify(club.crest)}:${club.titles?.serieA || 0}`;
  drawSprite(ctx, getSvgSprite(key, () => renderCrest(club, width, 'pixel'), width, BIG_CREST.h * PIXEL_SCALE), cx, top, BIG_CREST);
}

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
    // Telão com o escudo dos dois clubes
    pxRect(ctx, 14, 31, 88, 53, '#090f1d');
    pxRect(ctx, 16, 33, 84, 49, '#2e1065');
    drawBigCrest(ctx, 36, 35, kits.home);
    drawBigCrest(ctx, 80, 35, kits.away);
    pxText(ctx, 'X', 58, 53, '#facc15', 9, 'center');
    pxText(ctx, kits.home.abbr, 36, 76, '#ffffff', 7.5, 'center', false);
    pxText(ctx, kits.away.abbr, 80, 76, '#ffffff', 7.5, 'center', false);
    // Apresentador com headset e boné
    const mouth = (tick >> 2) % 2 === 0 ? 2 : 1;
    pxRect(ctx, 110, 52, 34, 36, '#0f172a');
    pxRect(ctx, 112, 54, 30, 34, '#3b82f6');
    pxRect(ctx, 118, 34, 18, 18, '#f4c29f');
    pxRect(ctx, 116, 30, 22, 6, '#dc2626'); // Boné
    pxRect(ctx, 134, 34, 8, 2, '#dc2626');
    pxRect(ctx, 116, 38, 3, 9, '#0f172a'); // Fone
    pxRect(ctx, 135, 38, 3, 9, '#0f172a');
    pxRect(ctx, 122, 40, 2, 2, '#0f172a');
    pxRect(ctx, 130, 40, 2, 2, '#0f172a');
    pxRect(ctx, 124, 46, 6, mouth, '#7f1d1d');
    // Microfone condensador
    pxRect(ctx, 148, 64, 6, 12, '#334155');
    pxRect(ctx, 150, 76, 2, 12, '#94a3b8');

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
    pxRect(ctx, 18, 30, 32, 38, '#1e3a5f');
    pxRect(ctx, 54, 30, 32, 38, '#1e3a5f');
    drawBigShirt(ctx, 34, 31.5, kits.home);
    drawBigShirt(ctx, 70, 31.5, kits.away);
    pxText(ctx, kits.home.abbr, 34, 62.5, '#ffffff', 7.5, 'center', false);
    pxText(ctx, kits.away.abbr, 70, 62.5, '#ffffff', 7.5, 'center', false);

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
  pxEllipse(ctx, 128.5, 88, 24, 17, 'rgba(255,255,255,0.6)');
  pxEllipse(ctx, 128.5, 88, 23.5, 16.5, 'rgba(255,255,255,0.6)');
  pxRect(ctx, 127.5, 87, 2, 2, 'rgba(255,255,255,0.8)');
  // Grandes áreas
  [[26, 48], [230, 208]].forEach(([goalX, edgeX]) => {
    const left = Math.min(goalX, edgeX);
    pxRect(ctx, left, 58, Math.abs(goalX - edgeX), 1, 'rgba(255,255,255,0.45)');
    pxRect(ctx, left, 112, Math.abs(goalX - edgeX), 1, 'rgba(255,255,255,0.45)');
    pxRect(ctx, edgeX, 58, 1, 55, 'rgba(255,255,255,0.45)');
  });

  drawSideGoalPost(ctx, 'left');
  drawSideGoalPost(ctx, 'right');

  // Centro de ação responde à Pressão/Momento (momentum 0..100)
  const mom = Math.max(15, Math.min(85, matchState.momentum ?? 50));
  const actionCenterX = 48 + ((mom - 15) / 70) * 160;
  const ballX = actionCenterX + Math.sin(tick * 0.14) * 34;
  const ballY = 88 + Math.cos(tick * 0.19) * 17;

  // Goleiros nas duas pontas
  drawPlayer(ctx, 26, 86 + Math.sin(tick * 0.08) * 5, kits.home, { isKeeper: true, facing: 1, look: 4 });
  drawPlayer(ctx, 230, 86 + Math.cos(tick * 0.08) * 5, kits.away, { isKeeper: true, facing: -1, look: 2 });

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
    ...homePositions.map((p, i) => ({ ...p, kit: kits.home, facing: 1, step: step + i, look: i })),
    ...awayPositions.map((p, i) => ({ ...p, kit: kits.away, facing: -1, step: step + i + 1, look: i + 2 }))
  ].sort((a, b) => a.y - b.y);

  for (const p of allPlayers) {
    drawPlayer(ctx, p.x, p.y, p.kit, { facing: p.facing, step: p.step, look: p.look });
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
    drawPlayer(ctx, 128, 114, atkKit, { facing: 1, step: tick * 0.2, look: 3 });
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
    drawPlayer(ctx, Math.max(20, strikerX - 28), 94, defKit, { facing: 1, step: tick * 0.45, look: 3 });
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
    drawPlayer(ctx, 166, 102, defKit, { facing: -1, step: tick * 0.2, look: 1 });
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
  drawReferee(ctx, refX, 94, kits.referee, raised ? (isRed ? '#ef4444' : '#facc15') : null);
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
  drawReferee(ctx, 128, 104, kits.referee);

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
  for (let x = gx + 6; x < gx + gw - 4; x += 4) pxRect(ctx, x, gy + 2, 0.5, gh - 2, 'rgba(255,255,255,0.34)');
  for (let y = gy + 6; y < gy + gh; y += 3) pxRect(ctx, gx + 2, y, gw - 4, 0.5, 'rgba(255,255,255,0.34)');

  // Postes e travessão
  const postShake = penState.phase === 'result' && penState.lastKick?.outcome === 'post' && penState.progress < 0.7
    ? ((Math.floor(tick) % 2 === 0) ? 2 : -2)
    : 0;
  pxRect(ctx, gx + postShake, gy, 4, gh, '#f8fafc');
  pxRect(ctx, gx + gw - 4 + postShake, gy, 4, gh, '#f8fafc');
  pxRect(ctx, gx + postShake, gy, gw, 4, '#f8fafc');
  pxRect(ctx, gx + 4 + postShake, gy + 3.5, gw - 8, 0.5, '#94a3b8');
  pxRect(ctx, gx + 3.5 + postShake, gy + 4, 0.5, gh - 4, '#94a3b8');
  pxRect(ctx, gx + gw - 0.5 + postShake, gy, 0.5, gh, '#94a3b8');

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
  drawPlayer(ctx, keeperX, keeperY, keeperKit, { isKeeper: true, dive: keeperDive, look: isHomeKick ? 2 : 4 });

  // Batedor correndo até a marca da cal
  const runT = Math.min(1, p / kickT);
  const kickerX = 124 + runT * 2;
  const kickerY = 126 - runT * 14;
  drawPlayer(ctx, kickerX, kickerY, kickerKit, {
    facing: 1,
    look: kick.round + (isHomeKick ? 0 : 2),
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
   NÍVEIS DE TRANSMISSÃO (js/broadcast.js)
   ========================================================================== */

/** Onde fica o narrador em cada cabine: centro e topo da cabeça, meia largura do corpo e altura do ombro. */
const NARRATORS = {
  classico: { x: 146, top: 29, half: 20, shoulder: 54, mouth: 46, suit: '#1e293b' },
  debochado: { x: 127, top: 30, half: 15, shoulder: 56, mouth: 46, suit: '#3b82f6' },
  radio: { x: 43, top: 34, half: 17, shoulder: 56, mouth: 48, suit: '#334155' }
};
const SKIN = '#f4c29f';

/** O narrador reage por cima da cabine: gol (braços no alto) ou susto (mãos na cabeça). */
function drawNarratorReaction(ctx, style, mood, tick) {
  const { x, top, half, shoulder, mouth, suit } = NARRATORS[style] || NARRATORS.classico;
  if (mood === 'goal') {
    const wave = (tick >> 2) % 2 === 0 ? 0 : 3;
    [-1, 1].forEach(side => {
      const armX = x + side * (half + 1) - 3;
      const handTop = top - 5 + (side > 0 ? wave : 3 - wave);
      pxRect(ctx, armX, handTop + 6, 6, shoulder - handTop, suit);
      pxRect(ctx, armX, handTop, 6, 6, SKIN);
    });
    pxRect(ctx, x - 5, mouth - 1, 10, 6, '#7f1d1d');
    pxRect(ctx, x - 3, mouth - 1, 6, 1.5, '#ffffff');
    if ((tick >> 2) % 2 === 0) {
      pxRect(ctx, 0, 18, LOGICAL_W, 2, '#ffffff');
      pxRect(ctx, 0, 88, LOGICAL_W, 2, '#ffffff');
    }
  } else if (mood === 'scare') {
    [-1, 1].forEach(side => {
      pxRect(ctx, x + side * (half - 3) - 3, top + 7, 6, shoulder - top - 5, suit);
      pxRect(ctx, x + side * 9 - 3.5, top + 2, 7, 6, SKIN);
    });
    pxRect(ctx, x - 3, mouth - 1, 6, 5, '#7f1d1d');
  }
}

/** O que o narrador conta em cada cena: { mood, line1 }. */
function describeForRadio(vignette, kits) {
  const team = kits[vignette.side].abbr;
  const rival = kits[vignette.side === 'home' ? 'away' : 'home'].abbr;
  if (vignette.scene === 'goal') return { mood: 'goal', line1: `GOOOOL DO ${team}!` };
  if (vignette.scene === 'post') return { mood: 'scare', line1: `NA TRAVE! QUASE O ${team}!` };
  if (vignette.scene === 'save') return { mood: 'scare', line1: `DEFENDE O GOLEIRO DO ${rival}!` };
  if (vignette.scene === 'card') return { mood: vignette.subtype === 'red' ? 'scare' : null, line1: `CARTAO ${vignette.subtype === 'red' ? 'VERMELHO' : 'AMARELO'} PARA O ${team}` };
  return { mood: null, line1: vignette.subtype === 'halftime' ? 'INTERVALO DE JOGO' : 'FIM DE JOGO!' };
}

function describePenaltyForRadio({ activeKick, lastKick, phase, bannerTitle }, kits) {
  if (bannerTitle) return { mood: phase === 'result' ? 'goal' : null, line1: bannerTitle };
  const kick = activeKick || lastKick;
  const team = kits[kick.side].abbr;
  if (phase !== 'result') return { mood: null, line1: `VAI BATER O ${team}...` };
  return kick.scored ? { mood: 'goal', line1: `GOL DO ${team}!` } : { mood: 'scare', line1: `PERDEU O ${team}!` };
}

/** Rádio: a cabine fica no ar o jogo todo, e o lance chega só pela voz do narrador. */
function drawRadioScene(ctx, tick, kits, matchState, cabin, call) {
  const { minute, hg, ag, momentum } = matchState;
  const pressing = momentum >= 62 ? kits.home.abbr : momentum <= 38 ? kits.away.abbr : null;
  drawPreMatchScene(ctx, tick, kits, {
    ...cabin,
    line1: call?.line1 || (pressing ? `SO O ${pressing} ATACA!` : 'JOGO DISPUTADO NO MEIO'),
    line2: `${minute}'  ${kits.home.abbr} ${hg} X ${ag} ${kits.away.abbr}`
  });
  if (call?.mood) drawNarratorReaction(ctx, cabin.style, call.mood, tick);
}

const NOISE_FRAMES = 6;
let noiseFrames = null;

/** Chuvisco pronto: seis quadros de pontos claros e escuros, revezados a cada desenho. */
function getNoiseFrames() {
  noiseFrames ??= Array.from({ length: NOISE_FRAMES }, () => {
    const canvas = document.createElement('canvas');
    canvas.width = LOGICAL_W;
    canvas.height = LOGICAL_H;
    const noise = canvas.getContext('2d');
    const image = noise.createImageData(LOGICAL_W, LOGICAL_H);
    for (let i = 0; i < image.data.length; i += 4) {
      const tone = Math.random() < 0.5 ? 0 : 255;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = tone;
      image.data[i + 3] = Math.random() < 0.3 ? 70 : 0;
    }
    noise.putImageData(image, 0, 0);
    return canvas;
  });
  return noiseFrames;
}

/** TV velha: tira a cor e põe chuvisco, linhas e uma faixa que sobe. */
function applyOldTv(ctx, tick) {
  ctx.save();
  ctx.globalCompositeOperation = 'saturation';
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  ctx.restore();
  ctx.drawImage(getNoiseFrames()[(tick >> 1) % NOISE_FRAMES], 0, 0, LOGICAL_W, LOGICAL_H);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let y = 0; y < LOGICAL_H; y += 2) ctx.fillRect(0, y, LOGICAL_W, 0.5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.fillRect(0, LOGICAL_H - ((tick * 0.9) % (LOGICAL_H + 30)), LOGICAL_W, 14);
}

/** Super Transmissão: cores mais vivas, placar com tempo e o selo do replay. */
function applySuperBroadcast(ctx, tick, kits, { minute, hg, ag }, isReplay, hasScorebug) {
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  ctx.restore();
  if (isReplay) {
    pxRect(ctx, 202, 4, 48, 13, (tick >> 3) % 2 === 0 ? '#dc2626' : '#991b1b');
    pxText(ctx, 'REPLAY', 226, 10.5, '#ffffff', 8, 'center', false);
  }
  if (!hasScorebug) return;
  pxRect(ctx, 5, 4, 104, 13, '#0b1220');
  pxRect(ctx, 5, 4, 3, 13, kits.home.shirt);
  pxRect(ctx, 80, 4, 3, 13, kits.away.shirt);
  pxText(ctx, kits.home.abbr, 21, 10.5, '#ffffff', 8, 'center', false);
  pxRect(ctx, 34, 5, 28, 11, '#f8fafc');
  pxText(ctx, `${hg}-${ag}`, 48, 10.5, '#0b1220', 9, 'center', false);
  pxText(ctx, kits.away.abbr, 71, 10.5, '#ffffff', 8, 'center', false);
  pxText(ctx, `${minute}'`, 96, 10.5, '#facc15', 8, 'center', false);
}

/* ==========================================================================
   CONTROLADOR PRINCIPAL DO VISOR DE PARTIDA
   ========================================================================== */
export function createMatchVisorController(canvasEl) {
  let canvas = canvasEl || null;
  let ctx = null;

  let rafId = null;
  let nextTicks = createFrameClock();
  let tick = 0;
  let destroyed = false;

  let kits = resolveMatchKitColors(null, null);
  let sponsors = DEFAULT_SPONSORS;
  let level = COLOR_TV_LEVEL;
  let cabin = { style: 'classico' };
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
    ctx = prepareCanvas(canvas);
  }

  /** Rádio: as cenas correm no mesmo tempo de sempre, mas quem aparece é o narrador. */
  function renderRadioFrame(now) {
    if (penaltyMode) {
      const { activeKick, startedAt, durationMs } = penaltyState;
      if (activeKick && now - startedAt >= Math.max(400, durationMs) * 0.62) penaltyState.phase = 'result';
      drawRadioScene(ctx, tick, kits, matchState, cabin, describePenaltyForRadio(penaltyState, kits));
      return;
    }
    if (activeVignette && now - activeVignette.startedAt >= activeVignette.durationMs && activeVignette.scene !== 'whistle') {
      activeVignette = null;
    }
    drawRadioScene(ctx, tick, kits, matchState, cabin, activeVignette && describeForRadio(activeVignette, kits));
  }

  function renderFrame(now) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    if (activeVignette?.scene === 'prematch') {
      drawScene(now);
      return;
    }
    if (level === RADIO_LEVEL) {
      renderRadioFrame(now);
      return;
    }
    const shown = activeVignette;
    drawScene(now);
    if (level === OLD_TV_LEVEL) applyOldTv(ctx, tick);
    if (level === SUPER_LEVEL) {
      applySuperBroadcast(ctx, tick, kits, matchState, Boolean(shown?.isReplay), !penaltyMode && !shown);
      // Acabou o gol: passa de novo, mais devagar. Qualquer lance novo interrompe
      if (shown?.scene === 'goal' && !activeVignette && !shown.isReplay && matchState.speed < 4) {
        activeVignette = { ...shown, isReplay: true, priority: 0, startedAt: now, durationMs: shown.durationMs * 1.5 };
      }
    }
  }

  function drawScene(now) {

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
      kits = resolveMatchKitColors(cfg.homeClub, cfg.awayClub, cfg.kitChoice);
      if (Array.isArray(cfg.sponsorBoards) && cfg.sponsorBoards.length > 0) {
        sponsors = cfg.sponsorBoards;
      }
      level = cfg.broadcastLevel ?? COLOR_TV_LEVEL;
      cabin = cfg.cabin || cabin;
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
  const ctx = canvas ? prepareCanvas(canvas) : null;

  const club = config.club || { name: 'Campeão', abbr: 'CMP', crest: { c1: '#10b981', c2: '#facc15', c3: '#ffffff' } };
  const kit = buildSprite(getClubKits(club).k1);
  const c1 = kit.shirt;
  const c2 = kit.trim;
  const c3 = kit.kit.c[2] || '#f8fafc';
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
    drawCrowd(ctx, tick, kit, kit, true, 57.5);

    // Gramado
    const grassTop = 74;
    ctx.drawImage(getStaticStadium(), 0, grassTop * PIXEL_SCALE, LOGICAL_W * PIXEL_SCALE, (LOGICAL_H - grassTop) * PIXEL_SCALE, 0, grassTop, LOGICAL_W, LOGICAL_H - grassTop);

    // Palco / Pódio retrô central
    pxRect(ctx, 52, 82, 152, 20, '#090f1d');
    pxRect(ctx, 54, 84, 148, 16, c1);
    pxRect(ctx, 54, 84, 148, 3, '#facc15');
    pxRect(ctx, 54, 97, 148, 3, c2);
    pxText(ctx, `${cleanAscii(club.abbr)} • ${yearLabel}`, 128, 92, getLum(c1) > 165 ? '#0f172a' : '#ffffff', 8, 'center', getLum(c1) <= 165);

    // Jogadores comemorando em cima do palco
    const jumpA = (tick >> 2) % 2 === 0 ? -3 : 0;
    const jumpB = ((tick >> 2) + 1) % 2 === 0 ? -3 : 0;
    drawPlayer(ctx, 76, 84 + jumpA, kit, { armsUp: true, look: 0, facing: 1 });
    drawPlayer(ctx, 98, 84 + jumpB, kit, { armsUp: true, look: 1, facing: 1 });
    drawPlayer(ctx, 158, 84 + jumpB, kit, { armsUp: true, look: 2, facing: -1 });
    drawPlayer(ctx, 180, 84 + jumpA, kit, { armsUp: true, look: 3, facing: -1 });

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