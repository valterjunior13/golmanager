/* ==========================================================================
   VISOR PIXEL-ART: BASE DE DESENHO (separada de js/match-canvas.js na Sprint 16.1 — v1.21.0)
   Cores e uniformes da partida, primitivas, câmera da tela quadrada, jogadores e estádio.
   ========================================================================== */

import { hexToRgb, renderCrest } from './crests.js';
import { getKeeperKit, getKitPixelRuns, getSleeveColors, normalizeKit, renderShirtSvg, resolveMatchKits } from './kits.js';

// As cenas são posicionadas em 256 x 128 unidades; cada unidade tem 2 x 2 pixels do canvas.
// Desenho em meia unidade (0,5) usa a resolução inteira, de 512 x 256.
export const LOGICAL_W = 256;
export const LOGICAL_H = 128;
export const PIXEL_SCALE = 2;
/** Largura da tela quadrada (4:3) das TVs velhas, em unidades da cena. */
export const SQUARE_W = 171;

export const DEFAULT_SPONSORS = [
  { brand: 'Pneus Carecaço', short: 'PNEUS CARECACO', bg: '#1e293b', fg: '#facc15' },
  { brand: 'Baterias Choque-Forte', short: 'CHOQUE-FORTE', bg: '#7f1d1d', fg: '#fef08a' },
  { brand: 'Pastelaria Óleo de Ouro', short: 'PASTEL DE OURO', bg: '#b45309', fg: '#fef9c3' },
  { brand: 'Colchões Insônia Zero', short: 'INSONIA ZERO', bg: '#1e3a8a', fg: '#e0f2fe' },
  { brand: 'Café Virado no Jiraya', short: 'CAFE JIRAYA', bg: '#451a03', fg: '#fde047' },
  { brand: 'Auto Peças Quebra-Galho', short: 'QUEBRA-GALHO', bg: '#0f172a', fg: '#38bdf8' }
];

/* ==========================================================================
   CORES E UNIFORMES DA PARTIDA
   ========================================================================== */
export const INK = '#0f172a';

export function getLum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
}

/** Uniforme pronto para o visor: shirt e trim colorem torcida e faixas; o resto veste os jogadores. */
export function buildSprite(kit) {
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
export function resolveMatchKitColors(homeClub, awayClub, kitChoice = null, keeperDraw = 0) {
  const match = resolveMatchKits(homeClub, awayClub, kitChoice, keeperDraw);
  const side = ({ uniform, kit, keeperHex }, club, fallbackAbbr) => ({
    ...buildSprite(kit),
    uniform,
    keeper: buildSprite(getKeeperKit(keeperHex)),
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

/* ==========================================================================
   PRIMITIVAS PIXEL-ART 2D (COORDENADAS INTEIRAS, ZERO BORRÃO)
   ========================================================================== */
export function cleanAscii(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

const snap = v => Math.round(v * PIXEL_SCALE) / PIXEL_SCALE;

export function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(snap(x), snap(y), snap(w), snap(h));
}

/** Prepara o canvas em resolução inteira, com as coordenadas em unidades da cena. */
export function prepareCanvas(canvas, viewW = LOGICAL_W) {
  const width = viewW * PIXEL_SCALE;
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
export function pxEllipse(ctx, cx, cy, rx, ry, color) {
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

/**
 * Câmera da tela quadrada: mostra só parte da cena e segue a bola. Com a tela
 * larga, `width` é a cena inteira, e nada muda no desenho.
 */
export const createCamera = () => ({ width: LOGICAL_W, x: 0, focusX: LOGICAL_W / 2, shot: null });
export let camera = createCamera();
/** Passa a desenhar com a câmera de um visor: cada visor tem a sua. */
export function useCamera(next) {
  camera = next;
}
export const isSquareView = () => camera.width < LOGICAL_W;

export function moveCamera(ctx, ticks) {
  const target = Math.max(0, Math.min(LOGICAL_W - camera.width, camera.focusX - camera.width / 2));
  camera.x += (target - camera.x) * Math.min(1, ticks * 0.12);
  ctx.setTransform(PIXEL_SCALE, 0, 0, PIXEL_SCALE, -Math.round(camera.x * PIXEL_SCALE), 0);
}

/** Letreiros: na tela quadrada, ficam parados no centro, no tamanho que couber. `width` e `cx` são os da cena inteira. */
export function drawOverlay(ctx, width, cx, top, draw) {
  if (!isSquareView()) {
    draw();
    return;
  }
  const scale = Math.min(1, (camera.width - 6) / width);
  ctx.save();
  ctx.setTransform(PIXEL_SCALE * scale, 0, 0, PIXEL_SCALE * scale, (camera.width / 2 - cx * scale) * PIXEL_SCALE, top * (1 - scale) * PIXEL_SCALE);
  draw();
  ctx.restore();
}

export function pxText(ctx, text, x, y, color = '#ffffff', size = 8, align = 'center', shadow = true) {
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

export function drawBall(ctx, x, y, spin = 0, scale = 1) {
  camera.focusX = x;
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
export const LOOKS = [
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
 * isKeeper, look (índice de LOOKS), card (cor do cartão erguido), kneel (de joelhos),
 * arms ('head' mãos na cabeça, 'out' abertos, 'hold' segurando a bola no peito).
 */
export function drawPlayer(ctx, x, y, side, options = {}) {
  const sprite = options.isKeeper ? side.keeper : side;
  const { kit, runs, sleeves, socks } = sprite;
  const look = LOOKS[(options.look || 0) % LOOKS.length];
  const originX = snap(x);
  const originY = snap(y + (options.kneel ? 3 : 0));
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
  if (options.kneel) {
    flip(-15, -9, 17, 6, INK);
    flip(-17, -9, 4, 5, '#0b0f1a');
    flip(-14, -8, 9, 4, socks);
    flip(-5, -8, 6, 4, look.skin);
  } else {
    leg(-4, -stride);
    leg(1, stride);
  }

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
  if (options.arms) {
    drawPosedArms(px, options.arms, sleeves, look.skin, hand);
  } else {
    if (options.armsUp) armUp(-10, sleeves[0]);
    else armDown(-10, sleeves[0], stride > 0 ? 1 : 0);
    if (options.armsUp || options.card) armUp(7, sleeves[1]);
    else armDown(7, sleeves[1], stride < 0 ? 1 : 0);
  }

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

/** Braços fora da corrida, espelhados nos dois lados do corpo. */
function drawPosedArms(px, pose, sleeves, skin, hand) {
  for (const dir of [-1, 1]) {
    const side = (dx, dy, w, h, color) => px(dir > 0 ? dx : -dx - w, dy, w, h, color);
    const sleeve = sleeves[dir > 0 ? 1 : 0];
    if (pose === 'head') {
      side(6, -30, 9, 6, INK);
      side(7, -29, 7, 4, sleeve);
      side(9, -38, 6, 10, INK);
      side(10, -37, 4, 8, skin);
      side(4, -40, 9, 5, INK);
      side(5, -39, 7, 3, hand);
    } else if (pose === 'out') {
      side(6, -27, 15, 6, INK);
      side(7, -26, 6, 4, sleeve);
      side(13, -26, 4, 4, skin);
      side(17, -26, 3, 4, hand);
    } else {
      side(6, -26, 5, 9, INK);
      side(7, -25, 3, 7, sleeve);
    }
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

export function drawReferee(ctx, x, y, referee, card = null) {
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
export const noise = (x, y) => {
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

export function getStaticStadium() {
  if (!staticStadium) {
    staticStadium = document.createElement('canvas');
    drawStaticStadium(prepareCanvas(staticStadium));
  }
  return staticStadium;
}

/** Torcida: a do mandante à esquerda, a do visitante à direita, com um pouco de mistura. */
export function drawCrowd(ctx, tick, home, away, cheer, top = 19.5) {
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

export function drawStadiumBackdrop(ctx, tick, kits, sponsors, options = {}) {
  camera.focusX = LOGICAL_W / 2;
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
export function drawSideGoalPost(ctx, side, shakeX = 0) {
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
export function drawBigShirt(ctx, cx, top, { kit }) {
  const width = BIG_SHIRT.w * PIXEL_SCALE;
  const palette = [...new Set([...kit.c, kit.sl, kit.col, INK].filter(Boolean))];
  const sprite = getSvgSprite(`camisa:${JSON.stringify(kit)}`, () => renderShirtSvg(kit, width), width, BIG_SHIRT.h * PIXEL_SCALE, palette);
  drawSprite(ctx, sprite, cx, top, BIG_SHIRT);
}

/** Escudo no telão do pré-jogo, em pixel-art; SVG próprio aparece como é. */
export function drawBigCrest(ctx, cx, top, { club }) {
  if (!club) return;
  const width = BIG_CREST.w * PIXEL_SCALE;
  const key = `escudo:${club.abbr}:${JSON.stringify(club.crest)}:${club.titles?.serieA || 0}`;
  drawSprite(ctx, getSvgSprite(key, () => renderCrest(club, width, 'pixel'), width, BIG_CREST.h * PIXEL_SCALE), cx, top, BIG_CREST);
}

/* ==========================================================================
   UTILIDADES DAS CENAS DE LANCE
   ========================================================================== */
export const mix = (from, to, t) => from + (to - from) * t;
/** Andamento de um trecho da cena: 0 até `from`, 1 depois de `to`. */
export const part = (progress, from, to) => Math.max(0, Math.min(1, (progress - from) / (to - from)));
/** Linha reta com uma barriga para cima: a altura da bola no ar. */
export const arc = (from, to, t, height) => mix(from, to, t) - Math.sin(t * Math.PI) * height;

export function getSides(kits, { side }) {
  return side === 'away' ? { atk: kits.away, def: kits.home } : { atk: kits.home, def: kits.away };
}

/** Lado direito do campo com a área, e a trave tremendo por `shake` unidades. */
export function drawBoxEnd(ctx, tick, kits, sponsors, { cheer = false, shake = 0 } = {}) {
  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false, cheer });
  const line = 'rgba(255,255,255,0.65)';
  pxRect(ctx, 178, 56, 56, 1, line);
  pxRect(ctx, 178, 116, 56, 1, line);
  pxRect(ctx, 178, 56, 1, 61, line);
  drawSideGoalPost(ctx, 'right', shake);
}
