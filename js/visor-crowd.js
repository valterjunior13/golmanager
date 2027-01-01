/* ==========================================================================
   VISOR PIXEL-ART: TORCIDA (Sprint 18.4)
   Duas torcidas, a da casa e a visitante, cada uma no seu setor, só com as cores do time e com a própria
   lotação (`fill`). Tudo sai de `grain`, sem gastar sorteio do jogo.
   ========================================================================== */

import { createArt, isFineView, snapPixel } from './visor-draw.js';
import { gradeCanvas } from './visor-finish.js';
import { drawFineFan, getDepth, STEP_TONES } from './visor-super-field.js';
import {
  css, FIELD, FIELD_TOP, getFarEdge, getLeftEdge, getTextDots, grain, toRgb, VIEW_H, WALL_LEFT, WALL_RIGHT, WORLD
} from './visor-ground.js';

const SKIN = [['#94503a', '#c67e54', '#fcd4a8'], ['#4e2a1c', '#74452c', '#bc8258']].map(list => list.map(toRgb));
const HAIR = [['#1e161a', '#483a3e'], ['#8c5410', '#dca438']].map(list => list.map(toRgb));
/** A luz fica no gramado: a torcida é pintada já um pouco escura. */
const DIM = 0.74;
const dim = color => css([color[0] * DIM, color[1] * DIM, color[2] * DIM + 9]);

/** Largura de um lugar e distância entre as fileiras. Mudar aqui muda o tamanho das pessoas, não o da arquibancada. */
const SEAT_W = 15;
const ROW_H = 14;
const FAN_H = 22;
/** Folga da imagem do torcedor em volta dele, para os braços erguidos. */
const FAN_PAD = [3, 8];
const FAN_SIZE = [SEAT_W + FAN_PAD[0] * 2, FAN_H + FAN_PAD[1]];
/** Lotação de cada torcida, de 0 a 1. */
const FULL = 0.96;
/** Parte da torcida que veste a cor secundária, e parte que se mexe com a bola rolando. */
const SECOND_COLOR = 0.2;
const RESTLESS = 0.34;
/** Setor visitante: uma coluna reta no canto do escanteio de lá, à esquerda, com a largura de uma placa. */
const AWAY_SECTOR = [WALL_LEFT, WALL_LEFT + 112];

const WHITE = '#f8fafc';
const getLight = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
/** Camisa muito escura viraria um borrão na arquibancada. */
const lift = color => (getLight(color) < 42 ? color.map(value => value * 0.6 + 40) : color);

/** De quem é cada lugar. Em campo neutro, cada torcida fica com uma metade. */
function getSide(x, isSideways, isNeutral) {
  if (isNeutral) return x < FIELD.middle + FIELD.center ? 'away' : 'home';
  return !isSideways && x + SEAT_W / 2 >= AWAY_SECTOR[0] && x + SEAT_W / 2 < AWAY_SECTOR[1] ? 'away' : 'home';
}
/** Corredor vazio, com seguranças, entre as duas torcidas. */
const isAisle = (x, isSideways, isNeutral) => (isNeutral
  ? Math.abs(x - FIELD.middle - FIELD.center) < SEAT_W
  : !isSideways && [AWAY_SECTOR[0] - SEAT_W, AWAY_SECTOR[1]].some(edge => x + SEAT_W / 2 >= edge && x + SEAT_W / 2 < edge + SEAT_W));

/** Quem comemora: 'home', 'away' ou, na abertura do jogo, 'all'. */
const isCheering = (party, side) => party === side || party === 'all';

/** As duas torcidas de uma partida. Com `isSolo`, na festa do título, só há a da casa. */
export function createCrowd(kits) {
  const dress = ({ shirt, trim }) => {
    const colors = [lift(toRgb(shirt)), lift(toRgb(trim))];
    return { colors, paper: [WHITE, css(colors[0]), WHITE, css(colors[1])], fill: FULL };
  };
  return { home: dress(kits.home), away: dress(kits.away), isNeutral: Boolean(kits.isNeutral), isSolo: Boolean(kits.isSolo) };
}

/**
 * Torcedor de 15 por 22 pixels, de frente ou, na arquibancada da esquerda, de lado, virado para o campo.
 * `pose`: 'still', 'up' (braços erguidos), 'scarf' (cachecol esticado) ou 'sad' (mãos na cabeça).
 */
function drawFan(ctx, x, y, fan, pose, isSideways) {
  if (isFineView()) {
    drawFineFan(ctx, x, y, fan, pose, isSideways);
    return;
  }
  const { shirt, scarf, skin, hair } = fan;
  const dot = (color, dx, dy, w, h) => {
    ctx.fillStyle = dim(color);
    ctx.fillRect(x + dx, y + dy, w, h);
  };
  dot(shirt.map(v => v * 0.5), 1, 12, 13, 10);
  dot(shirt.map(v => v * 0.5), 0, 14, 15, 8);
  dot(shirt.map(v => v * 0.8), 1, 13, 11, 9);
  dot(shirt, isSideways ? 6 : 2, 13, 5, 4);
  dot(skin[0], 5, 9, 5, 4);
  dot(skin[0], 4, 1, 7, 9);
  dot(skin[1], 4, 3, 7, 6);
  dot(skin[2], isSideways ? 7 : 5, 4, 4, 3);
  dot(hair[0], 4, 0, 7, 4);
  dot(hair[0], 5, -1, 5, 1);
  dot(hair[1], isSideways ? 7 : 5, 0, 3, 1);
  if (isSideways) dot(hair[0], 4, 3, 2, 4);
  if (pose === 'still') return;
  if (pose === 'sad') {
    dot(skin[0], 1, 3, 3, 9);
    dot(skin[1], 2, 1, 3, 4);
    dot(skin[0], 11, 3, 3, 9);
    dot(skin[1], 10, 1, 3, 4);
    return;
  }
  dot(skin[0], -1, 1, 3, 13);
  dot(skin[1], -1, 0, 2, 13);
  dot(skin[0], 13, 0, 3, 13);
  dot(skin[1], 14, -1, 2, 13);
  if (pose === 'scarf') {
    dot(scarf, -2, -5, 19, 5);
    dot(shirt, 1, -5, 3, 5);
    dot(shirt, 6, -5, 3, 5);
    dot(shirt, 11, -5, 3, 5);
    return;
  }
  dot(skin[2], -1, -3, 3, 4);
  dot(skin[2], 13, -4, 3, 4);
}

/** Torcedores prontos: na festa são centenas por quadro, e desenhar cada um ponto a ponto pesa. */
const fanArt = new Map();
/** Cada torcedor guarda os seus desenhos: montar a chave a cada quadro, para centenas deles, também pesa. */
const getFanArt = (fan, pose, isSideways) => ((fan.art ??= {})[pose] ??= findFanArt(fan, pose, isSideways));
function findFanArt(fan, pose, isSideways) {
  const isFine = isFineView();
  const key = `${fan.shirt}|${fan.skin[1]}|${fan.hair[0]}|${pose}|${isSideways}${isFine ? `|${fan.scarf}|${fan.depth}|${fan.style}` : ''}`;
  if (!fanArt.has(key)) {
    const { canvas, ctx } = createArt(...FAN_SIZE);
    drawFan(ctx, ...FAN_PAD, fan, pose, isSideways);
    fanArt.set(key, isFine ? gradeCanvas(canvas) : canvas);
  }
  return fanArt.get(key);
}

/** As fileiras da arquibancada da esquerda são numeradas a partir daqui. */
const LEFT_ROWS = 200;

/** Quem ocupa um lugar, ou null se ele está vazio. */
function createSeat(crowd, side, i, row, x, y, isSideways) {
  const { colors, fill } = crowd[side];
  if (grain(i, row * 7 + 3) >= fill) return null;
  const isSecond = grain(i + 5, row + 31) < SECOND_COLOR;
  return {
    x, y, isSideways, side, mood: grain(i + 3, row + 80), beat: grain(i + 7, row + 140),
    // Fileira e jeito só mudam o desenho da Super
    fan: { depth: getDepth(row % LEFT_ROWS), style: Math.floor(grain(i + 11, row + 210) * 10) / 10, shirt: colors[isSecond ? 1 : 0], scarf: colors[isSecond ? 0 : 1], skin: SKIN[grain(i, row + 50) < 0.55 ? 0 : 1], hair: HAIR[grain(i, row + 90) < 0.18 ? 1 : 0] }
  };
}

/** Lugares ocupados entre duas colunas, das fileiras de trás para as da frente da imagem. */
function listSeats(from, to, crowd) {
  const seats = [];
  const add = (i, row, x, y, isSideways) => {
    if (isAisle(x, isSideways, crowd.isNeutral)) {
      if (row % 3 === 0) seats.push({ x, y, isSideways, side: null, fan: { depth: getDepth(row % LEFT_ROWS), style: 0.4, shirt: toRgb('#d9e021'), scarf: toRgb('#475569'), skin: SKIN[row & 1], hair: HAIR[0] }, mood: 1 });
      return;
    }
    const side = getSide(x, isSideways, crowd.isNeutral);
    const seat = createSeat(crowd, side, i, row, x, y, isSideways);
    if (seat) seats.push(seat);
  };
  const first = Math.floor(from / SEAT_W) - 2;
  const last = Math.ceil(to / SEAT_W) + 1;
  // Em frente e atrás do gol da direita
  for (let row = to > WALL_RIGHT ? 42 : 16; row >= 0; row--) {
    for (let i = first; i <= last; i++) {
      const x = i * SEAT_W + (row & 1) * 7;
      const y = Math.round(getFarEdge(x + 7)) - FAN_H - 12 - row * ROW_H - Math.floor(grain(i + 9, row) * 2);
      if (y >= WORLD.y - FAN_H - 2 && y <= WORLD.y + WORLD.height) add(i, row, x, y, false);
    }
  }
  // Atrás do gol da esquerda: as fileiras sobem para longe do campo, e a mais alta fica na frente da imagem
  for (let row = 0; row < 30; row++) {
    for (let i = first; i <= last; i++) {
      const x = i * SEAT_W + (row & 1) * 7;
      const y = FIELD_TOP + x + 7 - WALL_LEFT + 30 + row * ROW_H;
      if (y >= FIELD_TOP - 6 && y <= WORLD.y + WORLD.height) add(i, row + LEFT_ROWS, x, y - 4 - Math.floor(grain(i + 9, row + 60) * 2), true);
    }
  }
  return seats;
}

/** A primeira fileira fica atrás da mureta: quem está nela não se mexe, para não aparecer por cima. */
const isFrontRow = ({ x, y, isSideways }) => (isSideways ? y < getLeftEdge(x) + 30 + ROW_H - 2 : y > getFarEdge(x) - FAN_H - 20);

/** Degrau atrás de cada lugar. */
function paintStep(ctx, x, y, { depth }, isSideways) {
  ctx.fillStyle = isSideways ? '#15193a' : isFineView() ? STEP_TONES[depth] : y & 1 ? '#12162f' : '#0f1329';
  ctx.fillRect(x, y + 7, SEAT_W, ROW_H);
  if (!isFineView()) return;
  ctx.fillStyle = 'rgba(150,170,230,.13)';
  ctx.fillRect(x, y + 7, SEAT_W, 1);
}

/** Torcida vista de frente, atrás do gol dos pênaltis: visitantes à esquerda, em coluna ou, em campo neutro, na metade. */
const FRONT_AWAY = [92, 190];
export function paintFrontSeats(ctx, width, bottom, crowd) {
  const seats = [];
  const rows = Math.ceil(bottom / ROW_H) + 1;
  for (let row = rows; row >= 0; row--) {
    for (let i = -1; i <= width / SEAT_W; i++) {
      const x = i * SEAT_W + (row & 1) * 7;
      const middle = x + SEAT_W / 2;
      const edges = crowd.isSolo ? [] : crowd.isNeutral ? [width / 2] : FRONT_AWAY;
      if (edges.some(edge => Math.abs(middle - edge) < SEAT_W * 0.6)) continue;
      const side = crowd.isSolo ? 'home' : crowd.isNeutral ? (middle < width / 2 ? 'away' : 'home') : middle > FRONT_AWAY[0] && middle < FRONT_AWAY[1] ? 'away' : 'home';
      const seat = createSeat(crowd, side, i + 700, row, x, bottom - FAN_H - row * ROW_H - Math.floor(grain(i + 9, row) * 2), false);
      if (seat) seats.push(seat);
    }
  }
  seats.forEach(({ x, y, fan }) => {
    paintStep(ctx, x, y, fan, false);
    drawFan(ctx, x, y, fan, 'still', false);
  });
  return seats.filter(seat => seat.y < bottom - FAN_H - 6);
}

/** Pinta os lugares de uma coluna do estádio e devolve quem está neles. */
export function paintSeats(ctx, from, to, crowd) {
  const seats = listSeats(from, to, crowd);
  seats.forEach(({ x, y, isSideways, fan }) => paintStep(ctx, x, y, fan, isSideways));
  seats.forEach(({ x, y, fan, isSideways }) => drawFan(ctx, x, y, fan, 'still', isSideways));
  return seats.filter(seat => seat.x >= from && seat.x < to && seat.side && !isFrontRow(seat));
}

/**
 * Como cada um se mexe: [pose, pulo em pixels]. Com a bola rolando, parte da torcida canta em ondas; no gol,
 * a torcida de quem marcou pula inteira, e a outra leva as mãos à cabeça.
 */
function getMove({ x, y, side, mood, beat }, tick, party) {
  if (isCheering(party, side)) {
    const hop = Math.abs(Math.sin(tick * 0.3 + x * 0.012 + beat * 1.5));
    return [mood < 0.24 ? 'scarf' : mood < 0.84 ? 'up' : 'still', Math.round(hop * (4 + beat * 4))];
  }
  if (mood > RESTLESS) return null;
  if (party) return mood < 0.16 ? ['sad', 0] : null;
  const chant = Math.sin(tick * 0.13 + x * 0.02 + y * 0.01 + beat * 1.2);
  return [chant > 0.25 && beat < 0.6 ? (beat < 0.1 ? 'scarf' : 'up') : 'still', chant > 0 ? 2 : 0];
}

export function drawFans(ctx, view, tick, seats, party) {
  seats.forEach(seat => {
    const top = seat.y - view.y;
    if (top < -FAN_H - 2 || top > VIEW_H + FAN_PAD[1]) return;
    const move = getMove(seat, tick, party);
    if (move) ctx.drawImage(getFanArt(seat.fan, move[0], seat.isSideways), seat.x - view.x - FAN_PAD[0], top - FAN_PAD[1] - move[1], ...FAN_SIZE);
  });
}

/** Quem está perto da bola se estica e pula; o mais próximo fica bem embaixo dela, com as mãos nela. */
const CATCH_REACH = 42;
export function drawCatchers(ctx, view, tick, seats, [ballX, ballY]) {
  const near = seats
    .map(seat => ({ ...seat, gap: Math.hypot(seat.x + SEAT_W / 2 - ballX, (seat.y - ballY - 6) * 1.3) }))
    .filter(seat => seat.gap < CATCH_REACH)
    .sort((a, b) => a.y - b.y);
  if (!near.length) return;
  const catcher = near.reduce((best, seat) => (seat.gap < best.gap ? seat : best));
  near.forEach((seat, i) => {
    // Metade ergue os braços; os outros só pulam para ver
    const pose = seat === catcher || grain(seat.x, seat.y + 11) < 0.5 ? 'up' : 'still';
    const hop = Math.round(Math.abs(Math.sin(tick * 0.4 + i * 1.9)) * 4 * (1 - seat.gap / CATCH_REACH));
    const [x, y] = seat === catcher ? [ballX - SEAT_W / 2, ballY + 6] : [seat.x, seat.y - hop];
    ctx.drawImage(getFanArt(seat.fan, pose, seat.isSideways), Math.round(x - view.x) - FAN_PAD[0], Math.round(y - view.y) - FAN_PAD[1], ...FAN_SIZE);
  });
}

/* ==========================================================================
   BANDEIRAS
   ========================================================================== */
/** Bandeirões abertos sobre a torcida: coluna em que começam, largura, altura e distância da mureta. */
const BANNERS = [
  { x: 566, w: 168, h: 66, gap: 62, isSideways: false },
  { x: -480, w: 190, h: 54, gap: 34, isSideways: false },
  { x: 60, w: 190, h: 54, gap: 34, isSideways: false },
  { x: WALL_LEFT + 14, w: 84, h: 28, gap: 20, isSideways: false },
  { x: -968, w: 104, h: 42, gap: 66, isSideways: true }
];
/** Bandeiras de mastro: coluna e fileira de quem as segura. */
const POLES = [
  ...[-996, -944].map(x => ({ x, row: 5, isSideways: false })),
  ...[-760, -610, -230, -90, 300, 380].map((x, i) => ({ x, row: 2 + (i % 3) * 2, isSideways: false })),
  ...[470, 540, 640, 770, 830].map((x, i) => ({ x, row: 3 + (i * 5) % 12, isSideways: false })),
  ...[-1000, -870, -820].map((x, i) => ({ x, row: 3 + i * 2, isSideways: true }))
];
const POLE_CLOTH = [36, 24];

/** Tecido em três tons, para as dobras: listras do time e, no bandeirão, a sigla. */
function weaveCloth([main, second], w, h, abbr) {
  const { dots, width } = getTextDots(abbr ?? '');
  const zoom = abbr ? Math.max(2, Math.floor(Math.min((w - 24) / width, (h - 16) / 7))) : 0;
  const isBright = getLight(main) > 140;
  return [0.7, 0.85, 1].map(light => {
    const { canvas, ctx } = createArt(w, h);
    const fill = (color, ...box) => {
      ctx.fillStyle = css(color.map(value => value * light));
      ctx.fillRect(...box);
    };
    fill(main, 0, 0, w, h);
    const band = Math.max(3, Math.round(h * 0.15));
    fill(second, 0, 0, w, band);
    fill(second, 0, h - band, w, band);
    const left = Math.round((w - width * zoom) / 2);
    const top = Math.round((h - 7 * zoom) / 2);
    dots.forEach(([x, y]) => fill(isBright ? [15, 23, 42] : [248, 250, 252], left + x * zoom, top + y * zoom, zoom, zoom));
    return isFineView() ? gradeCanvas(canvas) : canvas;
  });
}

/** Bandeiras de uma partida. `party` agita as da torcida que comemora. */
export function createFlags(crowd, kits, bannerSpots = BANNERS, poleSpots = POLES) {
  const banners = bannerSpots.map(banner => {
    const side = banner.side ?? getSide(banner.x + banner.w / 2, banner.isSideways, crowd.isNeutral);
    return { ...banner, side, cloths: weaveCloth(crowd[side].colors, banner.w, banner.h, kits[side].abbr) };
  });
  const small = { home: weaveCloth(crowd.home.colors, ...POLE_CLOTH), away: weaveCloth(crowd.away.colors, ...POLE_CLOTH) };
  const poles = poleSpots.map((pole, i) => ({ ...pole, i, side: pole.side ?? getSide(pole.x, pole.isSideways, crowd.isNeutral) }));

  /** Desenha o tecido em tiras: cada uma sobe ou desce com a onda, e o tom acompanha a dobra. */
  const drawCloth = (ctx, cloths, w, h, getTop, getBend, left) => {
    const density = cloths[0].width / w;
    for (let x = 0; x < w; x += 2) {
      const bend = getBend(x);
      const tone = bend > 0.35 ? 2 : bend > -0.45 ? 1 : 0;
      ctx.drawImage(cloths[tone], x * density, 0, 2 * density, h * density, snapPixel(left(x)), snapPixel(getTop(x)), 2, h);
    }
  };

  return (ctx, view, tick, party) => {
    banners.forEach(({ x, y, w, h, gap, isSideways, side, cloths }, n) => {
      if (x - view.x > view.width || x + w < view.x) return;
      const isParty = isCheering(party, side);
      const [swell, speed] = isParty ? [6, 0.34] : [1.6, 0.09];
      const lift = isParty ? Math.abs(Math.sin(tick * 0.3)) * 5 : 0;
      const phase = at => at * 0.075 - tick * speed + n;
      const edge = y !== undefined ? () => y : isSideways ? at => getLeftEdge(x + at) + 30 + gap : at => getFarEdge(x + at) - gap - h;
      if (edge(0) - view.y > VIEW_H || edge(w) + h < view.y) return;
      drawCloth(ctx, cloths, w, h, at => edge(at) - view.y - lift + Math.sin(phase(at)) * swell, at => Math.cos(phase(at)), at => x + at - view.x);
    });
    poles.forEach(({ x, y, row, isSideways, side, i }) => {
      const base = (y ?? (isSideways ? getLeftEdge(x) + 30 + row * ROW_H : getFarEdge(x) - 24 - row * ROW_H)) - view.y;
      const foot = x - view.x;
      if (foot < -60 || foot > view.width + 60 || base < -10 || base > VIEW_H + 60) return;
      const isParty = isCheering(party, side);
      const swing = Math.sin(tick * (isParty ? 0.26 : 0.075) + i * 1.9);
      const tipX = foot + swing * (isParty ? 20 : 9);
      const tipY = base - 46 + Math.abs(swing) * (isParty ? 7 : 2);
      ctx.fillStyle = '#cbd5e1';
      for (let k = 0; k <= 46; k += 2) ctx.fillRect(Math.round(foot + (tipX - foot) * k / 46), Math.round(base + (tipY - base) * k / 46), 1, 2);
      const [w, h] = POLE_CLOTH;
      const dir = Math.cos(tick * (isParty ? 0.26 : 0.075) + i * 1.9) > 0 ? -1 : 1;
      const phase = at => at * 0.24 - tick * (isParty ? 0.5 : 0.17);
      drawCloth(ctx, small[side], w, h, at => tipY + at * 0.12 + Math.sin(phase(at)) * (at / w) * (isParty ? 5 : 3), at => Math.cos(phase(at)), at => tipX + dir * at - (dir < 0 ? 2 : 0));
    });
  };
}

/** Papel picado nas cores do time, só por cima da torcida que comemora. */
export function drawPaper(ctx, view, tick, crowd, party) {
  for (let i = 0; i < 170; i++) {
    const speed = 0.7 + grain(i, 3);
    const x = Math.floor(grain(i, 1) * view.width + Math.sin(tick * 0.08 + i) * 6);
    const y = Math.floor((grain(i, 2) * VIEW_H + tick * speed) % VIEW_H);
    const [worldX, worldY] = [x + view.x, y + view.y];
    const isSideways = worldY > getLeftEdge(worldX) + 34;
    if (!isSideways && worldY > getFarEdge(worldX) - 16) continue;
    if (getSide(worldX, isSideways, crowd.isNeutral) !== party) continue;
    ctx.fillStyle = crowd[party].paper[i % 4];
    ctx.fillRect(x, y, (i + (tick >> 2)) % 3 ? 3 : 1, 2);
  }
}
