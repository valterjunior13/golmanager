/* ==========================================================================
   ESCUDOS EM PIXEL (estilos "Pixel 16-bit" e "Pixel Grosso")
   Rasteriza o escudo procedural em uma grade de células, escolhe a cor que mais
   aparece em cada uma e devolve SVG puro (um path por cor), sem imagem embutida.
   O resultado fica em cache na memória; nada vai para o save.
   Não trata SVG próprio: js/crests.js só chama este módulo para o procedural.
   ========================================================================== */

const INK = '#0f172a';
const LIGHT_RING = '#f8fafc';
const PLATE = '#1b2338';
const STROKE_MARK = '#010203'; // marca o traço do símbolo para tratá-lo como detalhe escuro
const SAMPLES = 8;
const VIEW = { x: 1.5, y: 2.1, w: 37 }; // parte útil do viewBox 40x46
const CACHE_LIMIT = 3000;
const SPRITE_MAX_COLS = 26; // até aqui o símbolo usa o desenho 7x7 feito à mão

const FONT_3X5 = {
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110',
  6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', A: '010101111101101', B: '110101110101110',
  C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101',
  O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111'
};

const FONT_4X6 = {
  0: '011010011001100110010110', 1: '011011100110011001101111', 2: '111000010001011010001111', 3: '111000010110000100011110',
  4: '100110011111000100010001', 5: '111110001110000100011110', 6: '011010001110100110010110', 7: '111100010010010001000100',
  8: '011010010110100110010110', 9: '011010010111000100010110', A: '011010011001111110011001', B: '111010011110100110011110',
  C: '011110001000100010000111', D: '111010011001100110011110', E: '111110001110100010001111', F: '111110001110100010001000',
  G: '011110001011100110010111', H: '100110011111100110011001', I: '111001000100010001001110', J: '001100010001000110010110',
  K: '100110101100101010011001', L: '100010001000100010001111', M: '100111111111100110011001', N: '100111011101101110111001',
  O: '011010011001100110010110', P: '111010011001111010001000', Q: '011010011001100110100101', R: '111010011001111010101001',
  S: '011110000110000100011110', T: '111001000100010001000100', U: '100110011001100110010110', V: '100110011001100101100110',
  W: '100110011001111111111001', X: '100110010110011010011001', Y: '101010101010010001000100', Z: '111100010010010010001111'
};

const FONT_5X7 = {
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111',
  3: '11110000010000101110000010000111110', 4: '10001100011000111111000010000100001', 5: '11111100001000011110000010000111110',
  6: '01110100001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110',
  9: '01110100011000101111000010000101110', A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110',
  C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111',
  F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101110', H: '10001100011000111111100011000110001',
  I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001',
  L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001',
  O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101',
  R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100',
  U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011101110001',
  X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111'
};

// Símbolos 7x7: '#' cor do símbolo, 'o' detalhe escuro, 'a' cor de apoio
const SPRITES = {
  'star': '...#......#...#######.#####...###...##.##..#...#.',
  'star8': '#..#..#.#####..#####.#######.#####..#####.#..#..#',
  'southern-cross': '...#...............#..#.........#............#...',
  'anchor-oars': '#.###.#.##.##...###.....#...#.###.###.#.##.#####.',
  'palmeiral-ring': '.#.#.#.#.....#..###..#.###.#...#...#.....#.#.#.#.',
  'wings': '#.....###...#####.##########.#####...###.....#...',
  'flag-banner': '#ooo####ooo####aaaaaa#aaaaaa#......#......#......',
  'ball': '..###...#####.##ooo###ooooo###ooo##.#o#o#...###..',
  'caravel': '...##....####..#####....#...#######.#####...###..',
  'flame': '...#......##....####..#####..##o##..#ooo#...###..',
  'crown': '#..#..##..#..###.#.################ooooooo#######',
  'maltese': '..###..#..#..###.#.###########.#.###..#..#..###..',
  'diamond-gem': '.#####.#######ooooooo.#o#o#...#o#....###.....#...',
  'twin-bulls': '..aaa....aaa..#.aaa.###...#####.######.####.#.#.#',
  'hurricane': '..####..#....##..##..#.#..#...##..##....#..####..',
  'rooster': '..##....####....###.#..#####.#####...###....#.#..',
  'globe': '..###...#.#.#.#..#..#########..#..#.#.#.#...###..',
  'lion': '.#####.########o###o##########ooo##.##o##...###..',
  'shield-mini': '############################.#####...###.....#...',
  'mountain': '.........#.....###....###.#.#####################',
  'wave': '........##..###..##..........##..###..##.........',
  'whale': '........###..######.##o##########.#.###..#.......',
  'tree': '.#####.#######.#####....#......#......#.....###..',
  'bolt': '....##....##....##....#####....##....##....##....',
  'laurel': '.#...#.#.....###.#.###.###.###.#.##.#...#...###..',
  'oars': '##...#####.###.##.##...###....###...##.##.#.....#',
  'sun': '#..#..#..###...#####.#######.#####...###..#..#..#',
  'torch': '...#.....##.....###..........#####...###.....#...',
  'fortress': '#.#.#.########.#####..#####..##o##..#ooo#..#ooo#.',
  'bull': '#.....##.....########.#####..#o#o#...###....###..',
  'eagle': '#.....###.#.#########.#####...###.....#.....#.#..',
  'anchor': '...#.....#.#.....#....#####.#..#..###.#.##..###..'
};

const FONTS = [
  { w: 5, h: 7, glyphs: FONT_5X7 },
  { w: 4, h: 6, glyphs: FONT_4X6 },
  { w: 3, h: 5, glyphs: FONT_3X5 }
];

const markupCache = new Map();
const shadeCache = new Map();
const silhouetteCache = new Map(); // forma + grade; poucas dezenas de entradas
let surface; // undefined = ainda não testado; null = navegador sem leitura confiável de canvas

/* ==========================================================================
   SUPERFÍCIE DE RASTERIZAÇÃO
   ========================================================================== */

/**
 * Alguns navegadores bloqueiam ou embaralham a leitura do canvas por
 * privacidade. Nesse caso o chamador volta ao escudo vetorial.
 */
function getSurface() {
  if (surface !== undefined) return surface;
  surface = null;
  try {
    if (typeof document === 'undefined' || typeof DOMParser === 'undefined' || typeof Path2D === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.fillStyle = '#25a35b';
    ctx.fillRect(0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] !== 37 || data[i + 1] !== 163 || data[i + 2] !== 91 || data[i + 3] !== 255) return null;
    }
    surface = { canvas, ctx, parser: new DOMParser() };
  } catch (e) {
    surface = null;
  }
  return surface;
}

export function isPixelCrestSupported() {
  return getSurface() !== null;
}

function applyTransform(ctx, transform) {
  for (const m of transform.matchAll(/(\w+)\(([^)]+)\)/g)) {
    const v = m[2].trim().split(/[ ,]+/).map(Number);
    if (m[1] === 'translate') ctx.translate(v[0], v[1] || 0);
    else if (m[1] === 'scale') ctx.scale(v[0], v[1] ?? v[0]);
    else if (m[1] === 'rotate') {
      ctx.translate(v[1] || 0, v[2] || 0);
      ctx.rotate((v[0] * Math.PI) / 180);
      ctx.translate(-(v[1] || 0), -(v[2] || 0));
    }
  }
}

function buildPath(el, num) {
  const p = new Path2D();
  switch (el.tagName) {
    case 'rect': {
      const r = num('rx');
      if (r > 0 && typeof p.roundRect === 'function') p.roundRect(num('x'), num('y'), num('width'), num('height'), r);
      else p.rect(num('x'), num('y'), num('width'), num('height'));
      return p;
    }
    case 'circle':
      p.arc(num('cx'), num('cy'), num('r'), 0, Math.PI * 2);
      return p;
    case 'ellipse':
      p.ellipse(num('cx'), num('cy'), num('rx'), num('ry'), 0, 0, Math.PI * 2);
      return p;
    case 'line':
      p.moveTo(num('x1'), num('y1'));
      p.lineTo(num('x2'), num('y2'));
      return p;
    case 'polygon':
      return new Path2D(`M${el.getAttribute('points')}Z`);
    case 'path':
      return new Path2D(el.getAttribute('d'));
    default:
      return null;
  }
}

/** Desenha no canvas o SVG simples que o motor de escudos gera. */
function drawMarkup({ ctx, parser }, markup, skipOutline = '') {
  const root = parser.parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`, 'image/svg+xml').documentElement;
  const walk = node => {
    for (const el of node.children) {
      const attr = k => el.getAttribute(k);
      const num = k => parseFloat(attr(k)) || 0;
      ctx.save();
      if (attr('transform')) applyTransform(ctx, attr('transform'));
      if (el.tagName === 'g') {
        walk(el);
      } else {
        const p = buildPath(el, num);
        const fill = el.tagName === 'line' ? 'none' : attr('fill') || '#000';
        const stroke = attr('stroke') || 'none';
        if (p && fill !== 'none') {
          ctx.fillStyle = fill;
          ctx.fill(p);
        }
        if (p && stroke !== 'none' && !(stroke === skipOutline && fill !== 'none')) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = num('stroke-width') || 1;
          ctx.lineCap = attr('stroke-linecap') || 'butt';
          ctx.lineJoin = attr('stroke-linejoin') || 'miter';
          ctx.setLineDash(attr('stroke-dasharray') ? attr('stroke-dasharray').split(',').map(Number) : []);
          ctx.stroke(p);
        }
      }
      ctx.restore();
    }
  };
  walk(root);
}

function toHex(r, g, b) {
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Rasteriza e devolve, para cada célula, a cor que mais aparece (ou null). */
function sampleLayer(surf, cols, rows, minCover, drawFn, mask = null) {
  const { canvas, ctx } = surf;
  const W = cols * SAMPLES;
  const H = rows * SAMPLES;
  if (canvas.width < W || canvas.height < H) {
    canvas.width = Math.max(canvas.width, W);
    canvas.height = Math.max(canvas.height, H);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const k = W / VIEW.w;
  ctx.setTransform(k, 0, 0, k, -VIEW.x * k, -VIEW.y * k);
  drawFn(ctx);

  const px = new Uint32Array(ctx.getImageData(0, 0, W, H).data.buffer);
  const out = new Array(cols * rows).fill(null);
  const need = Math.max(1, minCover * SAMPLES * SAMPLES);
  const colors = [];
  const counts = [];
  const names = new Map();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (mask && !mask[y * cols + x]) continue;
      let used = 0;
      let filled = 0;
      let last = -1;
      for (let j = 0; j < SAMPLES; j++) {
        let o = (y * SAMPLES + j) * W + x * SAMPLES;
        for (let i = 0; i < SAMPLES; i++, o++) {
          const v = px[o];
          if (v >>> 24 < 128) continue;
          filled++;
          if (last >= 0 && colors[last] === v) {
            counts[last]++;
            continue;
          }
          let q = 0;
          while (q < used && colors[q] !== v) q++;
          if (q === used) {
            colors[q] = v;
            counts[q] = 0;
            used++;
          }
          counts[q]++;
          last = q;
        }
      }
      if (filled < need) continue;
      let best = 0;
      for (let q = 1; q < used; q++) if (counts[q] > counts[best]) best = q;
      const v = colors[best];
      let name = names.get(v);
      if (!name) {
        name = toHex(v & 255, (v >> 8) & 255, (v >> 16) & 255);
        names.set(v, name);
      }
      out[y * cols + x] = name;
    }
  }
  return out;
}

/* ==========================================================================
   CORES: 5 BITS POR CANAL, COMO NO SUPER NINTENDO
   ========================================================================== */

function snesColor(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const gray = 0.3 * r + 0.59 * g + 0.11 * b;
  const q = v => {
    const vivid = Math.max(0, Math.min(255, gray + (v - gray) * 1.12));
    return Math.round((Math.round((vivid * 31) / 255) * 255) / 31);
  };
  return toHex(q(r), q(g), q(b));
}

function shade(color, amount, kit) {
  const key = `${color}${amount}`;
  let out = shadeCache.get(key);
  if (out) return out;
  const lum = kit.getRelativeLuminance(color);
  if (amount > 0) out = snesColor(kit.mixHex(color, lum < 0.03 ? '#7c8db5' : '#fff6d8', (lum < 0.03 ? 0.42 : 0.38) * amount));
  else if (amount < 0) out = snesColor(kit.mixHex(color, '#140f3a', (lum > 0.7 ? 0.3 : 0.4) * -amount));
  else out = snesColor(color);
  if (shadeCache.size > CACHE_LIMIT) shadeCache.clear();
  shadeCache.set(key, out);
  return out;
}

/* ==========================================================================
   PINTURA DO ESCUDO NA GRADE
   ========================================================================== */

function paintCells(surf, spec, cols, rows) {
  const { cfg, shape, abbr, stars, patternSvg, symbolMarkup, kit } = spec;
  const k = cols / VIEW.w;
  const cellY = u => (u - VIEW.y) * k;
  const cellX = u => (u - VIEW.x) * k;
  const at = (x, y) => y * cols + x;
  const tone = (c, amount = 0) => shade(c, amount, kit);
  const micro = cols < 21;
  const cells = new Array(cols * rows).fill(null);
  const has = (m, x, y) => x >= 0 && y >= 0 && x < cols && y < rows && !!m[at(x, y)];
  const erode = m => m.map((v, i) => {
    const x = i % cols;
    const y = (i / cols) | 0;
    return v && has(m, x - 1, y) && has(m, x + 1, y) && has(m, x, y - 1) && has(m, x, y + 1) ? v : null;
  });

  // 1) Silhueta: a célula de fora é o contorno escuro, a seguinte é a borda do clube
  const maskKey = `${cfg.shape}|${cols}|${rows}`;
  let masks = silhouetteCache.get(maskKey);
  if (!masks) {
    const outline = new Path2D(shape.path);
    const silhouette = sampleLayer(surf, cols, rows, 0.5, ctx => {
      ctx.fillStyle = '#000000';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'miter';
      ctx.setLineDash([]);
      ctx.fill(outline);
      ctx.stroke(outline);
    });
    const body = erode(silhouette);
    masks = { silhouette, body, field: erode(body) };
    silhouetteCache.set(maskKey, masks);
  }
  const { silhouette, field } = masks;
  const body = masks.body.slice(); // a fita da sigla altera esta cópia

  // 2) Campo: padrão do clube em três tons, com luz vindo de cima à esquerda
  const ring = shape.innerRing
    ? `<circle cx="${shape.innerRing.cx}" cy="${shape.innerRing.cy}" r="${shape.innerRing.r}" fill="none" stroke="${cfg.borderColor}" stroke-width="${Math.max(1.35, 1.1 / k)}" />`
    : '';
  const pattern = sampleLayer(surf, cols, rows, 0, () => drawMarkup(surf, patternSvg + ring), field);
  const midX = (cols - 1) / 2;
  const midY = cellY(26);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = at(x, y);
      if (!silhouette[i]) continue;
      if (!body[i]) {
        cells[i] = INK;
      } else if (!field[i]) {
        const upperLeft = !has(body, x - 1, y) || !has(body, x, y - 1);
        const lowerRight = !has(body, x + 1, y) || !has(body, x, y + 1);
        const isLitCorner = y < midY && x < midX;
        if (lowerRight && !(upperLeft && isLitCorner)) cells[i] = tone(cfg.borderColor, -1);
        else cells[i] = tone(cfg.borderColor, y < midY && x <= midX ? 1 : 0);
      } else {
        const color = pattern[i] || cfg.c1;
        const light = ((x - midX) / cols) * 1.05 + (y - midY) / rows;
        const dither = cols >= 26 && (x + y) % 2 ? 0.05 : 0;
        const underBorder = !has(field, x, y - 1);
        if (light + dither > 0.27) cells[i] = tone(color, -0.75);
        else if (light - dither < -0.3) cells[i] = tone(color, 0.6);
        else cells[i] = tone(color, underBorder ? -0.75 : 0);
      }
    }
  }

  const put = (x, y, c) => {
    if (has(field, x, y)) cells[at(x, y)] = c;
  };
  const rowWidth = (m, y) => {
    let n = 0;
    for (let x = 0; x < cols; x++) if (has(m, x, y)) n++;
    return n;
  };
  const textWidth = font => abbr.length * (font.w + 1) - 1;
  const pickFont = room => FONTS.find(f => textWidth(f) <= room) || FONTS[2];
  const letterCells = (font, x0, y0, slope = 0) => {
    const list = [];
    for (let n = 0; n < abbr.length; n++) {
      const glyph = font.glyphs[abbr[n]] || '';
      const dy = Math.round((n - (abbr.length - 1) / 2) * (font.w + 1) * slope);
      for (let q = 0; q < glyph.length; q++) {
        if (glyph[q] === '1') list.push([x0 + n * (font.w + 1) + (q % font.w), y0 + dy + ((q / font.w) | 0)]);
      }
    }
    return list;
  };
  const textLeft = (font, center = cols / 2) => Math.round(center - textWidth(font) / 2 - 0.01);
  const drawText = (list, color, ringColor = '') => {
    const paint = (x, y, c) => {
      if (has(body, x, y)) cells[at(x, y)] = c;
    };
    if (ringColor) {
      for (const [x, y] of list) {
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) paint(x + dx, y + dy, ringColor);
      }
    }
    for (const [x, y] of list) paint(x, y, color);
  };

  // Faixa da sigla. Se a sigla não couber na forma, vira uma fita que passa da borda.
  const drawPlate = (y0, font, bg, color) => {
    const y1 = y0 + font.h + 1;
    for (let y = y0; y <= y1; y++) {
      for (let x = 0; x < cols; x++) put(x, y, y === y0 ? tone(bg, 0.7) : y === y1 ? tone(bg, -1) : bg);
    }
    const left = textLeft(font);
    const right = left + textWidth(font) - 1;
    let fits = true;
    for (let y = y0 + 1; y < y1; y++) if (!has(field, left, y) || !has(field, right, y)) fits = false;
    if (!fits) {
      for (let y = y0; y <= y1; y++) {
        for (let x = Math.max(0, left - 1); x <= Math.min(cols - 1, right + 1); x++) {
          if (y < 0 || y >= rows) continue;
          cells[at(x, y)] = x < left || x > right ? INK : bg;
          body[at(x, y)] = INK;
        }
      }
    }
    drawText(letterCells(font, left, y0 + 1), color);
    return y1;
  };

  const drawSymbol = (centerX, centerY, scale) => {
    if (cfg.symbol === 'none') return;
    const color = cfg.symbolColor;
    const ringColor = kit.getContrastRatio(color, INK) >= 3.2 ? INK : LIGHT_RING;
    let layer;
    if (cols < SPRITE_MAX_COLS && SPRITES[cfg.symbol]) {
      layer = new Array(cols * rows).fill(null);
      const x0 = Math.round(centerX - 3.5 - 0.01);
      const y0 = Math.round(centerY - 3.5);
      const inks = { '#': color, a: cfg.c3, o: STROKE_MARK };
      [...SPRITES[cfg.symbol]].forEach((c, q) => {
        const x = x0 + (q % 7);
        const y = y0 + ((q / 7) | 0);
        if (c !== '.' && x >= 0 && x < cols && y >= 0 && y < rows) layer[at(x, y)] = inks[c];
      });
    } else {
      const ux = centerX / k + VIEW.x;
      const uy = centerY / k + VIEW.y;
      layer = sampleLayer(surf, cols, rows, 0.42, () =>
        drawMarkup(surf, `<g transform="translate(${ux},${uy}) scale(${scale})">${symbolMarkup(STROKE_MARK)}</g>`, cols < 30 ? STROKE_MARK : '')
      );
    }
    const solid = (x, y) => has(layer, x, y) && layer[at(x, y)] !== STROKE_MARK;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const c = layer[at(x, y)];
        if (!c) {
          if (has(layer, x - 1, y) || has(layer, x + 1, y) || has(layer, x, y - 1) || has(layer, x, y + 1)) put(x, y, ringColor);
        } else if (c === STROKE_MARK) {
          put(x, y, ringColor);
        } else {
          put(x, y, tone(c, !solid(x, y - 1) ? 0.8 : !solid(x, y + 1) ? -0.8 : 0));
        }
      }
    }
  };

  // 3) Sigla e símbolo, por layout
  const isNarrowTop = ['diamond', 'hexagon', 'oval'].includes(cfg.shape);
  const minText = abbr.length * 4 - 1;
  const firstTextRow = () => {
    for (let y = 0; y < rows * 0.45; y++) {
      if (rowWidth(body, y) >= minText && rowWidth(field, y + 1) >= minText - 2 && rowWidth(field, y + 2) >= minText - 2) return y;
    }
    return -1;
  };
  const isHeader = cfg.textMode === 'top' || cfg.textMode === 'top-clean';
  let headerRow = isHeader && !(cfg.shape === 'diamond' && cols < 26) ? firstTextRow() : -1;
  if (headerRow >= 0 && cfg.shape === 'diamond') headerRow += 1;
  const bottomY = cellY(43);
  const drawCenterPlate = (withSymbol, bg, color) => {
    const target = cfg.shape === 'diamond' ? (withSymbol ? 23.4 : 26) : withSymbol ? 20.6 : cfg.shape === 'pentagon' ? 22 : 25;
    const mid = Math.round(cellY(target));
    const font = pickFont(rowWidth(field, mid) - 2);
    const y1 = drawPlate(mid - Math.floor(font.h / 2) - 1, font, bg, color);
    if (withSymbol) drawSymbol(cols / 2, (y1 + 1 + bottomY) / 2, 0.8);
  };

  if (isHeader && headerRow < 0) {
    // Forma estreita demais para o cabeçalho neste tamanho: sigla em fita central
    const bg = cfg.textMode === 'top' ? tone(cfg.c3) : PLATE;
    drawCenterPlate(false, bg, kit.getBestTextColor(bg));
  } else if (isHeader) {
    const font = pickFont(rowWidth(field, headerRow + 2) - (cols > 24 ? 2 : 0));
    const lineY = headerRow + font.h + 2;
    let color;
    if (cfg.textMode === 'top') {
      for (let y = 0; y < lineY; y++) {
        for (let x = 0; x < cols; x++) put(x, y, tone(cfg.c3, y === headerRow && cols > 24 ? 0.6 : 0));
      }
      for (let x = 0; x < cols; x++) put(x, lineY, tone(cfg.borderColor, -1));
      color = kit.getBestTextColor(cfg.c3);
      drawText(letterCells(font, textLeft(font), headerRow + 1), color);
    } else {
      const bg = cfg.pat === 'angled-four' ? cfg.c3 : cfg.c1;
      color = kit.getContrastRatio(cfg.symbolColor, bg) >= 3 ? cfg.symbolColor : kit.getBestTextColor(bg);
      const ringColor = kit.getContrastRatio(color, INK) >= 3.2 ? INK : LIGHT_RING;
      drawText(letterCells(font, textLeft(font), headerRow + 1), color, ringColor);
    }
    drawSymbol(cols / 2, (lineY + 1 + cellY(isNarrowTop ? 42 : 41.5)) / 2, micro ? 0.86 : 0.98);
  } else if (cfg.textMode === 'bottom') {
    const font = pickFont(rowWidth(field, Math.round(cellY(34))) - 1);
    const y0 = Math.min(Math.round(cellY(cfg.shape === 'diamond' ? 27 : 30)), rows - font.h - 4);
    drawPlate(y0, font, PLATE, '#ffffff');
    drawSymbol(cols / 2, (cellY(cfg.shape === 'diamond' ? 12 : 10) + y0) / 2, 0.86);
  } else if (cfg.textMode === 'canton') {
    const bg = cfg.pat === 'angled-four' ? cfg.c3 : cfg.c1;
    const color = kit.getContrastRatio(cfg.symbolColor, bg) >= 3 ? cfg.symbolColor : kit.getBestTextColor(bg);
    const ringColor = kit.getContrastRatio(color, INK) >= 3.2 ? INK : LIGHT_RING;
    const font = pickFont(cols * 0.46);
    if (!micro) drawSymbol(cellX(26.5), cellY(31.5), 0.7);
    const row = Math.round(cellY(isNarrowTop ? 20 : 12.4));
    let left = 0;
    while (left < cols && !(has(field, left, row) && has(field, left, row + font.h - 1))) left++;
    drawText(letterCells(font, Math.max(0, Math.min(left + (micro ? 0 : 1), cols - textWidth(font) - 1)), row), color, ringColor);
  } else if (cfg.textMode === 'diagonal') {
    const isOverStripes = cfg.pat === 'sash-over-stripes';
    const isRev = cfg.pat === 'sash-rev' || cfg.pat === 'sash-rev-multi';
    const bandBg = isOverStripes ? cfg.c3 : cfg.c2;
    const color = kit.getContrastRatio(cfg.symbolColor, bandBg) >= 3 ? cfg.symbolColor : kit.getBestTextColor(bandBg);
    const ringColor = kit.getContrastRatio(color, INK) >= 3.2 ? INK : LIGHT_RING;
    const font = pickFont(cols * 0.62);
    if (!micro) drawSymbol(cellX(isRev ? 27.8 : 12.2), cellY(16.5), 0.54);
    const slope = isOverStripes ? -0.55 : isRev ? 0.75 : -0.75;
    drawText(letterCells(font, textLeft(font), Math.round(cellY(isOverStripes ? 24.4 : 25.5) - font.h / 2), slope), color, ringColor);
  } else if (cfg.textMode === 'monogram' || (cfg.textMode === 'clean' && cfg.symbol === 'none')) {
    const color = cfg.textMode === 'monogram' ? cfg.symbolColor : kit.getBestTextColor(cfg.c1);
    const ringColor = kit.getContrastRatio(color, INK) >= 3.2 ? INK : LIGHT_RING;
    const withSymbol = cfg.symbol !== 'none' && !micro;
    const mid = cellY(withSymbol ? 30 : 25.5);
    const font = pickFont(rowWidth(field, Math.round(mid)) - 1);
    if (withSymbol) drawSymbol(cols / 2, cellY(16.5), 0.55);
    drawText(letterCells(font, textLeft(font), Math.round(mid - font.h / 2)), color, ringColor);
  } else if (cfg.textMode === 'clean') {
    drawSymbol(cols / 2, cellY(26.2), 1.25);
  } else {
    drawCenterPlate(cfg.symbol !== 'none' && !micro, PLATE, '#ffffff');
  }

  // 4) Estrelas de título, separadas por uma célula
  if (stars > 0) {
    const size = cols < 30 ? 2 : 3;
    const x0 = Math.round((cols - (stars * (size + 1) - 1)) / 2);
    let top = 0;
    while (top < rows && rowWidth(silhouette, top) === 0) top++;
    const y0 = Math.max(0, top - size);
    for (let y = y0 - 1; y <= y0 + size; y++) {
      for (let x = x0 - 1; x <= x0 + stars * (size + 1) - 1; x++) {
        if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
        const inStar = y >= y0 && y < y0 + size && x >= x0 && (x - x0) % (size + 1) < size;
        cells[at(x, y)] = inStar ? (y === y0 ? '#fef08a' : '#facc15') : '#78350f';
      }
    }
  }
  return cells;
}

/** Junta células vizinhas da mesma cor em um único path por cor. */
function cellsToPaths(cells, cols, rows) {
  const byColor = new Map();
  const done = new Uint8Array(cells.length);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const c = cells[i];
      if (!c || done[i]) continue;
      let w = 1;
      while (x + w < cols && cells[i + w] === c && !done[i + w]) w++;
      let h = 1;
      grow: while (y + h < rows) {
        for (let q = 0; q < w; q++) {
          const j = i + h * cols + q;
          if (cells[j] !== c || done[j]) break grow;
        }
        h++;
      }
      for (let a = 0; a < h; a++) done.fill(1, i + a * cols, i + a * cols + w);
      byColor.set(c, `${byColor.get(c) || ''}M${x} ${y}h${w}v${h}h-${w}z`);
    }
  }
  let html = '';
  byColor.forEach((d, c) => {
    html += `<path fill="${c}" d="${d}"/>`;
  });
  return html;
}

/* ==========================================================================
   API
   ========================================================================== */

/** Lado do pixel, sempre inteiro para a grade não borrar. */
export function getCrestPixelSize(size, isCoarse) {
  if (size <= 30) return 1;
  if (isCoarse && size >= 52) return size >= 100 ? 4 : 3;
  return size >= 100 ? 3 : 2;
}

/**
 * Devolve o SVG do escudo em pixels, ou '' quando o navegador não permite
 * (o chamador usa então o escudo vetorial).
 */
export function renderPixelCrest(spec) {
  const surf = getSurface();
  if (!surf) return '';
  const { size, height, isCoarse } = spec;
  const px = getCrestPixelSize(size, isCoarse);
  const cols = Math.floor(size / px);
  const rows = Math.floor(height / px);
  const c = spec.cfg;
  const key = [cols, rows, spec.abbr, spec.stars, c.shape, c.c1, c.c2, c.c3, c.pat, c.symbol, c.symbolColor, c.textMode, c.borderColor].join('|');
  let markup = markupCache.get(key);
  if (!markup) {
    try {
      markup = cellsToPaths(paintCells(surf, spec, cols, rows), cols, rows);
    } catch (e) {
      console.warn('[Escudos] Falha no estilo pixel; usando o vetorial.', e);
      return '';
    }
    if (markupCache.size >= CACHE_LIMIT) markupCache.delete(markupCache.keys().next().value);
    markupCache.set(key, markup);
  }
  const x = -Math.floor((size - cols * px) / 2) / px || 0;
  const cls = px > 1 ? 'gm-crest gm-crest--pixel gm-crest--pixel-lg' : 'gm-crest gm-crest--pixel';
  return `<svg class="${cls}" width="${size}" height="${height}" viewBox="${x} 0 ${size / px} ${height / px}" shape-rendering="crispEdges" style="flex-shrink:0; display:inline-block; vertical-align:middle;">${markup}</svg>`;
}
