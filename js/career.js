/* ==========================================================================
   MOTOR DE CARREIRA: DIRETORIA, EVENTOS, CARTAS, MERCADO E TRANSFERÊNCIAS
   100% puro (zero DOM/window). Mantém o estado compacto (~1,8 KB no save).
   ========================================================================== */

import {
  INITIAL_YEAR,
  CAREER_CONFIG,
  DIVISIONS_CONFIG,
  TACTICS_CONFIG
} from './config.js';
import {
  getClubById,
  getSortedStandings,
  getNationalRanking,
  getDivisionsConfig,
  getLastPlayedDateIndex
} from './engine.js';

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

export function addLedgerEntry(career, label, delta, year = 2026) {
  if (!career) return;
  if (!Array.isArray(career.ledger)) career.ledger = [];
  career.ledger.unshift({
    label: String(label || 'Movimentação').slice(0, 44),
    delta: Math.round(delta),
    year
  });
  if (career.ledger.length > CAREER_CONFIG.maxLedgerEntries) {
    career.ledger.length = CAREER_CONFIG.maxLedgerEntries;
  }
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
    cash: eco.startingCash,
    sponsor: null,
    sponsorOffers: buildSponsorOffers(div, year),
    upgrades,
    cards: ['palestra_fogo'],
    activeMatchCard: null,
    activeEffects: [],
    pendingEvent: null,
    pendingHearing: null,
    firedState: null,
    ultimatum: null,
    triggeredMilestones: [],
    hearingCooldown: 0,
    transferCooldown: 0,
    marketOffers: buildMarketOffers(club, upgrades, 0),
    ledger: [],
    lastNews: null,
    managerStats: prevManagerStats
      ? {
          clubsManaged: Number(prevManagerStats.clubsManaged) || 1,
          matches: Number(prevManagerStats.matches) || 0,
          wins: Number(prevManagerStats.wins) || 0,
          draws: Number(prevManagerStats.draws) || 0,
          losses: Number(prevManagerStats.losses) || 0,
          titles: Number(prevManagerStats.titles) || 0,
          firings: Number(prevManagerStats.firings) || 0
        }
      : {
          clubsManaged: club ? 1 : 0,
          matches: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          titles: 0,
          firings: 0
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
    activeEffects: Array.isArray(rawCareer.activeEffects) ? rawCareer.activeEffects.slice(0, 6) : [],
    triggeredMilestones: Array.isArray(rawCareer.triggeredMilestones) ? rawCareer.triggeredMilestones.slice(0, 6) : [],
    marketOffers: Array.isArray(rawCareer.marketOffers) && rawCareer.marketOffers.length > 0
      ? rawCareer.marketOffers.slice(0, 3)
      : base.marketOffers,
    sponsorOffers: Array.isArray(rawCareer.sponsorOffers) && rawCareer.sponsorOffers.length > 0
      ? rawCareer.sponsorOffers.slice(0, 3)
      : base.sponsorOffers,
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
  if (state) {
    state.career = fresh;
  }
  return fresh;
}

/* ==========================================================================
   MODIFICADORES COMBINADOS PARA O MOTOR DE SIMULAÇÃO (TETO RÍGIDO ±4,5)
   ========================================================================== */
export function getCareerMatchModifiers(state, clubId) {
  if (!state || !state.career || state.followedClubId === null) return null;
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

export function useOrArmCard(state, handIndex) {
  const career = ensureCareerState(state);
  if (!career || !Array.isArray(career.cards)) return { ok: false, error: 'Sem cartas disponíveis.' };
  const idx = Number(handIndex);
  if (idx < 0 || idx >= career.cards.length) return { ok: false, error: 'Carta não encontrada.' };

  const cardId = career.cards[idx];
  const card = CAREER_CONFIG.cardsCatalog[cardId];
  if (!card) return { ok: false, error: 'Carta inválida.' };

  if (card.kind === 'match') {
    if (career.activeMatchCard) {
      return { ok: false, error: 'Já existe uma carta armada para a próxima partida.' };
    }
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
  career.cash += signBonus;
  addLedgerEntry(career, `Luvas: ${offer.name}`, signBonus, state.year);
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

  career.cash -= cost;
  career.upgrades[upgradeId] = curLevel + 1;
  career.boardTrust = clamp(career.boardTrust + 2, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
  addLedgerEntry(career, `Upgrade ${cfg.shortName} Nv.${curLevel + 1}`, -cost, state.year);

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
  career.cash += offer.cashDelta;
  career.morale = clamp(career.morale + (offer.moraleDelta || 0), CAREER_CONFIG.minMorale, CAREER_CONFIG.maxMorale);
  career.boardTrust = clamp(career.boardTrust + (offer.trustDelta || 0), CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);

  if (offer.effect) {
    career.activeEffects = (career.activeEffects || []).filter(e => e.id !== offer.effect.id);
    career.activeEffects.push({ ...offer.effect });
  }

  addLedgerEntry(career, offer.title, offer.cashDelta, state.year);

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
   CATÁLOGO DE EVENTOS ALEATÓRIOS (3 MARCOS × 3 DECISÕES COM TRADE-OFFS)
   ========================================================================== */
function buildMilestoneEventCatalog(club, div) {
  const eco = getDivEconomy(div);
  const smallCost = Math.max(70, Math.round((420 * eco.marketScale) / 10) * 10);
  const medCost = Math.max(120, Math.round((780 * eco.marketScale) / 10) * 10);
  const bigBonus = Math.max(160, Math.round((1150 * eco.marketScale) / 10) * 10);
  const cName = club ? club.name : 'seu clube';

  return {
    preseason: [
      {
        id: 'pre_camp',
        milestone: 'preseason',
        tag: 'PRÉ-TEMPORADA',
        title: 'Planejamento da Pré-Temporada',
        summary: `A diretoria do ${cName} pergunta qual será o foco da preparação antes da bola rolar oficialmente.`,
        options: [
          {
            id: 'a',
            label: `Retiro fechado de alta intensidade (-${formatCash(medCost)})`,
            hint: '+1,2 força por 5 jogos e +2 Moral, mas pesa no caixa.',
            cashDelta: -medCost,
            moraleDelta: 2,
            trustDelta: 3,
            effect: { id: 'pre_boost', label: 'Pré-temporada Forte', kind: 'boost', strDelta: 1.2, roundsLeft: 5 }
          },
          {
            id: 'b',
            label: `Excursão de amistosos comerciais (+${formatCash(smallCost)})`,
            hint: 'Reforça o caixa inicial, mas time larga um pouco pesado (-0,8 força por 4 jogos).',
            cashDelta: smallCost,
            moraleDelta: 0,
            trustDelta: 2,
            effect: { id: 'pre_tired', label: 'Viagem Desgastante', kind: 'fatigue', strDelta: -0.8, roundsLeft: 4 }
          },
          {
            id: 'c',
            label: 'Treinos táticos internos no clube',
            hint: 'Custo zero e rende a carta "Treino Fechado" para usar quando quiser.',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: 0,
            grantCard: 'treino_fechado'
          }
        ]
      },
      {
        id: 'pre_fans_demand',
        milestone: 'preseason',
        tag: 'PRÉ-TEMPORADA',
        title: 'Pressão da Torcida por Futebol Ofensivo',
        summary: `Faixas no muro do CT do ${cName} cobram um time corajoso nesta temporada e rejeitam retranca.`,
        options: [
          {
            id: 'a',
            label: 'Assumir o compromisso ofensivo',
            hint: 'Postura "Retranca" vetada por 8 jogos, mas +3 Moral, +4 Confiança e +0,8 força por 6 jogos.',
            cashDelta: 0,
            moraleDelta: 3,
            trustDelta: 4,
            effect: { id: 'veto_retranca', label: 'Pacto Ofensivo (Sem Retranca)', kind: 'veto', strDelta: 0.8, vetoedTactic: 'retranca', roundsLeft: 8 }
          },
          {
            id: 'b',
            label: 'Reunião diplomática com lideranças',
            hint: 'Acalma o ambiente e garante a carta "Blindagem Política".',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: 2,
            grantCard: 'blindagem_politica'
          },
          {
            id: 'c',
            label: 'Fechar os portões e blindar a comissão',
            hint: 'Confiança cai -3, mas garante foco absoluto (+1,0 força por 4 jogos).',
            cashDelta: 0,
            moraleDelta: 0,
            trustDelta: -3,
            effect: { id: 'closed_gates', label: 'Vestiário Blindado', kind: 'boost', strDelta: 1.0, roundsLeft: 4 }
          }
        ]
      },
      {
        id: 'pre_youth_gem',
        milestone: 'preseason',
        tag: 'PRÉ-TEMPORADA',
        title: 'Joia da Base Chama Atenção nos Treinos',
        summary: `Um garoto do sub-20 destruiu nos coletivos do ${cName} e já despertou sondagens imediatas.`,
        options: [
          {
            id: 'a',
            label: 'Integrar direto ao time titular',
            hint: 'Dá gás novo ao elenco (+2 Moral e +0,9 força por 5 jogos).',
            cashDelta: 0,
            moraleDelta: 2,
            trustDelta: 3,
            effect: { id: 'youth_spark', label: 'Fôlego da Base', kind: 'boost', strDelta: 0.9, roundsLeft: 5 }
          },
          {
            id: 'b',
            label: `Negociar porcentagem antecipada (+${formatCash(medCost)})`,
            hint: 'Engorda o caixa logo no início, mas torcida chia um pouco (-1 Moral).',
            cashDelta: medCost,
            moraleDelta: -1,
            trustDelta: 2
          },
          {
            id: 'c',
            label: 'Fazer trabalho especial de lapidação',
            hint: 'Sem custo e rende a carta "Bicho de Vestiário" para um jogo decisivo.',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: 1,
            grantCard: 'bicho_vestiario'
          }
        ]
      }
    ],

    midseason: [
      {
        id: 'mid_star_injury',
        milestone: 'midseason',
        tag: 'VIRADA DE TURNO',
        title: 'Craque do Time Sente Lesão Muscular!',
        summary: `O principal jogador do ${cName} saiu mancado do treino na virada do turno. O DM aguarda sua decisão.`,
        options: [
          {
            id: 'a',
            label: `Tratamento de ponta em clínica externa (-${formatCash(medCost)})`,
            hint: 'Reduz a baixa para apenas 2 jogos (-0,7 força) e preserva a Moral.',
            cashDelta: -medCost,
            moraleDelta: 1,
            trustDelta: 1,
            effect: { id: 'star_injury', label: 'Craque no DM (Curto)', kind: 'injury', strDelta: -0.7, roundsLeft: 2 }
          },
          {
            id: 'b',
            label: 'Recuperação convencional e improviso tático',
            hint: 'Custo zero: desfalque por 5 jogos (-1,5 força), mas rende a carta "DM Relâmpago".',
            cashDelta: 0,
            moraleDelta: -1,
            trustDelta: 0,
            grantCard: 'dm_relampago',
            effect: { id: 'star_injury', label: 'Craque Lesionado', kind: 'injury', strDelta: -1.5, roundsLeft: 5 }
          },
          {
            id: 'c',
            label: 'Forçar infiltração e jogar no sacrifício',
            hint: 'Sem queda de força imediata, mas elenco se irrita (-3 Moral) e diretoria cobra (-3 Confiança).',
            cashDelta: 0,
            moraleDelta: -3,
            trustDelta: -3
          }
        ]
      },
      {
        id: 'mid_tactic_read',
        milestone: 'midseason',
        tag: 'VIRADA DE TURNO',
        title: 'Rivais Decifraram Seu Esquema Preferido',
        summary: `Analistas do Jogada! publicaram um dossiê expondo o padrão tático do ${cName}. Os adversários já marcam a jogada.`,
        options: [
          {
            id: 'a',
            label: 'Reinventar o time sem o esquema manjado',
            hint: 'Postura "Ofensivo" bloqueada por 7 jogos, mas surpresa tática dá +1,1 força por 6 jogos e carta "Pressão de Bastidores".',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: 2,
            grantCard: 'bastidores',
            effect: { id: 'veto_ofensivo', label: 'Reinventando o Esquema (Sem Ofensivo)', kind: 'veto', strDelta: 1.1, vetoedTactic: 'ofensivo', roundsLeft: 7 }
          },
          {
            id: 'b',
            label: `Contratar consultoria de análise de desempenho (-${formatCash(smallCost)})`,
            hint: 'Mantém todas as táticas livres e ainda soma +0,8 força por 5 jogos.',
            cashDelta: -smallCost,
            moraleDelta: 1,
            trustDelta: 2,
            effect: { id: 'analyst_boost', label: 'Ajuste de Análise', kind: 'boost', strDelta: 0.8, roundsLeft: 5 }
          },
          {
            id: 'c',
            label: 'Bancada de confiança: "Ninguém para nosso estilo"',
            hint: 'Economiza caixa, mas rivais exploram o padrão (-1,0 força por 4 jogos).',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: -2,
            effect: { id: 'predictable', label: 'Esquema Manjado', kind: 'debuff', strDelta: -1.0, roundsLeft: 4 }
          }
        ]
      },
      {
        id: 'mid_dressing_room',
        milestone: 'midseason',
        tag: 'VIRADA DE TURNO',
        title: 'Clima Quente no Vestiário',
        summary: `Uma discussão entre titulares após o último treino vazou para a rádio Transatlântica 100,3.`,
        options: [
          {
            id: 'a',
            label: 'Churrasco de integração e conversa franca',
            hint: `Pequeno custo (-${formatCash(smallCost)}), recupera +3 Moral e acalma a diretoria.`,
            cashDelta: -smallCost,
            moraleDelta: 3,
            trustDelta: 2
          },
          {
            id: 'b',
            label: 'Aplicar multa disciplinar exemplar',
            hint: `Gera receita (+${formatCash(smallCost)}) e agrada a diretoria (+3 Confiança), mas esfria o grupo (-2 Moral).`,
            cashDelta: smallCost,
            moraleDelta: -2,
            trustDelta: 3
          },
          {
            id: 'c',
            label: 'Usar a cobrança como combustível',
            hint: 'Sem mexer no caixa; rende a carta "Palestra de Vestiário".',
            cashDelta: 0,
            moraleDelta: 0,
            trustDelta: 0,
            grantCard: 'palestra_fogo'
          }
        ]
      }
    ],

    final_stretch: [
      {
        id: 'end_bicho_sprint',
        milestone: 'final_stretch',
        tag: 'RETA FINAL',
        title: 'Últimas Rodadas: Bicho Extra na Mesa!',
        summary: `A reta decisiva da temporada chegou para o ${cName}. O capitão sondou a diretoria sobre premiação por desempenho.`,
        options: [
          {
            id: 'a',
            label: `Liberar bicho gordo pela reta final (-${formatCash(medCost)})`,
            hint: 'Elenco voa nos jogos decisivos (+1,5 força por 4 jogos e +2 Moral).',
            cashDelta: -medCost,
            moraleDelta: 2,
            trustDelta: 2,
            effect: { id: 'bicho_final', label: 'Bicho da Reta Final', kind: 'boost', strDelta: 1.5, roundsLeft: 4 }
          },
          {
            id: 'b',
            label: 'Apelar à história e à camisa do clube',
            hint: 'Custo zero e garante a carta "Bicho de Vestiário" para o jogo mais quente.',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: 1,
            grantCard: 'bicho_vestiario'
          },
          {
            id: 'c',
            label: 'Recusar bicho: "Salário em dia já é obrigação"',
            hint: 'Protege o caixa e agrada conselheiros (+3 Confiança), mas derruba o humor (-2 Moral).',
            cashDelta: 0,
            moraleDelta: -2,
            trustDelta: 3
          }
        ]
      },
      {
        id: 'end_jogada_cover',
        milestone: 'final_stretch',
        tag: 'RETA FINAL',
        title: 'Polêmica na Capa do Jornal Jogada!',
        summary: `A coluna "Bico na Canela" provocou o ${cName} chamando o time de "cavalo paraguaio" antes das rodadas finais.`,
        options: [
          {
            id: 'a',
            label: 'Colar a capa no vestiário e partir pra cima!',
            hint: 'Postura "Contra-ataque" vetada por 4 jogos, mas +3 Moral e +1,3 força pela garra.',
            cashDelta: 0,
            moraleDelta: 3,
            trustDelta: 2,
            effect: { id: 'jogada_fury', label: 'Mordidos com o Jogada! (Sem Contra-atq)', kind: 'veto', strDelta: 1.3, vetoedTactic: 'contra_ataque', roundsLeft: 4 }
          },
          {
            id: 'b',
            label: 'Lei do silêncio e foco nos bastidores',
            hint: 'Ganha a carta "Pressão de Bastidores" sem expor o elenco.',
            cashDelta: 0,
            moraleDelta: 0,
            trustDelta: 2,
            grantCard: 'bastidores'
          },
          {
            id: 'c',
            label: `Ação de marketing em resposta ao jornal (+${formatCash(smallCost)})`,
            hint: 'Transforma a zoeira em venda de camisas e engorda o caixa.',
            cashDelta: smallCost,
            moraleDelta: 1,
            trustDelta: 3
          }
        ]
      },
      {
        id: 'end_big_offer',
        milestone: 'final_stretch',
        tag: 'RETA FINAL',
        title: 'Proposta Irrecusável por Titular na Reta Final',
        summary: `Um clube estrangeiro oferece ${formatCash(bigBonus)} à vista por um titular do ${cName} antes das últimas rodadas.`,
        options: [
          {
            id: 'a',
            label: `Vender agora e encher o cofre (+${formatCash(bigBonus)})`,
            hint: 'Alivia qualquer dívida (+5 Confiança), mas time perde força na reta final (-1,6 força por 4 jogos).',
            cashDelta: bigBonus,
            moraleDelta: -2,
            trustDelta: 5,
            effect: { id: 'late_sale', label: 'Desmanche na Reta Final', kind: 'market', strDelta: -1.6, roundsLeft: 4 }
          },
          {
            id: 'b',
            label: 'Bater o pé e segurar até o fim do ano',
            hint: 'Elenco fecha com você (+2 Moral) e garante a carta "Blindagem Política".',
            cashDelta: 0,
            moraleDelta: 2,
            trustDelta: 1,
            grantCard: 'blindagem_politica'
          },
          {
            id: 'c',
            label: `Cobrir a oferta com bônus de permanência (-${formatCash(smallCost)})`,
            hint: 'Titular fica voando (+1,1 força por 4 jogos e +2 Moral).',
            cashDelta: -smallCost,
            moraleDelta: 2,
            trustDelta: 0,
            effect: { id: 'kept_star', label: 'Elenco Fechado até o Fim', kind: 'boost', strDelta: 1.1, roundsLeft: 4 }
          }
        ]
      }
    ]
  };
}

export function triggerMilestoneEvent(state, milestoneKey, options = {}) {
  const career = ensureCareerState(state);
  const club = getClubById(state, career?.clubId);
  if (!career || !club) return null;
  if (career.pendingEvent || career.pendingHearing || career.firedState) return null;
  if ((career.triggeredMilestones || []).includes(milestoneKey)) return null;

  const catalog = buildMilestoneEventCatalog(club, club.div);
  const pool = catalog[milestoneKey];
  if (!Array.isArray(pool) || pool.length === 0) return null;

  const picked = pool[Math.floor(Math.random() * pool.length)];
  career.triggeredMilestones.push(milestoneKey);

  const eventPayload = {
    ...picked,
    year: state.year,
    options: picked.options.map(o => ({ ...o, effect: o.effect ? { ...o.effect } : null }))
  };

  if (options.autoResolve) {
    // Em simulações em lote (Simular Temporada / +5), escolhe opção neutra sem bloquear UI
    const neutral = eventPayload.options.find(o => (o.cashDelta || 0) >= 0) || eventPayload.options[0];
    applyEventOptionToCareer(state, eventPayload, neutral);
    return null;
  }

  career.pendingEvent = eventPayload;
  return eventPayload;
}

function applyEventOptionToCareer(state, eventObj, opt) {
  const career = state.career;
  if (!career || !opt) return { ok: false };

  const cashDelta = Number(opt.cashDelta) || 0;
  career.cash += cashDelta;
  if (cashDelta !== 0) {
    addLedgerEntry(career, eventObj.title, cashDelta, state.year);
  }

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
    }
  } else if ((career.upgrades?.scout || 1) >= 3 && Math.random() < 0.30 && career.cards.length < CAREER_CONFIG.maxCardsInHand) {
    const bonusCardId = drawRandomCardId(true);
    const res = addCardToHand(career, bonusCardId);
    if (res.ok) cardNote = ` + Bônus Base/Scout: "${res.card.name}"`;
  }

  career.lastNews = {
    type: 'event',
    title: `${eventObj.title}: decisão tomada no ${getClubById(state, career.clubId)?.name || 'clube'}`,
    detail: `${opt.label}${cardNote}`
  };

  return { ok: true, cardNote };
}

export function resolveCareerEventChoice(state, optionId) {
  const career = ensureCareerState(state);
  if (!career || !career.pendingEvent) return { ok: false, error: 'Nenhum evento pendente.' };

  const ev = career.pendingEvent;
  const opt = ev.options.find(o => o.id === optionId);
  if (!opt) return { ok: false, error: 'Opção inválida.' };

  const res = applyEventOptionToCareer(state, ev, opt);
  career.pendingEvent = null;

  return {
    ok: true,
    eventTitle: ev.title,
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
      career.cash -= cut;
      addLedgerEntry(career, 'Acordo emergencial c/ Conselho', -cut, state.year);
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

export function processCareerAfterDate(state, dateResult, options = {}) {
  if (!state || state.followedClubId === null) return null;
  const career = ensureCareerState(state);
  const club = getClubById(state, career.clubId);
  if (!career || !club || career.firedState) return null;

  // Os prazos contam só as semanas com jogo
  if (dateResult?.type !== 'special') {
    if (career.transferCooldown > 0) career.transferCooldown -= 1;
    if (career.hearingCooldown > 0) career.hearingCooldown -= 1;
  }

  const eco = getDivEconomy(club.div);
  const played = findFollowedResultInDate(state, dateResult, club.id);

  // Patrocínio + custo operacional em datas de liga (fluxo equilibrado por rodada)
  if (dateResult && dateResult.type === 'league') {
    const opCost = getOperatingCostPerDate(career.upgrades, club.div);
    const sponsorPay = career.sponsor ? career.sponsor.perRound : 0;
    const netRound = sponsorPay - opCost;
    career.cash += netRound;
    if (dateResult.round % 6 === 0 && sponsorPay > 0) {
      addLedgerEntry(career, `Patrocínio vs. Folha (R${dateResult.round + 1})`, netRound, state.year);
    }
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

    // Estatísticas do treinador
    career.managerStats.matches += 1;
    if (outcome === 'V') career.managerStats.wins += 1;
    else if (outcome === 'E') career.managerStats.draws += 1;
    else career.managerStats.losses += 1;

    // Bilheteria em casa (ou cota de 50% em final neutra)
    const stadiumMult = 1 + Math.max(0, (career.upgrades.stadium || 1) - 1) * CAREER_CONFIG.stadiumGateBonusPerLevel;
    const moraleFactor = 1 + (career.morale || 0) * 0.015;
    if (isHome || m.isNeutral) {
      let gate = eco.baseGateReceipt;
      if (played.comp === 'cup') gate += eco.cupGateBonus;
      else if (played.comp === 'supercup') gate += eco.cupGateBonus * 2;
      if (m.isNeutral) gate = Math.round(gate * 0.75);
      const finalGate = Math.max(25, Math.round((gate * stadiumMult * moraleFactor) / 5) * 5);
      career.cash += finalGate;
      addLedgerEntry(career, `Bilheteria vs. ${opp?.abbr || 'Rival'}`, finalGate, state.year);
    }

    // Premiação de avanço na Copa
    if (played.comp === 'cup' && outcome === 'V') {
      const cupPrize = CAREER_CONFIG.cupStageWinPrize[played.stage] || 100;
      career.cash += cupPrize;
      addLedgerEntry(career, `Prêmio Copa (Fase ${played.stage + 1})`, cupPrize, state.year);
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
        career.boardTrust = clamp(career.boardTrust + 2, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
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
        0.28 + (CAREER_CONFIG.criticalTrustThreshold - career.boardTrust) * 0.032 + (career.cash < 0 ? 0.12 : 0),
        0.25,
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

  return { matchOutcome };
}

/**
 * Liquidação anual antes da virada da temporada (prêmios, meta de patrocínio e balanço da diretoria).
 */
export function settleCareerEndOfSeason(state) {
  if (!state || state.followedClubId === null || !state.career) return null;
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
    career.cash += eco.prizeChampion;
    career.managerStats.titles = (career.managerStats.titles || 0) + 1;
    career.boardTrust = clamp(career.boardTrust + 15, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
    addLedgerEntry(career, `Título ${DIVISIONS_CONFIG[club.div]?.name || 'Liga'}`, eco.prizeChampion, state.year);
  } else if (metTarget) {
    career.cash += eco.prizeTarget;
    career.boardTrust = clamp(career.boardTrust + 8, CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);
    addLedgerEntry(career, 'Premiação de Meta na Liga', eco.prizeTarget, state.year);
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

  // Cláusula anual do Patrocínio Máster
  if (career.sponsor) {
    if (metTarget && career.sponsor.goalBonus > 0) {
      career.cash += career.sponsor.goalBonus;
      addLedgerEntry(career, `Bônus meta: ${career.sponsor.name}`, career.sponsor.goalBonus, state.year);
    } else if (!metTarget && career.sponsor.missPenalty > 0) {
      career.cash -= career.sponsor.missPenalty;
      addLedgerEntry(career, `Multa meta: ${career.sponsor.name}`, -career.sponsor.missPenalty, state.year);
    }
  }

  return { pos, metTarget, targetPos };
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
  career.sponsor = null;
  career.sponsorOffers = buildSponsorOffers(club.div, state.year);
  career.marketOffers = buildMarketOffers(club, career.upgrades, 0);
  career.activeEffects = [];
  career.activeMatchCard = null;
  career.pendingEvent = null;
  career.triggeredMilestones = [];
  career.ultimatum = null;
  career.morale = Math.round((career.morale || 0) * 0.5);
  career.boardTrust = clamp(Math.round(career.boardTrust * 0.75 + 65 * 0.25), CAREER_CONFIG.minTrust, CAREER_CONFIG.maxTrust);

  return career;
}

export function getCareerPendingBadgeCount(state) {
  const career = state?.career;
  if (!career || state?.followedClubId === null) return 0;
  let count = 0;
  if (career.pendingHearing) count += 1;
  if (career.pendingEvent) count += 1;
  if (career.firedState) count += 1;
  if (!career.sponsor && getLastPlayedDateIndex(state) < 0) count += 1;
  return count;
}