/* ==========================================================================
   CONFIGURAÇÕES CENTRALIZADAS, DIVISÕES ORIENTADAS A DADOS E PARÂMETROS
   Sprint 9 (v1.1): INITIAL_YEAR = 2027 e catálogo extraído para clubs-catalog.js
   (re-exportado aqui para 100% de retrocompatibilidade com jogo e Editor).
   ========================================================================== */

export { INITIAL_CLUBS_DATA, SCORER_NAMES } from './clubs-catalog.js';

// Até a v1.41.0 havia dois modos, cada um com o seu save. O do Só Futebol virou o do jogo; o do antigo modo Completo
// só é lido por quem não tem o outro
export const STORAGE_KEY = 'golmanager_save_futebol_v1';
export const OLD_FULL_STORAGE_KEY = 'golmanager_save_v1';
export const CURRENT_SAVE_VERSION = 28;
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

// As 6 semanas sem jogo do calendário de 52. Passam sozinhas (skipWeeksWithoutGames, em js/engine.js).
export const SPECIAL_WEEKS = {
  reapresentacao: {
    label: 'Reapresentação do Elenco',
    summary: 'O elenco volta das férias. Ninguém joga nesta semana.'
  },
  janela_inicio: {
    label: 'Janela de Início de Ano',
    summary: 'Última semana antes da estreia. Ninguém joga nesta semana.'
  },
  pausa: {
    label: 'Pausa do Meio do Ano',
    summary: 'Fim do 1º turno, e os clubes param para descansar. Ninguém joga nesta semana.'
  },
  janela_meio: {
    label: 'Janela do Meio do Ano',
    summary: 'Última semana antes do returno. Ninguém joga nesta semana.'
  },
  gala: {
    label: 'Gala dos Campeões',
    summary: 'A noite em que o futebol brasileiro premia os campeões do ano.'
  },
  balanco: {
    label: 'Balanço do Ano',
    summary: 'Os clubes fecham as contas da temporada. Ninguém joga nesta semana.'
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
