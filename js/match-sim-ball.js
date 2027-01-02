/* ==========================================================================
   PARTIDA SIMULADA: O QUE SE FAZ COM A BOLA (Sprint 19.2)
   Passe, finalização, cruzamento, disputa pelo alto e goleiro. Usado por js/match-sim-rules.js e
   js/match-sim-play.js; as contas do campo e do corpo estão em js/match-sim-core.js.
   ========================================================================== */

import { FIELD, GOAL, GROUND_TILT } from './visor-ground.js';
import { pickStyle, prepareKeeper } from './match-sim-keeper.js';
import { findOwnScorer, isGoalOpen, pickFinish, startFinish } from './match-sim-rare.js';
import {
  CENTER, clamp, drawSpread, fromPlan, getAdvance, getAngle, getDirection, getDistance, getFunds, getGoalGap, getGoalLine,
  getHunger, getJump, getKeeper, getLastLine, getOutfielders, getRival, getSurplus, getTeam, getU, getUp, getV, getWidth,
  goTo, GRAVITY, isKicking, LENGTH, mix, report, ROLL_DRAG, sortByDistance, startAct, toSpot, wrapAngle
} from './match-sim-core.js';

/** Altura a mais do gol no alto: a bola inteira passa por baixo do travessão. */
const HIGH_GOAL = 26;
/** Quadros antes da bola em que se salta para cabecear. */
const HEAD_LEAD = 11;
/** Chance de gol de um pênalti. */
const PENALTY_CHANCE = 0.76;
/** Quanto a defesa e o ataque ganham da bola alta quando chegam a tempo. */
const AERIAL_ATTACK = 0.46;
const AERIAL_DEFENSE = 0.5;
/** Distância do corpo à bola na cabeçada, e a maior com que ainda se diz que ele a alcançou. */
const HEAD_GAP = 9;
const HEAD_REACH = 24;
/** Quanto sobra da velocidade de quem está no ar, a cada passo (movePlayer, em js/match-sim-play.js). */
const AIR_DRAG = 0.86;
/** Parte das bolas que a defesa ganha pelo alto e não consegue afastar. */
const WEAK_HEADER = 0.8;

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

/** Passe combinado que chegou: quem recebe já sabe o que fazer, sem dominar (js/match-sim-skills.js). */
function receivePlan(m, p) {
  const { target } = m;
  m.firstTouch = target?.plan && target.mate === p ? { p, plan: target.plan, from: target.from, until: m.time + 25 } : null;
}

/** `p` domina a bola. */
export function takeBall(m, p) {
  const { ball } = m;
  if (m.possession !== p.side || !m.spell) {
    m.spell = { until: m.time + 330 * m.flow[p.side].possession * (0.6 + m.draw() * 0.8) };
  }
  if (m.owner?.side !== p.side) m.presser = null;
  noteTurnover(m, p);
  receivePlan(m, p);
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

/** Logo depois da saída de bola, o time toca curto em vez de lançar. */
const isCalm = (m, side) => m.calm?.side === side && m.time < m.calm.until;

/** Passe comum: o companheiro mais bem colocado, com a linha de passe limpa. */
function findShortPass(m, p, { isFree, isByHand }) {
  const { ball } = m;
  const { side } = p;
  const direction = getDirection(m, side);
  const rivals = getTeam(m, getRival(side));
  const { urgency, line: height } = m.flow[side];
  const isDeep = getAdvance(m, side, p) > 0.62 + height;
  const haste = urgency + getHunger(m, side) * 1.5;
  const lob = isCalm(m, side) ? 200 : 40;
  let best = null;
  for (const mate of getOutfielders(m, side)) {
    if (mate === p) continue;
    let to = { x: mate.x, z: mate.z };
    let isHigh = false;
    for (let i = 0; i < 3; i++) {
      const reach = getDistance(ball, to);
      isHigh = reach > 430;
      const time = isHigh ? 34 + reach * 0.024 : reach / 8;
      const run = getAdvance(m, side, mate) < 0.82 ? 26 + (mate.role > 3 ? getHunger(m, side) * 60 : 0) : 4;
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
      - Math.max(0, turn - 1) * 90 - Math.abs(distance - 210) * 0.2 - (isHigh ? lob : 0) + m.draw() * 90;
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
    if (mate === p || mate.role < 4 || mate.stun > 0) continue;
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
  return isThrowIn || isByHand || isCalm(m, p.side) ? best : findThroughBall(m, p, isFree, best);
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
  const weight = clamp((isPenalty ? 1 : getShotQuality(m, side, m.ball)) / 0.16, 0.3, 1.25) * (isHeader ? 0.9 : 1);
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
    return [CENTER + corner * (24 + draw() * 14), draw() < 0.55 ? draw() * 12 : 18 + draw() * HIGH_GOAL];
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

/** `finish`: voleio, peixinho ou bicicleta; `rival`: zagueiro que, se for gol, é quem empurra a bola para dentro. */
export function shoot(m, p, { isHeader = false, isPenalty = false, finish = null, rival = null } = {}) {
  const { ball } = m;
  const { side } = p;
  const keeper = getKeeper(m, getRival(side));
  const isOpen = isGoalOpen(m, side);
  const decided = decideShot(m, p, { isHeader, isPenalty });
  const outcome = isOpen && decided === 'save' ? 'wide' : decided;
  const own = outcome === 'goal' ? rival : null;
  const gap = getGoalGap(m, side, ball);
  const [aimV, aimH] = aimShot(m, outcome, getV(keeper));
  const reach = getDistance(ball, toSpot(getGoalLine(m, side), aimV));
  const { style = null, v = aimV, h = aimH, time: styleTime, saver = null } =
    (own || isOpen ? null : pickStyle(m, keeper, { side, outcome, isHeader, isPenalty, distance: reach })) ?? {};
  // Nos pés do goleiro, a bola vai até ele, e não até a linha
  const to = style === 'smother' ? { x: keeper.x, z: keeper.z } : toSpot(getGoalLine(m, side), v);
  const distance = getDistance(ball, to);
  const power = isHeader ? (finish && finish !== 'dive' ? 13 : 10.5) : (style === 'tunnel' ? 11 : 15) + Math.min(3, distance / 150);
  const time = styleTime ?? Math.max(style === 'smother' ? 3 : 7, distance / power);
  launch(m, own ?? p, to, { isHigh: true, total: time, height: h });
  const how = m.build?.side === side && m.time < m.build.until ? m.build.how : null;
  m.shot = {
    by: p, side, outcome, style, how, saver, own, finish, v, h, gap, isHeader, isPenalty, at: m.time + time, passed: new Set()
  };
  m.stats.shots[side] += 1;
  report(m, isHeader ? 'header' : 'shot', side, { outcome, by: p });
  if (!isOpen) prepareKeeper(m, keeper, time);
}

/* ---------- bola alta na área ---------- */

/** Cruza para a área: um de cada lado sobe. Devolve false se não há ninguém lá. */
export function cross(m, p) {
  const { ball, draw } = m;
  const { side } = p;
  const getOrder = mate => Math.abs(getV(mate) - CENTER) + getGoalGap(m, side, mate) * 0.4;
  const isKeeperUp = m.keeperUpAt !== null && m.time - m.keeperUpAt < 60;
  const attacker = [...getOutfielders(m, side), ...(isKeeperUp ? [getKeeper(m, side)] : [])]
    .filter(mate => mate !== p && getGoalGap(m, side, mate) < 300)
    .sort((a, b) => getOrder(a) - getOrder(b) + (draw() - 0.5) * 50)[0];
  if (!attacker) return false;

  const gap = 48 + draw() * 62;
  const spot = toSpot(getGoalLine(m, side) - getDirection(m, side) * gap, CENTER + (draw() - 0.5) * 84);
  const time = 32 + getDistance(ball, spot) * 0.03;
  const [defender] = sortByDistance(getOutfielders(m, getRival(side)).filter(rival => rival.stun <= 0), spot);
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
  const finish = winner === attacker ? pickFinish(m, attacker) : null;
  launch(m, p, spot, { isHigh: true, total: time, height: finish?.height ?? 56 });
  m.aerial = { spot, at: m.time + time, attacker, defender, keeper, winner, finish, isUp: false };
  m.target = null;
  m.keeperUpAt = null;
  report(m, 'cross', side);
  return true;
}

/** No salto, o corpo desliza o que falta para chegar à bola na hora certa. */
function reachInAir(p, place, time) {
  const slide = (AIR_DRAG * (1 - AIR_DRAG ** time)) / (1 - AIR_DRAG);
  p.vx = clamp((place.x - p.x) / slide, -8, 8);
  p.vz = clamp((place.z - p.z) / slide, -8, 8);
}

function jumpForBall(m, { attacker, defender, keeper, winner, finish, spot, at }) {
  const goal = { x: getGoalLine(m, attacker.side) + CENTER, z: CENTER / GROUND_TILT };
  const face = getAngle(spot, goal);
  if (!finish && getDistance(attacker, spot) < 75) startAct(attacker, 'head', 16, { speed: 0.66, face, lift: getJump(14) });
  if (defender && !(finish?.height < 40) && getDistance(defender, spot) < 75) {
    startAct(defender, 'head', 16, { speed: 0.66, face: face + Math.PI, lift: getJump(14) });
  }
  if (winner === keeper) startAct(keeper, 'reach', 8, { speed: 0.6, until: 20, lift: getJump(12) });
  if (!winner?.act || (finish && winner === attacker)) return;
  const back = winner === attacker ? face : face + Math.PI;
  const place = { x: spot.x - Math.cos(back) * HEAD_GAP, z: spot.z - Math.sin(back) * HEAD_GAP };
  reachInAir(winner, place, Math.max(1, Math.round(at - m.time) - 1));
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
  if (aerial.finish && !aerial.hasFinish && left <= aerial.finish.lead) {
    aerial.hasFinish = true;
    startFinish(m, aerial);
  }
  if (left > 1) return; // a bola já anda no passo em que sai do pé: chega um antes

  m.aerial = null;
  const { attacker, defender, finish, keeper, winner, spot } = aerial;
  if (!winner || getDistance(winner, spot) > (finish ? 62 : HEAD_REACH)) return;
  if (winner === keeper) {
    ball.h = 40;
    grabBall(m, keeper);
    return;
  }
  if (winner === attacker) {
    const rival = !finish && defender ? findOwnScorer(m, attacker.side, spot, true) : null;
    shoot(m, attacker, { isHeader: true, finish: finish?.name ?? null, rival });
    return;
  }
  if (draw() < WEAK_HEADER) {
    // Cabeçada fraca: a bola pinga na área, e começa o bate-rebate
    const near = toSpot(getU(spot) + (draw() - 0.5) * 50, clamp(getV(spot) + (draw() - 0.5) * 90, 110, 260));
    launch(m, winner, near, { isHigh: true, total: 24 });
    m.scramble = { side: attacker.side, until: m.time + 130, touches: 0 };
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
