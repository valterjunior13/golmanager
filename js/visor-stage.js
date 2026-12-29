/* ==========================================================================
   VISOR PIXEL-ART: PALCO DAS CENAS NO CAMPO INCLINADO (Sprint 18.2)
   Uma cena é um roteiro: atores com percurso e gestos, e a bola de toque em toque. O roteiro é
   calculado uma vez, por meio quadro, e desenhado em qualquer ponto: serve ao vivo, no replay e em 2x.
   Medidas do roteiro: `s` é a distância até a linha de gol, para dentro do campo, e `v`, a largura.
   Sempre se escreve o ataque para a direita. Para a esquerda, o campo gira 180 graus: distâncias,
   velocidades e curvas ficam idênticas, e nada é espelhado na imagem.
   ========================================================================== */

import {
  createFieldCamera, createStadium, drawBallShadow, drawCornerFlags, drawFieldBall, drawGoal, FIELD, followBall,
  getNetDepth, GOAL, GROUND_TILT, toScreen
} from './visor-field.js';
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
  const path = createPath(actor.path, actor.acts?.some(act => act.anim === 'cheer'));
  const goalYaw = Math.atan2(0, 1);
  let yaw = actor.face ?? null;
  let phase = actor.phase ?? 0;
  let previous = path(0);
  let speed = 0;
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
    if (act?.face !== undefined) yaw = turnTo(yaw, act.face, 0.3);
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
    track.push({ x: spot.x, z: spot.z, yaw, anim, frame, lift, speed });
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
    const reach = touch.reach ?? FOOT;
    return { x: body.x + Math.cos(touch.yaw ?? body.yaw) * reach, z: body.z + Math.sin(touch.yaw ?? body.yaw) * reach, h: touch.h ?? 0 };
  };
  const net = { vx: 0, vz: 0, vh: 0, x: 0, z: 0, h: 0, hit: null };
  for (let i = 0; i <= count; i++) {
    const t = i / SUB;
    const leg = legs.findLast(item => t >= item.t0) ?? legs[0];
    let spot;
    if (t > goal.t && goal.t < Infinity) {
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

/** Câmera de cada meio quadro: depende do lado e da largura da tela. */
function getViews(play, script, isLeft, width) {
  const key = `${isLeft}|${width}`;
  if (!play.views.has(key)) {
    const camera = createFieldCamera();
    let lead = null;
    const goalAt = script.goal.t * SUB;
    // No voo do chute, a câmera já procura a altura do gol: ele entra em cena abaixo do letreiro
    const shotAt = script.ball.at(-1).t0 * SUB;
    const entry = place(play.track[Math.min(play.count, goalAt)], isLeft).z * GROUND_TILT;
    play.views.set(key, play.track.map((spot, i) => {
      const ball = place(spot, isLeft);
      const next = place(play.track[Math.min(play.count, i + 2)], isLeft);
      const isIn = i > goalAt + 4;
      const want = isIn ? (isLeft ? 70 : -70) : clamp((next.x - ball.x) * 9, -56, 56);
      lead = lead === null ? want : lead + (want - lead) * 0.04;
      const isShot = i > shotAt;
      followBall(camera, { x: ball.x, y: isShot ? Math.min(entry, FIELD.center + 10) - 40 : ball.z * GROUND_TILT, h: isShot ? 0 : ball.h }, lead, width, (isShot ? 1.5 : 1) / SUB);
      return { x: camera.x, y: camera.y, width };
    }));
  }
  return play.views.get(key);
}

/** O jogo corrido e as cenas usam o mesmo estádio, pintado uma vez só. */
const stadiums = { key: '', stadium: null };
export function getSharedStadium(kits, sponsors) {
  const key = JSON.stringify([kits.home.kit, kits.away.kit, sponsors]);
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

/** Desenha o roteiro no ponto `progress` (0 a 1). `width` é a largura da tela em pixels do canvas. */
export function drawStage(ctx, script, progress, tick, width, { atk, def, kits, sponsors, isLeft }) {
  const play = getPlay(script);
  const i = clamp(Math.round(progress * play.count), 0, play.count);
  const t = i / SUB;
  const view = getViews(play, script, isLeft, width)[i];
  const isIn = t >= script.goal.t;
  const side = isLeft ? 'left' : 'right';
  const bulge = getBulge(play.hit, t, isLeft);
  const paintGoalLayer = (which, layer) => drawGoal(ctx, view, which, layer, which === side ? bulge : null);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  getSharedStadium(kits, sponsors).draw(ctx, view, tick, isIn ? (atk === kits.home ? 'home' : 'away') : null);
  drawCornerFlags(ctx, view, tick);
  paintGoalLayer('left', 'behind');
  paintGoalLayer('right', 'behind');

  const ball = place(play.track[i], isLeft);
  const ballV = ball.z * GROUND_TILT;
  const steps = [
    { v: GOAL.near + 1, draw: () => paintGoalLayer('left', 'front') },
    { v: ballV + (script.ballFront ?? 0), draw: () => drawFieldBall(ctx, view, { u: ball.x - ballV, v: ballV, h: ball.h, spin: (isLeft ? -1 : 1) * ball.spin }) }
  ];
  if (getSheet()) {
    Object.entries(script.actors).forEach(([id, actor]) => {
      const spot = place(play.tracks[id][i], isLeft);
      const v = spot.z * GROUND_TILT;
      const [x, y] = toScreen(view, spot.x - v, v).map(Math.round);
      if (x < -60 || x > width + 60 || y < -20 || y > 340) return;
      const team = actor.team === 'atk' ? atk : def;
      const isKeeper = Boolean(actor.isKeeper);
      const index = getFrameIndex(spot.anim, spot.frame, spot.yaw);
      drawShadow(ctx, index, x + Math.round(spot.lift * 0.42), y + Math.round(spot.lift * 0.16));
      const outfit = {
        sprite: isKeeper ? team.keeper : team, look: actor.look ?? 0, isKeeper,
        number: actor.number, numberColor: getBestTextColor(team.shirt)
      };
      steps.push({ v, draw: () => drawBody(ctx, index, x, Math.round(y - spot.lift), outfit) });
    });
  }
  drawBallShadow(ctx, view, { u: ball.x - ballV, v: ballV, h: ball.h });
  steps.sort((a, b) => a.v - b.v).forEach(step => step.draw());
  ctx.restore();
  return isIn;
}

export { HEAD_AT, KICK_AT };
