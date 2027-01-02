/* ==========================================================================
   VISOR PIXEL-ART: ESTÁDIO VISTO DA CABINE (Sprint 18.6)
   A arquibancada do outro lado e o gramado em perspectiva, com os times aquecendo. Fundo das cabines
   da Rede Blob e da Transatlântica.
   ========================================================================== */

import { FULL_HOUSE } from './attendance.js';
import { getCrowdKey, isSeatTaken } from './visor-crowd.js';
import { css, grain, paintPixels, toRgb } from './visor-ground.js';
import { noise } from './visor-finish.js';
import { getPitch, getWear, wearTone } from './visor-pitch.js';
import { FULL_STADIUM, isBareGround } from './visor-stands.js';

const WIDTH = 512;
const HEIGHT = 200;
const MIDDLE = WIDTH / 2;
const STAND = { top: 20, bottom: 74 };
const FIELD = { top: 86, bottom: 206, half: 300 };
const FAN = { w: 4, h: 6 };
const SLICE = 16;

const mix = (a, b, t) => a + (b - a) * t;
/** Escala e altura na tela de uma profundidade `d`: 0 é a lateral de lá, e 1, a de cá. */
const getScale = d => 0.68 + 0.9 * d;
const getY = d => FIELD.top + 5 + (FIELD.bottom - FIELD.top - 5) * (d * 0.55 + d * d * 0.45);
const place = (x, d) => [MIDDLE + x * getScale(d), getY(d)];

/** O estádio com cada número de obras: primeira fileira do alto e as que dão lugar às divisórias e ao paredão. */
const LOOKS = [{ first: 5, rails: [] }, { first: 1, rails: [1] }, { first: 0, rails: [4] }, { first: 0, rails: [2, 5] }];
const getWorks = kits => (kits.isNeutral ? FULL_STADIUM : kits.works ?? FULL_STADIUM);
const HOUSES = [['#e7dcc4', '#a84a2b'], ['#c9d6df', '#7d7f8a'], ['#e0b98c', '#8f4030'], ['#d8a8a0', '#b8562f']];
const TREES = ['#1f5a2a', '#2f7a35', '#3f8f3f'];

/** Céu, árvores e refletores ou, no estádio completo, a cobertura. */
function paintBackdrop(ctx, works, top) {
  const isFull = works === FULL_STADIUM;
  for (let y = 0; y < top; y++) {
    const isEdge = isFull && y > top - 4;
    ctx.fillStyle = isEdge ? '#8fa3cc' : isFull && y > top - 6 ? '#22305a' : ['#4f93e6', '#6cabf0', '#94c6f7'][Math.min(2, Math.floor(y / 5 + ((y & 1) ? 0.4 : 0)))];
    ctx.fillRect(0, y, WIDTH, 1);
  }
  if (isFull) return;
  if (isBareGround(works)) {
    // Casas do outro lado da rua
    for (let x = -4, n = 0; x < WIDTH; n++) {
      const [wall, roof] = HOUSES[Math.floor(grain(n, 9) * HOUSES.length)];
      const w = 18 + Math.floor(grain(n, 10) * 12);
      const h = 9 + Math.floor(grain(n, 12) * 6);
      ctx.fillStyle = wall;
      ctx.fillRect(x, top - h, w, h);
      ctx.fillStyle = roof;
      for (let k = 0; k < 4; k++) ctx.fillRect(x - 1 + k * 2, top - h - k, w + 2 - k * 4, 1);
      ctx.fillStyle = '#42587a';
      for (let dx = 3; dx < w - 4; dx += 7) ctx.fillRect(x + dx, top - h + 3, 3, 3);
      x += w + (n % 3 ? 1 : 8);
    }
    return;
  }
  for (let x = 0; x < WIDTH; x += 2) {
    const height = 6 + 3 * Math.sin(x * 0.19) * Math.sin(x * 0.07 + 1) + grain(x >> 2, 7) * 3;
    ctx.fillStyle = TREES[Math.floor(grain(x >> 3, 8) * 3)];
    ctx.fillRect(x, top - height, 2, height);
  }
  ctx.fillStyle = '#b0bad6';
  ctx.fillRect(0, top - 1, WIDTH, 1);
  if (!works) return;
  for (const x of [96, 256, 416]) {
    const head = Math.max(1, top - 24);
    ctx.fillStyle = '#5d698c';
    ctx.fillRect(x - 1, head, 2, top - head);
    ctx.fillStyle = '#22305a';
    ctx.fillRect(x - 9, head - 1, 18, 7);
    ctx.fillStyle = '#fff3c0';
    for (let i = 0; i < 8; i++) ctx.fillRect(x - 8 + (i % 4) * 4, head + (i > 3 ? 3 : 0), 3, 2);
  }
}

function paintStand(ctx, kits, isUp) {
  const works = getWorks(kits);
  const look = LOOKS[works];
  const top = STAND.top + look.first * FAN.h;
  paintBackdrop(ctx, works, top);
  ctx.fillStyle = works < 2 ? '#62666f' : '#0e1022';
  ctx.fillRect(0, top, WIDTH, STAND.bottom - top);
  const colors = Object.fromEntries(['home', 'away'].map(side => [side, [kits[side].shirt, kits[side].trim].map(toRgb)]));
  for (let row = look.first; row * FAN.h < STAND.bottom - STAND.top - 4; row++) {
    if (look.rails.includes(row)) {
      const y = STAND.top + row * FAN.h;
      ctx.fillStyle = '#dfe6f3';
      ctx.fillRect(0, y, WIDTH, 1);
      ctx.fillStyle = css(colors.home[0]);
      ctx.fillRect(0, y + 1, WIDTH, 5);
      // Camarotes acesos
      ctx.fillStyle = '#ffe296';
      if (works === FULL_STADIUM) for (let x = 2; x < WIDTH; x += 8) ctx.fillRect(x, y + 2, 6, 3);
      continue;
    }
    for (let i = -1; i < WIDTH / FAN.w; i++) {
      const x = i * FAN.w + (row & 1) * 2;
      const isAway = kits.isNeutral ? x < MIDDLE : x > 60 && x < 116;
      if ((kits.isNeutral ? Math.abs(x - MIDDLE) : Math.min(Math.abs(x - 58), Math.abs(x - 118))) < 4) continue;
      if (grain(i, row + 700) > 0.95) continue;
      const side = isAway ? 'away' : 'home';
      const level = kits.crowd?.[side] ?? FULL_HOUSE;
      if (level < FULL_HOUSE && !isSeatTaken(level, i, row + 700, isAway && !kits.isNeutral)) {
        ctx.fillStyle = works < 2 ? '#8b8f98' : '#2c3664';
        ctx.fillRect(x, STAND.top + 6 + row * FAN.h, 3, 2);
        continue;
      }
      const list = colors[side];
      const light = 0.42 + row * 0.04;
      const hop = isUp && grain(i + 9, row + 800) < 0.36 ? 1 : 0;
      const y = STAND.top + 3 + row * FAN.h - hop;
      const shirt = list[grain(i + 4, row + 740) < 0.22 ? 1 : 0].map(v => v * light + 14);
      ctx.fillStyle = css(shirt);
      ctx.fillRect(x, y + 3, 3, 3);
      ctx.fillStyle = css((grain(i, row + 770) < 0.6 ? [214, 158, 118] : [122, 78, 50]).map(v => v * (light + 0.12)));
      ctx.fillRect(x, y, 3, 3);
      ctx.fillStyle = '#15121c';
      ctx.fillRect(x, y, 3, 1);
      if (hop) {
        ctx.fillStyle = css([190, 134, 98].map(v => v * light));
        ctx.fillRect(x + 3, y + 1, 1, 3);
      }
    }
  }
  if (isBareGround(works)) {
    // Alambrado no lugar das placas
    ctx.fillStyle = '#7d6446';
    ctx.fillRect(0, STAND.bottom + 2, WIDTH, 7);
    ctx.fillStyle = 'rgba(200,206,214,.45)';
    for (let x = 0; x < WIDTH; x++) for (let y = STAND.bottom - 6; y < STAND.bottom + 8; y++) if ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0) ctx.fillRect(x, y, 1, 1);
    ctx.fillStyle = '#c3c9d2';
    ctx.fillRect(0, STAND.bottom - 7, WIDTH, 1);
    for (let x = 6; x < WIDTH; x += 24) ctx.fillRect(x, STAND.bottom - 7, 1, 16);
    return;
  }
  // Placas do outro lado do campo
  const list = ['#1e3a8a', '#facc15', '#b91c1c', '#0f766e', '#f1f5f9', '#7c2d12', '#1f2937', '#ea580c'];
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = list[i % list.length];
    ctx.fillRect(i * 60 - 14, STAND.bottom, 59, 8);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let k = 0; k < 7; k++) ctx.fillRect(i * 60 - 4 + k * 6, STAND.bottom + 2, 3 + (k * i) % 2, 3);
  }
  ctx.fillStyle = '#0c0e20';
  ctx.fillRect(0, STAND.bottom + 8, WIDTH, 1);
}

function paintField(ctx, works) {
  const { stripe, patches } = getPitch(works);
  const tones = [['#1f8428', '#279430', '#30a236', '#43b446'], ['#2f9e2c', '#3cb236', '#48c040', '#66d455']].map(list => list.map(toRgb));
  const top = STAND.bottom + 9;
  paintPixels(ctx, 0, top, WIDTH, HEIGHT - top, (x, y) => {
    // Profundidade desta linha da tela, para as faixas convergirem
    const q = Math.max(0, (y - FIELD.top - 5) / (FIELD.bottom - FIELD.top - 5));
    const d = (Math.sqrt(0.3025 + 1.8 * q) - 0.55) / 0.9;
    const n = grain(x >> 1, y + 1300);
    const at = n < 0.2 ? 0 : n < 0.52 ? 1 : n < 0.88 ? 2 : 3;
    const across = (x - MIDDLE) / getScale(d);
    const cut = Math.floor(across / 50 + 40) & 1 ? 0.5 + stripe / 2 : 0.5 - stripe / 2;
    const tone = tones[0][at].map((value, k) => value + (tones[1][at][k] - value) * cut);
    if (!patches) return tone;
    const spot = Math.max(1 - Math.hypot(across / 60, (d - 0.5) / 0.3), 1 - Math.hypot((Math.abs(across) - 285) / 60, (d - 0.5) / 0.4), 0);
    return wearTone(works, tone, getWear(works, spot, noise(across / 60 + 30, d * 9), noise(across / 7, d * 40)));
  });
  const line = (x0, d0, x1, d1) => {
    const [[ax, ay], [bx, by]] = [place(x0, d0), place(x1, d1)];
    const steps = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)));
    ctx.fillStyle = '#e4f4d8';
    for (let i = 0; i <= steps; i++) ctx.fillRect(Math.round(mix(ax, bx, i / steps)), Math.round(mix(ay, by, i / steps)), 1, 1);
  };
  line(-FIELD.half, 0, FIELD.half, 0);
  line(0, 0, 0, 1);
  for (const dir of [-1, 1]) {
    line(dir * FIELD.half, 0, dir * FIELD.half, 1);
    line(dir * FIELD.half, 0.22, dir * 205, 0.22);
    line(dir * 205, 0.22, dir * 205, 0.86);
    line(dir * 205, 0.86, dir * FIELD.half, 0.86);
  }
  let last = [62, 0.5];
  for (let a = 0.05; a <= Math.PI * 2 + 0.05; a += 0.05) {
    const next = [62 * Math.cos(a), 0.5 + 0.27 * Math.sin(a)];
    line(...last, ...next);
    last = next;
  }
}

const arenas = { key: '', views: null };
function getArena(kits) {
  const key = JSON.stringify([kits.home.kit, kits.away.kit, getCrowdKey(kits)]);
  if (arenas.key !== key) {
    Object.assign(arenas, {
      key,
      views: [false, true].map(isUp => {
        const canvas = document.createElement('canvas');
        canvas.width = WIDTH;
        canvas.height = HEIGHT;
        const ctx = canvas.getContext('2d');
        paintStand(ctx, kits, isUp);
        if (!isUp) paintField(ctx, getWorks(kits));
        return canvas;
      })
    });
  }
  return arenas.views;
}

/** Quem aquece: time, volta que dá no campo e ritmo. */
const WARM_UP = Array.from({ length: 12 }, (_, i) => ({
  side: i % 2 ? 'away' : 'home', x: (i % 2 ? 1 : -1) * (74 + (i * 29) % 92), d: 0.12 + ((i * 7) % 12) / 15, reach: 16 + (i * 5) % 22, pace: 0.03 + (i % 3) * 0.006, look: i
}));

function drawRunner(ctx, kit, { x, d, reach, pace, look }, tick) {
  const swing = tick * pace + look * 1.7;
  const [px, py] = place(x + Math.sin(swing) * reach, d + Math.cos(swing) * 0.05).map(Math.round);
  const size = d > 0.55 ? 2 : 1;
  const dot = (color, dx, dy, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(px + dx * size, py + dy * size, w * size, h * size);
  };
  const stride = Math.floor(tick / 4 + look) % 2;
  dot('rgba(10,58,20,.7)', -1, -1, 6, 1);
  dot(look % 3 ? '#e0a878' : '#7a4a30', stride ? -1 : 0, -3, 1, 3);
  dot(look % 3 ? '#c58a5c' : '#5c3420', stride ? 2 : 1, -3, 1, 2 + stride);
  dot(kit.kit.sh[0], -1, -5, 3, 2);
  dot(kit.shirt, -1, -8, 3, 3);
  dot(kit.trim, 1, -8, 1, 2);
  dot(look % 3 ? '#e0a878' : '#7a4a30', 0, -10, 2, 2);
  dot('#1a1216', 0, -11, 2, 1);
}

/** Desenha o estádio a partir de `top`. A torcida se mexe em ondas. */
export function drawArena(ctx, kits, tick, top) {
  const [still, up] = getArena(kits);
  ctx.save();
  ctx.translate(0, top);
  ctx.drawImage(still, 0, 0);
  for (let x = 0; x < WIDTH; x += SLICE) {
    if (Math.sin(tick * 0.16 + x * 0.05) > 0.15) ctx.drawImage(up, x, 0, SLICE, STAND.bottom, x, 0, SLICE, STAND.bottom);
  }
  // Flashes na arquibancada, menos com pouca gente da casa
  const flashes = Math.min(3, kits.crowd?.home ?? FULL_HOUSE);
  for (let i = 0; i < flashes; i++) {
    const n = Math.floor(tick / 5) + i * 91;
    if (grain(n, 5) > 0.5) continue;
    ctx.fillStyle = '#ffffff';
    const low = LOOKS[getWorks(kits)].first * FAN.h;
    ctx.fillRect(Math.floor(grain(n, 6) * WIDTH), STAND.top + 4 + low + Math.floor(grain(n, 7) * (44 - low)), 2, 2);
  }
  [...WARM_UP].sort((a, b) => a.d - b.d).forEach(runner => drawRunner(ctx, kits[runner.side], runner, tick));
  ctx.restore();
}
