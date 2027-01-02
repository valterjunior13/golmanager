/* ==========================================================================
   PARTIDA SIMULADA: REGRAS, BOLA PARADA E JUIZ (Sprint 19.2)
   Falta, cartão, lateral, escanteio, tiro de meta, pênalti, gol e intervalo. A partida para em
   `m.phase`: primeiro o lance termina (`stage: 'dead'`) e só depois a bola é reposta (`stage: 'set'`).
   ========================================================================== */

import { FIELD, GOAL, GROUND_TILT, WALL_LEFT, WALL_RIGHT } from './visor-ground.js';
import {
  CENTER, clamp, FORMATION, fromPlan, getAdvance, getAngle, getDirection, getDistance, getGoalGap, getGoalLine, getJump,
  getKeeper, getKeeperSpot, getOutfielders, getRival, getStation, getU, getUp, getV, goTo, GRAVITY, HOLD_HANDS, isInBox, isKicking,
  mix, move, pose, poseCheer, putInHands, report, runKick, sortByDistance, startAct, startKick, toSpot
} from './match-sim-core.js';
import { cross, grabBall, launch, pickPass, playPass, shoot } from './match-sim-ball.js';
import {
  findAdvantage, isCaring, isListening, isProtesting, playAdvantage, runCare, runProtester, startCare, startProtest
} from './match-sim-mood.js';
import { getKeeperUpSpot, getShortSpot, planCorner, playShortCorner } from './match-sim-rare.js';

/** Meio das mãos em cada quadro do lateral: à frente, para o lado e de altura. Sai do gerador das folhas. */
const THROW_HANDS = [
  [12.7, 0, 42.4], [13.4, 0, 46.3], [10.2, 0, 55], [1.7, 0, 60.5], [-3.1, 0, 61], [-3.1, 0, 61], [-3.1, 0, 61], [4.9, 0, 62.5],
  [12.9, 0, 60.5]
];
/** Quadro em que a bola deixa as mãos, no lateral e na reposição do goleiro, e o ritmo do gesto. */
export const RELEASE = 8;
export const ARM_SPEED = 0.62;
/** Dureza da entrada, de 0 a 1: a partir daqui é entrada dura (amarelo) e entrada violenta (vermelho). */
const HARD = 0.47;
const BRUTAL = 0.76;
const YELLOW_CHANCE = 0.85;
/** Altura das placas em volta do campo. */
const BOARD_H = 17;
/** Quanto dura a festa do gol, em passos. */
const PARTY_TICKS = 128;
const PARTY_STYLES = ['hail', 'slide', 'pile', 'dance', 'fence'];
/** Recuperou a bola no próprio campo há menos que isso: o gol é de contra-ataque. */
const COUNTER_TICKS = 170;
const HALFTIME_TICKS = 60;
const FULLTIME_TICKS = 600;
/** De mais longe que isso, a falta vira passe ou bola na área. */
const DIRECT_RANGE = 330;
/** Mais que isso para o lado do gol, a falta perto da área é cruzada. */
const DIRECT_WIDTH = 115;

const RESTARTS = {
  throwIn: { stat: 'throws', origin: 'open' },
  corner: { stat: 'corners', origin: 'corner', wait: 30 },
  goalKick: { stat: 'goalKicks', origin: 'open', wait: 26 },
  freeKick: { origin: 'freeKick', wait: 48, maxWait: 110 },
  kickOff: { origin: 'open', wait: 24, maxWait: 170 },
  penalty: { origin: 'penalty', wait: 50 }
};

/** Quanto dura a calma de quem sai jogando, em passos. */
const CALM_TICKS = 100;

/* ---------- parar o jogo ---------- */

/** Para o jogo. A bola é de `side`, em (u, v). `victim` não cobra a falta que sofreu. */
export function stopPlay(m, type, side, u, v, { victim = null } = {}) {
  if (m.phase) return;
  m.owner = m.target = m.aerial = m.presser = m.hold = m.spell = m.stand = m.stall = null;
  m.firstTouch = m.runner = m.scramble = m.rush = null;
  if (!m.shot?.isGoal) m.shot = null;
  m.possession = side;
  m.ball.isBack = false;
  const spot = toSpot(u, v);
  const [nearest] = sortByDistance(getOutfielders(m, side).filter(p => p !== victim), spot);
  m.phase = {
    type, side, spot, kicker: type === 'goalKick' ? getKeeper(m, side) : nearest,
    since: m.time, stage: type === 'kickOff' && !m.net ? 'set' : 'dead', stillFor: 0,
    isPlaced: false, isReady: false, wasCut: false, isParty: false, isLifted: false
  };
  const { stat } = RESTARTS[type];
  if (stat) m.stats[stat][side] += 1;
  if (type !== 'kickOff') report(m, type, side);
  if (type === 'corner') planCorner(m, m.phase);
  if (type === 'kickOff') planKickOff(m, m.phase);
  m.waitingCards.splice(0).forEach(card => raiseCard(m, card));
}

/** Lugar de cada um na saída de bola, no próprio campo. */
const getKickOffSpot = (m, p) => {
  const [advance, width] = FORMATION[p.role];
  return fromPlan(m, p.side, clamp(advance * 0.8, 0.09, 0.44), width);
};

/** Saída de bola: um atacante rola para trás, para o meio ou a defesa, e às vezes para o companheiro ao lado. */
function planKickOff(m, phase) {
  const players = getOutfielders(m, phase.side);
  phase.kicker = players.find(p => p.role === (m.draw() < 0.5 ? 4 : 5)) ?? players.find(p => p.role > 3) ?? phase.kicker;
  const mates = players.filter(p => p !== phase.kicker);
  const middle = mates.filter(p => p.role === 3);
  const backs = mates.filter(p => p.role < 3);
  const beside = mates.filter(p => p.role > 3);
  const luck = m.draw();
  const order = luck < 0.6 ? [middle, backs, beside] : luck < 0.88 ? [backs, middle, beside] : [beside, middle, backs];
  const group = order.find(list => list.length) ?? [];
  phase.mate = group[Math.floor(m.draw() * group.length)] ?? null;
}

/** A bola vai no pé do companheiro, e o time sai jogando: por um tempo, ninguém rifa a bola. */
function playKickOff(m, kicker, mate) {
  m.calm = { side: kicker.side, until: m.time + CALM_TICKS };
  playPass(m, kicker, { to: { x: mate.x, z: mate.z }, distance: getDistance(m.ball, mate), isHigh: false, mate }, 0);
}

/** Um cartão de cada vez: o que chega com outro em andamento espera. */
function raiseCard(m, { by, color }) {
  if (!m.players.includes(by)) return;
  const card = { by, color: color === 'yellow' && by.isBooked ? 'second' : color, shown: null, from: m.time + 30, doneAt: null };
  if (m.card) m.cards.push(card);
  else m.card = card;
}

/** O expulso pode sair? Cada lado tem o seu limite, e o multiplicador da partida muda a chance. */
function canSendOff(m, side) {
  const { maxReds, redChance } = m.options;
  if (m.reds[side] >= maxReds) return false;
  return redChance[side] >= 1 || m.draw() <= redChance[side];
}

/** `by` derruba `on`. A dureza sai do jeito da entrada: por trás, em velocidade e perto do gol pesam mais. */
export function callFoul(m, by, on, { isStall = false } = {}) {
  const { side } = on;
  const gap = getGoalGap(m, side, on);
  const isPenalty = isInBox(m, side, on);
  m.stats.fouls[by.side] += 1;
  const dx = on.x - by.x;
  const dz = on.z - by.z;
  const distance = Math.hypot(dx, dz) || 1;
  const chase = clamp((dx * Math.cos(on.yaw) + dz * Math.sin(on.yaw)) / distance, 0, 1);
  const impact = Math.min(1, Math.hypot(by.vx - on.vx, by.vz - on.vz) / 5);
  const hardness = clamp(0.3 * chase + 0.3 * impact + 0.15 * (gap < 420 ? 1 : 0) + 0.35 * m.draw(), 0, 1);
  const isHard = hardness > HARD;
  const isBrutal = hardness > BRUTAL;
  if (isHard) {
    startAct(on, 'diveL', 12, {
      step: t => Math.min(11.5, 4 + t * 0.7), lift: t => -Math.min(14, t * 1.6), until: isBrutal ? 75 : 50,
      then: () => getUp(on, 'L')
    });
    on.stun = 60;
    startAct(by, 'slide', 8, { speed: 0.5, until: 30 });
    by.vx += (dx / distance) * 2.5;
    by.vz += (dz / distance) * 2.5;
  } else {
    startAct(on, 'bend', 12, { speed: 0.4, until: 24 });
    on.stun = 30;
  }
  by.stun = 45;

  let color = null;
  if (isBrutal) color = 'red';
  else if (isHard && m.draw() < YELLOW_CHANCE) color = by.isBooked ? 'second' : 'yellow';
  if (['red', 'second'].includes(color) && !canSendOff(m, by.side)) color = by.isBooked ? null : 'yellow';

  const mate = isPenalty || isBrutal || isStall ? null : findAdvantage(m, by, on);
  if (mate) {
    playAdvantage(m, on, mate, color && { by, color });
    return;
  }
  whistle(m);
  const spot = isPenalty
    ? [getGoalLine(m, side) - getDirection(m, side) * FIELD.spot, CENTER]
    : [clamp(getU(on), FIELD.left + 24, FIELD.right - 24), clamp(getV(on), FIELD.far + 12, FIELD.near - 12)];
  stopPlay(m, isPenalty ? 'penalty' : 'freeKick', side, ...spot, { victim: on });
  if (color) raiseCard(m, { by, color });
  if (isHard && !isPenalty) startCare(m, on);
  if (color || isPenalty) startProtest(m, by, Boolean(color));
}

const whistle = m => startAct(m.referee, 'whistle', 10, { speed: 0.6, until: 26 });

/** Com um a menos, um atacante recua para o lugar do zagueiro ou do meio-campista que saiu. */
function coverFor(m, { side, role }) {
  if (role > 3) return;
  const [forward] = getOutfielders(m, side).filter(p => p.role > 3).sort((a, b) => getAdvance(m, side, a) - getAdvance(m, side, b));
  if (forward) forward.role = role;
}

/** O expulso sai andando pela lateral mais perto, e o time segue com um a menos. */
function sendOff(m, p) {
  if (!m.players.includes(p)) return;
  m.players.splice(m.players.indexOf(p), 1);
  m.reds[p.side] += 1;
  p.act = p.kick = null;
  p.stun = 0;
  p.exit = toSpot(clamp(getU(p), FIELD.left + 80, FIELD.right - 80), getV(p) < CENTER ? FIELD.far - 30 : FIELD.near + 60);
  m.leaving.push(p);
  if (m.presser === p) m.presser = null;
  coverFor(m, p);
}

function scoreGoal(m, side) {
  m.score[side] += 1;
  m.net = { side, hit: null };
  m.shot.isGoal = true;
  const { own, by } = m.shot;
  m.scorer = own || m.last?.side !== side ? by : m.last;
  m.party = { side, from: m.time, until: m.time + PARTY_TICKS, style: PARTY_STYLES[Math.floor(m.draw() * PARTY_STYLES.length)] };
  const { won } = m;
  const isCounter = m.origin === 'open' && won.side === side && won.advance < 0.45 && m.time - won.at < COUNTER_TICKS;
  report(m, 'goal', side, { by: own ?? m.scorer, isOwn: Boolean(own), origin: m.origin, shot: m.shot, isCounter });
  // No alambrado, o artilheiro vai até as placas atrás do gol
  const outward = m.party.style === 'fence' ? -62 : 60;
  m.partySpot = toSpot(getGoalLine(m, side) - getDirection(m, side) * outward, getV(m.scorer) < CENTER ? 40 : 330);
  stopPlay(m, 'kickOff', getRival(side), FIELD.middle, CENTER);
  m.phase.since = m.time + PARTY_TICKS;
  m.phase.isParty = true;
}

/** Até que distância da trave a bola perdida ainda sai raspando nela. */
const POST_SCRAPE = 12;
/** Até onde o goleiro alcança uma bola solta que vai cruzando a linha. */
const KEEPER_STRETCH = 42;

/**
 * Bola solta que entra é gol: de quem atacava ou contra, se o último toque foi de um defensor. Ela gasta um gol do
 * ataque que o motor calculou, e por isso a média de gols da partida não muda.
 */
function scoreLooseGoal(m, side) {
  const { ball, last } = m;
  const mates = getOutfielders(m, side);
  const by = last?.side === side && last.n ? last : sortByDistance(mates, ball)[0];
  const own = last && last.side !== side && last.n ? last : null;
  m.credit[side] -= 1;
  m.shot = {
    by, side, own, outcome: 'goal', style: null, how: 'scramble', finish: null, gap: getGoalGap(m, side, by), isHeader: false, isPenalty: false
  };
  scoreGoal(m, side);
}

/** A bola passou da linha de fundo do gol que `side` ataca. */
function crossGoalLine(m, side) {
  const { ball } = m;
  const v = getV(ball);
  const goalLine = getGoalLine(m, side);
  const direction = getDirection(m, side);
  const isAcross = v > GOAL.far && v < GOAL.near;
  // Por cima do travessão, caindo a prumo: raspa a rede por cima, sem entrar
  if (isAcross && m.shot?.side === side && m.shot.outcome === 'wide' && m.shot.h > GOAL.height) {
    ball.h = Math.max(ball.h, GOAL.height + 1);
  }
  const isInMouth = isAcross && ball.h < GOAL.height;
  if (m.shot?.outcome === 'goal' && m.shot.side === side) {
    // No chute quase paralelo à linha, o passo que a cruza já termina ao lado do gol
    if (!isInMouth) {
      Object.assign(ball, toSpot(goalLine + direction, clamp(v, GOAL.far + 6, GOAL.near - 6)), { h: Math.min(ball.h, GOAL.height - 14) });
    }
    scoreGoal(m, side);
    return;
  }
  if (isInMouth && !m.owner) {
    const keeper = getKeeper(m, getRival(side));
    if (!m.shot && getDistance(keeper, ball) < KEEPER_STRETCH) {
      ball.x = goalLine - direction * 4 + v;
      grabBall(m, keeper);
      startAct(keeper, 'catch', 14, { until: 20 });
      return;
    }
    if (!m.shot && m.score[side] < m.options.maxGoals) {
      scoreLooseGoal(m, side);
      return;
    }
    // Finalização para fora que passou rente: volta para o campo ou raspa no poste e sai
    const post = v < CENTER ? GOAL.far : GOAL.near;
    const sign = v < CENTER ? -1 : 1;
    if (Math.abs(v - post) > POST_SCRAPE) {
      ball.x = goalLine - direction * 5 + v;
      ball.vx *= -0.4;
      m.shot = null;
      return;
    }
    const speed = ball.vx - ball.vz * GROUND_TILT;
    Object.assign(ball, toSpot(getU(ball), post + sign * 5), { vx: speed * 0.7 + sign * 1.6, vz: (sign * 1.6) / GROUND_TILT });
  }
  if (m.lastTouch === side) stopPlay(m, 'goalKick', getRival(side), goalLine - direction * 62, v < CENTER ? 142 : 228);
  else stopPlay(m, 'corner', side, goalLine - direction * 3, v < CENTER ? FIELD.far + 3 : FIELD.near - 3);
}

/** O gol chutado da linha de fundo corre rente a ela até a trave: ainda não saiu. */
function isRunningAlongLine({ shot, time }, side, v) {
  return shot?.outcome === 'goal' && shot.side === side && time < shot.at - 1.5 && (v <= GOAL.far || v >= GOAL.near);
}

/** A bola saiu? Quem tocou por último decide de quem ela é. */
export function checkOut(m) {
  const { ball } = m;
  const u = getU(ball);
  const v = getV(ball);
  for (const side of ['home', 'away']) {
    const over = getDirection(m, side) > 0 ? u - FIELD.right : FIELD.left - u;
    if (over <= 0) continue;
    if (isRunningAlongLine(m, side, v)) {
      Object.assign(ball, toSpot(getGoalLine(m, side), v));
      return;
    }
    crossGoalLine(m, side);
    return;
  }
  const isWide = v < FIELD.far - 2 || v > FIELD.near + 2;
  if (!isWide || m.time < m.inPlayAt) return;
  const line = v < CENTER ? FIELD.far - 5 : FIELD.near + 5;
  stopPlay(m, 'throwIn', getRival(m.lastTouch), clamp(u, FIELD.left + 30, FIELD.right - 30), line);
}

/* ---------- reposição ---------- */

/** Para onde o cobrador olha, e o lugar dele atrás da bola. */
function placeKicker(m, { type, side, spot, mate }) {
  const direction = getDirection(m, side);
  const v = getV(spot);
  let face = direction > 0 ? 0 : Math.PI;
  if (type === 'throwIn') face = v < CENTER ? Math.PI / 2 : -Math.PI / 2;
  else if (type === 'corner') face = Math.atan2((CENTER - v) / GROUND_TILT, -direction * 90 + CENTER - v);
  else if (type === 'kickOff' && mate) face = getAngle(spot, getKickOffSpot(m, mate));
  else if (type === 'freeKick' || type === 'penalty') {
    face = Math.atan2((CENTER - v) / GROUND_TILT, getGoalLine(m, side) + CENTER - spot.x);
  }
  const back = { throwIn: 0, kickOff: 14 }[type] ?? 34;
  return { x: spot.x - Math.cos(face) * back, z: spot.z - Math.sin(face) * back, face };
}

/** Lugar de cada um na cobrança. */
function placePlayer(m, p, phase) {
  const { type, side, spot, kicker, isLifted } = phase;
  if (p === kicker) {
    const place = placeKicker(m, phase);
    phase.face = place.face;
    return place;
  }
  if (!p.n) return phase.isKeeperUp && p.side === side ? getKeeperUpSpot(m, phase) : getKeeperSpot(m, p);

  const isMine = p.side === side;
  const direction = getDirection(m, side);
  const goalLine = getGoalLine(m, side);
  const gap = getGoalGap(m, side, spot);
  const isNear = gap < DIRECT_RANGE;
  const i = getOutfielders(m, p.side).filter(mate => mate !== kicker).indexOf(p);

  if (type === 'kickOff') return getKickOffSpot(m, p);
  if (type === 'corner' || (type === 'freeKick' && isNear && isLifted)) {
    const near = getV(spot) < CENTER ? -1 : 1;
    if (isMine && i === 3 && phase.isShort) return getShortSpot(m, phase);
    if (isMine && i === 3) return toSpot(goalLine - direction * 330, CENTER);
    if (isMine) return toSpot(goalLine - direction * [62, 95, 150][i % 3], CENTER + near * [38, -12, 14][i % 3] + (i > 2 ? 30 : 0));
    return toSpot(goalLine - direction * [44, 78, 128, 58, 190][i % 5], CENTER + near * [40, -6, 18, 10, -20][i % 5]);
  }
  if (type === 'penalty') {
    return toSpot(goalLine - direction * (FIELD.box + 26 + (isMine ? 0 : 18)), 90 + i * 45 + (isMine ? 0 : 20));
  }
  if (type === 'freeKick' && !isMine && gap < 360 && i < 3) {
    // Barreira: três, entre a bola e o gol
    const angle = Math.atan2(CENTER / GROUND_TILT - spot.z, goalLine + CENTER - spot.x);
    const across = (i - 1) * 20;
    p.wallUntil = m.time + 3;
    return {
      x: spot.x + Math.cos(angle) * 96 - Math.sin(angle) * across, z: spot.z + Math.sin(angle) * 96 + Math.cos(angle) * across
    };
  }
  if (type === 'freeKick' && isMine && isNear) {
    const far = getV(spot) < CENTER ? 1 : -1;
    const v = clamp(getV(spot) + far * [150, 190, 120, 20][i % 4], 40, 330);
    return toSpot(goalLine - direction * [120, 150, 210, 330][i % 4], v);
  }
  if (type === 'throwIn' && isMine && i < 2) {
    const u = clamp(getU(spot) + direction * (i ? -70 : 95), FIELD.left + 60, FIELD.right - 60);
    return toSpot(u, getV(spot) < CENTER ? 95 + i * 30 : 275 - i * 30);
  }
  const base = getStation(m, p, isMine, spot);
  const distance = getDistance(base, spot);
  if (isMine || distance >= 92) return base;
  // O rival dá espaço para a cobrança
  const scale = 96 / (distance || 1);
  return { x: spot.x + (base.x - spot.x) * scale, z: spot.z + (base.z - spot.z) * scale };
}

/** Corte para a cobrança: bola no lugar e todos posicionados. O visor funde as duas imagens. */
function cutToRestart(m, phase) {
  const { ball, draw, referee } = m;
  const { kicker, spot, side, type } = phase;
  m.net = m.shot = m.party = m.stand = null;
  const carried = m.care?.isStretcher ? m.care.p : null;
  m.leaving = [];
  m.cutAt = m.time;
  m.care = m.protest = null;
  Object.assign(phase, { stage: 'set', isPlaced: true, wasCut: true, since: m.time, setAt: m.time });
  Object.assign(ball, spot, { h: 0, vx: 0, vz: 0, vh: 0 });
  for (const p of [kicker, ...m.players.filter(other => other !== kicker)]) {
    const place = placePlayer(m, p, phase);
    const isExact = p === kicker || !p.n;
    Object.assign(p, {
      x: place.x + (isExact ? 0 : (draw() - 0.5) * 24), z: place.z + (isExact ? 0 : (draw() - 0.5) * 24),
      vx: 0, vz: 0, speed: 0, act: null, kick: null, stun: 0, lift: 0, isIdle: false
    });
    p.yaw = place.face ?? getAngle(p, ball);
  }
  // Quem saiu de maca já está bem: volta pela lateral de cá
  if (carried) Object.assign(carried, toSpot(clamp(getU(carried), FIELD.left + 60, FIELD.right - 60), FIELD.near - 6));
  Object.assign(referee, getRefereeSpot(spot, getDirection(m, side)), { vx: 0, vz: 0, speed: 0, act: null });
  if (type === 'throwIn') putInHands(m, kicker, HOLD_HANDS);
}

/** A bola saiu ou o juiz parou: o lance anterior termina antes de qualquer reposição. */
function runDead(m, phase) {
  const { ball } = m;
  const { type, side, spot, kicker } = phase;
  const wait = m.time - phase.since;
  runLooseBall(m, phase);
  const isResting = !m.stand && ball.h < 0.5 && Math.hypot(ball.vx, ball.vz) < 0.7;
  phase.stillFor = isResting ? phase.stillFor + 1 : 0;
  const isFoul = type === 'freeKick';
  const isThrowNear = type === 'throwIn' && getDistance(ball, spot) < 150;
  const isFetching = isThrowNear && !phase.wasInStand && isResting && getDistance(kicker, ball) < 330;
  for (const p of m.players) {
    if (p.act || p.kick || runProtester(m, p)) continue;
    if (p === kicker && (isFoul || isThrowNear)) {
      goTo(m, p, { x: ball.x - Math.cos(p.yaw) * 6, z: ball.z - Math.sin(p.yaw) * 6 }, 4.4, 0.08);
    } else if (!p.n) {
      goTo(m, p, getKeeperSpot(m, p), 2.2, 0.05);
    } else {
      goTo(m, p, isFoul ? placePlayer(m, p, phase) : getStation(m, p, p.side === side, spot), isFoul ? 4.4 : 2.3, 0.05);
    }
  }
  if (isFoul) {
    if (phase.stillFor <= 3) return;
    phase.isLifted = getGoalGap(m, side, ball) < DIRECT_RANGE && Math.abs(getV(ball) - CENTER) >= DIRECT_WIDTH;
    Object.assign(phase, { spot: { x: ball.x, z: ball.z }, stage: 'set', isPlaced: true, setAt: m.time });
    return;
  }
  if (isFetching && getDistance(kicker, ball) < 22) {
    // O cobrador do lateral apanha a bola com as mãos, sem corte
    Object.assign(phase, { stage: 'set', isPlaced: true, setAt: m.time, pickedAt: { x: ball.x, z: ball.z } });
    startAct(kicker, 'bend', 12, { speed: 0.8, until: 15 });
    return;
  }
  const isOver = phase.stillFor > (isFetching ? 60 : 12) || wait > 190;
  if (isOver && wait > 28 && !m.card && !isProtesting(m)) cutToRestart(m, phase);
}

function runThrowIn(m, phase) {
  const { ball } = m;
  const { kicker, pickedAt } = phase;
  if (phase.throwAt) {
    const frame = (m.time - phase.throwAt) * ARM_SPEED;
    putInHands(m, kicker, THROW_HANDS[Math.min(RELEASE, Math.floor(frame))]);
    if (frame >= RELEASE && !m.card) restart(m, phase);
    return;
  }
  const age = m.time - phase.setAt;
  const lift = pickedAt ? clamp((age - 5) / 10, 0, 1) : 1;
  if (lift > 0) {
    putInHands(m, kicker, HOLD_HANDS);
    if (lift < 1) {
      Object.assign(ball, { x: mix(pickedAt.x, ball.x, lift), z: mix(pickedAt.z, ball.z, lift), h: ball.h * lift });
    }
  }
  kicker.holdingUntil = m.time + 2;
  if (!phase.isReady || kicker.act || age <= 20 || kicker.speed >= 0.8 || m.card) return;
  phase.throwAt = m.time;
  startAct(kicker, 'throw', 12, { speed: ARM_SPEED, until: 24, face: phase.face });
}

/** Mergulho no montinho: sobe numa curva e cai em cima de quem já está lá. */
const getLeapLift = level => t => {
  const q = Math.min(1, t / 12);
  return level * q + Math.sin(q * Math.PI) * 14;
};

/** Gesto de quem chegou ao lugar da festa. `order`: o artilheiro é o 0. */
function joinParty(m, p, order) {
  const until = PARTY_TICKS;
  const isScorer = order === 0;
  const { style } = m.party;
  if (style === 'dance') {
    startAct(p, 'dance', 16, { until, face: Math.PI / 2, step: t => (t * 0.62) % 16, isParty: true });
  } else if (style === 'pile' && order < 3) {
    startAct(p, 'leap', 7, { speed: 0.55, until, face: order === 2 ? Math.PI : 0, lift: getLeapLift(order * 11), isParty: true });
  } else if (style === 'slide' && isScorer) {
    startAct(p, 'knees', 5, { speed: 0.7, until, face: p.yaw, isParty: true });
  } else if (style === 'fence' && isScorer) {
    const face = getDirection(m, p.side) > 0 ? 0 : Math.PI;
    startAct(p, 'fist', 1, { until, face, lift: t => Math.abs(Math.sin(t * 0.24)) * 9, isParty: true });
  }
}

/** Lugar de cada um na festa. No alambrado, a fila segue as placas, do canto para o gol. */
function getPartyPlace({ party, partySpot, homeDirection }, order) {
  if (party.style === 'pile' && order < 3) return { x: partySpot.x + order * 2, z: partySpot.z };
  if (party.style !== 'fence') return keepOnGrass({ x: partySpot.x + (order - 1) * 26, z: partySpot.z + (order % 2) * 30 });
  const direction = party.side === 'home' ? homeDirection : -homeDirection;
  const inward = getV(partySpot) < CENTER ? 1 : -1;
  return keepOnGrass(toSpot(getU(partySpot) - direction * (order % 2) * 22, getV(partySpot) + inward * order * 17));
}

/** Folga entre quem comemora e as placas. */
const WALL_GAP = 16;
/** O ponto mais próximo ainda dentro do gramado, para ninguém comemorar na torcida. */
function keepOnGrass(point) {
  return toSpot(clamp(getU(point), WALL_LEFT + WALL_GAP, WALL_RIGHT - WALL_GAP), clamp(getV(point), 8, FIELD.near + 30));
}

function runCelebration(m) {
  const { side, style } = m.party;
  const fans = [m.scorer, ...getOutfielders(m, side).filter(p => p !== m.scorer)];
  for (const p of m.players) {
    if (p.act && p.n === 0 && p.side !== side) continue;
    if (p.act?.isDown) continue; // ainda no chão, depois do peixinho ou da bicicleta
    if (p.kick) {
      runKick(m, p);
    } else if (p.side !== side) {
      move(p, p.vx * 0.9, p.vz * 0.9);
      p.isSad = p.speed < 0.6;
    } else {
      p.isCheering = true;
      if (!p.n || p.act?.isParty) {
        const isSliding = p.act?.anim === 'knees';
        if (isSliding) Object.assign(p, keepOnGrass({ x: p.x + p.vx, z: p.z + p.vz }), { vx: p.vx * 0.92, vz: p.vz * 0.92 });
        else if (p.act?.anim !== 'leap') move(p, 0, 0);
        continue;
      }
      const order = fans.indexOf(p);
      const distance = goTo(m, p, getPartyPlace(m, order), order ? 5 : 5.4, 0.09);
      if (distance > 40) p.phase += p.speed / 75.7;
      const reach = { slide: 90, pile: 34 }[style] ?? 28;
      if (distance < reach) joinParty(m, p, order);
    }
  }
}

/** Bola parada: do apito até a cobrança. */
export function runPhase(m) {
  const { phase } = m;
  runCare(m);
  if (m.care?.isStretcher && !isCaring(m)) {
    if (!m.card) cutToRestart(m, phase);
    return;
  }
  const { type, side, kicker } = phase;
  if (phase.isParty) {
    if (m.time < phase.since) {
      runCelebration(m);
      return;
    }
    phase.isParty = false;
    cutToRestart(m, phase);
    return;
  }
  if (phase.stage === 'dead') {
    runDead(m, phase);
    return;
  }
  if (!phase.isPlaced) {
    Object.assign(phase, { isPlaced: true, setAt: m.time });
    Object.assign(m.ball, phase.spot, { h: 0, vx: 0, vz: 0, vh: 0 });
  }
  let late = 0;
  for (const p of m.players) {
    if (p.act || p.kick || runProtester(m, p)) continue;
    const place = placePlayer(m, p, phase);
    const pace = p === kicker ? (phase.pickedAt ? 3.4 : 5.2) : 4.9;
    const distance = goTo(m, p, place, pace, 0.08, place.face ?? null);
    if (p === kicker) phase.isReady = distance < 14 || (p.isIdle && distance < 28);
    else if (distance > 70) late += 1;
  }
  if (type === 'throwIn') {
    runThrowIn(m, phase);
    return;
  }
  const isDirect = type === 'freeKick' && !phase.isLifted && getGoalGap(m, side, phase.spot) < DIRECT_RANGE;
  const wait = m.time - phase.since;
  const minWait = isDirect ? 84 : RESTARTS[type].wait;
  const maxWait = isDirect ? 170 : RESTARTS[type].maxWait ?? 120;
  const isWaitingOthers = late > (isDirect ? 0 : 2) && wait < maxWait;
  if (isCaring(m) || !phase.isReady || m.card || m.time - phase.setAt < 20 || wait < minWait || isWaitingOthers) return;
  restart(m, phase);
}

/** Lateral: a bola vai com as mãos, curta e para dentro do campo. */
function throwIn(m, kicker) {
  const { ball } = m;
  const pass = pickPass(m, kicker, { isThrowIn: true, isFree: true })
    ?? { to: toSpot(getU(kicker), CENTER), distance: 150, mate: null };
  const distance = Math.min(pass.distance, 230);
  const angle = getAngle(ball, pass.to);
  const to = { x: ball.x + Math.cos(angle) * distance, z: ball.z + Math.sin(angle) * distance };
  const spot = toSpot(clamp(getU(to), FIELD.left + 50, FIELD.right - 50), clamp(getV(to), 62, 308));
  launch(m, kicker, spot, { isHigh: true, total: 20 + distance * 0.05, height: 4 });
  kicker.freeAt = m.time + 40;
  m.inPlayAt = m.time + 7;
  m.target = { mate: pass.mate };
}

function shootFreeKick(m, kicker) {
  report(m, 'directKick', kicker.side);
  shoot(m, kicker);
  m.players.forEach(p => {
    if (p.side !== kicker.side && p.wallUntil > m.time - 12) startAct(p, 'hop', 1, { until: 15, lift: getJump(15) });
  });
}

/** Cobra: devolve a bola ao jogo. */
function restart(m, phase) {
  const { type, side, kicker, spot } = phase;
  m.phase = null;
  m.owner = m.protest = null;
  m.origin = RESTARTS[type].origin;
  m.originUntil = m.time + 130;
  if (type === 'throwIn') {
    throwIn(m, kicker);
    return;
  }
  const isNear = getGoalGap(m, side, spot) < DIRECT_RANGE;
  const passLong = (fallback, getPressure) => {
    const pass = pickPass(m, kicker, { isFree: true }) ?? { ...fallback(), isHigh: true, mate: null };
    playPass(m, kicker, pass, getPressure(pass));
  };
  let strike = () => passLong(
    () => ({ to: fromPlan(m, side, 0.5, m.draw()), distance: 420 }), pass => (type === 'goalKick' && pass.isHigh ? 0.6 : 0)
  );
  const mate = phase.isShort ? getOutfielders(m, side).filter(p => p !== kicker)[3] : null;
  if (type === 'penalty') strike = () => shoot(m, kicker, { isPenalty: true });
  else if (type === 'kickOff' && phase.mate) strike = () => playKickOff(m, kicker, phase.mate);
  else if (mate) strike = () => playShortCorner(m, kicker, mate);
  else if (type === 'corner' || phase.isLifted) {
    if (phase.isKeeperUp) m.keeperUpAt = m.time;
    strike = () => cross(m, kicker) || passLong(() => ({ to: toSpot(FIELD.middle, CENTER), distance: 300 }), () => 0);
  } else if (type === 'freeKick' && isNear && Math.abs(getV(spot) - CENTER) < DIRECT_WIDTH) {
    strike = () => shootFreeKick(m, kicker);
  }
  startKick(m, kicker, strike, phase.face);
}

/* ---------- bola fora de jogo ---------- */

/** Um torcedor ficou com a bola: depois de um instante, ele a joga de volta. */
function runBallInStand(m, phase) {
  const { ball, stand } = m;
  stand.t += 1;
  if (stand.t < 12) {
    ball.h = stand.h + Math.sin(stand.t * 0.5) * 2;
    return;
  }
  const isBehind = stand.wall !== 'far';
  let u = clamp(stand.u, FIELD.left + 20, FIELD.right - 20);
  let v = 16;
  if (isBehind) {
    u = stand.wall === 'right' ? WALL_RIGHT - 34 : WALL_LEFT + 34;
    v = clamp(stand.v + (stand.v < CENTER ? -30 : 30), 24, 350);
    // Atrás do gol, ela volta pelo lado da rede
    if (v > GOAL.far - 14 && v < GOAL.near + 14) v = v < CENTER ? GOAL.far - 26 : GOAL.near + 26;
  }
  const to = toSpot(u, v);
  const time = Math.max(24, getDistance(ball, to) / 11);
  Object.assign(ball, {
    vx: (to.x - ball.x) / time, vz: (to.z - ball.z) / time, vh: -ball.h / time + (GRAVITY * time) / 2, isBack: true
  });
  m.stand = null;
  phase.wasInStand = true;
}

/** Bola fora: quica, bate nas placas, passa por trás do gol ou cai na torcida, que a devolve. */
function runLooseBall(m, phase) {
  if (m.stand) {
    runBallInStand(m, phase);
    return;
  }
  const { ball } = m;
  const isFoul = phase.type === 'freeKick';
  const before = { u: getU(ball), v: getV(ball) };
  ball.x += ball.vx;
  ball.z += ball.vz;
  ball.vh -= GRAVITY;
  ball.h += ball.vh;
  if (ball.h <= 0) {
    ball.h = 0;
    ball.vh = ball.vh < -1.2 ? -ball.vh * 0.45 : 0;
    const speed = Math.hypot(ball.vx, ball.vz);
    const drag = isFoul ? 0.45 : 0.17;
    const keep = speed > drag ? 1 - drag / speed : 0;
    ball.vx *= keep;
    ball.vz *= keep;
  }
  let u = getU(ball);
  let v = getV(ball);
  let speedU = ball.vx - ball.vz * GROUND_TILT;
  let speedV = ball.vz * GROUND_TILT;
  const apply = () => Object.assign(ball, toSpot(u, v), { vz: speedV / GROUND_TILT, vx: speedU + speedV });
  if (isFoul) {
    u = clamp(u, FIELD.left + 24, FIELD.right - 24);
    v = clamp(v, FIELD.far + 12, FIELD.near - 12);
    apply();
    return;
  }

  // Rede por fora: em cima, atrás e nos lados
  for (const [goalLine, direction] of [[FIELD.right, 1], [FIELD.left, -1]]) {
    const inside = (u - goalLine) * direction;
    const isInNet = inside > 0 && inside < GOAL.depth && v > GOAL.far && v < GOAL.near && ball.h < GOAL.height;
    if (!isInNet) continue;
    if ((before.u - goalLine) * direction >= GOAL.depth) {
      u = goalLine + direction * GOAL.depth;
      speedU *= -0.3;
    } else if (before.v <= GOAL.far) {
      v = GOAL.far;
      speedV *= -0.3;
    } else if (before.v >= GOAL.near) {
      v = GOAL.near;
      speedV *= -0.3;
    } else if (ball.vh < 0) {
      ball.h = GOAL.height;
      ball.vh *= -0.35;
      speedU += direction * 0.8;
    }
    apply();
  }

  // Do lado de cá, ela para logo depois da linha
  const near = FIELD.near + 6;
  if (v > near && ball.h < 30) {
    // Se já passou da linha pelo alto, volta rolando até ela
    v = Math.max(near, Math.min(v, before.v - 5));
    speedV *= -0.25;
    speedU *= 0.6;
    apply();
  } else if (v > near + 40) {
    v = near + 40;
    speedV = 0;
    apply();
  }

  // Placas e torcida, dos outros três lados
  if (ball.isBack) return;
  const wasInside = { far: before.v >= 0, right: before.u <= WALL_RIGHT, left: before.u >= WALL_LEFT };
  for (const [wall, over] of [['far', -v / GROUND_TILT], ['right', u - WALL_RIGHT], ['left', WALL_LEFT - u]]) {
    if (over <= 0) continue;
    if ((over < 9 || wasInside[wall]) && ball.h < BOARD_H) {
      if (wall === 'far') {
        v = 1;
        speedV *= -0.2;
        speedU *= 0.55;
      } else {
        u = wall === 'right' ? WALL_RIGHT - 1 : WALL_LEFT + 1;
        speedU *= -0.38;
        speedV *= 0.7;
      }
      apply();
      continue;
    }
    // Na esquerda, a arquibancada começa mais longe e sobe na diagonal da imagem
    const isCaught = wall === 'left' ? over > 44 && ball.h <= over - 40 : ball.h <= BOARD_H + 4 + over * 0.55;
    if (!isCaught) continue;
    m.stand = { t: 0, h: ball.h, u, v, wall };
    ball.vx = ball.vz = ball.vh = 0;
    return;
  }
}

/* ---------- juiz ---------- */

/** O juiz acompanha de longe, do lado mais vazio do campo. */
function getRefereeSpot(point, direction) {
  const v = getV(point);
  return toSpot(
    clamp(getU(point) - direction * 120, FIELD.left + 60, FIELD.right - 60), clamp(v + (v < CENTER ? 95 : -95), 30, 340)
  );
}

function runCard(m) {
  const { card, referee } = m;
  if (m.time <= card.from) return;
  const showCard = until => startAct(referee, 'card', 11, { speed: 0.55, until, face: Math.PI * 0.75 });
  if (!card.doneAt) {
    const distance = goTo(m, referee, { x: card.by.x + 42, z: card.by.z - 10 }, 5.6, 0.09);
    if (distance >= 20 && m.time <= card.from + 60) return;
    card.doneAt = m.time;
    card.shown = card.color === 'red' ? 'red' : 'yellow';
    showCard(44);
    if (card.color !== 'red') {
      m.stats.cards[card.by.side] += 1;
      card.by.isBooked = true;
    }
    report(m, card.color, card.by.side, { by: card.by });
    return;
  }
  const isSecond = card.color === 'second';
  if (isSecond && m.time > card.doneAt + 40 && card.shown === 'yellow') {
    card.shown = 'red';
    showCard(40);
  } else if (m.time > card.doneAt + (isSecond ? 84 : 46)) {
    m.card = m.cards.shift() ?? null;
    if (m.card) m.card.from = m.time + 10;
    if (card.color !== 'yellow') sendOff(m, card.by);
  }
}

export function runReferee(m) {
  const { referee } = m;
  if (m.card) runCard(m);
  else if (isListening(m)) move(referee, 0, 0);
  else if (!referee.act) goTo(m, referee, getRefereeSpot(m.phase?.spot ?? m.ball, getDirection(m, m.possession)), 5, 0.04);
  pose(m, referee);
}

/* ---------- intervalo ---------- */

/** O pé já armou o chute, ou o escanteio curto ainda vai virar cruzamento: o juiz espera a bola sair. */
export const isAboutToKick = m => m.players.some(isKicking) || m.target?.plan === 'shortCorner';

/** O 45 só fecha quando não há lance de perigo, cobrança, cartão nem festa em andamento. */
export function canEndHalf(m) {
  const { shot, aerial, card, party, phase } = m;
  return !shot && !aerial && !isAboutToKick(m) && !card && !party && (!phase || ['throwIn', 'goalKick', 'kickOff'].includes(phase.type));
}

export function startHalftime(m) {
  m.halftime = { t: 0 };
  startAct(m.referee, 'whistle', 10, { speed: 0.4, until: 40 });
  report(m, 'halftime', null);
}

/** Depois do apito, todos param. A partida então espera por startSecondHalf. */
export function runHalftime(m) {
  const { ball, halftime } = m;
  halftime.t += 1;
  m.players.forEach(p => {
    p.act = p.kick = null;
    move(p, 0, 0);
    pose(m, p);
  });
  ball.vx *= 0.9;
  ball.vz *= 0.9;
  ball.x += ball.vx;
  ball.z += ball.vz;
  ball.h = Math.max(0, ball.h - 2);
  pose(m, m.referee);
}

/** Fim de jogo: quem venceu comemora no meio do campo, e quem perdeu lamenta. */
export function startFulltime(m) {
  // Cartão de uma vantagem que não teve parada depois: o juiz o anota no apito final
  m.waitingCards.splice(0).forEach(({ by, color }) => {
    report(m, color === 'yellow' && by.isBooked ? 'second' : color, by.side, { by });
  });
  const { home, away } = m.score;
  m.fulltime = { winner: home === away ? null : home > away ? 'home' : 'away', t: 0 };
  m.phase = m.hold = m.card = m.care = m.protest = null;
  startAct(m.referee, 'whistle', 10, { speed: 0.55, until: 60, face: Math.PI / 2 });
}

export function runFulltime(m) {
  const { ball, fulltime } = m;
  if (fulltime.t > FULLTIME_TICKS) return;
  fulltime.t += 1;
  ball.vx *= 0.9;
  ball.vz *= 0.9;
  ball.x += ball.vx;
  ball.z += ball.vz;
  ball.h = Math.max(0, ball.h - 2);
  for (const p of m.players) {
    p.act = p.kick = null;
    if (p.side === fulltime.winner && p.n) {
      const i = getOutfielders(m, p.side).indexOf(p);
      const spot = keepOnGrass({ x: ball.x + (i - 2) * 34, z: ball.z + 40 + (i % 2) * 34 });
      if (goTo(m, p, spot, 4.6, 0.08) > 40) p.phase += p.speed / 75.7;
      poseCheer(m, p);
      continue;
    }
    move(p, p.vx * 0.85, p.vz * 0.85);
    pose(m, p);
    if (p.speed < 0.6 && fulltime.winner && p.side !== fulltime.winner) Object.assign(p, { anim: 'lament', frame: 0 });
  }
  pose(m, m.referee);
}

export const isWaitingSecondHalf = m => Boolean(m.halftime && m.halftime.t >= HALFTIME_TICKS);

/** Os times trocam de lado, e a saída é do visitante. */
export function startSecondHalf(m) {
  m.homeDirection = -1;
  m.isSecondHalf = true;
  m.halftime = m.phase = m.net = m.shot = m.party = m.card = m.care = m.protest = null;
  m.leaving = [];
  kickOff(m, 'away');
  m.cutAt = m.time;
}

/** Todos nos seus lugares, com a bola no meio. */
export function kickOff(m, side) {
  m.players.forEach(p => {
    const [advance, width] = FORMATION[p.role];
    Object.assign(p, fromPlan(m, p.side, clamp(advance * 0.8, 0.02, 0.46), width), {
      vx: 0, vz: 0, speed: 0, stun: 0, freeAt: 0, act: null, kick: null, yaw: getDirection(m, p.side) > 0 ? 0 : Math.PI
    });
  });
  Object.assign(m.ball, toSpot(FIELD.middle, CENTER), { h: 0, vx: 0, vz: 0, vh: 0 });
  stopPlay(m, 'kickOff', side, FIELD.middle, CENTER);
  const { kicker } = m.phase;
  const { x, z, face } = placePlayer(m, kicker, m.phase);
  Object.assign(kicker, { x, z, yaw: face });
}

/** Time com menos gente, quando a partida recomeça no meio (js/match-field.js). */
export function removePlayers(m, side, count) {
  const leaving = getOutfielders(m, side).slice(0, count);
  m.players = m.players.filter(p => !leaving.includes(p));
  m.reds[side] = count;
  leaving.forEach(p => coverFor(m, p));
}
