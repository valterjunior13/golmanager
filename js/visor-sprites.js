/* ==========================================================================
   VISOR PIXEL-ART: JOGADORES EM FOLHAS PRONTAS (Sprint 18.1)
   img/visor/jogadores.png guarda, em cada pixel, a peça e o tom, e não a cor. O uniforme do save
   entra aqui, na hora: estampa, mangas, gola, calção e meias. Cada desenho é pintado só na primeira vez.
   ========================================================================== */

import { hexToRgb } from './crests.js';

const SHEET_URL = 'img/visor/jogadores';
const NUMBER_FONT = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111'
};
/** Avanço de um ciclo de corrida, em pixels, e a parte dele em cada ritmo. A folha tem de trazer os mesmos números. */
export const STRIDE = 75.7;
export const PACES = { walk: 0.45, jog: 0.72, run: 1 };

const toRgb = hex => {
  const { r, g, b } = hexToRgb(hex);
  return [r, g, b];
};
export const ramp = (...hexes) => hexes.map(toRgb);
export const SKINS = [
  ramp('#5c2c20', '#94503a', '#c67e54', '#e8a878', '#fcd4a8'),
  ramp('#2a1410', '#4e2a1c', '#74452c', '#985f3e', '#bc8258'),
  ramp('#40201a', '#743e28', '#a4633c', '#c88654', '#e4ae7c')
];
const HAIRS = [
  ramp('#100c12', '#1e161a', '#30242a', '#483a3e', '#66565a'),
  ramp('#5a3008', '#8c5410', '#bc7c1c', '#dca438', '#f4cc6c'),
  ramp('#24100a', '#401e10', '#643018', '#864824', '#a86638')
];
const BOOTS = ramp('#0c0c14', '#181822', '#2c2c3c', '#565670', '#b0b0c8');
/** Pele e cabelo de cada aparência. O elenco de 11 se reveza entre elas. */
const LOOKS = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 2]];

const mix = (a, b, t) => a.map((value, i) => Math.round(value + (b[i] - value) * t));

/** Cinco tons, do escuro ao claro, a partir da cor do uniforme: sombra puxada para o azul, luz para o creme. */
export function getColorRamp(hex) {
  const base = toRgb(hex);
  const lum = (0.299 * base[0] + 0.587 * base[1] + 0.114 * base[2]) / 255;
  const night = [16, 14, 62];
  const sun = [255, 244, 214];
  if (lum > 0.82) return [mix(base, [40, 52, 112], 0.8), mix(base, [70, 84, 140], 0.6), mix(base, [110, 126, 176], 0.38), mix(base, [170, 184, 220], 0.22), base];
  if (lum < 0.16) return [mix(base, [4, 4, 12], 0.6), mix(base, [10, 10, 24], 0.25), mix(base, [90, 94, 130], 0.14), mix(base, [120, 124, 164], 0.32), mix(base, [160, 164, 204], 0.55)];
  return [mix(base, night, 0.68), mix(base, night, 0.38), mix(base, night, 0.1), mix(base, sun, 0.16), mix(base, sun, 0.46)];
}

/** Cores de cada peça para um uniforme do visor (`buildSprite`) e uma aparência. */
function buildPalette(sprite, look, isKeeper) {
  if (!sprite.kit) return { parts: sprite.parts, print: [] };
  const { kit, sleeves, socks } = sprite;
  const [skin, hair] = LOOKS[look % LOOKS.length];
  const shirt = kit.c.map(getColorRamp);
  const sleeveRamps = sleeves.map(getColorRamp);
  const shorts = getColorRamp(kit.sh[0]);
  const band = kit.c[1] || kit.col || kit.sh[0];
  return {
    parts: {
      skin: SKINS[skin], hair: HAIRS[hair], eye: HAIRS[0], boot: BOOTS,
      // De frente, o braço direito do jogador fica à esquerda de quem olha
      sleeveR: sleeveRamps[0], sleeveL: sleeveRamps[1],
      collar: kit.col ? getColorRamp(kit.col) : shirt[0],
      shorts, stripe: kit.sh[1] ? getColorRamp(kit.sh[1]) : shorts,
      sock: getColorRamp(socks), band: getColorRamp(isKeeper ? kit.sh[0] : band),
      arm: isKeeper ? shirt[0] : SKINS[skin], hand: isKeeper ? getColorRamp('#f8fafc') : SKINS[skin],
      ...sprite.parts // pessoas das cabines e do intervalo trazem cores próprias
    },
    // Estampa da camisa: 12 x 10 pontos, os mesmos do desenho antigo do visor
    print: buildPrint(sprite, kit, shirt)
  };
}

function buildPrint({ runs }, kit, shirt) {
  const print = new Array(120);
  for (const run of runs) {
    for (let i = 0; i < run.w; i++) print[run.y * 12 + 11 - run.x - i] = shirt[kit.c.indexOf(run.hex)];
  }
  return print;
}

/** Lê uma folha. Devolve null se a imagem ou a descrição não chegar. */
async function readSheet(url) {
  const [response, image] = await Promise.all([
    fetch(`${url}.json`),
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Folha não carregada: ${url}.png`));
      img.src = `${url}.png`;
    })
  ]);
  if (!response.ok) throw new Error(`Folha não carregada: ${url}.json`);
  const info = await response.json();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, image.width, image.height);
  // Os valores são espaçados na folha: navegador que altera a leitura do canvas em 1 ponto não troca peça nem cor
  const ink = new Uint8Array(data.length / 4);
  const spot = new Uint8Array(data.length / 4);
  for (let i = 0; i < ink.length; i++) {
    ink[i] = Math.round(data[i * 4] / 3);
    spot[i] = Math.min(9, Math.floor(data[i * 4 + 2] / 24)) * 12 + Math.min(11, Math.floor(data[i * 4 + 1] / 20));
  }
  const cellW = Math.max(...info.frames.map(frame => frame[2]));
  const cellH = Math.max(...info.frames.map(frame => frame[3]));
  return { ...info, width: image.width, height: image.height, cellW, cellH, ink, spot };
}

/** Uma partida usa quatro uniformes: dois times e dois goleiros. */
const MAX_OUTFITS = 6;

/** Uma folha de desenhos, com o que é preciso para usá-la. Cada câmera do visor tem a sua. */
function createSpriteBook(url) {
  let sheet = null;
  let loading = null;
  let hasFailed = false;

  /** Começa a baixar a folha. Pode ser chamada quantas vezes for: só baixa uma. */
  function load() {
    loading ??= readSheet(url).then(result => { sheet = result; return result; }).catch(error => {
      console.warn('Visor sem jogadores:', error);
      loading = null;
      hasFailed = true;
      return null;
    });
    return loading;
  }
  const getSheet = () => sheet;

  /**
   * Pintor de um uniforme com uma aparência. Os desenhos ficam em páginas pequenas, uma por pose, com as 16 direções:
   * pintar numa folha grande já em uso faz o navegador copiá-la inteira e trava o quadro.
   */
  function createPainter(sprite, look, isKeeper) {
    const { parts, print } = buildPalette(sprite, look, isKeeper);
    const colors = sheet.parts.map(name => parts[name]);
    const shirtPart = sheet.parts.indexOf('shirt');
    const pages = [];
    const done = new Uint8Array(sheet.frames.length);

    function paint(ctx, index) {
      const [x, y, w, h] = sheet.frames[index];
      const image = ctx.createImageData(w, h);
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          const from = (y + j) * sheet.width + x + i;
          const value = sheet.ink[from] - 1;
          if (value < 0) continue;
          const part = Math.floor(value / 5);
          const color = (part === shirtPart ? print[sheet.spot[from]] : colors[part])[value % 5];
          const to = (j * w + i) * 4;
          image.data[to] = color[0];
          image.data[to + 1] = color[1];
          image.data[to + 2] = color[2];
          image.data[to + 3] = 255;
        }
      }
      ctx.putImageData(image, (index % sheet.dirs) * sheet.cellW, 0);
    }

    /** Página com o desenho pedido; ele está na coluna da sua direção. */
    return index => {
      const page = Math.floor(index / sheet.dirs);
      if (!pages[page]) {
        pages[page] = document.createElement('canvas');
        pages[page].width = sheet.cellW * sheet.dirs;
        pages[page].height = sheet.cellH;
      }
      if (!done[index]) {
        done[index] = 1;
        paint(pages[page].getContext('2d'), index);
      }
      return pages[page];
    };
  }

  const painters = new Map(); // uniforme → pintores por aparência
  let shadows = null;

  function getPainter(sprite, look, isKeeper) {
    sprite.key ??= JSON.stringify(sprite.kit) + sprite.socks;
    if (!painters.has(sprite.key)) {
      // Os uniformes da partida anterior saem da memória
      if (painters.size >= MAX_OUTFITS) painters.delete(painters.keys().next().value);
      painters.set(sprite.key, []);
    }
    const list = painters.get(sprite.key);
    return (list[look] ??= createPainter(sprite, look, isKeeper));
  }

  function getShadows() {
    if (shadows) return shadows;
    shadows = document.createElement('canvas');
    shadows.width = sheet.width;
    shadows.height = sheet.height;
    const ctx = shadows.getContext('2d');
    const image = ctx.createImageData(sheet.width, sheet.height);
    const top = Math.min(...sheet.frames.map(frame => frame[7]));
    for (let i = top * sheet.width; i < sheet.ink.length; i++) if (sheet.ink[i] === 80) image.data.set([10, 58, 20, 215], i * 4);
    ctx.putImageData(image, 0, 0);
    return shadows;
  }

  /** Índice do desenho: `anim` é o movimento, `phase` vai de 0 a 1 e `yaw` é a direção (0 = direita da tela). */
  function getFrameIndex(anim, phase, yaw) {
    const { at, len, turns } = sheet.anims[anim];
    const step = ((Math.floor(phase * len) % len) + len) % len;
    const turn = ((Math.round(yaw / (Math.PI * 2) * sheet.dirs) % sheet.dirs) + sheet.dirs) % sheet.dirs;
    if (!turns) return at + step * sheet.dirs + turn;
    // Movimento desenhado só em algumas direções: vale a mais próxima
    const gap = other => Math.min(Math.abs(other - turn), sheet.dirs - Math.abs(other - turn));
    let nearest = 0;
    for (let i = 1; i < turns.length; i++) if (gap(turns[i]) < gap(turns[nearest])) nearest = i;
    return at + step * turns.length + nearest;
  }

  /** Reserva a folha de um uniforme antes de ele entrar em campo. */
  const prepareOutfit = ({ sprite, look, isKeeper }) => getPainter(sprite, look, isKeeper);
  /** Prepara a folha de sombras, comum a todos. */
  const prepareShadows = () => getShadows();

  function drawShadow(ctx, index, x, y) {
    const frame = sheet.frames[index];
    ctx.drawImage(getShadows(), frame[6], frame[7], frame[8], frame[9], x + frame[10], y + frame[11], frame[8], frame[9]);
  }

  /** Desenha o corpo. `actor` traz sprite, look, number e isKeeper. */
  function drawBody(ctx, index, x, y, { sprite, look, number, numberColor, isKeeper }) {
    const page = getPainter(sprite, look, isKeeper)(index);
    const [, , w, h, dx, dy, , , , , , , nx, ny] = sheet.frames[index];
    ctx.drawImage(page, (index % sheet.dirs) * sheet.cellW, 0, w, h, x + dx, y + dy, w, h);
    if (nx === undefined || !number || isKeeper) return;
    ctx.fillStyle = numberColor;
    const digits = String(number);
    const size = sheet.digit ?? 1;
    [...digits].forEach((digit, n) => {
      const left = x + nx + 1 - size + (n * 4 - (digits.length - 1) * 2) * size;
      [...NUMBER_FONT[digit]].forEach((dot, i) => {
        if (dot === '1') ctx.fillRect(left + (i % 3) * size, y + ny + Math.floor(i / 3) * size, size, size);
      });
    });
  }

  return { load, getSheet, hasFailed: () => hasFailed, getFrameIndex, prepareOutfit, prepareShadows, drawShadow, drawBody };
}

/** Jogadores em campo, na câmera inclinada. */
const fieldBook = createSpriteBook(SHEET_URL);
export const { getSheet, getFrameIndex, prepareOutfit, prepareShadows, drawShadow, drawBody } = fieldBook;
/** Batedor e goleiro, na câmera atrás do batedor. */
export const penaltyBook = createSpriteBook('img/visor/penaltis');
/** Elenco campeão, de frente. Só é baixada na festa do título. */
export const championBook = createSpriteBook('img/visor/campeoes');
/** Pessoas de meio corpo das cabines e do intervalo. */
export const peopleBook = createSpriteBook('img/visor/pessoas');

/** Pessoas de meio corpo, com a quantidade de direções de cada uma, e os braços da frente. */
const PEOPLE = { narrator: 2, pundit: 2, jose: 3, announcer: 2, reporter: 1, player: 1, fan: 1, veteran: 1, neighbor: 1 };
const PEOPLE_PARTS = [
  ...Object.entries(PEOPLE).flatMap(([id, turns]) => Array.from({ length: turns }, (_, n) => [`${id}Body${n}`, `${id}Face${n}`]).flat()),
  'reporterArm', 'joseArm', 'joseCheer', 'announcerArm', 'fanArm', 'veteranArm'
];

/** Começa a baixar as folhas do visor. Pode ser chamada quantas vezes for. */
export function loadSprites() {
  [penaltyBook, peopleBook, championBook].forEach(book => book.load());
  return fieldBook.load();
}

/** O que há de errado com as folhas, para o diagnóstico. Lista vazia enquanto elas não chegam. */
export function findSheetProblems() {
  const sheet = getSheet();
  if (!sheet) return fieldBook.hasFailed() ? ['As folhas de jogadores não carregaram.'] : [];
  const problems = [];
  const { frames, anims, dirs, stride, strides } = sheet;
  for (const [name, { at, len, turns }] of Object.entries(anims)) {
    if (at + len * (turns?.length ?? dirs) > frames.length) problems.push(`O movimento ${name} está incompleto.`);
  }
  if (['walk', 'jog', 'run', 'kick', 'stand', 'ready', 'head', 'diveL', 'diveR', 'reach', 'spill', 'bend', 'lament', 'slide', 'cheer', 'hail', 'catch', 'block', 'riseL', 'riseR',
    'signal', 'card', 'whistle', 'hips', 'fist', 'knees', 'leap', 'dance', 'volley', 'dive', 'bike', 'complain', 'shield', 'hurt', 'lie', 'carry', 'tend', 'advantage', 'stretcher'].some(name => !anims[name])) problems.push('Falta um movimento nas folhas.');
  if (frames.some(([x, y, w, h, , , sx, sy, sw, sh]) => w < 8 || h < 6 || x + w > sheet.width || y + h > sheet.height || sx + sw > sheet.width || sy + sh > sheet.height)) {
    problems.push('Há desenho fora da folha.');
  }
  const penalties = penaltyBook.getSheet();
  if (penaltyBook.hasFailed()) problems.push('A folha dos pênaltis não carregou.');
  if (penalties && ['hips', 'run', 'kick', 'hail', 'fall', 'ready', 'diveL', 'diveR', 'catch', 'reach', 'fistL', 'fistR', 'lament']
    .some(name => !penalties.anims[name] || penalties.anims[name].at + penalties.anims[name].len > penalties.frames.length)) {
    problems.push('Falta um movimento na folha dos pênaltis.');
  }
  const champions = championBook.getSheet();
  const people = peopleBook.getSheet();
  if (championBook.hasFailed()) problems.push('A folha da festa do título não carregou.');
  if (peopleBook.hasFailed()) problems.push('A folha das cabines e do intervalo não carregou.');
  const isMissing = (book, names) => book && names.some(name => !book.anims[name] || book.anims[name].at + book.anims[name].len * book.anims[name].turns.length > book.frames.length);
  if (isMissing(champions, ['raise', 'shake', 'wait', 'jump', 'fist', 'hug'])) problems.push('Falta um movimento na folha da festa do título.');
  if (isMissing(people, PEOPLE_PARTS)) problems.push('Falta uma pessoa na folha das cabines e do intervalo.');
  if ([sheet, penalties, champions, people].some(book => book?.ink.some(value => value > book.parts.length * 5 && value !== 80))) problems.push('Há pixel sem peça definida.');
  if (stride !== STRIDE || Object.values(PACES).some((pace, i) => pace !== strides[i])) problems.push('O passo das folhas não bate com o da corrida.');
  return problems;
}
