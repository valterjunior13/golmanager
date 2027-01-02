/* ==========================================================================
   PARTIDA SIMULADA: O GOLEIRO (Sprint 19.2c)
   Como ele vai na finalização, quando sai do gol nos pés do atacante, e os jeitos especiais de a bola passar por
   ele ou ser salva: frango, cavadinha e bola tirada em cima da linha.
   ========================================================================== */

import { FIELD, GOAL } from './visor-ground.js';
import {
  CENTER, clamp, getDirection, getDistance, getGoalGap, getGoalLine, getKeeper, getOutfielders, getRival, getU, getUp, getV,
  goTo, mix, sortByDistance, startAct, toSpot
} from './match-sim-core.js';

/** Meio das luvas no fim da ponte: à frente, para o lado e de altura. Sai do gerador das folhas. */
const DIVE_GLOVES = { L: [0.6, -36.7, 41.6], R: [0.6, 36.7, 41.6] };
const STRAIGHT_GLOVES = [18, 0, 42];
/** Distância do gol em que o goleiro já sai nos pés de quem chega livre, e a que faz o atacante decidir. */
const RUSH_GAP = 180;
const RUSH_DECIDE = 92;
/** Frango: parte dos gols de bola rolando. Quase frango: parte das defesas em que a bola escapa e ele se recupera. */
const ERROR_CHANCE = 0.13;
const FUMBLE_CHANCE = 0.05;
/** Cavadinha, com o goleiro fora do gol: parte dos gols e das tentativas que não entram. */
const CHIP_GOAL = 0.2;
const CHIP_MISS = 0.4;
const LINE_CHANCE = 0.4;
/** Da linha de fundo ou muito aberto, a bola não chega de frente para o goleiro: sem frango. */
const BYLINE_GAP = 60;
/** Onde o zagueiro salva: um passo à frente da linha de gol. */
const LINE_GAP = 9;

/* ---------- saída nos pés ---------- */

/** O atacante vem livre, só com o goleiro pela frente? */
function isThrough(m, p) {
  if (getGoalGap(m, p.side, p) > RUSH_GAP || getGoalGap(m, p.side, p) < 40 || Math.abs(getV(p) - CENTER) > 95) return false;
  const direction = getDirection(m, p.side);
  return !getOutfielders(m, getRival(p.side)).some(rival => {
    const ahead = (getU(rival) - getU(p)) * direction;
    return ahead > 0 && Math.abs(getV(rival) - mix(getV(p), CENTER, 0.4)) < 34;
  });
}

/** Decide se o goleiro do outro lado sai do gol. Uma vez fora, ele só volta quando a jogada acaba. */
export function watchRush(m) {
  const { owner, hold, rush } = m;
  if (!owner || hold || m.stall || (rush && rush.on !== owner)) m.rush = null;
  if (!owner || hold || m.stall || m.rush || !isThrough(m, owner)) return; // no canto, ele fica no gol
  const keeper = getKeeper(m, getRival(owner.side));
  if (!keeper.act) m.rush = { keeper, on: owner };
}

export function runRush(m, keeper) {
  if (m.rush?.keeper !== keeper) return false;
  const { ball } = m;
  goTo(m, keeper, { x: ball.x + ball.vx * 4, z: ball.z + ball.vz * 4 }, 5.2, 0.3);
  return true;
}

/** O goleiro já chegou: ou finaliza agora, ou perde a bola. */
export const isFacingKeeper = m => Boolean(m.rush) && getDistance(m.rush.keeper, m.ball) < RUSH_DECIDE;

/* ---------- jeito da finalização ---------- */

/** Zagueiro que chega à linha antes da bola. */
function findLineSaver(m, side, v, time) {
  const spot = toSpot(getGoalLine(m, side) - getDirection(m, side) * LINE_GAP, v);
  const free = getOutfielders(m, getRival(side)).filter(p => p.stun <= 0 && !p.act && !p.kick);
  const [nearest] = sortByDistance(free, spot);
  return nearest && getDistance(nearest, spot) < 5.8 * (time - 2) ? { player: nearest, spot } : null;
}

/**
 * Escolhe o jeito do lance, depois de decidido o desfecho: { style, v, h, time, saver }, ou null para o comum.
 * Cavadinha e bola nos pés só com o goleiro fora do gol; frango, só com ele no lugar.
 */
export function pickStyle(m, keeper, { side, outcome, isHeader, isPenalty, distance }) {
  const { draw } = m;
  if (isPenalty || outcome === 'post') return null;
  const lob = { time: Math.max(40, distance / 4.4), v: CENTER + (draw() - 0.5) * 50 };
  if (m.rush && !isHeader) {
    if (outcome === 'wide') return draw() < CHIP_MISS ? { style: 'chip', ...lob, h: GOAL.height + 10 + draw() * 12 } : null;
    const isLob = getDistance(keeper, m.ball) > 34 && draw() < (outcome === 'goal' ? CHIP_GOAL : CHIP_MISS);
    if (outcome === 'goal') return isLob ? { style: 'chip', ...lob, h: 10 + draw() * 14 } : { style: 'past' };
    const saver = isLob ? findLineSaver(m, side, lob.v, lob.time) : null;
    return saver ? { style: 'line', ...lob, h: 8, saver } : { style: 'smother', v: getV(keeper), h: 6 };
  }
  const gap = getGoalGap(m, side, m.ball);
  const isFromByline = gap < BYLINE_GAP || Math.abs(getV(m.ball) - CENTER) > (GOAL.near - GOAL.far) / 2 + gap * 0.5;
  const near = clamp(getV(keeper) + (draw() - 0.5) * 12, GOAL.far + 12, GOAL.near - 12);
  if (outcome === 'goal') {
    if (isHeader || isFromByline || draw() > ERROR_CHANCE) return null;
    return draw() < 0.5 ? { style: 'tunnel', v: near, h: 1 } : { style: 'slip', v: near, h: 36 };
  }
  if (outcome !== 'save') return null;
  if (!isHeader && !isFromByline && draw() < FUMBLE_CHANCE) return { style: 'fumble', v: near, h: 36 };
  const v = getV(keeper) > CENTER ? GOAL.far + 16 : GOAL.near - 16;
  const time = Math.max(8, distance / (isHeader ? 10.5 : 14));
  const saver = findLineSaver(m, side, v, time);
  return saver && draw() < LINE_CHANCE ? { style: 'line', v, h: 14, time, saver } : null;
}

/* ---------- na bola ---------- */

/** Com o goleiro fora do gol: ele se atira para fechar o ângulo, onde estiver. */
function prepareRush(m, keeper) {
  const { shot } = m;
  shot.plane = getU(keeper);
  shot.move = { isStraight: true };
  const side = getV(m.ball) < getV(keeper) ? 'L' : 'R';
  const face = getDirection(m, keeper.side) < 0 ? Math.PI * 0.875 : -Math.PI * 0.125;
  startAct(keeper, `dive${side}`, 12, {
    face, step: t => Math.min(11.5, 3 + t * 0.6), lift: t => -Math.min(14, t * 1.4), until: 40, then: () => getUp(keeper, side)
  });
}

/** O goleiro escolhe como ir na bola: parado, se ela vem nele, ou de ponte, chegando junto com ela. */
export function prepareKeeper(m, keeper, time) {
  const { shot } = m;
  const direction = getDirection(m, keeper.side);
  shot.keeper = keeper;
  if (m.rush) {
    prepareRush(m, keeper);
    return;
  }
  const line = getGoalLine(m, shot.side);
  const reach = shot.v - getV(keeper);
  const isStraight = Math.abs(reach) < 16;
  // De frente, os braços vão adiante do corpo: ele espera a bola antes, para não a segurar atrás da linha
  // No chute da linha de fundo, a bola já sai de trás desse ponto: ele a espera mais perto do gol
  const room = Math.abs(line - getU(m.ball)) * 0.35;
  shot.plane = line + direction * Math.min(isStraight ? 36 : 11, room);
  shot.move = null;
  const isFarOff = shot.h > GOAL.height + 6 || Math.abs(shot.v - CENTER) > 75;
  if (shot.outcome === 'wide' && isFarOff) return;

  const share = clamp((shot.plane - getU(m.ball)) / (line - getU(m.ball) || 1), 0, 1);
  const spot = toSpot(shot.plane, mix(getV(m.ball), shot.v, share));
  const arrival = time * share;
  const face = direction < 0 ? Math.PI * 0.875 : -Math.PI * 0.125;
  const side = (direction < 0 ? reach < 0 : reach > 0) ? 'R' : 'L';
  const yaw = Math.round(face / (Math.PI / 8)) * (Math.PI / 8); // a direção em que ele é desenhado
  const glove = isStraight ? STRAIGHT_GLOVES : DIVE_GLOVES[side];
  const ahead = glove[0] + 4;
  const across = glove[1] * 1.1;
  let root = {
    x: spot.x - Math.cos(yaw) * ahead + Math.sin(yaw) * across,
    z: spot.z - Math.sin(yaw) * ahead - Math.cos(yaw) * across
  };
  // Sem defesa, ele vai na bola e não chega; no frango, chega e a bola passa
  const isError = ['tunnel', 'slip'].includes(shot.style);
  if ((shot.outcome !== 'save' && !isError) || shot.style === 'line') root = { x: mix(keeper.x, root.x, 0.62), z: mix(keeper.z, root.z, 0.62) };
  shot.move = {
    root, side, isStraight, face, from: null, rise: shot.h > 26 ? 1 : 0.3,
    start: m.time + Math.max(1, arrival - (isStraight ? 5 : 9)), end: m.time + arrival
  };
}

/** Gesto do goleiro parado em cada jeito de falhar. */
const STRAIGHT_ACTS = { tunnel: ['block', 5], slip: ['spill', 12], fumble: ['spill', 12] };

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
  if (!plan?.root) return false;
  const { root, side, face, isStraight } = plan;
  if (m.time < plan.start) {
    goTo(m, keeper, { x: mix(keeper.x, root.x, 0.25), z: mix(keeper.z, root.z, 0.25) }, 3.6, 0.2, face);
    return true;
  }
  if (!plan.from) {
    plan.from = { x: keeper.x, z: keeper.z, t: m.time };
    if (isStraight) {
      const [anim, len] = STRAIGHT_ACTS[m.shot.style] ?? (m.shot.h > 46 ? ['reach', 8] : ['catch', 14]);
      startAct(keeper, anim, len, { face, until: m.shot.style ? 34 : 26 });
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

/** O zagueiro corre para a linha enquanto a bola viaja. Devolve false se ele não é o salvador. */
export function runLineSaver(m, p) {
  const saver = m.shot?.saver;
  if (saver?.player !== p) return false;
  const left = Math.max(1, m.shot.at - m.time - 3);
  goTo(m, p, saver.spot, clamp((getDistance(p, saver.spot) / left) * 1.2, 2, 7), 0.6);
  return true;
}
