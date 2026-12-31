/* ==========================================================================
   A CABEÇA DO RIVAL (Sprint 19.3)
   Escolhe a postura do time do computador na partida ao vivo: estilo do clube, placar, minuto, força, expulsão,
   momento do campeonato e o que o jogador está fazendo. Módulo puro, sem DOM e sem Math.random: a mesma partida
   tem sempre as mesmas decisões, e o F5 a refaz igual.
   ========================================================================== */

import { isAllInActive, isAllInSpent } from './all-in.js';
import { TACTICS_CONFIG, TACTICS_ORDER } from './config.js';
import { getSideTraits, getTacticFatigue } from './match-traits.js';

/**
 * `start`: postura de saída; `risk`: minuto em que se arrisca perdendo; `close`: minuto em que se fecha vencendo;
 * `reads`: chance de responder ao que o jogador faz; `habit`: como joga, para a linha do pré-jogo.
 */
export const RIVAL_STYLES = {
  copeiro: { name: 'Copeiro', start: 'contra_ataque', risk: 68, close: 58, reads: 0.7, habit: 'joga com paciência e sabe segurar o resultado' },
  ofensivo: { name: 'Ofensivo', start: 'ofensivo', risk: 46, close: 86, reads: 0.15, habit: 'costuma ir para cima desde o começo' },
  fechado: { name: 'Fechado', start: 'retranca', risk: 72, close: 50, reads: 0.4, habit: 'costuma se fechar e esperar um erro' },
  toque: { name: 'Toque de bola', start: 'equilibrado', risk: 64, close: 76, reads: 0.5, habit: 'gosta de tocar a bola e controlar o jogo' },
  contra: { name: 'Contra-ataque', start: 'contra_ataque', risk: 62, close: 70, reads: 0.6, habit: 'costuma esperar atrás e sair no contra-ataque' },
  imprevisivel: { name: 'Imprevisível', start: 'equilibrado', risk: 46, close: 64, reads: 0.9, habit: 'muda de jeito no meio do jogo' }
};

/** O estilo de cada clube, na ordem do `id`. A Série A foi aprovada pelo Valter em 31/12/2026. */
const CLUB_STYLES = [
  'ofensivo', 'copeiro', 'toque', 'toque', 'toque', 'contra', 'ofensivo', 'contra', 'imprevisivel', 'imprevisivel',
  'copeiro', 'copeiro', 'fechado', 'ofensivo', 'imprevisivel', 'copeiro', 'toque', 'fechado', 'fechado', 'contra',
  // Série B
  'imprevisivel', 'copeiro', 'ofensivo', 'fechado', 'fechado', 'toque', 'contra', 'toque', 'copeiro', 'fechado',
  'toque', 'contra', 'contra', 'fechado', 'imprevisivel', 'ofensivo', 'contra', 'ofensivo', 'copeiro', 'imprevisivel',
  // Série C
  'toque', 'contra', 'fechado', 'copeiro', 'ofensivo', 'copeiro', 'toque', 'contra', 'imprevisivel', 'contra',
  'fechado', 'ofensivo', 'toque', 'copeiro', 'imprevisivel', 'ofensivo', 'contra', 'fechado', 'imprevisivel', 'fechado',
  // Série D
  'copeiro', 'toque', 'ofensivo', 'imprevisivel', 'fechado', 'copeiro', 'contra', 'toque', 'contra', 'fechado',
  'ofensivo', 'imprevisivel', 'fechado', 'toque', 'contra', 'ofensivo', 'copeiro', 'imprevisivel', 'contra', 'toque'
];

export const getRivalStyle = clubId => CLUB_STYLES[((clubId % CLUB_STYLES.length) + CLUB_STYLES.length) % CLUB_STYLES.length];

/** Minutos entre duas trocas do rival, e quanto ele demora a perceber uma troca do jogador. */
export const MIN_BETWEEN_CHANGES = 8;
const NOTICE_MINUTES = 5;
/** Vantagem de força que já muda a postura de saída. */
const CLEAR_EDGE = 6;
/** Cada ponto de necessidade (-1 a 2) adianta o risco e atrasa o recuo. */
const RISK_PER_NEED = 9;
const CLOSE_PER_NEED = 8;
/** Pequena variação dos minutos de um jogo para o outro. */
const MINUTE_SPREAD = 8;

/**
 * O rival que pensa tira pontos de quem não reage. A compensação devolve: o ataque dele perde esta parte e o do jogador
 * ganha a mesma. Contra rival mais fraco é maior, porque é ali que ele mais aproveita as cinco posturas.
 */
const COMPENSATION = { base: 0.04, perPoint: 0.0056, max: 0.085 };

const LEVEL = Object.fromEntries(TACTICS_ORDER.map((id, level) => [id, level]));
const [CLOSED, COUNTER, EVEN, OPEN, ALL_OUT] = TACTICS_ORDER.map((_, level) => level);

/** Joga aberto? É quem o Contra-ataque pune. */
export const isOpenTactic = tacticId => LEVEL[tacticId] >= OPEN;

/** Número de 0 a 1 que depende só da partida e do assunto. */
export function getChance(seed, topic) {
  let n = (Math.imul(seed + 1, 374761393) + Math.imul(topic + 7, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const getRivalSide = ({ userSide }) => (userSide === 'home' ? 'away' : 'home');

/** A partida vista do banco do rival. */
function readMatch(session) {
  const isHome = getRivalSide(session) === 'home';
  const pick = (home, away) => (isHome ? home - away : away - home);
  return {
    lead: pick(session.hg, session.ag), edge: pick(session.homeStr, session.awayStr),
    isShort: (isHome ? session.redHome : session.redAway) > 0
  };
}

/** Postura de saída: o hábito do clube, mais solto contra um time fraco e mais preso contra um forte. */
function getBaseLevel({ style, need }, edge) {
  let level = LEVEL[RIVAL_STYLES[style].start];
  if (edge >= CLEAR_EDGE && level < OPEN) level += 1;
  if (edge <= -CLEAR_EDGE && level > COUNTER) level -= 1;
  if (need >= 2 && level < OPEN) level += 1;
  if (need < 0 && level > COUNTER) level -= 1;
  return level;
}

function getLosingLevel(minute, lead, risk, base) {
  if (minute >= risk + 14 || (lead < -1 && minute >= risk + 6)) return ALL_OUT;
  return minute >= risk ? OPEN : Math.max(base, EVEN);
}

function getDrawingLevel(minute, need, base) {
  if (need > 0 && minute >= 78 - need * RISK_PER_NEED) return need >= 2 && minute >= 80 ? ALL_OUT : OPEN;
  return need < 0 && minute >= 72 ? CLOSED : base;
}

function getWinningLevel(minute, lead, close, base) {
  if (lead > 1) return Math.min(base, minute >= close ? COUNTER : EVEN);
  if (minute < close) return base;
  return minute >= close + 12 ? CLOSED : COUNTER;
}

/** A postura que o rival quer agora. */
function pickLevel(session) {
  const { rival, minute } = session;
  const { style, need, seed, seen } = rival;
  const { lead, edge, isShort } = readMatch(session);
  const vary = topic => (getChance(seed, topic) - 0.5) * MINUTE_SPREAD;
  const risk = RIVAL_STYLES[style].risk - need * RISK_PER_NEED + vary(1);
  const close = RIVAL_STYLES[style].close + need * CLOSE_PER_NEED + vary(2);
  const base = getBaseLevel(rival, edge);
  let level = base;
  if (lead < 0) level = getLosingLevel(minute, lead, risk, base);
  else if (lead === 0) level = getDrawingLevel(minute, need, base);
  else level = getWinningLevel(minute, lead, close, base);

  const hasNoticed = minute - seen.since >= NOTICE_MINUTES && getChance(seed, 3) < RIVAL_STYLES[style].reads;
  if (hasNoticed && isOpenTactic(seen.tactic) && lead >= 0) level = Math.min(level, COUNTER);
  if (hasNoticed && LEVEL[seen.tactic] === CLOSED && lead <= 0) level = Math.max(level, OPEN);
  if (level === ALL_OUT && isAllInSpent(session, getRivalSide(session))) level = OPEN;
  return isShort && lead >= 0 ? Math.min(level, COUNTER) : level;
}

function getCompensation(session) {
  const edge = -readMatch(session).edge;
  return Math.min(COMPENSATION.max, COMPENSATION.base + Math.max(0, edge) * COMPENSATION.perPoint);
}

/**
 * Põe um rival que pensa na sessão, antes do apito. `need`: -1 se o empate serve, 0 num jogo comum, 1 se precisa pontuar
 * e 2 se só a vitória serve.
 */
export function addRival(session, { style, need = 0, seed = 0 }) {
  session.rival = {
    style, need, seed, tactic: 'equilibrado', fatigue: 0, changedAt: 0, seen: { tactic: session.tactic, since: 0 },
    compensation: getCompensation(session)
  };
  session.rival.tactic = TACTICS_ORDER[pickLevel(session)];
}

/** Um minuto do banco do rival: cansaço e, se for o caso, troca de postura. Devolve a postura nova ou null. */
export function thinkRival(session) {
  const { rival, minute } = session;
  const traits = getSideTraits(session, getRivalSide(session));
  rival.fatigue = Math.min(100, rival.fatigue + getTacticFatigue(traits, rival.tactic, TACTICS_CONFIG[rival.tactic].fatiguePerMin));
  if (rival.seen.tactic !== session.tactic) rival.seen = { tactic: session.tactic, since: minute };
  if (minute - rival.changedAt < MIN_BETWEEN_CHANGES || minute >= 90) return null;
  // Aposta feita vai até o fim, a não ser que o empate já tenha vindo
  if (isAllInActive(session, getRivalSide(session)) && readMatch(session).lead < 0) return null;
  const wanted = TACTICS_ORDER[pickLevel(session)];
  if (wanted === rival.tactic) return null;
  rival.tactic = wanted;
  rival.changedAt = minute;
  return wanted;
}
