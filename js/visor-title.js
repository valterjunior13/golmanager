/* ==========================================================================
   VISOR PIXEL-ART: FESTA DO TÍTULO (Sprint 18.6)
   À noite, no palco: o elenco espera agachado, o capitão ergue a taça, e o estádio explode.
   Tudo sai do `tick`: a cena se repete a cada LOOP quadros, sem gastar sorteio do jogo.
   ========================================================================== */

import { createCrowd, createFlags, drawFans, paintFrontSeats } from './visor-crowd.js';
import { camera, cleanAscii, createArt, getLum, isFineView, setPixelView } from './visor-draw.js';
import { gradeCanvas } from './visor-finish.js';
import { css, getTextDots, grain, paintPixels, toRgb, VIEW_H } from './visor-ground.js';
import { drawLetters, SILVER } from './visor-letters.js';
import { championBook, getColorRamp } from './visor-sprites.js';

const WIDTH = 512;
const MIDDLE = WIDTH / 2;
const LOOP = 330; // quadros, a 30 por segundo
const RAISE_AT = 34;
const RAISE_LEN = 10;
const LOWER_AT = LOOP - 14;

const SKY_H = 46;
const BOARD = { top: 108, height: 24 };
const STAGE = { back: 164, front: 196, face: 16, left: 62, right: 450 };
const BANNER_Y = 212;

/** Altura das mãos do capitão em cada quadro. Sai de campeoes.mjs: refazer junto com a folha. */
const HANDS = {
  raise: [-61, -59, -53, -47, -45, -43, -51, -71, -88, -93],
  shake: [-93, -93, -92, -90, -90, -90, -92, -93]
};
/** Antes de subir, a taça fica no degrau, à frente dele, com as mãos nas alças; no alto, ele a segura pela base. */
const GRIP = 7;
const LIFT_FROM = 5;

/** Elenco: lugar, aparência e o que cada um faz na festa. Os de trás vêm primeiro. */
const SQUAD = [
  { x: 118, y: 172, look: 1, anim: 'hug' }, { x: 166, y: 172, look: 0, anim: 'hug' }, { x: 214, y: 171, look: 3, anim: 'jump' },
  { x: 298, y: 171, look: 2, anim: 'jump' }, { x: 346, y: 172, look: 4, anim: 'hug' }, { x: 394, y: 172, look: 0, anim: 'hug' },
  { x: 92, y: 188, look: 2, anim: 'jump', turn: 3 }, { x: 142, y: 190, look: 4, anim: 'fist', turn: 3 }, { x: 192, y: 191, look: 0, anim: 'jump', turn: 3 },
  { x: 320, y: 191, look: 1, anim: 'jump', turn: 5 }, { x: 370, y: 190, look: 3, anim: 'fist', turn: 5 }, { x: 420, y: 188, look: 2, anim: 'jump', turn: 5, isKeeper: true }
];
const CAPTAIN = { x: MIDDLE, y: 182, look: 0 };

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const blend = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
const wrap = (value, size) => ((value % size) + size) % size;

/* ==========================================================================
   TAÇAS
   Cada uma é um perfil torneado: [altura a partir do topo, raio]. A luz sai da posição no torno.
   ========================================================================== */
const CUP_PROFILE = [[0, 15], [2, 16], [3, 14.5], [10, 14], [18, 11], [24, 6], [27, 3], [31, 2.5], [33, 4.5], [35, 2.5], [38, 4], [41, 9], [42, 9]];
const TALL_PROFILE = [[0, 10], [2, 11], [3, 9.5], [8, 9], [14, 11.5], [22, 12], [30, 7], [34, 3], [37, 2.5], [39, 4.5], [41, 2.5], [44, 8], [46, 9]];
const TROPHIES = {
  serieA: { metal: '#f5b81c', base: '#5b2d12', profile: CUP_PROFILE, top: 'ball' },
  serieB: { metal: '#b9c6da', base: '#26324d', profile: CUP_PROFILE },
  serieC: { metal: '#c9702a', base: '#3b1a0b', profile: CUP_PROFILE },
  serieD: { metal: '#7f93b0', base: '#1b2438', profile: CUP_PROFILE },
  cup: { metal: '#f0a81e', base: '#1c2740', profile: TALL_PROFILE, isTall: true },
  supercup: { metal: '#f7c325', base: '#4a1d0c', profile: CUP_PROFILE, top: 'crown' }
};
const TROPHY = { width: 56, height: 68, rim: 14 };

const trophyArt = new Map();
/** Taça pronta. O ponto de apoio, embaixo da base, fica no meio da última linha. */
function getTrophyArt(titleKey) {
  const type = TROPHIES[titleKey] ? titleKey : 'serieA';
  const { density } = camera;
  const key = `${density}|${type}`;
  if (trophyArt.has(key)) return trophyArt.get(key);
  const step = 1 / density; // na Super, o torno anda de meio em meio pixel
  const { metal, base, profile, top, isTall } = TROPHIES[type];
  const tones = getColorRamp(metal).map(css);
  const wood = getColorRamp(base).map(css);
  const { canvas, ctx } = createArt(TROPHY.width, TROPHY.height);
  const cx = TROPHY.width / 2;
  const snap = value => Math.round(value * density) / density;
  const dot = (color, x, y, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(snap(x), snap(y), w, h);
  };
  /** Tom de um ponto do torno: brilho forte à esquerda, sombra e um reflexo na borda direita. */
  const shade = (q, list) => (q < -0.86 ? list[1] : q < -0.62 ? list[3] : q < -0.3 ? '#ffffff' : q < -0.12 ? list[4] : q < 0.22 ? list[3] : q < 0.5 ? list[2] : q < 0.78 ? list[1] : list[2]);

  // Alças, atrás do corpo
  const [handleY, handleH, handleW] = isTall ? [13, 11, 8] : [9, 8, 8];
  for (const dir of [-1, 1]) {
    for (let a = -1.75; a <= 1.75; a += 0.04) {
      const x = cx + dir * ((isTall ? 9.5 : 12) + Math.cos(a) * handleW);
      const y = TROPHY.rim + handleY + Math.sin(a) * handleH;
      dot(tones[1], x - 1, y - 1, 4, 3);
    }
    for (let a = -1.75; a <= 1.75; a += 0.04) {
      const x = cx + dir * ((isTall ? 9.5 : 12) + Math.cos(a) * handleW);
      const y = TROPHY.rim + handleY + Math.sin(a) * handleH;
      dot(a < 0 ? tones[4] : tones[3], x, y - 1, 2, 1);
      dot(tones[2], x, y, 2, 1);
    }
  }
  const turn = (y, radius, list) => {
    for (let x = -snap(radius); x < snap(radius); x += step) dot(shade((x + step / 2) / radius, list), cx + x, y, step, step);
  };
  const last = profile.at(-1)[0];
  for (let y = 0; y < last + 1; y += step) {
    const i = Math.max(0, profile.findIndex(([h]) => h >= Math.min(y, last)) - 1);
    const [[y0, r0], [y1, r1]] = [profile[i], profile[i + 1]];
    const q = clamp((y - y0) / (y1 - y0), 0, 1);
    // Curva suave no bojo, em vez de cone
    const radius = r0 + (r1 - r0) * (r0 - r1 > 2 ? q * q * 0.6 + q * 0.4 : q);
    const isEngraved = Math.floor(y) === 5 || Math.floor(y) === (isTall ? 26 : 13);
    turn(TROPHY.rim + y, radius, isEngraved ? [tones[0], tones[0], tones[1], tones[1], tones[2]] : tones);
  }
  // Boca da taça, vista um pouco de cima
  const mouth = profile[0][1] - 1;
  for (let y = -2; y < 2; y += step) {
    const half = snap(mouth * Math.sqrt(1 - ((y + step / 2) / 2.6) ** 2));
    dot(y < 0 ? tones[1] : tones[0], cx - half, TROPHY.rim + y, half * 2, step);
  }
  // Base de madeira, com a plaqueta
  const baseTop = TROPHY.rim + last + 1;
  for (let y = 0; baseTop + y < TROPHY.height; y++) {
    const half = y < 2 ? 10 : 12;
    for (let x = -half; x < half; x++) dot(y === 2 || y === 0 ? wood[4] : shade((x + 0.5) / half, [wood[0], wood[1], wood[2], wood[3], wood[3]]).replace('#ffffff', wood[4]), cx + x, baseTop + y);
    if (y > 3 && y < 7) dot(y === 4 ? tones[4] : tones[3], cx - 5, baseTop + y, 10);
  }
  if (top === 'ball') {
    for (let y = -6; y <= 6; y += step) {
      for (let x = -6; x <= 6; x += step) {
        const edge = (x * x + y * y) / 40;
        if (edge > 1) continue;
        const light = 0.55 * Math.sqrt(1 - edge) - x * 0.09 - y * 0.1;
        const isSeam = Math.round(x + y * 2 + 20) % 7 === 0 || Math.round(x * 2 - y + 20) % 9 === 0;
        dot(isSeam ? tones[1] : light > 0.95 ? '#ffffff' : light > 0.7 ? tones[4] : light > 0.35 ? tones[3] : light > 0 ? tones[2] : tones[1], cx + x, TROPHY.rim - 5 + y, step, step);
      }
    }
  } else if (top === 'crown') {
    for (let x = -10; x < 10; x++) {
      const peak = Math.abs(((x + 10) % 7) - 3);
      dot(shade((x + 0.5) / 10, tones), cx + x, TROPHY.rim - 9 + peak * 1.6, 1, 9 - Math.round(peak * 1.6));
    }
    [-7, 0, 7].forEach((x, i) => {
      dot(['#ef4444', '#38bdf8', '#22c55e'][i], cx + x - 1, TROPHY.rim - 12, 2, 2);
      dot('#ffffff', cx + x - 1, TROPHY.rim - 12);
    });
    dot(tones[1], cx - 10, TROPHY.rim - 2, 20);
  }
  trophyArt.set(key, canvas);
  return canvas;
}

/* ==========================================================================
   CENÁRIO
   ========================================================================== */
const NIGHT = ['#050818', '#0a1030', '#121c4a', '#1f2f6e'].map(toRgb);

function paintBackdrop(ctx, team, label) {
  const star = toRgb('#c7d2fe');
  paintPixels(ctx, 0, 0, WIDTH, SKY_H + 6, (x, y) => (
    grain(x, y + 500) > 0.9975 ? star : NIGHT[Math.min(3, Math.floor(y / SKY_H * 3 + ((x & 1) * 2 + ((x ^ y) & 1)) / 4 * 0.9))]
  ));
  // Refletores dos dois lados do estádio
  [54, 458].forEach(cx => {
    ctx.fillStyle = '#2b3558';
    ctx.fillRect(cx - 2, 20, 4, SKY_H - 20);
    ctx.fillRect(cx - 24, 4, 48, 18);
    ctx.fillStyle = '#4b5a8a';
    ctx.fillRect(cx - 24, 4, 48, 1);
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = '#bfe3ff';
        ctx.fillRect(cx - 21 + i * 9, 6 + row * 8, 6, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 20 + i * 9, 7 + row * 8, 4, 4);
      }
    }
  });
  // Marquise
  [['#a9b8dc', 1], ['#5a6a98', 2], ['#28345c', 5]].reduce((y, [color, h]) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, WIDTH, h);
    return y + h;
  }, SKY_H - 2);

  // Placas da festa, nas cores do campeão
  const edges = [0, 94, 256, 418, WIDTH];
  const words = ['CAMPEAO', label, label, 'CAMPEAO'];
  for (let n = 0; n < 4; n++) {
    const isMain = n % 3 === 0;
    const width = edges[n + 1] - edges[n];
    const [ground, ink] = isMain ? [team.shirt, team.trim] : [team.trim, team.shirt];
    const color = toRgb(ground);
    const left = edges[n];
    [[color.map(v => v * 1.1 + 34), 0, 2], [color, 2, 17], [color.map(v => v * 0.6), 19, 5]].forEach(([tone, y, h]) => {
      ctx.fillStyle = css(tone);
      ctx.fillRect(left, BOARD.top + y, width, h);
    });
    ctx.fillStyle = '#0c0e20';
    ctx.fillRect(left, BOARD.top, 2, BOARD.height);
    const { dots, width: size } = getTextDots(words[n]);
    const isAlike = toRgb(ink).reduce((sum, v, i) => sum + Math.abs(v - color[i]), 0) < 150;
    ctx.fillStyle = isAlike ? '#facc15' : ink;
    dots.forEach(([x, y]) => ctx.fillRect(Math.round(left + width / 2 - size) + x * 2, BOARD.top + 4 + y * 2, 2, 2));
  }

  // Gramado à noite
  const grass = [['#17691f', '#1d7826', '#24862c', '#2f9836'], ['#22822a', '#2b9430', '#35a53a', '#4bbb4a']].map(list => list.map(toRgb));
  const grassTop = BOARD.top + BOARD.height;
  paintPixels(ctx, 0, grassTop, WIDTH, VIEW_H - grassTop, (x, y) => {
    const n = grain(x >> 1, y + 300);
    return grass[Math.floor(Math.sqrt((y - 120) * 2.2)) & 1][y < grassTop + 4 || n < 0.2 ? 0 : n < 0.52 ? 1 : n < 0.88 ? 2 : 3];
  });
  paintPlatform(ctx, team);
}

/** Palco: tapete nas cores do time, o degrau do capitão e a frente com lâmpadas. */
function paintPlatform(ctx, team) {
  const { back, front, face, left, right } = STAGE;
  const main = toRgb(team.shirt);
  const trim = toRgb(team.trim);
  const row = (tone, x0, x1, y, h = 1) => {
    ctx.fillStyle = css(tone);
    ctx.fillRect(Math.round(x0), y, Math.round(x1 - x0), h);
  };
  ctx.fillStyle = 'rgba(4,30,14,.55)';
  ctx.fillRect(left - 6, front + face - 2, right - left + 28, 8);
  for (let y = back; y < front; y++) {
    const q = (y - back) / (front - back);
    const inset = (1 - q) * 20;
    const tone = blend(main, [8, 10, 30], 0.42 - q * 0.2);
    row(tone, left + inset, right - inset, y);
    row(blend(trim, [8, 10, 30], 0.25), left + inset + 5, left + inset + 9, y);
    row(blend(trim, [8, 10, 30], 0.25), right - inset - 9, right - inset - 5, y);
  }
  row([250, 204, 21], left, right, front, 2);
  row(blend(main, [8, 10, 30], 0.55), left, right, front + 2, face - 2);
  row(blend(main, [8, 10, 30], 0.8), left, right, front + face - 2, 2);
  // Degrau do capitão
  const step = { x0: MIDDLE - 34, x1: MIDDLE + 34, top: CAPTAIN.y - 8 };
  for (let y = step.top; y < step.top + 12; y++) row(blend(trim, [255, 255, 255], 0.12), step.x0 + (step.top + 12 - y) / 3, step.x1 - (step.top + 12 - y) / 3, y);
  row([250, 204, 21], step.x0, step.x1, step.top + 12, 1);
  row(blend(trim, [8, 10, 30], 0.35), step.x0, step.x1, step.top + 13, 9);
  row(blend(trim, [8, 10, 30], 0.6), step.x0, step.x1, step.top + 20, 2);
}

/** Tudo o que não muda durante a festa de um campeão. `team` é o uniforme pronto, com goleiro, sigla e nome. */
export function createTitleStage(team, { competition, year }) {
  const kits = { home: team, away: team, isSolo: true };
  const crowd = createCrowd(kits);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0e1022';
  ctx.fillRect(0, 0, WIDTH, VIEW_H);
  const seats = paintFrontSeats(ctx, WIDTH, BOARD.top - 1, crowd).filter(seat => seat.y > SKY_H + 2);
  paintBackdrop(ctx, team, String(year));
  if (isFineView()) gradeCanvas(canvas);
  const poles = [30, 96, 170, 342, 416, 486].map((x, i) => ({ x, y: 100 - (i % 2) * 12, side: 'home' }));
  const drawFlags = createFlags(crowd, kits, [], poles);
  championBook.load();
  return { team, kits, canvas, seats, drawFlags, title: cleanAscii(competition).slice(0, 35), year };
}

/* ==========================================================================
   LUZES, FOGOS E PAPEL
   ========================================================================== */
const SHELLS = [[78, 26, 0], [420, 22, 13], [256, 18, 27], [150, 30, 40], [352, 28, 52], [214, 24, 66], [470, 34, 78], [30, 32, 88]];
const SHELL_LOOP = 96;

function drawFireworks(ctx, t, colors) {
  SHELLS.forEach(([x, y, delay], n) => {
    const age = wrap(t - delay, SHELL_LOOP);
    if (t < delay || age > 44) return;
    const color = colors[n % colors.length];
    if (age < 9) {
      // Sobe riscando
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i ? '#fbbf24' : '#ffffff';
        ctx.fillRect(x + ((i + age | 0) & 1), Math.round(SKY_H - (SKY_H - y) * (age / 9)) + i * 3, 2, 2);
      }
      return;
    }
    const life = age - 9;
    const spread = 46 * (1 - Math.exp(-life / 7));
    for (let i = 0; i < 28; i++) {
      const angle = i / 28 * Math.PI * 2 + n;
      const reach = spread * (i % 3 === 0 ? 0.62 : 1) * (0.9 + 0.2 * grain(i, n));
      for (let trail = 0; trail < 5; trail++) {
        if (life > 22 && (i + trail + (t >> 1)) % 3) continue;
        const r = reach - trail * 3.4;
        if (r < 1) continue;
        ctx.fillStyle = trail === 0 && life < 16 ? '#ffffff' : trail < 3 ? color[4] : color[3];
        const size = trail < 3 ? 2 : 1;
        ctx.fillRect(Math.round(x + Math.cos(angle) * r), Math.round(y + Math.sin(angle) * r * 0.9 + life * life * 0.012), size, size);
      }
    }
  });
}

/** Canhões de luz: vão e voltam atrás do elenco. */
function drawBeams(ctx, t, power) {
  [[54, 0.5], [54, 0.95], [458, -0.5], [458, -0.95]].forEach(([x, lean], n) => {
    const slope = lean + Math.sin(t * 0.045 + n * 1.7) * 0.34;
    ctx.fillStyle = `rgba(214,232,255,${0.07 * power})`;
    for (let y = 22; y < STAGE.front; y += 2) {
      const half = 3 + (y - 22) * 0.13;
      ctx.fillRect(Math.round(x + slope * (y - 22) - half), y, Math.round(half * 2), 2);
    }
  });
}

/** Papel picado: jato dos dois canhões do palco na hora da taça, e chuva depois. */
function drawConfetti(ctx, t, age, colors) {
  const paint = (i, x, y) => {
    const flip = (i + (t >> 2)) % 4;
    ctx.fillStyle = colors[i % colors.length][flip === 1 ? 4 : flip === 3 ? 1 : 3];
    ctx.fillRect(Math.round(x), Math.round(y), flip % 2 ? 3 : 2, flip % 2 ? 2 : 3);
  };
  if (age >= 0 && age < 70) {
    for (let i = 0; i < 110; i++) {
      const dir = i & 1 ? 1 : -1;
      const speed = 4.4 + grain(i, 21) * 4.6;
      const angle = 0.9 + grain(i, 22) * 0.55;
      const drag = (1 - Math.exp(-age * 0.075)) / 0.075;
      const x = MIDDLE - dir * 206 + dir * Math.cos(angle) * speed * drag + Math.sin(t * 0.2 + i) * 3;
      const y = STAGE.front - Math.sin(angle) * speed * drag + age * age * 0.026 * (0.7 + grain(i, 23) * 0.6);
      if (y < BANNER_Y - 2) paint(i, x, y);
    }
  }
  const rain = clamp((age - 14) / 30, 0, 1) * 130;
  for (let i = 0; i < rain; i++) {
    const speed = 0.8 + grain(i, 3) * 1.1;
    const y = wrap(grain(i, 2) * 260 + (t - RAISE_AT) * speed, 260) - 6;
    if (y < BANNER_Y - 2) paint(i, grain(i, 1) * WIDTH + Math.sin(t * 0.07 + i) * 9, y);
  }
}

/** Brilho em cruz que passeia pela taça. */
function drawGleam(ctx, x, y, t) {
  [[-9, 6, 0], [8, 16, 17], [-3, -6, 31]].forEach(([dx, dy, delay]) => {
    const age = wrap(t - delay, 48);
    if (age > 9) return;
    const size = Math.round(6 * Math.sin((age + 0.5) / 10 * Math.PI));
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(x + dx - size, y + dy, size * 2 + 1, 1);
    ctx.fillRect(x + dx, y + dy - size, 1, size * 2 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + dx - 1, y + dy - 1, 3, 3);
  });
}

/* ==========================================================================
   CENA
   ========================================================================== */
function drawMember(ctx, team, { anim, frame, turn = 4, x, y, lift = 0, look, isKeeper = false }) {
  if (!championBook.getSheet()) return;
  const index = championBook.getFrameIndex(anim, frame, turn * Math.PI / 8);
  championBook.drawBody(ctx, index, Math.round(x), Math.round(y - lift), { sprite: isKeeper ? team.keeper : team, look, isKeeper });
}
function drawMemberShadow(ctx, { x, y, lift = 0 }) {
  ctx.fillStyle = 'rgba(4,6,20,.42)';
  const half = 17 - lift * 0.25;
  [[-3, 0.7], [-2, 0.9], [-1, 1], [0, 1], [1, 0.9], [2, 0.7]].forEach(([dy, w]) => ctx.fillRect(Math.round(x + 3 - half * w), Math.round(y + dy), Math.round(half * w * 2), 1));
}

/** Desenha a festa no quadro `tick`. A taça sobe em RAISE_AT, e a cena recomeça a cada LOOP. */
export function drawTitleStage(ctx, stage, tick, titleKey) {
  const { team, canvas, seats, drawFlags, title, year } = stage;
  const t = Math.floor(tick);
  const at = wrap(tick, LOOP);
  const age = at - RAISE_AT - RAISE_LEN;
  // Só na primeira vez o estádio prende a respiração: depois, a festa não para
  const isParty = tick >= RAISE_AT + RAISE_LEN - 2;
  const isUp = age >= -2 && at < LOWER_AT;
  const colors = stage.colors ??= [team.shirt, team.trim, '#facc15', '#f8fafc'].map(hex => getColorRamp(hex).map(css));
  // Fogo escuro some no céu da noite: vale o dourado no lugar
  stage.sparks ??= [team.shirt, '#facc15', team.trim, '#f8fafc'].map(hex => getColorRamp(getLum(hex) < 70 ? '#facc15' : hex).map(css));
  const view = { x: 0, y: 0, width: WIDTH };

  ctx.save();
  setPixelView(ctx);
  ctx.drawImage(canvas, 0, 0);
  if (isParty) drawFireworks(ctx, t - RAISE_AT - RAISE_LEN, stage.sparks);
  drawFans(ctx, view, tick, seats, isParty ? 'home' : null);
  drawFlags(ctx, view, tick, isParty ? 'home' : null);
  // As fileiras da festa não passam por cima das placas
  ctx.drawImage(canvas, 0, BOARD.top, WIDTH, STAGE.back - BOARD.top, 0, BOARD.top, WIDTH, STAGE.back - BOARD.top);
  drawBeams(ctx, tick, isParty ? 1 : 0.55);

  const members = SQUAD.map((spot, i) => {
    const pace = tick * (0.052 + (i % 3) * 0.004) + i * 0.29;
    if (!isUp) return { ...spot, anim: 'wait', frame: tick * 0.045 + i * 0.13, turn: spot.turn ?? 4 };
    const isHugging = spot.anim === 'hug';
    // Os abraçados balançam juntos; os outros saltam, e o pulo acompanha a pose
    const frame = isHugging ? tick * 0.034 : pace;
    const lift = isHugging ? 0 : Math.max(0, Math.sin((frame % 1) * Math.PI * 2 - Math.PI / 2)) * (spot.anim === 'jump' ? 15 : 7);
    return { ...spot, frame, lift, x: spot.x + (isHugging ? Math.sin(frame * Math.PI * 2) * 4 : 0) };
  });
  const [back, front] = [members.slice(0, 6), members.slice(6)];
  back.forEach(member => drawMemberShadow(ctx, member));
  back.forEach(member => drawMember(ctx, team, member));

  // Capitão e taça
  let anim = 'raise';
  let step = 0;
  if (at >= LOWER_AT) step = clamp(RAISE_LEN - 1 - Math.floor(at - LOWER_AT), 0, RAISE_LEN - 1);
  else if (at >= RAISE_AT + RAISE_LEN) {
    anim = 'shake';
    step = Math.floor(age * 0.5) % 8;
  } else if (at >= RAISE_AT) step = Math.min(RAISE_LEN - 1, Math.floor(at - RAISE_AT));
  const count = HANDS[anim].length;
  const trophy = getTrophyArt(titleKey);
  drawMemberShadow(ctx, CAPTAIN);
  drawMember(ctx, team, { ...CAPTAIN, anim, frame: (step + 0.5) / count });
  const rise = anim === 'shake' ? 1 : clamp((step - LIFT_FROM) / (RAISE_LEN - 1 - LIFT_FROM), 0, 1);
  const trophyX = MIDDLE - TROPHY.width / 2;
  const trophyY = Math.round(CAPTAIN.y + (HANDS[anim][step] + GRIP) * rise + 3 * (1 - rise)) - TROPHY.height;
  ctx.drawImage(trophy, trophyX, trophyY, TROPHY.width, TROPHY.height);
  if (isUp) drawGleam(ctx, MIDDLE, trophyY + TROPHY.rim + 8, t);

  front.forEach(member => drawMemberShadow(ctx, member));
  front.forEach(member => drawMember(ctx, team, member));
  // Lâmpadas na frente do palco
  for (let i = 0; i < 19; i++) {
    ctx.fillStyle = (i + (t >> 3)) % 3 ? '#92600a' : '#fff7c2';
    ctx.fillRect(STAGE.left + 12 + i * 20, STAGE.front + 7, 4, 4);
  }
  drawConfetti(ctx, t, isParty ? (tick < LOOP ? age : age < 0 ? 200 : age) : -1, colors);
  if (age >= -1 && age < 3) {
    ctx.fillStyle = `rgba(255,255,255,${0.32 - (age + 1) * 0.08})`;
    ctx.fillRect(0, 0, WIDTH, VIEW_H);
  }

  // Letreiro
  ctx.fillStyle = '#070b1c';
  ctx.fillRect(0, BANNER_Y, WIDTH, VIEW_H - BANNER_Y);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, BANNER_Y, WIDTH, 2);
  ctx.fillStyle = colors[0][2];
  ctx.fillRect(0, BANNER_Y + 2, WIDTH, 2);
  drawLetters(ctx, team.name.slice(0, 40), MIDDLE, BANNER_Y + 9, 2, SILVER);
  drawLetters(ctx, `${title} ${year}`, MIDDLE, BANNER_Y + 27, 2);
  ctx.restore();
}
