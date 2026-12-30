/* ==========================================================================
   VISOR PIXEL-ART: CAMPO INCLINADO, TORCIDA, PLACAS, GOLS E BOLA (Sprint 18.1)
   O campo é maior que a tela. Um ponto tem `u` (comprimento), `v` (largura) e altura:
   na imagem inteira, x = u + v e y = FIELD_TOP + v - altura. Não há perspectiva, e as medidas são fixas.
   Aqui se desenha em pixels do canvas, e não nas unidades de cena de js/visor-draw.js.
   ========================================================================== */

import { hexToRgb } from './crests.js';
import { cleanAscii, DEFAULT_SPONSORS } from './visor-draw.js';

export const FIELD_TOP = 78;
export const VIEW_H = 256;
/** Medidas do campo, em pixels. As faixas da grama têm 44, e as linhas caem na divisa entre duas. */
const BAND = 44;
export const FIELD = {
  left: -932, right: 300, middle: -316, far: 10, near: 360, center: 185,
  box: 4 * BAND, boxFar: 95, boxNear: 275, smallBox: 66, smallFar: 128, smallNear: 242, spot: 120
};
export const GOAL = { far: 138, near: 232, height: 66, depth: 34 };
/** Placas atrás dos gols. */
const WALL_RIGHT = 396;
const WALL_LEFT = -1028;
/** Quanto o chão "encurta" na vertical da tela: é a inclinação da câmera em que os jogadores foram desenhados. */
export const GROUND_TILT = Math.sin(0.42);

// Imagem do estádio inteiro, pintada em colunas de 32 pixels, para nenhuma pesar num quadro
const WORLD = { x: -1192, y: -72, width: 2304, height: 520 };
const TILE_W = 32;
/** Tempo por quadro para pintar colunas que faltem; o resto aparece liso e é pintado nos quadros seguintes. */
const PAINT_BUDGET_MS = 5;

/** Ruído fixo: o mesmo ponto sempre dá o mesmo valor, sem gastar sorteio do jogo. */
export function grain(x, y) {
  let n = Math.imul(x, 374761393) + (Math.imul(y, 668265263) | 0);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const toRgb = hex => {
  const { r, g, b } = hexToRgb(hex);
  return [r, g, b];
};
const css = color => `rgb(${color.map(value => Math.max(0, Math.min(255, Math.round(value)))).join(',')})`;
const GRASS_DARK = ['#1f8428', '#279430', '#30a236', '#43b446'].map(toRgb);
const GRASS_LIGHT = ['#2f9e2c', '#3cb236', '#48c040', '#66d455'].map(toRgb);

/* ==========================================================================
   LETRAS DAS PLACAS (5 x 7, sem depender de fonte instalada)
   ========================================================================== */
const GLYPHS = {
  A: '0e11111f111111', B: '1e11111e11111e', C: '0e11101010110e', D: '1e11111111111e', E: '1f10101e10101f', F: '1f10101e101010',
  G: '0e11101713110e', H: '1111111f111111', I: '0e04040404040e', J: '0702020202120c', K: '11121418141211', L: '1010101010101f',
  M: '111b1515111111', N: '11191513111111', O: '0e11111111110e', P: '1e11111e101010', Q: '0e11111115120d', R: '1e11111e141211',
  S: '0f10100e01011e', T: '1f040404040404', U: '1111111111110e', V: '11111111110a04', W: '11111115151b11', X: '11110a040a1111',
  Y: '11110a04040404', Z: '1f01020408101f', 0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e',
  4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c',
  '-': '0000001f000000', '.': '00000000000c0c', '&': '0c12140815120d', '!': '04040404040004', "'": '0c040800000000', '/': '01010204081010'
};

/** Pontos acesos de um texto, em [x, y], e a largura dele. */
function getTextDots(text) {
  const dots = [];
  [...text].forEach((char, n) => {
    const rows = GLYPHS[char];
    if (!rows) return;
    for (let y = 0; y < 7; y++) {
      const bits = parseInt(rows.slice(y * 2, y * 2 + 2), 16);
      for (let x = 0; x < 5; x++) if (bits & (16 >> x)) dots.push([n * 6 + x, y]);
    }
  });
  return { dots, width: text.length * 6 - 1 };
}

/* ==========================================================================
   TORCIDA
   ========================================================================== */
const SKIN = [['#94503a', '#c67e54', '#fcd4a8'], ['#4e2a1c', '#74452c', '#bc8258']].map(list => list.map(toRgb));
const HAIR = [['#1e161a', '#483a3e'], ['#8c5410', '#dca438']].map(list => list.map(toRgb));
const OTHER_SHIRTS = ['#facc15', '#e2e8f0', '#475569'];
/** A luz fica no gramado: a torcida é pintada já um pouco escura. */
const DIM = 0.7;
const dim = color => css([color[0] * DIM, color[1] * DIM, color[2] * DIM + 9]);

/** Largura de um lugar e distância entre as fileiras. Mudar aqui muda o tamanho das pessoas, não o da arquibancada. */
const SEAT_W = 15;
const ROW_H = 14;
const FAN_H = 22;
/** Folga da imagem do torcedor em volta dele, para os braços erguidos. */
const FAN_PAD = [2, 7];

/** Torcedor de 15 por 22 pixels, de frente ou, na arquibancada da esquerda, de lado, virado para o campo. */
function drawFan(ctx, x, y, { shirt, skin, hair }, isUp, isSideways) {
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
  if (!isUp) return;
  dot(skin[0], -1, 1, 3, 13);
  dot(skin[1], -1, 0, 2, 13);
  dot(skin[2], -1, -3, 3, 4);
  dot(skin[0], 13, 0, 3, 13);
  dot(skin[1], 14, -1, 2, 13);
  dot(skin[2], 13, -4, 3, 4);
}

/** Torcedores prontos: na festa são centenas por quadro, e desenhar cada um ponto a ponto pesa. */
const fanArt = new Map();
function getFanArt(fan, isUp, isSideways) {
  const key = `${fan.shirt}|${fan.skin[1]}|${fan.hair[0]}|${isUp}|${isSideways}`;
  if (!fanArt.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = SEAT_W + FAN_PAD[0] * 2;
    canvas.height = FAN_H + FAN_PAD[1];
    drawFan(canvas.getContext('2d'), ...FAN_PAD, fan, isUp, isSideways);
    fanArt.set(key, canvas);
  }
  return fanArt.get(key);
}

/** Lugares da arquibancada entre duas colunas: [x, y, torcedor, está de lado]. */
function listSeats(from, to, fans) {
  const seats = [];
  const pick = (i, row, x) => {
    const n = grain(i, row * 7 + 3);
    if (n < 0.04) return null; // lugar vazio
    const isHome = (x < FIELD.middle + FIELD.center) === (grain(i + 5, row + 31) > 0.1);
    const colors = isHome ? fans.home : fans.away;
    const shirt = n < 0.52 ? colors[0] : n < 0.84 ? colors[1] : fans.others[Math.floor(n * 97) % fans.others.length];
    return { side: isHome ? 'home' : 'away', shirt, skin: SKIN[grain(i, row + 50) < 0.55 ? 0 : 1], hair: HAIR[grain(i, row + 90) < 0.18 ? 1 : 0] };
  };
  const first = Math.floor(from / SEAT_W) - 2;
  const last = Math.ceil(to / SEAT_W) + 1;
  // Em frente e atrás do gol da direita
  for (let row = to > WALL_RIGHT ? 42 : 16; row >= 0; row--) {
    for (let i = first; i <= last; i++) {
      const x = i * SEAT_W + (row & 1) * 7;
      const y = Math.round(getFarEdge(x + 7)) - FAN_H - 12 - row * ROW_H - Math.floor(grain(i + 9, row) * 2);
      if (y < WORLD.y - FAN_H - 2 || y > WORLD.y + WORLD.height) continue;
      const fan = pick(i, row, x);
      if (fan) seats.push([x, y, fan, false, grain(i + 3, row + 80) < 0.08]);
    }
  }
  // Atrás do gol da esquerda: as fileiras sobem para longe do campo, e a mais alta fica na frente da imagem
  for (let row = 0; row < 30; row++) {
    for (let i = first; i <= last; i++) {
      const x = i * SEAT_W + (row & 1) * 7;
      const y = FIELD_TOP + x + 7 - WALL_LEFT + 30 + row * ROW_H;
      if (y < FIELD_TOP - 6 || y > WORLD.y + WORLD.height) continue;
      const fan = pick(i, row + 200, x);
      if (fan) seats.push([x, y - 4 - Math.floor(grain(i + 9, row + 60) * 2), fan, true, grain(i + 3, row + 280) < 0.08]);
    }
  }
  return seats;
}

/** Onde a grama começa em cada coluna: reta no lado de lá e a 45 graus atrás do gol da direita. */
const getFarEdge = x => (x <= WALL_RIGHT ? FIELD_TOP : FIELD_TOP + x - WALL_RIGHT);
/** Onde a grama termina atrás do gol da esquerda. */
const getLeftEdge = x => FIELD_TOP + x - WALL_LEFT;
/** A primeira fileira fica atrás da mureta: quem está nela não se mexe, para não aparecer por cima. */
const isFrontRow = (x, y, isSideways) => (isSideways ? y < getLeftEdge(x) + 30 + ROW_H - 2 : y > getFarEdge(x) - FAN_H - 20);

/* ==========================================================================
   ESTÁDIO
   ========================================================================== */
const BOARD_W = 112;
const END_BOARD_W = 106;

function paintBoards(ctx, from, to, sponsors) {
  const getSponsor = n => sponsors[((n % sponsors.length) + sponsors.length) % sponsors.length];
  for (let x = from; x < to; x++) {
    const isEnd = x > WALL_RIGHT;
    const width = isEnd ? END_BOARD_W : BOARD_W;
    const origin = isEnd ? WALL_RIGHT : WALL_LEFT;
    if (x < WALL_LEFT) continue;
    const n = Math.floor((x - origin) / width);
    const color = toRgb(getSponsor(isEnd ? n + 3 : n).bg || '#1e293b');
    const y = Math.round(getFarEdge(x));
    const light = isEnd ? 0.82 : 1;
    const strip = (tone, top, height) => {
      ctx.fillStyle = css(tone);
      ctx.fillRect(x, top, 1, height);
    };
    strip([140, 152, 192], y - 16, 1);
    strip(color.map(v => (v * 1.1 + 34) * light), y - 15, 1);
    strip(color.map(v => v * light), y - 14, 11);
    strip(color.map(v => v * 0.6 * light), y - 3, 3);
    if ((x - origin) % width === 0) strip([12, 14, 32], y - 15, 15);
  }
  const write = (sponsor, left, width, isSloped) => {
    const { dots, width: textW } = getTextDots(cleanAscii(sponsor.short || sponsor.brand).slice(0, 14));
    ctx.fillStyle = sponsor.fg || '#facc15';
    const start = left + Math.round((width - textW) / 2);
    dots.forEach(([dx, dy]) => {
      const x = start + dx;
      if (x >= from && x < to) ctx.fillRect(x, (isSloped ? getFarEdge(x) : FIELD_TOP) - 12 + dy, 1, 1);
    });
  };
  for (let n = 0; WALL_LEFT + (n + 1) * BOARD_W <= WALL_RIGHT; n++) write(getSponsor(n), WALL_LEFT + n * BOARD_W, BOARD_W, false);
  for (let n = 0; n < 5; n++) write(getSponsor(n + 3), WALL_RIGHT + 1 + n * END_BOARD_W, END_BOARD_W, true);
}

/** Costas das placas do gol da esquerda, com as escoras, e o piso atrás delas. */
function paintLeftEnd(ctx, from, to) {
  for (let x = from; x < to; x++) {
    const y = getLeftEdge(x);
    const top = Math.max(FIELD_TOP, y);
    for (let row = top; row < y + 32; row++) {
      ctx.fillStyle = css(row < y + 5 ? [46, 42, 58] : [92, 84, 96].map(v => v * (0.86 + grain(x, row) * 0.2)));
      ctx.fillRect(x, row, 1, 1);
    }
    if (y < FIELD_TOP) continue;
    const isBrace = (x - WALL_LEFT) % 20 < 2;
    const strip = (color, dy, height) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y + dy, 1, height);
    };
    strip('#a7b2d6', -16, 1);
    strip(isBrace ? '#8792b6' : '#4a5478', -15, 12);
    strip(isBrace ? '#6b7598' : '#39415f', -3, 3);
    if (!isBrace) strip('#5c678c', -9, 1);
  }
}

function paintGrass(ctx, from, width) {
  const image = ctx.getImageData(0, 0, width, WORLD.height);
  const { data } = image;
  for (let i = 0; i < width; i++) {
    const x = from + i;
    const edge = getFarEdge(x);
    const bottom = Math.min(WORLD.y + WORLD.height, getLeftEdge(x));
    for (let y = Math.max(WORLD.y, Math.ceil(edge)); y < bottom; y++) {
      const v = y - FIELD_TOP;
      const tones = Math.floor((x - v - FIELD.right) / BAND) & 1 ? GRASS_LIGHT : GRASS_DARK;
      const n = grain(x >> 1, v);
      const tone = tones[n < 0.2 ? 0 : n < 0.52 ? 1 : n < 0.86 || grain(x, v) < 0.5 ? 2 : 3];
      const shade = y - edge < 4 ? 0.62 : y - edge < 8 ? 0.82 : 1;
      const at = ((y - WORLD.y) * width + i) * 4;
      data[at] = tone[0] * shade;
      data[at + 1] = tone[1] * shade;
      data[at + 2] = tone[2] * shade;
      data[at + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

function paintLines(ctx, from, to) {
  const dot = (x, y) => {
    if (x < from || x >= to) return;
    ctx.fillStyle = grain(x, y) < 0.22 ? '#c4e2b0' : '#f0f8e4';
    ctx.fillRect(x, y, 1, 1);
  };
  const line = (u0, v0, u1, v1) => {
    const steps = Math.max(Math.abs(u1 - u0), Math.abs(v1 - v0), 1);
    for (let i = 0; i <= steps; i++) {
      const v = v0 + (v1 - v0) * i / steps;
      const x = Math.round(u0 + (u1 - u0) * i / steps + v);
      const y = Math.round(FIELD_TOP + v);
      dot(x, y);
      if (v0 !== v1) dot(x + 1, y);
      else dot(x, y + 1);
    }
  };
  const f = FIELD;
  line(f.left, f.far, f.right, f.far);
  line(f.left, f.near, f.right, f.near);
  line(f.middle, f.far, f.middle, f.near);
  // Cada fundo: linha de gol, grande área e pequena área, com as mesmas medidas
  [[f.right, -1], [f.left, 1]].forEach(([goal, dir]) => {
    line(goal, f.far, goal, f.near);
    [[f.box, f.boxFar, f.boxNear], [f.smallBox, f.smallFar, f.smallNear]].forEach(([depth, far, near]) => {
      line(goal + dir * depth, far, goal + dir * depth, near);
      line(goal, far, goal + dir * depth, far);
      line(goal, near, goal + dir * depth, near);
    });
  });
  // O círculo e as meias-luas seguem a inclinação do campo
  const curve = (centerU, isVisible) => {
    for (let a = 0; a < Math.PI * 2; a += 0.004) {
      const u = centerU + 98 * Math.cos(a);
      const v = f.center + 42 * Math.sin(a);
      if (isVisible(u)) dot(Math.round(u + v), Math.round(FIELD_TOP + v));
    }
  };
  curve(f.middle, () => true);
  curve(f.right - f.spot, u => u < f.right - f.box);
  curve(f.left + f.spot, u => u > f.left + f.box);
  for (const u of [f.middle, f.right - f.spot, f.left + f.spot]) {
    for (let i = -1; i < 2; i++) for (let j = 0; j < 2; j++) dot(u + f.center + i, FIELD_TOP + f.center + j);
  }
}

/** Quem está perto da bola se estica e pula; o mais próximo fica bem embaixo dela, com as mãos nela. */
const CATCH_REACH = 42;
function drawCatchers(ctx, view, tick, seats, [ballX, ballY]) {
  const near = seats
    .map(([x, y, fan, isSideways]) => ({ x, y, fan, isSideways, gap: Math.hypot(x + SEAT_W / 2 - ballX, (y - ballY - 6) * 1.3) }))
    .filter(seat => seat.gap < CATCH_REACH)
    .sort((a, b) => a.y - b.y);
  if (!near.length) return;
  const catcher = near.reduce((best, seat) => (seat.gap < best.gap ? seat : best));
  near.forEach((seat, i) => {
    // Metade ergue os braços; os outros só pulam para ver
    const isUp = seat === catcher || grain(seat.x, seat.y + 11) < 0.5;
    const hop = seat === catcher ? 0 : Math.round(Math.abs(Math.sin(tick * 0.4 + i * 1.9)) * 4 * (1 - seat.gap / CATCH_REACH));
    const [x, y] = seat === catcher ? [ballX - SEAT_W / 2, ballY + 6] : [seat.x, seat.y - hop];
    ctx.drawImage(getFanArt(seat.fan, isUp, seat.isSideways), Math.round(x - view.x) - FAN_PAD[0], Math.round(y - view.y) - FAN_PAD[1]);
  });
}

/** Estádio de uma partida. As colunas são pintadas quando aparecem, ou antes, com `prepare`. */
export function createStadium(kits, sponsorList) {
  const sponsors = sponsorList?.length ? sponsorList : DEFAULT_SPONSORS;
  const fans = {
    home: [toRgb(kits.home.shirt), toRgb(kits.home.trim)],
    away: [toRgb(kits.away.shirt), toRgb(kits.away.trim)],
    others: OTHER_SHIRTS.map(toRgb)
  };
  const tiles = [];
  const count = Math.ceil(WORLD.width / TILE_W);

  function paintTile(n) {
    const canvas = document.createElement('canvas');
    canvas.width = TILE_W;
    canvas.height = WORLD.height;
    const ctx = canvas.getContext('2d');
    const from = WORLD.x + n * TILE_W;
    const to = from + TILE_W;
    ctx.translate(-from, -WORLD.y);
    ctx.fillStyle = '#0e1022';
    ctx.fillRect(from, WORLD.y, TILE_W, WORLD.height);
    const seats = listSeats(from, to, fans);
    seats.forEach(([x, y, , isSideways]) => {
      ctx.fillStyle = isSideways ? '#15193a' : (y & 1 ? '#12162f' : '#0f1329');
      ctx.fillRect(x, y + 7, SEAT_W, ROW_H);
    });
    const waving = [];
    const jumping = { home: [], away: [] };
    seats.forEach(seat => {
      const [x, y, fan, isSideways, isWaving] = seat;
      if (!isWaving && x >= from && x < to && grain(x, y + 5) < 0.45) jumping[fan.side].push(seat);
      if (isWaving) waving.push(seat);
      else drawFan(ctx, x, y, fan, false, isSideways);
    });
    paintGrass(ctx, from, TILE_W);
    paintBoards(ctx, from, to, sponsors);
    paintLeftEnd(ctx, from, to);
    paintLines(ctx, from, to);
    return { canvas, jumping, seats: seats.filter(([x]) => x >= from && x < to), waving: waving.filter(([x]) => x >= from && x < to) };
  }
  const getTile = n => (tiles[n] ??= paintTile(n));

  return {
    /** Pinta uma coluna que falte, do meio do campo para as pontas. Devolve false quando todas estão prontas. */
    prepare() {
      const middle = Math.floor((FIELD.middle + FIELD.center - WORLD.x) / TILE_W);
      for (let i = 0; i < count * 2; i++) {
        const n = middle + (i & 1 ? 1 : -1) * ((i + 1) >> 1);
        if (n < 0 || n >= count || tiles[n]) continue;
        getTile(n);
        return true;
      }
      return false;
    },
    /**
     * `party`: lado que comemora ('home' ou 'away'); boa parte da torcida dele pula de braços erguidos.
     * `ball`: ponto do estádio, [x, y], em que a bola cai na torcida; quem está em volta levanta os braços para pegá-la.
     */
    draw(ctx, view, tick, party = null, ball = null) {
      const first = Math.max(0, Math.floor((view.x - WORLD.x) / TILE_W));
      const last = Math.min(count - 1, Math.floor((view.x + view.width - 1 - WORLD.x) / TILE_W));
      const start = performance.now();
      for (let n = first; n <= last; n++) {
        const left = WORLD.x + n * TILE_W - view.x;
        if (tiles[n] || performance.now() - start < PAINT_BUDGET_MS) {
          ctx.drawImage(getTile(n).canvas, left, WORLD.y - view.y);
        } else {
          ctx.fillStyle = '#30a236';
          ctx.fillRect(left, 0, TILE_W, VIEW_H);
        }
      }
      if (party) {
        for (let n = first; n <= last; n++) {
          tiles[n]?.jumping[party].forEach(([x, y, fan, isSideways], i) => {
            const top = y - view.y;
            if (top < -FAN_H - 2 || top > VIEW_H || isFrontRow(x, y, isSideways)) return;
            const isUp = Math.sin(tick * 0.42 + i * 1.3) > 0;
            ctx.drawImage(getFanArt(fan, true, isSideways), x - view.x - FAN_PAD[0], top - FAN_PAD[1] - (isUp ? 3 : 0));
          });
        }
      }
      // A coluna seguinte de cada lado fica pronta antes de a câmera chegar
      const next = [last + 1, first - 1, last + 2, first - 2].find(n => n >= 0 && n < count && !tiles[n]);
      if (next !== undefined && performance.now() - start < PAINT_BUDGET_MS) getTile(next);
      // Torcedores que se mexem, por cima dos parados
      for (let n = first; n <= last; n++) {
        tiles[n]?.waving.forEach(([x, y, fan, isSideways], i) => {
          const top = y - view.y;
          if (top < -FAN_H - 2 || top > VIEW_H || isFrontRow(x, y, isSideways)) return;
          const isUp = Math.sin(tick * 0.16 + i * 1.7) > 0.35;
          ctx.drawImage(getFanArt(fan, isUp, isSideways), x - view.x - FAN_PAD[0], top - FAN_PAD[1] - (isUp ? 1 : 0));
        });
      }
      if (ball) drawCatchers(ctx, view, tick, tiles.slice(first, last + 1).flatMap(tile => tile?.seats ?? []), ball);
    }
  };
}

/* ==========================================================================
   CÂMERA
   ========================================================================== */
/** Bandeirinhas de canto, por cima da grama. */
export function drawCornerFlags(ctx, view, tick) {
  for (const u of [FIELD.left, FIELD.right]) {
    for (const v of [FIELD.far, FIELD.near]) {
      const [x, y] = toScreen(view, u, v).map(Math.round);
      if (x < -12 || x > view.width + 4 || y < -4 || y > VIEW_H + 26) continue;
      ctx.fillStyle = 'rgba(10,58,20,.85)';
      ctx.fillRect(x + 1, y, 9, 1);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x, y - 24, 1, 24);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 1, y - 24, 1, 24);
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = i < 5 ? '#ef4444' : '#b91c1c';
        ctx.fillRect(x + 1 + i, y - 24 + Math.round(Math.sin(tick * 0.25 - i * 0.6)), 1, 7 - Math.floor(i / 2));
      }
    }
  }
}

export const createFieldCamera = () => ({ x: null, y: null });

/** Segue a bola com folga, olha um pouco à frente dela e para nos limites do estádio. */
export function followBall(view, { x, y, h }, lead, width, ticks) {
  const targetX = x - width / 2 + lead;
  const targetY = FIELD_TOP + y - 142 - h * 0.25;
  const minX = WORLD.x + 60;
  const maxX = FIELD.right + 538 - width;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const goalX = clamp(targetX, minX, maxX);
  const goalY = clamp(targetY, WORLD.y + 4, 190);
  view.width = width;
  if (view.exactX === undefined) {
    view.exactX = goalX;
    view.exactY = goalY;
  }
  view.exactX += (goalX - view.exactX) * (1 - 0.88 ** ticks);
  view.exactY += (goalY - view.exactY) * (1 - 0.9 ** ticks);
  view.x = Math.round(view.exactX);
  view.y = Math.round(view.exactY);
}

/** Ponto do campo na tela. */
export const toScreen = (view, u, v, h = 0) => [u + v - view.x, FIELD_TOP + v - h - view.y];

/* ==========================================================================
   GOLS
   Os dois têm as mesmas medidas e a mesma inclinação. O da direita é visto pela boca, e os jogadores
   ficam na frente dele. O da esquerda é visto por trás: a rede e a trave de cá ficam na frente do goleiro.
   ========================================================================== */
const GOAL_ART = { width: 170, height: 180, x: -40, y: -80 }; // em torno de (linha de gol, v = trave de lá)

/** `bulge` é a rede estufada: { size, v, h }, no ponto em que a bola bateu. */
function paintGoal(ctx, dir, layer, bulge) {
  const { far, near, height } = GOAL;
  const at = (u, v, h) => [u + v - far - GOAL_ART.x, v - far - h - GOAL_ART.y];
  const thread = (a, b, color) => {
    const steps = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), 1);
    ctx.fillStyle = color;
    for (let i = 0; i <= steps; i++) ctx.fillRect(Math.round(a[0] + (b[0] - a[0]) * i / steps), Math.round(a[1] + (b[1] - a[1]) * i / steps), 1, 1);
  };
  const push = (v, h) => (bulge ? bulge.size * Math.exp(-(((v - bulge.v) / 15) ** 2) - ((h - bulge.h) / 14) ** 2) : 0);
  const back = (v, h) => dir * (getNetDepth(h) + 1.5 * Math.sin((v - far) / (near - far) * Math.PI) + push(v, h));
  const net = 'rgba(226,234,250,.62)';
  const side = 'rgba(176,190,222,.50)';

  const sideNet = v => {
    for (let h = 0; h <= height; h += 5) thread(at(0, v, h), at(back(v, h), v, h), side);
    for (let k = 0.2; k < 1; k += 0.2) {
      for (let h = 0; h < height; h += 3) thread(at(back(v, h) * k, v, h), at(back(v, h + 3) * k, v, h + 3), side);
    }
  };
  const backNet = () => {
    for (let v = far; v <= near; v += 5) for (let h = 0; h < height; h += 3) thread(at(back(v, h), v, h), at(back(v, h + 3), v, h + 3), net);
    for (let h = 0; h <= height; h += 5) for (let v = far; v < near; v += 4) thread(at(back(v, h), v, h), at(back(v + 4, h), v + 4, h), net);
    for (let v = far; v <= near; v += 5) thread(at(0, v, height), at(back(v, height), v, height), side);
  };
  const bar = (a, b) => {
    const isUpright = a[0] === b[0];
    const steps = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(a[0] + (b[0] - a[0]) * i / steps);
      const y = Math.round(a[1] + (b[1] - a[1]) * i / steps);
      (isUpright
        ? [['#ffffff', -1, 0, 2, 1], ['#d4dcf0', 1, 0, 1, 1], ['#7c88b0', 2, 0, 1, 1]]
        : [['#ffffff', 0, -1, 1, 2], ['#c4cee8', 0, 1, 1, 1], ['#7c88b0', 0, 2, 1, 1]]
      ).forEach(([color, dx, dy, w, h]) => {
        ctx.fillStyle = color;
        ctx.fillRect(x + dx, y + dy, w, h);
      });
    }
  };

  if (layer === 'behind') {
    ctx.fillStyle = 'rgba(8,46,16,.30)';
    for (let v = far; v <= near; v++) {
      const [x, y] = at(0, v, 0);
      ctx.fillRect(dir > 0 ? x + 2 : x - 30, y + 1, 28, 1);
    }
  }
  if (dir > 0) {
    if (layer !== 'behind') return;
    backNet();
    sideNet(far);
    sideNet(near);
    bar(at(0, far, height), at(0, far, 0));
    bar(at(0, far, height), at(0, near, height));
    bar(at(0, near, height), at(0, near, 0));
  } else if (layer === 'behind') {
    sideNet(far);
    bar(at(0, far, height), at(0, far, 0));
  } else {
    backNet();
    sideNet(near);
    bar(at(0, far, height), at(0, near, height));
    bar(at(0, near, height), at(0, near, 0));
  }
}

const goalArt = new Map();
/** Fundo da rede em cada altura, a partir da linha de gol. */
export const getNetDepth = h => GOAL.depth - 22 * (Math.min(h, GOAL.height) / GOAL.height) ** 2;

/** Desenha um gol. `layer`: 'behind', antes dos jogadores, ou 'front', depois de quem está atrás da rede. */
export function drawGoal(ctx, view, side, layer, bulge = null) {
  const key = side + layer + (bulge ? `|${bulge.size}|${bulge.v}|${bulge.h}` : '');
  if (!goalArt.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = GOAL_ART.width;
    canvas.height = GOAL_ART.height;
    paintGoal(canvas.getContext('2d'), side === 'right' ? 1 : -1, layer, bulge);
    // Só as redes paradas ficam guardadas para sempre
    if (goalArt.size > 40) [...goalArt.keys()].filter(name => name.includes('|')).slice(0, 20).forEach(name => goalArt.delete(name));
    goalArt.set(key, canvas);
  }
  const [x, y] = toScreen(view, FIELD[side], GOAL.far);
  ctx.drawImage(goalArt.get(key), x + GOAL_ART.x, y + GOAL_ART.y);
}

/* ==========================================================================
   BOLA
   ========================================================================== */
const BALL_R = 5;
const BALL_SPINS = 16;
const BALL_SPOTS = [[0, 0, 1], [0, 0, -1], [0.94, 0, 0.3], [-0.94, 0, 0.3], [0, 0.94, 0.3], [0, -0.94, 0.3], [0.6, 0.6, -0.5], [-0.6, -0.6, -0.5]];
let ballArt = null;

function getBallArt() {
  ballArt ??= Array.from({ length: BALL_SPINS }, (_, n) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = BALL_R * 2 + 1;
    const ctx = canvas.getContext('2d');
    const cos = Math.cos(n / BALL_SPINS * Math.PI * 2);
    const sin = Math.sin(n / BALL_SPINS * Math.PI * 2);
    for (let j = -BALL_R; j <= BALL_R; j++) {
      for (let i = -BALL_R; i <= BALL_R; i++) {
        const edge = (i * i + j * j) / (BALL_R + 0.35) ** 2;
        if (edge > 1) continue;
        const z = Math.sqrt(1 - edge);
        const a = i / BALL_R;
        const b = j / BALL_R;
        const isSpot = BALL_SPOTS.some(p => (a * cos + z * sin) * p[0] + b * p[1] + (z * cos - a * sin) * p[2] > 0.86);
        const light = -0.55 * a - 0.65 * b + 0.52 * z;
        ctx.fillStyle = isSpot ? (light > 0.4 ? '#4a4a62' : '#20202e')
          : light > 0.72 ? '#ffffff' : light > 0.38 ? '#e0e6f4' : light > 0.05 ? '#a8b2d0' : '#66709a';
        ctx.fillRect(i + BALL_R, j + BALL_R, 1, 1);
      }
    }
    return canvas;
  });
  return ballArt;
}

const BALL_SHADOW = [[-3, 7], [-5, 11], [-6, 13], [-5, 11], [-3, 7]]; // [início, largura] de cada linha

/** Sombra da bola: cai para a direita, como a dos jogadores, e se afasta conforme a altura. Vai antes dos corpos. */
export function drawBallShadow(ctx, view, { u, v, h }) {
  const [x, ground] = toScreen(view, u, v);
  const left = Math.round(x + 5 + h * 0.42);
  const top = Math.round(ground - 2 + h * 0.16);
  ctx.fillStyle = 'rgba(10,58,20,.85)';
  BALL_SHADOW.forEach(([dx, width], row) => ctx.fillRect(left + dx, top + row, width, 1));
}

export function drawFieldBall(ctx, view, { u, v, h, spin }) {
  const [x, ground] = toScreen(view, u, v).map(Math.round);
  const frame = ((Math.round(spin / (Math.PI * 2) * BALL_SPINS) % BALL_SPINS) + BALL_SPINS) % BALL_SPINS;
  ctx.drawImage(getBallArt()[frame], x - BALL_R, Math.round(ground - h) - BALL_R * 2);
}
