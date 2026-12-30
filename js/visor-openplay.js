/* ==========================================================================
   VISOR PIXEL-ART: JOGO CORRIDO (Sprint 18.1)
   Só imagem: nada daqui volta para a partida, e nenhum sorteio do jogo é gasto (o visor tem o seu).
   Contas no plano do chão, em pixels: `x` é a posição na tela e `z`, a profundidade sem a inclinação.
   Regras do guia de arte: a pose da corrida sai da distância, a bola faz uma curva só entre dois toques,
   e quem se ajusta ao toque é o corpo.
   ========================================================================== */

import {
  drawBody, drawShadow, getFrameIndex, getSheet, loadSprites, PACES, prepareOutfit, prepareShadows, STRIDE
} from './visor-sprites.js';
import {
  createFieldCamera, drawBallShadow, drawCornerFlags, drawFieldBall, drawGoal, followBall, toScreen
} from './visor-field.js';
import { FIELD, GOAL, GROUND_TILT } from './visor-ground.js';
import { getSharedStadium } from './visor-stage.js';
import { getBestTextColor } from './crests.js';
import { EVEN_FLOW } from './match-flow.js';

const GRAVITY = 0.31; // pixels por quadro², a 30 quadros por segundo
const ROLL_DRAG = 0.09;
/** Distância entre o corpo e a bola no toque. */
const TOUCH = 12;
const RUN = 5.4;
const DRIBBLE = 4.7;
const REACH = 4.7;
const KICK_AT = 5; // quadro do movimento em que o pé encontra a bola
const KICK_LEN = 16;
const LENGTH = FIELD.right - FIELD.left;
const DEPTH = FIELD.near - FIELD.far;

/**
 * Cinco de linha e o goleiro: [avanço, largura], do próprio gol ao do adversário e do lado de lá ao de cá.
 * São poucos de propósito (escolha do Valter, 29/12/2026): com 11, a bola some no meio de tanta gente.
 */
const FORMATION = [[0.02, 0.5], [0.2, 0.27], [0.2, 0.73], [0.38, 0.5], [0.57, 0.22], [0.57, 0.78]];
const NUMBERS = [1, 3, 4, 8, 11, 9];
/** Ninguém de linha chega mais perto que isso da linha de fundo: ali, a imagem o poria dentro do gol. */
const GOAL_MARGIN = 96;
/** Uma posse de cada lado, em quadros: cada time fica com a parte dele. */
const POSSESSION_CYCLE = 230;
/** Diferença entre a posse recente e a esperada que faz soltar a bola antes da hora. */
const POSSESSION_SLACK = 0.05;
/** Memória da posse recente e da leitura de Pressão, em quadros. */
const RECENT = 1200;
const READING = 360;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mix = (a, b, t) => a + (b - a) * t;
const turnTo = (from, to, max) => {
  const gap = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + clamp(gap, -max, max);
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Ponto do campo a partir do avanço (0 a 1, na direção do ataque) e da largura (0 a 1). */
function fromPlan(side, advance, width) {
  const v = FIELD.far + width * DEPTH;
  const along = side === 'home' ? advance : 1 - advance;
  return { x: FIELD.left + along * LENGTH + v, z: v / GROUND_TILT };
}
const getV = point => point.z * GROUND_TILT;
const getU = point => point.x - getV(point);
const getAdvance = (side, point) => {
  const along = (getU(point) - FIELD.left) / LENGTH;
  return side === 'home' ? along : 1 - along;
};
/** Distância até a linha de fundo mais próxima. */
const getEndGap = point => Math.min(getU(point) - FIELD.left, FIELD.right - getU(point));
const getWidth = point => (getV(point) - FIELD.far) / DEPTH;

/** Simulação do jogo corrido. O ritmo de cada lado vem de getMatchFlow, em js/match-flow.js. */
export function createMatchPlay(seed, startPressure = 50) {
  let randomState = seed;
  const random = () => {
    randomState = (randomState + 0x6d2b79f5) | 0;
    let t = Math.imul(randomState ^ (randomState >>> 15), 1 | randomState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const players = [];
  for (const side of ['home', 'away']) {
    FORMATION.forEach(([advance, width], n) => {
      const spot = fromPlan(side, clamp(advance * 0.8, 0.02, 0.46), width);
      players.push({
        ...spot, side, n, look: n % 3 + (side === 'home' ? 0 : 2), vx: 0, vz: 0, speed: 0,
        yaw: side === 'home' ? 0 : Math.PI, phase: random(), anim: 'stand', isIdle: false, kick: null, stun: 0, drift: random() * 6
      });
    });
  }
  const ball = { ...fromPlan('home', 0.5, 0.5), h: 0, spin: 0, vx: 0, vz: 0 };

  let time = 0;
  let owner = players[4];
  let possession = 'home';
  let settle = null; // bola que chega ao pé: { dx, dz, at }
  let touchBase = 0; // fase da corrida no último toque de referência
  let pass = null; // { from, vx, vz, dirX, dirZ, v0, t, total, lift, target, dest }
  let presser = null;
  let plan = { since: 0, until: 90, isLosing: false, carryUntil: 24 };
  let flow = EVEN_FLOW;
  let held = null; // quadros recentes com a bola: { home, away }
  let seen = null; // posse e território da casa vistos há pouco, de 0 a 100
  owner.x = ball.x - TOUCH;
  owner.z = ball.z;

  const rivalsOf = side => players.filter(p => p.side !== side);
  const matesOf = player => players.filter(p => p.side === player.side && p !== player);

  /** Posse recente acima (+) ou abaixo (-) da esperada. */
  const getSurplus = side => held[side] / (held.home + held.away) - flow[side].possession;

  function startPossession(player) {
    const isSameTeam = possession === player.side;
    owner = player;
    possession = player.side;
    // Quem deve ter mais a bola fica mais tempo com ela; quem ficou devendo, também
    if (!isSameTeam) {
      const balance = clamp(1 - getSurplus(player.side) * 5, 0.3, 2.2);
      const length = POSSESSION_CYCLE * flow[player.side].possession * (0.6 + random() * 0.8) * balance;
      plan = { since: time, until: time + length, isLosing: false, carryUntil: 0 };
    }
    // Perto do próprio gol, sai jogando logo
    plan.carryUntil = time + (getAdvance(player.side, player) < 0.25 ? 3 + random() * 8 : 10 + random() * 26);
  }

  /** O tempo da posse acabou, ou o time já teve a bola muito mais do que o ritmo da partida pede. */
  function mustLose(side) {
    const surplus = getSurplus(side);
    return (time > plan.until && surplus > -POSSESSION_SLACK / 2) || (surplus > POSSESSION_SLACK && time > plan.since + 40);
  }

  /** Percurso da bola até um ponto: rasteira, com atrito, ou pelo alto, numa curva só. */
  function aim(from, dest, isHigh) {
    const dx = dest.x - from.x;
    const dz = dest.z - from.z;
    const length = Math.max(1, Math.hypot(dx, dz));
    if (isHigh) {
      const total = 34 + length * 0.024;
      return { dirX: dx / length, dirZ: dz / length, v0: length / total, drag: 0, total, lift: GRAVITY * total / 2, length };
    }
    const end = 4.6 + length * 0.003;
    const v0 = Math.sqrt(end * end + 2 * ROLL_DRAG * length);
    return { dirX: dx / length, dirZ: dz / length, v0, drag: ROLL_DRAG, total: (v0 - end) / ROLL_DRAG, lift: 0, length };
  }
  const travelled = ({ v0, drag }, t) => v0 * t - drag * t * t / 2;

  /** Onde o companheiro encontra a bola: à frente dele, sem passar do que ele alcança correndo. */
  function leadMate(from, mate) {
    const push = mate.side === 'home' ? 1 : -1;
    let dest = { x: mate.x, z: mate.z };
    let shot = null;
    for (let i = 0; i < 3; i++) {
      const isHigh = Math.hypot(dest.x - from.x, dest.z - from.z) > 470;
      shot = aim(from, dest, isHigh);
      const reach = REACH * 0.7 * shot.total;
      const ahead = clamp(getAdvance(mate.side, mate) < 0.8 ? 46 : 0, 0, reach);
      dest = { x: mate.x + mate.vx * shot.total * 0.4 + push * ahead * 0.6, z: mate.z + mate.vz * shot.total * 0.4 };
      const gap = Math.hypot(dest.x - mate.x, dest.z - mate.z);
      if (gap > reach) dest = { x: mix(mate.x, dest.x, reach / gap), z: mix(mate.z, dest.z, reach / gap) };
      const v = clamp(getV(dest), FIELD.far + 24, FIELD.near - 24);
      const u = clamp(getU(dest), FIELD.left + GOAL_MARGIN + 30, FIELD.right - GOAL_MARGIN - 30);
      dest = { x: u + v, z: v / GROUND_TILT };
    }
    return { dest, shot: aim(from, dest, shot.lift > 0) };
  }

  function choosePass() {
    const from = { x: ball.x, z: ball.z };
    const { line, urgency } = flow[owner.side];
    // Já no ataque, quem não tem pressa roda a bola em vez de forçar
    const wish = getAdvance(owner.side, owner) > 0.62 + line ? urgency * 0.7 - 0.45 : 0.2 + urgency * 0.5;
    const rivals = rivalsOf(owner.side);
    const push = owner.side === 'home' ? 1 : -1;
    let best = null;
    for (const mate of matesOf(owner)) {
      if (mate.n === 0) continue;
      const { dest, shot } = leadMate(from, mate);
      if (shot.length < 90 || shot.length > 620) continue;
      const turn = Math.abs(Math.atan2(Math.sin(Math.atan2(shot.dirZ, shot.dirX) - owner.yaw), Math.cos(Math.atan2(shot.dirZ, shot.dirX) - owner.yaw)));
      const cutters = shot.lift ? [] : rivals.filter(r => {
        const along = clamp((r.x - from.x) * shot.dirX + (r.z - from.z) * shot.dirZ, 0, shot.length);
        return Math.hypot(from.x + shot.dirX * along - r.x, from.z + shot.dirZ * along - r.z) < 34;
      });
      const marker = Math.min(...rivals.map(r => distance(r, dest)));
      const gain = shot.dirX * push * shot.length;
      const score = gain * wish + Math.min(marker, 140) * 0.9 - cutters.length * 130 - Math.max(0, turn - 0.9) * 110
        - Math.abs(shot.length - 230) * 0.25 - (getAdvance(owner.side, dest) > 0.8 ? 200 : 0) + random() * 90;
      if (!best || score > best.score) best = { score, mate, dest, shot };
    }
    return best;
  }

  /** Adversário que chega à linha do passe antes do companheiro. */
  function findCutter({ shot }) {
    if (shot.lift) return null;
    let best = null;
    for (const rival of rivalsOf(owner.side)) {
      if (rival.n === 0) continue;
      for (let part = 0.4; part < 0.95; part += 0.09) {
        const t = shot.total * part;
        const s = travelled(shot, t);
        const point = { x: ball.x + shot.dirX * s, z: ball.z + shot.dirZ * s };
        const gap = distance(rival, point);
        if (getEndGap(point) < GOAL_MARGIN + 20) continue;
        if (gap < REACH * 0.8 * t && (!best || gap < best.gap)) best = { gap, mate: rival, dest: point, total: t };
      }
    }
    return best;
  }

  function startKick() {
    const choice = choosePass();
    if (!choice) return false;
    const cutter = plan.isLosing ? findCutter(choice) : null;
    if (plan.isLosing && !cutter && random() < 0.45) return false;
    const speed = Math.hypot(ball.vx, ball.vz) * 0.55;
    const heading = owner.speed > 0.6 ? Math.atan2(owner.vz, owner.vx) : owner.yaw;
    const meet = { x: ball.x + Math.cos(heading) * speed * KICK_AT, z: ball.z + Math.sin(heading) * speed * KICK_AT };
    const { dirX, dirZ } = choice.shot;
    // O corpo é que se ajusta à bola; se o passo não alcança, espera o próximo toque
    if (Math.hypot(meet.x - dirX * (TOUCH + 4) - owner.x, meet.z - dirZ * (TOUCH + 4) - owner.z) > 6.4 * KICK_AT) return false;
    if (getEndGap({ x: meet.x - dirX * (TOUCH + 4), z: meet.z - dirZ * (TOUCH + 4) }) < GOAL_MARGIN - 14) return false;
    owner.kick = {
      t: 0, yaw: Math.atan2(dirZ, dirX), choice, cutter, ballFrom: { x: ball.x, z: ball.z }, meet,
      bodyFrom: { x: owner.x, z: owner.z }, bodyTo: { x: meet.x - dirX * (TOUCH + 4), z: meet.z - dirZ * (TOUCH + 4) }
    };
    return true;
  }

  function releaseBall(kick) {
    const { choice, cutter } = kick;
    const { mate } = cutter || choice;
    const from = { x: ball.x, z: ball.z };
    const dest = cutter ? cutter.dest : choice.dest;
    const shot = cutter ? { ...choice.shot } : aim(from, dest, choice.shot.lift > 0);
    const total = cutter ? cutter.total : shot.total;
    // Quem recebe fica atrás da bola, de frente para ela ou já na corrida
    const gap = distance(mate, dest);
    const run = Math.atan2(dest.z - mate.z, dest.x - mate.x);
    const face = Math.atan2(-shot.dirZ, -shot.dirX);
    const yaw = gap > 40 ? run : face;
    const s = travelled(shot, total);
    const end = { x: from.x + shot.dirX * s, z: from.z + shot.dirZ * s };
    pass = { ...shot, from, total, t: 0, target: mate, spot: { x: end.x - Math.cos(yaw) * TOUCH, z: end.z - Math.sin(yaw) * TOUCH } };
    owner.stun = KICK_LEN - KICK_AT;
    owner = null;
    presser = null;
  }

  function takeBall(player) {
    settle = { dx: ball.x - player.x, dz: ball.z - player.z, at: time };
    ball.h = 0;
    pass = null;
    touchBase = Math.floor(player.phase * 2) / 2;
    player.turns = 0;
    startPossession(player);
  }

  /** Anda na velocidade pedida, sem trocar de rumo de repente, e guarda a distância para a pose. */
  function move(player, wantX, wantZ, ticks) {
    const pull = Math.min(1, 0.16 * ticks);
    const dvx = (wantX - player.vx) * pull;
    const dvz = (wantZ - player.vz) * pull;
    const change = Math.hypot(dvx, dvz);
    const limit = change > 0.55 * ticks ? 0.55 * ticks / change : 1;
    player.vx += dvx * limit;
    player.vz += dvz * limit;
    player.x += player.vx * ticks;
    player.z += player.vz * ticks;
    player.speed = Math.hypot(player.vx, player.vz);
    if (player.speed > 0.5) player.yaw = turnTo(player.yaw, Math.atan2(player.vz, player.vx), 0.3 * ticks);
  }

  /** Última garantia: quem é de linha não entra na faixa do gol. */
  function keepOut(player, ticks) {
    const u = getU(player);
    player.x += clamp((clamp(u, FIELD.left + GOAL_MARGIN, FIELD.right - GOAL_MARGIN) - u) * 0.3, -6, 6) * ticks;
  }

  function pose(player, ticks) {
    const { speed } = player;
    const isKeeper = player.n === 0;
    if (speed < 0.45) {
      player.anim = isKeeper && Math.abs(ball.x - player.x) < 420 ? 'ready' : 'stand';
      if (!player.kick) player.yaw = turnTo(player.yaw, Math.atan2(ball.z - player.z, ball.x - player.x), 0.12 * ticks);
      return;
    }
    const wasRunning = player.anim === 'run';
    const wasWalking = player.anim === 'walk';
    player.anim = speed > (wasRunning ? 3.7 : 4.1) ? 'run' : speed < (wasWalking ? 2.4 : 2.1) ? 'walk' : 'jog';
    player.phase += speed * ticks / (STRIDE * PACES[player.anim]);
  }

  function steerCarrier(ticks) {
    const push = owner.side === 'home' ? 1 : -1;
    const width = getWidth(owner);
    const advance = getAdvance(owner.side, owner);
    // O chute é cena à parte: no jogo corrido, quem chega à área abre para o lado em vez de invadi-la
    let wantX = push * clamp((0.84 - advance) / 0.12, -0.35, 1);
    let wantZ = advance > 0.72 ? (width < 0.5 ? 0.6 : -0.6) : (0.5 - width) * 0.25;
    for (const rival of rivalsOf(owner.side)) {
      const dx = rival.x - owner.x;
      const dz = rival.z - owner.z;
      const gap = Math.hypot(dx, dz);
      if (gap > 120 || dx * push < -10) continue;
      wantZ -= Math.sign(dz || 1) * (1 - gap / 120) * 1.1;
    }
    // Perto da lateral, volta para dentro
    const edge = Math.max(0, 0.17 - Math.min(width, 1 - width));
    if (edge) wantZ = mix(wantZ, width < 0.5 ? 1.2 : -1.2, Math.min(1, edge * 10));
    // Perto da linha de fundo, qualquer uma das duas, vira para o meio do campo
    const inward = getU(owner) > FIELD.middle ? -1 : 1;
    const danger = clamp((GOAL_MARGIN + 70 - getEndGap(owner)) / 70, 0, 1);
    if (danger) wantX = mix(wantX, inward * 1.3, danger);
    const yaw = turnTo(owner.yaw, Math.atan2(wantZ, wantX), (danger * 0.1 + 0.06 + edge * 0.5 + Math.max(0, -Math.cos(owner.yaw) * push) * 0.09) * ticks);
    // Quem vai perder a bola é alcançado: conduz mais devagar
    const pace = DRIBBLE * (0.88 + flow[owner.side].urgency * 0.24) * (plan.isLosing ? 0.88 : 1);
    // Com a bola no pé, o corpo faz a curva inteira: a velocidade acompanha a direção
    owner.speed += (pace - owner.speed) * Math.min(1, 0.14 * ticks);
    owner.yaw = yaw;
    owner.vx = Math.cos(yaw) * owner.speed;
    owner.vz = Math.sin(yaw) * owner.speed;
    owner.x += owner.vx * ticks;
    owner.z += owner.vz * ticks;
    keepOut(owner, ticks);
  }

  function dribble(ticks) {
    // A bola sai do pé, rola à frente e é alcançada: um toque a cada passada e meia
    const cycle = (((owner.phase - touchBase) / 1.5) % 1 + 1) % 1;
    const pace = clamp(owner.speed / DRIBBLE, 0, 1);
    const ahead = TOUCH + 62 * cycle * (1 - cycle) * pace;
    let dx = Math.cos(owner.yaw) * ahead;
    let dz = Math.sin(owner.yaw) * ahead;
    if (settle) {
      const t = (time - settle.at) / 9;
      if (t >= 1) settle = null;
      else {
        const ease = t * t * (3 - 2 * t);
        dx = mix(settle.dx, dx, ease);
        dz = mix(settle.dz, dz, ease);
      }
    }
    const nextX = owner.x + dx;
    const nextZ = owner.z + dz;
    if (ticks > 0) {
      ball.vx = (nextX - ball.x) / ticks;
      ball.vz = (nextZ - ball.z) / ticks;
    }
    ball.x = nextX;
    ball.z = nextZ;
    ball.h = 0;
    return cycle;
  }

  function moveKicker(player, ticks) {
    const { kick } = player;
    const before = kick.t;
    kick.t += ticks;
    player.yaw = turnTo(player.yaw, kick.yaw, 0.5 * ticks);
    if (before < KICK_AT) {
      const t = Math.min(1, kick.t / KICK_AT);
      const nx = mix(kick.bodyFrom.x, kick.bodyTo.x, t);
      const nz = mix(kick.bodyFrom.z, kick.bodyTo.z, t);
      player.vx = (nx - player.x) / ticks;
      player.vz = (nz - player.z) / ticks;
      player.x = nx;
      player.z = nz;
      ball.x = mix(kick.ballFrom.x, kick.meet.x, t);
      ball.z = mix(kick.ballFrom.z, kick.meet.z, t);
      if (kick.t >= KICK_AT) releaseBall(kick);
    } else {
      const ease = 0.8 ** ticks;
      player.vx *= ease;
      player.vz *= ease;
      player.x += player.vx * ticks;
      player.z += player.vz * ticks;
      keepOut(player, ticks);
    }
    player.speed = Math.hypot(player.vx, player.vz);
    if (kick.t >= KICK_LEN) player.kick = null;
  }

  /** Lugar de quem está sem a bola: o bloco avança no ataque, recua na defesa e fecha para o lado da bola. A postura adianta ou recua o time todo. */
  function getStation(player, attacking) {
    const [advance, width] = FORMATION[player.n];
    const progress = clamp(getAdvance(player.side, ball), 0, 1);
    const line = attacking
      ? advance * 0.78 + progress * 0.56 - 0.1
      : advance * 0.62 + progress * 0.52 - 0.075;
    const sway = Math.sin(time * 0.021 + player.drift);
    const squeeze = attacking ? 0.16 : 0.32;
    return fromPlan(player.side, clamp(line + flow[player.side].line + sway * 0.014, 0.09, 0.88), clamp(mix(width, getWidth(ball), squeeze) + Math.cos(time * 0.017 + player.drift * 2) * 0.025, 0.04, 0.96));
  }

  function getKeeperStation(player) {
    const away = 1 - clamp((getAdvance(player.side, ball) - 0.1) / 0.6, 0, 1);
    const v = clamp(mix(FIELD.center, getV(ball), 0.3), GOAL.far + 16, GOAL.near - 16);
    const advance = mix(0.085, 0.014, away);
    const u = player.side === 'home' ? FIELD.left + advance * LENGTH : FIELD.right - advance * LENGTH;
    return { x: u + v, z: v / GROUND_TILT };
  }

  function moveOffBall(player, ticks, attackingSide) {
    if (player.stun > 0) player.stun -= ticks;
    let target;
    let max = RUN;
    let gain = 0.045;
    if (pass?.target === player) {
      const left = Math.max(ticks, pass.total - pass.t);
      const dx = pass.spot.x - player.x;
      const dz = pass.spot.z - player.z;
      const need = Math.hypot(dx, dz) / left;
      const cap = need > 6.4 ? 6.4 / need : 1;
      // No fim, a velocidade é a que falta para chegar junto com a bola
      const pull = left < 10 ? 1 : 0.25;
      player.vx = mix(player.vx, dx / left * cap, Math.min(1, pull * ticks));
      player.vz = mix(player.vz, dz / left * cap, Math.min(1, pull * ticks));
      player.x += player.vx * ticks;
      player.z += player.vz * ticks;
      player.speed = Math.hypot(player.vx, player.vz);
      if (player.speed > 0.8) player.yaw = turnTo(player.yaw, Math.atan2(player.vz, player.vx), 0.3 * ticks);
      return;
    }
    if (player.n === 0) {
      target = getKeeperStation(player);
      max = 3.4;
    } else if (player === presser) {
      // Marca entre a bola e o próprio gol; quando vai dar o bote, corre para a bola
      const back = player.side === 'home' ? -1 : 1;
      target = plan.isLosing ? { x: ball.x + ball.vx * 3, z: ball.z + ball.vz * 3 } : { x: ball.x + back * 40, z: mix(ball.z, FIELD.center / GROUND_TILT, 0.06) };
      max = plan.isLosing ? 6.3 : 5.1;
      gain = 0.12;
    } else {
      target = getStation(player, player.side === attackingSide);
    }
    const dx = target.x - player.x;
    const dz = target.z - player.z;
    const gap = Math.hypot(dx, dz);
    // Quem já está no lugar espera; só sai quando o lugar se afasta
    player.isIdle = player.isIdle ? gap < 40 : gap < 13;
    let pace = player.isIdle ? 0 : clamp(gap * gain, 0.9, max);
    if (player.stun > 0) pace *= 0.45;
    let wantX = gap ? dx / gap * pace : 0;
    let wantZ = gap ? dz / gap * pace : 0;
    for (const other of players) {
      if (other === player || (player === presser && plan.isLosing)) continue;
      const near = distance(player, other);
      if (near > 34 || near === 0) continue;
      wantX += (player.x - other.x) / near * (1 - near / 34) * 2.2;
      wantZ += (player.z - other.z) / near * (1 - near / 34) * 2.2;
    }
    move(player, wantX, wantZ, ticks);
    if (player.n !== 0) keepOut(player, ticks);
  }

  function choosePresser() {
    const list = rivalsOf(owner.side).filter(p => p.n !== 0 && p.stun <= 0 && !p.kick);
    const nearest = list.reduce((best, p) => (!best || distance(p, ball) < distance(best, ball) ? p : best), null);
    if (!presser || presser.side === owner.side || distance(nearest, ball) < distance(presser, ball) - 40) presser = nearest;
  }

  /** Guarda quem teve a bola e onde ela esteve. */
  function readPlay(ticks) {
    held[possession] += ticks;
    const fade = RECENT / Math.max(RECENT, held.home + held.away);
    held.home *= fade;
    held.away *= fade;
    const now = (possession === 'home' ? 50 : 0) + clamp(getAdvance('home', ball), 0, 1) * 50;
    seen ??= startPressure * 2 - flow.home.possession * 100;
    seen += (now - seen) * (1 - Math.exp(-ticks / READING));
  }

  /** Pressão da casa. Poucos segundos de bola enganam: metade é o que se viu, e metade, o que as posturas pedem agora. */
  const getPressure = now => {
    const asked = now.home.possession * 100;
    return Math.round(clamp(((seen ?? asked) + asked) / 2, 0, 100));
  };

  /** Mudou a postura: a conta da posse recomeça no novo ritmo, e quem passa a ter menos a bola logo a solta. */
  function changeFlow(nextFlow) {
    held = { home: RECENT / 2 * nextFlow.home.possession, away: RECENT / 2 * nextFlow.away.possession };
    if (nextFlow[possession].possession < flow[possession].possession) plan.until = Math.min(plan.until, time + 30);
  }

  /** `nextFlow`: { home, away } de getMatchFlow. */
  function advance(ticks, nextFlow) {
    if (!held || nextFlow.home.possession !== flow.home.possession) changeFlow(nextFlow);
    flow = nextFlow;
    time += ticks;
    readPlay(ticks);
    const kicker = players.find(p => p.kick);
    if (owner) choosePresser();
    const attackingSide = owner?.side ?? (pass.target.side);
    if (owner && !owner.kick) steerCarrier(ticks);
    for (const player of players) {
      if (player.kick) moveKicker(player, ticks);
      else if (player !== owner) moveOffBall(player, ticks, attackingSide);
      pose(player, ticks);
    }
    if (pass) {
      if (!kicker || kicker.kick === null || kicker.kick.t - ticks >= KICK_AT) pass.t += ticks;
      const t = Math.min(pass.t, pass.total);
      const s = travelled(pass, t);
      const before = { x: ball.x, z: ball.z };
      ball.x = pass.from.x + pass.dirX * s;
      ball.z = pass.from.z + pass.dirZ * s;
      ball.h = pass.lift ? Math.max(0, pass.lift * t - GRAVITY * t * t / 2) : 0;
      ball.vx = (ball.x - before.x) / ticks;
      ball.vz = (ball.z - before.z) / ticks;
      if (pass.t >= pass.total) takeBall(pass.target);
    } else if (owner && !owner.kick) {
      const cycle = dribble(ticks);
      if (!plan.isLosing && mustLose(owner.side)) {
        plan.isLosing = true;
        plan.carryUntil = Math.min(plan.carryUntil, time + 20);
      }
      if (plan.isLosing && !settle && presser && distance(presser, ball) < 18 && ball.h === 0) {
        owner.stun = 26;
        takeBall(presser);
        presser = null;
      } else if (time > plan.carryUntil && !settle && cycle > 0.72 && cycle < 0.9) {
        if (!startKick()) plan.carryUntil = time + 12;
      }
    }
    ball.spin += (ball.vx * ticks) / 6;
  }

  return { players, ball, advance, getPressure, getState: () => ({ owner, pass, plan, presser, time, possession }) };
}

/** O que muda de uma partida para outra: movimento, estádio e câmera. */
const createMatch = key => ({ key, play: null, stadium: null, view: createFieldCamera(), lead: 0, outfits: null });
/** A tela da partida é refeita de vez em quando, com um visor novo: ele continua de onde o anterior parou. */
let parked = null;

/** Jogo corrido de um visor. */
export function createOpenPlay() {
  let match = createMatch('');
  let lastTick = null;

  loadSprites();

  function sync(kits, sponsors) {
    const key = `${kits.home.club?.id ?? kits.home.abbr}|${kits.away.club?.id ?? kits.away.abbr}|${kits.home.keeper.shirt}`;
    if (key !== match.key) {
      match = parked?.key === key ? parked : createMatch(key);
      parked = null;
    }
    const stadium = getSharedStadium(kits, sponsors);
    if (stadium === match.stadium) return;
    match.stadium = stadium;
    match.outfits = null;
  }

  function step(ticks, flow) {
    // Passos curtos: a 60 quadros por segundo é um só, e aba lenta não faz ninguém saltar
    let left = Math.min(ticks, 4);
    while (left > 0.001) {
      const part = Math.min(1, left);
      match.play.advance(part, flow);
      left -= part;
    }
  }

  function getSeed() {
    return [...match.key].reduce((sum, char) => (Math.imul(sum, 31) + char.charCodeAt(0)) | 0, 7);
  }

  return {
    getPlay: () => match.play,
    /** Partida nova: a bola volta ao meio. */
    restart() {
      [match, parked].forEach(item => item && Object.assign(item, { play: null, view: createFieldCamera(), lead: 0 }));
    },
    /** Durante a cabine, adianta um pouco por quadro o que o jogo corrido vai usar. */
    prepare(kits, sponsors) {
      sync(kits, sponsors);
      if (match.stadium.prepare() || !getSheet()) return;
      match.outfits ??= [
        prepareShadows,
        ...createMatchPlay(getSeed()).players.map(player => () => prepareOutfit(getOutfit(kits, player)))
      ];
      match.outfits.shift()?.();
    },
    /** Guarda a partida para o próximo visor. */
    park() {
      if (match.key) parked = match;
    },
    /** `width` é a largura da tela em pixels do canvas. */
    draw(ctx, tick, width, kits, matchState, sponsors) {
      sync(kits, sponsors);
      if (getSheet()) match.play ??= createMatchPlay(getSeed(), matchState.pressure);
      const { play, view, stadium } = match;
      const ticks = lastTick === null ? 0 : Math.max(0, tick - lastTick);
      lastTick = tick;
      if (play && ticks > 0) step(ticks, matchState.flow);
      const ball = play?.ball ?? { x: FIELD.middle + FIELD.center, z: FIELD.center / GROUND_TILT, h: 0, vx: 0 };
      match.lead += (clamp(ball.vx * 9, -46, 46) - match.lead) * (1 - 0.95 ** ticks);
      followBall(view, { x: ball.x, y: getV(ball), h: ball.h }, match.lead, width, ticks);

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      stadium.draw(ctx, view, tick);
      drawCornerFlags(ctx, view, tick);
      drawGoal(ctx, view, 'left', 'behind');
      drawGoal(ctx, view, 'right', 'behind');
      if (play) drawActors(ctx, kits, match);
      else drawGoal(ctx, view, 'left', 'front');
      ctx.restore();
    }
  };

  function drawActors(ctx, kits, { play: { players, ball }, view }) {
    const list = players.map(player => {
      const v = getV(player);
      const [x, y] = toScreen(view, getU(player), v).map(Math.round);
      const index = player.kick
        ? getFrameIndex('kick', (Math.min(KICK_LEN - 1, Math.floor(player.kick.t)) + 0.5) / KICK_LEN, player.yaw)
        : getFrameIndex(player.anim, player.phase, player.yaw);
      return { player, v, x, y, index };
    }).filter(({ x, y }) => x > -50 && x < view.width + 50 && y > -12 && y < 330).sort((a, b) => a.v - b.v);

    list.forEach(({ index, x, y }) => drawShadow(ctx, index, x, y));
    const ballV = getV(ball);
    drawBallShadow(ctx, view, { u: getU(ball), v: ballV, h: ball.h });
    const steps = [
      { v: GOAL.near + 1, draw: () => drawGoal(ctx, view, 'left', 'front') },
      { v: ballV, draw: () => drawFieldBall(ctx, view, { u: getU(ball), v: ballV, h: ball.h, spin: ball.spin }) },
      ...list.map(({ player, v, x, y, index }) => ({ v, draw: () => drawBody(ctx, index, x, y, getOutfit(kits, player)) }))
    ];
    steps.sort((a, b) => a.v - b.v).forEach(item => item.draw());
  }
}

function getOutfit(kits, { side, n, look }) {
  const isKeeper = n === 0;
  const team = kits[side];
  return { sprite: isKeeper ? team.keeper : team, look, number: NUMBERS[n], numberColor: getBestTextColor(team.shirt), isKeeper };
}
