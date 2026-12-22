/* ==========================================================================
   CONFIGURAÇÕES CENTRALIZADAS, DIVISÕES ORIENTADAS A DADOS E CATÁLOGO BASE
   ========================================================================== */

export const STORAGE_KEY = 'golmanager_save_v1';
export const CURRENT_SAVE_VERSION = 2;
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

// 32 Clubes brasileiros fictícios (identidade visual agrupada em crest)
export const INITIAL_CLUBS_DATA = [
  // SÉRIE A (8 clubes - Força 76 a 85)
  { id: 0,  name: 'Atlético Paulista',  abbr: 'ATP', city: 'São Paulo/SP',      div: 0, str: 85, crest: { shape: 'shield', c1: '#d90429', c2: '#111827', pat: 'stripes' } },
  { id: 1,  name: 'Real Guanabara',     abbr: 'RGU', city: 'Rio de Janeiro/RJ', div: 0, str: 84, crest: { shape: 'shield', c1: '#1d4ed8', c2: '#f8fafc', pat: 'sash' } },
  { id: 2,  name: 'Esporte Mineiro',    abbr: 'EMI', city: 'Belo Horizonte/MG', div: 0, str: 83, crest: { shape: 'shield', c1: '#111827', c2: '#f8fafc', pat: 'stripes' } },
  { id: 3,  name: 'Grêmio Pampa',       abbr: 'GPA', city: 'Porto Alegre/RS',   div: 0, str: 82, crest: { shape: 'shield', c1: '#0284c7', c2: '#0f172a', pat: 'hoops' } },
  { id: 4,  name: 'Palmeiral FC',       abbr: 'PAL', city: 'Campinas/SP',       div: 0, str: 81, crest: { shape: 'shield', c1: '#15803d', c2: '#f8fafc', pat: 'solid' } },
  { id: 5,  name: 'Bahia de Todos',     abbr: 'BTD', city: 'Salvador/BA',       div: 0, str: 79, crest: { shape: 'shield', c1: '#2563eb', c2: '#ef4444', pat: 'halves' } },
  { id: 6,  name: 'Araucária AC',       abbr: 'ARA', city: 'Curitiba/PR',       div: 0, str: 78, crest: { shape: 'shield', c1: '#b91c1c', c2: '#1e293b', pat: 'sash' } },
  { id: 7,  name: 'Recife Sporting',    abbr: 'REC', city: 'Recife/PE',         div: 0, str: 76, crest: { shape: 'shield', c1: '#dc2626', c2: '#facc15', pat: 'hoops' } },

  // SÉRIE B (8 clubes - Força 68 a 75)
  { id: 8,  name: 'Sol Nascente EC',    abbr: 'SOL', city: 'Fortaleza/CE',      div: 1, str: 75, crest: { shape: 'shield', c1: '#ea580c', c2: '#1e3a8a', pat: 'quarters' } },
  { id: 9,  name: 'Cerrado Dourado',    abbr: 'CER', city: 'Goiânia/GO',        div: 1, str: 74, crest: { shape: 'shield', c1: '#16a34a', c2: '#facc15', pat: 'halves' } },
  { id: 10, name: 'Ilha Bela FC',       abbr: 'ILH', city: 'Florianópolis/SC',  div: 1, str: 73, crest: { shape: 'shield', c1: '#0ea5e9', c2: '#ffffff', pat: 'stripes' } },
  { id: 11, name: 'Vila do Porto',      abbr: 'VPO', city: 'Santos/SP',         div: 1, str: 72, crest: { shape: 'shield', c1: '#f8fafc', c2: '#1e293b', pat: 'solid' } },
  { id: 12, name: 'União Amazônica',    abbr: 'UAM', city: 'Manaus/AM',         div: 1, str: 71, crest: { shape: 'shield', c1: '#059669', c2: '#f59e0b', pat: 'sash' } },
  { id: 13, name: 'Estrela do Pará',    abbr: 'EPA', city: 'Belém/PA',          div: 1, str: 70, crest: { shape: 'shield', c1: '#0369a1', c2: '#e2e8f0', pat: 'hoops' } },
  { id: 14, name: 'Planalto Central',   abbr: 'PLC', city: 'Brasília/DF',       div: 1, str: 69, crest: { shape: 'shield', c1: '#eab308', c2: '#15803d', pat: 'quarters' } },
  { id: 15, name: 'Serra Gaúcha EC',    abbr: 'SGA', city: 'Caxias do Sul/RS',  div: 1, str: 68, crest: { shape: 'shield', c1: '#991b1b', c2: '#f8fafc', pat: 'stripes' } },

  // SÉRIE C (8 clubes - Força 59 a 66)
  { id: 16, name: 'Costa Capixaba',     abbr: 'CAP', city: 'Vitória/ES',        div: 2, str: 66, crest: { shape: 'shield', c1: '#7c3aed', c2: '#f8fafc', pat: 'halves' } },
  { id: 17, name: 'Dunas Potiguares',   abbr: 'DUN', city: 'Natal/RN',          div: 2, str: 65, crest: { shape: 'shield', c1: '#e11d48', c2: '#f8fafc', pat: 'sash' } },
  { id: 18, name: 'Pantanal FC',        abbr: 'PAN', city: 'Cuiabá/MT',         div: 2, str: 64, crest: { shape: 'shield', c1: '#ca8a04', c2: '#14532d', pat: 'solid' } },
  { id: 19, name: 'Lagoas Alagoanas',   abbr: 'LAG', city: 'Maceió/AL',         div: 2, str: 63, crest: { shape: 'shield', c1: '#2563eb', c2: '#ffffff', pat: 'hoops' } },
  { id: 20, name: 'Norte Maranhão',     abbr: 'NMA', city: 'São Luís/MA',       div: 2, str: 62, crest: { shape: 'shield', c1: '#dc2626', c2: '#16a34a', pat: 'stripes' } },
  { id: 21, name: 'Triângulo Mineiro',  abbr: 'TRI', city: 'Uberlândia/MG',     div: 2, str: 61, crest: { shape: 'shield', c1: '#15803d', c2: '#f8fafc', pat: 'quarters' } },
  { id: 22, name: 'Vale do Itajaí',     abbr: 'VIT', city: 'Joinville/SC',      div: 2, str: 60, crest: { shape: 'shield', c1: '#111827', c2: '#dc2626', pat: 'halves' } },
  { id: 23, name: 'Oeste Paranaense',   abbr: 'OPR', city: 'Londrina/PR',       div: 2, str: 59, crest: { shape: 'shield', c1: '#0284c7', c2: '#facc15', pat: 'sash' } },

  // SÉRIE D (8 clubes - Força 49 a 57)
  { id: 24, name: 'Sertão Paraibano',   abbr: 'SER', city: 'João Pessoa/PB',    div: 3, str: 57, crest: { shape: 'shield', c1: '#b91c1c', c2: '#111827', pat: 'stripes' } },
  { id: 25, name: 'Rio Sergipano',      abbr: 'RSG', city: 'Aracaju/SE',        div: 3, str: 56, crest: { shape: 'shield', c1: '#0d9488', c2: '#f8fafc', pat: 'solid' } },
  { id: 26, name: 'Sol do Piauí',       abbr: 'SPI', city: 'Teresina/PI',       div: 3, str: 55, crest: { shape: 'shield', c1: '#d97706', c2: '#1e293b', pat: 'hoops' } },
  { id: 27, name: 'Campo Grande AC',    abbr: 'CGR', city: 'Campo Grande/MS',   div: 3, str: 54, crest: { shape: 'shield', c1: '#4f46e5', c2: '#f8fafc', pat: 'halves' } },
  { id: 28, name: 'Baixada Fluminense', abbr: 'BFL', city: 'Niterói/RJ',        div: 3, str: 53, crest: { shape: 'shield', c1: '#be123c', c2: '#fbbf24', pat: 'quarters' } },
  { id: 29, name: 'Ribeirão Preto FC',  abbr: 'RPR', city: 'Ribeirão Preto/SP', div: 3, str: 52, crest: { shape: 'shield', c1: '#1e293b', c2: '#f59e0b', pat: 'sash' } },
  { id: 30, name: 'Fronteira Sul',      abbr: 'FSU', city: 'Pelotas/RS',        div: 3, str: 51, crest: { shape: 'shield', c1: '#0f766e', c2: '#facc15', pat: 'stripes' } },
  { id: 31, name: 'Cachoeira FC',       abbr: 'CAC', city: 'Juiz de Fora/MG',   div: 3, str: 49, crest: { shape: 'shield', c1: '#6d28d9', c2: '#38bdf8', pat: 'solid' } }
];

// Pool de nomes brasileiros fictícios para autores de gols
export const SCORER_NAMES = [
  'Gabriel', 'Lucas', 'Matheus', 'Pedro', 'Rafael', 'Bruno', 'Felipe', 'Gustavo',
  'Thiago', 'Vinícius', 'Caio', 'Diego', 'Danilo', 'Igor', 'Léo', 'Murilo',
  'Renan', 'Rodrigo', 'Vitor', 'Yuri', 'Juninho', 'Dudu', 'Beto', 'Zé Carlos',
  'Paulinho', 'Neto', 'Talles', 'Kauã', 'Breno', 'Ruan', 'Erick', 'Samuel'
];
