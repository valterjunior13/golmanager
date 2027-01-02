/* ==========================================================================
   OS ATRIBUTOS EM CAMPO (Sprint 20.2)
   Quanto cada atributo pesa na partida. A força diz quanto o time joga; a diferença de cada atributo para ela, de que
   jeito. Na mesma ordem de `club.attrs`: Pontaria, Defesa, Velocidade, Psicológico e Garra.
   Módulo puro, sem DOM e sem sorteio.
   ========================================================================== */

/** Os números medidos na Sprint 20. Um ponto a mais num atributo vale, no total, o mesmo que num outro. */
export const TRAIT_RULES = {
  weight: 0.25, // pontos de força de ataque ou de defesa por ponto de atributo
  mind: { home: 0, neutral: 1, away: 2 },
  grit: { late: 1.8, early: 0.5, lateMinute: 75 }, // a Garra pesa mais perdendo ou no fim
  counter: 0.02, // quanto a Velocidade aumenta o bônus do Contra-ataque
  legs: 0.004, // e a corrida em campo
  rest: 0.1, // quanto do cansaço extra some por ponto do atributo da postura
  restFrom: 0.5, // cansaço por minuto do Equilibrado, que não muda
  luck: 0.015, minLuck: 0.2, maxLuck: 0.6, // chance de o Tudo ou Nada pegar fogo
  penalty: 0.004
};

const [AIM, DEFENSE, SPEED, MIND, GRIT] = [0, 1, 2, 3, 4];
/** O atributo que cada postura aprimora. */
export const TACTIC_TRAIT = { retranca: DEFENSE, contra_ataque: SPEED, equilibrado: MIND, ofensivo: AIM, tudo_ou_nada: GRIT };

const NEUTRAL = [0, 0, 0, 0, 0];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Quanto cada atributo do clube passa da força. Clube sem atributos joga sem característica. */
export const getTraits = ({ attrs, str }) => (attrs ? attrs.map(value => value - str) : NEUTRAL);

/** Os do lado, na sessão da partida. Partida de antes da v1.39.0 não os tem. */
export const getSideTraits = (session, side) => session.traits?.[side] ?? NEUTRAL;

/** Pontos de força que os atributos somam ao ataque e à defesa. `venue`: home, neutral ou away. Sem a Garra, que varia. */
function getEdge(traits, venue) {
  const both = traits[SPEED] + traits[MIND] * TRAIT_RULES.mind[venue];
  return { attack: (2 * traits[AIM] + both) * TRAIT_RULES.weight, defense: (2 * traits[DEFENSE] + both) * TRAIT_RULES.weight };
}

/**
 * O time lido pelo técnico: a força somada ao que os atributos dão em cada momento, com os pesos da partida. O Contra-ataque
 * sai da Velocidade, que é quem aumenta o bônus dele.
 */
export function getTeamReading(club) {
  const traits = getTraits(club);
  const { attack, defense } = getEdge(traits, 'home');
  const { weight, mind, grit } = TRAIT_RULES;
  return [
    { name: 'Atacando', summary: 'Pontaria, com ajuda da Velocidade e da Garra', value: club.str + attack + traits[GRIT] * weight },
    { name: 'Defendendo', summary: 'Defesa, com ajuda da Velocidade e da Garra', value: club.str + defense + traits[GRIT] * weight },
    { name: 'Contra-atacando', summary: 'Velocidade', value: club.str + traits[SPEED] },
    { name: 'Fora de casa', summary: 'Psicológico', value: club.str + traits[MIND] * mind.away * weight },
    { name: 'Perdendo ou no fim', summary: 'Garra', value: club.str + traits[GRIT] * grit.late * weight }
  ];
}

/** O saldo de cada ataque contra a defesa do outro, em pontos de força. */
export function getTraitGaps(home, away, isNeutral) {
  const homeEdge = getEdge(home, isNeutral ? 'neutral' : 'home');
  const awayEdge = getEdge(away, isNeutral ? 'neutral' : 'away');
  return { home: homeEdge.attack - awayEdge.defense, away: awayEdge.attack - homeEdge.defense };
}

/** O saldo da Garra para a casa, em pontos de força. Sem a sessão, vale a média da partida. */
export function getGritGap(home, away, session = null) {
  const { late, early, lateMinute } = TRAIT_RULES.grit;
  const getPeak = (own, other) => (!session ? 1 : own < other || session.minute >= lateMinute ? late : early);
  return (home[GRIT] * getPeak(session?.hg, session?.ag) - away[GRIT] * getPeak(session?.ag, session?.hg)) * TRAIT_RULES.weight;
}

export const getCounterBonus = (traits, bonus) => bonus * (1 + traits[SPEED] * TRAIT_RULES.counter);

/** Velocidade dos jogadores em campo; 1 é o normal. */
export const getLegs = traits => 1 + traits[SPEED] * TRAIT_RULES.legs;

/** Cansaço por minuto: quem está acostumado com a postura cansa menos, até o ritmo do Equilibrado. */
export function getTacticFatigue(traits, tacticId, perMinute) {
  const extra = Math.max(0, perMinute - TRAIT_RULES.restFrom);
  return perMinute - extra * clamp(traits[TACTIC_TRAIT[tacticId]] * TRAIT_RULES.rest, 0, 1);
}

export const getFireChance = (traits, chance) => clamp(chance + traits[GRIT] * TRAIT_RULES.luck, TRAIT_RULES.minLuck, TRAIT_RULES.maxLuck);

export const getPenaltyChance = (traits, chance) => chance + traits[GRIT] * TRAIT_RULES.penalty;
