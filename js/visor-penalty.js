/* ==========================================================================
   VISOR PIXEL-ART: PÊNALTIS, COM A CÂMERA ATRÁS DO BATEDOR (Sprint 18.5)
   Serve à disputa e ao pênalti no jogo. Um ponto da cena tem `x` (para o lado, a partir do meio do gol),
   `d` (0 na linha do gol, 1 na marca da cal) e `h` (altura), em pixels da linha do gol. Quem está mais perto
   aparece maior: é a única câmera do visor com perspectiva, e as medidas não mudam de uma cobrança para outra.
   ========================================================================== */

import { getBestTextColor } from './crests.js';
import { createCrowd, createFlags, drawCatchers, drawFans, drawPaper, getCrowdKey, paintFrontSeats } from './visor-crowd.js';
import { camera, cleanAscii, createArt, DEFAULT_SPONSORS, isFineView, setPixelView, SUPER_DENSITY } from './visor-draw.js';
import { drawBallArt } from './visor-field.js';
import { gradeCanvas, noise } from './visor-finish.js';
import { css, getTextDots, grain, toRgb, VIEW_H } from './visor-ground.js';
import { penaltyBook } from './visor-sprites.js';
import { FENCE_H, getFenceTone, getPitch, getWear, wearTone } from './visor-pitch.js';
import { drawFrontOutside, getPlan, isBareGround } from './visor-stands.js';
import { drawStadiumLight } from './visor-super.js';
import {
  ditherTone, drawFineBallShadow, drawFineBar, drawWire, getBandTone, getBlade, getPanelGlow, getPanelTone, NET_WIRE, shadeGrass, wearChalk, writePanel
} from './visor-super-field.js';

const WIDTH = 512;
const MIDDLE = WIDTH / 2;
/** Gol: a mesma proporção entre a altura dele e a das pessoas que há no campo inclinado. */
export const PENALTY_GOAL = { half: 150, height: 100, line: 152, depth: 0.2 };
const STEP = 54; // da linha do gol à marca da cal, na tela
const NEAR = 0.25; // quanto a marca da cal aumenta em relação à linha do gol
const GRASS_TOP = 128;
const BOARD = { top: 98, height: 30, width: 196 };
const GRAVITY = 0.46; // a do campo inclinado (0,31), na escala desta câmera
const BALL_R = 7;
const SUB = 2; // quadros de cálculo por quadro de animação

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mix = (a, b, t) => a + (b - a) * t;
const getScale = d => 1 + NEAR * d;
const project = ({ x, d, h = 0 }) => [MIDDLE + x * getScale(d), PENALTY_GOAL.line + STEP * d - h * getScale(d)];

/* ==========================================================================
   CENÁRIO
   ========================================================================== */
const GRASS = [['#1f8428', '#279430', '#30a236', '#43b446'], ['#2f9e2c', '#3cb236', '#48c040', '#66d455']].map(tones => tones.map(toRgb));
/** Faixas do gramado, paralelas à linha de fundo: a altura de cada uma cresce com a proximidade. */
const BANDS = [GRASS_TOP, 139, PENALTY_GOAL.line, 165, 179, 195, 213, 233, VIEW_H];

/** Gasto do gramado: a boca do gol e a marca da cal são o pior lugar do campo. */
const SPOT_Y = PENALTY_GOAL.line + STEP;
const getPenaltyWear = (works, x, y) => getWear(works, Math.max(1 - Math.hypot((x - MIDDLE) / 150, (y - PENALTY_GOAL.line - 5) / 22), 1 - Math.hypot((x - MIDDLE) / 52, (y - SPOT_Y) / 15), 0), noise(x / 74 + 4, y / 20), noise(x / 8, y / 4));

function paintGrass(ctx, works) {
  const { stripe, patches, chalk } = getPitch(works);
  const image = ctx.createImageData(WIDTH, VIEW_H - GRASS_TOP);
  for (let y = GRASS_TOP; y < VIEW_H; y++) {
    const cut = BANDS.findLastIndex(top => y >= top) & 1 ? 0.5 + stripe / 2 : 0.5 - stripe / 2;
    const shade = y - GRASS_TOP < 3 ? 0.62 : y - GRASS_TOP < 6 ? 0.82 : 1;
    for (let x = 0; x < WIDTH; x++) {
      const n = grain(x >> 1, y + 900);
      const at = n < 0.2 ? 0 : n < 0.52 ? 1 : n < 0.86 || grain(x, y + 900) < 0.5 ? 2 : 3;
      let tone = GRASS[0][at].map((value, k) => value + (GRASS[1][at][k] - value) * cut);
      if (patches) tone = wearTone(works, tone, getPenaltyWear(works, x, y));
      image.data.set([tone[0] * shade, tone[1] * shade, tone[2] * shade, 255], ((y - GRASS_TOP) * WIDTH + x) * 4);
    }
  }
  ctx.putImageData(image, 0, GRASS_TOP);
  const line = (y, height) => {
    for (let x = 0; x < WIDTH; x++) {
      if (grain(x >> 2, y + 60) > chalk) continue;
      ctx.fillStyle = grain(x, y) < 0.2 ? '#c4e2b0' : '#f0f8e4';
      ctx.fillRect(x, y, 1, height);
    }
  };
  line(PENALTY_GOAL.line - 1, 3);
  line(179, 3);
  // Marca da cal
  [[-7, 14, -1], [-8, 16, 0], [-7, 14, 1]].forEach(([left, width, dy]) => {
    ctx.fillStyle = '#f0f8e4';
    ctx.fillRect(MIDDLE + left, PENALTY_GOAL.line + STEP + dy, width, 1);
  });
}

function paintBoards(ctx, sponsors) {
  ctx.fillStyle = '#39415f';
  ctx.fillRect(0, BOARD.top - 7, WIDTH, 7);
  ctx.fillStyle = '#a7b2d6';
  ctx.fillRect(0, BOARD.top - 8, WIDTH, 1);
  for (let n = -1; n < 3; n++) {
    const sponsor = sponsors[(n + sponsors.length) % sponsors.length];
    const left = MIDDLE - BOARD.width / 2 + (n - 0) * BOARD.width;
    const color = toRgb(sponsor.bg || '#1e293b');
    const strip = (tone, top, height) => {
      ctx.fillStyle = css(tone);
      ctx.fillRect(left, BOARD.top + top, BOARD.width, height);
    };
    strip(color.map(v => v * 1.1 + 34), 0, 2);
    strip(color, 2, 22);
    strip(color.map(v => v * 0.6), 24, 6);
    ctx.fillStyle = '#0c0e20';
    ctx.fillRect(left, BOARD.top, 2, BOARD.height);
    const { dots, width } = getTextDots(cleanAscii(sponsor.short || sponsor.brand).slice(0, 14));
    ctx.fillStyle = sponsor.fg || '#facc15';
    dots.forEach(([x, y]) => ctx.fillRect(left + Math.round(BOARD.width / 2 - width) + x * 2, BOARD.top + 6 + y * 2, 2, 2));
  }
}

/** Gramado da Super: a mesma grama do campo, gasta na boca do gol e na marca da cal, com a cal lisa por cima. */
function paintFineGrass(ctx, works) {
  const { stripe, patches: hasWear, chalk: strength } = getPitch(works);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = VIEW_H - GRASS_TOP;
  const layer = canvas.getContext('2d');
  const image = layer.createImageData(canvas.width, canvas.height);
  for (let y = GRASS_TOP; y < VIEW_H; y++) {
    const band = BANDS.findLastIndex(top => y >= top);
    const inBand = (y - BANDS[band]) / (BANDS[band + 1] - BANDS[band] || 1);
    const edge = Math.min(1, (y - GRASS_TOP + 1) / 12);
    for (let x = 0; x < WIDTH; x++) {
      const patches = (noise(x / 70, y / 26) - 0.5) * 20 + (noise(x / 19 + 40, y / 9) - 0.5) * 12;
      const [dark, bright] = [0, 1].map(isLight => getBandTone(isLight, inBand, patches + getBlade(x, y + 900)));
      const cut = dark.map((value, k) => value + (bright[k] - value) * (band & 1 ? 0.5 + stripe / 2 : 0.5 - stripe / 2));
      const grass = hasWear ? wearTone(works, cut, getPenaltyWear(works, x, y)) : cut;
      const tone = ditherTone(shadeGrass(grass, 0.55 + 0.47 * edge), x, y);
      image.data.set([...tone, 255], ((y - GRASS_TOP) * WIDTH + x) * 4);
    }
  }
  layer.putImageData(image, 0, 0);
  ctx.drawImage(canvas, 0, GRASS_TOP);
  const { canvas: chalk, ctx: line } = createArt(WIDTH, VIEW_H);
  line.fillStyle = '#f4f8ea';
  line.fillRect(0, PENALTY_GOAL.line - 1, WIDTH, 2.8);
  line.fillRect(0, 179, WIDTH, 3);
  line.beginPath();
  line.ellipse(MIDDLE, SPOT_Y + 0.5, 8, 2, 0, 0, Math.PI * 2);
  line.fill();
  wearChalk(chalk, 0, strength);
  ctx.drawImage(chalk, 0, 0, WIDTH, VIEW_H);
}

function paintFineBoards(ctx, sponsors) {
  const step = 1 / SUPER_DENSITY;
  for (let h = 0; h < 8; h += step) {
    ctx.fillStyle = css([167, 178, 214].map(value => value * (h < 1 ? 1 : 0.42 - h * 0.012)));
    ctx.fillRect(0, BOARD.top - 8 + h, WIDTH, step);
  }
  for (let n = -1; n < 3; n++) {
    const sponsor = sponsors[(n + sponsors.length) % sponsors.length];
    const left = MIDDLE - BOARD.width / 2 + n * BOARD.width;
    const color = toRgb(sponsor.bg || '#1e293b');
    for (let x = 0; x < BOARD.width; x += 2) {
      const glow = 1.12 * getPanelGlow(x, BOARD.width);
      for (let h = 0; h < BOARD.height; h += step) {
        ctx.fillStyle = css(getPanelTone(color, h, BOARD.height, glow));
        ctx.fillRect(left + x, BOARD.top + h, 2, step);
      }
    }
    ctx.fillStyle = '#0a0c1e';
    ctx.fillRect(left, BOARD.top + 1, 1.5, BOARD.height - 1);
    writePanel(ctx, sponsor, left + BOARD.width / 2, BOARD.top + 13.5, 20, BOARD.width - 16);
  }
}

/** Alambrado atrás do gol, no estádio sem obra: barranco de terra embaixo e a tela na frente da torcida. */
function paintFence(ctx) {
  for (let y = BOARD.top - 8; y < GRASS_TOP; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const light = (0.62 + grain(x >> 1, y) * 0.22) * (y > GRASS_TOP - 8 ? 1.1 : 1);
      ctx.fillStyle = css([146, 120, 84].map(value => value * light));
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const zoom = (GRASS_TOP - 62) / FENCE_H;
  for (let x = 0; x < WIDTH; x++) {
    for (let y = 62; y < GRASS_TOP; y++) {
      const tone = getFenceTone(x / 1.6, (GRASS_TOP - y) / zoom);
      if (!tone) continue;
      ctx.fillStyle = `rgba(${tone[0]},${tone[1]},${tone[2]},${(tone[3] / 255) * 0.8})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

/** Fundo de uma partida, pintado uma vez: torcida, placas e gramado. */
const scenery = { key: '', stage: null };
function getScenery(kits, sponsorList) {
  const sponsors = sponsorList?.length ? sponsorList : DEFAULT_SPONSORS;
  const key = camera.density + JSON.stringify([kits.home.kit, kits.home.abbr, kits.away.kit, kits.away.abbr, getCrowdKey(kits), sponsors]);
  if (scenery.key !== key) {
    const { canvas, ctx } = createArt(WIDTH, VIEW_H);
    ctx.fillStyle = '#0e1022';
    ctx.fillRect(0, 0, WIDTH, VIEW_H);
    const crowd = createCrowd(kits);
    const seats = paintFrontSeats(ctx, WIDTH, BOARD.top - 6, crowd);
    if (isFineView()) {
      if (isBareGround(crowd.works)) paintFence(ctx);
      else paintFineBoards(ctx, sponsors);
      paintFineGrass(ctx, crowd.works);
      gradeCanvas(canvas);
    } else {
      if (isBareGround(crowd.works)) paintFence(ctx);
      else paintBoards(ctx, sponsors);
      paintGrass(ctx, crowd.works);
    }
    const poles = [[40, 'home'], [128, 'away'], [300, 'home'], [372, 'home'], [450, 'home']].map(([x, side], i) => (
      { x, y: 84 - (i % 2) * 14, side: kits.isNeutral ? (x < MIDDLE ? 'away' : 'home') : side }));
    Object.assign(scenery, { key, stage: { canvas, crowd, seats, drawFlags: createFlags(crowd, kits, [], poles, seats) } });
  }
  return scenery.stage;
}

/* ==========================================================================
   GOL
   ========================================================================== */
const FRAME = { left: MIDDLE - PENALTY_GOAL.half, right: MIDDLE + PENALTY_GOAL.half, top: PENALTY_GOAL.line - PENALTY_GOAL.height };
const NET = { left: FRAME.left - 12, top: FRAME.top - 6, width: PENALTY_GOAL.half * 2 + 24, height: PENALTY_GOAL.height + 10 };

/** Rede: teto, lados e fundo. `bulge` é o ponto estufado, { size, x, y }, na tela. */
function paintNet(bulge) {
  const { canvas, ctx } = createArt(NET.width, NET.height);
  const isFine = isFineView();
  const image = isFine ? null : ctx.createImageData(NET.width, NET.height);
  /** Lugar de um ponto da malha na imagem. Ela se abre em volta de onde a bola empurra, e cede um pouco para baixo. */
  const place = (x, y) => {
    if (!bulge) return [x - NET.left, y - NET.top];
    const [dx, dy] = [x - bulge.x, y - bulge.y];
    const pull = bulge.size * Math.exp(-(dx * dx + dy * dy) / 520);
    const reach = Math.hypot(dx, dy) || 1;
    return [x + dx / reach * pull - NET.left, y + dy / reach * pull + pull * 0.35 - NET.top];
  };
  const dot = (x, y, tone) => {
    const [px, py] = place(x, y).map(Math.round);
    if (px >= 0 && px < NET.width && py >= 0 && py < NET.height) image.data.set(tone, (py * NET.width + px) * 4);
  };
  const thread = (x0, y0, x1, y1, tone) => {
    if (isFine) {
      // Em trechos curtos, para o fio acompanhar a rede estufada
      const parts = bulge ? 14 : 1;
      const color = `rgba(${tone.slice(0, 3).join(',')},${tone[3] / 255 + 0.1})`;
      for (let i = 0; i < parts; i++) {
        drawWire(ctx, place(mix(x0, x1, i / parts), mix(y0, y1, i / parts)), place(mix(x0, x1, (i + 1) / parts), mix(y0, y1, (i + 1) / parts)), color, NET_WIRE);
      }
      return;
    }
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) dot(mix(x0, x1, i / steps), mix(y0, y1, i / steps), tone);
  };
  const back = { left: FRAME.left + 13, right: FRAME.right - 13, top: FRAME.top + 12, bottom: PENALTY_GOAL.line - 11 };
  const [side, main] = [[196, 208, 236, 105], [232, 238, 252, 150]];
  const columns = 34;
  const rows = 9;
  for (let i = 0; i <= columns; i++) {
    const q = i / columns;
    thread(mix(FRAME.left, FRAME.right, q), FRAME.top, mix(back.left, back.right, q), back.top, side);
  }
  for (let i = 1; i <= 2; i++) thread(mix(FRAME.left, back.left, i / 3), mix(FRAME.top, back.top, i / 3), mix(FRAME.right, back.right, i / 3), mix(FRAME.top, back.top, i / 3), side);
  [['left', 1], ['right', -1]].forEach(([edge]) => {
    for (let i = 0; i <= rows; i++) thread(FRAME[edge], mix(FRAME.top, PENALTY_GOAL.line, i / rows), back[edge], mix(back.top, back.bottom, i / rows), side);
    for (let i = 1; i <= 2; i++) thread(mix(FRAME[edge], back[edge], i / 3), mix(FRAME.top, back.top, i / 3), mix(FRAME[edge], back[edge], i / 3), mix(PENALTY_GOAL.line, back.bottom, i / 3), side);
  });
  for (let i = 0; i <= columns; i++) thread(mix(back.left, back.right, i / columns), back.top, mix(back.left, back.right, i / columns), back.bottom, main);
  for (let i = 0; i <= rows; i++) thread(back.left, mix(back.top, back.bottom, i / rows), back.right, mix(back.top, back.bottom, i / rows), main);
  if (image) ctx.putImageData(image, 0, 0);
  return canvas;
}

const nets = new Map();
function getNet(bulge) {
  const still = `${camera.density}|`;
  const key = bulge ? `${still}${bulge.size}|${bulge.x}|${bulge.y}` : still;
  if (!nets.has(key)) {
    // Só a rede parada fica guardada para sempre
    if (nets.size > 24) [...nets.keys()].filter(name => !name.endsWith('|')).forEach(name => nets.delete(name));
    nets.set(key, paintNet(bulge));
  }
  return nets.get(key);
}

function drawFrame(ctx, shake) {
  const { left, right, top } = FRAME;
  const post = (x, dir) => [['#ffffff', 0, 2], ['#d4dcf0', 2, 2], ['#7c88b0', 4, 1]].forEach(([tone, dx, w]) => {
    ctx.fillStyle = tone;
    ctx.fillRect(x + (dir < 0 ? -5 : 0) + dx, top - 4, w, PENALTY_GOAL.height + 5);
  });
  ctx.fillStyle = 'rgba(8,46,16,.45)';
  ctx.fillRect(left - 3 + shake, PENALTY_GOAL.line + 1, 11, 2);
  ctx.fillRect(right - 3 + shake, PENALTY_GOAL.line + 1, 11, 2);
  if (isFineView()) {
    const [x0, x1, y] = [left - 3 + shake, right + 2 + shake, top - 3.5];
    drawFineBar(ctx, [x0, y], [x0, PENALTY_GOAL.line], 1.45);
    drawFineBar(ctx, [x1, y], [x1, PENALTY_GOAL.line], 1.45);
    drawFineBar(ctx, [x0, y], [x1, y], 1.45);
    return;
  }
  post(left + shake, -1);
  post(right + shake, 1);
  [['#ffffff', 0, 2], ['#d4dcf0', 2, 2], ['#7c88b0', 4, 1]].forEach(([tone, dy, h]) => {
    ctx.fillStyle = tone;
    ctx.fillRect(left - 5 + shake, top - 5 + dy, PENALTY_GOAL.half * 2 + 10, h);
  });
}

/* ==========================================================================
   COBRANÇA
   ========================================================================== */
/** Goleiro esticado: meio das luvas, para o lado e de altura, na folha desta câmera. Sai de penaltis.mjs. */
const REACH = { side: 54.8, height: 62 };
const CATCH_HEIGHT = 60;
const SIGN = { left: -1, center: 0, right: 1 };
/** Lugar do batedor no toque, e de onde ele vem. */
const CONTACT = { x: -24, y: 5 };
const RUN_FROM = { x: -80, y: 17 };
const RUN_CYCLE = 113; // pixels por ciclo da corrida
const RUN_FRAMES = 11;
const TOUCH_FRAME = 5; // quadro do chute em que o pé encontra a bola
const NUMBERS = [9, 10, 7, 11, 8, 5, 3, 4, 2, 6, 1];

/** Onde a bola passa e o que o goleiro faz, a partir do que o motor decidiu. */
function planKick({ outcome, targetCorner, keeperDive, index = 0 }) {
  const aim = SIGN[targetCorner] ?? 0;
  const dive = SIGN[keeperDive] ?? 0;
  const turn = index % 3; // cobranças seguidas não saem iguais
  const isLate = outcome === 'goal' && aim === dive;
  if (outcome === 'save') {
    if (!aim) return { x: 0, h: CATCH_HEIGHT, dive, lift: 0 };
    const h = [44, 66, 80][turn];
    return { x: aim * (112 + turn * 4), h, dive, lift: h - REACH.height - 3 };
  }
  if (outcome === 'post') return { x: (aim || 1) * PENALTY_GOAL.half, h: [52, 24, 70][turn], dive, lift: [-14, 4, -8][turn] };
  if (outcome === 'miss') return { x: (aim || (turn - 1) * 0.4) * 92, h: 112, dive, lift: -4 };
  // Gol: longe do goleiro; se ele acertou o canto, a bola vai mais alta e mais aberta, e ele chega atrasado
  if (!aim) return { x: dive ? -dive * 8 : 10, h: dive ? [40, 58, 30][turn] : 86, dive, lift: -6, isLate };
  return { x: aim * (isLate ? 134 : [118, 126, 112][turn]), h: isLate ? 84 : [16, 58, 34][turn], dive, lift: isLate ? -20 : [-6, 6, -14][turn], isLate };
}

/** Bola, por meio quadro: a mesma curva do pé até a rede, a luva, o ferro ou a torcida. */
function trackBall(kick, plan, { kickAt, hitAt, length }) {
  const total = hitAt - kickAt;
  const track = [];
  const free = { x: plan.x, d: 0, h: plan.h, vx: plan.x / total, vd: -1 / total, vh: plan.h / total - GRAVITY * total / 2 };
  let isLoose = false;
  let net = null;
  const isCatch = kick.outcome === 'save' && !SIGN[kick.targetCorner];
  for (let i = 0; i <= length * SUB; i++) {
    const t = i / SUB;
    const flown = t - kickAt;
    if (flown <= 0) {
      track.push({ x: 0, d: 1, h: 0, spin: 0 });
      continue;
    }
    const spin = flown * 0.55;
    if (t <= hitAt) {
      const q = flown / total;
      track.push({ x: plan.x * q, d: 1 - q, h: Math.max(0, plan.h * q + GRAVITY * total * total / 2 * q * (1 - q)), spin });
      continue;
    }
    if (isCatch) {
      track.push({ ...track.at(-1), isHeld: true });
      continue;
    }
    if (kick.outcome === 'save' && t <= hitAt + 2) {
      track.push({ ...track.at(-1) });
      continue;
    }
    if (!isLoose) {
      isLoose = true;
      const away = Math.sign(plan.x) || 1;
      if (kick.outcome === 'save') Object.assign(free, { vx: away * 3.4, vd: 0.022, vh: 2.6 });
      if (kick.outcome === 'post') Object.assign(free, { vx: -away * 4.6, vd: 0.026, vh: 1.2 });
    }
    free.x += free.vx / SUB;
    free.d += free.vd / SUB;
    free.vh -= GRAVITY / SUB;
    free.h += free.vh / SUB;
    if (free.h < 0) {
      free.h = 0;
      free.vh = free.vh < -1 ? -free.vh * 0.55 : 0;
      free.vx *= 0.8;
    }
    if (free.h === 0) free.vx *= 0.985;
    // A rede segura no fundo ou no lado, o que vier antes
    const isAtSide = Math.abs(free.x) > PENALTY_GOAL.half - 12;
    if (kick.outcome === 'goal' && !net && (free.d <= -PENALTY_GOAL.depth || isAtSide)) {
      net = { t, power: Math.hypot(free.vx, STEP * free.vd, free.vh), x: free.x, h: free.h };
      Object.assign(free, { vx: isAtSide ? -Math.sign(free.x) * 0.8 : free.vx * 0.12, vd: isAtSide ? -0.008 : 0.004, vh: Math.min(free.vh, 0) * 0.3 });
    }
    if (net && free.d < -PENALTY_GOAL.depth) free.vd = 0;
    // Por cima do travessão: alguém da torcida fica com ela
    if (kick.outcome === 'miss' && free.d < -1.22) Object.assign(free, { vx: 0, vd: 0, vh: GRAVITY / SUB, isCaught: true });
    const isRolling = Math.abs(free.vx) > 0.4 || free.h > 0;
    track.push({ x: free.x, d: free.d, h: free.h, spin: isRolling ? spin : track.at(-1).spin, isCaught: free.isCaught });
  }
  return { track, net };
}

/** Luvas do goleiro no quadro `t`, para o diagnóstico: a defesa tem de encostar nelas. */
export function getGloves(kick, t, times) {
  const { plan } = getKick(kick, times);
  const pose = getKeeperPose(kick, plan, t, times);
  return plan.dive ? { x: pose.x + plan.dive * REACH.side, h: REACH.height + pose.lift } : { x: pose.x, h: CATCH_HEIGHT };
}

const kicks = new Map(); // cobrança → percurso da bola
export function getKick(kick, times) {
  const key = [kick.outcome, kick.targetCorner, kick.keeperDive, kick.index, times.kickAt, times.hitAt, times.length].join();
  if (!kicks.has(key)) {
    if (kicks.size > 12) kicks.delete(kicks.keys().next().value);
    const plan = planKick(kick);
    kicks.set(key, { plan, ...trackBall(kick, plan, times) });
  }
  return kicks.get(key);
}

/** Pose do goleiro: { anim, frame, x, lift }. */
function getKeeperPose(kick, plan, t, { hitAt }) {
  const { dive, lift, isLate } = plan;
  const len = 12;
  const at = (anim, frame, frames, extra) => ({ anim, frame: (clamp(Math.floor(frame), 0, frames - 1) + 0.5) / frames, x: 0, lift: 0, ...extra });
  const isCatch = kick.outcome === 'save' && !dive;
  const start = hitAt - 11 + (isLate ? 6 : 0);
  const age = t - start;
  if (age < 0 || (!dive && !isCatch && !isLate)) {
    if (!dive && t > hitAt + 5 && kick.outcome === 'goal') return at('lament', 0, 1);
    if (!dive && t > hitAt + 4) return at('fistL', 9, 10);
    // Balança de um lado para o outro e abre os braços quando o batedor corre
    return at('ready', t / 5, 4, { x: Math.round(Math.sin(t * 0.32) * 3 * (age < -8 ? 1 : 0)) });
  }
  if (isCatch) return at('catch', age < 11 ? age * 0.4 : 4 + (age - 11) * 0.45, 14);
  if (!dive) return age < 14 ? at('reach', age * 0.5, 8) : at('lament', 0, 1);
  const side = dive > 0 ? 'L' : 'R';
  // No voo, as luvas chegam ao ponto do toque com o corpo todo esticado
  const reachX = kick.outcome === 'save' ? plan.x - dive * REACH.side : dive * 58;
  const fly = clamp(age / 11, 0, 1);
  const fall = clamp((age - 12) / 8, 0, 1);
  const risen = kick.outcome === 'goal' ? 0 : t - hitAt - 10;
  if (risen > 0) return at(`fist${side}`, risen * 0.8, 10, { x: reachX + dive * 8, lift: -30 * clamp(1 - (risen * 0.8 - 1.4) / 3.4, 0, 1) });
  return at(`dive${side}`, age < 9 ? age * 0.7 : age < 12 ? 7 : 7 + (age - 11) * 0.55, len, {
    x: reachX * fly ** 0.8 + dive * 8 * fall,
    lift: mix(lift * fly + Math.sin(fly * Math.PI) * 6, -30, fall * fall)
  });
}

/** Pose do batedor: { anim, frame, x, y, lift }, com o lugar dele na tela a partir da marca da cal. */
function getKickerPose(kick, t, tick, { kickAt, hitAt }) {
  const runFrom = kickAt - TOUCH_FRAME - RUN_FRAMES;
  if (t < runFrom) return { anim: 'hips', frame: 0, ...RUN_FROM, lift: 0 };
  if (t < kickAt - TOUCH_FRAME) {
    const q = (t - runFrom) / RUN_FRAMES;
    const length = Math.hypot(CONTACT.x - RUN_FROM.x, (CONTACT.y - RUN_FROM.y) * 5);
    return { anim: 'run', frame: (q - 1) * length / RUN_CYCLE + 1, x: mix(RUN_FROM.x, CONTACT.x - 8, q), y: mix(RUN_FROM.y, CONTACT.y + 2, q), lift: 0 };
  }
  const age = t - (kickAt - TOUCH_FRAME);
  const step = clamp((age - TOUCH_FRAME) / 9, 0, 1);
  const spot = age < TOUCH_FRAME
    ? { x: mix(CONTACT.x - 8, CONTACT.x, age / TOUCH_FRAME), y: mix(CONTACT.y + 2, CONTACT.y, age / TOUCH_FRAME) }
    : { x: CONTACT.x + 9 * step, y: CONTACT.y - 2 * step };
  const after = t - hitAt - 3;
  if (after < 0) return { anim: 'kick', frame: (Math.min(15, Math.floor(age)) + 0.5) / 16, ...spot, lift: 0 };
  if (kick.outcome === 'goal') return { anim: 'hail', frame: (Math.min(5, Math.floor(after * 0.8)) + 0.5) / 6, ...spot, lift: after > 7 ? Math.abs(Math.sin(tick * 0.26)) * 10 : 0 };
  return { anim: 'fall', frame: (Math.min(11, Math.floor(after * 0.62)) + 0.5) / 12, ...spot, lift: 0 };
}

function drawBallAt(ctx, { x, d, h, spin }) {
  const [px, py] = project({ x, d, h });
  const radius = Math.max(4, Math.round(BALL_R * getScale(d)));
  drawBallArt(ctx, Math.round(px), Math.round(py), radius, spin);
}

function drawBallShadow(ctx, { x, d, h }) {
  if (d < -PENALTY_GOAL.depth - 0.05) return;
  const [px, py] = project({ x, d });
  const radius = BALL_R * getScale(d);
  if (isFineView()) {
    drawFineBallShadow(ctx, px + 5 + h * 0.42, py + h * 0.08, h, radius / 5);
    return;
  }
  ctx.fillStyle = 'rgba(10,58,20,.85)';
  for (let row = -2; row <= 2; row++) {
    const half = Math.round(radius * Math.sqrt(1 - (row / 3) ** 2));
    ctx.fillRect(Math.round(px + 5 + h * 0.42) - half, Math.round(py + row + h * 0.08), half * 2, 1);
  }
}

function drawPerson(ctx, team, isKeeper, pose, x, y, extra) {
  const { getFrameIndex, drawBody, getSheet } = penaltyBook;
  if (!getSheet()) return;
  drawBody(ctx, getFrameIndex(pose.anim, pose.frame, 0), Math.round(x), Math.round(y - pose.lift), {
    sprite: isKeeper ? team.keeper : team, isKeeper, numberColor: getBestTextColor(team.shirt), ...extra
  });
}
function drawPersonShadow(ctx, pose, x, y) {
  if (penaltyBook.getSheet()) penaltyBook.drawShadow(ctx, penaltyBook.getFrameIndex(pose.anim, pose.frame, 0), Math.round(x + pose.lift * 0.42), Math.round(y + pose.lift * 0.08));
}

/** Rede estufada: enche rápido, balança e para, em poucos tamanhos. */
function getBulge(net, t) {
  if (!net || t < net.t) return null;
  const age = t - net.t;
  const swing = age < 3 ? age / 3 : Math.exp(-(age - 3) / 8) * Math.cos((age - 3) * 0.6);
  const size = Math.round(clamp(net.power * 0.9, 5, 12) * swing / 2) * 2;
  const [x, y] = project({ x: net.x, d: -PENALTY_GOAL.depth, h: net.h + BALL_R });
  return size ? { size, x: Math.round(x), y: Math.round(y) } : null;
}

function drawSparks(ctx, plan, age) {
  if (age < 0 || age > 8) return;
  const [x, y] = project({ x: plan.x, d: 0, h: plan.h + BALL_R });
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5 + 0.3;
    const reach = 6 + age * (i % 2 ? 3.4 : 2.4);
    ctx.fillStyle = i % 2 ? '#facc15' : '#ffffff';
    ctx.fillRect(Math.round(x + Math.cos(angle) * reach), Math.round(y + Math.sin(angle) * reach), 3, 3);
  }
}

/**
 * Desenha a cobrança no quadro `t`. `times` diz quando o pé toca a bola (`kickAt`), quando ela chega (`hitAt`) e a
 * duração (`length`), em quadros. Sem `kick`, mostra o goleiro à espera; com `winner`, a festa de quem venceu.
 */
export function drawPenaltyStage(ctx, { kick = null, side = 'home', winner = null, t = 0, times }, tick, width, kits, sponsors) {
  const { canvas, crowd, seats, drawFlags } = getScenery(kits, sponsors);
  const kicker = kits[winner ?? side];
  const rival = kits[(winner ?? side) === 'home' ? 'away' : 'home'];
  const isDone = kick && t >= times.hitAt;
  const other = side === 'home' ? 'away' : 'home';
  const party = winner ?? (isDone ? (kick.outcome === 'goal' ? side : other) : null);
  const view = { x: 0, y: 0, width: WIDTH };
  ctx.save();
  setPixelView(ctx, Math.round((width - WIDTH) / 2));
  ctx.drawImage(canvas, 0, 0, WIDTH, VIEW_H);
  drawFrontOutside(ctx, WIDTH, BOARD.top - 6, tick, crowd.works);
  drawFans(ctx, view, tick, seats, party);
  drawFlags(ctx, view, tick, party);
  const { plan, track, net } = kick ? getKick(kick, times) : { plan: null, track: [{ x: 0, d: 1, h: 0, spin: 0 }], net: null };
  const ball = track[clamp(Math.round(t * SUB), 0, track.length - 1)];
  if (ball.d < -PENALTY_GOAL.depth - 0.05) {
    // Passou por cima do gol
    if (ball.isCaught) {
      const [x, y] = project(ball);
      drawCatchers(ctx, view, tick, seats, [x, y - 10], y - 10 < BOARD.top - 6 - getPlan('front', crowd.works).end);
    }
    drawBallAt(ctx, ball);
  }
  ctx.drawImage(getNet(getBulge(net, t)), NET.left, NET.top, NET.width, NET.height);
  const shake = isDone && kick.outcome === 'post' && t < times.hitAt + 12 ? Math.round(4 * Math.cos((t - times.hitAt) * 2.4) * (1 - (t - times.hitAt) / 12)) : 0;
  const isInGoal = ball.d <= 0 && ball.d >= -PENALTY_GOAL.depth - 0.05;
  if (isInGoal && kick?.outcome === 'goal') {
    drawBallShadow(ctx, ball);
    drawBallAt(ctx, ball);
  }
  drawFrame(ctx, shake);

  if (winner) {
    drawBallShadow(ctx, ball);
    drawBallAt(ctx, ball);
    [[-104, 10, 1, 7], [6, 16, 0, 10], [112, 9, 3, 9], [-48, 34, 2, 4], [66, 36, 4, 8]].forEach(([x, y, look, number], i) => {
      const pose = { anim: 'hail', frame: 0.95, lift: Math.abs(Math.sin(tick * 0.24 + i * 1.3)) * 14 };
      const spot = [MIDDLE + x, PENALTY_GOAL.line + STEP + y];
      drawPersonShadow(ctx, pose, ...spot);
      drawPerson(ctx, kicker, false, pose, ...spot, { look, number });
    });
    ctx.restore();
    return;
  }

  const keeper = kick ? getKeeperPose(kick, plan, t, times) : { anim: 'ready', frame: 0.1, x: Math.round(Math.sin(tick * 0.16) * 3), lift: 0 };
  const keeperSpot = [MIDDLE + keeper.x, PENALTY_GOAL.line + 3];
  drawPersonShadow(ctx, keeper, ...keeperSpot);
  const isFront = !isInGoal || kick?.outcome !== 'goal';
  if (isFront && ball.d >= -PENALTY_GOAL.depth - 0.05 && !ball.isHeld) drawBallShadow(ctx, ball);
  drawPerson(ctx, rival, true, keeper, ...keeperSpot, { look: 2, number: 1 });
  if (ball.isHeld) {
    // A bola acompanha as luvas: peito, chão e peito outra vez
    const dip = [0, 0, 0, 0, 4, 3, 2, 6, 20, 30, 30, 20, 6, 2][clamp(Math.floor(keeper.frame * 14), 0, 13)];
    drawBallAt(ctx, { ...ball, x: keeper.x, d: 0.04, h: CATCH_HEIGHT - dip });
  } else if (isFront && ball.d >= -PENALTY_GOAL.depth - 0.05) {
    drawBallAt(ctx, ball);
  }
  if (isDone && kick.outcome === 'post') drawSparks(ctx, plan, t - times.hitAt);
  if (kick) {
    const pose = getKickerPose(kick, t, tick, times);
    const spot = [MIDDLE + pose.x, PENALTY_GOAL.line + STEP + pose.y];
    const turn = (kick.index ?? 0) >> 1;
    drawPersonShadow(ctx, pose, ...spot);
    drawPerson(ctx, kicker, false, pose, ...spot, { look: (turn + (side === 'home' ? 0 : 2)) % 5, number: NUMBERS[turn % NUMBERS.length] });
  }
  if (isFineView()) drawStadiumLight(ctx);
  if (isDone && party) drawPaper(ctx, view, tick, crowd, party);
  ctx.restore();
}
