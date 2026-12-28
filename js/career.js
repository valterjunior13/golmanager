/* ==========================================================================
   MOTOR DE CARREIRA: DIRETORIA, EVENTOS, CARTAS, MERCADO E TRANSFERÊNCIAS
   100% puro (zero DOM/window). Mantém o estado compacto (~1,8 KB no save).
   ========================================================================== */

import {
  INITIAL_YEAR,
  CAREER_CONFIG,
  DIVISIONS_CONFIG,
  SPECIAL_WEEKS,
  TACTICS_CONFIG
} from './config.js';
import {
  getClubById,
  getSortedStandings,
  getNationalRanking,
  getDivisionsConfig,
  getClubSeasonGames,
  getLastPlayedDateIndex,
  executeCurrentDate,
  isMatchDate
} from './engine.js';
import { buildSeasonGoals, getGoalsProgress, getSponsorTargetPos, getYearRequests, isSeasonOver, makeBoldExpectation } from './board-goals.js';
import { addLedgerEntry, createCashBook, getCrowd, getRaisePressure, moveCash, sumCashMonths } from './finance.js';
import { FIRST_TV_LEVEL, payManager } from './broadcast.js';
import { getMilestoneStories, getGalaSpeeches } from './career-events.js';
import {
  countStoryGame,
  forceNextChapter,
  forceStory,
  logStory,
  openStoryForWeek,
  pickFreshStory,
  recordStoryPick
} from './story-planner.js';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function formatCash(amountK) {
  const num = Number.isFinite(Number(amountK)) ? Math.round(Number(amountK)) : 0;
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs >= 1000) {
    return `${sign}R$ ${(abs / 1000).toFixed(2).replace('.', ',')} mi`;
  }
  return `${sign}R$ ${abs} mil`;
}

export function getDivEconomy(div) {
  const idx = clamp(Number.isInteger(div) ? div : 3, 0, CAREER_CONFIG.divEconomy.length - 1);
  return CAREER_CONFIG.divEconomy[idx];
}

export function getUpgradeCost(upgradeId, currentLevel, div) {
  const cfg = CAREER_CONFIG.upgrades[upgradeId];
  if (!cfg || currentLevel >= cfg.maxLevel) return null;
  const eco = getDivEconomy(div);
  const raw = cfg.baseCosts[currentLevel] || cfg.baseCosts[cfg.baseCosts.length - 1];
  return Math.max(80, Math.round((raw * eco.upgradeScale) / 10) * 10);
}

export function getOperatingCostPerDate(upgrades, div) {
  const eco = getDivEconomy(div);
  let cost = eco.baseOperatingCost;
  for (const [key, cfg] of Object.entries(CAREER_CONFIG.upgrades)) {
    const lvl = Math.max(1, Number(upgrades?.[key]) || 1);
    if (lvl > 1) {
      cost += Math.round((lvl - 1) * cfg.extraOpCostPerLevel * eco.upgradeScale);
    }
  }
  return cost;
}

/** Gasto fixo de uma rodada de liga: estrutura e folha, com o aumento que o cofre cheio provoca. */
export function getRoundCost(career, div) {
  return getOperatingCostPerDate(career.upgrades, div) + getRaisePressure(career, getDivEconomy(div));
}

/** Preço do ingresso, que vale para os próximos jogos em casa. */
export function setTicketPrice(state, ticketId) {
  if (!CAREER_CONFIG.ticketPrices[ticketId]) return false;
  ensureCareerState(state).ticketPrice = ticketId;
  return true;
}

/**
 * Calcula a expectativa oficial da Diretoria para o clube na temporada.
 */
export function computeSeasonExpectation(state, clubId) {
  const club = getClubById(state, clubId);
  if (!club) {
    return { key: 'mid', label: 'Meio de Tabela', targetPos: 12, div: 0 };
  }
  const divisions = getDivisionsConfig(state);
  const divCfg = divisions[club.div] || DIVISIONS_CONFIG[club.div] || DIVISIONS_CONFIG[0];
  const sameDiv = state.clubs
    .filter(c => c.div === club.div)
    .sort((a, b) => (b.str - a.str) || (b.rankPoints - a.rankPoints) || (a.id - b.id));

  const n = Math.max(1, sameDiv.length);
  const rankInDiv = Math.max(1, sameDiv.findIndex(c => c.id === club.id) + 1);
  const pct = rankInDiv / n;
  const promote = divCfg.promoteCount || 4;
  const relegate = divCfg.relegateCount || 4;

  if (club.div === 0) {
    if (pct <= 0.16) return { key: 'title', label: 'Brigar pelo Título', targetPos: Math.max(2, Math.ceil(n * 0.20)), div: 0 };
    if (pct <= 0.36) return { key: 'upper', label: 'Parte de Cima (G6)', targetPos: Math.ceil(n * 0.35), div: 0 };
    if (pct <= 0.72) return { key: 'mid', label: 'Meio de Tabela', targetPos: Math.ceil(n * 0.65), div: 0 };
    return { key: 'survive', label: 'Fugir do Z4', targetPos: Math.max(1, n - relegate), div: 0 };
  }

  if (club.div === 1 || club.div === 2) {
    if (rankInDiv <= promote + 1) return { key: 'promote', label: `Subir no G${promote}`, targetPos: promote, div: club.div };
    if (pct <= 0.52) return { key: 'upper', label: 'Brigar pelo Acesso', targetPos: Math.ceil(n * 0.45), div: club.div };
    if (pct <= 0.78) return { key: 'mid', label: 'Meio de Tabela', targetPos: Math.ceil(n * 0.70), div: club.div };
    return { key: 'survive', label: 'Permanecer na Série', targetPos: Math.max(1, n - relegate), div: club.div };
  }

  if (rankInDiv <= promote + 1) return { key: 'promote', label: `Acesso à Série C (G${promote})`, targetPos: promote, div: 3 };
  if (pct <= 0.60) return { key: 'upper', label: 'Campanha Sólida', targetPos: Math.ceil(n * 0.50), div: 3 };
  return { key: 'rebuild', label: 'Estruturar o Clube', targetPos: Math.ceil(n * 0.75), div: 3 };
}

/**
 * Gera 3 propostas de Patrocínio Máster escalonadas para a divisão atual.
 */
export function buildSponsorOffers(div, year = INITIAL_YEAR) {
  const eco = getDivEconomy(div);
  return CAREER_CONFIG.sponsorTemplates.map((tpl, idx) => {
    const brandName = tpl.brands[(year + div + idx) % tpl.brands.length];
    return {
      id: tpl.id,
      tierLabel: tpl.tierLabel,
      name: brandName,
      perRound: Math.max(15, Math.round((tpl.perRoundBase * eco.sponsorScale) / 5) * 5),
      goalBonus: Math.max(50, Math.round((tpl.goalBonusBase * eco.sponsorScale) / 10) * 10),
      missPenalty: tpl.missPenaltyBase > 0
        ? Math.max(30, Math.round((tpl.missPenaltyBase * eco.sponsorScale) / 10) * 10)
        : 0,
      desc: tpl.desc
    };
  });
}

/**
 * Gera 3 ofertas abstratas de mercado (zero elenco individual).
 */
export function buildMarketOffers(club, upgrades = null, windowIndex = 0) {
  const div = club ? club.div : 3;
  const eco = getDivEconomy(div);
  const scoutLvl = Math.max(1, Number(upgrades?.scout) || 1);
  const scoutMult = 1 + (scoutLvl - 1) * CAREER_CONFIG.scoutSaleBonusPerLevel;

  const saleValue = Math.max(180, Math.round((1650 * eco.marketScale * scoutMult) / 10) * 10);
  const releaseCost = Math.max(60, Math.round((460 * eco.marketScale) / 10) * 10);
  const reinforceCost = Math.max(160, Math.round((1350 * eco.marketScale) / 10) * 10);

  return [
    {
      id: `sell_promise_${windowIndex}`,
      kind: 'sell_promise',
      title: 'Venda de Promessa da Base',
      desc: 'Clube do exterior faz proposta por uma joia do elenco. Injeta caixa forte, mas reduz o rendimento por 6 jogos (-1,3 força).',
      cashDelta: saleValue,
      moraleDelta: -1,
      trustDelta: 2,
      effect: {
        id: 'sale_impact',
        label: 'Saída de Promessa',
        kind: 'market',
        strDelta: -1.3,
        roundsLeft: 6
      },
      used: false
    },
    {
      id: `release_bad_apple_${windowIndex}`,
      kind: 'release_bad_apple',
      title: 'Rescindir com "Laranja Podre"',
      desc: 'Paga rescisão para encerrar contrato de atleta problemático fora dos planos. Eleva a Moral (+3) e alivia o vestiário.',
      cashDelta: -releaseCost,
      moraleDelta: 3,
      trustDelta: 2,
      effect: null,
      used: false
    },
    {
      id: `spot_reinforce_${windowIndex}`,
      kind: 'spot_reinforce',
      title: 'Reforço Pontual de Experiência',
      desc: 'Contratação cirúrgica para encorpar o grupo até a próxima janela (+1,2 força por 8 jogos e +1 Moral).',
      cashDelta: -reinforceCost,
      moraleDelta: 1,
      trustDelta: 3,
      effect: {
        id: 'spot_reinforce',
        label: 'Reforço em Campo',
        kind: 'boost',
        strDelta: 1.2,
        roundsLeft: 8
      },
      used: false
    }
  ];
}

/** Modo Só Futebol: a carreira inteira fica parada, sem efeito em campo, até o jogador voltar ao modo completo. */
export function isPureMode(state) {
  return Boolean(state?.pureMode);
}

/** Passa um campeonato para o modo Só Futebol ou para o Completo. O que estava na carreira fica guardado como está. */
export function setPureMode(state, isPure) {
  state.pureMode = isPure;
  skipWeeksWithoutGames(state);
}

/** No modo Só Futebol, as semanas sem jogo passam sozinhas: elas só têm assuntos da carreira. */
export function skipWeeksWithoutGames(state) {
  if (!isPureMode(state) || state.followedClubId === null) return;
  while (state.dateIndex < state.calendar.length && !isMatchDate(state.calendar[state.dateIndex])) executeCurrentDate(state);
}

export function createInitialCareerState(state, clubId = null, prevManagerStats = null, firingEnabled = true) {
  const targetClubId = clubId !== null && clubId !== undefined ? clubId : state?.followedClubId ?? null;
  const club = targetClubId !== null && state ? getClubById(state, targetClubId) : null;
  const div = club ? club.div : 0;
  const eco = getDivEconomy(div);
  const year = state?.year || 2026;
  const upgrades = { ct: 1, dm: 1, stadium: 1, scout: 1 };

  const career = {
    firingEnabled: Boolean(firingEnabled),
    clubId: club ? club.id : null,
    seasonsAtClub: 1,
    boardTrust: CAREER_CONFIG.initialTrust,
    morale: 0,
    expectation: club ? computeSeasonExpectation(state, club.id) : { key: 'mid', label: 'Meio de Tabela', targetPos: 12, div: 0 },
    goals: club ? buildSeasonGoals(state, club) : [],
    yearRequest: null,
    cash: eco.startingCash,
    sponsor: null,
    sponsorOffers: buildSponsorOffers(div, year),
    upgrades,
    cards: ['palestra_fogo'],
    activeMatchCard: null,
    cardChoice: null,
    activeEffects: [],
    pendingEvent: null,
    storyPlan: null,
    story: null,
    storyLog: [],
    pendingHearing: null,
    firedState: null,
    ultimatum: null,
    triggeredMilestones: [],
    hearingCooldown: 0,
    transferCooldown: 0,
    marketOffers: buildMarketOffers(club, upgrades, 0),
    ledger: [],
    cashBook: createCashBook(),
    lastYearCash: null,
    ticketPrice: 'normal',
    lastCrowd: null,
    lastNews: null,
    managerStats: prevManagerStats
      ? {
          clubsManaged: Number(prevManagerStats.clubsManaged) || 1,
          matches: Number(prevManagerStats.matches) || 0,
          wins: Number(prevManagerStats.wins) || 0,
          draws: Number(prevManagerStats.draws) || 0,
          losses: Number(prevManagerStats.losses) || 0,
          titles: Number(prevManagerStats.titles) || 0,
          firings: Number(prevManagerStats.firings) || 0,
          wallet: Number(prevManagerStats.wallet) || 0,
          gearLevel: Number(prevManagerStats.gearLevel) || FIRST_TV_LEVEL,
          gearChoice: Number.isInteger(prevManagerStats.gearChoice) ? prevManagerStats.gearChoice : null
        }
      : {
          clubsManaged: club ? 1 : 0,
          matches: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          titles: 0,
          firings: 0,
          wallet: 0,
          gearLevel: FIRST_TV_LEVEL,
          gearChoice: null
        }
  };

  if (club) {
    addLedgerEntry(career, `Caixa inicial (${DIVISIONS_CONFIG[div]?.name || 'Liga'})`, eco.startingCash, year);
  }

  return career;
}

export function normalizeCareerState(state, rawCareer) {
  const clubId = state?.followedClubId ?? null;
  if (!rawCareer || typeof rawCareer !== 'object') {
    return createInitialCareerState(state, clubId, null, true);
  }

  const base = createInitialCareerState(
    state,
    rawCareer.clubId !== undefined ? rawCareer.clubId : clubId,
    rawCareer.managerStats || null,
    rawCareer.firingEnabled !== undefined ? Boolean(rawCareer.firingEnabled) : true
  );

  const merged = {
    ...base,
    ...rawCareer,
    firingEnabled: rawCareer.firingEnabled !== undefined ? Boolean(rawCareer.firingEnabled) : true,
    managerStats: base.managerStats,
    boardTrust: clamp(Number.isFinite(Number(rawCareer.boardTrust)) ? Math.round(Number(rawCareer.boardTrust)) : base.boardTrust, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust),
    morale: clamp(Number.isFinite(Number(rawCareer.morale)) ? Math.round(Number(rawCareer.morale)) : base.morale, CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale),
    cash: Number.isFinite(Number(rawCareer.cash)) ? Math.round(Number(rawCareer.cash)) : base.cash,
    upgrades: {
      ct: clamp(Number(rawCareer.upgrades?.ct) || 1, 1, 4),
      dm: clamp(Number(rawCareer.upgrades?.dm) || 1, 1, 4),
      stadium: clamp(Number(rawCareer.upgrades?.stadium) || 1, 1, 4),
      scout: clamp(Number(rawCareer.upgrades?.scout) || 1, 1, 4)
    },
    cards: Array.isArray(rawCareer.cards)
      ? rawCareer.cards.filter(id => Boolean(CAREER_CONFIG.cardsCatalog[id])).slice(0, CAREER_CONFIG.maxCardsInHand)
      : base.cards,
    activeMatchCard: rawCareer.activeMatchCard && CAREER_CONFIG.cardsCatalog[rawCareer.activeMatchCard]
      ? rawCareer.activeMatchCard
      : null,
    cardChoice: Array.isArray(rawCareer.cardChoice) && rawCareer.cardChoice.every(id => Boolean(CAREER_CONFIG.cardsCatalog[id]))
      ? rawCareer.cardChoice
      : null,
    activeEffects: Array.isArray(rawCareer.activeEffects) ? rawCareer.activeEffects.slice(0, 6) : [],
    storyLog: Array.isArray(rawCareer.storyLog) ? rawCareer.storyLog.filter(entry => typeof entry === 'string') : [],
    triggeredMilestones: Array.isArray(rawCareer.triggeredMilestones) ? rawCareer.triggeredMilestones.slice(0, 6) : [],
    marketOffers: Array.isArray(rawCareer.marketOffers) && rawCareer.marketOffers.length > 0
      ? rawCareer.marketOffers.slice(0, 3)
      : base.marketOffers,
    sponsorOffers: Array.isArray(rawCareer.sponsorOffers) && rawCareer.sponsorOffers.length > 0
      ? rawCareer.sponsorOffers.slice(0, 3)
      : base.sponsorOffers,
    ticketPrice: CAREER_CONFIG.ticketPrices[rawCareer.ticketPrice] ? rawCareer.ticketPrice : 'normal',
    cashBook: Array.isArray(rawCareer.cashBook) && rawCareer.cashBook.length === 12 ? rawCareer.cashBook : createCashBook(),
    ledger: Array.isArray(rawCareer.ledger) ? rawCareer.ledger.slice(0, CAREER_CONFIG.maxLedgerEntries) : base.ledger
  };

  if (clubId !== null && merged.clubId !== clubId) {
    return resetCareerForClub(state, clubId, { keepManagerStats: true, incrementClubCount: false });
  }

  return merged;
}

export function compactCareerForStorage(career) {
  if (!career || typeof career !== 'object') return career;
  if (Array.isArray(career.ledger) && career.ledger.length > CAREER_CONFIG.maxLedgerEntries) {
    career.ledger.length = CAREER_CONFIG.maxLedgerEntries;
  }
  if (Array.isArray(career.cards) && career.cards.length > CAREER_CONFIG.maxCardsInHand) {
    career.cards.length = CAREER_CONFIG.maxCardsInHand;
  }
  if (Array.isArray(career.activeEffects) && career.activeEffects.length > 6) {
    career.activeEffects.length = 6;
  }
  return career;
}

export function ensureCareerState(state) {
  if (!state) return null;
  if (!state.career || typeof state.career !== 'object') {
    state.career = createInitialCareerState(state, state.followedClubId, null, true);
  } else if (state.followedClubId !== null && state.career.clubId !== state.followedClubId) {
    state.career = resetCareerForClub(state, state.followedClubId, { keepManagerStats: true, incrementClubCount: true });
  }
  return state.career;
}

export function resetCareerForClub(state, clubId, options = {}) {
  const prev = state?.career;
  const firingEnabled = prev && prev.firingEnabled !== undefined ? Boolean(prev.firingEnabled) : true;
  const stats = options.keepManagerStats && prev?.managerStats
    ? {
        ...prev.managerStats,
        clubsManaged: (prev.managerStats.clubsManaged || 0) + (options.incrementClubCount ? 1 : 0)
      }
    : null;

  const fresh = createInitialCareerState(state, clubId, stats, firingEnabled);
  // As histórias já vistas acompanham o técnico, para não se repetirem no clube novo
  fresh.storyLog = prev?.storyLog || [];
  if (state) {
    state.career = fresh;
  }
  return fresh;
}

/* ==========================================================================
   MODIFICADORES COMBINADOS PARA O MOTOR DE SIMULAÇÃO (TETO RÍGIDO ±4,5)
   ========================================================================== */
export function getCareerMatchModifiers(state, clubId) {
  if (!state || !state.career || state.followedClubId === null || isPureMode(state)) return null;
  if (clubId !== state.followedClubId || state.career.clubId !== clubId) return null;

  const career = state.career;
  const upgrades = career.upgrades || { ct: 1, dm: 1, stadium: 1, scout: 1 };

  let strDelta = 0;
  strDelta += (career.morale || 0) * CAREER_CONFIG.moraleStrFactor;
  strDelta += Math.max(0, (upgrades.ct || 1) - 1) * CAREER_CONFIG.ctStrPerLevel;

  let vetoedTactic = null;
  const ctMitigation = upgrades.ct >= 3 ? 0.75 : 1.0;

  for (const eff of (career.activeEffects || [])) {
    if (Number.isFinite(Number(eff.strDelta))) {
      let val = Number(eff.strDelta);
      if (eff.kind === 'injury' && val < 0) {
        val *= ctMitigation;
      }
      strDelta += val;
    }
    if (eff.vetoedTactic && eff.vetoedTactic !== 'equilibrado' && TACTICS_CONFIG[eff.vetoedTactic] && !vetoedTactic) {
      vetoedTactic = eff.vetoedTactic;
    }
  }

  let atkMult = 1.0;
  let oppAtkMult = 1.0;
  let fatigueMult = Math.max(0.5, 1 - Math.max(0, (upgrades.dm || 1) - 1) * CAREER_CONFIG.dmFatigueReductionPerLevel);
  let redCardMult = 1.0;
  let activeCard = null;

  if (career.activeMatchCard && CAREER_CONFIG.cardsCatalog[career.activeMatchCard]) {
    const card = CAREER_CONFIG.cardsCatalog[career.activeMatchCard];
    if (card.kind === 'match') {
      activeCard = card;
      strDelta += card.strBonus || 0;
      atkMult *= card.atkMult || 1.0;
      oppAtkMult *= card.oppAtkMult || 1.0;
      fatigueMult *= card.fatigueMult || 1.0;
      redCardMult *= card.redCardMult || 1.0;
    }
  }

  strDelta = clamp(Number(strDelta.toFixed(2)), -CAREER_CONFIG.maxCombinedStrMod, CAREER_CONFIG.maxCombinedStrMod);

  return {
    clubId,
    strDelta,
    atkMult,
    oppAtkMult,
    fatigueMult: clamp(Number(fatigueMult.toFixed(2)), 0.45, 1.15),
    redCardMult,
    vetoedTactic,
    activeCardId: activeCard ? activeCard.id : null,
    activeCardName: activeCard ? activeCard.name : null
  };
}

/* ==========================================================================
   CARTAS, PATROCÍNIO, UPGRADES E MERCADO ABSTRATO
   ========================================================================== */
export function addCardToHand(career, cardId) {
  if (!career || !CAREER_CONFIG.cardsCatalog[cardId]) return { ok: false, reason: 'Carta inválida.' };
  if (!Array.isArray(career.cards)) career.cards = [];
  if (career.cards.length >= CAREER_CONFIG.maxCardsInHand) {
    return { ok: false, reason: `Mão cheia (máx. ${CAREER_CONFIG.maxCardsInHand} cartas).` };
  }
  career.cards.push(cardId);
  return { ok: true, card: CAREER_CONFIG.cardsCatalog[cardId] };
}

export function drawRandomCardId(preferMatch = false) {
  const pool = preferMatch
    ? ['bicho_vestiario', 'treino_fechado', 'bastidores']
    : Object.keys(CAREER_CONFIG.cardsCatalog);
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Cartas ligadas à demissão não servem para nada no Modo Livre. */
function isCardUseful(career, card) {
  return career.firingEnabled || !card.needsFiring;
}

/**
 * Por que a carta não pode ser usada agora: { text, short }, ou null se pode.
 * `onlyIn` limita a carta ao próximo jogo de Copa ou Supercopa ('cup') ou em casa ('home').
 */
export function getCardBlockReason(state, card) {
  const career = ensureCareerState(state);
  if (card.kind === 'match' && career.activeMatchCard) {
    return { text: 'Já existe uma carta armada para a próxima partida.', short: 'Já há carta armada' };
  }
  if (card.onlyIn) {
    const next = getClubSeasonGames(state, career.clubId).find(g => g.match && !g.match.played);
    if (card.onlyIn === 'cup' && (!next || next.kind === 'league')) {
      return { text: `"${card.name}" só pode ser usada quando o próximo jogo for da Copa ou da Supercopa.`, short: 'Só em jogo de Copa' };
    }
    if (card.onlyIn === 'home' && (!next || next.match.isNeutral || next.match.homeId !== career.clubId)) {
      return { text: `"${card.name}" só pode ser usada quando o próximo jogo for em casa.`, short: 'Só em jogo em casa' };
    }
  }
  if (card.id === 'adiar_reuniao') {
    if (!isCardUseful(career, card)) return { text: 'No Modo Livre não há audiência para adiar.', short: 'Sem efeito no Modo Livre' };
    if (career.pendingHearing || career.ultimatum) {
      return { text: 'Tarde demais: a Diretoria já marcou posição, e a reunião não pode mais ser adiada.', short: 'Tarde demais' };
    }
  }
  return null;
}

/** Oferece 3 cartas diferentes para o jogador ficar com uma. */
function offerCardChoice(state, options) {
  const { career } = state;
  const pool = Object.values(CAREER_CONFIG.cardsCatalog).filter(card => isCardUseful(career, card)).map(card => card.id);
  career.cardChoice = [];
  while (career.cardChoice.length < CAREER_CONFIG.cardChoiceSize) {
    career.cardChoice.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  if (options.autoResolve) autoResolveCardChoice(state);
}

/** Fica com uma das cartas oferecidas; com `cardId` nulo, dispensa todas. */
export function resolveCardChoice(state, cardId) {
  const career = ensureCareerState(state);
  if (!career?.cardChoice) return { ok: false, error: 'Nenhuma escolha de carta pendente.' };
  if (cardId === null) {
    career.cardChoice = null;
    return { ok: true, card: null };
  }
  if (!career.cardChoice.includes(cardId)) return { ok: false, error: 'Esta carta não foi oferecida.' };
  const res = addCardToHand(career, cardId);
  if (!res.ok) return { ok: false, error: `${res.reason} Use uma carta na Diretoria ou dispense a oferta.` };
  career.cardChoice = null;
  return { ok: true, card: res.card };
}

/** Nas simulações em lote: fica com a primeira carta, se houver lugar na mão. */
export function autoResolveCardChoice(state) {
  const { career } = state;
  if (!career?.cardChoice) return;
  if (!resolveCardChoice(state, career.cardChoice[0]).ok) resolveCardChoice(state, null);
}

export function useOrArmCard(state, handIndex) {
  const career = ensureCareerState(state);
  if (!career || !Array.isArray(career.cards)) return { ok: false, error: 'Sem cartas disponíveis.' };
  const idx = Number(handIndex);
  if (idx < 0 || idx >= career.cards.length) return { ok: false, error: 'Carta não encontrada.' };

  const cardId = career.cards[idx];
  const card = CAREER_CONFIG.cardsCatalog[cardId];
  if (!card) return { ok: false, error: 'Carta inválida.' };

  const blocked = getCardBlockReason(state, card);
  if (blocked) return { ok: false, error: blocked.text };

  if (card.kind === 'match') {
    career.cards.splice(idx, 1);
    career.activeMatchCard = cardId;
    return { ok: true, mode: 'armed', message: `Carta "${card.name}" armada para o próximo jogo!` };
  }

  // Cartas de uso imediato
  career.cards.splice(idx, 1);
  if (cardId === 'palestra_fogo') {
    career.morale = clamp(career.morale + 3, CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
    return { ok: true, mode: 'instant', message: 'Palestra no vestiário! Moral do Grupo +3.' };
  }
  if (cardId === 'dm_relampago') {
    const negIdx = (career.activeEffects || []).findIndex(e => (e.strDelta || 0) < 0 || Boolean(e.vetoedTactic));
    if (negIdx >= 0) {
      const removed = career.activeEffects.splice(negIdx, 1)[0];
      return { ok: true, mode: 'instant', message: `DM Relâmpago resolveu "${removed.label}"!` };
    }
    career.morale = clamp(career.morale + 2, CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
    return { ok: true, mode: 'instant', message: 'Elenco sem baixas! DM Relâmpago rendeu +2 Moral.' };
  }
  if (cardId === 'blindagem_politica') {
    career.boardTrust = clamp(career.boardTrust + 10, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
    return { ok: true, mode: 'instant', message: 'Blindagem Política aplicada! Confiança da Diretoria +10.' };
  }
  if (cardId === 'adiar_reuniao') {
    // O prazo cai antes de cada checagem: +1 para proteger as semanas inteiras
    career.hearingCooldown = Math.max(career.hearingCooldown, card.protectedWeeks + 1);
    return { ok: true, mode: 'instant', message: `Reunião adiada! Nenhuma audiência nas próximas ${card.protectedWeeks} semanas com jogo.` };
  }

  return { ok: false, error: 'Ação de carta desconhecida.' };
}

export function chooseSponsor(state, sponsorId) {
  const career = ensureCareerState(state);
  if (!career) return { ok: false, error: 'Carreira indisponível.' };
  if (career.sponsor) return { ok: false, error: 'Patrocínio máster já assinado nesta temporada.' };

  const offer = (career.sponsorOffers || []).find(o => o.id === sponsorId);
  if (!offer) return { ok: false, error: 'Proposta de patrocínio não encontrada.' };

  career.sponsor = { ...offer };
  const signBonus = offer.perRound * 2;
  moveCash(state, 'sponsor', signBonus, `Luvas: ${offer.name}`);
  career.lastNews = {
    type: 'sponsor',
    title: `${getClubById(state, career.clubId)?.name || 'Clube'} fecha patrocínio com ${offer.name}`,
    detail: `Acordo ${offer.tierLabel} garante ${formatCash(offer.perRound)} por rodada.`
  };
  return { ok: true, sponsor: career.sponsor, signBonus };
}

export function buyCareerUpgrade(state, upgradeId) {
  const career = ensureCareerState(state);
  const club = getClubById(state, career?.clubId);
  const cfg = CAREER_CONFIG.upgrades[upgradeId];
  if (!career || !club || !cfg) return { ok: false, error: 'Upgrade inválido.' };

  const curLevel = career.upgrades[upgradeId] || 1;
  if (curLevel >= cfg.maxLevel) return { ok: false, error: `${cfg.shortName} já está no nível máximo.` };

  const cost = getUpgradeCost(upgradeId, curLevel, club.div);
  if (career.cash < cost) {
    return { ok: false, error: `Caixa insuficiente (${formatCash(cost)} necessários).` };
  }

  career.upgrades[upgradeId] = curLevel + 1;
  career.boardTrust = clamp(career.boardTrust + 2, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
  moveCash(state, 'works', -cost, `Upgrade ${cfg.shortName} Nv.${curLevel + 1}`);

  return {
    ok: true,
    upgradeId,
    newLevel: curLevel + 1,
    cost,
    message: `${cfg.name} evoluído para o Nível ${curLevel + 1}!`
  };
}

export function executeMarketOffer(state, offerId) {
  const career = ensureCareerState(state);
  const club = getClubById(state, career?.clubId);
  if (!career || !club) return { ok: false, error: 'Carreira indisponível.' };

  const offer = (career.marketOffers || []).find(o => o.id === offerId);
  if (!offer || offer.used) return { ok: false, error: 'Negociação indisponível nesta janela.' };

  if (offer.cashDelta < 0 && career.cash < Math.abs(offer.cashDelta)) {
    return { ok: false, error: `Caixa insuficiente (${formatCash(Math.abs(offer.cashDelta))} necessários).` };
  }

  offer.used = true;
  career.morale = clamp(career.morale + (offer.moraleDelta || 0), CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
  career.boardTrust = clamp(career.boardTrust + (offer.trustDelta || 0), CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);

  if (offer.effect) {
    career.activeEffects = (career.activeEffects || []).filter(e => e.id !== offer.effect.id);
    career.activeEffects.push({ ...offer.effect });
  }

  moveCash(state, offer.cashDelta > 0 ? 'sale' : 'signing', offer.cashDelta, offer.title);

  if (offer.kind === 'sell_promise') {
    career.lastNews = {
      type: 'market_sale',
      title: `${club.name} vende promessa por ${formatCash(offer.cashDelta)}!`,
      detail: 'Caixa respira aliviado, mas comissão técnica terá de compensar a perda em campo.'
    };
  } else if (offer.kind === 'release_bad_apple') {
    career.lastNews = {
      type: 'market_release',
      title: `Limpeza no vestiário do ${club.name}`,
      detail: 'Diretoria banca rescisão de atleta problemático e clima interno dispara.'
    };
  } else {
    career.lastNews = {
      type: 'market_buy',
      title: `${club.name} investe ${formatCash(Math.abs(offer.cashDelta))} em reforço pontual`,
      detail: 'Clube busca salto imediato de rendimento na reta atual da temporada.'
    };
  }

  return { ok: true, offer };
}

/* ==========================================================================
   DISPARO E RESOLUÇÃO DE EVENTOS (HISTÓRIAS EM js/career-events.js)
   ========================================================================== */
/** Como o clube terminou o ano: champion, promoted, relegated ou ordinary. */
function getSeasonSituation(state, club) {
  const { promoteCount, relegateCount } = getDivisionsConfig(state)[club.div];
  const sorted = getSortedStandings(state.leagues[club.div], state.clubs);
  const pos = sorted.findIndex(r => r.clubId === club.id) + 1;
  if (pos === 1 || state.cup.championId === club.id || state.supercup.winnerId === club.id) return 'champion';
  if (pos <= promoteCount) return 'promoted';
  if (pos > sorted.length - relegateCount) return 'relegated';
  return 'ordinary';
}

export function triggerMilestoneEvent(state, milestoneKey, options = {}) {
  const career = ensureCareerState(state);
  const club = getClubById(state, career?.clubId);
  if (!career || !club || isPureMode(state)) return null;
  if (career.pendingEvent || career.pendingHearing || career.firedState) return null;
  if ((career.triggeredMilestones || []).includes(milestoneKey)) return null;

  const pool = milestoneKey === 'gala'
    ? getGalaSpeeches(club, getSeasonSituation(state, club))
    : getMilestoneStories(milestoneKey, club, getDivEconomy(club.div), formatCash);
  if (!Array.isArray(pool) || pool.length === 0) return null;

  const pickedId = pickFreshStory(career, pool.map(ev => ev.id));
  career.triggeredMilestones.push(milestoneKey);
  if (pool.length > 1) logStory(career, pickedId);
  return presentEvent(state, pool.find(ev => ev.id === pickedId), options);
}

/** A opção que o jogo escolhe sozinho nas simulações em lote: a primeira que não custa dinheiro. */
export function getNeutralOption(event) {
  return event.options.find(o => (o.cashDelta || 0) >= 0) || event.options[0];
}

/** Deixa a decisão para o jogador ou, em simulações em lote, resolve na hora sem bloquear a tela. */
function presentEvent(state, event, options) {
  const { career } = state;
  const eventPayload = {
    ...event,
    year: state.year,
    options: event.options.map(o => ({ ...o, effect: o.effect ? { ...o.effect } : null }))
  };

  if (options.autoResolve) {
    applyEventOptionToCareer(state, eventPayload, getNeutralOption(eventPayload));
    return null;
  }

  career.pendingEvent = eventPayload;
  return eventPayload;
}

/** Capítulo de novela ou surpresa da semana que chega (regras em js/story-planner.js). */
function triggerWeeklyStory(state, options) {
  const { career } = state;
  if (career.pendingEvent || career.pendingHearing || career.firedState) return;
  const club = getClubById(state, career.clubId);
  const event = openStoryForWeek(state, club, getDivEconomy(club.div), formatCash);
  if (event) presentEvent(state, event, options);
}

/** Painel Dev: tira a decisão pendente sem aplicar nada; a novela dela acaba junto. */
export function discardPendingEvent(career) {
  if (career.pendingEvent?.storyKind === 'novela') career.story = null;
  career.pendingEvent = null;
}

/** Painel Dev: abre uma novela ou surpresa agora. */
export function triggerStoryNow(state, storyId) {
  discardPendingEvent(state.career);
  const club = getClubById(state, state.career.clubId);
  return presentEvent(state, forceStory(state, storyId, club, getDivEconomy(club.div), formatCash), {});
}

/** Painel Dev: abre agora o próximo capítulo da novela em andamento, ou null se não houver. */
export function triggerNextChapter(state, isGoodRun) {
  const { pendingEvent } = state.career;
  if (pendingEvent) resolveCareerEventChoice(state, getNeutralOption(pendingEvent).id);
  const club = getClubById(state, state.career.clubId);
  const event = forceNextChapter(state, isGoodRun, club, getDivEconomy(club.div), formatCash);
  return event && presentEvent(state, event, {});
}

/**
 * Quanto falta no caixa para esta opção, ou 0 se dá para pagar.
 * O final de uma novela, que tem uma opção só, nunca fica travado.
 */
export function getMissingCash(career, event, opt) {
  if (event.options.length === 1 || !(opt.cashDelta < 0)) return 0;
  return Math.max(0, -opt.cashDelta - Math.max(0, career.cash));
}

function applyEventOptionToCareer(state, eventObj, opt) {
  const career = state.career;
  if (!career || !opt) return { ok: false };

  const cashDelta = Number(opt.cashDelta) || 0;
  moveCash(state, cashDelta > 0 ? 'gain' : 'loss', cashDelta, eventObj.title);

  career.morale = clamp(career.morale + (Number(opt.moraleDelta) || 0), CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
  career.boardTrust = clamp(career.boardTrust + (Number(opt.trustDelta) || 0), CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);

  if (opt.effect) {
    career.activeEffects = (career.activeEffects || []).filter(e => e.id !== opt.effect.id);
    career.activeEffects.push({ ...opt.effect });
  }

  let cardNote = '';
  if (opt.grantCard) {
    const res = addCardToHand(career, opt.grantCard);
    if (res.ok) {
      cardNote = ` + Carta "${res.card.name}"`;
    } else if (career.upgrades?.scout >= 3) {
      career.morale = clamp(career.morale + 1, CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
      cardNote = ' (mão cheia → +1 Moral)';
    } else {
      cardNote = ' (mão cheia: a carta ficou para trás)';
    }
  } else if (!eventObj.storyKind && (career.upgrades?.scout || 1) >= 3 && Math.random() < 0.30 && career.cards.length < CAREER_CONFIG.maxCardsInHand) {
    const bonusCardId = drawRandomCardId(true);
    const res = addCardToHand(career, bonusCardId);
    if (res.ok) cardNote = ` + Bônus Base/Scout: "${res.card.name}"`;
  }

  const isStoryEnd = eventObj.options.length === 1;
  career.lastNews = {
    type: 'event',
    title: isStoryEnd ? eventObj.title : `${eventObj.title}: decisão tomada no ${getClubById(state, career.clubId)?.name || 'clube'}`,
    detail: isStoryEnd ? eventObj.summary : `${opt.label}${cardNote}`
  };
  recordStoryPick(career, eventObj, opt.id);

  return { ok: true, cardNote };
}

export function resolveCareerEventChoice(state, optionId) {
  const career = ensureCareerState(state);
  if (!career || !career.pendingEvent) return { ok: false, error: 'Nenhum evento pendente.' };

  const ev = career.pendingEvent;
  const opt = ev.options.find(o => o.id === optionId);
  if (!opt) return { ok: false, error: 'Opção inválida.' };
  const missingCash = getMissingCash(career, ev, opt);
  if (missingCash > 0) return { ok: false, error: `Faltam ${formatCash(missingCash)} no caixa para esta opção.` };

  const res = applyEventOptionToCareer(state, ev, opt);
  career.pendingEvent = null;

  return {
    ok: true,
    eventTitle: ev.title,
    isStoryEnd: ev.options.length === 1,
    chosenLabel: opt.label,
    cardNote: res.cardNote || ''
  };
}

export function checkPreseasonEventIfNeeded(state, options = {}) {
  const career = ensureCareerState(state);
  if (!career || career.clubId === null) return null;
  if (state.dateIndex === 0 && !state.needsClubSelection) {
    return triggerMilestoneEvent(state, 'preseason', options);
  }
  return null;
}

/* ==========================================================================
   AUDIÊNCIA DE DEMISSÃO (NÃO DETERMINÍSTICA) & PROPOSTAS PÓS-DEMISSÃO
   ========================================================================== */
export function buildBoardHearing(state, reason) {
  const career = state.career;
  const club = getClubById(state, career.clubId);
  const hasShieldCard = (career.cards || []).includes('blindagem_politica');
  const cashHealthy = career.cash >= 0;

  return {
    year: state.year,
    clubId: career.clubId,
    clubName: club ? club.name : 'Clube',
    trustAtHearing: career.boardTrust,
    reason: reason || 'A campanha está muito abaixo do esperado e conselheiros pedem sua cabeça.',
    options: [
      {
        id: 'promise_results',
        label: 'Assumir pacto de resultados (ultimato de 5 jogos)',
        hint: 'Promete reação imediata em campo. Se convencer, ganha sobrevida sob pressão de meta curta.',
        baseChance: clamp(0.46 + (career.morale + 10) * 0.016 + (career.seasonsAtClub > 1 ? 0.08 : 0), 0.28, 0.80)
      },
      {
        id: 'defend_project',
        label: 'Defender saúde financeira e estrutura do projeto',
        hint: cashHealthy
          ? 'Contas no azul fortalecem muito seu argumento perante o conselho.'
          : 'Atenção: com o caixa no vermelho, esse argumento tem pouca força.',
        baseChance: clamp((cashHealthy ? 0.56 : 0.24) + ((career.upgrades.ct + career.upgrades.stadium - 2) * 0.05), 0.18, 0.82)
      },
      {
        id: 'political_card',
        label: hasShieldCard
          ? 'Usar Carta "Blindagem Política" nos bastidores'
          : 'Aceitar corte emergencial de verba para acalmar o conselho',
        hint: hasShieldCard
          ? 'Consome sua carta de Blindagem Política — altíssima chance de virar a votação!'
          : 'Cede caixa para ganhar tempo político; chance intermediária.',
        usesShieldCard: hasShieldCard,
        baseChance: hasShieldCard ? 0.88 : (career.cash >= 250 ? 0.52 : 0.30)
      }
    ]
  };
}

export function generateJobOffersAfterFiring(state, firedClubId) {
  const firedClub = getClubById(state, firedClubId);
  const firedDiv = firedClub ? firedClub.div : 0;
  const candidates = state.clubs.filter(c => c.id !== firedClubId);
  const byDiv = [0, 1, 2, 3].map(d =>
    candidates.filter(c => c.div === d).sort((a, b) => a.str - b.str)
  );

  const picked = [];
  const usedIds = new Set();

  const pickFromPool = (pool, tag) => {
    const avail = pool.filter(c => !usedIds.has(c.id));
    if (avail.length === 0) return;
    const choice = avail[Math.floor(Math.random() * Math.min(avail.length, 6))];
    usedIds.add(choice.id);
    picked.push({
      clubId: choice.id,
      name: choice.name,
      abbr: choice.abbr,
      div: choice.div,
      str: choice.str,
      pitch: tag
    });
  };

  // 1) Clube pressionado da mesma divisão (ou 1 abaixo se Série A)
  const sameDivPool = byDiv[firedDiv] || [];
  pickFromPool(sameDivPool.slice(0, 8), 'Projeto de recuperação imediata');

  // 2) Clube de uma divisão abaixo (ou da Série D)
  const lowerDiv = Math.min(3, firedDiv + 1);
  pickFromPool(byDiv[lowerDiv].slice(-10), 'Favorito buscando acesso');

  // 3) Clube alternativo (Série C ou D para reconstrução)
  const altDiv = firedDiv >= 2 ? Math.max(1, firedDiv - 1) : Math.min(3, firedDiv + 2);
  pickFromPool(byDiv[altDiv] || candidates, 'Reconstrução com autonomia');

  while (picked.length < 3) {
    const fallback = candidates.find(c => !usedIds.has(c.id));
    if (!fallback) break;
    usedIds.add(fallback.id);
    picked.push({
      clubId: fallback.id,
      name: fallback.name,
      abbr: fallback.abbr,
      div: fallback.div,
      str: fallback.str,
      pitch: 'Nova oportunidade na carreira'
    });
  }

  return picked;
}

export function resolveHearingChoice(state, optionId) {
  const career = ensureCareerState(state);
  if (!career || !career.pendingHearing) return { ok: false, error: 'Nenhuma audiência pendente.' };

  const hearing = career.pendingHearing;
  const opt = hearing.options.find(o => o.id === optionId);
  if (!opt) return { ok: false, error: 'Argumento inválido.' };

  let chance = Number(opt.baseChance) || 0.45;

  if (opt.id === 'political_card') {
    if (opt.usesShieldCard) {
      const cardIdx = career.cards.indexOf('blindagem_politica');
      if (cardIdx >= 0) career.cards.splice(cardIdx, 1);
    } else if (career.cash >= 250) {
      const cut = Math.min(career.cash, Math.max(150, Math.round(career.cash * 0.20)));
      moveCash(state, 'loss', -cut, 'Acordo emergencial c/ Conselho');
    }
  }

  const survived = Math.random() < chance;
  career.pendingHearing = null;

  if (survived) {
    career.boardTrust = Math.max(32, career.boardTrust + 16);
    career.hearingCooldown = 6;
    if (opt.id === 'promise_results') {
      career.ultimatum = {
        gamesLeft: 5,
        pointsNeeded: 7,
        pointsEarned: 0
      };
    }
    career.lastNews = {
      type: 'hearing_survived',
      title: `Técnico resiste no cargo no ${hearing.clubName}!`,
      detail: opt.id === 'promise_results'
        ? 'Diretoria aceita pacto sob ultimato: precisa somar 7 pontos nos próximos 5 jogos.'
        : 'Após reunião tensa, diretoria banca permanência da comissão técnica.'
    };
    return {
      ok: true,
      survived: true,
      chancePct: Math.round(chance * 100),
      message: opt.id === 'promise_results'
        ? 'Você convenceu a diretoria! Ultimato ativo: faça 7 pontos nos próximos 5 jogos.'
        : 'Você convenceu o conselho e segue no comando do clube!'
    };
  }

  // Demissão (estilo Brasfoot: 3 propostas no mesmo universo)
  career.managerStats.firings = (career.managerStats.firings || 0) + 1;
  const offers = generateJobOffersAfterFiring(state, career.clubId);
  career.firedState = {
    year: state.year,
    clubId: career.clubId,
    clubName: hearing.clubName,
    seasonsAtClub: career.seasonsAtClub,
    finalTrust: career.boardTrust,
    reason: hearing.reason,
    offers
  };
  career.lastNews = {
    type: 'fired',
    title: `DEMITIDO! ${hearing.clubName} encerra ciclo após reunião extraordinária`,
    detail: 'Comissão técnica não resistiu à pressão do conselho e já avalia novas propostas no mercado.'
  };

  return {
    ok: true,
    survived: false,
    chancePct: Math.round(chance * 100),
    firedState: career.firedState,
    message: `O conselho do ${hearing.clubName} decidiu pela sua demissão.`
  };
}

export function acceptPostFiringOffer(state, clubId) {
  const career = ensureCareerState(state);
  if (!career || !career.firedState) return { ok: false, error: 'Nenhuma proposta de demissão ativa.' };
  const offer = (career.firedState.offers || []).find(o => o.clubId === Number(clubId));
  if (!offer) return { ok: false, error: 'Proposta não encontrada.' };

  state.followedClubId = offer.clubId;
  resetCareerForClub(state, offer.clubId, { keepManagerStats: true, incrementClubCount: true });
  state.career.lastNews = {
    type: 'transfer',
    title: `Novo desafio! Técnico assume o ${offer.name}`,
    detail: 'Após deixar o antigo clube, comandante fecha acordo imediato e já prepara a estreia.'
  };
  return { ok: true, clubId: offer.clubId, clubName: offer.name };
}

/* ==========================================================================
   NEGOCIAÇÃO IMERSIVA PARA TROCAR DE CLUBE NO MEIO DO CAMPEONATO / SAVE
   ========================================================================== */
export function computeManagerReputation(state) {
  const career = ensureCareerState(state);
  const club = getClubById(state, career?.clubId);
  const trustScore = (career?.boardTrust ?? 65) * 0.55;
  const titlesScore = Math.min(25, (career?.managerStats?.titles || 0) * 8);
  const tenureScore = Math.min(12, ((career?.seasonsAtClub || 1) - 1) * 4);
  const divBonus = club ? (3 - club.div) * 4 : 0;
  return clamp(Math.round(trustScore + titlesScore + tenureScore + divBonus), 15, 99);
}

export function evaluateClubTransferEligibility(state, targetClubId) {
  const career = ensureCareerState(state);
  const currentClub = getClubById(state, state?.followedClubId);
  const targetClub = getClubById(state, Number(targetClubId));

  if (!targetClub) return { allowed: false, reason: 'Clube alvo inválido.' };
  if (!currentClub || currentClub.id === targetClub.id || state.needsClubSelection) {
    return { allowed: true, direct: true, chancePct: 100, targetClub };
  }

  if (career.pendingEvent) {
    return { allowed: false, reason: 'Resolva primeiro a decisão pendente da Diretoria antes de negociar com outro clube.' };
  }
  if (career.pendingHearing || career.firedState) {
    return { allowed: false, reason: 'Você está em processo disciplinar na Diretoria — encare a audiência antes de sair.' };
  }
  if (!career.firingEnabled) {
    return {
      allowed: true,
      direct: false,
      freeMode: true,
      chancePct: 100,
      reputation: computeManagerReputation(state),
      targetClub,
      currentClub,
      summary: 'Modo Livre ativo: negociação aprovada sem risco de vazamento.'
    };
  }
  if (career.boardTrust <= CAREER_CONFIG.transferBlockTrustThreshold) {
    return {
      allowed: false,
      reason: `Confiança em zona de crise (${career.boardTrust}/100): outros clubes recusam abrir conversa enquanto você tenta fugir de uma demissão iminente.`
    };
  }
  if ((career.transferCooldown || 0) > 0) {
    return {
      allowed: false,
      reason: `Mercado cauteloso após o último vazamento na imprensa. Aguarde mais ${career.transferCooldown} semana(s) com jogo.`
    };
  }

  const reputation = computeManagerReputation(state);
  const divJump = currentClub.div - targetClub.div; // > 0 significa subir de divisão
  const strGap = targetClub.str - currentClub.str;

  let chance = 0.78;
  if (divJump >= 2) chance = 0.22 + (reputation - 50) * 0.009;
  else if (divJump === 1) chance = 0.46 + (reputation - 50) * 0.010;
  else if (divJump === 0) chance = 0.72 + (reputation - 50) * 0.006 - Math.max(0, strGap) * 0.012;
  else chance = 0.90;

  chance = clamp(chance, 0.14, 0.96);

  return {
    allowed: true,
    direct: false,
    freeMode: false,
    chancePct: Math.round(chance * 100),
    reputation,
    divJump,
    targetClub,
    currentClub,
    summary: divJump > 0
      ? `Salto de ${divJump} divisão(ões): exigirá boa reputação. Se recusarem, o flerte vaza para a imprensa (-${CAREER_CONFIG.transferLeakTrustPenalty} Confiança).`
      : `Negociação favorável. Em caso de recusa, o vazamento custa -${CAREER_CONFIG.transferLeakTrustPenalty} Confiança na diretoria atual.`
  };
}

export function negotiateClubTransfer(state, targetClubId) {
  const check = evaluateClubTransferEligibility(state, targetClubId);
  if (!check.allowed) {
    return { ok: false, accepted: false, reason: check.reason };
  }

  if (check.direct || check.freeMode) {
    state.needsClubSelection = false;
    state.followedClubId = check.targetClub.id;
    resetCareerForClub(state, check.targetClub.id, {
      keepManagerStats: !check.direct,
      incrementClubCount: !check.direct
    });
    if (!check.direct) {
      state.career.lastNews = {
        type: 'transfer',
        title: `Dança das Cadeiras! Técnico fecha com o ${check.targetClub.name}`,
        detail: `Acordo selado no meio da temporada ${state.year} para comandar novo projeto.`
      };
    }
    return {
      ok: true,
      accepted: true,
      club: check.targetClub,
      message: `Contrato assinado! Você agora comanda o ${check.targetClub.name}.`
    };
  }

  const accepted = Math.random() < (check.chancePct / 100);
  if (accepted) {
    const oldName = check.currentClub?.name || 'antigo clube';
    state.followedClubId = check.targetClub.id;
    resetCareerForClub(state, check.targetClub.id, { keepManagerStats: true, incrementClubCount: true });
    state.career.lastNews = {
      type: 'transfer',
      title: `DANÇA DAS CADEIRAS! Técnico deixa ${oldName} e assume o ${check.targetClub.name}`,
      detail: `Diretoria do ${check.targetClub.name} apostou na reputação (${check.reputation}) do treinador.`
    };
    return {
      ok: true,
      accepted: true,
      club: check.targetClub,
      chancePct: check.chancePct,
      message: `Proposta aceita! Você deixou o ${oldName} e assumiu o ${check.targetClub.name}.`
    };
  }

  // Recusada -> Vazamento na imprensa
  const career = state.career;
  career.boardTrust = clamp(career.boardTrust - CAREER_CONFIG.transferLeakTrustPenalty, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
  career.morale = clamp(career.morale - 1, CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
  career.transferCooldown = CAREER_CONFIG.transferCooldownDates;
  career.lastNews = {
    type: 'transfer_leak',
    title: `VAZOU! Conversa com o ${check.targetClub.name} irrita diretoria do ${check.currentClub.name}`,
    detail: `Proposta foi recusada e a imprensa noticiou o flerte (-${CAREER_CONFIG.transferLeakTrustPenalty} Confiança).`
  };

  return {
    ok: true,
    accepted: false,
    club: check.targetClub,
    chancePct: check.chancePct,
    message: `O ${check.targetClub.name} recusou a proposta e o flerte vazou no Jogada! (-${CAREER_CONFIG.transferLeakTrustPenalty} Confiança).`
  };
}

/* ==========================================================================
   PROCESSAMENTO POR DATA & VIRADA DE TEMPORADA
   ========================================================================== */
function findFollowedResultInDate(state, dateResult, clubId) {
  if (!dateResult || clubId === null) return null;

  if (dateResult.type === 'league') {
    for (const league of state.leagues) {
      const rnd = league.rounds[dateResult.round];
      if (!rnd) continue;
      const m = rnd.find(x => x.homeId === clubId || x.awayId === clubId);
      if (m && m.played) {
        return { comp: 'league', round: dateResult.round, div: league.div, match: m };
      }
    }
  } else if (dateResult.type === 'cup') {
    const stage = state.cup?.stages?.[dateResult.stage];
    if (stage) {
      const m = stage.matches.find(x => x.homeId === clubId || x.awayId === clubId);
      if (m && m.played) {
        return { comp: 'cup', stage: dateResult.stage, match: m };
      }
    }
  } else if (dateResult.type === 'supercup') {
    const sc = state.supercup;
    if (sc && sc.played && (sc.homeId === clubId || sc.awayId === clubId)) {
      return { comp: 'supercup', match: sc };
    }
  }
  return null;
}

/** O que a próxima semana traz: novela ou surpresa e, nas semanas sem jogo, oferta de cartas ou discurso da Gala. */
function prepareUpcomingWeek(state, options) {
  const { special } = state.calendar[state.dateIndex] || {};
  if (!special) {
    triggerWeeklyStory(state, options);
    return;
  }
  if (SPECIAL_WEEKS[special].offersCards) offerCardChoice(state, options);
  if (special === 'gala') triggerMilestoneEvent(state, 'gala', options);
}

export function processCareerAfterDate(state, dateResult, options = {}) {
  if (!state || state.followedClubId === null) return null;
  if (isPureMode(state)) {
    skipWeeksWithoutGames(state);
    return null;
  }
  const career = ensureCareerState(state);
  const club = getClubById(state, career.clubId);
  if (!career || !club || career.firedState) return null;

  // A oferta de carta vale só para a semana em que apareceu
  career.cardChoice = null;

  // Os prazos contam só as semanas com jogo
  if (dateResult?.type !== 'special') {
    if (career.transferCooldown > 0) career.transferCooldown -= 1;
    if (career.hearingCooldown > 0) career.hearingCooldown -= 1;
  }

  const eco = getDivEconomy(club.div);
  const played = findFollowedResultInDate(state, dateResult, club.id);
  const playedWeek = state.dateIndex - 1;

  // Patrocínio + custo operacional em datas de liga (fluxo equilibrado por rodada)
  if (dateResult && dateResult.type === 'league') {
    moveCash(state, 'payroll', -getRoundCost(career, club.div), '', playedWeek);
    if (career.sponsor) moveCash(state, 'sponsor', career.sponsor.perRound, '', playedWeek);
  }

  let matchOutcome = null;
  if (played) {
    const m = played.match;
    const isHome = m.homeId === club.id;
    const opp = getClubById(state, isHome ? m.awayId : m.homeId);
    const gf = isHome ? m.hg : m.ag;
    const ga = isHome ? m.ag : m.hg;
    const diff = gf - ga;

    let outcome = 'D';
    if (played.comp === 'league') {
      outcome = gf > ga ? 'V' : gf === ga ? 'E' : 'D';
    } else {
      outcome = m.winnerId === club.id ? 'V' : 'D';
    }
    matchOutcome = outcome;
    countStoryGame(career, gf, outcome);

    // Estatísticas do treinador
    career.managerStats.matches += 1;
    payManager(career, club.div);
    if (outcome === 'V') career.managerStats.wins += 1;
    else if (outcome === 'E') career.managerStats.draws += 1;
    else career.managerStats.losses += 1;

    // Bilheteria em casa (ou cota de 50% em final neutra)
    const stadiumMult = 1 + Math.max(0, (career.upgrades.stadium || 1) - 1) * CAREER_CONFIG.stadiumGateBonusPerLevel;
    const gateMult = CAREER_CONFIG.cardsCatalog[career.activeMatchCard]?.gateMult ?? 1;
    const moraleFactor = 1 + (career.morale || 0) * 0.015;
    const ticket = CAREER_CONFIG.ticketPrices[career.ticketPrice];
    if (isHome || m.isNeutral) {
      let gate = eco.baseGateReceipt;
      if (played.comp === 'cup') gate += eco.cupGateBonus;
      else if (played.comp === 'supercup') gate += eco.cupGateBonus * 2;
      if (m.isNeutral) gate = Math.round(gate * 0.75);
      const finalGate = Math.max(25, Math.round((gate * stadiumMult * moraleFactor * gateMult * ticket.gateMult) / 5) * 5);
      moveCash(state, 'gate', finalGate, `Bilheteria vs. ${opp?.abbr || 'Rival'}`, playedWeek);
      if (isHome && !m.isNeutral) {
        const demand = moraleFactor * ticket.crowdMult * (played.comp === 'league' ? 1 : 1.3) * (gateMult > 1 ? 1.4 : 1);
        career.lastCrowd = { ...getCrowd(club.div, career.upgrades.stadium, demand), gate: finalGate, rival: opp.name };
      }
    }

    // Premiação de avanço na Copa
    if (played.comp === 'cup' && outcome === 'V') {
      const cupPrize = CAREER_CONFIG.cupStageWinPrize[played.stage] || 100;
      moveCash(state, 'prize', cupPrize, `Prêmio Copa (Fase ${played.stage + 1})`, playedWeek);
    }

    // Reação de Moral e Confiança
    const oppStronger = opp && opp.str >= club.str + 4;
    const oppWeaker = opp && opp.str <= club.str - 4;

    if (outcome === 'V') {
      career.morale = clamp(career.morale + (diff >= 3 || oppStronger ? 2 : 1), CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
      career.boardTrust = clamp(career.boardTrust + (played.comp !== 'league' ? 4 : oppStronger ? 3 : 2), CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
    } else if (outcome === 'E') {
      career.morale = clamp(career.morale + (oppStronger ? 1 : 0), CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
      career.boardTrust = clamp(career.boardTrust + (isHome && oppWeaker ? -1 : 0), CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
    } else {
      career.morale = clamp(career.morale - (diff <= -3 ? 2 : 1), CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
      career.boardTrust = clamp(career.boardTrust - (diff <= -3 ? 5 : played.comp !== 'league' ? 3 : 3), CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
    }

    // A torcida reage ao preço do ingresso
    if (isHome && !m.isNeutral) {
      const ticketMorale = outcome === 'V' ? ticket.moraleOnWin : -ticket.moraleOnSlip;
      career.morale = clamp(career.morale + ticketMorale, CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
    }

    // Ultimato ativo (contagem em jogos de liga)
    if (played.comp === 'league' && career.ultimatum) {
      career.ultimatum.gamesLeft -= 1;
      career.ultimatum.pointsEarned += outcome === 'V' ? 3 : outcome === 'E' ? 1 : 0;
      if (career.ultimatum.gamesLeft <= 0) {
        if (career.ultimatum.pointsEarned >= career.ultimatum.pointsNeeded) {
          career.boardTrust = clamp(career.boardTrust + 12, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
          career.lastNews = {
            type: 'ultimatum_passed',
            title: `Pacto cumprido! ${club.name} reage e diretoria renova apoio`,
            detail: `Time somou ${career.ultimatum.pointsEarned} pts na série decisiva e afastou a crise.`
          };
          career.ultimatum = null;
        } else {
          career.boardTrust = clamp(career.boardTrust - 15, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
          career.ultimatum = null;
          career.hearingCooldown = 0;
        }
      }
    }

    // Consome carta de partida armada
    if (career.activeMatchCard) {
      career.activeMatchCard = null;
    }

    // Decrementa duração dos efeitos temporários
    if (Array.isArray(career.activeEffects) && career.activeEffects.length > 0) {
      career.activeEffects = career.activeEffects
        .map(eff => ({ ...eff, roundsLeft: (Number(eff.roundsLeft) || 1) - 1 }))
        .filter(eff => eff.roundsLeft > 0);
    }
  }

  // Checagem periódica contra a expectativa da diretoria + saúde financeira
  if (dateResult && dateResult.type === 'league') {
    const league = state.leagues[club.div];
    const totalRounds = league ? league.rounds.length : 38;
    const round = dateResult.round;

    if (round >= 4 && round % 4 === 0 && league) {
      const sorted = getSortedStandings(league, state.clubs);
      const pos = sorted.findIndex(r => r.clubId === club.id) + 1;
      const targetPos = career.expectation?.targetPos || 12;

      if (pos > 0 && pos <= targetPos) {
        career.boardTrust = clamp(career.boardTrust + 3, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
      } else if (pos > targetPos + 4) {
        career.boardTrust = clamp(career.boardTrust - 4, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
      } else if (pos > targetPos + 1) {
        career.boardTrust = clamp(career.boardTrust - 2, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
      }

      if (career.cash < 0) {
        career.boardTrust = clamp(career.boardTrust - 2, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
      }
    }

    // Renovação das ofertas de mercado no meio da temporada e na reta final
    const midRound = Math.floor(totalRounds / 2) - 1;
    const lateRound = Math.max(midRound + 2, totalRounds - 4);

    if (round === midRound) {
      career.marketOffers = buildMarketOffers(club, career.upgrades, 1);
      triggerMilestoneEvent(state, 'midseason', options);
    } else if (round === lateRound) {
      career.marketOffers = buildMarketOffers(club, career.upgrades, 2);
      triggerMilestoneEvent(state, 'final_stretch', options);
    }

    // Disparo probabilístico de Audiência de Demissão (não determinístico)
    if (
      career.firingEnabled &&
      !options.autoResolve &&
      !career.pendingHearing &&
      !career.pendingEvent &&
      !career.firedState &&
      round >= 7 &&
      career.hearingCooldown <= 0 &&
      career.boardTrust <= CAREER_CONFIG.criticalTrustThreshold
    ) {
      const risk = clamp(
        0.20 + (CAREER_CONFIG.criticalTrustThreshold - career.boardTrust) * 0.032 + (career.cash < 0 ? 0.12 : 0),
        0.15,
        0.90
      );
      if (Math.random() < risk) {
        const sorted = league ? getSortedStandings(league, state.clubs) : [];
        const pos = sorted.findIndex(r => r.clubId === club.id) + 1;
        career.pendingHearing = buildBoardHearing(
          state,
          `Clube ocupa a ${pos}ª posição (meta: ${career.expectation?.label || 'Meio de Tabela'}) com confiança em ${career.boardTrust}/100.`
        );
      }
    }
  }

  prepareUpcomingWeek(state, options);
  return { matchOutcome };
}

/**
 * Liquidação anual antes da virada da temporada (prêmios, meta de patrocínio e balanço da diretoria).
 */
export function settleCareerEndOfSeason(state) {
  if (!state || state.followedClubId === null || !state.career || isPureMode(state)) return null;
  const career = ensureCareerState(state);
  const club = getClubById(state, career.clubId);
  if (!club) return null;

  const league = state.leagues[club.div];
  const sorted = league ? getSortedStandings(league, state.clubs) : [];
  const pos = sorted.findIndex(r => r.clubId === club.id) + 1;
  const eco = getDivEconomy(club.div);
  const targetPos = career.expectation?.targetPos || 12;
  const metTarget = pos > 0 && pos <= targetPos;

  // Prêmio de classificação
  if (pos === 1) {
    career.managerStats.titles = (career.managerStats.titles || 0) + 1;
    career.boardTrust = clamp(career.boardTrust + 15, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
    moveCash(state, 'prize', eco.prizeChampion, `Título ${DIVISIONS_CONFIG[club.div]?.name || 'Liga'}`);
  } else if (metTarget) {
    career.boardTrust = clamp(career.boardTrust + 8, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
    moveCash(state, 'prize', eco.prizeTarget, 'Premiação de Meta na Liga');
  } else {
    career.boardTrust = clamp(career.boardTrust - 8, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
  }

  if (state.cup && state.cup.championId === club.id) {
    career.managerStats.titles = (career.managerStats.titles || 0) + 1;
    career.boardTrust = clamp(career.boardTrust + 12, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
  }
  if (state.supercup && state.supercup.winnerId === club.id) {
    career.managerStats.titles = (career.managerStats.titles || 0) + 1;
  }

  if (metTarget && career.expectation.isBold) {
    moveCash(state, 'prize', eco.prizeTarget * CAREER_CONFIG.yearRequest.boldPrizeShare, 'Meta ousada cumprida');
  }

  // Metas extras da Diretoria
  const { prizeShare, trustMet, trustMissed } = CAREER_CONFIG.extraGoal;
  const extraGoals = getGoalsProgress(state).filter(goal => !goal.isMain);
  const extrasMet = extraGoals.filter(goal => goal.status === 'met').length;
  if (extrasMet > 0) {
    const prize = Math.round((eco.prizeTarget * prizeShare * extrasMet) / 10) * 10;
    moveCash(state, 'prize', prize, extrasMet === 1 ? '1 meta extra cumprida' : `${extrasMet} metas extras cumpridas`);
  }
  career.boardTrust = clamp(
    career.boardTrust + extrasMet * trustMet - (extraGoals.length - extrasMet) * trustMissed,
    CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust
  );

  // Cláusula anual do Patrocínio Máster
  if (career.sponsor) {
    const metSponsorTarget = pos > 0 && pos <= getSponsorTargetPos(career.expectation);
    if (metSponsorTarget && career.sponsor.goalBonus > 0) {
      moveCash(state, 'sponsor', career.sponsor.goalBonus, `Bônus meta: ${career.sponsor.name}`);
    } else if (!metSponsorTarget && career.sponsor.missPenalty > 0) {
      moveCash(state, 'fine', -career.sponsor.missPenalty, `Multa meta: ${career.sponsor.name}`);
    }
  }

  return { pos, metTarget, targetPos };
}

/** Reunião de fim de ano: o técnico faz um pedido para o ano seguinte, e pode trocar até a virada. */
export function chooseYearRequest(state, requestId) {
  const career = ensureCareerState(state);
  if (!isSeasonOver(state)) return { ok: false, error: 'A reunião de fim de ano só acontece depois do último jogo.' };
  const request = getYearRequests(state).find(r => r.id === requestId);
  if (!request || request.blocked) return { ok: false, error: `${request.blocked}.` };
  career.yearRequest = career.yearRequest === requestId ? null : requestId;
  return { ok: true, request: career.yearRequest && request };
}

function applyYearRequest(state, club) {
  const { career } = state;
  const { cashShare, trustBonus, moraleBonus } = CAREER_CONFIG.yearRequest;
  if (career.yearRequest === 'verba') {
    const bonus = Math.round((getDivEconomy(club.div).startingCash * cashShare) / 10) * 10;
    moveCash(state, 'gain', bonus, 'Verba pedida na reunião');
  } else if (career.yearRequest === 'paciencia') {
    career.boardTrust = clamp(career.boardTrust + trustBonus, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
  } else if (career.yearRequest === 'grupo') {
    career.morale = clamp(career.morale + moraleBonus, CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
  } else if (career.yearRequest === 'ousada') {
    career.expectation = makeBoldExpectation(career.expectation);
  }
  career.yearRequest = null;
}

/**
 * Prepara o state.career para o novo ano (após acessos/rebaixamentos em advanceToNextSeason).
 */
export function prepareCareerForNewSeason(state) {
  if (!state || state.followedClubId === null) return null;
  const career = ensureCareerState(state);
  const club = getClubById(state, career.clubId);
  if (!club) return null;

  career.seasonsAtClub = (career.seasonsAtClub || 1) + 1;
  career.expectation = computeSeasonExpectation(state, club.id);
  career.goals = buildSeasonGoals(state, club);
  const { byKind } = sumCashMonths(career.cashBook);
  career.lastYearCash = Object.keys(byKind).length > 0 ? byKind : null;
  career.cashBook = createCashBook();
  career.sponsor = null;
  career.sponsorOffers = buildSponsorOffers(club.div, state.year);
  career.marketOffers = buildMarketOffers(club, career.upgrades, 0);
  career.activeEffects = [];
  career.activeMatchCard = null;
  career.cardChoice = null;
  career.pendingEvent = null;
  career.storyPlan = null;
  career.story = null;
  career.triggeredMilestones = [];
  career.ultimatum = null;
  career.morale = Math.round((career.morale || 0) * 0.5);
  career.boardTrust = clamp(Math.round(career.boardTrust * 0.75 + 65 * 0.25), CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
  applyYearRequest(state, club);
  skipWeeksWithoutGames(state);

  return career;
}

export function getCareerPendingBadgeCount(state) {
  const career = state?.career;
  if (!career || state?.followedClubId === null || isPureMode(state)) return 0;
  let count = 0;
  if (career.pendingHearing) count += 1;
  if (career.pendingEvent) count += 1;
  if (career.cardChoice) count += 1;
  if (career.firedState) count += 1;
  if (!career.sponsor && getLastPlayedDateIndex(state) < 0) count += 1;
  return count;
}