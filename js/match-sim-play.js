/* ==========================================================================
   PARTIDA SIMULADA: BOLA ROLANDO (Sprint 19.2)
   Quem conduz, quem marca, quem disputa a bola solta e o que o goleiro faz com ela nas mãos.
   ========================================================================== */

import { FIELD, GOAL, GROUND_TILT } from './visor-ground.js';
import {
  CENTER, clamp, drawSpread, fromPlan, getAdvance, getAngle, getDirection, getDistance, getFunds, getGoalGap, getGoalLine,
  getHunger, getKeeperSpot, getOutfielders, getRival, getStation, getSurplus, getTeam, getU, getV, getWidth, goTo, GRAVITY,
  HOLD_HANDS, isHandsZone, isInBox, isKicking, mix, move, putInHands, report, ROLL_DRAG, runKick, sortByDistance, startAct, startKick, toSpot,
  turnTo, wrapAngle
} from './match-sim-core.js';
import {
  cross, foresee, getShotQuality, grabBall, launch, pickPass, playPass, runAerial, shoot, takeBall
} from './match-sim-ball.js';
import { isFacingKeeper, runKeeper, runLineSaver, runRush, watchRush } from './match-sim-keeper.js';
import { getFinishSpot, getStallSpot, runStall } from './match-sim-rare.js';
import { ARM_SPEED, callFoul, checkOut, RELEASE } from './match-sim-rules.js';
import {
  canDodge, dodge, getDodgeTurn, isDodging, playScramble, runFirstTouch, runRunner, runScramble, runSupport, startScramble,
  tryCutback, tryOneTwo
} from './match-sim-skills.js';

/** Meio das mãos em cada quadro da reposição do goleiro com o braço. Sai do gerador das folhas. */
const SLING_HANDS = [
  [13.1, 4.4, 44.4], [11.1, 5, 38.4], [-2.1, 6.4, 31.5], [-15.2, 7.8, 39.5], [-16.7, 8.4, 46.5], [-14.6, 7.9, 53.7],
  [-4.2, 7.1, 62.5], [3, 6.7, 63.3], [16.6, 6.6, 54.7]
];
/** Meio das luvas em cada quadro da ponte para a direita; para a esquerda, o lado se inverte. Sai do gerador das folhas. */
const DIVE_HANDS = [
  [17, 0, 35], [19, 1.7, 40.5], [18.4, 8.6, 49.8], [15.7, 13.8, 52.9], [13.3, 20.3, 52.9], [6, 32.1, 47.4], [0.6, 36.7, 41.6],
  [0.6, 36.7, 41.6], [0.6, 36.7, 41.6], [0.6, 36.7, 41.6], [5.7, 34.2, 36.7], [9.1, 30.4, 32.1]
];
/** Distância entre o corpo e a bola na condução. */
const TOUCH = 12;
const DRIBBLE = 4.7;
/** De fora da área, chuta-se menos: o time procura um lugar melhor. */
const FAR_WISH = 0.2;
/** Chances por decisão: rolar para trás, da linha de fundo, e tabelar com o marcador por perto. */
const CUTBACK_CHANCE = 0.75;
const ONE_TWO_CHANCE = 0.3;
/** Chance por passo de driblar o marcador que chega. */
const DODGE_CHANCE = 0.05;
/** Mais longe do corpo que isso, o goleiro rebate em vez de segurar. */
const CATCH_REACH = 52;
/** Por quanto tempo os atacantes correm mais para alcançar o rebote, em passos. */
const REBOUND_TICKS = 45;

/* ---------- com a bola ---------- */

/** Pela ponta, parte das jogadas vai até a linha de fundo, em vez de fechar para o gol. */
const isGoingWide = (m, p) =>
  Math.abs(getV(p) - CENTER) > 58 && getGoalGap(m, p.side, p) > 95 && Math.sin(m.spell.until + p.drift) > -0.3;

/** Rumo de quem conduz: para a frente, fechando no gol perto dele, e desviando dos marcadores. */
function steer(m, p, rivals) {
  const { side } = p;
  const direction = getDirection(m, side);
  const advance = getAdvance(m, side, p);
  const width = getWidth(p);
  let x = direction;
  let z = (0.5 - width) * 0.2;
  if (advance > 0.66) {
    const goal = { x: getGoalLine(m, side) + CENTER, z: CENTER / GROUND_TILT };
    const distance = getDistance(goal, p);
    x = advance > 0.9 ? -direction * 0.2 : (goal.x - p.x) / distance;
    z = (goal.z - p.z) / distance;
    if (isGoingWide(m, p)) [x, z] = [direction, (CENTER - getV(p)) * 0.0008];
  }
  for (const rival of rivals) {
    const dx = rival.x - p.x;
    const dz = rival.z - p.z;
    const distance = Math.hypot(dx, dz);
    if (distance > 110 || dx * direction < -10) continue;
    z -= Math.sign(dz || 1) * (1 - distance / 110) * 1.1;
  }
  const edge = Math.max(0, 0.15 - Math.min(width, 1 - width));
  if (edge) z = mix(z, width < 0.5 ? 1.2 : -1.2, Math.min(1, edge * 14));
  if (advance < 0.06) x = direction * 1.4;
  const isBackwards = Math.max(0, -Math.cos(p.yaw) * direction);
  p.yaw = turnTo(p.yaw, Math.atan2(z, x), 0.07 + edge * 0.6 + isBackwards * 0.1);

  const pace = DRIBBLE * (0.9 + m.flow[side].urgency * 0.2 + getHunger(m, side) * 0.1 + (p.burstUntil > m.time - 60 ? 0.28 : 0));
  p.speed += (pace - p.speed) * 0.14;
  const heading = p.yaw + getDodgeTurn(m, p);
  p.vx = Math.cos(heading) * p.speed;
  p.vz = Math.sin(heading) * p.speed;
  p.x += p.vx;
  p.z += p.vz;
}

/** A bola vai e volta do pé conforme a passada. Devolve o ponto do ciclo, de 0 a 1. */
function rollBall(m, p) {
  const { ball, settle } = m;
  const cycle = ((((p.phase - p.basePhase) / 1.5) % 1) + 1) % 1;
  const ahead = TOUCH + 62 * cycle * (1 - cycle) * clamp(p.speed / 4.7, 0, 1);
  let x = Math.cos(p.yaw) * ahead;
  let z = Math.sin(p.yaw) * ahead;
  if (settle) {
    // Acabou de dominar: a bola escorrega até o lugar dela na condução
    const t = (m.time - settle.at) / 9;
    if (t >= 1) {
      m.settle = null;
    } else {
      const eased = t * t * (3 - 2 * t);
      x = mix(settle.dx, x, eased);
      z = mix(settle.dz, z, eased);
    }
  }
  const spot = { x: p.x + x, z: p.z + z };
  Object.assign(ball, { vx: spot.x - ball.x, vz: spot.z - ball.z, ...spot, h: 0 });
  return cycle;
}

/** Vontade de finalizar, de 0 a 1: posição, caminho livre, pressa da postura e fome de gol. */
function getShotWish(m, p, goalAngle, rivals) {
  const { ball } = m;
  const { side } = p;
  const gap = getGoalGap(m, side, ball);
  const isFacing = Math.abs(wrapAngle(goalAngle - p.yaw)) < 1.25;
  if (!isFacing || gap >= 470) return 0;
  const [dirX, dirZ] = [Math.cos(goalAngle), Math.sin(goalAngle)];
  const blockers = rivals.filter(rival => {
    const along = (rival.x - ball.x) * dirX + (rival.z - ball.z) * dirZ;
    const across = (rival.x - ball.x) * dirZ - (rival.z - ball.z) * dirX;
    return rival.n && along > 0 && along < 150 && Math.abs(across) < 15;
  }).length;
  const base = clamp((getShotQuality(m, side, ball) - 0.018) * 6 + (gap < 150 ? 0.45 : 0), 0, 0.95);
  const eager = 0.7 + m.flow[side].urgency * 0.5 + getHunger(m, side) * 0.9;
  const isFar = gap > FIELD.box ? FAR_WISH : 1;
  return base * (1 - blockers * 0.18) * eager * isFar * (getFunds(m, side) < 0.12 ? 0.55 : 1);
}

/** Apertado perto do próprio gol e sem passe: manda para fora ou para longe. */
function clearDanger(m, p) {
  const { ball, draw } = m;
  const { side } = p;
  const direction = getDirection(m, side);
  const isTop = getV(p) < CENTER;
  if (getAdvance(m, side, p) < 0.2 && draw() < 0.6) {
    const to = draw() < 0.45
      ? toSpot(getGoalLine(m, getRival(side)) - direction * 45, isTop ? 20 : 350)
      : toSpot(getU(p) + direction * 60, isTop ? -40 : 410);
    const clear = () => launch(m, p, to, { isHigh: true, total: Math.max(26, getDistance(ball, to) / 14) });
    startKick(m, p, clear, getAngle(ball, to));
    return;
  }
  const to = toSpot(getU(p) + direction * 520, clamp(getV(p) + (draw() - 0.5) * 420, -20, 390));
  const clear = () => playPass(m, p, { to, distance: getDistance(ball, to), isHigh: true, mate: null }, 0.6);
  startKick(m, p, clear, getAngle(ball, to));
}

function runCarrier(m, p) {
  if (!p.kick && runStall(m, p, rollBall)) return;
  const { ball, draw } = m;
  const { side } = p;
  const direction = getDirection(m, side);
  const advance = getAdvance(m, side, p);
  const rivals = getTeam(m, getRival(side));
  const pressure = Math.min(...rivals.map(rival => getDistance(rival, p)));
  steer(m, p, rivals);
  const cycle = rollBall(m, p);
  if (runFirstTouch(m, p)) return;
  if (p.kick || m.settle || cycle < 0.7 || cycle > 0.92) return; // o pé só encontra a bola neste trecho

  const goal = { x: getGoalLine(m, side) + CENTER, z: CENTER / GROUND_TILT };
  const goalAngle = getAngle(ball, goal);
  if (isFacingKeeper(m) || draw() < getShotWish(m, p, goalAngle, rivals)) {
    startKick(m, p, () => shoot(m, p), goalAngle);
    return;
  }
  if (draw() < CUTBACK_CHANCE && tryCutback(m, p)) return;
  if (getGoalGap(m, side, ball) < 300 && Math.abs(getV(p) - CENTER) > 88 && draw() < 0.7) {
    const box = { x: goal.x - direction * 80, z: goal.z };
    startKick(m, p, () => cross(m, p) || shoot(m, p), getAngle(ball, box));
    return;
  }
  if (pressure < 90 && advance > 0.45 && advance < 0.86 && draw() < ONE_TWO_CHANCE && tryOneTwo(m, p)) return;
  if (m.time < m.carryUntil && pressure > 46 && advance < 0.86) return;

  const pass = pickPass(m, p);
  if (pass && (pass.score > 20 || pressure < 40)) {
    if (pass.turn > 2.2) {
      m.carryUntil = m.time + 8;
      return;
    }
    startKick(m, p, () => playPass(m, p, pass, clamp(1 - pressure / 80, 0, 1)), getAngle(ball, pass.to));
  } else if (advance < 0.25 && pressure < 50) {
    clearDanger(m, p);
  } else {
    m.carryUntil = m.time + 10;
  }
}

/** Onde estão as luvas agora: junto ao corpo ou, na ponte e ao se levantar dela, onde o desenho as mostra. */
function getHoldHands({ act, anim, frame, lift }) {
  const [, move, side] = (act && /^(dive|rise)([LR])$/.exec(anim)) ?? [];
  if (!move) return HOLD_HANDS;
  const sign = side === 'L' ? -1 : 1;
  const [ahead, across, height] = DIVE_HANDS[move === 'dive' ? Math.min(DIVE_HANDS.length - 1, Math.floor(frame * DIVE_HANDS.length)) : DIVE_HANDS.length - 1];
  const t = move === 'rise' ? frame : 0;
  return [mix(ahead, HOLD_HANDS[0], t), mix(across * sign, HOLD_HANDS[1], t), Math.max(7, mix(height, HOLD_HANDS[2], t) + lift)];
}

/** O goleiro com a bola: guarda, anda até sair do gol e repõe com o braço ou com o pé. */
function runHold(m) {
  const { ball, draw, hold, owner } = m;
  if (hold.sling) {
    const frame = (m.time - hold.sling.at) * ARM_SPEED;
    putInHands(m, owner, SLING_HANDS[Math.min(RELEASE, Math.floor(frame))]);
    if (frame < RELEASE) return;
    const { pass } = hold.sling;
    m.hold = m.owner = null;
    playPass(m, owner, { ...pass, isHigh: true, total: Math.max(16, pass.distance / 13) }, 0);
    return;
  }
  if (m.time <= hold.until || getAdvance(m, owner.side, owner) <= 0.035 || owner.act) {
    const lift = Math.min(1, (m.time - hold.at) / 9);
    owner.holdingUntil = m.time + 2;
    putInHands(m, owner, getHoldHands(owner));
    Object.assign(ball, { x: mix(hold.x, ball.x, lift), z: mix(hold.z, ball.z, lift), h: mix(hold.h, ball.h, lift) });
    return;
  }
  const isByHand = draw() < 0.6;
  const pass = pickPass(m, owner, { isFree: true, isByHand })
    ?? { to: fromPlan(m, owner.side, 0.5, 0.5), distance: 420, isHigh: true, mate: null };
  const face = getAngle(ball, pass.to);
  if (isByHand && pass.mate && pass.distance < 560) {
    hold.sling = { pass, at: m.time };
    report(m, 'keeperThrow', owner.side);
    startAct(owner, 'sling', 12, { speed: ARM_SPEED, until: 24, face });
    return;
  }
  m.hold = m.owner = null;
  startKick(m, owner, () => playPass(m, owner, pass, pass.isHigh ? 0.4 : 0), face);
}

/* ---------- sem a bola ---------- */

/** Um de cada time vai na bola solta: quem a alcança primeiro. Devolve Map de jogador para o ponto de encontro. */
function getChasers(m) {
  const { ball } = m;
  const spots = Array.from({ length: 18 }, (_, i) => ({ t: 2 + i * 4, ...foresee(m, 2 + i * 4) }));
  const isInside = spot => {
    const v = getV(spot);
    const u = getU(spot);
    return v >= FIELD.far - 8 && v <= FIELD.near + 8 && u >= FIELD.left - 4 && u <= FIELD.right + 4;
  };
  const firstOut = spots.findIndex(spot => !isInside(spot));
  const reachable = (firstOut < 0 ? spots : spots.slice(0, firstOut)).filter(spot => spot.h <= 26);
  const chasers = new Map();
  for (const side of ['home', 'away']) {
    let best = null;
    for (const p of getTeam(m, side)) {
      if (p.stun > 14 || p.act || p.kick || p.freeAt > m.time) continue;
      if (!p.n && !isHandsZone(m, p, ball)) continue;
      const isTarget = p === m.target?.mate;
      const pace = p.burstUntil > m.time ? 7 : 5.7;
      const spot = reachable.find(point => getDistance(p, point) <= pace * point.t + 9 + (isTarget ? 30 : 0) && (p.n || isHandsZone(m, p, point)));
      const cost = spot && spot.t - (isTarget ? 5 : 0);
      if (spot && (!best || cost < best.cost)) best = { p, spot, cost };
    }
    if (!best) {
      const [p] = sortByDistance(getOutfielders(m, side).filter(q => q.act || q.kick || q.freeAt <= m.time), ball);
      const spot = foresee(m, 16);
      const inside = toSpot(clamp(getU(spot), FIELD.left, FIELD.right), clamp(getV(spot), FIELD.far, FIELD.near));
      if (p) best = { p, spot: inside };
    }
    if (best) chasers.set(best.p, best.spot);
  }
  return chasers;
}

/** Quem aperta o dono da bola: o mais próximo, sem trocar a toda hora. */
function choosePresser(m) {
  const { ball, owner, presser } = m;
  const free = getOutfielders(m, getRival(owner.side)).filter(p => p.stun <= 0 && !p.act && !p.kick);
  const [nearest] = sortByDistance(free, ball);
  const isCloser = nearest && presser && getDistance(nearest, ball) < getDistance(presser, ball) - 30;
  if (!presser || presser.side === owner.side || presser.stun > 0 || isCloser) m.presser = nearest;
}

/** Ombro a ombro: os dois correm juntos e jogam o corpo um no outro. */
function runShoulders(m) {
  const { owner, presser } = m;
  if (!presser || owner.kick || owner.act || presser.act || presser.stun > 0) return;
  if (getDistance(owner, presser) > 36 || owner.speed < 2.8 || presser.speed < 2.8) return;
  if (Math.cos(owner.yaw - presser.yaw) < 0.55) return;
  for (const [a, b] of [[owner, presser], [presser, owner]]) {
    const side = Math.sign(-(b.x - a.x) * Math.sin(a.yaw) + (b.z - a.z) * Math.cos(a.yaw)) || 1;
    if (!a.duel || a.duel.until <= m.time) a.duel = { side, until: 0 };
    a.duel.until = m.time + 9;
  }
}

/** O bote: pode dar em falta, bola espirrada, roubada ou drible. */
function runTackle(m) {
  const { ball, draw, owner, presser } = m;
  if (m.stall?.since) return; // no canto, quem decide é endStall
  // Na área, o zagueiro evita o pênalti quando o ataque ainda não pesa
  if (isInBox(m, owner.side, owner) && getFunds(m, owner.side) < 0.6 && draw() < 0.75) return;
  if (!presser || owner.kick || m.settle || presser.stun > 0 || presser.act || isDodging(m, owner)) return;
  const isClose = getDistance(presser, ball) < 44 && getAdvance(m, owner.side, owner) > 0.35;
  if (isClose && canDodge(m, owner) && draw() < DODGE_CHANCE) {
    dodge(m, owner, presser);
    return;
  }
  if (getDistance(presser, ball) > 27) return;
  const isUpfield = getAdvance(m, owner.side, owner) > 0.45;
  if (getDistance(presser, owner) < 30 && draw() < 0.42 * (isUpfield ? 1.5 : 0.8)) {
    callFoul(m, presser, owner);
    return;
  }
  const late = m.time > m.spell.until ? 1.7 : 0.9;
  const grip = clamp(Math.exp(getSurplus(m, owner.side) * 11 - getHunger(m, owner.side) * 1.5), 0.08, 3);
  if (draw() > 0.19 * late * grip) return;

  const luck = draw();
  if (luck < 0.27) {
    callFoul(m, presser, owner);
  } else if (luck < 0.6) {
    const angle = getAngle(owner, ball) + drawSpread(m) * 1.3;
    ball.vx = Math.cos(angle) * (3 + draw() * 4.5);
    ball.vz = Math.sin(angle) * (3 + draw() * 4.5);
    ball.vh = draw() < 0.3 ? 1.4 : 0;
    m.owner = m.target = m.spell = null;
    m.lastTouch = presser.side;
    m.last = presser;
    owner.stun = 22;
    owner.freeAt = m.time + 16;
    presser.freeAt = m.time + 4;
    if (draw() < 0.3) startAct(presser, 'slide', 8, { speed: 0.7, until: 18 });
  } else if (luck < 0.8) {
    owner.stun = 26;
    owner.freeAt = m.time + 20;
    takeBall(m, presser);
  } else {
    dodge(m, owner, presser);
  }
}

/* ---------- bola solta ---------- */

/** Alguém entra na frente do chute? Só a finalização que não era gol pode ser bloqueada. */
function tryBlock(m) {
  const { ball, draw, shot } = m;
  if (m.time > shot.at || ball.h > 46 || shot.style) return false;
  for (const p of getOutfielders(m, getRival(shot.side))) {
    if ((p.act && p.act.anim !== 'hop') || shot.passed.has(p)) continue;
    const speed2 = ball.vx ** 2 + ball.vz ** 2;
    const back = clamp(((p.x - ball.x) * ball.vx + (p.z - ball.z) * ball.vz) / (speed2 || 1), -1, 0);
    if (Math.hypot(ball.x + ball.vx * back - p.x, ball.z + ball.vz * back - p.z) >= 15) continue;
    shot.passed.add(p);
    if (shot.outcome === 'goal' || draw() >= 0.8) continue;
    m.stats.blocks += 1;
    m.lastTouch = p.side;
    m.last = p;
    const direction = getDirection(m, shot.side);
    const sign = getV(ball) < CENTER ? -1 : 1;
    const luck = draw();
    let to;
    if (luck < 0.5) to = toSpot(getGoalLine(m, shot.side) + direction * 50, CENTER + sign * (95 + draw() * 70));
    else if (luck < 0.7) to = toSpot(getU(ball) - direction * 40, sign < 0 ? -60 : 430);
    else to = toSpot(getU(ball) - direction * (110 + draw() * 120), getV(ball) + (draw() - 0.5) * 160);
    const distance = getDistance(to, ball) || 1;
    const speed = 6.5 + draw() * 3;
    Object.assign(ball, {
      vx: ((to.x - ball.x) / distance) * speed, vz: ((to.z - ball.z) / distance) * speed, vh: 2 + draw() * 2.5
    });
    p.stun = 12;
    m.shot = null;
    report(m, 'block', p.side);
    startScramble(m, shot.side);
    return true;
  }
  return false;
}

/** O goleiro defende: segura, espalma por fora do poste ou solta na área. */
function saveShot(m) {
  const { ball, draw, shot } = m;
  const { keeper } = shot;
  const { isStraight } = shot.move;
  const direction = getDirection(m, shot.side);
  m.stats.saves += 1;
  m.lastTouch = keeper.side;
  const luck = draw();
  const tell = take => report(m, 'save', keeper.side, { by: shot.by, take: shot.style === 'smother' ? 'block' : take });
  if (luck < (isStraight ? 0.62 : 0.2) && isHandsZone(m, keeper, ball) && getDistance(keeper, ball) < CATCH_REACH) {
    tell('catch');
    grabBall(m, keeper);
    return;
  }
  const sign = shot.v < CENTER ? -1 : 1;
  if (luck < (shot.isHeader ? 0.5 : 0.8)) {
    tell('tip');
    const run = (sign < 0 ? GOAL.far - 9 : GOAL.near + 9) - getV(ball);
    const time = Math.max(5, Math.abs(run) / 9);
    const speedV = run / time + sign * draw() * 1.5;
    const speedU = clamp(((getGoalLine(m, shot.side) - getU(ball)) / time) * 0.95, -4.5, 4.5);
    Object.assign(ball, { vx: speedU + speedV, vz: speedV / GROUND_TILT, vh: 2.4 });
  } else {
    tell(isStraight ? 'block' : 'fly');
    Object.assign(ball, { vx: -direction * (3 + draw() * 3) + sign * 3, vz: sign * (5 + draw() * 5), vh: 2 });
  }
  m.last = keeper;
  m.shot = null;
  chaseRebound(m, shot.side);
}

/** Rebote: os dois atacantes mais próximos disparam para a bola. */
function chaseRebound(m, side) {
  const free = getOutfielders(m, side).filter(p => p.stun <= 0 && !p.act);
  sortByDistance(free, m.ball).slice(0, 2).forEach(p => {
    p.burstUntil = m.time + REBOUND_TICKS;
  });
  startScramble(m, side);
}

/** Quase frango: a bola cai à frente do goleiro, que se recompõe, e fica com quem chegar primeiro. */
function dropBall(m) {
  const { ball, draw, shot } = m;
  const { by, keeper, side } = shot;
  const direction = getDirection(m, side);
  m.stats.saves += 1;
  m.lastTouch = keeper.side;
  m.last = keeper;
  report(m, 'save', keeper.side, { by, take: 'fumble' });
  const across = (draw() - 0.5) * 2;
  Object.assign(ball, { vx: -direction * 1.1 + across, vz: across / GROUND_TILT, vh: 1 });
  startAct(keeper, 'spill', 12, { until: 16 });
  m.shot = null;
  chaseRebound(m, side);
}

/** Frango: a bola passa pelas mãos do goleiro e entra. */
function slipThrough(m) {
  const { ball, shot } = m;
  const direction = getDirection(m, shot.side);
  if (shot.style === 'fumble') {
    dropBall(m);
  } else if (!shot.slippedAt) {
    shot.slippedAt = m.time;
    m.lastTouch = shot.keeper.side;
    const across = (m.draw() - 0.5) * 1.4;
    Object.assign(ball, { vx: direction * 2.3 + across, vz: across / GROUND_TILT, vh: 1 });
  }
}

/** O zagueiro tira em cima da linha, de carrinho, para o lado. */
function clearOffLine(m) {
  const { ball, draw, shot } = m;
  const { player } = shot.saver;
  const direction = getDirection(m, shot.side);
  const sign = getV(ball) < CENTER ? -1 : 1;
  const to = toSpot(getGoalLine(m, shot.side) - direction * (30 + draw() * 160), clamp(CENTER + sign * (130 + draw() * 90), -30, 400));
  report(m, 'lineClearance', player.side, { by: shot.by, saver: player });
  launch(m, player, to, { isHigh: true, total: Math.max(24, getDistance(ball, to) / 11) });
  startAct(player, 'slide', 8, { speed: 0.6, until: 26, face: getAngle(player, to) });
  m.shot = null;
}

/** Na trave: volta para o campo ou sai pela linha de fundo, sem atravessar o gol. */
function hitPost(m) {
  const { ball, draw, shot } = m;
  const direction = getDirection(m, shot.side);
  const isBar = shot.h >= GOAL.height - 1;
  m.stats.posts += 1;
  const goalLine = getGoalLine(m, shot.side);
  m.quake = { side: shot.side, at: m.time, u: goalLine, v: shot.v, h: shot.h };
  report(m, 'post', shot.side, { by: shot.by, take: isBar ? 'bar' : 'post' });
  const isOut = draw() < 0.45;
  // Um chute forte já passou da linha neste passo: a batida é contada a partir da trave, e não de onde a bola está
  Object.assign(ball, toSpot(goalLine - direction * 5, shot.v), { h: shot.h });
  const speedU = isOut ? direction * 5 : -direction * (4 + draw() * 5);
  const speedV = (shot.v < CENTER ? -1 : 1) * (isOut ? 3 : draw() * 3 - 1);
  Object.assign(ball, { vx: speedU + speedV, vz: speedV / GROUND_TILT, vh: isOut ? 2 : 0.5 });
  if (isOut && isBar) ball.h = Math.max(ball.h, GOAL.height + 2);
  else if (isOut) Object.assign(ball, toSpot(getU(ball), shot.v < CENTER ? GOAL.far - 4 : GOAL.near + 4));
  m.lastTouch = shot.side;
  m.shot = null;
}

/** Mais longe da trave que isso, na hora da batida, a bola não chegou a ela. */
const POST_REACH = 45;
/** Passos depois da hora prevista em que a finalização deixa de valer. */
const SHOT_LIMIT = 45;

/** Finalização no ar. */
function runShot(m) {
  const { ball, shot } = m;
  if (m.time > shot.at + SHOT_LIMIT) {
    m.shot = null; // desviada no caminho: vira bola solta
    return;
  }
  if (tryBlock(m)) return;
  const { outcome, side, style } = shot;
  const direction = getDirection(m, side);
  const isInHands = (getU(ball) - shot.plane) * direction > -6;
  if (['slip', 'fumble'].includes(style)) {
    if (isInHands || shot.slippedAt) slipThrough(m);
    return;
  }
  if (style === 'line') {
    if ((getU(ball) - getU(shot.saver.spot)) * direction > -7) clearOffLine(m);
    return;
  }
  const isAtKeeper = outcome === 'save' && (getU(ball) - shot.plane) * direction > -8;
  // A bola já anda no passo em que sai do pé: chega um antes da hora marcada
  const arrival = shot.at - (outcome === 'post' ? 1.5 : 0.5);
  if (m.time < arrival && !isAtKeeper) return;
  if (outcome === 'post' && getDistance(ball, toSpot(getGoalLine(m, side), shot.v)) > POST_REACH) {
    m.shot = null; // atrasada no caminho: vira bola solta
    return;
  }
  if (outcome === 'save') saveShot(m);
  else if (outcome === 'post') hitPost(m);
  else if (outcome === 'wide' && !shot.isWide) {
    shot.isWide = true; // segue no ar até sair
    m.stats.wides += 1;
    report(m, 'wide', side, { by: shot.by, isOver: shot.h > GOAL.height });
  }
}

/** Bola que bate em quem não a esperava e muda de rumo. Conta como último toque. */
function deflect(m, p, speed) {
  const { ball, draw } = m;
  const angle = Math.atan2(ball.vz, ball.vx) + (draw() < 0.5 ? 1 : -1) * (0.5 + draw());
  const left = speed * (0.45 + draw() * 0.35);
  Object.assign(ball, { vx: Math.cos(angle) * left, vz: Math.sin(angle) * left, vh: 1.2 + draw() * 1.8 });
  m.lastTouch = p.side;
  m.last = p;
  p.freeAt = m.time + 16;
  m.target = null;
  startAct(p, 'block', 5, { speed: 5 / 12, face: getAngle(p, ball), until: 14 });
  report(m, 'deflection', p.side);
  startScramble(m, getRival(p.side));
}

/** Quem estiver perto da bola solta fica com ela, desvia ou, se for o goleiro na área, segura. */
function contestBall(m) {
  const { ball, draw } = m;
  const speed = Math.hypot(ball.vx, ball.vz);
  for (const p of sortByDistance([...m.players], ball)) {
    if (p.act || p.kick || p.stun > 14 || p.freeAt > m.time) continue;
    const distance = getDistance(p, ball);
    const isKeeperHome = !p.n && isHandsZone(m, p, ball);
    const isTouching = distance <= (p === m.target?.mate ? 16 : 13) && ball.h < 24;
    const isHighBall = !isTouching && distance < 20 && ball.h < 60;
    if (isKeeperHome && (isHighBall || (isTouching && m.lastTouch !== p.side))) {
      grabBall(m, p);
      startAct(p, 'catch', 14, { until: 20 });
      return;
    }
    if (!isTouching) continue;
    if (playScramble(m, p)) return;
    const isOwnPass = m.last?.side === p.side;
    const clumsy = getAdvance(m, p.side, p) < 0.22 ? 0.6 : 0.4;
    const isDeflected = !isOwnPass && speed > 5
      && draw() < clumsy * Math.exp(getSurplus(m, p.side) * 7 - getHunger(m, getRival(p.side)) * 1.5);
    if (isDeflected) deflect(m, p, speed);
    else takeBall(m, p);
    return;
  }
}

function moveFreeBall({ ball }) {
  ball.x += ball.vx;
  ball.z += ball.vz;
  ball.vh -= GRAVITY;
  ball.h += ball.vh;
  if (ball.h > 0) return;
  ball.h = 0;
  ball.vh = ball.vh < -1 ? -ball.vh * 0.5 : 0;
  const speed = Math.hypot(ball.vx, ball.vz);
  const keep = speed > ROLL_DRAG ? 1 - ROLL_DRAG / speed : 0;
  ball.vx *= keep;
  ball.vz *= keep;
}

/** Bola solta: finalização no ar, bola alta na área ou disputa. */
function runFreeBall(m) {
  runAerial(m);
  if (m.owner || m.phase) return;
  if (m.shot) runShot(m);
  else if (!m.aerial) contestBall(m);
}

function isBallCarriedOut({ ball }) {
  const u = getU(ball);
  const v = getV(ball);
  return v < FIELD.far - 3 || v > FIELD.near + 3 || u > FIELD.right + 2 || u < FIELD.left - 2;
}

/* ---------- passo ---------- */

/** Um passo de cada jogador, conforme o que ele tem a fazer agora. */
function movePlayer(m, p, chasers) {
  const { aerial, ball, hold, owner, presser, time } = m;
  const direction = getDirection(m, p.side);
  if (p.kick) {
    runKick(m, p);
  } else if (p === owner) {
    if (!hold) runCarrier(m, p);
    else if (hold.sling || p.act) move(p, 0, 0);
    else goTo(m, p, fromPlan(m, p.side, 0.055, clamp(getWidth(p), 0.36, 0.64)), 2.6, 0.06, direction > 0 ? 0 : Math.PI);
  } else if (!p.n && m.shot?.keeper === p && runKeeper(m, p)) {
    // Já foi na bola
  } else if (!p.act && (runLineSaver(m, p) || runRunner(m, p) || runSupport(m, p) || runScramble(m, p) || (!p.n && runRush(m, p)))) {
    // Tem tarefa própria: salvar na linha, receber a tabela, entrar na área ou sair do gol
  } else if (p.act) {
    p.vx *= 0.86;
    p.vz *= 0.86;
    p.x += p.vx;
    p.z += p.vz;
  } else if (aerial && (p === aerial.attacker || p === aerial.defender)) {
    const { spot, attacker, at } = aerial;
    const left = Math.max(1, at - time - 4);
    let place = { x: spot.x - getDirection(m, attacker.side) * 12, z: spot.z + (p === attacker ? -10 : 12) };
    if (aerial.finish) place = p === attacker ? getFinishSpot(m, aerial) : { x: place.x - getDirection(m, p.side) * 34, z: spot.z + 52 };
    goTo(m, p, place, clamp((getDistance(p, spot) / left) * 1.15, 2, 6.2), 0.4);
  } else if (chasers.has(p)) {
    goTo(m, p, chasers.get(p), p.burstUntil > time ? 7.4 : 6, 0.5);
  } else if (!p.n) {
    const spot = getKeeperSpot(m, p);
    goTo(m, p, spot, getDistance(p, spot) > 170 ? 6.6 : 3.6, 0.08); // quem subiu à área volta correndo
  } else if (hold && p.side !== hold.keeper.side && getDistance(p, hold.keeper) < 150) {
    // Abre espaço para o goleiro repor
    const { keeper } = hold;
    goTo(m, p, { x: keeper.x + getDirection(m, keeper.side) * 190, z: p.z + (p.z - keeper.z) * 0.3 }, 4.2, 0.08);
  } else if (hold && p !== hold.keeper && getDistance(p, hold.keeper) < 120) {
    // O companheiro também se afasta, para receber
    const { keeper } = hold;
    const sign = getV(p) < CENTER ? -1 : 1;
    goTo(m, p, toSpot(getU(keeper) + direction * 170, CENTER + sign * 110), 4.2, 0.08);
  } else if (m.stall && getStallSpot(m, p)) {
    goTo(m, p, getStallSpot(m, p), 5.4, 0.12, getAngle(p, m.stall.p));
  } else if (p === presser && owner) {
    const isNear = getDistance(p, ball) < 90;
    const spot = isNear
      ? { x: ball.x + ball.vx * 2, z: ball.z + ball.vz * 2 }
      : { x: ball.x + ball.vx * 9 - direction * 20, z: ball.z + ball.vz * 9 };
    goTo(m, p, spot, owner.burstUntil > time - 60 ? 5.5 : 6, 0.4);
  } else {
    const isAttacking = p.side === m.possession;
    const pace = 5.3 * (isAttacking ? 1 : 1 - getHunger(m, getRival(p.side)) * 0.26);
    goTo(m, p, getStation(m, p, isAttacking), pace, 0.05);
  }
}

/** Bola em jogo: um passo de todos, da disputa e da própria bola. */
export function runPlay(m) {
  if (m.owner && m.hold) runHold(m);
  watchRush(m);
  if (m.stall && m.stall.p !== m.owner) m.stall = null;
  const isFree = !m.owner && !m.players.some(isKicking) && !m.shot;
  const chasers = isFree ? getChasers(m) : new Map();
  if (m.owner && !m.hold) choosePresser(m);
  for (const p of m.players) movePlayer(m, p, chasers);

  if (m.owner && !m.hold) {
    runShoulders(m);
    runTackle(m);
  }
  if (!m.owner && !m.phase && !m.players.some(isKicking)) {
    moveFreeBall(m);
    runFreeBall(m);
  }
  if (!m.phase && !m.hold && (!m.owner || isBallCarriedOut(m))) checkOut(m);
}
