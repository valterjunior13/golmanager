/* ==========================================================================
   VISOR: TELA DA SUPER TRANSMISSÃO (Sprint 21.2)
   Placar, replay com o escudo do jogo, cartela do autor do gol, números da partida e luz do estádio.
   Em unidades da cena, 256 x 128, como os letreiros de js/visor-banners.js.
   ========================================================================== */

import { renderBrandEmblemSvg } from './brand.js';
import { cleanAscii, drawSmallCrest, LOGICAL_H, LOGICAL_W, PIXEL_SCALE } from './visor-draw.js';
import { VIEW_H } from './visor-ground.js';

const INK = '#0a1024';
const GOLD = '#facc15';
const WHITE = '#f8fafc';
const FONT = '"Press Start 2P", "Courier New", monospace';

/** Pede a letra do placar. O canvas não espera por ela: até chegar, vale a comum. */
export const loadSuperFont = () => document.fonts?.load(`8px ${FONT}`, 'Aé0').catch(() => null);

/** Sem acentos, como os outros letreiros: nesta letra, a maiúscula acentuada sai do tamanho de uma minúscula. */
function write(ctx, text, x, y, color, size, { align = 'center', maxWidth } = {}) {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(cleanAscii(text), x, y, maxWidth);
}
const box = (ctx, x, y, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

/* ==========================================================================
   LUZ DO ESTÁDIO
   ========================================================================== */
let light = null;
/** Cantos mais escuros e um clarão dos refletores no alto. Pronta uma vez só. */
function getStadiumLight(density) {
  const width = LOGICAL_W * PIXEL_SCALE * density;
  if (light?.width === width) return light;
  light = document.createElement('canvas');
  light.width = width;
  light.height = VIEW_H * density;
  const { height } = light;
  const ctx = light.getContext('2d');
  const paint = (x, y, inner, outer, from, to) => {
    const glow = ctx.createRadialGradient(x, y, inner, x, y, outer);
    glow.addColorStop(0, from);
    glow.addColorStop(1, to);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  };
  paint(width / 2, height * 0.48, height * 0.42, height * 1.12, 'rgba(4,8,30,0)', 'rgba(4,8,30,.34)');
  for (const at of [0.12, 0.88]) paint(width * at, height * -0.16, 0, height * 0.7, 'rgba(255,246,214,.10)', 'rgba(255,246,214,0)');
  return light;
}
/** Por cima do campo e por baixo dos letreiros. Em pixels do visor. */
export function drawStadiumLight(ctx) {
  ctx.drawImage(getStadiumLight(ctx.canvas.height / VIEW_H), 0, 0, LOGICAL_W * PIXEL_SCALE, VIEW_H);
}

/* ==========================================================================
   PLACAR
   ========================================================================== */
const SCORE = { x: 6, y: 5, w: 130, h: 15 };

/** Placar com escudos e as cores dos clubes. `isFrozen`: tempo parado, durante um replay. */
export function drawSuperScore(ctx, { home, away }, { minute, hg, ag }, isFrozen = false) {
  const { x, y, w, h } = SCORE;
  box(ctx, x + 1, y + 1, w, h + 2, 'rgba(2,6,20,.35)');
  box(ctx, x, y, w, h, INK);
  [[home, x, 41], [away, x + 66, 40]].forEach(([{ shirt, trim }, left, width]) => {
    box(ctx, left, y + h, width * 0.7, 2, shirt);
    box(ctx, left + width * 0.7, y + h, width * 0.3, 2, trim);
  });
  drawSmallCrest(ctx, x + 8, y + 1.5, home, 2);
  write(ctx, home.abbr, x + 27, y + 8.4, WHITE, 7, { maxWidth: 26 });
  box(ctx, x + 41, y, 25, h + 2, WHITE);
  write(ctx, `${hg}-${ag}`, x + 53.6, y + 9, INK, 7, { maxWidth: 23 });
  write(ctx, away.abbr, x + 79, y + 8.4, WHITE, 7, { maxWidth: 26 });
  drawSmallCrest(ctx, x + 98, y + 1.5, away, 2);
  box(ctx, x + 106, y, 24, h + 2, isFrozen ? '#475069' : GOLD);
  write(ctx, `${minute}'`, x + 118.5, y + 9, isFrozen ? WHITE : INK, 7, { maxWidth: 22 });
}

/* ==========================================================================
   REPLAY
   ========================================================================== */
let emblem = null;
/** Escudo do GolManager, o mesmo do topo do jogo. Null até o navegador montá-lo. */
function getEmblem() {
  if (!emblem) {
    emblem = new Image();
    const markup = renderBrandEmblemSvg(256).trim().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    emblem.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  }
  return emblem.complete && emblem.naturalWidth ? emblem : null;
}
/** Deixa prontos o escudo e a letra. */
export function prepareSuper() {
  loadSuperFont();
  getEmblem();
}

/** Símbolo do replay: o escudo do jogo entre duas setas que giram. */
export function drawReplayMark(ctx, x, y, radius, turn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, 1.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.rotate(turn);
  ctx.strokeStyle = ctx.fillStyle = GOLD;
  ctx.lineWidth = 0.13;
  for (const from of [0, Math.PI]) {
    ctx.beginPath();
    ctx.arc(0, 0, 0.84, from - 0.3, from - 2.55, true);
    ctx.stroke();
    ctx.save();
    ctx.rotate(from - 2.65);
    ctx.beginPath();
    ctx.moveTo(0.62, 0.05);
    ctx.lineTo(1.06, 0.05);
    ctx.lineTo(0.83, -0.27);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  const image = getEmblem();
  if (image) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(image, -0.6, -0.62, 1.24, 1.24);
  }
  ctx.restore();
}

const STRIP = { y: 111, h: 17, tag: 60 };
const getTally = count => (count > 1 ? `${count} GOLS NO JOGO` : '1 GOL NO JOGO');

/**
 * Lance revisto: símbolo no canto e, embaixo, a cartela de quem o fez. `play` é o evento da partida; na cobrança de
 * pênalti da disputa, que já tem letreiro próprio, vem null.
 */
export function drawReplayFrame(ctx, tick, play, kits) {
  drawReplayMark(ctx, 235, play ? 20 : 42, 14, tick * -0.12);
  if (!play) return;
  const team = kits[play.side];
  const { y, h, tag } = STRIP;
  const middle = y + h / 2 + 0.9;
  box(ctx, 0, y, LOGICAL_W, h, 'rgba(4,8,26,.94)');
  box(ctx, 0, y - 0.75, LOGICAL_W, 0.75, GOLD);
  box(ctx, 0, y, tag, h, GOLD);
  write(ctx, 'REPLAY', tag / 2 + 0.5, middle, INK, 7);
  if (!team) return;
  box(ctx, tag, y, 3, h, team.shirt);
  drawSmallCrest(ctx, tag + 13, y + 2.5, team, 2);
  const label = play.type !== 'goal' ? '' : play.kind === 'own_goal' ? 'GOL CONTRA' : getTally(play.tally ?? 1);
  write(ctx, `${(play.actor ?? team.abbr).toUpperCase()} ${play.min}'`, tag + 23, middle, WHITE, 7, { align: 'left', maxWidth: label ? 92 : 165 });
  if (label) write(ctx, label, 251, middle, GOLD, 5, { align: 'right' });
}

/**
 * Vinheta do replay: faixas nas cores de quem marcou atravessam a tela, com o escudo no meio. `progress` vai de 0 a 1;
 * em 0,5 a tela está fechada, e a imagem por baixo pode mudar.
 */
export function drawReplayWipe(ctx, progress, { shirt, trim }) {
  // Passa depressa pelas pontas e quase para no meio, para o escudo ser visto
  const at = (progress * 2 - 1) ** 3 * 420 + LOGICAL_W / 2;
  for (const [color, half] of [[trim, 190], [GOLD, 164], [shirt, 156], [INK, 118]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(at - half + 40, 0);
    ctx.lineTo(at + half + 40, 0);
    ctx.lineTo(at + half - 40, LOGICAL_H);
    ctx.lineTo(at - half - 40, LOGICAL_H);
    ctx.fill();
  }
  drawReplayMark(ctx, at, 56, 41, progress * -6);
  write(ctx, 'GOLMANAGER', at, 112, GOLD, 9);
}

/* ==========================================================================
   NÚMEROS DA PARTIDA
   ========================================================================== */
const CARD = { x: 34, y: 10, w: 188, h: 108, bar: 78, barW: 100 };

const getGap = (a, b) => Math.hypot(...[1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));
/** Cor de cada time nas barras: a da camisa, ou a seguinte dele quando ela some no fundo ou se confunde com a do rival. */
function getBarColors({ home, away }) {
  const isSeen = color => getGap(color, INK) > 75;
  const first = [home.shirt, home.trim, WHITE].find(isSeen);
  return [first, [away.shirt, away.trim, WHITE, GOLD].find(color => isSeen(color) && getGap(color, first) > 110)];
}

/** Cartela do intervalo e do fim de jogo. `stats` vem de getStats, em js/match-field.js. `age`: quadros desde que ela entrou. */
export function drawStatsCard(ctx, kits, title, { hg, ag }, stats, age) {
  const { home, away } = kits;
  const [homeColor, awayColor] = getBarColors(kits);
  const { x, y, w, h, bar, barW } = CARD;
  const middle = x + w / 2;
  const grow = Math.min(1, age / 14);
  box(ctx, 0, 0, LOGICAL_W, LOGICAL_H, `rgba(4,8,26,${(0.62 * grow).toFixed(2)})`);
  box(ctx, x, y, w, h, INK);
  box(ctx, x, y + 26, w / 2, 2, homeColor);
  box(ctx, middle, y + 26, w / 2, 2, awayColor);
  write(ctx, title, middle, y + 6, GOLD, 5);
  write(ctx, `${hg}-${ag}`, middle + 0.5, y + 18, WHITE, 11, { maxWidth: 60 });
  [[home, x + 14, x + 36], [away, x + w - 14, x + w - 35]].forEach(([team, crestX, nameX]) => {
    drawSmallCrest(ctx, crestX, y + 8.5, team, 2);
    write(ctx, team.abbr, nameX, y + 17, WHITE, 8, { maxWidth: 30 });
  });
  const rows = [['POSSE', stats.possession, '%'], ['FINALIZAÇÕES', stats.shots, ''], ['DEFESAS', stats.saves, ''], ['CARTÕES', stats.cards, '']];
  rows.forEach(([name, values, unit], i) => {
    const top = y + 40 + i * 17;
    write(ctx, name, middle, top, '#cbd5e1', 5);
    write(ctx, `${values.home}${unit}`, x + 10, top + 1, WHITE, 6, { align: 'left' });
    write(ctx, `${values.away}${unit}`, x + w - 10, top + 1, WHITE, 6, { align: 'right' });
    box(ctx, bar, top + 4.5, barW, 2.5, '#26304d');
    const total = values.home + values.away;
    if (!total) return;
    // As barras crescem das pontas para o meio
    const homeW = (barW * values.home / total) * grow;
    const awayW = (barW * values.away / total) * grow;
    box(ctx, bar, top + 4.5, homeW, 2.5, homeColor);
    box(ctx, bar + barW - awayW, top + 4.5, awayW, 2.5, awayColor);
    box(ctx, bar + homeW - 0.5, top + 4.5, 1, 2.5, INK);
  });
}
