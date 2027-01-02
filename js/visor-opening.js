/* ==========================================================================
   VISOR PIXEL-ART: ABERTURA DO ESTÁDIO (Sprint 18.6)
   Os dois times entram no céu, um de cada lado, e a câmera desce pela cobertura até a torcida.
   A cena é uma imagem alta, de cima para baixo: céu, cobertura e arquibancada.
   ========================================================================== */

import { createCrowd, createFlags, drawFans, getCrowdKey, paintFrontSeats } from './visor-crowd.js';
import { camera, drawBigCrest, isFineView, setPixelView } from './visor-draw.js';
import { gradeCanvas } from './visor-finish.js';
import { css, grain, toRgb, VIEW_H } from './visor-ground.js';
import { drawLetters, SILVER, splitName } from './visor-letters.js';
import { FENCE_H, getFenceTone } from './visor-pitch.js';
import { drawFrontOutside, FULL_STADIUM, isBareGround } from './visor-stands.js';

/** Duração, em quadros (30 por segundo), e o momento de cada parte. */
const OPENING_LENGTH = 105;
export const OPENING_MS = OPENING_LENGTH * 1000 / 30;
const ENTER = [3, 24];
const CROSS_AT = 26;
const LEAVE = [50, 68];
const DESCENT = [48, 90];
const FADE = 7;

const WIDTH = 512;
const MIDDLE = WIDTH / 2;
const SKY_H = 262;
const ROOF_TOP = 226;
const ROOF_H = 152;
const WALL_H = 26;
/** No estádio completo, a câmera desce pelos três anéis. */
const getStandHeight = kits => (hasRoof(kits) ? 330 : 236);
const hasRoof = kits => kits.isNeutral || (kits.works ?? FULL_STADIUM) === FULL_STADIUM;
/** Onde começa a arquibancada. Sem cobertura, ela vem logo abaixo do céu. */
const getStandTop = kits => (hasRoof(kits) ? ROOF_TOP + ROOF_H - 4 : SKY_H);
/** Onde a câmera para: o fim da cobertura, ou o céu, em cima, e a mureta embaixo. */
const getCameraEnd = kits => getStandTop(kits) + getStandHeight(kits) - VIEW_H;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mix = (a, b, t) => a + (b - a) * t;
const part = (t, [from, to]) => clamp((t - from) / (to - from), 0, 1);
const ease = q => q * q * (3 - 2 * q);
const blend = (a, b, t) => a.map((value, i) => mix(value, b[i], t));

function createLayer(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  return canvas;
}

/* ==========================================================================
   CÉU
   ========================================================================== */
const SKY = ['#1f5fd0', '#2a72de', '#3a88ea', '#529ff2', '#74b8f8', '#9ed0fb', '#c9e6fd', '#eaf5ff'].map(toRgb);

/** Faixas de azul com a divisa pontilhada, mais claras perto do estádio. */
function paintSky(ctx) {
  const image = ctx.createImageData(WIDTH, SKY_H);
  for (let y = 0; y < SKY_H; y++) {
    const level = (y / SKY_H) ** 1.5 * (SKY.length - 1);
    for (let x = 0; x < WIDTH; x++) {
      // Pontilhado regular, de 4 x 4, como nos jogos de 16 bits
      const dither = ((x & 1) * 2 + ((x ^ y) & 1)) / 4 + ((x >> 1 & 1) * 2 + ((x >> 1 ^ y >> 1) & 1)) / 16;
      const tone = SKY[Math.min(SKY.length - 1, Math.floor(level + dither * 0.9))];
      image.data.set([...tone, 255], (y * WIDTH + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
}

const CLOUD_TONES = ['#8fb6e6', '#bcd6f4', '#e3f0fd', '#ffffff'];
/** Nuvem de bolas sobrepostas, com luz de cima e base reta. */
function createCloud(width, seed) {
  const height = Math.round(width * 0.36);
  return createLayer(width, height, ctx => {
    const puffs = Array.from({ length: 7 }, (_, i) => {
      const q = (i + 0.5) / 7;
      const r = height * (0.26 + 0.34 * Math.sin(q * Math.PI) * (0.7 + 0.5 * grain(i, seed)));
      return { x: mix(height * 0.3, width - height * 0.3, q), y: height - r * 0.75, r };
    });
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let light = -1;
        for (const puff of puffs) {
          const dx = (x - puff.x) / puff.r;
          const dy = (y - puff.y) / puff.r;
          if (dx * dx + dy * dy < 1) light = Math.max(light, 0.62 - dy * 0.62 - dx * 0.16);
        }
        if (light < 0 && !puffs.some(puff => Math.hypot(x - puff.x, y - puff.y) < puff.r)) continue;
        const tone = light + ((x ^ y) & 1) * 0.1;
        ctx.fillStyle = CLOUD_TONES[tone > 0.82 ? 3 : tone > 0.46 ? 2 : tone > 0.16 ? 1 : 0];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}
/** Lugar, tamanho e passo de cada nuvem. */
const CLOUDS = [
  { x: 40, y: 14, w: 92, drift: 0.16 }, { x: 300, y: 30, w: 66, drift: 0.12 }, { x: 420, y: 8, w: 110, drift: 0.2 },
  { x: -20, y: 150, w: 120, drift: 0.24 }, { x: 188, y: 172, w: 84, drift: 0.18 }, { x: 372, y: 156, w: 132, drift: 0.26 }
];

/* ==========================================================================
   COBERTURA
   ========================================================================== */
const STEEL = ['#121a33', '#22305a', '#3d5185', '#6c84b8', '#a9bfe4', '#e4eefc'].map(toRgb);
const GLASS = ['#4f86b8', '#79aed6', '#a9d3ee', '#d6eefb'].map(toRgb);
const RIM_Y = 26; // a borda da frente, abaixo dos refletores
const FASCIA_H = 22;
const UNDER_TOP = RIM_Y + FASCIA_H + 6;
const UNDER_BOTTOM = 126;
/** Quanto o fundo da cobertura encolhe em relação à borda da frente. */
const SHRINK = 0.46;
const LAMP_BANKS = [92, 256, 420];

function paintUnderside(ctx) {
  const image = ctx.createImageData(WIDTH, UNDER_BOTTOM - UNDER_TOP);
  for (let y = 0; y < image.height; y++) {
    const q = y / image.height;
    const scale = 1 - SHRINK * q;
    const depth = q / scale; // igual espaço de chapa ocupa cada vez menos tela
    for (let x = 0; x < WIDTH; x++) {
      const across = (x + 0.5 - MIDDLE) / scale + 1024;
      const bay = Math.floor(across / 64);
      const inBay = across - bay * 64;
      const row = depth * 7.2;
      const inRow = row - Math.floor(row);
      const isBeam = inBay < 13;
      let tone;
      if (isBeam) {
        // Viga treliçada: aba clara, alma escura e diagonais
        const web = Math.abs(((inBay - 3) / 7 + row * 1.6) % 2 - 1);
        tone = inBay < 2 ? STEEL[4] : inBay < 3.4 ? STEEL[3] : inBay > 11 ? STEEL[2] : web < 0.24 || web > 0.82 ? STEEL[2] : STEEL[0];
      } else if (inRow < 0.13) {
        tone = inRow < 0.05 ? STEEL[3] : STEEL[1];
      } else {
        const pane = Math.floor((inBay - 13) / 17);
        const isEdge = (inBay - 13) % 17 < 1.4;
        const glow = grain(bay * 5 + pane, Math.floor(row) + 40);
        // O brilho do sol corre em diagonal pelas chapas
        const shine = Math.sin((across * 0.055 + depth * 9)) > 0.72 ? 1 : 0;
        tone = isEdge ? STEEL[2] : GLASS[clamp((glow < 0.3 ? 0 : glow < 0.8 ? 1 : 2) + shine, 0, 3)];
      }
      image.data.set([...blend(tone, STEEL[0], q * 0.42), 255], (y * WIDTH + x) * 4);
    }
  }
  ctx.putImageData(image, 0, UNDER_TOP);
}

function paintLampBank(ctx, cx) {
  const rect = (tone, x, y, w, h) => {
    ctx.fillStyle = css(tone);
    ctx.fillRect(cx + x, y, w, h);
  };
  rect(STEEL[1], -22, 18, 3, 10);
  rect(STEEL[1], 19, 18, 3, 10);
  rect(STEEL[0], -30, 0, 60, 21);
  rect(STEEL[3], -30, 0, 60, 1);
  rect(STEEL[2], -29, 1, 58, 19);
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 6; i++) {
      const x = -24 + i * 9.6;
      const y = 6 + row * 9;
      [['#0f1730', 4.4], ['#8fc4f0', 3.7], ['#e6f6ff', 2.7], ['#ffffff', 1.5]].forEach(([color, r]) => {
        ctx.fillStyle = color;
        for (let dy = -4; dy <= 4; dy++) {
          const half = Math.sqrt(Math.max(0, r * r - dy * dy));
          if (half > 0.4) ctx.fillRect(Math.round(cx + x - half), y + dy, Math.max(1, Math.round(half * 2)), 1);
        }
      });
    }
  }
}

function paintRoof(ctx, { home, away }, isNeutral) {
  const strip = (tone, y, h, x = 0, w = WIDTH) => {
    ctx.fillStyle = css(tone);
    ctx.fillRect(x, y, w, h);
  };
  LAMP_BANKS.forEach(cx => paintLampBank(ctx, cx));
  // Passarela com guarda-corpo entre os refletores
  for (let x = 0; x < WIDTH; x++) {
    if (LAMP_BANKS.some(cx => Math.abs(x - cx) < 32)) continue;
    const web = Math.abs((x % 16) - 8);
    ctx.fillStyle = css(STEEL[2]);
    ctx.fillRect(x, 15, 1, 1);
    ctx.fillStyle = css(STEEL[1]);
    ctx.fillRect(x, 16 + web, 1, 2);
    if (x % 16 === 0) ctx.fillRect(x, 15, 2, 12);
  }
  // Borda da frente, com as cores dos times
  strip(STEEL[5], RIM_Y, 1);
  strip(STEEL[4], RIM_Y + 1, 2);
  strip(STEEL[3], RIM_Y + 3, 2);
  strip(STEEL[1], RIM_Y + 5, FASCIA_H);
  const band = (team, x, w) => {
    const [main, second] = [toRgb(team.shirt), toRgb(team.trim)];
    strip(blend(main, STEEL[5], 0.3), RIM_Y + 8, 1, x, w);
    strip(main, RIM_Y + 9, 7, x, w);
    strip(blend(main, STEEL[0], 0.35), RIM_Y + 16, 1, x, w);
    strip(second, RIM_Y + 18, 3, x, w);
    strip(blend(second, STEEL[0], 0.4), RIM_Y + 21, 1, x, w);
  };
  if (isNeutral) band(away, 0, MIDDLE);
  band(home, isNeutral ? MIDDLE : 0, isNeutral ? MIDDLE : WIDTH);
  for (let x = 0; x < WIDTH; x += 32) {
    strip(STEEL[0], RIM_Y + 5, FASCIA_H, x, 1);
    strip(STEEL[3], RIM_Y + 5, FASCIA_H, x + 1, 1);
  }
  strip(STEEL[2], RIM_Y + 5 + FASCIA_H, 1);
  strip(STEEL[0], RIM_Y + 6 + FASCIA_H, 3);
  paintUnderside(ctx);
  // Vão de luz atrás da última fileira, com os pilares
  for (let y = UNDER_BOTTOM; y < ROOF_H; y++) strip(blend(toRgb('#eaf5ff'), toRgb('#8fc4f0'), (y - UNDER_BOTTOM) / 18), y, 1);
  strip(STEEL[0], UNDER_BOTTOM, 3);
  strip(STEEL[3], UNDER_BOTTOM + 3, 1);
  for (let i = -8; i <= 8; i++) {
    const x = Math.round(MIDDLE + (i * 64 + 6.5) * (1 - SHRINK));
    [[STEEL[1], 0, 9], [STEEL[3], 1, 3], [STEEL[4], 2, 1], [STEEL[2], 4, 3]].forEach(([tone, dx, w]) => strip(tone, UNDER_BOTTOM + 3, ROOF_H - UNDER_BOTTOM - 3, x - 4 + dx, w));
    strip(STEEL[1], UNDER_BOTTOM + 4, 3, x - 8, 17);
    strip(STEEL[2], UNDER_BOTTOM + 4, 1, x - 8, 17);
  }
  strip(toRgb('#c3cbe0'), ROOF_H - 5, 1);
  strip(toRgb('#7e88a8'), ROOF_H - 4, 4);
}

/* ==========================================================================
   ARQUIBANCADA
   ========================================================================== */
function paintWall(ctx, { home, away }, { isNeutral, works }, height) {
  const top = height - WALL_H;
  const strip = (color, y, h, x = 0, w = WIDTH) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, top + y, w, h);
  };
  strip('#0c0e20', -2, 2);
  strip('#f1f5fb', 0, 2);
  strip('#c3cbe0', 2, 3);
  strip('#98a2c0', 5, WALL_H - 5);
  if (isBareGround(works)) {
    // Mureta de cimento, com o alambrado na frente da torcida
    for (let x = 0; x < WIDTH; x++) {
      for (let y = -34; y < WALL_H; y++) {
        const tone = getFenceTone(x / 1.6, (WALL_H - y) * FENCE_H / (WALL_H + 34));
        if (tone) strip(`rgba(${tone[0]},${tone[1]},${tone[2]},${(tone[3] / 255) * 0.8})`, y, 1, x, 1);
      }
    }
    return;
  }
  for (let x = 0; x < WIDTH; x += 64) {
    const team = isNeutral && x < MIDDLE ? away : home;
    strip('#66708f', 5, WALL_H, x, 2);
    strip('#c3cbe0', 5, WALL_H, x + 2, 1);
    strip(team.shirt, 9, 11, x + 9, 48);
    strip(team.trim, 20, 3, x + 9, 48);
  }
}

/** Bandeirões: no estádio de um anel, só um cabe. */
const BANNERS = [{ x: 330, y: 96, w: 150, h: 46 }, { x: 212, y: 70, w: 104, h: 34 }];
const SMALL_BANNERS = [{ x: 330, y: 172, w: 120, h: 26 }];

/** Arquibancada, com quem está nela e as bandeiras. */
function createStand(kits) {
  const crowd = createCrowd(kits);
  const height = getStandHeight(kits);
  let seats = [];
  const stand = createLayer(WIDTH, height, ctx => {
    ctx.fillStyle = '#0e1022';
    ctx.fillRect(0, 0, WIDTH, height);
    seats = paintFrontSeats(ctx, WIDTH, height - WALL_H, crowd).filter(seat => seat.y > 2);
    paintWall(ctx, kits, crowd, height);
  });
  if (isFineView()) gradeCanvas(stand);
  const sideOf = x => (crowd.isNeutral ? (x < MIDDLE ? 'away' : 'home') : x > 92 && x < 190 ? 'away' : 'home');
  const poles = [[20, 90], [62, 180], [128, 120], [164, 188], [226, 100], [262, 170], [318, 84], [352, 196], [396, 128], [446, 92], [484, 182]]
    .map(([x, y]) => ({ x, y: y + height - 236, side: sideOf(x) }));
  const banners = (crowd.works < 2 ? SMALL_BANNERS : BANNERS)
    .map(banner => ({ ...banner, y: banner.y + height - 236, gap: 0, isSideways: false, side: sideOf(banner.x) }));
  return { stand, seats, height, drawFlags: createFlags(crowd, kits, banners, poles, seats) };
}

const PARTS = {
  sky: () => createLayer(WIDTH, SKY_H, paintSky),
  clouds: () => CLOUDS.map((cloud, i) => createCloud(cloud.w, i * 7 + 3)),
  roof: kits => createLayer(WIDTH, ROOF_H, ctx => paintRoof(ctx, kits, Boolean(kits.isNeutral))),
  crowd: createStand,
  // Os escudos e os nomes também levam alguns quadros para ficar prontos
  names: kits => createLayer(1, 1, ctx => [342, WIDTH].forEach(width => [kits.home, kits.away].forEach(team => drawTeam(ctx, team, 0, 0, getMaxChars(width)))))
};
const stages = { key: '', stage: {} };
const getMaxChars = width => Math.min(15, Math.floor((width / 2 - 14) / 12));

/** Pinta uma parte que falte. Devolve false quando a abertura está pronta. Chamar durante a cabine evita uma travada. */
export function prepareOpening(kits) {
  const key = camera.density + JSON.stringify([kits.home.kit, kits.home.abbr, kits.away.kit, kits.away.abbr, getCrowdKey(kits)]);
  if (stages.key !== key) {
    // O céu e as nuvens servem a qualquer partida
    const { sky, clouds } = stages.stage;
    Object.assign(stages, { key, stage: { sky, clouds } });
  }
  const missing = Object.keys(PARTS).find(name => !stages.stage[name]);
  if (missing) stages.stage[missing] = PARTS[missing](kits);
  return Boolean(missing);
}

/** Sombra da cobertura sobre as últimas fileiras. */
function drawRoofShadow(ctx, y) {
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = `rgba(6,8,24,${0.5 - i * 0.08})`;
    ctx.fillRect(0, y + i * 11, WIDTH, 11);
  }
}

/** Escudo e nome de um time, com o centro em `x`. */
function drawTeam(ctx, team, x, y, maxChars) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(2, 2);
  drawBigCrest(ctx, 0, 0, team);
  ctx.restore();
  const name = team.club?.name ?? team.abbr;
  splitName(name, maxChars).forEach((line, i) => drawLetters(ctx, line.slice(0, maxChars), x, y + 80 + i * 20, 2));
}

/** Desenha a abertura no ponto `progress`, de 0 a 1. `width` é a largura da tela em pixels do canvas. */
export function drawOpening(ctx, progress, tick, width, kits) {
  const t = progress * OPENING_LENGTH;
  while (prepareOpening(kits));
  const { sky, clouds, roof, crowd: { stand, seats, height, drawFlags } } = stages.stage;
  const cameraY = Math.round(getCameraEnd(kits) * ease(part(t, DESCENT)));
  const left = Math.round((width - WIDTH) / 2);
  ctx.save();
  setPixelView(ctx, left);

  // O céu anda um pouco mais devagar que o estádio: é o que dá distância
  const skyY = -Math.round(cameraY * 0.8);
  if (skyY > -SKY_H) {
    ctx.fillStyle = css(SKY.at(-1));
    ctx.fillRect(0, 0, WIDTH, VIEW_H);
    ctx.drawImage(sky, 0, skyY);
    CLOUDS.forEach(({ x, y, drift }, i) => ctx.drawImage(clouds[i], Math.round(x + t * drift), y + skyY));
  }
  const standTop = getStandTop(kits);
  if (hasRoof(kits) && cameraY < standTop) ctx.drawImage(roof, 0, ROOF_TOP - cameraY);
  const standY = standTop - cameraY;
  if (standY < VIEW_H) {
    ctx.drawImage(stand, 0, standY);
    const view = { x: 0, y: -standY, width: WIDTH };
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, standY, WIDTH, height - WALL_H - 2);
    ctx.clip();
    ctx.save();
    ctx.translate(0, standY);
    drawFrontOutside(ctx, WIDTH, height - WALL_H, tick, kits.isNeutral ? FULL_STADIUM : kits.works ?? FULL_STADIUM);
    ctx.restore();
    drawFans(ctx, view, tick, seats, 'all');
    drawFlags(ctx, view, tick, 'all');
    if (hasRoof(kits)) drawRoofShadow(ctx, standY);
    ctx.restore();
  }

  const leave = part(t, LEAVE) ** 2;
  if (leave < 1) {
    const gap = width * 0.26;
    const maxChars = getMaxChars(width);
    const enter = 1 - (1 - part(t, ENTER)) ** 3;
    // Cada time entra pelo seu lado: cruzando a tela, um nome passaria por cima do outro
    const homeX = mix(-140, MIDDLE - gap, enter) - leave * 330;
    const awayX = mix(WIDTH + 140, MIDDLE + gap, enter) + leave * 330;
    const y = 34 + skyY;
    drawTeam(ctx, kits.away, awayX, y, maxChars);
    drawTeam(ctx, kits.home, homeX, y, maxChars);
    if (t >= CROSS_AT && !leave) {
      const pop = t < CROSS_AT + 2 ? 6 : t < CROSS_AT + 4 ? 5 : 4;
      drawLetters(ctx, 'X', MIDDLE, y + 34 - pop * 3.5, pop, SILVER);
    }
  }

  const dark = Math.max(1 - t / FADE, (t - OPENING_LENGTH + FADE) / FADE, 0);
  if (dark > 0) {
    ctx.fillStyle = `rgba(4,5,14,${Math.ceil(dark * 5) / 5})`;
    ctx.fillRect(0, 0, WIDTH, VIEW_H);
  }
  ctx.restore();
}
