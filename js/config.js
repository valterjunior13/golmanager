/* ==========================================================================
   CONFIGURAÇÕES CENTRALIZADAS, DIVISÕES ORIENTADAS A DADOS E PARÂMETROS
   Sprint 9 (v1.1): INITIAL_YEAR = 2027 e catálogo extraído para clubs-catalog.js
   (re-exportado aqui para 100% de retrocompatibilidade com jogo e Oficina).
   ========================================================================== */

export { INITIAL_CLUBS_DATA, SCORER_NAMES } from './clubs-catalog.js';

export const STORAGE_KEY = 'golmanager_save_v1';
// O modo Só Futebol tem campeonato próprio, separado do modo Completo
export const PURE_STORAGE_KEY = 'golmanager_save_futebol_v1';
export const ACTIVE_MODE_KEY = 'golmanager_modo_v1';
export const CURRENT_SAVE_VERSION = 21;
export const INITIAL_YEAR = 2027;

// Divisões orientadas a dados — 4 Séries de 20 clubes, G4/Z4
export const DIVISIONS_CONFIG = [
  {
    id: 0,
    key: 'serieA',
    name: 'Série A',
    shortName: 'A',
    clubCount: 20,
    promoteCount: 0,
    relegateCount: 4,
    targetStr: 80,
    rankDivBonus: 400
  },
  {
    id: 1,
    key: 'serieB',
    name: 'Série B',
    shortName: 'B',
    clubCount: 20,
    promoteCount: 4,
    relegateCount: 4,
    targetStr: 71,
    rankDivBonus: 220
  },
  {
    id: 2,
    key: 'serieC',
    name: 'Série C',
    shortName: 'C',
    clubCount: 20,
    promoteCount: 4,
    relegateCount: 4,
    targetStr: 62,
    rankDivBonus: 110
  },
  {
    id: 3,
    key: 'serieD',
    name: 'Série D',
    shortName: 'D',
    clubCount: 20,
    promoteCount: 4,
    relegateCount: 0,
    targetStr: 53,
    rankDivBonus: 50
  }
];

export const DIV_NAMES = DIVISIONS_CONFIG.map(d => d.name);
export const DIV_SHORT = DIVISIONS_CONFIG.map(d => d.shortName);

// 7 fases oficiais da Copa Nacional de 80 clubes
export const CUP_STAGE_NAMES = [
  '1ª Fase',
  '2ª Fase',
  '3ª Fase',
  'Oitavas de Final',
  'Quartas de Final',
  'Semifinais',
  'Grande Final'
];

// As 6 semanas sem jogo do calendário de 52. Eventos da carreira não dependem delas:
// podem acontecer em qualquer semana, com ou sem jogo.
export const SPECIAL_WEEKS = {
  reapresentacao: {
    label: 'Reapresentação do Elenco',
    summary: 'O elenco volta das férias e a Diretoria apresenta a meta do ano. Ninguém joga nesta semana.'
  },
  janela_inicio: {
    label: 'Janela de Início de Ano',
    summary: 'Última semana antes da estreia, para acertar patrocínio, mercado e cartas. Ninguém joga nesta semana.',
    offersCards: true
  },
  pausa: {
    label: 'Pausa do Meio do Ano',
    summary: 'Fim do 1º turno. Os clubes param para descansar e fazer as contas. Ninguém joga nesta semana.'
  },
  janela_meio: {
    label: 'Janela do Meio do Ano',
    summary: 'Última semana para negociar e escolher uma carta antes do returno. Ninguém joga nesta semana.',
    offersCards: true
  },
  gala: {
    label: 'Gala dos Campeões',
    summary: 'A noite em que o futebol brasileiro premia os campeões do ano.'
  },
  balanco: {
    label: 'Balanço do Ano',
    summary: 'A Diretoria compara a campanha com a meta antes de encerrar a temporada.'
  }
};

// Mantido para compatibilidade retroativa com saves legados de 32 clubes (v1–v3)
export const LEGACY_CUP_STAGE_NAMES = [
  '16-avos de Final',
  'Oitavas de Final',
  'Quartas de Final',
  'Semifinais',
  'Grande Final'
];

// 5 posturas táticas com trade-offs reais de ataque, defesa, contra-ataque e desgaste.
// Toda postura cansa: o Equilibrado chega aos 90' no limite de liveFatigueThreshold (45%),
// sem punição, e por isso continua equivalente às partidas do cálculo instantâneo.
export const TACTICS_ORDER = [
  'retranca',
  'contra_ataque',
  'equilibrado',
  'ofensivo',
  'tudo_ou_nada'
];

export const TACTICS_CONFIG = {
  retranca: {
    id: 'retranca',
    name: 'Retranca',
    shortName: 'Retranca',
    icon: '🛡️',
    hotkey: '1',
    badge: 'ATA ▼▼ | DEF ▲▲',
    summary: 'Fecha a casinha e poupa o fôlego. Ótima para segurar vantagem no fim; o jogo todo assim rende pouco.',
    atkMult: 0.55,
    oppAtkMult: 0.60,
    counterBonus: 0,
    fatiguePerMin: 0.30,
    riskLevel: 1
  },
  contra_ataque: {
    id: 'contra_ataque',
    name: 'Contra-ataque',
    shortName: 'Contra-atq',
    icon: '⚡',
    hotkey: '2',
    badge: 'DEF ▲ | Contra ▲',
    summary: 'Linhas compactas e saída em velocidade. Pune rival mais forte, que joga aberto ou que corre atrás do placar; fora disso, ataca menos.',
    atkMult: 0.84,
    oppAtkMult: 0.88,
    counterBonus: 0.20,
    fatiguePerMin: 0.45,
    riskLevel: 2
  },
  equilibrado: {
    id: 'equilibrado',
    name: 'Equilibrado',
    shortName: 'Equilibrado',
    icon: '⚖️',
    hotkey: '3',
    badge: 'ATA ▬ | DEF ▬',
    summary: 'Padrão natural do time. Aguenta os 90 minutos sem perder rendimento.',
    atkMult: 1.00,
    oppAtkMult: 1.00,
    counterBonus: 0,
    fatiguePerMin: 0.50,
    riskLevel: 3
  },
  ofensivo: {
    id: 'ofensivo',
    name: 'Ofensivo',
    shortName: 'Ofensivo',
    icon: '⚔️',
    hotkey: '4',
    badge: 'ATA ▲ | DEF ▼',
    summary: 'Adianta a marcação para buscar o gol, mas concede espaço nas costas da zaga e cansa no 2º tempo.',
    atkMult: 1.30,
    oppAtkMult: 1.25,
    counterBonus: 0,
    fatiguePerMin: 0.90,
    riskLevel: 4
  },
  tudo_ou_nada: {
    id: 'tudo_ou_nada',
    name: 'Tudo ou Nada',
    shortName: 'Tudo ou Nada',
    icon: '🔥',
    hotkey: '5',
    badge: '1 vez por jogo | 20 min',
    summary: 'Faca de dois gumes, uma vez por jogo e por 20 minutos: o time pode pegar fogo e virar, ou desandar e levar uma goleada. Depois, joga exposto até o fim.',
    // Média dos dois desfechos, para a calculadora. Em jogo, valem os números de js/all-in.js
    atkMult: 2.52,
    oppAtkMult: 2.58,
    counterBonus: 0,
    fatiguePerMin: 1.20,
    riskLevel: 5
  }
};

// Parâmetros centralizados do motor de simulação
export const ENGINE_CONFIG = {
  // Mando de campo e expectativas base de gols (lambda)
  homeAdvantage: 3.2,
  homeBaseLambda: 1.32,
  awayBaseLambda: 1.15,
  neutralBaseLambda: 1.23,

  // Sensibilidade à diferença de força
  diffMultiplierHome: 0.042,
  diffMultiplierAway: 0.038,
  diffMultiplierNeutral: 0.040,

  // Piso de expectativa de gols
  minLambdaHome: 0.28,
  minLambdaAway: 0.25,
  minLambdaNeutral: 0.26,

  // Variância aleatória da partida (zebras)
  noiseAmplitude: 0.55,
  awayNoiseFactor: 0.7,
  maxGoalsPerTeam: 7,

  // Motor minuto a minuto (Tela de Partida do clube acompanhado)
  liveFatigueThreshold: 45,
  liveFatigueAtkPenaltyMax: 0.14,
  liveFatigueDefPenaltyMax: 0.125,
  liveChanceMultiplier: 3.1,
  liveYellowCardProbPerMin: 0.014,
  liveRedCardProbPerMin: 0.0005,
  liveRedCardAtkMult: 0.76,
  liveRedCardOppAtkMult: 1.28,

  // Fase recente (últimos 5 jogos na liga)
  formWindow: 5,
  formWinBonus: 0.8,
  formLossPenalty: 0.7,

  // Disputa de pênaltis
  penaltyRegularProb: 0.76,
  penaltySuddenDeathProb: 0.75,

  // Evolução anual de força entre temporadas
  minStrength: 44,
  maxStrength: 92,
  meanReversionFactor: 0.22,
  annualNoiseSpread: 5.2,
  annualNoiseOffset: 0.48,
  titleStrBonus: 2.2,
  promotionStrBonus: 2.0,
  relegationStrPenalty: 2.2,

  // Ranking Nacional
  rankDecayFactor: 0.82,
  rankSerieAChampBonus: 300,
  rankCupChampBonus: 260,
  rankCupRunnerUpBonus: 130,
  rankSupercupChampBonus: 90
};

// Parâmetros do Modo Carreira: Diretoria, Moral, Finanças, Upgrades e Cartas
export const CAREER_CONFIG = {
  initialTrust: 65,
  minTrust: 0,
  maxTrust: 100,
  minMorale: -10,
  maxMorale: 10,
  maxCardsInHand: 4,
  cardChoiceSize: 3,
  maxLedgerEntries: 10,

  // Limiares de crise e blindagem contra fuga de demissão
  criticalTrustThreshold: 20,
  transferBlockTrustThreshold: 25,
  transferLeakTrustPenalty: 8,
  transferCooldownDates: 3,

  // Teto rígido de impacto combinado sobre a força do clube comandado
  maxCombinedStrMod: 4.5,
  moraleStrFactor: 0.20,
  ctStrPerLevel: 0.45,
  dmFatigueReductionPerLevel: 0.10,
  stadiumGateBonusPerLevel: 0.16,
  scoutSaleBonusPerLevel: 0.15,

  // Metas extras do ano e pedido da reunião de fim de ano (js/board-goals.js)
  extraGoal: { prizeShare: 0.2, trustMet: 4, trustMissed: 2 },
  yearRequest: { cashShare: 0.2, trustBonus: 10, moraleBonus: 4, boldTargetShare: 0.6, boldPrizeShare: 3 },

  // Folha acompanha o cofre cheio: parte do que passa de `freeCashMult` vezes o caixa inicial, por rodada
  raisePressure: { freeCashMult: 3, sharePerRound: 0.01 },

  // Estádio: público mostrado na tela e preço do ingresso
  stadium: { capacityByDiv: [32000, 18000, 10000, 5000], capacityPerLevel: 0.35, baseOccupancy: 0.62 },
  ticketPrices: {
    popular: {
      id: 'popular',
      label: 'Popular',
      gateMult: 0.85,
      crowdMult: 1.3,
      moraleOnWin: 1,
      moraleOnSlip: 0,
      hint: 'Renda 15% menor. Vitória em casa rende 1 ponto extra de Moral.'
    },
    normal: {
      id: 'normal',
      label: 'Normal',
      gateMult: 1,
      crowdMult: 1,
      moraleOnWin: 0,
      moraleOnSlip: 0,
      hint: 'Renda normal, sem reação da torcida.'
    },
    caro: {
      id: 'caro',
      label: 'Caro',
      gateMult: 1.15,
      crowdMult: 0.8,
      moraleOnWin: 0,
      moraleOnSlip: 1,
      hint: 'Renda 15% maior. Sem vitória em casa, a torcida cobra: 1 ponto a menos de Moral.'
    }
  },

  // Transmissão: salário do técnico por jogo e preço de cada equipamento (R$ mil, do bolso dele)
  broadcast: { salaryByDiv: [10, 7, 5, 4], prices: [0, 40, 120, 250, 500] },

  // Escalas econômicas por divisão (valores em R$ mil)
  divEconomy: [
    {
      div: 0,
      startingCash: 4200,
      baseGateReceipt: 380,
      cupGateBonus: 160,
      baseOperatingCost: 245,
      sponsorScale: 1.00,
      upgradeScale: 1.00,
      marketScale: 1.00,
      prizeChampion: 3200,
      prizeTarget: 1300
    },
    {
      div: 1,
      startingCash: 2100,
      baseGateReceipt: 190,
      cupGateBonus: 100,
      baseOperatingCost: 120,
      sponsorScale: 0.52,
      upgradeScale: 0.54,
      marketScale: 0.52,
      prizeChampion: 1600,
      prizeTarget: 750
    },
    {
      div: 2,
      startingCash: 1050,
      baseGateReceipt: 96,
      cupGateBonus: 65,
      baseOperatingCost: 63,
      sponsorScale: 0.27,
      upgradeScale: 0.30,
      marketScale: 0.27,
      prizeChampion: 850,
      prizeTarget: 420
    },
    {
      div: 3,
      startingCash: 540,
      baseGateReceipt: 50,
      cupGateBonus: 45,
      baseOperatingCost: 32,
      sponsorScale: 0.15,
      upgradeScale: 0.17,
      marketScale: 0.15,
      prizeChampion: 450,
      prizeTarget: 220
    }
  ],

  cupStageWinPrize: [70, 120, 220, 380, 620, 1000, 1800],

  upgrades: {
    ct: {
      id: 'ct',
      name: 'Centro de Treinamento',
      shortName: 'CT',
      iconKey: 'upgrade',
      maxLevel: 4,
      baseCosts: [0, 1400, 2400, 3800],
      extraOpCostPerLevel: 26,
      effectLabel: '+0,45 força efetiva por nível e atenua desfalques.'
    },
    dm: {
      id: 'dm',
      name: 'DM & Fisiologia',
      shortName: 'DM',
      iconKey: 'shield',
      maxLevel: 4,
      baseCosts: [0, 1100, 1900, 3100],
      extraOpCostPerLevel: 20,
      effectLabel: '-10% de desgaste físico na Tela de Partida por nível.'
    },
    stadium: {
      id: 'stadium',
      name: 'Estádio & Sócio',
      shortName: 'Estádio',
      iconKey: 'stadium',
      maxLevel: 4,
      baseCosts: [0, 1500, 2600, 4200],
      extraOpCostPerLevel: 24,
      effectLabel: '+16% de receita de bilheteria em casa por nível.'
    },
    scout: {
      id: 'scout',
      name: 'Base & Scout',
      shortName: 'Base',
      iconKey: 'star',
      maxLevel: 4,
      baseCosts: [0, 1200, 2100, 3400],
      extraOpCostPerLevel: 18,
      effectLabel: '+15% na venda de promessas e melhores ofertas de mercado.'
    }
  },

  sponsorTemplates: [
    {
      id: 'safe',
      tierLabel: 'Fixo Seguro',
      brands: ['Banco Grana Certa', 'Supermercados Preço Justo', 'Tintas Pinta Tudo'],
      perRoundBase: 145,
      goalBonusBase: 450,
      missPenaltyBase: 0,
      desc: 'Fluxo previsível toda rodada, sem multa caso a campanha oscile.'
    },
    {
      id: 'balanced',
      tierLabel: 'Misto c/ Meta',
      brands: ['Guaraná Chute Certo', 'Pneus Carecaço', 'Construtora Cimento Forte'],
      perRoundBase: 125,
      goalBonusBase: 2100,
      missPenaltyBase: 320,
      desc: 'Cota mensal moderada e prêmio forte se atingir a expectativa da diretoria.'
    },
    {
      id: 'aggressive',
      tierLabel: 'Performance Alta',
      brands: ['Churrascaria Boi na Linha', 'Energético Vira-Lata', 'Cervejaria Caneco Cheio'],
      perRoundBase: 95,
      goalBonusBase: 4600,
      missPenaltyBase: 780,
      desc: 'Aposta ousada: bolada pesada se bater a meta, mas corte duro no caixa se falhar.'
    }
  ],

  cardsCatalog: {
    bicho_vestiario: {
      id: 'bicho_vestiario',
      name: 'Bicho de Vestiário',
      kind: 'match',
      iconKey: 'coin',
      badge: 'PRÓX. JOGO',
      summary: 'Impulsiona o ataque (+1,0 força e +10% volume ofensivo) na próxima partida.',
      strBonus: 1.0,
      atkMult: 1.10,
      oppAtkMult: 1.02,
      fatigueMult: 1.0,
      redCardMult: 1.0
    },
    treino_fechado: {
      id: 'treino_fechado',
      name: 'Treino Fechado',
      kind: 'match',
      iconKey: 'tactic_counter',
      badge: 'PRÓX. JOGO',
      summary: 'Reduz em 35% o desgaste físico e dá +0,6 de organização na próxima partida.',
      strBonus: 0.6,
      atkMult: 1.0,
      oppAtkMult: 0.97,
      fatigueMult: 0.65,
      redCardMult: 1.0
    },
    bastidores: {
      id: 'bastidores',
      name: 'Pressão de Bastidores',
      kind: 'match',
      iconKey: 'briefcase',
      badge: 'PRÓX. JOGO',
      summary: 'Proteção defensiva (-10% ataque rival) e reduz risco de expulsão no próximo jogo.',
      strBonus: 0.4,
      atkMult: 1.0,
      oppAtkMult: 0.90,
      fatigueMult: 1.0,
      redCardMult: 0.45
    },
    palestra_fogo: {
      id: 'palestra_fogo',
      name: 'Palestra de Vestiário',
      kind: 'instant',
      iconKey: 'morale',
      badge: 'USO IMEDIATO',
      summary: 'Eleva imediatamente a Moral do Grupo em +3 pontos.'
    },
    dm_relampago: {
      id: 'dm_relampago',
      name: 'DM Relâmpago',
      kind: 'instant',
      iconKey: 'shield',
      badge: 'USO IMEDIATO',
      summary: 'Remove 1 efeito negativo ativo (desfalque ou veto tático) ou dá +2 Moral.'
    },
    blindagem_politica: {
      id: 'blindagem_politica',
      name: 'Blindagem Política',
      kind: 'instant',
      needsFiring: true,
      iconKey: 'contract',
      badge: 'USO / AUDIÊNCIA',
      summary: '+10 Confiança agora — ou guarde para turbinar sua defesa numa Audiência de Demissão.'
    },
    espirito_copa: {
      id: 'espirito_copa',
      name: 'Espírito de Copa',
      kind: 'match',
      onlyIn: 'cup',
      iconKey: 'trophy-cup',
      badge: 'PRÓX. JOGO DE COPA',
      summary: '+1,5 de força, só em jogo da Copa ou da Supercopa.',
      strBonus: 1.5
    },
    casa_cheia: {
      id: 'casa_cheia',
      name: 'Casa Cheia',
      kind: 'match',
      onlyIn: 'home',
      iconKey: 'stadium',
      badge: 'PRÓX. JOGO EM CASA',
      summary: 'Dobra a bilheteria do próximo jogo em casa.',
      gateMult: 2
    },
    ingresso_barato: {
      id: 'ingresso_barato',
      name: 'Ingresso a Preço de Pão',
      kind: 'match',
      onlyIn: 'home',
      iconKey: 'coin',
      badge: 'PRÓX. JOGO EM CASA',
      summary: '+1,2 de força no próximo jogo em casa, com metade da bilheteria.',
      strBonus: 1.2,
      gateMult: 0.5
    },
    adiar_reuniao: {
      id: 'adiar_reuniao',
      name: 'Adiar a Reunião',
      kind: 'instant',
      needsFiring: true,
      iconKey: 'clock',
      badge: 'USO IMEDIATO',
      summary: 'Nenhuma audiência de demissão nas próximas 4 semanas com jogo.',
      protectedWeeks: 4
    }
  }
};