/* ==========================================================================
   RITMO DA PARTIDA EM CAMPO (Sprint 19.1)
   Traduz a sessão do motor no que cada lado faz em campo: posse, altura do bloco e pressa.
   Módulo puro, sem DOM e sem sorteio: só lê a sessão e não muda nenhum resultado.
   ========================================================================== */

import { ALL_IN_RULES, getAllIn, isAllInActive } from './all-in.js';
import { getOrderShape } from './bench.js';
import { getLegs, getSideTraits } from './match-traits.js';

/**
 * `possession`: quanto a postura soma à posse; `line`: bloco adiantado (+) ou recuado (-), em parte do campo;
 * `urgency`: de 0 a 1, quanto o time procura o gol em vez de trocar passes; `stall`: chance, por posse, de prender a bola no
 * canto quando vence por um gol no fim.
 */
const SHAPES = {
  retranca: { possession: -0.13, line: -0.12, urgency: 0.35, stall: 0.9 },
  contra_ataque: { possession: -0.07, line: -0.06, urgency: 1, stall: 0.75 },
  equilibrado: { possession: 0, line: 0, urgency: 0.5, stall: 0.35 },
  ofensivo: { possession: 0.06, line: 0.07, urgency: 0.6, stall: 0 },
  tudo_ou_nada: { possession: 0.11, line: 0.14, urgency: 0.95, stall: 0 }
};
/**
 * O Tudo ou Nada em andamento. `legs`: velocidade. O time que pegou fogo corre mais, e o rival se desarruma e fica para
 * trás; o que desandou vai à frente sem ordem.
 */
const FIRE_SHAPE = { possession: 0, line: 0.06, urgency: 1, stall: 0 };
const FIRE_LEGS = 1.18;
const BURNED = { line: 0.1, legs: 0.87 };
const BUST_SHAPE = { possession: 0, line: 0.14, urgency: 1, stall: 0 };
/** Quanto um time avança no espaço que o outro cede, e o peso de cada ponto de força. */
const YIELDED_SPACE = 0.6;
const POSSESSION_PER_POINT = 0.008;
const LINE_PER_POINT = 0.002;
const POSSESSION_PER_EXPULSION = 0.07;
const MIN_POSSESSION = 0.25;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * { home, away }, cada um com `possession` (as duas somam 1), `line`, `urgency` e `stall`, e `clock`, o ritmo do relógio.
 * Recebe a sessão da partida.
 */
export function getMatchFlow(session) {
  const { userSide, tactic, rival, effH, effA, redHome = 0, redAway = 0 } = session;
  const isBetting = side => isAllInActive(session, side);
  const getShape = side => {
    if (isBetting(side)) return getAllIn(session, side).isFire ? FIRE_SHAPE : BUST_SHAPE;
    const shape = SHAPES[(userSide === side ? tactic : userSide && rival?.tactic) || 'equilibrado'];
    // Time que já joga adiantado não se adianta mais: em campo, sobraria espaço demais para o rival
    const order = userSide === side ? getOrderShape(session) : null;
    return order ? {
      ...shape, possession: shape.possession + order.possession, line: shape.line > 0 ? shape.line : shape.line + order.line, urgency: clamp(shape.urgency + order.urgency, 0, 1)
    } : shape;
  };
  const homeShape = getShape('home');
  const awayShape = getShape('away');
  const gap = effH - effA;
  const wanted = 0.5 + homeShape.possession - awayShape.possession
    + gap * POSSESSION_PER_POINT + (redAway - redHome) * POSSESSION_PER_EXPULSION;
  const isOnFire = side => isBetting(side) && getAllIn(session, side).isFire;
  // Com um time pegando fogo, o domínio vem da correria: posse de referência alta descontaria o ataque dele (getFunds)
  const possession = isOnFire('home') || isOnFire('away') ? 0.5 : clamp(wanted, MIN_POSSESSION, 1 - MIN_POSSESSION);
  const getLine = (own, other, edge) => own.line - other.line * YIELDED_SPACE + edge * LINE_PER_POINT;
  const getSide = (side, other, line) => ({
    line: isOnFire(other) && !isOnFire(side) ? BURNED.line : line,
    legs: getLegs(getSideTraits(session, side)) * (isOnFire(side) ? FIRE_LEGS : 1) * (isOnFire(other) ? BURNED.legs : 1)
  });
  return {
    clock: isBetting('home') || isBetting('away') ? ALL_IN_RULES.clock : 1,
    home: { possession, ...getSide('home', 'away', getLine(homeShape, awayShape, gap)), urgency: homeShape.urgency, stall: homeShape.stall },
    away: {
      possession: 1 - possession, ...getSide('away', 'home', getLine(awayShape, homeShape, -gap)), urgency: awayShape.urgency, stall: awayShape.stall
    }
  };
}

/** Jogo parelho, para o Painel Dev e para o visor antes da primeira leitura da partida. */
export const EVEN_FLOW = getMatchFlow({ userSide: null, effH: 0, effA: 0 });

/** Pressão da casa (0 a 100): a que se viu em campo ou, sem visor, a posse esperada. */
export const getPressure = (live, flow = getMatchFlow(live.matchSession)) => Math.round(live.pressure ?? flow.home.possession * 100);
