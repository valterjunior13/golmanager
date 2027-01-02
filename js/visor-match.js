/* ==========================================================================
   VISOR PIXEL-ART: A PARTIDA EM CAMPO (Sprint 19.2)
   Desenha os instantes de js/match-field.js, ao vivo e no replay. Nada daqui volta para a partida.
   O campo anda a 30 passos por segundo; entre um e outro, a imagem é interpolada.
   ========================================================================== */

import { getBestTextColor } from './crests.js';
import { drawGoalBanner, drawPlayBanner } from './visor-banners.js';
import { normalizeKit } from './kits.js';
import {
  buildSprite, camera, cleanAscii, DEFAULT_SPONSORS, drawOverlay, getViewSize, INK, isFineView, LOGICAL_W, pxRect, pxText, setPixelView, snapPixel
} from './visor-draw.js';
import {
  createFieldCamera, createStadium, drawBallShadow, drawCornerFlags, drawFieldBall, drawGoal, followBall, toScreen
} from './visor-field.js';
import { getCrowdKey } from './visor-crowd.js';
import { drawStadiumLight } from './visor-super.js';
import { FORMATION, getLook } from './match-sim-core.js';
import { FIELD, FIELD_TOP, GOAL, GROUND_TILT } from './visor-ground.js';
import { drawBody, drawShadow, getFrameIndex, getSheet, loadSprites, prepareOutfit, prepareShadows } from './visor-sprites.js';

const NUMBERS = [1, 3, 2, 5, 9, 10];
/** Quadros da fusão entre o fim de um lance e a cobrança. */
const FADE_TICKS = 12;
/** A festa só ganha a câmera depois de a rede balançar. */
const PARTY_DELAY = 38;

const SAVE_COLOR = '#0284c7';
const POST_COLOR = '#b45309';
const SAVE_TEXTS = { fumble: 'QUASE UM FRANGO!', tip: 'NA PONTA DOS DEDOS!', block: 'FECHOU O ANGULO!', catch: 'SEGURA FIRME!' };
const POST_TEXTS = { post: 'NA TRAVE!!', bar: 'NO TRAVESSAO!' };
const TAG_TEXTS = {
  wide: 'PRA FORA!', corner: 'ESCANTEIO', throwIn: 'LATERAL', goalKick: 'TIRO DE META', freeKick: 'FALTA',
  penalty: 'PENALTI!', advantage: 'SEGUE O JOGO!', stall: 'BOLA PRESA NO CANTO:', keeper_up: 'GOLEIRO NA AREA:', care: 'ATENDIMENTO:',
  fire: 'PEGOU FOGO:', bust: 'DESANDOU:'
};
/** Uniformes de quem não é jogador nem juiz. A maca usa a cor do calção. */
const STAFF_KITS = { medic: ['#f8fafc', '#1e3a8a'], stretcher: ['#f8fafc', '#f97316'] };
const staffSprites = Object.fromEntries(Object.entries(STAFF_KITS).map(
  ([name, [shirt, shorts]]) => [name, buildSprite(normalizeKit({ d: 's', c: [shirt], sh: [shorts] }))]
));

/** Mão do juiz em cada quadro do gesto do cartão, e o quadro em que o cartão sai do bolso. Vem do gerador das folhas. */
const CARD_HAND = [
  [9.7, 19.5, 33.9], [11, 17, 35.3], [12.7, 11.6, 39], [12.7, 6.3, 42.9], [12.1, 3.8, 44.6], [12.1, 3.8, 44.6], [12.1, 3.8, 44.6],
  [13.7, 4.2, 47.4], [13.2, 5.1, 55.8], [6.3, 6, 62.9], [1.7, 6.4, 64.3]
];
const CARD_OUT = 7;
const CARD_SIZE = { width: 6, height: 7 };
const CARD_COLORS = { yellow: '#facc15', red: '#ef4444' };

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (rate, ticks) => 1 - (1 - rate) ** ticks;
const getV = point => point.z * GROUND_TILT;
const getU = point => point.x - getV(point);

/** O time ataca o gol da direita neste instante? */
const isRightward = ({ homeDirection }, side) => (side === 'home' ? homeDirection : -homeDirection) > 0;

/* ---------- instante entre dois passos ---------- */

function blendActor(from, to, t) {
  if (!from || from.side !== to.side || from.n !== to.n || from.isReferee !== to.isReferee) return to;
  const turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw));
  return {
    ...to, x: mix(from.x, to.x, t), z: mix(from.z, to.z, t), lift: mix(from.lift, to.lift, t), yaw: from.yaw + turn * t
  };
}

/** Quem está em campo entre dois passos. Depois de um corte, só vale o instante novo. */
function blendFrames({ from, to, blend }) {
  if (blend >= 1 || from === to || from.cutAt !== to.cutAt) return to;
  const { ball } = to;
  const middle = Object.fromEntries(['x', 'z', 'h', 'spin'].map(key => [key, mix(from.ball[key], ball[key], blend)]));
  return {
    ...to, time: mix(from.time, to.time, blend), ball: { ...ball, ...middle },
    actors: to.actors.map((actor, i) => blendActor(from.actors[i], actor, blend))
  };
}

/* ---------- câmera ---------- */

/** Rolo de imagem: a câmera e a fusão de uma sequência. A partida ao vivo tem um, e cada replay, outro. */
export const createReel = () => ({
  view: createFieldCamera(), time: null, cutAt: null, lead: 0, boxPull: 0, partyPull: 0, fade: null
});

/** Segue a bola. No escanteio e no pênalti, fecha na área; na festa do gol, no artilheiro. */
function moveReel(reel, frame, size) {
  const { ball, party, scorer, isBoxPlay, attacking } = frame;
  const isCut = reel.time === null || reel.cutAt !== frame.cutAt || frame.time < reel.time;
  const ticks = isCut ? Infinity : Math.min(8, frame.time - reel.time);
  if (isCut) Object.assign(reel, { lead: 0, partyPull: 0, boxPull: isBoxPlay ? 1 : 0, cutAt: frame.cutAt });
  Object.assign(reel, { time: frame.time });
  const isPartyShot = party && scorer && frame.time - party.from > PARTY_DELAY;
  if (!isCut) {
    reel.lead += (clamp(ball.vx * 9, -46, 46) - reel.lead) * ease(0.05, ticks);
    reel.boxPull += ((isBoxPlay ? 1 : 0) - reel.boxPull) * ease(0.06, ticks);
    reel.partyPull += ((isPartyShot ? 1 : 0) - reel.partyPull) * ease(0.07, ticks);
  }
  const { boxPull, partyPull } = reel;
  const boxX = (isRightward(frame, attacking) ? FIELD.right - 80 : FIELD.left + 80) + FIELD.center;
  const target = scorer ?? ball;
  followBall(reel.view, {
    x: mix(mix(ball.x, boxX, boxPull * 0.5), target.x, partyPull),
    y: mix(mix(getV(ball), FIELD.center, boxPull * 0.5), getV(target), partyPull),
    h: ball.h * (1 - partyPull)
  }, reel.lead * (1 - boxPull) * (1 - partyPull), size, ticks);
  return isCut;
}

/** Guarda a imagem que está na tela, para ela sumir aos poucos sobre a nova. */
function startFade(ctx, reel, tick) {
  const image = document.createElement('canvas');
  image.width = ctx.canvas.width;
  image.height = ctx.canvas.height;
  image.getContext('2d').drawImage(ctx.canvas, 0, 0);
  reel.fade = { image, tick };
}

function drawFade(ctx, reel, tick) {
  if (!reel.fade) return;
  const progress = (tick - reel.fade.tick) / FADE_TICKS;
  if (progress >= 1 || progress < 0) {
    reel.fade = null;
    return;
  }
  ctx.globalAlpha = 1 - progress;
  const { width, height } = getViewSize();
  ctx.drawImage(reel.fade.image, 0, 0, width, height);
  ctx.globalAlpha = 1;
}

/* ---------- campo ---------- */

/** Rede estufada: enche rápido, balança e para. Em poucos tamanhos, para reaproveitar os desenhos. */
function getBulge({ net, time }) {
  if (!net?.hit) return null;
  const { at, power, v, h } = net.hit;
  const age = time - at;
  const swing = age < 3 ? age / 3 : Math.exp(-(age - 3) / 9) * Math.cos((age - 3) * 0.55);
  const size = Math.round((clamp(power * 0.75, 3, 13) * swing) / 2) * 2;
  return size ? { size, v, h } : null;
}

/** Trave que treme quando a bola bate nela, em pixels para o lado. */
function getShake({ quake, time }) {
  const age = quake ? time - quake.at : Infinity;
  return age < 12 ? Math.round(3 * Math.cos(age * 2.4) * (1 - age / 12)) : 0;
}

/** Faíscas no ferro, no ponto da batida. */
function drawSparks(ctx, view, { quake, time }) {
  const age = quake ? time - quake.at : Infinity;
  if (age > 7) return;
  const [x, y] = toScreen(view, quake.u, quake.v, quake.h);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + 0.3;
    const reach = 4 + age * (i % 2 ? 2.6 : 1.8);
    ctx.fillStyle = i % 2 ? '#facc15' : '#ffffff';
    ctx.fillRect(Math.round(x + Math.cos(angle) * reach), Math.round(y - 4 + Math.sin(angle) * reach), 2, 2);
  }
}

/** Cartão na mão erguida do juiz, no mesmo ângulo do corpo dele: a face aponta para onde ele olha. */
function drawCard(ctx, x, y, { yaw, frame }, color) {
  const n = clamp(Math.floor(frame * CARD_HAND.length), 0, CARD_HAND.length - 1);
  if (n < CARD_OUT) return;
  const [ahead, side, height] = CARD_HAND[n];
  const turn = Math.cos(yaw) > 0 ? Math.PI / 4 : (Math.PI * 3) / 4; // as duas direções da folha
  const handX = x + Math.cos(turn) * ahead - Math.sin(turn) * side;
  const handY = y + (Math.sin(turn) * ahead + Math.cos(turn) * side) * GROUND_TILT - height * Math.cos(0.42);
  const span = Math.round(CARD_SIZE.width * Math.sin(turn));
  for (let i = 0; i < span; i++) {
    const across = (i - (span - 1) / 2) / Math.sin(turn);
    const left = Math.round(handX - (span - 1) / 2 + i);
    const top = Math.round(handY - across * Math.cos(turn) * GROUND_TILT) - CARD_SIZE.height;
    ctx.fillStyle = color;
    ctx.fillRect(left, top, 1, CARD_SIZE.height);
    ctx.fillStyle = i === span - 1 ? 'rgba(10,14,30,.4)' : 'rgba(255,255,255,.3)';
    if (!i || i === span - 1) ctx.fillRect(left, top, 1, CARD_SIZE.height);
  }
}

function getOutfit(kits, { side, n, look, isReferee, outfit }) {
  if (outfit) return { sprite: staffSprites[outfit], look, number: '', isKeeper: false };
  if (isReferee) return { sprite: kits.referee, look: 0, number: '', isKeeper: false };
  const isKeeper = n === 0;
  const team = kits[side];
  return {
    sprite: isKeeper ? team.keeper : team, look, number: NUMBERS[n], numberColor: getBestTextColor(team.shirt), isKeeper
  };
}

/** Atrás do gol e acima da rede, ou já na torcida, a bola fica por cima de tudo. */
function getBallDepth({ ball }) {
  const u = getU(ball);
  const isBehind = u > FIELD.right + GOAL.depth || (u > FIELD.right && ball.h > GOAL.height);
  if (ball.isInStand || isBehind) return Infinity;
  return getV(ball) + (ball.h > 60 ? 2 : 0);
}

function drawField(ctx, { view }, frame, kits, stadium, tick) {
  const { ball, net, quake, party, actors, card } = frame;
  const ballU = getU(ball);
  const ballV = getV(ball);
  const bulge = getBulge(frame);
  const shake = getShake(frame);
  const paintGoal = (which, layer) => {
    const isAt = side => (isRightward(frame, side) ? 'right' : 'left') === which;
    const isShaking = shake && isAt(quake.side);
    drawGoal(ctx, isShaking ? { ...view, x: view.x + shake } : view, which, layer, net && isAt(net.side) ? bulge : null);
  };
  const catchSpot = ball.isInStand ? [ballU + ballV, FIELD_TOP + ballV - ball.h] : null;
  const isLost = Boolean(catchSpot) && stadium.isOutside(catchSpot);
  stadium.draw(ctx, view, tick, party?.side ?? null, catchSpot);
  drawCornerFlags(ctx, view, tick);
  paintGoal('left', 'behind');
  paintGoal('right', 'behind');

  const bodies = !getSheet() ? [] : actors.map(actor => {
    const v = getV(actor);
    const [x, y] = toScreen(view, getU(actor), v).map(snapPixel);
    return { actor, v, x, y, index: getFrameIndex(actor.anim, actor.frame, actor.yaw) };
  }).filter(({ x, y }) => x > -60 && x < view.width + 60 && y > -20 && y < view.height + 84);
  bodies.forEach(({ actor, index, x, y }) => {
    drawShadow(ctx, index, x + snapPixel(actor.lift * 0.42), y + snapPixel(actor.lift * 0.16));
  });
  if (!ball.isInStand) drawBallShadow(ctx, view, { u: ballU, v: ballV, h: ball.h });

  const steps = [
    { v: GOAL.near + 1, draw: () => paintGoal('left', 'front') },
    // Por cima da arquibancada, a bola some na rua
    { v: getBallDepth(frame), draw: () => !isLost && drawFieldBall(ctx, view, { u: ballU, v: ballV, h: ball.h, spin: ball.spin }) },
    ...bodies.map(({ actor, v, x, y, index }) => ({
      v,
      draw: () => {
        drawBody(ctx, index, x, snapPixel(y - actor.lift), getOutfit(kits, actor));
        if (actor.isReferee && actor.anim === 'card' && card) drawCard(ctx, x, y, actor, CARD_COLORS[card]);
      }
    }))
  ];
  steps.sort((a, b) => a.v - b.v).forEach(step => step.draw());
  drawSparks(ctx, view, frame);
}

/* ---------- letreiros ---------- */

function drawConfetti(ctx, tick, { shirt, trim }) {
  const colors = [shirt, trim, '#ffffff'];
  for (let i = 0; i < 24; i++) {
    pxRect(ctx, (i * 19 + tick * 3) % LOGICAL_W, (i * 13 + tick * 2) % 90, 3, 2, colors[i % colors.length]);
  }
}

function drawCardPlate(ctx, { name, actor }, { abbr }) {
  const isRed = name === 'red_card';
  drawOverlay(ctx, 184, 128, 18, () => {
    pxRect(ctx, 36, 18, 184, 26, '#090f1d');
    pxRect(ctx, 38, 20, 180, 22, isRed ? '#b91c1c' : '#a16207');
    pxText(ctx, isRed ? `EXPULSO! (${abbr})` : `AMARELO (${abbr})`, 128, 28, '#ffffff', 8.5, 'center');
    pxText(ctx, cleanAscii(actor), 128, 38, '#fef08a', 7, 'center');
  });
}

function drawFulltimePlate(ctx, { hg, ag }, kits) {
  drawOverlay(ctx, 192, 128, 22, () => {
    pxRect(ctx, 32, 22, 192, 42, '#090f1d');
    pxRect(ctx, 34, 24, 188, 38, '#065f46');
    pxRect(ctx, 34, 24, 188, 2, '#facc15');
    pxRect(ctx, 34, 60, 188, 2, '#facc15');
    pxText(ctx, 'FIM DE JOGO!', 128, 36, '#facc15', 10, 'center');
    pxText(ctx, `${kits.home.abbr} ${hg} x ${ag} ${kits.away.abbr}`, 128, 51, '#ffffff', 9.5, 'center');
  });
}

/** Tarja pequena: a bola saiu, ou o juiz parou o jogo. A sigla é de quem vai cobrar. */
function drawTag(ctx, { name, side }, { abbr }) {
  const text = ['wide', 'advantage'].includes(name) ? TAG_TEXTS[name] : `${TAG_TEXTS[name]} ${abbr}`;
  const width = Math.max(104, text.length * 6 + 16);
  drawOverlay(ctx, width, 128, 22, () => {
    pxRect(ctx, 128 - width / 2, 22, width, 15, INK);
    pxText(ctx, text, 128, 30, '#f8fafc', 9.5, 'center', false);
  });
}

function drawNote(ctx, { note, time }, kits, channel, tick) {
  if (!note || time > note.until) return;
  const { name, side, take } = note;
  const age = Math.max(0, time - note.at) / 48; // o que a tarja leva para entrar vale para todas
  if (name === 'goal') {
    drawConfetti(ctx, tick, kits[side]);
    drawGoalBanner(ctx, { channel, ...note }, kits[side], age, tick);
  } else if (name === 'save') {
    const rival = kits[side === 'home' ? 'away' : 'home'];
    drawPlayBanner(ctx, channel, SAVE_TEXTS[take] ?? `DEFESACA ${rival.abbr}!`, SAVE_COLOR, age, tick);
  } else if (name === 'woodwork') {
    drawPlayBanner(ctx, channel, POST_TEXTS[take], POST_COLOR, age, tick);
  } else if (name === 'line') {
    drawPlayBanner(ctx, channel, 'TIRARAM NA LINHA!', POST_COLOR, age, tick);
  } else if (name === 'fulltime') {
    drawFulltimePlate(ctx, note, kits);
  } else if (TAG_TEXTS[name]) {
    drawTag(ctx, note, kits[side] ?? {});
  } else {
    drawCardPlate(ctx, note, kits[side]);
  }
}

/** Selo de publicidade paródia no canto, de tempos em tempos. */
function drawSponsorTag(ctx, tick, sponsors) {
  const cycle = tick % 240;
  if (cycle < 140 || cycle > 230) return;
  const list = sponsors?.length ? sponsors : DEFAULT_SPONSORS;
  const { short, brand } = list[Math.floor(tick / 240) % list.length];
  drawOverlay(ctx, 108, 198, 4, () => {
    pxRect(ctx, 144, 4, 108, 12, 'rgba(5, 10, 20, 0.88)');
    pxRect(ctx, 144, 4, 108, 1, '#facc15');
    pxText(ctx, `OF.: ${cleanAscii(short || brand).slice(0, 14)}`, 198, 10.5, '#fef08a', 6.5, 'center', false);
  });
}

/* ---------- visor ---------- */

/** O estádio pintado vale para todos os visores da mesma partida: a tela é refeita de vez em quando. */
const shared = { key: '', stadium: null };
function getStadium(kits, sponsors) {
  const { home, away } = kits;
  const key = camera.density + JSON.stringify([home.kit, home.abbr, away.kit, away.abbr, getCrowdKey(kits), sponsors]);
  if (shared.key !== key) Object.assign(shared, { key, stadium: createStadium(kits, sponsors) });
  return shared.stadium;
}

/** Rolo ao vivo de cada partida: a câmera continua de onde estava quando a tela é refeita. */
const liveReels = new WeakMap();
export function getLiveReel(field) {
  if (!liveReels.has(field)) liveReels.set(field, createReel());
  return liveReels.get(field);
}

/** Prepara aos poucos, um item por quadro, o que a partida vai usar: estádio, sombras e uniformes. */
export function createMatchPreparer() {
  let queue = null;
  loadSprites();
  return (kits, sponsors) => {
    if (getStadium(kits, sponsors).prepare() || !getSheet()) return;
    const players = ['home', 'away'].flatMap(side => FORMATION.map((_, n) => ({ side, n, look: getLook(side, n) })));
    queue ??= [
      prepareShadows, ...[...players, { isReferee: true }, ...[0, 1, 2].map(look => ({ outfit: 'medic', look })), { outfit: 'stretcher', look: 0 }].map(actor => () => prepareOutfit(getOutfit(kits, actor)))
    ];
    queue.shift()?.();
  };
}

/**
 * Desenha um instante da partida. `moment`: { from, to, blend }; `hasSponsorTag`: só ao vivo; `hasNotes`: com os
 * letreiros dos lances.
 */
export function drawMatch(ctx, reel, moment, { tick, kits, sponsors, channel, hasSponsorTag, hasNotes = true }) {
  const frame = blendFrames(moment);
  const wasRunning = reel.time !== null;
  const isCut = moveReel(reel, frame, getViewSize());
  if (isCut && wasRunning) startFade(ctx, reel, tick);
  ctx.save();
  setPixelView(ctx);
  drawField(ctx, reel, frame, kits, getStadium(kits, sponsors), tick);
  if (isFineView()) drawStadiumLight(ctx);
  drawFade(ctx, reel, tick);
  ctx.restore();
  if (hasSponsorTag && !frame.note) drawSponsorTag(ctx, tick, sponsors);
  if (hasNotes) drawNote(ctx, frame, kits, channel, tick);
}
