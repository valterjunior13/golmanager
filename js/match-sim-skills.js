/* ==========================================================================
   PARTIDA SIMULADA: JOGADAS DE ATAQUE (Sprint 19.2c)
   Passe para trás, tabela, drible e bate-rebate. As combinadas deixam um plano em `m.target`: quem recebe
   executa de primeira, em runFirstTouch.
   ========================================================================== */

import { FIELD, GOAL, GROUND_TILT } from './visor-ground.js';
import {
  CENTER, clamp, fromPlan, getAdvance, getAngle, getDirection, getDistance, getGoalGap, getGoalLine, getOutfielders, getRival,
  getTeam, getV, getWidth, goTo, isInBox, LENGTH, mix, report, sortByDistance, startAct, startKick, toSpot
} from './match-sim-core.js';
import { cross, launch, shoot, takeBall } from './match-sim-ball.js';
import { crossFirstTime, findOwnScorer } from './match-sim-rare.js';

/** Por quanto tempo um gol ainda é creditado à jogada, em passos. */
const BUILD_TICKS = 70;
/** Daqui para fora, a bola está na ponta. */
const WIDE = 58;
const DODGE_TICKS = 15;
const DODGE_REST = 70;
const SCRAMBLE_TICKS = 130;
const SCRAMBLE_CHANCE = 0.75;
/** A que distância da bola ficam os que não disputam o rebote. */
const SCRAMBLE_SPACE = 85;

/** A linha rasteira até o ponto está limpa? */
function isLaneClear(m, side, to, margin = 24) {
  const { ball } = m;
  const angle = getAngle(ball, to);
  const distance = getDistance(ball, to);
  const [dirX, dirZ] = [Math.cos(angle), Math.sin(angle)];
  return !getTeam(m, getRival(side)).some(rival => {
    const along = clamp((rival.x - ball.x) * dirX + (rival.z - ball.z) * dirZ, 0, distance);
    return Math.hypot(ball.x + dirX * along - rival.x, ball.z + dirZ * along - rival.z) < margin;
  });
}

const lead = (mate, time) => ({ x: mate.x + mate.vx * time * 0.7, z: mate.z + mate.vz * time * 0.7 });

/* ---------- passe para trás ---------- */

/** Com a bola na ponta, dois companheiros entram na área: um na marca do pênalti, e outro na segunda trave. */
export function runSupport(m, p) {
  const { owner } = m;
  if (!owner || m.hold || owner === p || owner.side !== p.side || !p.n) return false;
  const off = getV(owner) - CENTER;
  if (Math.abs(off) < WIDE || getGoalGap(m, p.side, owner) > 340) return false;
  const order = getOutfielders(m, p.side).filter(mate => mate !== owner).reverse().indexOf(p);
  if (order > 1) return false;
  const [gap, v] = order ? [72, CENTER - Math.sign(off) * 34] : [118, CENTER + Math.sign(off) * 8];
  goTo(m, p, toSpot(getGoalLine(m, p.side) - getDirection(m, p.side) * gap, v), 6.2, 0.08);
  return true;
}

/** Da linha de fundo, rola para quem chega de frente. Devolve false sem ninguém livre. */
export function tryCutback(m, p) {
  const { ball } = m;
  const { side } = p;
  const gap = getGoalGap(m, side, ball);
  if (gap > 230 || Math.abs(getV(ball) - CENTER) < WIDE) return false;
  const [option] = getOutfielders(m, side).filter(mate => mate !== p && !mate.act && mate.stun <= 0).map(mate => {
    const to = lead(mate, getDistance(ball, mate) / 8);
    return { mate, to, gap: getGoalGap(m, side, to), off: Math.abs(getV(to) - CENTER) };
  }).filter(({ to, gap: at, off }) => at > 55 && at < 172 && off < 80 && isLaneClear(m, side, to, 17)).sort((a, b) => a.off - b.off);
  if (!option) return false;
  startKick(m, p, () => {
    launch(m, p, option.to);
    m.target = { mate: option.mate, plan: 'cutback', from: p };
    report(m, 'cutback', side);
  }, getAngle(ball, option.to));
  return true;
}

/* ---------- tabela ---------- */

/** Toca, passa pelo marcador e recebe de volta na frente. Devolve false sem parede por perto. */
export function tryOneTwo(m, p) {
  const { ball } = m;
  const { side } = p;
  const direction = getDirection(m, side);
  const ahead = mate => (mate.x - mate.z * GROUND_TILT - (p.x - p.z * GROUND_TILT)) * direction;
  const wall = getOutfielders(m, side).find(mate => {
    const distance = getDistance(p, mate);
    return mate !== p && !mate.act && mate.stun <= 0 && distance > 75 && distance < 240 && ahead(mate) > -10
      && isLaneClear(m, side, mate);
  });
  if (!wall) return false;
  const to = lead(wall, getDistance(ball, wall) / 8);
  startKick(m, p, () => {
    launch(m, p, to);
    m.target = { mate: wall, plan: 'wall', from: p };
    m.runner = { p, until: m.time + 75 };
    p.burstUntil = m.time + 75;
  }, getAngle(ball, to));
  return true;
}

/** Para onde corre quem espera a bola de volta. */
const getRunSpot = (m, p) =>
  fromPlan(m, p.side, clamp(getAdvance(m, p.side, p) + 0.12, 0.5, 0.9), mix(getWidth(p), 0.5, 0.25));

export function runRunner(m, p) {
  if (m.runner?.p !== p || m.time > m.runner.until || m.possession !== p.side) return false;
  goTo(m, p, getRunSpot(m, p), 6.6, 0.3);
  return true;
}

function returnPass(m, wall, runner) {
  const { ball } = m;
  const time = getDistance(ball, runner) / 8;
  const spot = getRunSpot(m, runner);
  const reach = Math.min(1, (6 * time) / Math.max(1, getDistance(runner, spot)));
  const to = { x: mix(runner.x, spot.x, reach), z: mix(runner.z, spot.z, reach) };
  startKick(m, wall, () => {
    launch(m, wall, to);
    m.target = { mate: runner };
    runner.burstUntil = m.time + 60;
    m.build = { side: wall.side, how: 'oneTwo', until: m.time + BUILD_TICKS + 40 };
    report(m, 'oneTwo', wall.side);
  }, getAngle(ball, to));
}

/* ---------- de primeira ---------- */

/** Executa o combinado sem dominar: chuta ou devolve. Devolve true enquanto cuida da bola. */
export function runFirstTouch(m, p) {
  const { ball, firstTouch } = m;
  if (firstTouch?.p !== p) return false;
  if (m.time > firstTouch.until) {
    m.firstTouch = null;
    return false;
  }
  if (p.kick) return true;
  const { plan, from } = firstTouch;
  m.firstTouch = null;
  if (plan === 'wall') {
    if (!m.players.includes(from) || from.act || getDistance(p, from) > 320) return false;
    returnPass(m, p, from);
    return true;
  }
  if (plan === 'shortCorner') {
    crossFirstTime(m, p, cross, shoot);
    return true;
  }
  m.build = { side: p.side, how: plan, until: m.time + BUILD_TICKS };
  const goal = { x: getGoalLine(m, p.side) + CENTER, z: CENTER / GROUND_TILT };
  const strike = () => {
    const rival = findOwnScorer(m, p.side, ball, false);
    shoot(m, p, { rival });
    if (m.shot.own) startAct(rival, 'block', 5, { speed: 5 / 12, until: 16 });
  };
  startKick(m, p, strike, getAngle(ball, goal));
  return true;
}

/* ---------- drible ---------- */

/** Corta para o lado e deixa o marcador para trás: ele passa no carrinho ou fica parado. */
export function dodge(m, p, rival) {
  const side = Math.sign(-(rival.x - p.x) * Math.sin(p.yaw) + (rival.z - p.z) * Math.cos(p.yaw)) || 1;
  const isNearEdge = Math.min(getWidth(p), 1 - getWidth(p)) < 0.12;
  p.dodge = { side: isNearEdge ? (getWidth(p) < 0.5 ? 1 : -1) * Math.sign(Math.cos(p.yaw) || 1) : -side, from: m.time };
  p.burstUntil = m.time + 45;
  rival.stun = 34;
  if (m.draw() < 0.55) {
    startAct(rival, 'slide', 8, { speed: 0.55, until: 28, face: rival.yaw });
    rival.vx *= 1.25;
    rival.vz *= 1.25;
  }
  report(m, 'dribble', p.side);
}

/** Quanto o corte vira o corpo agora, em radianos: abre e volta ao rumo. */
export function getDodgeTurn(m, p) {
  const age = p.dodge ? m.time - p.dodge.from : Infinity;
  return age < DODGE_TICKS ? p.dodge.side * Math.sin((age / DODGE_TICKS) * Math.PI) * 1.15 : 0;
}

export const isDodging = (m, p) => Boolean(p.dodge) && m.time - p.dodge.from < DODGE_TICKS;
export const canDodge = (m, p) => !p.dodge || m.time - p.dodge.from > DODGE_REST;

/* ---------- bate-rebate ---------- */

/** Rebote com gente dos dois lados na área: por alguns instantes, ninguém domina. */
export function startScramble(m, side) {
  const { ball } = m;
  if (m.scramble || !isInBox(m, side, ball)) return;
  const isNear = p => getDistance(p, ball) < 130 && !p.act;
  if (!getOutfielders(m, side).some(isNear) || !getOutfielders(m, getRival(side)).some(isNear)) return;
  if (m.draw() < SCRAMBLE_CHANCE) m.scramble = { side, until: m.time + SCRAMBLE_TICKS, touches: 0 };
}

/** No bate-rebate, dois de cada lado vão na bola, e os outros abrem espaço em volta. */
export function runScramble(m, p) {
  if (!m.scramble || m.owner || !p.n || getDistance(p, m.ball) > 140) return false;
  const { ball } = m;
  const isChasing = sortByDistance(getOutfielders(m, p.side).filter(mate => !mate.act), ball).indexOf(p) < 2;
  if (isChasing) {
    goTo(m, p, { x: ball.x + ball.vx * 6, z: ball.z + ball.vz * 6 }, 5.6, 0.4);
    return true;
  }
  const angle = getAngle(ball, p);
  goTo(m, p, { x: ball.x + Math.cos(angle) * SCRAMBLE_SPACE, z: ball.z + Math.sin(angle) * SCRAMBLE_SPACE }, 4, 0.3, angle + Math.PI);
  return true;
}

/** Um toque do bate-rebate: chute de primeira, chutão da defesa ou bola que espirra na área. */
export function playScramble(m, p) {
  const { ball, draw, scramble } = m;
  if (!scramble || !p.n) return false;
  if (m.time > scramble.until || getGoalGap(m, scramble.side, ball) > FIELD.box + 40) {
    m.scramble = null;
    return false;
  }
  scramble.touches += 1;
  if (scramble.touches === 2) report(m, 'scramble', scramble.side);
  const isEnding = scramble.touches > 1 && draw() < (p.side === scramble.side ? 0.75 : 0.35);
  if (isEnding && p.side === scramble.side) {
    m.scramble = null;
    m.target = { mate: p, plan: 'scramble', from: p };
    takeBall(m, p);
    return true;
  }
  const direction = getDirection(m, scramble.side);
  const goalLine = getGoalLine(m, scramble.side);
  if (isEnding) {
    m.scramble = null;
    const sign = getV(ball) < CENTER ? -1 : 1;
    const to = toSpot(goalLine - direction * (LENGTH * 0.3), clamp(CENTER + sign * (60 + draw() * 120), 30, 340));
    launch(m, p, to, { isHigh: true, total: Math.max(30, getDistance(ball, to) / 12) });
    report(m, 'clearance', p.side);
    startAct(p, 'block', 5, { speed: 5 / 12, face: getAngle(p, to), until: 14 });
    return true;
  }
  const to = toSpot(goalLine - direction * (40 + draw() * 90), clamp(CENTER + (draw() - 0.5) * 130, GOAL.far - 20, GOAL.near + 20));
  const angle = getAngle(ball, to);
  const speed = 4.2 + draw() * 2.2;
  Object.assign(ball, { vx: Math.cos(angle) * speed, vz: Math.sin(angle) * speed, vh: 2 + draw() * 2.2 });
  m.lastTouch = p.side;
  m.last = p;
  m.target = null;
  p.freeAt = m.time + 12;
  startAct(p, 'block', 5, { speed: 5 / 11, face: angle, until: 12 });
  return true;
}
