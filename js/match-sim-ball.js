/* ==========================================================================
   PARTIDA SIMULADA: O QUE SE FAZ COM A BOLA (Sprint 19.2)
   Passe, finalização, cruzamento, disputa pelo alto e goleiro. Usado por js/match-sim-rules.js e
   js/match-sim-play.js; as contas do campo e do corpo estão em js/match-sim-core.js.
   ========================================================================== */

import { FIELD, GOAL, GROUND_TILT } from './visor-ground.js';
import {
  CENTER, clamp, drawSpread, fromPlan, getAdvance, getAngle, getDirection, getDistance, getFunds, getGoalGap, getGoalLine,
  getHunger, getJump, getKeeper, getLastLine, getOutfielders, getRival, getSurplus, getTeam, getU, getUp, getV, getWidth,
  goTo, GRAVITY, isKicking, LENGTH, mix, report, ROLL_DRAG, sortByDistance, startAct, toSpot, wrapAngle
} from './match-sim-core.js';

/** Meio das luvas em cada quadro da ponte: à frente, para o lado e de altura. Sai do gerador das folhas. */
const DIVE_GLOVES = { L: [0.6, -36.7, 41.6], R: [0.6, 36.7, 41.6] };
const STRAIGHT_GLOVES = [18, 0, 42];
/** Quadros antes da bola em que se salta para cabecear. */
const HEAD_LEAD = 11;
/** Chance de gol de um pênalti. */
const PENALTY_CHANCE = 0.76;
/** Quanto a defesa e o ataque ganham da bola alta quando chegam a tempo. */
const AERIAL_ATTACK = 0.46;
const AERIAL_DEFENSE = 0.5;

/* ---------- bola solta ---------- */

/** Onde a bola solta estará daqui a `ticks` passos. */
export function foresee({ ball }, ticks) {
  let { x, z, h, vx, vz, vh } = ball;
  for (let i = 0; i < ticks; i++) {
    x += vx;
    z += vz;
    vh -= GRAVITY;
    h += vh;
    if (h > 0) continue;
    h = 0;
    vh = vh < -1 ? -vh * 0.5 : 0;
    const speed = Math.hypot(vx, vz);
    const keep = speed > ROLL_DRAG ? 1 - ROLL_DRAG / speed : 0;
    vx *= keep;
    vz *= keep;
  }
  return { x, z, h };
}

/**
 * Solta a bola do pé de `p` até o ponto. Rasteira, com a força certa para chegar; ou, com `isHigh`, pelo alto, em
 * `total` passos, chegando à altura `height`.
 */
export function launch(m, p, to, { isHigh = false, total = 0, height = 0 } = {}) {
  const { ball } = m;
  const dx = to.x - ball.x;
  const dz = to.z - ball.z;
  const distance = Math.max(1, Math.hypot(dx, dz));
  if (isHigh) {
    const time = total || 34 + distance * 0.024;
    Object.assign(ball, { vx: dx / time, vz: dz / time, vh: (height - ball.h) / time + (GRAVITY * time) / 2 });
  } else {
    const speed = Math.sqrt((4.4 + distance * 0.003) ** 2 + 2 * ROLL_DRAG * distance);
    Object.assign(ball, { vx: (dx / distance) * speed, vz: (dz / distance) * speed, vh: 0 });
  }
  m.owner = m.hold = m.settle = null;
  m.last = p;
  m.lastTouch = p.side;
  p.freeAt = m.time + 14;
}

/** Guarda quando e onde o time recuperou a bola: é o que faz de um gol um contra-ataque. */
function noteTurnover(m, p) {
  if (m.won?.side !== p.side) m.won = { side: p.side, at: m.time, advance: getAdvance(m, p.side, p) };
}

/** `p` domina a bola. */
export function takeBall(m, p) {
  const { ball } = m;
  if (m.possession !== p.side || !m.spell) {
    m.spell = { until: m.time + 330 * m.flow[p.side].possession * (0.6 + m.draw() * 0.8) };
  }
  if (m.owner?.side !== p.side) m.presser = null;
  noteTurnover(m, p);
  m.hold = m.target = m.shot = m.aerial = null;
  m.owner = m.last = p;
  m.possession = m.lastTouch = p.side;
  p.act = null;
  ball.h = 0;
  ball.vh = 0;
  m.settle = { dx: ball.x - p.x, dz: ball.z - p.z, at: m.time };
  p.basePhase = Math.floor(p.phase * 2) / 2;
  m.carryUntil = m.time + 3 + m.draw() * 16;
}

/** O goleiro segura a bola. */
export function grabBall(m, keeper) {
  const { ball } = m;
  m.players.forEach(p => {
    if (isKicking(p)) p.kick = null;
  });
  noteTurnover(m, keeper);
  m.owner = m.last = keeper;
  m.possession = m.lastTouch = keeper.side;
  m.spell = m.shot = m.aerial = m.target = null;
  m.hold = { keeper, until: m.time + 48 + m.draw() * 20, at: m.time, x: ball.x, z: ball.z, h: ball.h, sling: null };
  ball.vx = ball.vz = ball.vh = 0;
}

/* ---------- passe ---------- */

/** Passe comum: o companheiro mais bem colocado, com a linha de passe limpa. */
function findShortPass(m, p, { isFree, isByHand }) {
  const { ball } = m;
  const { side } = p;
  const direction = getDirection(m, side);
  const rivals = getTeam(m, getRival(side));
  const { urgency, line: height } = m.flow[side];
  const isDeep = getAdvance(m, side, p) > 0.62 + height;
  const haste = urgency + getHunger(m, side) * 1.5;
  let best = null;
  for (const mate of getOutfielders(m, side)) {
    if (mate === p) continue;
    let to = { x: mate.x, z: mate.z };
    let isHigh = false;
    for (let i = 0; i < 3; i++) {
      const reach = getDistance(ball, to);
      isHigh = reach > 430;
      const time = isHigh ? 34 + reach * 0.024 : reach / 8;
      const run = getAdvance(m, side, mate) < 0.82 ? 26 + (mate.n > 3 ? getHunger(m, side) * 60 : 0) : 4;
      to = { x: mate.x + mate.vx * time * 0.6 + direction * run, z: mate.z + mate.vz * time * 0.6 };
      to = toSpot(clamp(getU(to), FIELD.left + 40, FIELD.right - 40), clamp(getV(to), FIELD.far + 16, FIELD.near - 16));
    }
    const distance = getDistance(ball, to);
    if (distance < 70 || distance > (isByHand ? 540 : 640)) continue;
    const angle = getAngle(ball, to);
    const turn = isFree ? 0 : Math.abs(wrapAngle(angle - p.yaw));
    const [dirX, dirZ] = [Math.cos(angle), Math.sin(angle)];
    const cuts = isHigh ? 0 : rivals.filter(r => {
      const along = clamp((r.x - ball.x) * dirX + (r.z - ball.z) * dirZ, 0, distance);
      return Math.hypot(ball.x + dirX * along - r.x, ball.z + dirZ * along - r.z) < 26 + along * 0.12;
    }).length;
    const space = Math.min(...rivals.map(r => getDistance(r, to)));
    const gain = getGoalGap(m, side, ball) - getGoalGap(m, side, to);
    const score = gain * (isDeep ? haste * 0.6 : 0.25 + haste * 0.6) + Math.min(space, 130) * 0.9 - cuts * 85
      - Math.max(0, turn - 1) * 90 - Math.abs(distance - 210) * 0.2 - (isHigh ? 40 : 0) + m.draw() * 90;
    if (!best || score > best.score) best = { score, mate, to, isHigh, distance, turn };
  }
  return best;
}

/** Bola enfiada: com espaço nas costas da zaga, o atacante parte e a bola vai na frente dele. */
function findThroughBall(m, p, isFree, best) {
  const { ball } = m;
  const { side } = p;
  const hunger = getHunger(m, side);
  if (hunger <= 0.15 || getAdvance(m, side, p) >= 0.72) return best;
  const line = getLastLine(m, side);
  const rivals = getOutfielders(m, getRival(side));
  for (const mate of getOutfielders(m, side)) {
    if (mate === p || mate.n < 4 || mate.stun > 0) continue;
    let to = null;
    let time = 30;
    for (let i = 0; i < 3; i++) {
      const advance = Math.max(getAdvance(m, side, mate), 1 - line / LENGTH) + ((5.2 * time) / LENGTH) * 0.9;
      to = fromPlan(m, side, Math.min(0.81, advance), mix(getWidth(mate), 0.5, 0.3));
      time = 26 + getDistance(ball, to) * 0.03;
    }
    const distance = getDistance(ball, to);
    if (distance < 150 || distance > 900 || m.draw() > 0.35 + hunger * 0.6) continue;
    const space = Math.min(...rivals.map(r => getDistance(r, to)));
    const score = 90 + hunger * 150 + Math.min(space, 200) * 0.6 + m.draw() * 60;
    if (best && score <= best.score) continue;
    const turn = isFree ? 0 : Math.abs(wrapAngle(getAngle(ball, to) - p.yaw));
    best = { score, mate, to, isHigh: true, distance, turn, isThrough: true, total: time };
  }
  return best;
}

/** `isFree`: bola parada, sem ninguém para virar o corpo; `isThrowIn` e `isByHand`: com as mãos. Devolve null sem opção. */
export function pickPass(m, p, { isFree = false, isThrowIn = false, isByHand = false } = {}) {
  const best = findShortPass(m, p, { isFree, isByHand });
  return isThrowIn || isByHand ? best : findThroughBall(m, p, isFree, best);
}

/** `pressure`, de 0 a 1, é o aperto em quem passa: quanto maior, mais a bola sai torta. */
export function playPass(m, p, pass, pressure) {
  const { ball } = m;
  const loose = Math.exp(getSurplus(m, p.side) * 14);
  const calm = Math.max(0.35, 1 - getHunger(m, p.side) * 0.5);
  const error = (0.035 + pressure * 0.05 + (pass.isHigh ? 0.03 : 0)) * loose * calm * drawSpread(m);
  const angle = getAngle(ball, pass.to) + error;
  const distance = pass.distance * (1 + drawSpread(m) * 0.06);
  const to = { x: ball.x + Math.cos(angle) * distance, z: ball.z + Math.sin(angle) * distance };
  launch(m, p, to, { isHigh: pass.isHigh, total: pass.total ?? 0 });
  m.target = { mate: pass.mate };
  if (!pass.isThrough) return;
  pass.mate.burstUntil = m.time + 80;
  report(m, 'through', p.side);
}

/* ---------- finalização ---------- */

/** Qualidade da posição, pela distância e pelo ângulo. */
export const getShotQuality = (m, side, point) =>
  clamp(0.42 * Math.exp(-getGoalGap(m, side, point) / 170) * Math.exp(-Math.abs(getV(point) - CENTER) / 150), 0.02, 0.4);

/**
 * Decide a finalização. O ataque calculado pelo motor se acumula a cada passo e só é gasto aqui, na medida exata da
 * chance: por isso a soma de gols por partida é a do motor, e a hora do gol é a da jogada.
 */
function decideShot(m, p, { isHeader, isPenalty }) {
  const { side } = p;
  const weight = clamp((isPenalty ? 1 : getShotQuality(m, side, m.ball)) / 0.16, 0.56, 1.25) * (isHeader ? 0.9 : 1);
  const chance = isPenalty ? PENALTY_CHANCE : clamp(1 - Math.exp(-Math.max(0, getFunds(m, side)) * weight), 0.004, 0.8);
  const isGoal = m.draw() < chance && m.score[side] < m.options.maxGoals;
  m.credit[side] -= chance;
  const luck = m.draw();
  if (isGoal) return 'goal';
  if (luck < 0.5) return 'save';
  return luck < 0.59 ? 'post' : 'wide';
}

/** Ponto do gol a que a bola vai, [largura, altura], conforme o desfecho. */
function aimShot(m, outcome, keeperV) {
  const { draw } = m;
  const sign = draw() < 0.5 ? -1 : 1;
  if (outcome === 'goal') {
    const far = keeperV > CENTER ? -1 : 1;
    const corner = draw() < 0.75 ? far : -far;
    return [CENTER + corner * (24 + draw() * 14), draw() < 0.55 ? draw() * 12 : 18 + draw() * 34];
  }
  if (outcome === 'save') {
    const reach = draw() < 0.3 ? draw() * 10 : 22 + draw() * 26;
    return [clamp(keeperV + sign * reach, GOAL.far + 8, GOAL.near - 8), 8 + draw() * 40];
  }
  if (outcome === 'post') {
    const isBar = draw() < 0.35;
    const post = sign < 0 ? GOAL.far : GOAL.near;
    return isBar ? [GOAL.far + 18 + draw() * 58, GOAL.height] : [post, 8 + draw() * 40];
  }
  const isOver = draw() < 0.45;
  if (isOver) return [GOAL.far + draw() * 94, GOAL.height + 8 + draw() * 30];
  return [sign < 0 ? GOAL.far - 9 - draw() * 34 : GOAL.near + 9 + draw() * 34, draw() * 40];
}

export function shoot(m, p, { isHeader = false, isPenalty = false } = {}) {
  const { ball } = m;
  const { side } = p;
  const keeper = getKeeper(m, getRival(side));
  const outcome = decideShot(m, p, { isHeader, isPenalty });
  const gap = getGoalGap(m, side, ball);
  const [v, h] = aimShot(m, outcome, getV(keeper));
  const to = toSpot(getGoalLine(m, side), v);
  const distance = getDistance(ball, to);
  const power = isHeader ? 10.5 : 15 + Math.min(3, distance / 150);
  const time = Math.max(7, distance / power);
  launch(m, p, to, { isHigh: true, total: time, height: h });
  m.shot = { by: p, side, outcome, v, h, gap, isHeader, isPenalty, at: m.time + time, passed: new Set() };
  m.stats.shots[side] += 1;
  report(m, isHeader ? 'header' : 'shot', side, { outcome, by: p });
  prepareKeeper(m, keeper, time);
}

/** O goleiro escolhe como ir na bola: parado, se ela vem nele, ou de ponte, chegando junto com ela. */
function prepareKeeper(m, keeper, time) {
  const { shot } = m;
  const direction = getDirection(m, keeper.side);
  shot.keeper = keeper;
  shot.plane = getGoalLine(m, shot.side) + direction * 11;
  shot.move = null;
  const isFarOff = shot.h > GOAL.height + 6 || Math.abs(shot.v - CENTER) > 75;
  if (shot.outcome === 'wide' && isFarOff) return;

  const spot = toSpot(shot.plane, shot.v);
  const face = direction < 0 ? Math.PI * 0.875 : -Math.PI * 0.125;
  const reach = shot.v - getV(keeper);
  const isStraight = Math.abs(reach) < 16;
  const side = (direction < 0 ? reach < 0 : reach > 0) ? 'R' : 'L';
  const yaw = Math.round(face / (Math.PI / 8)) * (Math.PI / 8); // a direção em que ele é desenhado
  const glove = isStraight ? STRAIGHT_GLOVES : DIVE_GLOVES[side];
  const ahead = glove[0] + 4;
  const across = glove[1] * 1.1;
  let root = {
    x: spot.x - Math.cos(yaw) * ahead + Math.sin(yaw) * across,
    z: spot.z - Math.sin(yaw) * ahead - Math.cos(yaw) * across
  };
  // Sem defesa, ele vai na bola e não chega
  if (shot.outcome !== 'save') root = { x: mix(keeper.x, root.x, 0.62), z: mix(keeper.z, root.z, 0.62) };
  shot.move = {
    root, side, isStraight, face, from: null, rise: shot.h > 26 ? 1 : 0.3,
    start: m.time + Math.max(1, time - (isStraight ? 5 : 9)), end: m.time + time
  };
}

const getDiveFrame = t => {
  if (t < 8) return t * 0.75;
  return t < 19 ? 6 + (t - 8) * 0.27 : Math.min(11.5, 9 + (t - 19) * 0.8);
};
const getDiveLift = rise => t => {
  if (t < 4) return 0;
  if (t < 8) return (t - 4) * 2.4 * rise;
  const fall = Math.min(1, (t - 8) / 11);
  return 9.6 * rise + Math.sin(fall * Math.PI) * 6 * rise - fall * fall * (14 + 9.6 * rise);
};

/** O goleiro na finalização em curso. Devolve false se ele não vai na bola. */
export function runKeeper(m, keeper) {
  const plan = m.shot?.move;
  if (!plan) return false;
  const { root, side, face, isStraight } = plan;
  if (m.time < plan.start) {
    goTo(m, keeper, { x: mix(keeper.x, root.x, 0.25), z: mix(keeper.z, root.z, 0.25) }, 3.6, 0.2, face);
    return true;
  }
  if (!plan.from) {
    plan.from = { x: keeper.x, z: keeper.z, t: m.time };
    if (isStraight) {
      const isHigh = m.shot.h > 46;
      startAct(keeper, isHigh ? 'reach' : 'catch', isHigh ? 8 : 14, { face, until: 26 });
    } else {
      startAct(keeper, `dive${side}`, 12, {
        face, step: getDiveFrame, lift: getDiveLift(plan.rise), until: 34, then: () => getUp(keeper, side)
      });
    }
  }
  if (m.time <= plan.end + 1) {
    const t = clamp((m.time - plan.from.t) / Math.max(1, plan.end - plan.from.t), 0, 1);
    const eased = t * (2 - t);
    Object.assign(keeper, {
      x: mix(plan.from.x, root.x, eased), z: mix(plan.from.z, root.z, eased), vx: 0, vz: 0, speed: 0
    });
  }
  return true;
}

/* ---------- bola alta na área ---------- */

/** Cruza para a área: um de cada lado sobe. Devolve false se não há ninguém lá. */
export function cross(m, p) {
  const { ball, draw } = m;
  const { side } = p;
  const getOrder = mate => Math.abs(getV(mate) - CENTER) + getGoalGap(m, side, mate) * 0.4;
  const attacker = getOutfielders(m, side)
    .filter(mate => mate !== p && getGoalGap(m, side, mate) < 300)
    .sort((a, b) => getOrder(a) - getOrder(b) + (draw() - 0.5) * 50)[0];
  if (!attacker) return false;

  const gap = 48 + draw() * 62;
  const spot = toSpot(getGoalLine(m, side) - getDirection(m, side) * gap, CENTER + (draw() - 0.5) * 84);
  const time = 32 + getDistance(ball, spot) * 0.03;
  const [defender] = sortByDistance(getOutfielders(m, getRival(side)).filter(rival => rival.stun <= 0), spot);
  launch(m, p, spot, { isHigh: true, total: time, height: 56 });

  const getArrival = player => Math.exp(-Math.max(0, getDistance(player, spot) - 5.6 * time) / 25);
  const attack = getArrival(attacker) * AERIAL_ATTACK;
  const defense = defender ? getArrival(defender) * AERIAL_DEFENSE : 0;
  const keeping = gap < 75 ? 0.22 : 0.06;
  const luck = draw() * Math.max(1, attack + defense + keeping);
  const keeper = getKeeper(m, getRival(side));
  let winner = null;
  if (luck < attack) winner = attacker;
  else if (luck < attack + defense) winner = defender;
  else if (luck < attack + defense + keeping) winner = keeper;
  m.aerial = { spot, at: m.time + time, attacker, defender, keeper, winner, isUp: false };
  m.target = null;
  report(m, 'cross', side);
  return true;
}

function jumpForBall(m, { attacker, defender, keeper, winner, spot }) {
  const goal = { x: getGoalLine(m, attacker.side) + CENTER, z: CENTER / GROUND_TILT };
  const face = getAngle(spot, goal);
  if (getDistance(attacker, spot) < 75) startAct(attacker, 'head', 16, { speed: 0.66, face, lift: getJump(14) });
  if (defender && getDistance(defender, spot) < 75) {
    startAct(defender, 'head', 16, { speed: 0.66, face: face + Math.PI, lift: getJump(14) });
  }
  if (winner === keeper) startAct(keeper, 'reach', 8, { speed: 0.6, until: 20, lift: getJump(12) });
}

/** A bola alta chega: quem ganhou a disputa cabeceia, afasta ou, se for o goleiro, segura. */
export function runAerial(m) {
  const { aerial, ball, draw } = m;
  if (!aerial) return;
  const left = aerial.at - m.time;
  if (left <= HEAD_LEAD && !aerial.isUp) {
    aerial.isUp = true;
    jumpForBall(m, aerial);
  }
  if (left > 0) return;

  m.aerial = null;
  const { attacker, keeper, winner, spot } = aerial;
  if (!winner || getDistance(winner, spot) > 42) return;
  if (winner === keeper) {
    ball.h = 40;
    grabBall(m, keeper);
    return;
  }
  if (winner === attacker) {
    shoot(m, attacker, { isHeader: true });
    return;
  }
  // O defensor afasta para o lado: às vezes, pela linha de fundo
  const sign = getV(spot) < CENTER ? -1 : 1;
  const goalLine = getGoalLine(m, attacker.side);
  const direction = getDirection(m, attacker.side);
  const isBack = draw() < 0.45;
  const u = isBack ? goalLine + direction * 40 : goalLine - direction * (210 + draw() * 160);
  const to = toSpot(u, clamp(CENTER + sign * (80 + draw() * 130), -30, 400));
  launch(m, winner, to, { isHigh: true, total: Math.max(30, getDistance(ball, toSpot(u, CENTER)) / 13) });
  report(m, 'clearance', winner.side);
}
