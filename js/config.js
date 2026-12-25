/* ==========================================================================
   CONFIGURAÇÕES CENTRALIZADAS, DIVISÕES ORIENTADAS A DADOS E CATÁLOGO BASE
   ========================================================================== */

export const STORAGE_KEY = 'golmanager_save_v1';
export const CURRENT_SAVE_VERSION = 7;
export const INITIAL_YEAR = 2026;

// Divisões orientadas a dados — Expansão Sprint 3 (4 Séries de 20 clubes, G4/Z4)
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

// 7 fases oficiais da Copa Nacional de 80 clubes (Sprint 3)
export const CUP_STAGE_NAMES = [
  '1ª Fase',
  '2ª Fase',
  '3ª Fase',
  'Oitavas de Final',
  'Quartas de Final',
  'Semifinais',
  'Grande Final'
];

// Mantido para compatibilidade retroativa com saves legados de 32 clubes (v1–v3)
export const LEGACY_CUP_STAGE_NAMES = [
  '16-avos de Final',
  'Oitavas de Final',
  'Quartas de Final',
  'Semifinais',
  'Grande Final'
];

// 5 posturas táticas com trade-offs reais de ataque, defesa, contra-ataque e desgaste (Sprint 5)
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
    summary: 'Fecha a casinha. Ótima para segurar vantagem no fim; usada cedo demais chama pressão.',
    atkMult: 0.62,
    oppAtkMult: 0.68,
    counterBonus: 0,
    fatiguePerMin: -0.45,
    riskLevel: 1
  },
  contra_ataque: {
    id: 'contra_ataque',
    name: 'Contra-ataque',
    shortName: 'Contra-atq',
    icon: '⚡',
    hotkey: '2',
    badge: 'DEF ▲ | Contra ▲',
    summary: 'Linhas compactas e saída em velocidade. Pune adversários mais fortes ou abertos.',
    atkMult: 0.90,
    oppAtkMult: 0.86,
    counterBonus: 0.24,
    fatiguePerMin: -0.15,
    riskLevel: 2
  },
  equilibrado: {
    id: 'equilibrado',
    name: 'Equilibrado',
    shortName: 'Equilibrado',
    icon: '⚖️',
    hotkey: '3',
    badge: 'ATA ▬ | DEF ▬',
    summary: 'Padrão natural do time. Mantém consistência sem sacrificar fôlego.',
    atkMult: 1.00,
    oppAtkMult: 1.00,
    counterBonus: 0,
    fatiguePerMin: -0.30,
    riskLevel: 3
  },
  ofensivo: {
    id: 'ofensivo',
    name: 'Ofensivo',
    shortName: 'Ofensivo',
    icon: '⚔️',
    hotkey: '4',
    badge: 'ATA ▲ | DEF ▼',
    summary: 'Adianta a marcação para buscar o gol, mas concede espaço nas costas da zaga.',
    atkMult: 1.24,
    oppAtkMult: 1.20,
    counterBonus: 0,
    fatiguePerMin: 0.85,
    riskLevel: 4
  },
  tudo_ou_nada: {
    id: 'tudo_ou_nada',
    name: 'Tudo ou Nada',
    shortName: 'Tudo ou Nada',
    icon: '🔥',
    hotkey: '5',
    badge: 'ATA ▲▲ | DEF ▼▼ | Fôlego ▼',
    summary: 'Abafa total! Dispara o volume ofensivo, mas cansa rápido e escancara a defesa.',
    atkMult: 1.50,
    oppAtkMult: 1.56,
    counterBonus: 0,
    fatiguePerMin: 2.35,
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

  // Motor minuto a minuto (Tela de Partida do clube acompanhado — Sprint 5)
  liveFatigueThreshold: 45,
  liveFatigueAtkPenaltyMax: 0.28,
  liveFatigueDefPenaltyMax: 0.25,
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

// Parâmetros do Modo Carreira: Diretoria, Moral, Finanças, Upgrades e Cartas (Sprint 8 — v1.0)
export const CAREER_CONFIG = {
  initialTrust: 65,
  minTrust: 0,
  maxTrust: 100,
  minMorale: -10,
  maxMorale: 10,
  maxCardsInHand: 4,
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

  // Escalas econômicas por divisão (valores em R$ mil)
  divEconomy: [
    {
      div: 0,
      startingCash: 4200,
      baseGateReceipt: 380,
      cupGateBonus: 160,
      baseOperatingCost: 220,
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
      baseOperatingCost: 110,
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
      baseOperatingCost: 56,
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
      baseOperatingCost: 28,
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
      goalBonusBase: 1350,
      missPenaltyBase: 320,
      desc: 'Cota mensal moderada e prêmio forte se atingir a expectativa da diretoria.'
    },
    {
      id: 'aggressive',
      tierLabel: 'Performance Alta',
      brands: ['Churrascaria Boi na Linha', 'Energético Vira-Lata', 'Cervejaria Caneco Cheio'],
      perRoundBase: 95,
      goalBonusBase: 2650,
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
      iconKey: 'contract',
      badge: 'USO / AUDIÊNCIA',
      summary: '+10 Confiança agora — ou guarde para turbinar sua defesa numa Audiência de Demissão.'
    }
  }
};

// 80 Clubes brasileiros fictícios (20 por série — 32 originais preservados + 48 novos no mesmo padrão)
export const INITIAL_CLUBS_DATA = [
  // =========================================================================
  // SÉRIE A (20 clubes — Força 73 a 85)
  // =========================================================================
  {
    id: 0, name: 'Atlético Paulista', abbr: 'ATP', city: 'São Paulo/SP', div: 0, str: 85,
    crest: { shape: 'pointed', c1: '#d90429', c2: '#111827', c3: '#f8fafc', pat: 'stripes', symbol: 'star', symbolColor: '#facc15', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 1, name: 'Real Guanabara', abbr: 'RGU', city: 'Rio de Janeiro/RJ', div: 0, str: 84,
    crest: { shape: 'classic', c1: '#1d4ed8', c2: '#f8fafc', c3: '#facc15', pat: 'sash', symbol: 'crown', symbolColor: '#facc15', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 2, name: 'Esporte Mineiro', abbr: 'EMI', city: 'Belo Horizonte/MG', div: 0, str: 83,
    crest: { shape: 'shield', c1: '#111827', c2: '#f8fafc', c3: '#111827', pat: 'stripes', symbol: 'mountain', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 3, name: 'Grêmio Pampa', abbr: 'GPA', city: 'Porto Alegre/RS', div: 0, str: 82,
    crest: { shape: 'round', c1: '#0284c7', c2: '#0f172a', c3: '#f8fafc', pat: 'tricolor-h', symbol: 'ball', symbolColor: '#ffffff', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 4, name: 'Botânica Carioca', abbr: 'BOT', city: 'Rio de Janeiro/RJ', div: 0, str: 82,
    crest: { shape: 'classic', c1: '#111827', c2: '#f8fafc', c3: '#94a3b8', pat: 'halves', symbol: 'star', symbolColor: '#ffffff', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 5, name: 'Palmeiral FC', abbr: 'PAL', city: 'Campinas/SP', div: 0, str: 81,
    crest: { shape: 'round', c1: '#15803d', c2: '#f8fafc', c3: '#14532d', pat: 'border', symbol: 'star', symbolColor: '#f8fafc', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 6, name: 'Bandeirantes FC', abbr: 'BAN', city: 'São Paulo/SP', div: 0, str: 81,
    crest: { shape: 'pentagon', c1: '#dc2626', c2: '#ffffff', c3: '#111827', pat: 'tricolor-h', symbol: 'shield-mini', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 7, name: 'Celeste das Gerais', abbr: 'CEL', city: 'Belo Horizonte/MG', div: 0, str: 80,
    crest: { shape: 'round', c1: '#0369a1', c2: '#ffffff', c3: '#0c4a6e', pat: 'solid', symbol: 'star', symbolColor: '#ffffff', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 8, name: 'Colorado dos Pampas', abbr: 'COL', city: 'Porto Alegre/RS', div: 0, str: 80,
    crest: { shape: 'round', c1: '#dc2626', c2: '#ffffff', c3: '#991b1b', pat: 'border', symbol: 'flame', symbolColor: '#ffffff', textMode: 'band', borderColor: '#ffffff' }
  },
  {
    id: 9, name: 'Bahia de Todos', abbr: 'BTD', city: 'Salvador/BA', div: 0, str: 79,
    crest: { shape: 'round', c1: '#2563eb', c2: '#ffffff', c3: '#ef4444', pat: 'tricolor-v', symbol: 'wave', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 10, name: 'Laranjal EC', abbr: 'LAR', city: 'Rio de Janeiro/RJ', div: 0, str: 79,
    crest: { shape: 'shield', c1: '#881337', c2: '#15803d', c3: '#f8fafc', pat: 'tricolor-v', symbol: 'crown', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 11, name: 'Araucária AC', abbr: 'ARA', city: 'Curitiba/PR', div: 0, str: 78,
    crest: { shape: 'modern', c1: '#b91c1c', c2: '#111827', c3: '#f8fafc', pat: 'sash-rev', symbol: 'tree', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 12, name: 'Pinheiros do Sul', abbr: 'PIN', city: 'Curitiba/PR', div: 0, str: 77,
    crest: { shape: 'round', c1: '#047857', c2: '#ffffff', c3: '#064e3b', pat: 'hoops', symbol: 'tree', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#ffffff' }
  },
  {
    id: 13, name: 'Estrela do Atlântico', abbr: 'EAT', city: 'Fortaleza/CE', div: 0, str: 77,
    crest: { shape: 'pentagon', c1: '#1d4ed8', c2: '#dc2626', c3: '#ffffff', pat: 'tricolor-h', symbol: 'star', symbolColor: '#facc15', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 14, name: 'Recife Sporting', abbr: 'REC', city: 'Recife/PE', div: 0, str: 76,
    crest: { shape: 'classic', c1: '#dc2626', c2: '#111827', c3: '#facc15', pat: 'hoops', symbol: 'crown', symbolColor: '#facc15', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 15, name: 'Bragança Paulista AC', abbr: 'BPA', city: 'Bragança Paulista/SP', div: 0, str: 76,
    crest: { shape: 'modern', c1: '#f8fafc', c2: '#dc2626', c3: '#1e3a8a', pat: 'halves-h', symbol: 'bolt', symbolColor: '#facc15', textMode: 'band', borderColor: '#dc2626' }
  },
  {
    id: 16, name: 'Forte da Barra EC', abbr: 'FBA', city: 'Salvador/BA', div: 0, str: 75,
    crest: { shape: 'shield', c1: '#dc2626', c2: '#111827', c3: '#f8fafc', pat: 'hoops', symbol: 'anchor', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 17, name: 'Serra Dourada FC', abbr: 'SDO', city: 'Goiânia/GO', div: 0, str: 74,
    crest: { shape: 'pointed', c1: '#047857', c2: '#f8fafc', c3: '#facc15', pat: 'sash', symbol: 'sun', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 18, name: 'Maré Alta SC', abbr: 'MAR', city: 'Santos/SP', div: 0, str: 74,
    crest: { shape: 'classic', c1: '#0f172a', c2: '#ffffff', c3: '#38bdf8', pat: 'sash', symbol: 'wave', symbolColor: '#38bdf8', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 19, name: 'Vale do Paraíba EC', abbr: 'VPA', city: 'São José dos Campos/SP', div: 0, str: 73,
    crest: { shape: 'diamond', c1: '#1e40af', c2: '#facc15', c3: '#f8fafc', pat: 'quarters', symbol: 'wings', symbolColor: '#ffffff', textMode: 'band', borderColor: '#facc15' }
  },

  // =========================================================================
  // SÉRIE B (20 clubes — Força 65 a 75)
  // =========================================================================
  {
    id: 20, name: 'Sol Nascente EC', abbr: 'SOL', city: 'Fortaleza/CE', div: 1, str: 75,
    crest: { shape: 'pointed', c1: '#ea580c', c2: '#1e3a8a', c3: '#facc15', pat: 'chevron', symbol: 'sun', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 21, name: 'Cerrado Dourado', abbr: 'CER', city: 'Goiânia/GO', div: 1, str: 74,
    crest: { shape: 'pentagon', c1: '#16a34a', c2: '#facc15', c3: '#14532d', pat: 'halves', symbol: 'sun', symbolColor: '#ffffff', textMode: 'top', borderColor: '#facc15' }
  },
  {
    id: 22, name: 'Ilha Bela FC', abbr: 'ILH', city: 'Florianópolis/SC', div: 1, str: 73,
    crest: { shape: 'shield', c1: '#0ea5e9', c2: '#ffffff', c3: '#0369a1', pat: 'stripes', symbol: 'wave', symbolColor: '#ffffff', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 23, name: 'Ponte Nova AC', abbr: 'PNV', city: 'Campinas/SP', div: 1, str: 73,
    crest: { shape: 'pointed', c1: '#ffffff', c2: '#111827', c3: '#111827', pat: 'sash', symbol: 'ball', symbolColor: '#111827', textMode: 'top', borderColor: '#94a3b8' }
  },
  {
    id: 24, name: 'Vila do Porto', abbr: 'VPO', city: 'Santos/SP', div: 1, str: 72,
    crest: { shape: 'pentagon', c1: '#f8fafc', c2: '#111827', c3: '#111827', pat: 'pinstripes', symbol: 'anchor', symbolColor: '#111827', textMode: 'top', borderColor: '#94a3b8' }
  },
  {
    id: 25, name: 'Chapada Verde FC', abbr: 'CVE', city: 'Chapecó/SC', div: 1, str: 72,
    crest: { shape: 'round', c1: '#15803d', c2: '#ffffff', c3: '#14532d', pat: 'solid', symbol: 'tree', symbolColor: '#ffffff', textMode: 'band', borderColor: '#ffffff' }
  },
  {
    id: 26, name: 'União Amazônica', abbr: 'UAM', city: 'Manaus/AM', div: 1, str: 71,
    crest: { shape: 'modern', c1: '#059669', c2: '#f59e0b', c3: '#064e3b', pat: 'sash', symbol: 'flame', symbolColor: '#fef08a', textMode: 'band', borderColor: '#f59e0b' }
  },
  {
    id: 27, name: 'Encontro das Águas FC', abbr: 'EDA', city: 'Manaus/AM', div: 1, str: 71,
    crest: { shape: 'shield', c1: '#0f172a', c2: '#0ea5e9', c3: '#f59e0b', pat: 'halves', symbol: 'wave', symbolColor: '#facc15', textMode: 'band', borderColor: '#38bdf8' }
  },
  {
    id: 28, name: 'Capibaribe FC', abbr: 'CPB', city: 'Recife/PE', div: 1, str: 71,
    crest: { shape: 'classic', c1: '#dc2626', c2: '#ffffff', c3: '#991b1b', pat: 'stripes', symbol: 'anchor', symbolColor: '#ffffff', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 29, name: 'Estrela do Pará', abbr: 'EPA', city: 'Belém/PA', div: 1, str: 70,
    crest: { shape: 'shield', c1: '#0369a1', c2: '#e2e8f0', c3: '#0c4a6e', pat: 'hoops', symbol: 'star', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 30, name: 'Lagoa Azul EC', abbr: 'LAZ', city: 'Florianópolis/SC', div: 1, str: 70,
    crest: { shape: 'round', c1: '#1d4ed8', c2: '#38bdf8', c3: '#ffffff', pat: 'halves-h', symbol: 'wave', symbolColor: '#ffffff', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 31, name: 'Planalto Central', abbr: 'PLC', city: 'Brasília/DF', div: 1, str: 69,
    crest: { shape: 'diamond', c1: '#eab308', c2: '#15803d', c3: '#1e3a8a', pat: 'quarters', symbol: 'shield-mini', symbolColor: '#ffffff', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 32, name: 'Ponta Alta EC', abbr: 'PTA', city: 'Ponta Grossa/PR', div: 1, str: 69,
    crest: { shape: 'pointed', c1: '#111827', c2: '#f8fafc', c3: '#64748b', pat: 'hoops', symbol: 'bolt', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 33, name: 'Vila Rica AC', abbr: 'VRI', city: 'Ouro Preto/MG', div: 1, str: 69,
    crest: { shape: 'classic', c1: '#b45309', c2: '#111827', c3: '#facc15', pat: 'border', symbol: 'crown', symbolColor: '#facc15', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 34, name: 'Serra Gaúcha EC', abbr: 'SGA', city: 'Caxias do Sul/RS', div: 1, str: 68,
    crest: { shape: 'classic', c1: '#991b1b', c2: '#f8fafc', c3: '#14532d', pat: 'tricolor-v', symbol: 'mountain', symbolColor: '#ffffff', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 35, name: 'Horizonte Paulista', abbr: 'HOR', city: 'Novo Horizonte/SP', div: 1, str: 68,
    crest: { shape: 'modern', c1: '#eab308', c2: '#111827', c3: '#fef08a', pat: 'sash-rev', symbol: 'sun', symbolColor: '#111827', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 36, name: 'Pontal do Sol FC', abbr: 'PSO', city: 'Maceió/AL', div: 1, str: 67,
    crest: { shape: 'pointed', c1: '#dc2626', c2: '#ffffff', c3: '#1e3a8a', pat: 'chevron', symbol: 'sun', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 37, name: 'Baía do Guajará EC', abbr: 'GUA', city: 'Belém/PA', div: 1, str: 67,
    crest: { shape: 'shield', c1: '#1e3a8a', c2: '#f8fafc', c3: '#0284c7', pat: 'pinstripes', symbol: 'anchor', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 38, name: 'Monte Alto SC', abbr: 'MAL', city: 'Mirassol/SP', div: 1, str: 66,
    crest: { shape: 'pentagon', c1: '#facc15', c2: '#15803d', c3: '#14532d', pat: 'stripes', symbol: 'star', symbolColor: '#ffffff', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 39, name: 'Vale do Aço FC', abbr: 'VAC', city: 'Ipatinga/MG', div: 1, str: 65,
    crest: { shape: 'modern', c1: '#047857', c2: '#0f172a', c3: '#e2e8f0', pat: 'cross', symbol: 'shield-mini', symbolColor: '#facc15', textMode: 'band', borderColor: '#e2e8f0' }
  },

  // =========================================================================
  // SÉRIE C (20 clubes — Força 57 a 66)
  // =========================================================================
  {
    id: 40, name: 'Costa Capixaba', abbr: 'CAP', city: 'Vitória/ES', div: 2, str: 66,
    crest: { shape: 'shield', c1: '#7c3aed', c2: '#f8fafc', c3: '#4c1d95', pat: 'halves', symbol: 'anchor', symbolColor: '#facc15', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 41, name: 'Dunas Potiguares', abbr: 'DUN', city: 'Natal/RN', div: 2, str: 65,
    crest: { shape: 'pointed', c1: '#e11d48', c2: '#f8fafc', c3: '#881337', pat: 'sash', symbol: 'sun', symbolColor: '#fde047', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 42, name: 'Pantanal FC', abbr: 'PAN', city: 'Cuiabá/MT', div: 2, str: 64,
    crest: { shape: 'modern', c1: '#ca8a04', c2: '#14532d', c3: '#14532d', pat: 'border', symbol: 'wings', symbolColor: '#fef08a', textMode: 'top', borderColor: '#facc15' }
  },
  {
    id: 43, name: 'Catanduvas EC', abbr: 'CAT', city: 'Cascavel/PR', div: 2, str: 64,
    crest: { shape: 'pointed', c1: '#eab308', c2: '#111827', c3: '#f8fafc', pat: 'stripes', symbol: 'bolt', symbolColor: '#facc15', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 44, name: 'Lagoas Alagoanas', abbr: 'LAG', city: 'Maceió/AL', div: 2, str: 63,
    crest: { shape: 'round', c1: '#2563eb', c2: '#ffffff', c3: '#1e40af', pat: 'hoops', symbol: 'wave', symbolColor: '#38bdf8', textMode: 'band', borderColor: '#ffffff' }
  },
  {
    id: 45, name: 'Serra do Mar AC', abbr: 'SMA', city: 'Blumenau/SC', div: 2, str: 63,
    crest: { shape: 'classic', c1: '#991b1b', c2: '#ffffff', c3: '#15803d', pat: 'tricolor-h', symbol: 'mountain', symbolColor: '#facc15', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 46, name: 'Agreste Pernambucano', abbr: 'AGR', city: 'Caruaru/PE', div: 2, str: 63,
    crest: { shape: 'pentagon', c1: '#111827', c2: '#f8fafc', c3: '#dc2626', pat: 'chevron', symbol: 'sun', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 47, name: 'Norte Maranhão', abbr: 'NMA', city: 'São Luís/MA', div: 2, str: 62,
    crest: { shape: 'pentagon', c1: '#dc2626', c2: '#16a34a', c3: '#facc15', pat: 'tricolor-h', symbol: 'star', symbolColor: '#ffffff', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 48, name: 'Lagos Fluminense', abbr: 'LFL', city: 'Cabo Frio/RJ', div: 2, str: 62,
    crest: { shape: 'round', c1: '#0284c7', c2: '#facc15', c3: '#ffffff', pat: 'sash', symbol: 'wave', symbolColor: '#ffffff', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 49, name: 'Sorocaba Real', abbr: 'SOR', city: 'Sorocaba/SP', div: 2, str: 62,
    crest: { shape: 'shield', c1: '#1d4ed8', c2: '#f8fafc', c3: '#1e293b', pat: 'quarters', symbol: 'crown', symbolColor: '#facc15', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 50, name: 'Triângulo Mineiro', abbr: 'TRI', city: 'Uberlândia/MG', div: 2, str: 61,
    crest: { shape: 'diamond', c1: '#15803d', c2: '#f8fafc', c3: '#dc2626', pat: 'quarters', symbol: 'none', symbolColor: '#ffffff', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 51, name: 'Maringá Norte SC', abbr: 'MNO', city: 'Maringá/PR', div: 2, str: 61,
    crest: { shape: 'modern', c1: '#15803d', c2: '#111827', c3: '#f8fafc', pat: 'tricolor-v', symbol: 'tree', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 52, name: 'Vale do Itajaí', abbr: 'VIT', city: 'Joinville/SC', div: 2, str: 60,
    crest: { shape: 'classic', c1: '#111827', c2: '#dc2626', c3: '#f8fafc', pat: 'tricolor-v', symbol: 'bolt', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 53, name: 'Feira Central EC', abbr: 'FCE', city: 'Feira de Santana/BA', div: 2, str: 60,
    crest: { shape: 'pointed', c1: '#16a34a', c2: '#ffffff', c3: '#facc15', pat: 'hoops', symbol: 'ball', symbolColor: '#facc15', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 54, name: 'Acreano do Norte', abbr: 'ACN', city: 'Rio Branco/AC', div: 2, str: 60,
    crest: { shape: 'shield', c1: '#15803d', c2: '#facc15', c3: '#dc2626', pat: 'sash-rev', symbol: 'star', symbolColor: '#dc2626', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 55, name: 'Oeste Paranaense', abbr: 'OPR', city: 'Londrina/PR', div: 2, str: 59,
    crest: { shape: 'shield', c1: '#0284c7', c2: '#facc15', c3: '#0f172a', pat: 'cross', symbol: 'none', symbolColor: '#ffffff', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 56, name: 'Cariri Cearense', abbr: 'CRC', city: 'Juazeiro do Norte/CE', div: 2, str: 59,
    crest: { shape: 'pentagon', c1: '#ea580c', c2: '#ffffff', c3: '#15803d', pat: 'halves', symbol: 'flame', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 57, name: 'Borborema FC', abbr: 'BOR', city: 'Campina Grande/PB', div: 2, str: 58,
    crest: { shape: 'classic', c1: '#b91c1c', c2: '#111827', c3: '#f8fafc', pat: 'pinstripes', symbol: 'mountain', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 58, name: 'Tocantins Real', abbr: 'TOC', city: 'Palmas/TO', div: 2, str: 58,
    crest: { shape: 'diamond', c1: '#0284c7', c2: '#facc15', c3: '#ffffff', pat: 'saltire', symbol: 'sun', symbolColor: '#ffffff', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 59, name: 'Sul Fluminense AC', abbr: 'SFL', city: 'Volta Redonda/RJ', div: 2, str: 57,
    crest: { shape: 'modern', c1: '#eab308', c2: '#111827', c3: '#f8fafc', pat: 'hoops', symbol: 'shield-mini', symbolColor: '#ffffff', textMode: 'top', borderColor: '#facc15' }
  },

  // =========================================================================
  // SÉRIE D (20 clubes — Força 48 a 57)
  // =========================================================================
  {
    id: 60, name: 'Sertão Paraibano', abbr: 'SER', city: 'João Pessoa/PB', div: 3, str: 57,
    crest: { shape: 'pointed', c1: '#b91c1c', c2: '#111827', c3: '#f59e0b', pat: 'stripes', symbol: 'flame', symbolColor: '#fbbf24', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 61, name: 'Rio Sergipano', abbr: 'RSG', city: 'Aracaju/SE', div: 3, str: 56,
    crest: { shape: 'round', c1: '#0d9488', c2: '#f8fafc', c3: '#115e59', pat: 'halves-h', symbol: 'wave', symbolColor: '#ffffff', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 62, name: 'Anápolis Central', abbr: 'ANA', city: 'Anápolis/GO', div: 3, str: 56,
    crest: { shape: 'shield', c1: '#dc2626', c2: '#f8fafc', c3: '#1e3a8a', pat: 'tricolor-v', symbol: 'star', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 63, name: 'Sol do Piauí', abbr: 'SPI', city: 'Teresina/PI', div: 3, str: 55,
    crest: { shape: 'pentagon', c1: '#d97706', c2: '#1e293b', c3: '#fef08a', pat: 'chevron', symbol: 'sun', symbolColor: '#fef08a', textMode: 'top', borderColor: '#fbbf24' }
  },
  {
    id: 64, name: 'Equador Amapá', abbr: 'EQA', city: 'Macapá/AP', div: 3, str: 55,
    crest: { shape: 'round', c1: '#059669', c2: '#0284c7', c3: '#facc15', pat: 'tricolor-h', symbol: 'sun', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 65, name: 'Campo Grande AC', abbr: 'CGR', city: 'Campo Grande/MS', div: 3, str: 54,
    crest: { shape: 'modern', c1: '#4f46e5', c2: '#f8fafc', c3: '#312e81', pat: 'saltire', symbol: 'wings', symbolColor: '#ffffff', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 66, name: 'Madeira Rondônia', abbr: 'MAD', city: 'Porto Velho/RO', div: 3, str: 54,
    crest: { shape: 'pointed', c1: '#15803d', c2: '#0284c7', c3: '#facc15', pat: 'sash', symbol: 'tree', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 67, name: 'Monte Roraima SC', abbr: 'MRO', city: 'Boa Vista/RR', div: 3, str: 54,
    crest: { shape: 'pentagon', c1: '#0369a1', c2: '#f8fafc', c3: '#ea580c', pat: 'halves-h', symbol: 'mountain', symbolColor: '#ffffff', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 68, name: 'Baixada Fluminense', abbr: 'BFL', city: 'Niterói/RJ', div: 3, str: 53,
    crest: { shape: 'shield', c1: '#be123c', c2: '#fbbf24', c3: '#1e293b', pat: 'quarters', symbol: 'ball', symbolColor: '#ffffff', textMode: 'band', borderColor: '#fbbf24' }
  },
  {
    id: 69, name: 'Costa do Cacau', abbr: 'CCA', city: 'Ilhéus/BA', div: 3, str: 53,
    crest: { shape: 'classic', c1: '#78350f', c2: '#facc15', c3: '#f8fafc', pat: 'stripes', symbol: 'sun', symbolColor: '#fef08a', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 70, name: 'Litoral Norte SC', abbr: 'LNO', city: 'Itajaí/SC', div: 3, str: 53,
    crest: { shape: 'shield', c1: '#1e40af', c2: '#dc2626', c3: '#ffffff', pat: 'halves', symbol: 'anchor', symbolColor: '#ffffff', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 71, name: 'Ribeirão Preto FC', abbr: 'RPR', city: 'Ribeirão Preto/SP', div: 3, str: 52,
    crest: { shape: 'classic', c1: '#1e293b', c2: '#f59e0b', c3: '#f8fafc', pat: 'sash', symbol: 'bolt', symbolColor: '#facc15', textMode: 'band', borderColor: '#f59e0b' }
  },
  {
    id: 72, name: 'Pampa Ocidental', abbr: 'POC', city: 'Santa Maria/RS', div: 3, str: 52,
    crest: { shape: 'pointed', c1: '#991b1b', c2: '#f8fafc', c3: '#111827', pat: 'cross', symbol: 'star', symbolColor: '#facc15', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 73, name: 'Mantiqueira AC', abbr: 'MAN', city: 'Pouso Alegre/MG', div: 3, str: 52,
    crest: { shape: 'diamond', c1: '#1e3a8a', c2: '#f8fafc', c3: '#dc2626', pat: 'border', symbol: 'mountain', symbolColor: '#ffffff', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 74, name: 'Fronteira Sul', abbr: 'FSU', city: 'Pelotas/RS', div: 3, str: 51,
    crest: { shape: 'pointed', c1: '#0f766e', c2: '#facc15', c3: '#134e4a', pat: 'pinstripes', symbol: 'shield-mini', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 75, name: 'Vale do São Francisco', abbr: 'VSF', city: 'Petrolina/PE', div: 3, str: 51,
    crest: { shape: 'modern', c1: '#ea580c', c2: '#0284c7', c3: '#facc15', pat: 'chevron', symbol: 'wave', symbolColor: '#ffffff', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 76, name: 'Bauru Ferroviário', abbr: 'BFE', city: 'Bauru/SP', div: 3, str: 50,
    crest: { shape: 'classic', c1: '#7f1d1d', c2: '#f8fafc', c3: '#111827', pat: 'hoops', symbol: 'bolt', symbolColor: '#facc15', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 77, name: 'Delta do Parnaíba', abbr: 'DPA', city: 'Parnaíba/PI', div: 3, str: 50,
    crest: { shape: 'round', c1: '#0284c7', c2: '#15803d', c3: '#f8fafc', pat: 'halves', symbol: 'wave', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 78, name: 'Cachoeira FC', abbr: 'CAC', city: 'Juiz de Fora/MG', div: 3, str: 49,
    crest: { shape: 'round', c1: '#6d28d9', c2: '#38bdf8', c3: '#f8fafc', pat: 'sash-rev', symbol: 'wave', symbolColor: '#ffffff', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 79, name: 'Dourados Sul FC', abbr: 'DSU', city: 'Dourados/MS', div: 3, str: 48,
    crest: { shape: 'pentagon', c1: '#ca8a04', c2: '#0f172a', c3: '#fef08a', pat: 'pinstripes', symbol: 'wings', symbolColor: '#facc15', textMode: 'band', borderColor: '#facc15' }
  }
];

// Pool de nomes brasileiros fictícios para autores de gols
export const SCORER_NAMES = [
  'Gabriel', 'Lucas', 'Matheus', 'Pedro', 'Rafael', 'Bruno', 'Felipe', 'Gustavo',
  'Thiago', 'Vinícius', 'Caio', 'Diego', 'Danilo', 'Igor', 'Léo', 'Murilo',
  'Renan', 'Rodrigo', 'Vitor', 'Yuri', 'Juninho', 'Dudu', 'Beto', 'Zé Carlos',
  'Paulinho', 'Neto', 'Talles', 'Kauã', 'Breno', 'Ruan', 'Erick', 'Samuel'
];