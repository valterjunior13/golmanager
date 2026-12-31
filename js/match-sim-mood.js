/* ==========================================================================
   PARTIDA SIMULADA: O CLIMA DO JOGO (Sprint 19.2d)
   Lei da vantagem, reclamação com o juiz, atendimento e maca. Nada daqui tira jogador da partida.
   ========================================================================== */

import { FIELD, GROUND_TILT } from './visor-ground.js';
import {
  clamp, getAdvance, getAngle, getDistance, getGoalGap, getOutfielders, getRival, getU, getV, goTo, isWished, mix, report, sortByDistance,
  startAct, toSpot
} from './match-sim-core.js';
import { launch } from './match-sim-ball.js';

/* ---------- lei da vantagem ---------- */

const ADVANTAGE_CHANCE = 0.42;

/** Perto dos apitos não há vantagem: o cartão que ela adia precisa de uma parada para sair. */
const isNearWhistle = ({ minute }) => (minute > 41 && minute < 45) || minute > 84;

/** O companheiro que fica com a bola se o juiz mandar seguir. Null: é falta marcada. */
export function findAdvantage(m, by, on) {
  const { side } = on;
  if (isNearWhistle(m) || getAdvance(m, side, on) < 0.4 || getGoalGap(m, side, on) < FIELD.box) return null;
  const [mate] = sortByDistance(getOutfielders(m, side).filter(p => p !== on && !p.act && !p.kick && p.stun <= 0), on);
  if (!mate || getDistance(mate, on) > 260) return null;
  const isMarked = getOutfielders(m, getRival(side)).some(p => p !== by && getDistance(p, mate) < 42);
  return !isMarked && (m.draw() < ADVANTAGE_CHANCE || isWished(m, 'advantage')) ? mate : null;
}

/** O jogo segue, com a bola para o companheiro. O cartão, se houver, sai na parada seguinte. */
export function playAdvantage(m, on, mate, card) {
  const time = getDistance(m.ball, mate) / 7;
  launch(m, on, { x: mate.x + mate.vx * time * 0.7, z: mate.z + mate.vz * time * 0.7 });
  m.target = { mate };
  mate.burstUntil = m.time + 60;
  if (card) m.waitingCards.push(card);
  startAct(m.referee, 'advantage', 4, { step: t => t * 0.3, until: 46 });
  report(m, 'advantage', on.side);
}

/* ---------- reclamação ---------- */

const PROTEST_CHANCE = 0.55;
const PROTEST_TICKS = 92;
/** Com cartão, a conversa só começa depois que o juiz o mostra. */
const AFTER_CARD = 66;

/** Cartão ou pênalti: até três companheiros de quem fez a falta vão ao juiz. */
export function startProtest(m, by, hasCard) {
  if (m.draw() >= PROTEST_CHANCE && !isWished(m, 'protest')) return;
  const angry = sortByDistance(getOutfielders(m, by.side).filter(p => p !== by && !p.act), m.referee)
    .slice(0, 1 + Math.floor(m.draw() * 3));
  const from = m.time + (hasCard ? AFTER_CARD : 14);
  m.protest = { side: by.side, players: angry, from, until: from + PROTEST_TICKS };
  report(m, 'protest', by.side);
}

export const isProtesting = m => Boolean(m.protest) && m.time < m.protest.until;

/** O juiz para para ouvir. */
export const isListening = m => isProtesting(m) && m.time >= m.protest.from;

/** Cerca o juiz e reclama. Devolve false para quem não está na conversa. */
export function runProtester(m, p) {
  if (!isListening(m)) return false;
  const order = m.protest.players.indexOf(p);
  if (order < 0) return false;
  const { referee } = m;
  const angle = [0.5, 2.3, -0.9][order];
  const spot = { x: referee.x + Math.cos(angle) * 34, z: referee.z + Math.sin(angle) * 46 };
  const face = getAngle(p, referee);
  if (goTo(m, p, spot, 5.4, 0.12, face) > 26) return true;
  startAct(p, 'complain', 10, { step: t => (t * 0.16 + order * 3.3) % 10, until: m.protest.until - m.time, face });
  return true;
}

/* ---------- atendimento e maca ---------- */

const STRETCHER_CHANCE = 0.08;
const MEDIC_CHANCE = 0.3;
/** Direção da maca no chão: de lado a lado do campo. */
const CARRY_YAW = Math.atan2(1 / GROUND_TILT, 1);
/** Altura das mãos de quem carrega. */
const CARRY_LIFT = 23;
/** De quão longe, na largura, a equipe entra: já fora da imagem. */
const STAFF_AWAY = 175;
/** Momentos do atendimento, em passos depois de o jogador ficar no chão. */
const MEDIC = { arrive: 52, end: 104, gone: 160 };
const STRETCHER = { leave: 16, arrive: 96, down: 106, loadFrom: 112, loadTo: 126, up: 146, end: 226 };
const HURT_AT = 34;

/** Depois de uma entrada dura, às vezes o jogador fica no chão. */
export function startCare(m, p) {
  let luck = m.draw();
  if (isWished(m, 'medic')) luck = STRETCHER_CHANCE;
  if (isWished(m, 'stretcher')) luck = 0;
  if (luck >= MEDIC_CHANCE) return;
  const isStretcher = luck < STRETCHER_CHANCE;
  const { end } = isStretcher ? STRETCHER : MEDIC;
  m.care = { p, isStretcher, at: m.time + HURT_AT, until: m.time + HURT_AT + end, isDone: false };
  report(m, 'care', p.side, { by: p, take: isStretcher ? 'stretcher' : 'medic' });
}

export const isCaring = m => Boolean(m.care) && m.time < m.care.until;

/** O jogador no chão: segura o joelho, vai para a maca ou se levanta. */
export function runCare(m) {
  const { care } = m;
  if (!care) return;
  const { p, isStretcher, at } = care;
  const t = m.time - at;
  if (t < 0) return;
  if (t === 0) {
    startAct(p, 'hurt', 6, { step: age => (age * 0.16) % 6, until: Infinity, face: CARRY_YAW, isDown: true });
    p.vx = p.vz = 0;
    Object.assign(care, { u: getU(p), v: getV(p) });
  }
  if (isStretcher && t >= STRETCHER.loadFrom) {
    if (p.act?.anim !== 'lie') startAct(p, 'lie', 1, { until: Infinity, face: CARRY_YAW, isDown: true, lift: () => care.lift });
    const k = clamp((t - STRETCHER.loadFrom) / (STRETCHER.loadTo - STRETCHER.loadFrom), 0, 1);
    Object.assign(p, toSpot(mix(care.u, care.u + 26, k), getStretcherV(care, t) + 0.6));
    care.lift = Math.sin(k * Math.PI) * 7 + k * 3.5 + CARRY_LIFT * getStretcherLift(t);
  }
  if (care.isDone || m.time < care.until) return;
  care.isDone = true;
  if (!isStretcher) startAct(p, 'bike', 18, { step: age => 12.4 + age * 0.3, until: 18, isDown: true });
}

const getStretcherLift = t => {
  if (t < STRETCHER.arrive) return 1;
  if (t < STRETCHER.down) return 1 - (t - STRETCHER.arrive) / (STRETCHER.down - STRETCHER.arrive);
  return clamp((t - STRETCHER.loadTo - 6) / (STRETCHER.up - STRETCHER.loadTo - 6), 0, 1);
};

function getStretcherV({ v }, t) {
  if (t < STRETCHER.arrive) return mix(v + STAFF_AWAY + 60, v, clamp((t - STRETCHER.leave) / (STRETCHER.arrive - STRETCHER.leave), 0, 1));
  return v + Math.max(0, t - STRETCHER.up) * 1.75;
}

/** Passada de quem anda `distance` pixels. */
const getStride = distance => distance / 54.5;

function getMedic({ u, v, isStretcher }, t) {
  const goneAt = isStretcher ? STRETCHER.up : MEDIC.end;
  const base = { side: 'staff', n: 0, look: 2, outfit: 'medic', lift: 0 };
  const inFront = v + 6;
  if (t < MEDIC.arrive) {
    const k = t / MEDIC.arrive;
    return { ...base, ...toSpot(u - 24, mix(v + STAFF_AWAY, inFront, k)), yaw: -Math.PI + CARRY_YAW, anim: 'run', frame: getStride(k * STAFF_AWAY * 2) };
  }
  const place = toSpot(u - 24, inFront);
  if (t < goneAt - 8) return { ...base, ...place, yaw: -0.1, anim: 'tend', frame: (t * 0.03) % 1 };
  const walked = Math.max(0, t - goneAt) * 1.9;
  if (!walked) return { ...base, ...place, yaw: 0.6, anim: 'stand', frame: 0 };
  return { ...base, ...toSpot(u - 24, inFront + walked), yaw: CARRY_YAW, anim: 'jog', frame: getStride(walked * 2.6) };
}

function getBearer(care, t, ahead, n) {
  const v = getStretcherV(care, t);
  const isBent = t >= STRETCHER.arrive && t < STRETCHER.up;
  const isBack = t < STRETCHER.arrive || (isBent && ahead > 0);
  const bend = t < STRETCHER.loadTo ? Math.min(5.5, (t - STRETCHER.arrive) * 0.4) : Math.max(0, 5.5 - (t - STRETCHER.loadTo) * 0.35);
  const spot = toSpot(care.u + 26, v);
  return {
    side: 'staff', n, look: n - 1, outfit: 'medic', lift: 0,
    x: spot.x + Math.cos(CARRY_YAW) * ahead, z: spot.z + Math.sin(CARRY_YAW) * ahead,
    yaw: isBack ? CARRY_YAW + Math.PI : CARRY_YAW, anim: isBent ? 'bend' : 'carry',
    frame: isBent ? (Math.floor(bend) + 0.5) / 12 : getStride(Math.abs(v - care.v) * 2.7) + n * 0.5
  };
}

/** Médico, maqueiros e maca, para o visor. Não ocupam lugar no campo. */
export function getStaff(m) {
  const { care } = m;
  const t = care ? m.time - care.at : -1;
  if (t < 0 || care.u === undefined || (!care.isStretcher && t > MEDIC.gone)) return [];
  const medic = getMedic(care, t);
  if (!care.isStretcher) return [medic];
  const stretcher = {
    side: 'staff', n: 3, look: 0, outfit: 'stretcher', ...toSpot(care.u + 26, getStretcherV(care, t)), yaw: CARRY_YAW,
    anim: 'stretcher', frame: 0, lift: CARRY_LIFT * getStretcherLift(t)
  };
  return [medic, getBearer(care, t, 33, 1), getBearer(care, t, -33, 2), stretcher];
}
