/* ==========================================================================
   VISOR PIXEL-ART: PALCO DAS CENAS NO CAMPO INCLINADO (Sprint 18.2)
   Uma cena é um roteiro: atores com percurso e gestos, e a bola de toque em toque. O roteiro é
   calculado uma vez, por meio quadro, e desenhado em qualquer ponto: serve ao vivo, no replay e em 2x.
   Medidas do roteiro: `s` é a distância até a linha de gol, para dentro do campo, e `v`, a largura.
   Sempre se escreve o ataque para a direita. Para a esquerda, o campo gira 180 graus: distâncias,
   velocidades e curvas ficam idênticas, e nada é espelhado na imagem.
   ========================================================================== */

import {
  createFieldCamera, createStadium, drawBallShadow, drawCornerFlags, drawFieldBall, drawGoal, followBall, getNetDepth,
  toScreen
} from './visor-field.js';
import { FIELD, FIELD_TOP, GOAL, GROUND_TILT } from './visor-ground.js';
import { drawBody, drawShadow, getFrameIndex, getSheet, PACES, STRIDE } from './visor-sprites.js';
import { getBestTextColor } from './crests.js';

const GRAVITY = 0.31;
const ROLL_DRAG = 0.05;
/** Quadros de cálculo por quadro de animação (30 por segundo). */
const SUB = 2;
/** Do corpo até a bola no toque com o pé, e o quadro do chute em que ele acontece. */
const FOOT = 16;
const KICK_AT = 5;
const HEAD_AT = 7;

/**
 * Meio das luvas em cada quadro dos gestos do goleiro: [à frente, para o lado, altura], em pixels.
 * Vem do gerador das folhas; refazer junto com elas.
 */
const GLOVES = {
  diveL: [[17,0,35],[19,-1.7,40.5],[18.4,-8.6,49.8],[15.7,-13.8,52.9],[13.3,-20.3,52.9],[6,-32.1,47.4],[0.6,-36.7,41.6],[0.6,-36.7,41.6],[0.6,-36.7,41.6],[0.6,-36.7,41.6],[5.7,-34.2,36.7],[9.1,-30.4,32.1]],
  diveR: [[17,0,35],[19,1.7,40.5],[18.4,8.6,49.8],[15.7,13.8,52.9],[13.3,20.3,52.9],[6,32.1,47.4],[0.6,36.7,41.6],[0.6,36.7,41.6],[0.6,36.7,41.6],[0.6,36.7,41.6],[5.7,34.2,36.7],[9.1,30.4,32.1]],
  reach: [[17,0,35.3],[18.2,0,52.9],[3.1,0,66.6],[3.1,0,66.6],[3.1,0,66.6],[3.1,0,66.6],[18.2,0,52.9],[17,0,35]],
  spill: [[17,0,35],[17.5,0,37],[17.9,0,41.1],[17.8,0,43.3],[17.8,0,43.3],[17.8,0,43.3],[16.5,0,48.3],[10.6,0,56.4],[5.9,0,59.5],[12.6,0,52.7],[11.2,-0.1,37.9],[5.3,-0.1,34.7]],
  catch: [[17,0,35],[17.5,0,37],[17.9,0,41.1],[17.8,0,43.3],[17.8,0,43.3],[15.5,0,44.1],[12.7,0,44.5],[15.4,0,41.5],[19.7,0,31.6],[21.5,0,24.5],[21.5,0,24.5],[19.7,0,31.6],[15.4,0,41.5],[12.7,0,44.5]],
  block: [[17,0,35],[16.2,0,32.8],[14.2,0,28.7],[12.8,0,26.6],[12.8,0,26.6]]
};
/** Rebote no gramado e nas placas atrás do gol, e a distância delas até a linha de gol. */
const BOUNCE = 0.55;
const WALL_GAP = 90;
const WALL_TOP = 18;

/** Mão do juiz em cada quadro do gesto do cartão, nas mesmas medidas, e o quadro em que o cartão sai do bolso. */
const CARD_HAND = [[9.7,19.5,33.9],[11,17,35.3],[12.7,11.6,39],[12.7,6.3,42.9],[12.1,3.8,44.6],[12.1,3.8,44.6],[12.1,3.8,44.6],[13.7,4.2,47.4],[13.2,5.1,55.8],[6.3,6,62.9],[1.7,6.4,64.3]];
const CARD_OUT = 7;

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const turnTo = (from, to, max) => from + clamp(Math.atan2(Math.sin(to - from), Math.cos(to - from)), -max, max);

/** Ponto do roteiro no plano do chão, com o ataque para a direita. */
const toGround = ([s, v]) => ({ x: FIELD.right - s + v, z: v / GROUND_TILT });

/** Velocidade da corrida de quem comemora, em pixels por quadro. */
const CHEER_PACE = 5.2;

/**
 * Percurso suave entre os pontos [quadro, s, v]. Passa por todos, sem quina. Com `isRunning`, o último ponto
 * é só o rumo: a corrida segue até o fim da cena, sem parar nem passar do ritmo.
 */
function createPath(points, isRunning) {
  const spots = points.map(([t, s, v]) => ({ t, ...toGround([s, v]) }));
  if (isRunning) {
    const [from, to] = spots.slice(-2);
    const reach = Math.min(1, CHEER_PACE * (to.t - from.t) / Math.hypot(to.x - from.x, to.z - from.z));
    Object.assign(to, { x: mix(from.x, to.x, reach), z: mix(from.z, to.z, reach) });
  }
  const slope = i => {
    const a = spots[Math.max(0, i - 1)];
    const b = spots[Math.min(spots.length - 1, i + 1)];
    const span = b.t - a.t || 1;
    return { x: (b.x - a.x) / span, z: (b.z - a.z) / span };
  };
  const slopes = spots.map((_, i) => slope(i));
  // Quem chega ao último ponto para: a velocidade cai a zero
  if (spots.length > 1 && !isRunning) slopes[spots.length - 1] = { x: 0, z: 0 };
  return t => {
    if (t <= spots[0].t) return { x: spots[0].x + slopes[0].x * (t - spots[0].t) * (spots.length > 1 ? 1 : 0), z: spots[0].z + slopes[0].z * (t - spots[0].t) * (spots.length > 1 ? 1 : 0) };
    const last = spots.length - 1;
    if (t >= spots[last].t) return { x: spots[last].x, z: spots[last].z };
    let i = 0;
    while (t > spots[i + 1].t) i++;
    const [a, b] = [spots[i], spots[i + 1]];
    const span = b.t - a.t;
    const q = (t - a.t) / span;
    const at = axis => {
      const [m0, m1] = [slopes[i][axis] * span, slopes[i + 1][axis] * span];
      return (2 * q ** 3 - 3 * q ** 2 + 1) * a[axis] + (q ** 3 - 2 * q ** 2 + q) * m0 + (3 * q ** 2 - 2 * q ** 3) * b[axis] + (q ** 3 - q ** 2) * m1;
    };
    return { x: at('x'), z: at('z') };
  };
}

/** Gesto em curso no quadro t: { anim, at, len, hold, face, lift }. */
const findAct = (acts, t) => acts?.findLast?.(act => t >= act.at && (act.hold || t < act.at + act.len / (act.speed ?? 1))) ?? null;

/** Percurso, pose e direção de um ator em cada meio quadro. */
function trackActor(actor, count) {
  const path = createPath(actor.path, actor.acts?.some(act => act.anim === 'cheer' && !act.stops));
  const goalYaw = Math.atan2(0, 1);
  let yaw = actor.face ?? null;
  let phase = actor.phase ?? 0;
  let previous = path(0);
  let speed = 0;
  let toViewer = 0; // de 0 a 1: quanto o ator já se virou para quem assiste, em vez de girar com o campo
  const viewerYaw = actor.acts?.find(act => act.toViewer)?.toViewer ?? 0;
  const track = [];
  for (let i = 0; i <= count; i++) {
    const t = i / SUB;
    const spot = path(t);
    const dx = spot.x - previous.x;
    const dz = spot.z - previous.z;
    const moved = Math.hypot(dx, dz);
    speed = i ? moved * SUB : Math.hypot(path(0.5).x - spot.x, path(0.5).z - spot.z) * SUB;
    const act = findAct(actor.acts, t);
    const heading = speed > 0.5 ? Math.atan2(i ? dz : path(0.5).z - spot.z, i ? dx : path(0.5).x - spot.x) : null;
    yaw ??= heading ?? goalYaw;
    toViewer = clamp(toViewer + (act?.toViewer ? 0.12 : -0.12), 0, 1);
    if (act?.toViewer) yaw = turnTo(yaw, act.toViewer, 0.3);
    else if (act?.face !== undefined) yaw = turnTo(yaw, act.face, 0.3);
    else if (heading !== null) yaw = turnTo(yaw, heading, 0.2);
    else if (actor.rest !== undefined) yaw = turnTo(yaw, actor.rest, 0.1);
    let anim = actor.idle ?? 'stand';
    let frame = 0;
    let lift = 0;
    if (act && act.anim !== 'cheer') {
      anim = act.anim;
      const step = Math.min(act.len - 0.5, (t - act.at) * (act.speed ?? 1));
      frame = (Math.floor(act.step ? act.step(t - act.at) : step) + 0.5) / act.len;
      lift = act.lift?.(t - act.at) ?? 0;
    } else if (speed > 0.45) {
      const pace = speed > 3.9 ? 'run' : speed > 2.2 ? 'jog' : 'walk';
      phase += moved / (STRIDE * PACES[act ? 'run' : pace]);
      anim = act ? 'cheer' : pace;
      frame = phase;
    } else if (act) {
      anim = 'hail';
    }
    track.push({ x: spot.x, z: spot.z, yaw, anim, frame, lift, speed, unturn: toViewer * viewerYaw * 2, isHopping: Boolean(act?.hop) && speed <= 0.45 });
    previous = spot;
  }
  return track;
}

/** Bola de toque em toque. Cada trecho começa onde o anterior acabou. */
function trackBall(script, tracks, count) {
  const at = (id, t) => tracks[id][clamp(Math.round(t * SUB), 0, count)];
  const track = [];
  const { ball: legs, goal } = script;
  let spin = 0;
  let last = null;
  /** Onde a bola é tocada: pé, cabeça, luvas ou um ponto do roteiro. */
  const getTouch = touch => {
    if (Array.isArray(touch)) return { ...toGround(touch), h: touch[2] ?? 0 };
    const body = at(touch.by, touch.t);
    if (touch.gloves) {
      // A bola fica encostada nas luvas daquele quadro, na direção em que o goleiro foi desenhado
      const frames = GLOVES[body.anim];
      const [ahead, side, height] = frames[clamp(Math.floor(body.frame * frames.length), 0, frames.length - 1)];
      const yaw = Math.round(body.yaw / (Math.PI / 8)) * (Math.PI / 8);
      const [front, reach] = [ahead + (touch.gap ?? 4), side * (1 + 4 / Math.max(20, Math.abs(side)))];
      return { x: body.x + Math.cos(yaw) * front - Math.sin(yaw) * reach, z: body.z + Math.sin(yaw) * front + Math.cos(yaw) * reach, h: height + body.lift };
    }
    const reach = touch.reach ?? FOOT;
    return { x: body.x + Math.cos(touch.yaw ?? body.yaw) * reach, z: body.z + Math.sin(touch.yaw ?? body.yaw) * reach, h: touch.h ?? 0 };
  };
  /** Bola solta depois de um toque: gravidade, quique, atrito e as placas atrás do gol. */
  const fly = (leg, t) => {
    const [s, v, h] = leg.push;
    const before = legs[legs.indexOf(leg) - 1];
    const free = leg.free ??= { ...getTouch(before.to ?? { ...before.hold, t: leg.t0 }), vx: v - s, vz: v / GROUND_TILT, vh: h };
    if (t === leg.t0) return { x: free.x, z: free.z, h: free.h };
    free.x += free.vx / SUB;
    free.z += free.vz / SUB;
    if (free.vx || free.vz || free.vh) free.vh -= GRAVITY / SUB;
    free.h += free.vh / SUB;
    if (free.h < 0) {
      free.h = 0;
      free.vh = free.vh < -0.8 ? -free.vh * BOUNCE : 0;
    }
    if (free.h === 0) {
      free.vx *= 0.99;
      free.vz *= 0.99;
    }
    const width = free.z * GROUND_TILT;
    const over = free.x - width - FIELD.right - WALL_GAP;
    if (over > 0 && free.h < WALL_TOP) {
      // Passou por cima das placas: alguém da torcida fica com ela. Bateu nelas: volta para o campo
      if (free.isOver) free.vx = free.vz = free.vh = 0;
      else {
        free.x -= over;
        free.vx = free.vz * GROUND_TILT - Math.abs(free.vx - free.vz * GROUND_TILT) * 0.35;
      }
    }
    free.isOver = over > 0;
    return { x: free.x, z: free.z, h: free.h };
  };
  const net = { vx: 0, vz: 0, vh: 0, x: 0, z: 0, h: 0, hit: null };
  for (let i = 0; i <= count; i++) {
    const t = i / SUB;
    const leg = legs.findLast(item => t >= item.t0) ?? legs[0];
    let spot;
    if (goal && t > goal.t) {
      if (!net.isLive) {
        // Entrou: segue a mesma curva até a rede, que segura a bola
        const [a, b] = [track[i - 3], track[i - 1]];
        Object.assign(net, b, { vx: (b.x - a.x) / 2, vz: (b.z - a.z) / 2, vh: (b.h - a.h) / 2, isLive: true });
      }
      net.x += net.vx;
      net.z += net.vz;
      net.vh -= GRAVITY / SUB / SUB;
      net.h += net.vh;
      if (net.h < 0) {
        net.h = 0;
        net.vh = net.vh < -0.5 ? -net.vh * 0.4 : 0;
      }
      if (net.h === 0) {
        net.vx *= 0.93;
        net.vz *= 0.93;
      }
      const v = net.z * GROUND_TILT;
      const inside = net.x - v - FIELD.right;
      if (inside > getNetDepth(net.h) - 7 && net.vx - net.vz * GROUND_TILT > 0) {
        net.hit ??= { t, v: Math.round(v), h: Math.round(net.h), power: Math.hypot(net.vx, net.vz) * SUB };
        net.vz *= 0.25;
        net.vx = net.vz * GROUND_TILT - 0.35;
      }
      const edge = clamp(v, GOAL.far + 6, GOAL.near - 6);
      if (edge !== v) {
        net.z = edge / GROUND_TILT;
        net.vz *= -0.2;
      }
      spot = { x: net.x, z: net.z, h: net.h };
    } else if (leg.push) {
      spot = fly(leg, t);
    } else if (leg.dribble) {
      const body = at(leg.dribble, t);
      const cycle = (((body.frame - (leg.base ?? 0)) / 1.5) % 1 + 1) % 1;
      const isKicking = body.anim === 'kick';
      if (!isKicking) {
        const ahead = 12 + 62 * cycle * (1 - cycle) * clamp(body.speed / 4.7, 0, 1);
        spot = { x: body.x + Math.cos(body.yaw) * ahead, z: body.z + Math.sin(body.yaw) * ahead, h: 0 };
        leg.free = null;
      } else {
        // Do último toque até o chute, a bola rola sozinha até o ponto em que o pé a encontra
        leg.free ??= { t, ...track[i - 1] };
        const next = getTouch(legs[legs.indexOf(leg) + 1].from);
        const q = clamp((t - leg.free.t + 1 / SUB) / (leg.t1 - leg.free.t + 1 / SUB), 0, 1);
        spot = { x: mix(leg.free.x, next.x, q), z: mix(leg.free.z, next.z, q), h: 0 };
      }
    } else if (leg.hold) {
      spot = Array.isArray(leg.hold) ? getTouch(leg.hold) : getTouch({ ...leg.hold, t });
    } else {
      const from = getTouch(leg.from);
      const to = getTouch(leg.to);
      const total = leg.t1 - leg.t0;
      const time = Math.min(t - leg.t0, total);
      let q = time / total;
      let h;
      if (leg.roll) {
        // Rasteira: perde velocidade com o atrito, sem parar antes da hora
        const length = Math.hypot(to.x - from.x, to.z - from.z);
        const v0 = length / total + ROLL_DRAG * total / 2;
        q = (v0 * time - ROLL_DRAG * time * time / 2) / length;
        h = 0;
      } else {
        const rise = (to.h - from.h) / total + GRAVITY * total / 2;
        h = Math.max(0, from.h + rise * time - GRAVITY * time * time / 2);
      }
      // Curva leve: some nas duas pontas
      const bend = (leg.bend ?? 0) * 4 * q * (1 - q);
      const length = Math.hypot(to.x - from.x, to.z - from.z) || 1;
      spot = { x: mix(from.x, to.x, q) - (to.z - from.z) / length * bend, z: mix(from.z, to.z, q) + (to.x - from.x) / length * bend, h };
    }
    if (last) spin += (spot.x - last.x) / 6;
    last = spot;
    track.push({ ...spot, spin });
  }
  return { track, hit: net.hit };
}

const plays = new Map(); // roteiro → percursos prontos

export function getPlay(script) {
  if (!plays.has(script)) {
    const count = script.length * SUB;
    const tracks = Object.fromEntries(Object.entries(script.actors).map(([id, actor]) => [id, trackActor(actor, count)]));
    plays.set(script, { count, tracks, ...trackBall(script, tracks, count), views: new Map() });
  }
  return plays.get(script);
}

/** Gira o campo 180 graus em torno do centro. */
const CENTER = { x: FIELD.middle + FIELD.center, z: FIELD.center / GROUND_TILT };
const place = (spot, isLeft) => (isLeft ? { ...spot, x: 2 * CENTER.x - spot.x, z: 2 * CENTER.z - spot.z, yaw: spot.yaw + Math.PI } : spot);

/** Câmera das cenas sem jogada: olha para um ponto ou segue um ator. `base` é a altura da tela em que ele pisa. */
function getLensViews(play, { follow, spot, base = 175 }, isLeft, width) {
  const camera = createFieldCamera();
  return play.track.map((_, i) => {
    const target = place(follow ? play.tracks[follow][i] : toGround(spot), isLeft);
    followBall(camera, { x: target.x, y: target.z * GROUND_TILT + 142 - base, h: 0 }, 0, width, 1 / SUB);
    return { x: camera.x, y: camera.y, width };
  });
}

/** Câmera de cada meio quadro: depende do lado e da largura da tela. */
function getViews(play, script, isLeft, width) {
  const key = `${isLeft}|${width}`;
  if (!play.views.has(key) && script.lens) play.views.set(key, getLensViews(play, script.lens, isLeft, width));
  if (!play.views.has(key)) {
    const camera = createFieldCamera();
    let lead = null;
    const goalAt = (script.goal ?? script.hit).t * SUB;
    // No voo do chute, a câmera já procura a altura do gol: ele entra em cena abaixo do letreiro
    const shotAt = (script.shot ?? script.ball.at(-1).t0) * SUB;
    const entry = place(play.track[Math.min(play.count, goalAt)], isLeft).z * GROUND_TILT;
    play.views.set(key, play.track.map((spot, i) => {
      const ball = place(spot, isLeft);
      const next = place(play.track[Math.min(play.count, i + 2)], isLeft);
      const isIn = i > goalAt + 4;
      // Sem gol, a câmera fica no lance: acompanha o rebote só em parte
      const follow = !script.goal && i > goalAt ? script.follow ?? 0.35 : 1;
      const focus = follow < 1 ? place(play.track[goalAt], isLeft).x : 0;
      const want = isIn && script.goal ? (isLeft ? 70 : -70) : clamp((next.x - ball.x) * 9, -56, 56);
      lead = lead === null ? want : lead + (want - lead) * 0.04;
      const isShot = i > shotAt;
      followBall(camera, { x: mix(focus, ball.x, follow), y: isShot ? script.aim ?? Math.min(entry, FIELD.center + 10) - 40 : ball.z * GROUND_TILT, h: isShot ? 0 : ball.h }, lead, width, (isShot ? 1.5 : 1) / SUB);
      return { x: camera.x, y: camera.y, width };
    }));
  }
  return play.views.get(key);
}

/** Onde o lance se decide, já no lado certo do campo: { u, v, h }. */
export function getHitSpot(script, isLeft) {
  const spot = place(getPlay(script).track[script.hit.t * SUB], isLeft);
  return { u: spot.x - spot.z * GROUND_TILT, v: spot.z * GROUND_TILT, h: spot.h };
}

/** Onde a bola cai na torcida, na imagem do estádio: [x, y]. */
function getStandSpot(script, isLeft) {
  const { u, v, h } = getHitSpot(script, isLeft);
  return [u + v, FIELD_TOP + v - h];
}

/** O jogo corrido e as cenas usam o mesmo estádio, pintado uma vez só. */
const stadiums = { key: '', stadium: null };
export function getSharedStadium(kits, sponsors) {
  const key = JSON.stringify([kits.home.kit, kits.home.abbr, kits.away.kit, kits.away.abbr, Boolean(kits.isNeutral), sponsors]);
  if (stadiums.key !== key) Object.assign(stadiums, { key, stadium: createStadium(kits, sponsors) });
  return stadiums.stadium;
}
/** Rede estufada: enche rápido, balança e para. Em poucos tamanhos, para reaproveitar os desenhos. */
function getBulge(hit, t, isLeft) {
  if (!hit || t < hit.t) return null;
  const age = t - hit.t;
  const swing = age < 3 ? age / 3 : Math.exp(-(age - 3) / 9) * Math.cos((age - 3) * 0.55);
  const size = Math.round(clamp(hit.power * 0.75, 3, 13) * swing / 2) * 2;
  return size ? { size, v: isLeft ? 2 * FIELD.center - hit.v : hit.v, h: hit.h } : null;
}

/** Cartão na mão erguida do juiz, no mesmo ângulo do corpo dele: a face aponta para onde ele olha. */
const CARD_SIZE = { width: 6, height: 7 };
function drawCard(ctx, x, y, { yaw, frame }, color) {
  const n = clamp(Math.floor(frame * CARD_HAND.length), 0, CARD_HAND.length - 1);
  if (n < CARD_OUT) return;
  const [ahead, side, height] = CARD_HAND[n];
  const turn = Math.cos(yaw) > 0 ? Math.PI / 4 : Math.PI * 3 / 4; // as duas direções da folha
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

/**
 * Desenha o roteiro no ponto `progress` (0 a 1). `width` é a largura da tela em pixels do canvas.
 * `party` é a torcida em festa ('home' ou 'away') nas cenas sem gol; `card`, a cor do cartão.
 */
export function drawStage(ctx, script, progress, tick, width, { atk, def, kits, sponsors, isLeft, party = null, card = null }, paintOver) {
  const play = getPlay(script);
  const i = clamp(Math.round(progress * play.count), 0, play.count);
  const t = i / SUB;
  const view = getViews(play, script, isLeft, width)[i];
  const moment = (script.goal ?? script.hit)?.t ?? Infinity;
  const isIn = t >= moment;
  const side = isLeft ? 'left' : 'right';
  const bulge = getBulge(play.hit, t, isLeft);
  // A trave treme quando a bola bate nela
  const quake = script.shake && isIn && t < moment + 12 ? Math.round(3 * Math.cos((t - moment) * 2.4) * (1 - (t - moment) / 12)) : 0;
  const paintGoalLayer = (which, layer) => drawGoal(ctx, which === side && quake ? { ...view, x: view.x + quake } : view, which, layer, which === side ? bulge : null);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  getSharedStadium(kits, sponsors).draw(ctx, view, tick, isIn && script.goal ? (atk === kits.home ? 'home' : 'away') : party, script.fan && t >= script.fan.from - 7 ? getStandSpot(script, isLeft) : null);
  drawCornerFlags(ctx, view, tick);
  paintGoalLayer('left', 'behind');
  paintGoalLayer('right', 'behind');

  const ball = place(play.track[i], isLeft);
  const ballV = ball.z * GROUND_TILT;
  // Atrás do gol e acima da rede, ou já na torcida, a bola fica por cima de tudo
  const depth = play.track[i].x - play.track[i].z * GROUND_TILT - FIELD.right;
  const isOver = script.hit && depth > 0 && (ball.h > GOAL.height || depth > GOAL.depth);
  const steps = [
    { v: GOAL.near + 1, draw: () => paintGoalLayer('left', 'front') },
    { v: isOver ? Infinity : ballV + (script.ballFront ?? 0), draw: () => drawFieldBall(ctx, view, { u: ball.x - ballV, v: ballV, h: ball.h, spin: (isLeft ? -1 : 1) * ball.spin }) }
  ];
  if (getSheet()) {
    Object.entries(script.actors).forEach(([id, actor], n) => {
      const spot = { ...place(play.tracks[id][i], isLeft) };
      // O campo gira, mas quem se vira para quem assiste continua de frente
      if (isLeft) spot.yaw -= spot.unturn;
      if (spot.isHopping) spot.lift += Math.abs(Math.sin(tick * 0.24 + n * 1.3)) * 9;
      const v = spot.z * GROUND_TILT;
      const [x, y] = toScreen(view, spot.x - v, v).map(Math.round);
      if (x < -60 || x > width + 60 || y < -20 || y > 340) return;
      const team = { atk, def, referee: kits.referee }[actor.team];
      const isKeeper = Boolean(actor.isKeeper);
      const index = getFrameIndex(spot.anim, spot.frame, spot.yaw);
      drawShadow(ctx, index, x + Math.round(spot.lift * 0.42), y + Math.round(spot.lift * 0.16));
      const outfit = {
        sprite: isKeeper ? team.keeper : team, look: actor.look ?? 0, isKeeper,
        number: actor.number, numberColor: getBestTextColor(team.shirt)
      };
      steps.push({ v, draw: () => {
        drawBody(ctx, index, x, Math.round(y - spot.lift), outfit);
        if (card && spot.anim === 'card') drawCard(ctx, x, y, spot, card);
      } });
    });
  }
  if (depth < WALL_GAP) drawBallShadow(ctx, view, { u: ball.x - ballV, v: ballV, h: ball.h });
  if (paintOver) steps.push({ v: Infinity, draw: () => paintOver({ ctx, view, t, isLeft, moment }) });
  steps.sort((a, b) => a.v - b.v).forEach(step => step.draw());
  ctx.restore();
  return isIn;
}

export { HEAD_AT, KICK_AT };
