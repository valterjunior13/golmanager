/* ==========================================================================
   CONFIGURAÇÕES CENTRALIZADAS, DIVISÕES ORIENTADAS A DADOS E CATÁLOGO BASE
   ========================================================================== */

export const STORAGE_KEY = 'golmanager_save_v1';
export const CURRENT_SAVE_VERSION = 3;
export const INITIAL_YEAR = 2026;

// Divisões orientadas a dados (preparado para regras distintas ou 20 clubes no Sprint 3)
export const DIVISIONS_CONFIG = [
  {
    id: 0,
    key: 'serieA',
    name: 'Série A',
    shortName: 'A',
    clubCount: 8,
    promoteCount: 0,
    relegateCount: 2,
    targetStr: 80,
    rankDivBonus: 400
  },
  {
    id: 1,
    key: 'serieB',
    name: 'Série B',
    shortName: 'B',
    clubCount: 8,
    promoteCount: 2,
    relegateCount: 2,
    targetStr: 71,
    rankDivBonus: 220
  },
  {
    id: 2,
    key: 'serieC',
    name: 'Série C',
    shortName: 'C',
    clubCount: 8,
    promoteCount: 2,
    relegateCount: 2,
    targetStr: 62,
    rankDivBonus: 110
  },
  {
    id: 3,
    key: 'serieD',
    name: 'Série D',
    shortName: 'D',
    clubCount: 8,
    promoteCount: 2,
    relegateCount: 0,
    targetStr: 53,
    rankDivBonus: 50
  }
];

export const DIV_NAMES = DIVISIONS_CONFIG.map(d => d.name);
export const DIV_SHORT = DIVISIONS_CONFIG.map(d => d.shortName);

export const CUP_STAGE_NAMES = [
  '16-avos de Final',
  'Oitavas de Final',
  'Quartas de Final',
  'Semifinais',
  'Grande Final'
];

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

// 32 Clubes brasileiros fictícios (identidade visual evoluída — contrato v3)
export const INITIAL_CLUBS_DATA = [
  // SÉRIE A (8 clubes - Força 76 a 85)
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
    id: 4, name: 'Palmeiral FC', abbr: 'PAL', city: 'Campinas/SP', div: 0, str: 81,
    crest: { shape: 'round', c1: '#15803d', c2: '#f8fafc', c3: '#14532d', pat: 'border', symbol: 'star', symbolColor: '#f8fafc', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 5, name: 'Bahia de Todos', abbr: 'BTD', city: 'Salvador/BA', div: 0, str: 79,
    crest: { shape: 'round', c1: '#2563eb', c2: '#ffffff', c3: '#ef4444', pat: 'tricolor-v', symbol: 'wave', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 6, name: 'Araucária AC', abbr: 'ARA', city: 'Curitiba/PR', div: 0, str: 78,
    crest: { shape: 'modern', c1: '#b91c1c', c2: '#111827', c3: '#f8fafc', pat: 'sash-rev', symbol: 'tree', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 7, name: 'Recife Sporting', abbr: 'REC', city: 'Recife/PE', div: 0, str: 76,
    crest: { shape: 'classic', c1: '#dc2626', c2: '#111827', c3: '#facc15', pat: 'hoops', symbol: 'crown', symbolColor: '#facc15', textMode: 'band', borderColor: '#facc15' }
  },

  // SÉRIE B (8 clubes - Força 68 a 75)
  {
    id: 8, name: 'Sol Nascente EC', abbr: 'SOL', city: 'Fortaleza/CE', div: 1, str: 75,
    crest: { shape: 'pointed', c1: '#ea580c', c2: '#1e3a8a', c3: '#facc15', pat: 'chevron', symbol: 'sun', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 9, name: 'Cerrado Dourado', abbr: 'CER', city: 'Goiânia/GO', div: 1, str: 74,
    crest: { shape: 'pentagon', c1: '#16a34a', c2: '#facc15', c3: '#14532d', pat: 'halves', symbol: 'sun', symbolColor: '#ffffff', textMode: 'top', borderColor: '#facc15' }
  },
  {
    id: 10, name: 'Ilha Bela FC', abbr: 'ILH', city: 'Florianópolis/SC', div: 1, str: 73,
    crest: { shape: 'shield', c1: '#0ea5e9', c2: '#ffffff', c3: '#0369a1', pat: 'stripes', symbol: 'wave', symbolColor: '#ffffff', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 11, name: 'Vila do Porto', abbr: 'VPO', city: 'Santos/SP', div: 1, str: 72,
    crest: { shape: 'pentagon', c1: '#f8fafc', c2: '#111827', c3: '#111827', pat: 'pinstripes', symbol: 'anchor', symbolColor: '#111827', textMode: 'top', borderColor: '#94a3b8' }
  },
  {
    id: 12, name: 'União Amazônica', abbr: 'UAM', city: 'Manaus/AM', div: 1, str: 71,
    crest: { shape: 'modern', c1: '#059669', c2: '#f59e0b', c3: '#064e3b', pat: 'sash', symbol: 'flame', symbolColor: '#fef08a', textMode: 'band', borderColor: '#f59e0b' }
  },
  {
    id: 13, name: 'Estrela do Pará', abbr: 'EPA', city: 'Belém/PA', div: 1, str: 70,
    crest: { shape: 'shield', c1: '#0369a1', c2: '#e2e8f0', c3: '#0c4a6e', pat: 'hoops', symbol: 'star', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 14, name: 'Planalto Central', abbr: 'PLC', city: 'Brasília/DF', div: 1, str: 69,
    crest: { shape: 'diamond', c1: '#eab308', c2: '#15803d', c3: '#1e3a8a', pat: 'quarters', symbol: 'shield-mini', symbolColor: '#ffffff', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 15, name: 'Serra Gaúcha EC', abbr: 'SGA', city: 'Caxias do Sul/RS', div: 1, str: 68,
    crest: { shape: 'classic', c1: '#991b1b', c2: '#f8fafc', c3: '#14532d', pat: 'tricolor-v', symbol: 'mountain', symbolColor: '#ffffff', textMode: 'band', borderColor: '#e2e8f0' }
  },

  // SÉRIE C (8 clubes - Força 59 a 66)
  {
    id: 16, name: 'Costa Capixaba', abbr: 'CAP', city: 'Vitória/ES', div: 2, str: 66,
    crest: { shape: 'shield', c1: '#7c3aed', c2: '#f8fafc', c3: '#4c1d95', pat: 'halves', symbol: 'anchor', symbolColor: '#facc15', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 17, name: 'Dunas Potiguares', abbr: 'DUN', city: 'Natal/RN', div: 2, str: 65,
    crest: { shape: 'pointed', c1: '#e11d48', c2: '#f8fafc', c3: '#881337', pat: 'sash', symbol: 'sun', symbolColor: '#fde047', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 18, name: 'Pantanal FC', abbr: 'PAN', city: 'Cuiabá/MT', div: 2, str: 64,
    crest: { shape: 'modern', c1: '#ca8a04', c2: '#14532d', c3: '#14532d', pat: 'border', symbol: 'wings', symbolColor: '#fef08a', textMode: 'top', borderColor: '#facc15' }
  },
  {
    id: 19, name: 'Lagoas Alagoanas', abbr: 'LAG', city: 'Maceió/AL', div: 2, str: 63,
    crest: { shape: 'round', c1: '#2563eb', c2: '#ffffff', c3: '#1e40af', pat: 'hoops', symbol: 'wave', symbolColor: '#38bdf8', textMode: 'band', borderColor: '#ffffff' }
  },
  {
    id: 20, name: 'Norte Maranhão', abbr: 'NMA', city: 'São Luís/MA', div: 2, str: 62,
    crest: { shape: 'pentagon', c1: '#dc2626', c2: '#16a34a', c3: '#facc15', pat: 'tricolor-h', symbol: 'star', symbolColor: '#ffffff', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 21, name: 'Triângulo Mineiro', abbr: 'TRI', city: 'Uberlândia/MG', div: 2, str: 61,
    crest: { shape: 'diamond', c1: '#15803d', c2: '#f8fafc', c3: '#dc2626', pat: 'quarters', symbol: 'none', symbolColor: '#ffffff', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 22, name: 'Vale do Itajaí', abbr: 'VIT', city: 'Joinville/SC', div: 2, str: 60,
    crest: { shape: 'classic', c1: '#111827', c2: '#dc2626', c3: '#f8fafc', pat: 'tricolor-v', symbol: 'bolt', symbolColor: '#facc15', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 23, name: 'Oeste Paranaense', abbr: 'OPR', city: 'Londrina/PR', div: 2, str: 59,
    crest: { shape: 'shield', c1: '#0284c7', c2: '#facc15', c3: '#0f172a', pat: 'cross', symbol: 'none', symbolColor: '#ffffff', textMode: 'band', borderColor: '#facc15' }
  },

  // SÉRIE D (8 clubes - Força 49 a 57)
  {
    id: 24, name: 'Sertão Paraibano', abbr: 'SER', city: 'João Pessoa/PB', div: 3, str: 57,
    crest: { shape: 'pointed', c1: '#b91c1c', c2: '#111827', c3: '#f59e0b', pat: 'stripes', symbol: 'flame', symbolColor: '#fbbf24', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 25, name: 'Rio Sergipano', abbr: 'RSG', city: 'Aracaju/SE', div: 3, str: 56,
    crest: { shape: 'round', c1: '#0d9488', c2: '#f8fafc', c3: '#115e59', pat: 'halves-h', symbol: 'wave', symbolColor: '#ffffff', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 26, name: 'Sol do Piauí', abbr: 'SPI', city: 'Teresina/PI', div: 3, str: 55,
    crest: { shape: 'pentagon', c1: '#d97706', c2: '#1e293b', c3: '#fef08a', pat: 'chevron', symbol: 'sun', symbolColor: '#fef08a', textMode: 'top', borderColor: '#fbbf24' }
  },
  {
    id: 27, name: 'Campo Grande AC', abbr: 'CGR', city: 'Campo Grande/MS', div: 3, str: 54,
    crest: { shape: 'modern', c1: '#4f46e5', c2: '#f8fafc', c3: '#312e81', pat: 'saltire', symbol: 'wings', symbolColor: '#ffffff', textMode: 'band', borderColor: '#e2e8f0' }
  },
  {
    id: 28, name: 'Baixada Fluminense', abbr: 'BFL', city: 'Niterói/RJ', div: 3, str: 53,
    crest: { shape: 'shield', c1: '#be123c', c2: '#fbbf24', c3: '#1e293b', pat: 'quarters', symbol: 'ball', symbolColor: '#ffffff', textMode: 'band', borderColor: '#fbbf24' }
  },
  {
    id: 29, name: 'Ribeirão Preto FC', abbr: 'RPR', city: 'Ribeirão Preto/SP', div: 3, str: 52,
    crest: { shape: 'classic', c1: '#1e293b', c2: '#f59e0b', c3: '#f8fafc', pat: 'sash', symbol: 'bolt', symbolColor: '#facc15', textMode: 'band', borderColor: '#f59e0b' }
  },
  {
    id: 30, name: 'Fronteira Sul', abbr: 'FSU', city: 'Pelotas/RS', div: 3, str: 51,
    crest: { shape: 'pointed', c1: '#0f766e', c2: '#facc15', c3: '#134e4a', pat: 'pinstripes', symbol: 'shield-mini', symbolColor: '#facc15', textMode: 'top', borderColor: '#e2e8f0' }
  },
  {
    id: 31, name: 'Cachoeira FC', abbr: 'CAC', city: 'Juiz de Fora/MG', div: 3, str: 49,
    crest: { shape: 'round', c1: '#6d28d9', c2: '#38bdf8', c3: '#f8fafc', pat: 'sash-rev', symbol: 'wave', symbolColor: '#ffffff', textMode: 'band', borderColor: '#e2e8f0' }
  }
];

// Pool de nomes brasileiros fictícios para autores de gols
export const SCORER_NAMES = [
  'Gabriel', 'Lucas', 'Matheus', 'Pedro', 'Rafael', 'Bruno', 'Felipe', 'Gustavo',
  'Thiago', 'Vinícius', 'Caio', 'Diego', 'Danilo', 'Igor', 'Léo', 'Murilo',
  'Renan', 'Rodrigo', 'Vitor', 'Yuri', 'Juninho', 'Dudu', 'Beto', 'Zé Carlos',
  'Paulinho', 'Neto', 'Talles', 'Kauã', 'Breno', 'Ruan', 'Erick', 'Samuel'
];