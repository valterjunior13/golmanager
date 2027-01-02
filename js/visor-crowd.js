/* ==========================================================================
   VISOR PIXEL-ART: TORCIDA (Sprint 18.4)
   Duas torcidas, a da casa e a visitante, cada uma no seu setor, só com as cores do time e com a própria
   lotação, em cinco níveis (js/attendance.js). Tudo sai de `grain`, sem gastar sorteio do jogo.
   ========================================================================== */

import { FULL_HOUSE } from './attendance.js';
import { createArt, isFineView, snapPixel } from './visor-draw.js';
import { gradeCanvas, noise } from './visor-finish.js';
import {
  drawLeaves, FULL_STADIUM, getConcrete, getPlan, getRowShift, hasChairs, isBehindTower, isOverSeats, paintFrontRail, paintOutside,
  paintRail, paintRoofs, paintSkyline, paintTowers
} from './visor-stands.js';
import { drawFineFan, getDepth, STEP_TONES } from './visor-super-field.js';
import {
  css, FIELD, FIELD_TOP, getFarEdge, getLeftEdge, getTextDots, grain, toRgb, VIEW_H, WALL_RIGHT, WORLD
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
/**
 * Atrás dos gols, as fileiras descem a 45 graus, como a linha de fundo. Os lugares ficam mais juntos ao longo delas, e as
 * fileiras, mais separadas: com as medidas de cima, o olho ligava as pessoas na diagonal contrária.
 */
const END_SEAT_W = 12;
const END_ROW_H = 26;
/** Folga da imagem do torcedor em volta dele, para os braços erguidos. */
const FAN_PAD = [3, 8];
const FAN_SIZE = [SEAT_W + FAN_PAD[0] * 2, FAN_H + FAN_PAD[1]];
/** Parte dos lugares ocupada com a casa lotada. */
const FULL = 0.96;
/**
 * Abaixo de lotado, a torcida se junta em grupos: cada lugar tem uma nota, e só é ocupado se ela ficar abaixo do corte
 * do nível. Quem está num nível continua nos de cima. Os cortes dão 12%, 35%, 60% e 82% de ocupação, para uma torcida
 * espalhada pelo estádio e para a do setor estreito, em que um grupo só encheria ou esvaziaria tudo.
 */
const GROUPING = { wide: 0.62, narrow: 0.2 };
const CUTS = { wide: [0.297, 0.437, 0.559, 0.693], narrow: [0.197, 0.368, 0.592, 0.781] };
/** Bandeirões abertos de cada torcida e parte do papel picado, por nível. */
const BANNER_COUNT = [0, 0, 1, 3, Infinity];
const PAPER_SHARE = [0.1, 0.3, 0.6, 0.85, 1];
/** Parte da torcida que veste a cor secundária, e parte que se mexe com a bola rolando. */
const SECOND_COLOR = 0.2;
const RESTLESS = 0.34;
/**
 * Setor visitante: uma coluna no canto do escanteio de lá, à esquerda, com a largura de uma placa. Ela sobe no
 * prolongamento da linha de fundo, com a mesma inclinação. As medidas valem na beira do campo.
 */
const AWAY_SECTOR = [FIELD.left - 56, FIELD.left + 56];
/** Corredor entre as torcidas, com um segurança a cada tantas fileiras. */
const AISLE_W = 20;
const GUARD_ROWS = 3;

const WHITE = '#f8fafc';
const getLight = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
/** Camisa muito escura viraria um borrão na arquibancada. */
const lift = color => (getLight(color) < 42 ? color.map(value => value * 0.6 + 40) : color);

/** Quanto um ponto da arquibancada recua para a esquerda, na inclinação das linhas do campo. `y` é onde se pisa. */
const getLean = y => Math.min(0, y - FIELD_TOP);
/** Meio de cada corredor, na beira do campo. Em campo neutro, um só, no prolongamento da linha do meio. */
const getAisles = isNeutral => (isNeutral ? [FIELD.middle] : [AWAY_SECTOR[0] - AISLE_W / 2, AWAY_SECTOR[1] + AISLE_W / 2]);

/** De quem é cada ponto. Em campo neutro, cada torcida fica com uma metade. */
function getSide(x, y, isSideways, isNeutral) {
  const base = x - getLean(y);
  if (isNeutral) return base < FIELD.middle ? 'away' : 'home';
  return !isSideways && base >= AWAY_SECTOR[0] && base < AWAY_SECTOR[1] ? 'away' : 'home';
}
/** O lugar invade um corredor? Um pouco do ombro pode passar da beirada. `middle` é o meio do lugar. */
const isInAisle = (middle, y, isSideways, isNeutral) => !isSideways
  && getAisles(isNeutral).some(aisle => Math.abs(middle - getLean(y) - aisle) < AISLE_W / 2 + SEAT_W * 0.3);

/** Quem comemora: 'home', 'away' ou, na abertura do jogo, 'all'. */
const isCheering = (party, side) => party === side || party === 'all';

/** O que distingue a arquibancada de uma partida da de outra, para as chaves de cache. */
export const getCrowdKey = ({ isNeutral, crowd, works }) => [Boolean(isNeutral), crowd?.home ?? FULL_HOUSE, crowd?.away ?? FULL_HOUSE, works ?? FULL_STADIUM];

/** Há alguém neste lugar? `i` é a coluna, e `isNarrow`, o setor estreito dos visitantes. */
export function isSeatTaken(level, i, row, isNarrow) {
  if (grain(i, row * 7 + 3) >= FULL) return false;
  if (level >= FULL_HOUSE) return true;
  const kind = isNarrow ? 'narrow' : 'wide';
  const group = GROUPING[kind];
  return noise(i / 4.5 + 300, row / 2.6 + 70) * group + grain(i + 21, row + 330) * (1 - group) < CUTS[kind][level];
}

/**
 * As duas torcidas de uma partida. Com `isSolo`, só há a da casa. Sem `kits.crowd`, lotado. Sem `kits.works`, as obras do
 * estádio, completo ou, com `isSolo`, uma arquibancada lisa até o alto.
 */
export function createCrowd(kits) {
  const dress = ({ shirt, trim }, level = FULL_HOUSE) => {
    const colors = [lift(toRgb(shirt)), lift(toRgb(trim))];
    return { colors, paper: [WHITE, css(colors[0]), WHITE, css(colors[1])], level };
  };
  return { home: dress(kits.home, kits.crowd?.home), away: dress(kits.away, kits.crowd?.away), isNeutral: Boolean(kits.isNeutral), isSolo: Boolean(kits.isSolo), works: kits.works ?? (kits.isSolo ? null : FULL_STADIUM) };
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

/** O torcedor atrás do gol da direita olha para o campo: é o de lado, espelhado. */
function drawFacing(ctx, x, y, fan, pose, { isSideways, isMirrored }) {
  if (!isMirrored) {
    drawFan(ctx, x, y, fan, pose, isSideways);
    return;
  }
  ctx.save();
  ctx.translate(x * 2 + SEAT_W, 0);
  ctx.scale(-1, 1);
  drawFan(ctx, x, y, fan, pose, true);
  ctx.restore();
}

/** Torcedores prontos: na festa são centenas por quadro, e desenhar cada um ponto a ponto pesa. */
const fanArt = new Map();
/** Cada torcedor guarda os seus desenhos: montar a chave a cada quadro, para centenas deles, também pesa. */
const getFanArt = ({ fan, isSideways, isMirrored }, pose) => ((fan.art ??= {})[pose] ??= findFanArt(fan, pose, { isSideways, isMirrored }));
function findFanArt(fan, pose, facing) {
  const isFine = isFineView();
  const key = `${fan.shirt}|${fan.skin[1]}|${fan.hair[0]}|${pose}|${facing.isSideways}|${facing.isMirrored}${isFine ? `|${fan.scarf}|${fan.depth}|${fan.style}` : ''}`;
  if (!fanArt.has(key)) {
    const { canvas, ctx } = createArt(...FAN_SIZE);
    drawFacing(ctx, ...FAN_PAD, fan, pose, facing);
    fanArt.set(key, isFine ? gradeCanvas(canvas) : canvas);
  }
  return fanArt.get(key);
}

/** As fileiras da arquibancada da esquerda são numeradas a partir daqui. */
const LEFT_ROWS = 200;
/** E as de trás do gol da direita, daqui. */
const RIGHT_ROWS = 400;

const isNarrowSide = (crowd, side) => side === 'away' && !crowd.isNeutral;

/** Fileira parada: a primeira do anel de cima, atrás da divisória, e as que a cobertura esconde. `head`: altura da cabeça. */
const isHeldRow = ({ starts, roof = Infinity }, row, head) => starts.includes(row) || head + FAN_PAD[1] > roof;

/** Quem ocupa um lugar. Vazio, ele só aparece, com a cadeira, se a casa não está lotada; lotada, devolve null. */
function createSeat(crowd, side, i, row, x, y, isSideways) {
  const { colors, level } = crowd[side];
  if (!isSeatTaken(level, i, row, isNarrowSide(crowd, side))) {
    return level >= FULL_HOUSE ? null : { x, y, isSideways, isEmpty: true, fan: { depth: getDepth(row % LEFT_ROWS) } };
  }
  const isSecond = grain(i + 5, row + 31) < SECOND_COLOR;
  return {
    x, y, isSideways, side, mood: grain(i + 3, row + 80), beat: grain(i + 7, row + 140),
    // Fileira e jeito só mudam o desenho da Super
    fan: { depth: getDepth(row % LEFT_ROWS), style: Math.floor(grain(i + 11, row + 210) * 10) / 10, shirt: colors[isSecond ? 1 : 0], scarf: colors[isSecond ? 0 : 1], skin: SKIN[grain(i, row + 50) < 0.55 ? 0 : 1], hair: HAIR[grain(i, row + 90) < 0.18 ? 1 : 0] }
  };
}

/** Lugar cortado pelo corredor: só a cadeira, que a escada cobre em parte. Fecha o vão entre a grade e a beirada. */
const createCutSeat = (x, y, row) => ({ x, y, isSideways: false, isEmpty: true, isCut: true, fan: { depth: getDepth(row) } });

/** Segurança de colete, parado no corredor. */
const createGuard = (x, y, row) => ({
  x, y, isSideways: false, side: null, mood: 1, isGuard: true,
  fan: { depth: getDepth(row), style: 0.4, shirt: toRgb('#d9e021'), scarf: toRgb('#475569'), skin: SKIN[row & 1], hair: HAIR[0] }
});

/** Lugares do setor visitante em cada fileira: quantos cabem, a folga de cada lado e o número do primeiro. */
const AWAY_COLUMNS = Math.floor((AWAY_SECTOR[1] - AWAY_SECTOR[0]) / SEAT_W);
const AWAY_MARGIN = Math.floor((AWAY_SECTOR[1] - AWAY_SECTOR[0] - AWAY_COLUMNS * SEAT_W) / 2);
const AWAY_FIRST = -69;

/** Lugares ocupados entre duas colunas, das fileiras de trás para as da frente da imagem. */
function listSeats(from, to, crowd) {
  const seats = [];
  const far = getPlan('far', crowd.works);
  const add = (i, row, x, y, side) => {
    const seat = createSeat(crowd, side, i, row, x, y, false);
    if (seat) seats.push({ ...seat, isStill: isHeldRow(far, row, FIELD_TOP - y) });
  };
  const first = Math.floor(from / SEAT_W) - 2;
  const last = Math.ceil(to / SEAT_W) + 1;
  // Arquibancada de lá. A divisória entra na ordem, na frente do anel de cima e atrás do de baixo
  for (let row = Math.min(far.rows, 17) - 1; row >= 0; row--) {
    if (far.starts.includes(row + 1)) seats.push({ isRail: true, stand: 'far', n: far.starts.indexOf(row + 1) });
    const rise = row * ROW_H + getRowShift(far, row);
    for (let i = first; i <= last; i++) {
      const x = i * SEAT_W + (row & 1) * 7;
      const y = FIELD_TOP - FAN_H - 12 - rise - Math.floor(grain(i + 9, row) * 2);
      if (y < WORLD.y - FAN_H - 2 || x + 7 > WALL_RIGHT) continue;
      if (isInAisle(x + SEAT_W / 2, y + FAN_H, false, crowd.isNeutral)) {
        seats.push(createCutSeat(x, y, row));
        continue;
      }
      // No setor estreito, os lugares também sobem inclinados, e não na grade do resto
      const side = getSide(x + SEAT_W / 2, y + FAN_H, false, crowd.isNeutral);
      if (crowd.isNeutral || side === 'home') add(i, row, x, y, side);
    }
    const y = FIELD_TOP - FAN_H - 12 - rise;
    if (y < WORLD.y - FAN_H - 2) continue;
    const lean = getLean(y + FAN_H);
    if (!crowd.isNeutral) {
      for (let n = 0; n < AWAY_COLUMNS; n++) {
        const x = AWAY_SECTOR[0] + AWAY_MARGIN + n * SEAT_W + lean;
        if (x > from - SEAT_W * 2 && x < to + SEAT_W) add(AWAY_FIRST + n, row, x, y - Math.floor(grain(AWAY_FIRST + n + 9, row) * 2), 'away');
      }
    }
    if (row % GUARD_ROWS === 0) {
      getAisles(crowd.isNeutral).map(aisle => aisle + lean - SEAT_W / 2)
        .filter(x => x > from - SEAT_W * 2 && x < to + SEAT_W).forEach(x => seats.push(createGuard(x, y, row)));
    }
  }
  // Atrás do gol da direita, da fileira mais alta para a mais baixa; atrás do da esquerda, a mais alta fica na frente da imagem
  const [right, left] = ['right', 'left'].map(stand => getPlan(stand, crowd.works));
  for (let row = Math.min(right.rows, 23) - 1; row >= 0; row--) {
    if (right.starts.includes(row + 1)) seats.push({ isRail: true, stand: 'right', n: right.starts.indexOf(row + 1) });
    addEndRow(seats, [from, to], row, 'right', crowd);
  }
  for (let row = 0; row < Math.min(left.rows, 17); row++) {
    if (left.starts.includes(row)) seats.push({ isRail: true, stand: 'left', n: left.starts.indexOf(row) });
    addEndRow(seats, [from, to], row, 'left', crowd);
  }
  return seats;
}

/** Altura em que começa a arquibancada da esquerda, no encontro com a de lá. */
const CORNER_TOP = FIELD_TOP + 4;
/** Uma fileira atrás de um dos gols. */
function addEndRow(seats, [from, to], row, stand, crowd) {
  const isSideways = stand === 'left';
  const plan = getPlan(stand, crowd.works);
  const rise = row * END_ROW_H + getRowShift(plan, row);
  for (let i = Math.floor(from / END_SEAT_W) - 2; i <= Math.ceil(to / END_SEAT_W) + 1; i++) {
    const x = i * END_SEAT_W + (row & 1) * (END_SEAT_W / 2);
    const y = isSideways ? getLeftEdge(x + 7) + 26 + rise : getFarEdge(x + 7) - FAN_H - 12 - rise;
    const isOutside = isSideways ? y < CORNER_TOP - END_ROW_H * 2 : x + 7 <= WALL_RIGHT || y < WORLD.y - FAN_H - END_ROW_H;
    if (isOutside || y > WORLD.y + WORLD.height) continue;
    const fanDepth = getDepth(Math.round(row * END_ROW_H / ROW_H));
    if (isSideways && y < CORNER_TOP - 14) {
      // No canto, só o pedaço de cadeira que aparece abaixo da arquibancada de lá
      seats.push({ x, y, isSideways, stand, isEmpty: true, fan: { depth: fanDepth } });
      continue;
    }
    const seat = createSeat(crowd, getSide(x + SEAT_W / 2, y + FAN_H, isSideways, crowd.isNeutral), i, row + (isSideways ? LEFT_ROWS : RIGHT_ROWS), x, y, isSideways);
    if (!seat) continue;
    seat.fan.depth = fanDepth;
    seats.push({ ...seat, stand, isMirrored: !isSideways, isStill: isHeldRow(plan, row, rise + (isSideways ? 26 : 12) + FAN_H) });
  }
}

/** A primeira fileira de cada anel fica atrás da mureta: quem está nela não se mexe, para não aparecer por cima. */
const isFrontRow = ({ x, y, isSideways, isStill }) => isStill || (isSideways ? y < getLeftEdge(x) + 30 + ROW_H - 2 : y > getFarEdge(x) - FAN_H - 20);

const CEMENT = { tread: [150, 152, 156], riser: [104, 107, 116] };
/** Degrau atrás de cada lugar. */
function paintStep(ctx, x, y, { depth }, stand, works) {
  if (!hasChairs(works)) {
    // Cimento: o piso claro onde se pisa e o espelho, mais escuro, embaixo
    for (let i = 0; i < SEAT_W; i++) {
      for (let j = 0; j < ROW_H; j++) {
        ctx.fillStyle = css(getConcrete(j < 5 ? CEMENT.tread : CEMENT.riser, x + i, y + j));
        ctx.fillRect(x + i, y + j + 7, 1, 1);
      }
    }
    return;
  }
  ctx.fillStyle = isFineView() ? STEP_TONES[depth] : y & 1 ? '#12162f' : '#0f1329';
  ctx.fillRect(x, y + 7, SEAT_W, ROW_H);
  if (!isFineView()) return;
  ctx.fillStyle = 'rgba(150,170,230,.13)';
  ctx.fillRect(x, y + 7, SEAT_W, 1);
}

/** O mesmo, atrás dos gols: cada coluna de pixels desce um ponto, e a fileira sai inclinada. */
function paintEndStep(ctx, x, y, { depth }, stand, works) {
  for (let i = 0; i < END_SEAT_W; i++) {
    if (stand === 'left' && y + i + 11 < CORNER_TOP) continue;
    if (!hasChairs(works)) {
      for (let j = 0; j < END_ROW_H; j++) {
        ctx.fillStyle = css(getConcrete(j < 15 ? CEMENT.tread : CEMENT.riser, y + i, j + x));
        ctx.fillRect(x + i, y + i + j + 11, 1, 1);
      }
      continue;
    }
    ctx.fillStyle = isFineView() ? STEP_TONES[depth] : '#12162f';
    ctx.fillRect(x + i, y + i + 11, 1, END_ROW_H);
    ctx.fillStyle = 'rgba(150,170,230,.16)';
    ctx.fillRect(x + i, y + i + 11, 1, 1);
  }
}

/**
 * Cadeira vazia, em [assento na sombra, encosto, borda clara]. Na arquibancada de lá, de frente. Atrás do gol da
 * esquerda, a câmera vê as costas dela, e atrás do da direita, o encosto e o assento, sempre virados para o campo.
 */
const CHAIR = ['#232b55', '#39457c', '#5564a3'].map(toRgb);
const CHAIR_SHADE = [8, 10, 30];
function paintChair(ctx, x, y, { depth }, stand = 'far') {
  // Mais longe do campo, menos luz
  const dark = isFineView() ? depth * 0.14 : 0;
  const [seat, back, edge] = CHAIR.map(color => css(color.map((value, i) => value + (CHAIR_SHADE[i] - value) * dark)));
  const dot = (tone, dx, dy, w, h) => {
    ctx.fillStyle = tone;
    ctx.fillRect(x + dx, y + dy, w, h);
  };
  if (stand === 'far') {
    dot(back, 2, 11, 11, 6);
    dot(edge, 2, 11, 11, 1);
    dot(seat, 2, 17, 11, 3);
    return;
  }
  for (let i = 0; i < 9; i++) {
    const top = i + 5;
    if (stand === 'left' && y + top < CORNER_TOP) continue;
    dot(back, i + 2, top, 1, stand === 'left' ? 10 : 7);
    dot(edge, i + 2, top, 1, 1);
    if (stand === 'right') dot(seat, i + 2, top + 7, 1, 4);
  }
  // Lado do encosto, na ponta de baixo
  if (stand === 'left' && y + 14 >= CORNER_TOP) dot(seat, 11, 14, 2, 9);
}

const isOccupied = seat => !seat.isEmpty;

/** Escada de um corredor: degraus de concreto entre dois corrimãos. `getLeft` dá a beirada esquerda em cada altura. */
const STAIRS = { step: '#4a5372', edge: '#6a7597', rail: '#98a4c8' };
function paintAisle(ctx, top, bottom, getLeft) {
  for (let y = top; y < bottom; y++) {
    const left = Math.round(getLeft(y));
    ctx.fillStyle = (bottom - y) % (ROW_H / 2) === 0 ? STAIRS.edge : STAIRS.step;
    ctx.fillRect(left, y, AISLE_W, 1);
    ctx.fillStyle = STAIRS.rail;
    ctx.fillRect(left, y, 1, 1);
    ctx.fillRect(left + AISLE_W - 1, y, 1, 1);
  }
}

/** Antes da escada, que passa por cima deles. */
const paintCutSeats = (ctx, seats, works) => seats.filter(seat => seat.isCut).forEach(({ x, y, fan }) => {
  paintStep(ctx, x, y, fan, null, works);
  if (hasChairs(works)) paintChair(ctx, x, y, fan);
});

/** Torcida vista de frente, atrás do gol dos pênaltis: visitantes à esquerda, em coluna ou, em campo neutro, na metade. */
const FRONT_AWAY = [92, 190];
export function paintFrontSeats(ctx, width, bottom, crowd) {
  const seats = [];
  const { works, home } = crowd;
  const plan = getPlan('front', works);
  const rows = Math.min(Math.ceil(bottom / ROW_H) + 1, plan.rows - 1);
  const aisles = crowd.isSolo ? [] : crowd.isNeutral ? [width / 2] : FRONT_AWAY;
  for (let row = rows; row >= 0; row--) {
    if (plan.starts.includes(row + 1)) seats.push({ isRail: true, n: plan.starts.indexOf(row + 1) });
    const rise = row * ROW_H + getRowShift(plan, row);
    for (let i = -1; i <= width / SEAT_W; i++) {
      const x = i * SEAT_W + (row & 1) * 7;
      const middle = x + SEAT_W / 2;
      const y = bottom - FAN_H - rise - Math.floor(grain(i + 9, row) * 2);
      if (aisles.some(aisle => Math.abs(middle - aisle) < AISLE_W / 2 + SEAT_W * 0.3)) {
        seats.push(createCutSeat(x, y, row));
        continue;
      }
      const side = crowd.isSolo ? 'home' : crowd.isNeutral ? (middle < width / 2 ? 'away' : 'home') : middle > FRONT_AWAY[0] && middle < FRONT_AWAY[1] ? 'away' : 'home';
      const seat = createSeat(crowd, side, i + 700, row, x, y, false);
      if (seat) seats.push({ ...seat, isStill: isHeldRow(plan, row, bottom - y) });
    }
    if (row % GUARD_ROWS === 1) aisles.forEach(aisle => seats.push(createGuard(aisle - SEAT_W / 2, bottom - FAN_H - rise, row)));
  }
  if (works !== null) paintSkyline(ctx, width, bottom, works, home.colors);
  paintCutSeats(ctx, seats, works);
  aisles.forEach(aisle => paintAisle(ctx, Math.max(0, bottom - plan.top), bottom, () => aisle - AISLE_W / 2));
  seats.forEach(seat => {
    if (seat.isCut) return;
    if (seat.isRail) {
      paintFrontRail(ctx, width, bottom, seat.n, works, home.colors);
      return;
    }
    if (!seat.isGuard) paintStep(ctx, seat.x, seat.y, seat.fan, 'front', works);
    if (isOccupied(seat)) drawFan(ctx, seat.x, seat.y, seat.fan, 'still', false);
    else if (hasChairs(works)) paintChair(ctx, seat.x, seat.y, seat.fan);
  });
  return seats.filter(seat => isOccupied(seat) && seat.side && !seat.isStill && seat.y < bottom - FAN_H - 6);
}

/** Pinta os lugares de uma coluna do estádio e devolve quem está neles. */
export function paintSeats(ctx, from, to, crowd) {
  const { works, home } = crowd;
  const seats = listSeats(from, to, crowd);
  seats.forEach(({ x, y, stand, isGuard, isRail, fan }) => !isGuard && !isRail && (stand ? paintEndStep : paintStep)(ctx, x, y, fan, stand, works));
  paintOutside(ctx, from, to, works, home.colors);
  paintTowers(ctx, from, to, works);
  paintCutSeats(ctx, seats, works);
  getAisles(crowd.isNeutral).forEach(aisle => paintAisle(ctx, FIELD_TOP - getPlan('far', works).top, FIELD_TOP, y => aisle + getLean(y) - AISLE_W / 2));
  seats.forEach(seat => {
    const { x, y, fan, stand, isCut, isRail } = seat;
    if (isCut) return;
    if (isRail) paintRail(ctx, from, to, seat, works, home.colors);
    else if (isOccupied(seat)) drawFacing(ctx, x, y, fan, 'still', seat);
    else if (hasChairs(works)) paintChair(ctx, x, y, fan, stand);
  });
  paintRoofs(ctx, from, to, works, home.colors);
  return seats.filter(seat => isOccupied(seat) && !seat.isRail && seat.x >= from && seat.x < to && seat.side && !isFrontRow(seat)
    && !isBehindTower(works, seat.x, SEAT_W));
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
  const { height = VIEW_H } = view;
  seats.forEach(seat => {
    const top = seat.y - view.y;
    if (top < -FAN_H - 2 || top > height + FAN_PAD[1]) return;
    const move = getMove(seat, tick, party);
    if (move) ctx.drawImage(getFanArt(seat, move[0]), seat.x - view.x - FAN_PAD[0], top - FAN_PAD[1] - move[1], ...FAN_SIZE);
  });
}

/** Quem está perto da bola se estica e pula; o mais próximo fica bem embaixo dela, com as mãos nela. */
const CATCH_REACH = 42;
/** `isLost`: a bola passou por cima da arquibancada e caiu na rua. */
export function drawCatchers(ctx, view, tick, seats, [ballX, ballY], isLost = false) {
  const near = seats
    .map(seat => ({ ...seat, gap: Math.hypot(seat.x + SEAT_W / 2 - ballX, (seat.y - ballY - 6) * 1.3) }))
    .filter(seat => seat.gap < CATCH_REACH)
    .sort((a, b) => a.y - b.y);
  if (!near.length) {
    if (isLost) drawLeaves(ctx, view, tick, [ballX, ballY]);
    return;
  }
  const catcher = near.reduce((best, seat) => (seat.gap < best.gap ? seat : best));
  near.forEach((seat, i) => {
    // Metade ergue os braços; os outros só pulam para ver
    const pose = seat === catcher || grain(seat.x, seat.y + 11) < 0.5 ? 'up' : 'still';
    const hop = Math.round(Math.abs(Math.sin(tick * 0.4 + i * 1.9)) * 4 * (1 - seat.gap / CATCH_REACH));
    const [x, y] = seat === catcher ? [ballX - SEAT_W / 2, ballY + 6] : [seat.x, seat.y - hop];
    ctx.drawImage(getFanArt(seat, pose), Math.round(x - view.x) - FAN_PAD[0], Math.round(y - view.y) - FAN_PAD[1], ...FAN_SIZE);
  });
}

/* ==========================================================================
   BANDEIRAS
   ========================================================================== */
/** Bandeirões abertos sobre a torcida: coluna em que começam, largura, altura e distância da mureta, no setor mais alto. */
const BANNERS = [
  { x: 566, w: 168, h: 66, gap: 62, isSideways: false },
  { x: -480, w: 190, h: 54, gap: 34, isSideways: false },
  { x: 60, w: 190, h: 54, gap: 34, isSideways: false },
  { x: AWAY_SECTOR[0] - 20, w: 84, h: 28, gap: 20, isSideways: false },
  { x: -968, w: 104, h: 42, gap: 66, isSideways: true }
];
/** Altura em que pisa quem segura uma bandeira, na arquibancada de lá. */
const getPoleFoot = row => FIELD_TOP - 24 - row * ROW_H;
/** Bandeiras de mastro: coluna e fileira de quem as segura. */
const POLES = [
  ...[30, 82].map(x => ({ x: AWAY_SECTOR[0] + x + getLean(getPoleFoot(5)), row: 5, isSideways: false })),
  ...[-760, -610, -230, -90, 300, 380].map((x, i) => ({ x, row: 2 + (i % 3) * 2, isSideways: false })),
  ...[470, 540, 640, 770, 830].map((x, i) => ({ x, row: 3 + (i * 5) % 12, isSideways: false })),
  ...[-1000, -870, -820].map((x, i) => ({ x, row: 3 + i * 2, isSideways: true }))
];
const POLE_CLOTH = [36, 24];
const END_BANNER_LIFT = 30; // a arquibancada da esquerda começa mais longe do campo

/** Encolhe e desce um bandeirão até ele caber no anel de baixo. Devolve null se não sobrar tamanho. */
function fitBanner(banner, works) {
  const { isSideways, x } = banner;
  const { top, rails: [rail] } = getPlan(isSideways ? 'left' : x > WALL_RIGHT ? 'right' : 'far', works);
  const room = (rail?.[0] ?? top) - 6 - (isSideways ? END_BANNER_LIFT : 0);
  if (banner.gap + banner.h <= room) return banner;
  const gap = Math.min(banner.gap, isSideways ? 4 : 16);
  const h = Math.min(banner.h, room - gap);
  return h < 18 ? null : { ...banner, gap, h };
}
/** Quem segura a bandeira precisa estar sentado no anel de baixo ou, sem divisória, antes da última fileira. */
function fitsPole({ x, row, isSideways }, works) {
  const { top, rails: [rail] } = getPlan(isSideways ? 'left' : x > WALL_RIGHT ? 'right' : 'far', works);
  return 24 + row * ROW_H + (isSideways ? 6 : 0) < (rail?.[0] ?? top);
}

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

/** Abaixo de lotado, só fica a bandeira de mastro que tem gente em volta. `seats`: quem está na arquibancada de frente. */
function hasHolder(crowd, { x, y, row, isSideways, side }, seats) {
  const { level } = crowd[side];
  const isTall = !seats || crowd.works === null || crowd.works === FULL_STADIUM;
  if (level >= FULL_HOUSE && isTall) return true;
  if (seats) return seats.some(seat => Math.abs(seat.x + SEAT_W / 2 - x) < SEAT_W && Math.abs(seat.y + FAN_H - y) < ROW_H);
  if (isSideways || x > WALL_RIGHT) {
    const at = Math.round(x / END_SEAT_W);
    const endRow = Math.round(row * ROW_H / END_ROW_H) + (isSideways ? LEFT_ROWS : RIGHT_ROWS);
    return [-1, 0, 1].some(step => isSeatTaken(level, at + step, endRow, false));
  }
  const column = isNarrowSide(crowd, side) ? AWAY_FIRST + Math.floor((x - getLean(getPoleFoot(row)) - AWAY_SECTOR[0]) / SEAT_W) : Math.round(x / SEAT_W);
  return [-1, 0, 1].some(step => isSeatTaken(level, column + step, row, isNarrowSide(crowd, side)));
}

/** Em campo neutro, o bandeirão não atravessa o corredor do meio: recua para o lado da torcida dele. */
const keepOnSide = ({ x, w, h, gap }, side) => (side === 'away'
  ? Math.min(x, FIELD.middle + getLean(FIELD_TOP - gap - h) - AISLE_W / 2 - w)
  : Math.max(x, FIELD.middle + getLean(FIELD_TOP - gap) + AISLE_W / 2));

/** Bandeiras de uma partida. `party` agita as da torcida que comemora. */
export function createFlags(crowd, kits, bannerSpots = BANNERS, poleSpots = POLES, seats = null) {
  // As outras cenas dizem o lugar exato das suas
  const fitted = seats ? bannerSpots : bannerSpots.map(banner => fitBanner(banner, crowd.works)).filter(Boolean);
  const banners = fitted.map(banner => {
    const side = banner.side ?? getSide(banner.x + banner.w / 2, FIELD_TOP - banner.gap - banner.h / 2, banner.isSideways, crowd.isNeutral);
    return { ...banner, side, x: crowd.isNeutral && !banner.isSideways && banner.y === undefined ? keepOnSide(banner, side) : banner.x };
  }).filter((banner, n, all) => all.slice(0, n).filter(({ side }) => side === banner.side).length < BANNER_COUNT[crowd[banner.side].level])
    .map(banner => ({ ...banner, cloths: weaveCloth(crowd[banner.side].colors, banner.w, banner.h, kits[banner.side].abbr) }));
  const small = { home: weaveCloth(crowd.home.colors, ...POLE_CLOTH), away: weaveCloth(crowd.away.colors, ...POLE_CLOTH) };
  const poles = poleSpots.map((pole, i) => ({ ...pole, i, side: pole.side ?? getSide(pole.x, getPoleFoot(pole.row), pole.isSideways, crowd.isNeutral) }))
    .filter(pole => (seats || fitsPole(pole, crowd.works)) && hasHolder(crowd, pole, seats));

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
    const { height = VIEW_H } = view;
    banners.forEach(({ x, y, w, h, gap, isSideways, side, cloths }, n) => {
      if (x - view.x > view.width || x + w < view.x) return;
      const isParty = isCheering(party, side);
      const [swell, speed] = isParty ? [6, 0.34] : [1.6, 0.09];
      const lift = isParty ? Math.abs(Math.sin(tick * 0.3)) * 5 : 0;
      const phase = at => at * 0.075 - tick * speed + n;
      const edge = y !== undefined ? () => y : isSideways ? at => getLeftEdge(x + at) + 30 + gap : at => getFarEdge(x + at) - gap - h;
      if (edge(0) - view.y > height || edge(w) + h < view.y) return;
      drawCloth(ctx, cloths, w, h, at => edge(at) - view.y - lift + Math.sin(phase(at)) * swell, at => Math.cos(phase(at)), at => x + at - view.x);
    });
    poles.forEach(({ x, y, row, isSideways, side, i }) => {
      const base = (y ?? (isSideways ? getLeftEdge(x) + 30 + row * ROW_H : getFarEdge(x) - 24 - row * ROW_H)) - view.y;
      const foot = x - view.x;
      if (foot < -60 || foot > view.width + 60 || base < -10 || base > height + 60) return;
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
  const height = view.height ?? VIEW_H;
  const count = Math.round(170 * PAPER_SHARE[crowd[party].level] * (height / VIEW_H) ** 2);
  for (let i = 0; i < count; i++) {
    const speed = 0.7 + grain(i, 3);
    const x = Math.floor(grain(i, 1) * view.width + Math.sin(tick * 0.08 + i) * 6);
    const y = Math.floor((grain(i, 2) * height + tick * speed) % height);
    const [worldX, worldY] = [x + view.x, y + view.y];
    const isSideways = worldY > getLeftEdge(worldX) + 34;
    if (!isSideways && worldY > getFarEdge(worldX) - 16) continue;
    if (!isOverSeats(crowd.works, worldX, worldY)) continue;
    if (getSide(worldX, worldY, isSideways, crowd.isNeutral) !== party) continue;
    ctx.fillStyle = crowd[party].paper[i % 4];
    ctx.fillRect(x, y, (i + (tick >> 2)) % 3 ? 3 : 1, 2);
  }
}
