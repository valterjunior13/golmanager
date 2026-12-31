/* ==========================================================================
   PARTIDA SIMULADA EM CAMPO (Sprint 19.2)
   O jogo inteiro, do apito ao apito, sem lance pronto: gol, falta, escanteio e lateral nascem da jogada.
   Módulo puro, sem DOM. A mesma semente com as mesmas posturas dá sempre a mesma partida.
   Campo e corpo ficam em js/match-sim-core.js; a bola, em match-sim-ball.js; as regras, em match-sim-rules.js;
   as jogadas de ataque, em match-sim-skills.js; as raras, em match-sim-rare.js; vantagem, reclamação e atendimento, em
   match-sim-mood.js; o goleiro, em match-sim-keeper.js; e o jogo com a bola
   rolando, em match-sim-play.js. Quem a liga à partida do motor é js/match-field.js.
   ========================================================================== */

import { FIELD, GOAL, GROUND_TILT } from './visor-ground.js';
import {
  CENTER, clamp, createDraw, createPlayer, createReferee, FORMATION, getAdvance, getDirection, getGoalLine, getRival, getU,
  getV, goTo, GRAVITY, pose, poseCheer, runKick, toSpot
} from './match-sim-core.js';
import { takeBall } from './match-sim-ball.js';
import { getStaff } from './match-sim-mood.js';
import { runPlay } from './match-sim-play.js';
import {
  canEndHalf, isAboutToKick, isWaitingSecondHalf, kickOff, removePlayers, runFulltime, runHalftime, runPhase, runReferee, startFulltime,
  startHalftime, startSecondHalf
} from './match-sim-rules.js';

export const TICKS_PER_SECOND = 30;
/** Quanto dura a partida em 1x, sem contar o intervalo (escolha do Valter, 30/12/2026). */
export const MATCH_SECONDS = 150;

const createPair = value => ({ home: value, away: value });

function createStats() {
  const names = ['shots', 'corners', 'fouls', 'throws', 'goalKicks', 'cards', 'held'];
  const pairs = Object.fromEntries(names.map(name => [name, createPair(0)]));
  return { ...pairs, saves: 0, posts: 0, blocks: 0, wides: 0, ticks: 0, dead: 0 };
}

/** Bola dentro do gol: vai até a rede, que estufa e a segura. */
function runBallInNet({ ball, net, time }, goalLine, direction) {
  ball.x += ball.vx;
  ball.z += ball.vz;
  ball.vh -= GRAVITY;
  ball.h = Math.max(0, ball.h + ball.vh);
  if (!ball.h) {
    ball.vh = ball.vh < -1 ? -ball.vh * 0.4 : 0;
    ball.vx *= 0.9;
    ball.vz *= 0.9;
  }
  const v = getV(ball);
  const depth = GOAL.depth - 22 * (Math.min(ball.h, GOAL.height) / GOAL.height) ** 2 - 7;
  const isAtNet = (getU(ball) - goalLine) * direction > depth;
  if (isAtNet && (ball.vx - ball.vz * GROUND_TILT) * direction > 0) {
    net.hit ??= { at: time, v: Math.round(v), h: Math.round(ball.h), power: Math.hypot(ball.vx, ball.vz) };
    ball.vz *= 0.2;
    ball.vx = ball.vz * GROUND_TILT - direction * 0.3;
    ball.x = goalLine + direction * depth + v;
  }
  const edge = clamp(getV(ball), GOAL.far + 6, GOAL.near - 6);
  if (edge === getV(ball)) return;
  Object.assign(ball, toSpot(getU(ball), edge), { vz: ball.vz * -0.2 });
}

/**
 * Quanto do ataque calculado pelo motor vira crédito de gol. Acertado para o campo dar os gols do motor em cada
 * postura e diferença de força: quem tem pouco a bola precisa de menos, e quem a tem demais acaba o jogo com
 * chance guardada, que `unspent` devolve. Contra zaga adiantada (`rivalLine`), chega-se mais vezes ao gol: `open`
 * desconta, para o Ofensivo e o Tudo ou Nada não sofrerem mais gols do que o motor manda.
 */
function getCreditScale(possession, pace, rivalLine) {
  const strength = pace > 1.24 ? (Math.min(pace, 2.4) - 1.24) * 0.28 : (pace - 1.24) * 0.1;
  const unspent = Math.max(0, possession - 0.56) * 2.6 * Math.min(1, pace);
  const open = clamp(rivalLine / 0.07, 0, 2) * clamp(pace - 0.7, 0, 1) * 0.34;
  return 1.13 + (0.5 - possession) * 1.7 + strength + unspent - open;
}

/** Guarda o ataque que o motor calcula para este passo, à espera de uma finalização. */
function addCredit(m) {
  for (const side of ['home', 'away']) {
    const pace = m.pace[side];
    m.credit[side] += (pace * getCreditScale(m.flow[side].possession, pace, m.flow[getRival(side)].line) * (m.flow.clock ?? 1)) / m.length;
  }
}

/**
 * `options.getFlow(m)`: posse, altura e pressa de cada lado (js/match-flow.js); `options.getPace(m)`: gols por
 * partida que o motor calcula para cada lado agora. Os dois são lidos a cada passo.
 */
export function createMatchSim(seed, {
  seconds = MATCH_SECONDS, getFlow, getPace, maxGoals = Infinity, maxReds = Infinity, redChance = createPair(1), start = null, wish = null
}) {
  const m = {
    options: { maxGoals, maxReds, redChance, wish },
    draw: createDraw(seed),
    length: seconds * TICKS_PER_SECOND,
    time: 0, clock: 0, minute: 0,
    homeDirection: 1, // no segundo tempo, -1
    isSecondHalf: false, halftime: null, fulltime: null,
    players: [], leaving: [], referee: createReferee(),
    ball: { ...toSpot(FIELD.middle, CENTER), h: 0, vx: 0, vz: 0, vh: 0, spin: 0, isBack: false },
    score: createPair(0), reds: createPair(0), credit: createPair(0), pace: createPair(1.2), flow: null,
    owner: null, last: null, lastTouch: 'home', possession: 'home', target: null, settle: null, spell: null, carryUntil: 0,
    presser: null, hold: null, shot: null, aerial: null, phase: null, card: null, stand: null, net: null, party: null,
    partySpot: null, scorer: null, won: null, quake: null, cutAt: null, inPlayAt: 0, origin: 'open', originUntil: 0,
    firstTouch: null, runner: null, build: null, scramble: null, rush: null,
    calm: null, stall: null, stallSpell: null, keeperUpAt: null, cards: [], waitingCards: [], protest: null, care: null, // jogadas raras e clima
    stats: createStats(), log: []
  };
  for (const side of ['home', 'away']) FORMATION.forEach((_, n) => m.players.push(createPlayer(m, side, n)));
  m.flow = getFlow(m);
  takeBall(m, m.players[3]);
  Object.assign(m.ball, toSpot(FIELD.middle, CENTER));
  m.owner = null;
  if (start) resumeFrom(m, start);
  else kickOff(m, 'home');
  m.phase.since = -20;

  /** Bola em jogo, parada ou no gol, conforme o momento. */
  function runMoment() {
    if (!m.phase) {
      m.stats.held[m.possession] += 1;
      runPlay(m);
      return;
    }
    m.stats.dead += 1;
    if (m.net) runBallInNet(m, getGoalLine(m, m.net.side), getDirection(m, m.net.side));
    m.players.forEach(p => {
      if (p.kick) runKick(m, p);
    });
    runPhase(m);
  }

  function poseAll() {
    for (const p of m.players) {
      if (p.isCheering && !p.act?.isParty && !p.act?.isDown) {
        poseCheer(m, p);
      } else if (p.isSad && !p.act) {
        p.anim = 'lament';
        p.frame = 0;
      } else {
        pose(m, p);
      }
    }
  }

  /** Um passo de 1/30 de segundo. */
  function step() {
    if (isWaitingSecondHalf(m)) return;
    m.time += 1;
    if (m.fulltime) {
      runFulltime(m);
      return;
    }
    m.stats.ticks += 1;
    if (m.halftime) {
      runHalftime(m);
      return;
    }
    m.clock += m.flow.clock ?? 1; // no Tudo ou Nada, o relógio anda mais devagar
    m.minute = (m.clock / m.length) * 90;
    m.flow = getFlow(m);
    m.pace = getPace(m);
    addCredit(m);
    if (m.originUntil && m.time > m.originUntil) {
      m.origin = 'open';
      m.originUntil = 0;
    }
    if (m.party && m.time > m.party.until) m.party = null;
    m.players.forEach(p => {
      p.isCheering = p.isSad = false;
    });
    runMoment();
    poseAll();
    runReferee(m);
    m.ball.spin += m.ball.vx / 6;
    m.leaving = m.leaving.filter(p => {
      const distance = goTo(m, p, p.exit, 3.4, 0.2);
      pose(m, p);
      return distance > 30;
    });
    if (!m.isSecondHalf && m.minute >= 45 && canEndHalf(m)) startHalftime(m);
    else if (m.minute >= 90 && !m.shot && !m.aerial && !isAboutToKick(m) && (!m.phase || m.phase.type === 'kickOff')) startFulltime(m);
  }

  return {
    state: m, step,
    isWaitingSecondHalf: () => isWaitingSecondHalf(m),
    startSecondHalf: () => startSecondHalf(m)
  };
}

/** Recomeça a partida no meio, com a bola no centro: { minute, score, reds }. */
function resumeFrom(m, { minute, score, reds }) {
  m.clock = (minute / 90) * m.length;
  m.minute = minute;
  m.score = { ...score };
  m.isSecondHalf = minute >= 45;
  m.homeDirection = m.isSecondHalf ? -1 : 1;
  for (const side of ['home', 'away']) removePlayers(m, side, reds[side]);
  kickOff(m, 'home');
}

/** O que se vê num instante. O visor desenha só a partir disto, ao vivo e no replay. */
export function getFrame(m) {
  const { ball, referee, card, net, party, scorer, phase } = m;
  const copy = ({ side, n, look, x, z, yaw, anim, frame, lift, isReferee, outfit }) =>
    ({ side, n, look, x, z, yaw, anim, frame, lift, isReferee, outfit });
  return {
    time: m.time, cutAt: m.cutAt,
    actors: [...m.players, ...m.leaving, referee, ...getStaff(m)].map(copy),
    ball: { x: ball.x, z: ball.z, h: ball.h, vx: ball.vx, spin: ball.spin, isInStand: Boolean(m.stand) },
    homeDirection: m.homeDirection, attacking: phase?.side ?? m.possession,
    card: card?.shown ?? null, net: net && { side: net.side, hit: net.hit },
    party: party && { side: party.side, from: party.from }, scorer: scorer && { x: scorer.x, z: scorer.z },
    quake: m.quake, isBoxPlay: Boolean(m.aerial || (phase?.isPlaced && ['corner', 'penalty'].includes(phase.type)))
  };
}

/** Avanço da bola do ponto de vista da casa, de 0 a 1, e quem está com ela: alimentam a Pressão. */
export const getHold = m => ({ side: m.possession, advance: clamp(getAdvance(m, 'home', m.ball), 0, 1) });
