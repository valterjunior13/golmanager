/* ==========================================================================
   PARTIDA SIMULADA: JOGADAS RARAS (Sprint 19.2d)
   Voleio, peixinho, bicicleta, gol contra, escanteio curto, goleiro na área no fim e bola presa no canto.
   Nenhuma muda a média de gols: a chance continua sendo a de decideShot, em js/match-sim-ball.js.
   ========================================================================== */

import { FIELD, GROUND_TILT } from './visor-ground.js';
import {
  CENTER, clamp, getAdvance, getAngle, getDirection, getDistance, getGoalLine, getKeeper, getOutfielders, getRival, getU, getV,
  goTo, isWished, move, report, sortByDistance, startAct, startKick, toSpot, turnTo
} from './match-sim-core.js';
import { launch, takeBall } from './match-sim-ball.js';
import { callFoul } from './match-sim-rules.js';

/* ---------- finalização no ar ---------- */

const mixFrame = (t, from, to, frameFrom, frameTo) => frameFrom + ((t - from) / (to - from)) * (frameTo - frameFrom);

/**
 * `chance`: parte das cabeçadas do ataque que vira esta jogada; `lead`: passos do começo do gesto até a bola; `height`: altura
 * dela nessa hora; `back`: quanto o corpo fica antes da bola; `push`: arranque do mergulho; `until`: quando ele já está de pé.
 */
const FINISHES = {
  volley: {
    chance: 0.17, anim: 'volley', len: 8, lead: 7, height: 28, back: 28, push: 0, until: 16,
    step: t => (t < 7 ? t * 0.6 : 4.2 + (t - 7) * 0.4)
  },
  dive: {
    chance: 0.17, anim: 'dive', len: 16, lead: 7, height: 27, back: 44, push: 5, until: 46, isDown: true,
    step: t => (t < 7 ? t * 0.58 : t < 15 ? 4 + (t - 7) * 0.5 : t < 28 ? Math.min(11, 8 + (t - 15) * 0.25) : 11 + (t - 28) * 0.26)
  },
  bike: {
    chance: 0.12, anim: 'bike', len: 18, lead: 12, height: 72, back: -12, push: 0, until: 52, isDown: true, isBackwards: true,
    step: t => {
      if (t < 12) return t * 0.585;
      if (t < 19) return mixFrame(t, 12, 19, 7, 11.2);
      return t < 34 ? Math.min(12.4, 11.2 + (t - 19) * 0.3) : 12.4 + (t - 34) * 0.3;
    }
  }
};
/** De mais longe que isso, na hora do gesto, ele cabeceia como dá. */
const FINISH_REACH = 46;

/** Sorteia o jeito de o atacante pegar a bola alta. Null é a cabeçada comum. */
export function pickFinish(m, attacker) {
  if (!attacker.n) return null;
  let luck = m.draw();
  for (const [name, finish] of Object.entries(FINISHES)) {
    if (isWished(m, name) || luck < finish.chance) return { name, ...finish };
    luck -= finish.chance;
  }
  return null;
}

/** De que ponto ele começa o gesto, e para onde olha. */
export function getFinishSpot(m, { attacker, spot, finish }) {
  const direction = getDirection(m, attacker.side);
  const goal = { x: getGoalLine(m, attacker.side) + CENTER, z: CENTER / GROUND_TILT };
  const face = finish.isBackwards ? (direction > 0 ? Math.PI : 0) : getAngle(spot, goal);
  return { x: spot.x - Math.cos(face) * Math.abs(finish.back), z: spot.z - Math.sin(face) * Math.abs(finish.back), face };
}

export function startFinish(m, aerial) {
  const { attacker, finish } = aerial;
  const place = getFinishSpot(m, aerial);
  if (getDistance(attacker, place) > FINISH_REACH) {
    aerial.finish = null;
    return false;
  }
  const { anim, len, step, until, isDown, push } = finish;
  startAct(attacker, anim, len, { step, until, isDown, face: place.face });
  const time = finish.lead - 1;
  // Chega ao lugar certo deslizando o que falta, e o mergulho vai para a frente
  const slide = 0.86 * (1 - 0.86 ** time) / 0.14;
  const reach = { x: place.x + Math.cos(place.face) * push * slide * 0.9, z: place.z + Math.sin(place.face) * push * slide * 0.9 };
  attacker.vx = clamp((reach.x - attacker.x) / slide, -7, 7);
  attacker.vz = clamp((reach.z - attacker.z) / slide, -7, 7);
  attacker.yaw = place.face;
  return true;
}

/* ---------- gol contra ---------- */

const OWN_HEADER_CHANCE = 0.36;
const OWN_GROUND_CHANCE = 0.6;

/** O zagueiro colado na bola pode ser quem a manda para o próprio gol. Só vale se o desfecho já era gol. */
export function findOwnScorer(m, side, spot, isHeader) {
  const [nearest] = sortByDistance(getOutfielders(m, getRival(side)).filter(p => isHeader || (!p.act && !p.kick)), spot);
  if (!nearest || getDistance(nearest, spot) > 40) return null;
  return m.draw() < (isHeader ? OWN_HEADER_CHANCE : OWN_GROUND_CHANCE) || isWished(m, 'own') ? nearest : null;
}

/* ---------- escanteio curto e goleiro na área ---------- */

const SHORT_CORNER_CHANCE = 0.22;
/** No fim, perdendo por um ou dois, o goleiro vai à área no escanteio. */
const KEEPER_UP_MINUTE = 87.5;

/** Escolhe como será o escanteio, assim que ele é marcado. */
export function planCorner(m, phase) {
  const lack = m.score[getRival(phase.side)] - m.score[phase.side];
  phase.isKeeperUp = m.minute >= (isWished(m, 'keeperUp') ? 50 : KEEPER_UP_MINUTE) && lack >= 1 && lack <= 2;
  phase.isShort = !phase.isKeeperUp && getOutfielders(m, phase.side).length > 4 
    && (m.draw() < SHORT_CORNER_CHANCE || isWished(m, 'shortCorner'));
  if (phase.isKeeperUp) report(m, 'keeperUp', phase.side);
}

/** Lugar de quem recebe o escanteio curto, perto da bandeira, e do goleiro que subiu. */
export const getShortSpot = (m, { side, spot }) =>
  toSpot(getGoalLine(m, side) - getDirection(m, side) * 62, getV(spot) + (getV(spot) < CENTER ? 58 : -58));
export const getKeeperUpSpot = (m, { side, spot }) =>
  toSpot(getGoalLine(m, side) - getDirection(m, side) * 84, CENTER + (getV(spot) < CENTER ? 26 : -26));

export function playShortCorner(m, kicker, mate) {
  launch(m, kicker, { x: mate.x, z: mate.z });
  m.target = { mate, plan: 'shortCorner', from: kicker };
  report(m, 'shortCorner', kicker.side);
}

/** O goleiro que subiu está longe do gol? Então ninguém o defende. */
export const isGoalOpen = (m, side) => {
  const keeper = getKeeper(m, getRival(side));
  return Math.abs(getU(keeper) - getGoalLine(m, side)) > 170;
};

/* ---------- bola presa no canto ---------- */

const STALL_MINUTE = 85;
/** Quanto tempo ele segura a bola, em passos: de 3 a 5 segundos. */
const STALL_TICKS = [90, 60];
/** Como termina, aprovado pelo Valter em 31/12/2026: falta, bola que bate no rival e sai, roubada e bola perdida pela linha. */
const STALL_ENDS = { foul: 0.3, won: 0.3, stolen: 0.25, lost: 0.15 };

/** Vencendo por um gol no fim, parte das jogadas vai para o canto. A vontade vem da postura (js/match-flow.js). */
function wantsToStall(m, p) {
  const { side } = p;
  if (m.minute < STALL_MINUTE || m.score[side] - m.score[getRival(side)] !== 1) return false;
  if (getAdvance(m, side, p) < 0.5 || m.stallSpell === m.spell) return false;
  m.stallSpell = m.spell; // uma decisão por posse
  return m.draw() < m.flow[side].stall || isWished(m, 'stall');
}

/** Leva a bola ao canto e a protege com o corpo. Devolve true enquanto cuida dela. */
export function runStall(m, p, rollBall) {
  if (!m.stall) {
    if (m.firstTouch || !wantsToStall(m, p)) return false;
    const spot = toSpot(
      getGoalLine(m, p.side) - getDirection(m, p.side) * 42, getV(p) < CENTER ? FIELD.far + 26 : FIELD.near - 26
    );
    m.stall = { p, spot, since: null, until: Infinity };
  }
  const { stall, ball } = m;
  if (!stall.since) {
    if (goTo(m, p, stall.spot, 5, 0.12) > 24) {
      rollBall(m, p);
      return true;
    }
    Object.assign(stall, { since: m.time, until: m.time + STALL_TICKS[0] + m.draw() * STALL_TICKS[1] });
    report(m, 'stall', p.side, { by: p });
  }
  const direction = getDirection(m, p.side);
  stall.face = Math.atan2(getV(p) < CENTER ? -1 : 1, direction * 0.7);
  move(p, 0, 0);
  p.yaw = turnTo(p.yaw, stall.face, 0.25);
  p.shieldUntil = m.time + 2;
  m.settle = null;
  const spot = { x: p.x + Math.cos(p.yaw) * 14, z: p.z + Math.sin(p.yaw) * 14 };
  Object.assign(ball, {
    x: ball.x + (spot.x - ball.x) * 0.3, z: ball.z + (spot.z - ball.z) * 0.3, h: 0, vx: 0, vz: 0, vh: 0
  });
  if (m.time > stall.until) endStall(m, stall);
  return true;
}

/** Dois rivais apertam quem segura a bola: por trás e pelo lado de dentro. Devolve null para os outros. */
export function getStallSpot(m, p) {
  const { stall } = m;
  if (!stall?.since || p.side === stall.p.side || !p.n) return null;
  const order = sortByDistance(getOutfielders(m, p.side).filter(mate => !mate.act && mate.stun <= 0), stall.p).indexOf(p);
  if (order < 0 || order > 1) return null;
  const angle = stall.face + Math.PI + (order ? 1.1 : 0);
  return { x: stall.p.x + Math.cos(angle) * (order ? 46 : 31), z: stall.p.z + Math.sin(angle) * (order ? 46 : 31) };
}

/** Bola que sai do canto pela linha mais perto, com o último toque de `last`. */
function sendOut(m, last) {
  const { ball, draw } = m;
  const { p } = m.stall;
  const isBehind = draw() < 0.5;
  const speedU = isBehind ? getDirection(m, p.side) * 6 : getDirection(m, p.side) * 1.5;
  const speedV = (getV(p) < CENTER ? -1 : 1) * (isBehind ? 0.6 : 2.6);
  Object.assign(ball, { vx: speedU + speedV, vz: speedV / GROUND_TILT, vh: 1 });
  m.owner = m.target = m.spell = m.settle = null;
  m.lastTouch = last.side;
  m.last = last;
  m.players.forEach(other => {
    if (getDistance(other, ball) < 90) other.freeAt = m.time + 16;
  });
}

function endStall(m, stall) {
  const { p } = stall;
  const [rival] = sortByDistance(getOutfielders(m, getRival(p.side)).filter(other => !other.act && other.stun <= 0), p);
  if (!rival || getDistance(rival, p) > 52) {
    if (m.time > stall.until + 60) m.stall = null; // ninguém veio: segue o jogo
    return;
  }
  let luck = m.draw();
  const how = Object.keys(STALL_ENDS).find(name => (luck -= STALL_ENDS[name]) < 0) ?? 'lost';
  report(m, 'stallEnd', p.side, { how });
  if (how === 'foul') {
    callFoul(m, rival, p, { isStall: true });
  } else if (how === 'stolen') {
    p.stun = 26;
    p.freeAt = m.time + 24;
    takeBall(m, rival);
    rival.burstUntil = m.time + 70;
  } else {
    if (how === 'won') startAct(rival, 'slide', 8, { speed: 0.6, until: 20 });
    sendOut(m, how === 'won' ? rival : p);
  }
  m.stall = null;
}

/* ---------- escanteio curto: quem recebe cruza ---------- */

export function crossFirstTime(m, p, cross, shoot) {
  const goal = { x: getGoalLine(m, p.side) + CENTER, z: CENTER / GROUND_TILT };
  startKick(m, p, () => cross(m, p) || shoot(m, p), getAngle(m.ball, goal));
}
