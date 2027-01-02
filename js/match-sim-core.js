/* ==========================================================================
   PARTIDA SIMULADA: CAMPO, JOGADORES E MOVIMENTO (Sprint 19.2)
   Base da simulação de js/match-sim.js. Módulo puro: sem DOM e com sorteio próprio, nunca Math.random.
   Contas no plano do chão, em pixels: `x` é a posição na tela e `z`, a profundidade sem a inclinação.
   `u` é a distância ao longo do campo e `v`, a largura. O tempo anda em passos de 1/30 de segundo.
   `m` é a partida: o objeto criado em createMatchSim e mudado por todos estes módulos.
   ========================================================================== */

import { FIELD, GOAL, GROUND_TILT } from './visor-ground.js';

export const GRAVITY = 0.31;
export const ROLL_DRAG = 0.085;
export const LENGTH = FIELD.right - FIELD.left;
export const WIDTH = FIELD.near - FIELD.far;
export const CENTER = FIELD.center;
/** Quadro do chute em que o pé encontra a bola, e a duração do movimento. */
export const KICK_AT = 5;
const KICK_LEN = 16;
/** Distância percorrida num ciclo de passadas. */
const STRIDE = 75.7;
const PACES = { walk: 0.45, jog: 0.72, run: 1 };

/** O goleiro e cinco de linha: [avanço, largura], do próprio gol ao do adversário e do lado de lá ao de cá. */
export const FORMATION = [[0.02, 0.5], [0.2, 0.27], [0.2, 0.73], [0.38, 0.5], [0.57, 0.22], [0.57, 0.78]];

/** Meio das mãos na bola segura junto ao corpo: à frente, para o lado e de altura. Sai do gerador das folhas. */
export const HOLD_HANDS = [13.1, 0, 44.4];

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const mix = (a, b, t) => a + (b - a) * t;
export const wrapAngle = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
export const turnTo = (from, to, max) => from + clamp(wrapAngle(to - from), -max, max);
export const getU = point => point.x - point.z * GROUND_TILT;
export const getV = point => point.z * GROUND_TILT;
export const toSpot = (u, v) => ({ x: u + v, z: v / GROUND_TILT });
/** Sem Math.hypot, que é bem mais lento: esta é a conta mais repetida da simulação. */
export const getDistance = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
export const getAngle = (from, to) => Math.atan2(to.z - from.z, to.x - from.x);
export const getRival = side => (side === 'home' ? 'away' : 'home');

/** Sorteio próprio da partida: a mesma semente dá sempre os mesmos números. */
export function createDraw(seed) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Sorteio em torno de zero, com valores grandes mais raros. */
export const drawSpread = m => (m.draw() + m.draw() + m.draw() + m.draw() - 2) * 0.87;

/* ---------- lugares do campo, conforme o lado que cada time ataca ---------- */

/** 1 se o time ataca para a direita, e -1 para a esquerda. */
export const getDirection = (m, side) => (side === 'home' ? m.homeDirection : -m.homeDirection);
/** Linha de gol que o time ataca. */
export const getGoalLine = (m, side) => (getDirection(m, side) > 0 ? FIELD.right : FIELD.left);
/** Quanto do campo o ponto já venceu, de 0 (o próprio gol) a 1. */
export function getAdvance(m, side, point) {
  const along = (getU(point) - FIELD.left) / LENGTH;
  return getDirection(m, side) > 0 ? along : 1 - along;
}
/** Distância até a linha de gol que o time ataca. */
export const getGoalGap = (m, side, point) => (1 - getAdvance(m, side, point)) * LENGTH;
export function fromPlan(m, side, advance, width) {
  return toSpot(FIELD.left + (getDirection(m, side) > 0 ? advance : 1 - advance) * LENGTH, FIELD.far + width * WIDTH);
}
export const getWidth = point => (getV(point) - FIELD.far) / WIDTH;
/** O ponto está na área que o time ataca? */
export const isInBox = (m, side, point) =>
  getGoalGap(m, side, point) < FIELD.box && getV(point) > FIELD.boxFar && getV(point) < FIELD.boxNear;

/** O goleiro pode pegar com as mãos neste ponto? Só dentro da própria área. */
export const isHandsZone = (m, keeper, point) => isInBox(m, getRival(keeper.side), point);

export const getTeam = (m, side) => m.players.filter(p => p.side === side);
export const getOutfielders = (m, side) => m.players.filter(p => p.side === side && p.n);
export const getKeeper = (m, side) => m.players.find(p => p.side === side && !p.n);
export const sortByDistance = (list, point) => list.sort((a, b) => getDistance(a, point) - getDistance(b, point));

/** O Painel Dev pediu para ver este lance? Aí ele acontece sempre que a jogada permite. */
export const isWished = (m, name) => m.options.wish === name;

/** Anota um lance da partida. js/match-field.js lê a lista, na ordem. */
export function report(m, type, side, details = {}) {
  m.log.push({ type, side, tick: m.time, ...details });
}

/* ---------- ritmo ---------- */

/** Quanto o time passou da posse que a postura pede. */
export function getSurplus(m, side) {
  const { held, ticks } = m.stats;
  if (ticks < 250) return 0;
  const wanted = 0.5 + (m.flow[side].possession - 0.5) * 1.9;
  return clamp(held[side] / Math.max(1, held.home + held.away) - wanted, -0.22, 0.22);
}

/** Ataque que o motor calculou e ainda não virou finalização, com um adiantamento para quem tem menos a bola. */
export const getFunds = (m, side) =>
  m.credit[side] + m.pace[side] * (0.24 + (0.5 - m.flow[side].possession) * 2.4 + 0.24 * (1 - m.minute / 90));

/** Fome de gol, de 0 a 2,6: cresce com esse ataque guardado e puxa o time para a frente. */
export function getHunger(m, side) {
  const funds = getFunds(m, side);
  const space = funds > 0.2 ? Math.max(0, m.flow[getRival(side)].line) * 12 : 0;
  return clamp((funds - 0.15) * 1.8 + space, 0, 2.6);
}

/* ---------- corpo ---------- */

/** Aparência fixa de cada jogador, entre as da folha. */
export const getLook = (side, n) => (n % 3) + (side === 'home' ? 0 : 2);

export function createPlayer(m, side, n) {
  const [advance, width] = FORMATION[n];
  return {
    ...fromPlan(m, side, clamp(advance * 0.8, 0.02, 0.46), width),
    side, n, look: getLook(side, n), role: n, // `role`: lugar no time, que muda quando ele cobre um expulso
    vx: 0, vz: 0, speed: 0, yaw: side === 'home' ? 0 : Math.PI, phase: m.draw(), anim: 'stand', frame: 0, lift: 0,
    act: null, kick: null, stun: 0, drift: m.draw() * 6, isIdle: false, isBooked: false, duel: null, dodge: null,
    freeAt: 0, // até quando não disputa a bola que acabou de soltar
    burstUntil: -Infinity, wallUntil: -Infinity, holdingUntil: -Infinity, shieldUntil: -Infinity
  };
}

export const createReferee = () => ({
  ...toSpot(FIELD.middle - 60, CENTER - 60), isReferee: true, look: 0, n: 0,
  vx: 0, vz: 0, speed: 0, yaw: 0, phase: 0, anim: 'stand', frame: 0, lift: 0, act: null, isIdle: false
});

/** Leva o corpo à velocidade pedida, sem tranco. */
export function move(p, wantedX, wantedZ) {
  const dx = (wantedX - p.vx) * 0.17;
  const dz = (wantedZ - p.vz) * 0.17;
  const change = Math.hypot(dx, dz);
  const scale = change > 0.6 ? 0.6 / change : 1;
  p.vx += dx * scale;
  p.vz += dz * scale;
  p.x += p.vx;
  p.z += p.vz;
  p.speed = Math.hypot(p.vx, p.vz);
  if (p.speed > 0.5) p.yaw = turnTo(p.yaw, Math.atan2(p.vz, p.vx), 0.3);
}

/** Corre até o ponto, desviando de quem está no caminho. Devolve a distância que falta. */
export function goTo(m, p, target, max = 5.4, gain = 0.06, face = null) {
  const dx = target.x - p.x;
  const dz = target.z - p.z;
  const distance = Math.hypot(dx, dz);
  p.isIdle = p.isIdle ? distance < 26 : distance < 9;
  const top = max * (m.flow?.[p.side]?.legs ?? 1);
  let pace = p.isIdle ? 0 : clamp(distance * gain, 0.9, top);
  if (p.stun > 0) pace *= 0.35;
  let wantedX = distance ? (dx / distance) * pace : 0;
  let wantedZ = distance ? (dz / distance) * pace : 0;
  if (!p.isReferee) {
    for (const other of m.players) {
      const near = other === p ? 0 : getDistance(p, other);
      if (near > 30 || !near) continue;
      wantedX += ((p.x - other.x) / near) * (1 - near / 30) * 1.9;
      wantedZ += ((p.z - other.z) / near) * (1 - near / 30) * 1.9;
    }
  }
  move(p, wantedX, wantedZ);
  if (face !== null && p.speed < 0.8) p.yaw = turnTo(p.yaw, face, 0.2);
  return distance;
}

/**
 * Começa um gesto de `len` quadros. `speed`: quadros por passo; `until`: quando acaba; `face`: para onde olha;
 * `step` e `lift`: quadro e altura do corpo em cada passo; `then`: o que vem depois; `isDown`: está no chão, e nada o tira dali.
 */
export function startAct(p, anim, len, options = {}) {
  p.act = { anim, len, t: 0, speed: 1, ...options };
}

/** Altura de um salto que chega a `height`. */
export function getJump(height) {
  const push = Math.sqrt(2 * GRAVITY * height);
  return t => Math.max(0, push * (t - 1.1) - (GRAVITY / 2) * (t - 1.1) ** 2);
}

export const getUp = (p, side) =>
  startAct(p, `rise${side}`, 10, { speed: 0.72, face: p.yaw, lift: t => -14 * Math.max(0, 1 - t / 5.5) });

function poseAct(p) {
  const { act } = p;
  act.t += 1;
  const frame = act.step ? act.step(act.t) : act.t * act.speed;
  p.anim = act.anim;
  p.frame = (Math.floor(clamp(frame, 0, act.len - 0.5)) + 0.5) / act.len;
  p.lift = act.lift ? act.lift(act.t) : 0;
  if (act.face !== undefined) p.yaw = turnTo(p.yaw, act.face, 0.35);
  if (act.t < (act.until ?? act.len / act.speed)) return;
  p.act = null;
  act.then?.();
}

function poseStill(m, p) {
  const isHolding = p.holdingUntil > m.time;
  const isInWall = p.wallUntil > m.time;
  p.frame = 0;
  if (p.speed < 0.6 && (isHolding || isInWall)) {
    p.anim = isHolding ? 'hold' : 'guard';
    if (isInWall) p.yaw = turnTo(p.yaw, getAngle(p, m.ball), 0.2);
    return;
  }
  p.anim = p.n === 0 && getDistance(p, m.ball) < 420 ? 'ready' : 'stand';
  p.yaw = turnTo(p.yaw, getAngle(p, m.ball), 0.12);
}

/** Escolhe o desenho do corpo: o gesto em curso, o chute, parado ou a passada certa para a velocidade. */
export function pose(m, p) {
  if (p.stun > 0) p.stun -= 1;
  p.lift = 0;
  if (p.act) {
    poseAct(p);
    return;
  }
  if (p.kick) {
    p.anim = 'kick';
    p.frame = (Math.min(KICK_LEN - 1, Math.floor(p.kick.t)) + 0.5) / KICK_LEN;
    return;
  }
  if (p.shieldUntil > m.time) {
    p.anim = 'shield';
    p.frame = (m.time * 0.03) % 1;
    return;
  }
  const isPosed = p.holdingUntil > m.time || p.wallUntil > m.time;
  if (p.speed < (isPosed ? 0.6 : 0.45)) {
    poseStill(m, p);
    return;
  }
  if (p.speed > (p.anim === 'run' ? 3.7 : 4.1)) p.anim = 'run';
  else p.anim = p.speed < (p.anim === 'walk' ? 2.4 : 2.1) ? 'walk' : 'jog';
  p.phase += p.speed / (STRIDE * PACES[p.anim]);
  p.frame = p.phase;
  if (p.duel?.until > m.time && p.speed > 2.6) p.anim = p.duel.side > 0 ? 'duelR' : 'duelL';
}

/** Comemoração de quem fez o gol: corre de braços abertos e, ao parar, pula virado para a torcida. */
export function poseCheer(m, p) {
  p.anim = 'cheer';
  p.frame = p.phase;
  p.lift = 0;
  if (p.speed >= 1.4) return;
  p.anim = 'hail';
  p.lift = Math.abs(Math.sin(m.time * 0.24 + p.drift)) * 9;
  p.yaw = turnTo(p.yaw, Math.PI / 2, 0.2);
}

/** Chute do corpo: cinco quadros até o pé encontrar a bola, quando `strike` acontece. */
export function startKick(m, p, strike, face) {
  const { ball } = m;
  const heading = p.speed > 0.6 ? Math.atan2(p.vz, p.vx) : p.yaw;
  const roll = m.owner === p ? Math.hypot(ball.vx, ball.vz) * 0.5 : 0;
  const meet = { x: ball.x + Math.cos(heading) * roll * KICK_AT, z: ball.z + Math.sin(heading) * roll * KICK_AT };
  p.act = null;
  p.kick = {
    t: 0, yaw: face, meet, strike, from: { x: p.x, z: p.z }, ballFrom: { x: ball.x, z: ball.z, h: ball.h },
    to: { x: meet.x - Math.cos(face) * 16, z: meet.z - Math.sin(face) * 16 }
  };
}

export function runKick(m, p) {
  const { ball } = m;
  const { kick } = p;
  const isBefore = kick.t < KICK_AT;
  kick.t += 1;
  p.yaw = turnTo(p.yaw, kick.yaw, 0.6);
  if (isBefore) {
    const t = Math.min(1, kick.t / KICK_AT);
    const x = mix(kick.from.x, kick.to.x, t);
    const z = mix(kick.from.z, kick.to.z, t);
    Object.assign(p, { vx: x - p.x, vz: z - p.z, x, z });
    ball.x = mix(kick.ballFrom.x, kick.meet.x, t);
    ball.z = mix(kick.ballFrom.z, kick.meet.z, t);
    ball.h = kick.ballFrom.h * (1 - t);
    if (kick.t >= KICK_AT) {
      p.stun = 10;
      kick.strike();
    }
  } else {
    p.vx *= 0.8;
    p.vz *= 0.8;
    p.x += p.vx;
    p.z += p.vz;
  }
  p.speed = Math.hypot(p.vx, p.vz);
  if (kick.t >= KICK_LEN) p.kick = null;
}

export const isKicking = p => Boolean(p.kick && p.kick.t < KICK_AT);

/** Bola nas mãos, no ponto certo do quadro. */
export function putInHands({ ball }, p, [ahead, side, height]) {
  ball.x = p.x + Math.cos(p.yaw) * ahead - Math.sin(p.yaw) * side;
  ball.z = p.z + Math.sin(p.yaw) * ahead + Math.cos(p.yaw) * side;
  ball.h = height - 6;
  ball.vx = ball.vz = ball.vh = 0;
}

/* ---------- lugar de cada um ---------- */

/** Distância até o gol da última linha do rival: o penúltimo defensor, a bola ou o meio do campo. Não há impedimento. */
export function getLastLine(m, side) {
  const second = getTeam(m, getRival(side)).map(p => getGoalGap(m, side, p)).sort((a, b) => a - b)[1];
  return Math.min(second, getGoalGap(m, side, m.ball), LENGTH / 2);
}

export function getKeeperSpot(m, { side }) {
  const away = 1 - clamp((getAdvance(m, side, m.ball) - 0.1) / 0.6, 0, 1);
  const v = clamp(mix(CENTER, getV(m.ball), 0.3), GOAL.far + 16, GOAL.near - 16);
  const advance = m.phase?.type === 'penalty' ? 0.004 : mix(0.08, 0.012, away);
  return toSpot(getDirection(m, side) > 0 ? FIELD.left + advance * LENGTH : FIELD.right - advance * LENGTH, v);
}

/** Onde o jogador de linha se coloca, com e sem a bola, a partir da formação, da postura e do lugar da bola. */
export function getStation(m, p, isAttacking, ball = m.ball) {
  const { side } = p;
  const [baseAdvance, baseWidth] = FORMATION[p.role];
  const progress = clamp(getAdvance(m, side, ball), 0, 1);
  const { line } = m.flow[side];
  const isForward = p.role > 3;
  const place = isAttacking ? baseAdvance * 0.78 + progress * 0.64 - 0.06 : baseAdvance * 0.6 + progress * 0.52 - 0.08;
  let eager = 0;
  if (isAttacking) eager = getHunger(m, side) * 0.16;
  else if (isForward) eager = getHunger(m, side) * 0.17;
  let advance = clamp(
    place + line * (isAttacking ? 0.45 : 1) + eager + Math.sin(m.time * 0.021 + p.drift) * 0.014, 0.07, 0.93
  );
  let width = clamp(
    mix(baseWidth, getWidth(ball), isAttacking ? 0.14 : 0.34) + Math.cos(m.time * 0.017 + p.drift * 2) * 0.03, 0.05, 0.95
  );
  if (isAttacking && isForward && progress > 0.7) {
    const isAlone = !getOutfielders(m, side).some(mate => mate !== p && mate.role > 3);
    advance = Math.max(advance, 0.86 + (p.role - 4) * 0.03);
    width = isAlone ? 0.5 : p.role === 4 ? 0.4 : 0.6;
  }
  if (isAttacking) {
    // O ataque espera na altura da zaga, em vez de acampar na frente do goleiro
    const front = 1 - (getLastLine(m, side) + 6) / LENGTH;
    if (advance > front && advance > 0.5) advance = Math.max(0.5, front);
  }
  return fromPlan(m, side, advance, width);
}
