/* ==========================================================================
   TUDO OU NADA (Sprint 19.4)
   A postura de dois gumes: uma vez por jogo, por 20 minutos, o time pega fogo ou desanda. Depois, volta ao Equilibrado
   e joga exposto até o fim. Vale igual para o jogador e para o rival. Módulo puro, sem DOM e sem Math.random: o
   destino de cada aposta sai dos números da partida, e o F5 não o muda.
   ========================================================================== */

import { getFireChance, getSideTraits } from './match-traits.js';

export const ALL_IN = 'tudo_ou_nada';

/**
 * `own` e `other`: quanto o ataque do time e o do adversário rendem em cada fase; `reveal`: em quantos minutos se vê no
 * que deu; `clock`: ritmo do relógio em campo, mais lento para caberem as jogadas de uma virada.
 */
export const ALL_IN_RULES = {
  minutes: 20, chance: 0.4, reveal: 2, clock: 0.6,
  fire: { own: 4.5, other: 1.2 },
  bust: { own: 1.2, other: 3.5 },
  after: { own: 0.85, other: 1.15 }
};

const getTactic = (session, side) => (side === session.userSide ? session.tactic : session.rival?.tactic);

const setTactic = (session, side, tacticId) => {
  if (side === session.userSide) session.tactic = tacticId;
  else session.rival.tactic = tacticId;
};

/** Número de 0 a 1 tirado da variação que cada partida sorteia ao nascer, do minuto e do lado. */
function getFate({ baseLambdaH, baseLambdaA, minute }, side) {
  let n = (Math.floor((baseLambdaH * 7919 + baseLambdaA) * 1e6) % 2147483647) ^ Math.imul(minute * 2 + (side === 'home' ? 1 : 2), 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export const getAllIn = (session, side) => session.allIn?.[side] ?? null;

export const isAllInActive = (session, side) => getAllIn(session, side)?.endedAt === null;

/** Já gastou a aposta do jogo? */
export const isAllInSpent = (session, side) => Number.isFinite(getAllIn(session, side)?.endedAt);

export const getAllInMinutesLeft = (session, side) =>
  (isAllInActive(session, side) ? Math.max(0, getAllIn(session, side).from + ALL_IN_RULES.minutes - session.minute) : 0);

/** Multiplicadores da aposta, em andamento ou já terminada; null para quem não apostou. */
export function getAllInEffect(session, side) {
  const run = getAllIn(session, side);
  if (!run) return null;
  if (run.endedAt !== null) return ALL_IN_RULES.after;
  return run.isFire ? ALL_IN_RULES.fire : ALL_IN_RULES.bust;
}

/** Um minuto da aposta de cada lado. Devolve o que a emissora conta: pegou fogo, desandou ou acabou. */
export function updateAllIn(session) {
  const { minute } = session;
  session.allIn ??= { home: null, away: null };
  const events = [];
  for (const side of ['home', 'away']) {
    const run = session.allIn[side];
    const tell = kind => events.push({ type: 'all_in', kind, side, min: minute });
    if (getTactic(session, side) !== ALL_IN) {
      if (run?.endedAt === null) run.endedAt = minute; // desistiu no meio
    } else if (!run) {
      const isFire = session.allInWish ? session.allInWish === 'fire' : getFate(session, side) < getFireChance(getSideTraits(session, side), ALL_IN_RULES.chance);
      session.allIn[side] = { from: minute, isFire, endedAt: null };
    } else if (run.endedAt !== null || minute - run.from >= ALL_IN_RULES.minutes) {
      run.endedAt ??= minute;
      setTactic(session, side, 'equilibrado');
      tell('over');
    } else if (minute - run.from === ALL_IN_RULES.reveal) {
      tell(run.isFire ? 'fire' : 'bust');
    }
  }
  return events;
}
