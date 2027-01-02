/* ==========================================================================
   COMANDO DO BANCO (Sprint 25)
   As ordens rápidas do jogador durante a partida: valem por cima da postura, por 10 minutos, uma em cada tempo.
   Só o clube do jogador as usa. Módulo puro, sem DOM e sem sorteio.
   ========================================================================== */

import { ALL_IN } from './all-in.js';

export const ORDER_MINUTES = 10;
const HALF_MINUTE = 45;

/**
 * `own` e `other`: quanto o ataque do time e o do adversário rendem; `against`: o que muda conforme a postura do rival;
 * `fatigue`: cansaço a mais por minuto; `shape`: o que muda em campo (js/match-flow.js). Números medidos no motor e em
 * campo na Sprint 25: adiantar a linha ou subir a posse dá ao rival gols que o motor não prevê. Mudar um exige medir de novo.
 */
export const ORDERS = {
  press: {
    id: 'press', name: 'Pressionar a saída', shortName: 'Pressionar', icon: 'fast-forward', hotkey: '6',
    badge: 'Contra quem joga aberto',
    summary: 'Marca no campo do rival. Rende contra Equilibrado e Ofensivo, cansa, e o Contra-ataque sai nas costas.',
    good: ['equilibrado', 'ofensivo', 'tudo_ou_nada'], risky: ['contra_ataque'],
    own: 1.5, other: 1.2, fatigue: 1.2, against: { contra_ataque: { own: 0.72, other: 1.35 }, retranca: { own: 0.75, other: 1.1 } },
    shape: { possession: 0, line: 0.02, urgency: 0.3 }
  },
  hold: {
    id: 'hold', name: 'Segurar a bola', shortName: 'Segurar', icon: 'shield', hotkey: '7',
    badge: 'Para proteger a vantagem',
    summary: 'Toca de lado e deixa o tempo passar. Saem menos gols dos dois lados. Contra a Retranca, pouco protege.',
    good: ['ofensivo', 'tudo_ou_nada', 'equilibrado'], risky: ['retranca'],
    own: 0.5, other: 0.5, fatigue: -0.2, against: { contra_ataque: { own: 0.9, other: 1.2 }, retranca: { own: 0.8, other: 1.5 } },
    shape: { possession: 0.1, line: -0.02, urgency: -0.3 }
  },
  box: {
    id: 'box', name: 'Bola na área', shortName: 'Bola na área', icon: 'goal', hotkey: '8',
    badge: 'Contra time fechado',
    summary: 'Apressa o jogo e põe a bola na área. Fura a Retranca; contra os outros, abre espaço para o rival também.',
    good: ['retranca'], risky: ['equilibrado', 'ofensivo'],
    own: 1.12, other: 1.25, fatigue: 0.3, against: { contra_ataque: { own: 1.25, other: 1 }, retranca: { own: 1.55, other: 0.95 } },
    shape: { possession: 0, line: 0, urgency: 0.4 }
  }
};

export const ORDER_IDS = Object.keys(ORDERS);

const getHalf = minute => (minute < HALF_MINUTE ? 1 : 2);
/** Partida de antes da v1.54.0 não tem ordens. */
const getOrders = session => session.orders ?? [];

/** A ordem em andamento, como { id, from }, ou null. O Tudo ou Nada não aceita ordem junto. */
export function getActiveOrder(session) {
  const last = getOrders(session).at(-1);
  return last && session.minute < last.from + ORDER_MINUTES && session.tactic !== ALL_IN ? last : null;
}

export function getOrderMinutesLeft(session) {
  const order = getActiveOrder(session);
  return order ? order.from + ORDER_MINUTES - session.minute : 0;
}

/** A ordem já dada no tempo de jogo atual, ou undefined. */
export const getOrderOfHalf = session => getOrders(session).find(({ from }) => getHalf(from) === getHalf(session.minute));

/** Por que não dá para mandar uma ordem agora, ou null. */
export function getOrderBlock(session) {
  if (!session.userSide || session.finished || session.inPenalties || session.minute >= 90) return 'A partida não aceita mais ordens.';
  if (session.tactic === ALL_IN) return 'Com o Tudo ou Nada em andamento, o time não ouve mais nada.';
  if (getActiveOrder(session)) return 'Espere a ordem atual terminar.';
  if (getOrderOfHalf(session)) return getHalf(session.minute) === 1 ? 'Uma ordem por tempo: a próxima fica para o 2º tempo.' : 'As ordens deste jogo acabaram.';
  return null;
}

/** Manda a ordem. Devolve { given, reason }. */
export function giveOrder(session, id) {
  const reason = ORDERS[id] ? getOrderBlock(session) : 'Ordem desconhecida.';
  if (reason) return { given: false, reason };
  session.orders = [...getOrders(session), { id, from: session.minute }];
  return { given: true, reason: null };
}

/** Quanto o banco muda o ataque do time do jogador (`own`) e o do adversário (`other`) agora. */
export function getBenchEffect(session) {
  const order = ORDERS[getActiveOrder(session)?.id];
  if (!order) return { own: 1, other: 1 };
  const against = order.against[session.rival?.tactic] ?? { own: 1, other: 1 };
  return { own: order.own * against.own, other: order.other * against.other };
}

export const getOrderFatigue = session => ORDERS[getActiveOrder(session)?.id]?.fatigue ?? 0;

/** O que a ordem muda em campo, ou null. */
export const getOrderShape = session => ORDERS[getActiveOrder(session)?.id]?.shape ?? null;
