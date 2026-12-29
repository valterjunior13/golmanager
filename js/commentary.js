/* ==========================================================================
   MOTOR DE NARRAÇÃO INTELIGENTE, 3 CANAIS DE TRANSMISSÃO & JOGADA!
   100% puro (zero dependência de DOM/window) e 100% autoral/paródia.
   Sprint 7: Placas paródia para o visor canvas, legendas de pré-jogo na cabine
   e narração cobrança a cobrança da disputa de pênaltis.
   Sprint 8 (v1.0): Cobertura de Diretoria, Cartas, Mercado, Ultimatos,
   Demissões e Dança das Cadeiras no jornal Jogada! e na cabine pré-jogo.
   ========================================================================== */

import { BROADCAST_TEXTS, HALFTIME_TALKS, SCENE_TAKES, PHRASE_CONDITIONS } from './broadcast-texts.js';
import { DIV_NAMES, DIV_SHORT, TACTICS_CONFIG } from './config.js';
import {
  getClubById,
  getSortedStandings,
  getDivisionsConfig,
  getLastPlayedDateIndex,
  isMatchDate
} from './engine.js';
import {
  BLOWOUT_HEADLINES,
  CLEAR_LEAD_HEADLINES,
  CUP_UPSET_HEADLINES,
  CUP_WIN_HEADLINES,
  TIGHT_LEAD_HEADLINES,
  UPSET_HEADLINES,
  countPoints,
  pickInTurn
} from './gazette-texts.js';
import { publishStory } from './gazette-stories.js';
import { buildTunnel } from './gazette-tunnel.js';

export const COMMENTATOR_STYLES = {
  classico: {
    id: 'classico',
    name: 'Rede Blob',
    shortName: 'Rede Blob',
    icon: 'tv',
    desc: 'Transmissão clássica de TV aberta: cadenciada, formal e grandiosa nos momentos decisivos.'
  },
  debochado: {
    id: 'debochado',
    name: 'JoséTV',
    shortName: 'JoséTV',
    icon: 'laptop',
    desc: 'Irreverente, bem-humorado e com tiradas sarcásticas sobre erros, retrancas e loucuras táticas.'
  },
  radio: {
    id: 'radio',
    name: 'Transatlântica 100,3',
    shortName: 'Transatlântica 100,3',
    icon: 'radio',
    desc: 'Rádio esportiva frenética: prolixa, acelerada, máquina de bordões e merchan relâmpago.'
  }
};

export const COMMENTATOR_ORDER = ['classico', 'debochado', 'radio'];

export const PARODY_SPONSORS = [
  { brand: 'Pneus Carecaço', short: 'PNEUS CARECACO', bg: '#1e293b', fg: '#facc15', tagline: 'Aderência opcional, emoção garantida na curva!' },
  { brand: 'Baterias Choque-Forte', short: 'CHOQUE-FORTE', bg: '#7f1d1d', fg: '#fef08a', tagline: 'Liga o carro no frio ou acorda o quarteirão inteiro.' },
  { brand: 'Pastelaria Óleo de Ouro', short: 'PASTEL DE OURO', bg: '#b45309', fg: '#fef9c3', tagline: 'O pastel mais crocante do entorno do estádio desde 1994.' },
  { brand: 'Colchões Insônia Zero', short: 'INSONIA ZERO', bg: '#1e3a8a', fg: '#e0f2fe', tagline: 'Durma tranquilo mesmo depois de levar gol aos 44 do segundo.' },
  { brand: 'Cimento Pedra-Mole', short: 'PEDRA-MOLE', bg: '#334155', fg: '#f8fafc', tagline: 'Para obras que desafiam a engenharia e a gravidade.' },
  { brand: 'Café Virado no Jiraya', short: 'CAFE JIRAYA', bg: '#451a03', fg: '#fde047', tagline: 'Uma xícara e você corre igual lateral no primeiro tempo.' },
  { brand: 'Ótica Olho-de-Águia', short: 'OLHO DE AGUIA', bg: '#064e3b', fg: '#a7f3d0', tagline: 'Até o bandeirinha aprova (quando não erra o impedimento).' },
  { brand: 'Churrascaria Boi-Cansado', short: 'BOI-CANSADO', bg: '#991b1b', fg: '#ffffff', tagline: 'Espeto corrido no ritmo de prorrogação!' },
  { brand: 'Auto Peças Quebra-Galho', short: 'QUEBRA-GALHO', bg: '#0f172a', fg: '#38bdf8', tagline: 'Se não tem a peça original, a gente resolve no arame.' },
  { brand: 'Tinta Descasca-Fácil', short: 'DESCASCA-FACIL', bg: '#581c87', fg: '#fde047', tagline: 'Renove sua fachada toda temporada!' },
  { brand: 'Farmácia Remédio-Pra-Tudo', short: 'REMEDIO TUDO', bg: '#14532d', fg: '#dcfce7', tagline: 'Cardiotônico oficial de torcedor que sofre até os 90 minutos.' },
  { brand: 'Água Mineral Fonte do Apito', short: 'FONTE DO APITO', bg: '#0369a1', fg: '#f0f9ff', tagline: 'Hidratação oficial das arquibancadas raiz.' }
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getStyleKey(styleId) {
  return COMMENTATOR_STYLES[styleId] ? styleId : 'classico';
}

function getSponsor() {
  return pick(PARODY_SPONSORS);
}

/* ==========================================================================
   FILA DE FRASES DAS EMISSORAS (SPRINT 15.5)
   Cada tipo de lance tem a sua fila, que continua de um jogo para o outro: uma frase só volta
   depois das outras. Sem sorteio e fora do save. A vez de cada fila fica na sessão da partida
   (`phraseTurns`), que o anti-F5 já guarda.
   ========================================================================== */

/** Lances narrados por jogo (medidos em 20 mil partidas), para não repetir depois de recarregar a página. */
const PHRASES_PER_MATCH = { save: 4, wide: 3, goal: 3, woodwork: 2 };

let lastPhraseTurns = null;
let lastTakeOrder = null;

/** Liga a partida à fila do jogo anterior ou, com a página recém-aberta, a um ponto que muda a cada data. */
export function joinPhraseQueue(session, dateIndex) {
  session.phraseTurns ??= lastPhraseTurns ?? { matchNumber: dateIndex };
  lastPhraseTurns = session.phraseTurns;
  session.takeOrder ??= lastTakeOrder ?? buildTakeOrder(dateIndex);
  lastTakeOrder = session.takeOrder;
}

/** Cenas de cada lance, da vista há mais tempo à mais recente. O começo muda a cada data. */
function buildTakeOrder(dateIndex) {
  return Object.fromEntries(Object.entries(SCENE_TAKES).map(([kind, takes]) => {
    const start = dateIndex % takes.length;
    return [kind, [...takes.slice(start), ...takes.slice(0, start)]];
  }));
}

/** Cena do visor para o lance: a que a frase descreve ou, se ela não descreve nenhuma, a vista há mais tempo. */
function pickTake(session, kind, phraseTake) {
  if (!SCENE_TAKES[kind]) return undefined;
  // A partida salva pelo anti-F5 numa versão anterior não tem as cenas novas
  const order = (session.takeOrder ??= buildTakeOrder(0))[kind] ??= [...SCENE_TAKES[kind]];
  const take = phraseTake ?? order[0];
  order.splice(order.indexOf(take), 1);
  order.push(take);
  return take;
}

/** Placar do intervalo, do ponto de vista do clube do jogador. */
function getHalftimeSituation({ hg, ag, userSide }) {
  if (hg === ag) return hg === 0 ? 'goalless' : 'drawing';
  return hg > ag === (userSide !== 'away') ? 'winning' : 'losing';
}

/** Conversa do intervalo, como { style, ask, answer }. Fica na partida, para o F5 mostrar a mesma. */
export function getHalftimeTalk(session, styleId = 'classico') {
  const style = getStyleKey(styleId);
  if (session.halftimeTalk?.style === style) return session.halftimeTalk;

  const situation = getHalftimeSituation(session);
  const talks = HALFTIME_TALKS[style][situation];
  const turns = session.phraseTurns ??= { matchNumber: 0 };
  const path = `halftimeTalk.${situation}`;
  const turn = turns[path] ?? turns.matchNumber;
  turns[path] = turn + 1;
  session.halftimeTalk = { style, ...talks[turn % talks.length] };
  return session.halftimeTalk;
}

/** Próxima frase da fila que combina com o lance, como { text } e, se houver, `take`. `path` é o caminho em BROADCAST_TEXTS, como "goalKind.header". */
function takeTaggedPhrase(session, style, path, moment = {}) {
  const list = path.split('.').reduce((node, key) => node[key], BROADCAST_TEXTS[style]);
  const turns = session.phraseTurns ??= { matchNumber: 0 };
  let turn = turns[path] ?? turns.matchNumber * (PHRASES_PER_MATCH[path] ?? 1);
  while (list[turn % list.length].when && !PHRASE_CONDITIONS[list[turn % list.length].when](moment)) turn += 1;
  turns[path] = turn + 1;

  const phrase = list[turn % list.length];
  return phrase.text ? phrase : { text: phrase };
}

const takePhrase = (...args) => takeTaggedPhrase(...args).text;

/** Preenche [clube] e afins; a marca em maiúsculas, como [CLUBE], sai em maiúsculas. */
function fillPhrase(text, values) {
  return text.replace(/\[([^\]]+)\]/g, (mark, key) =>
    values[key] ?? values[key.toLowerCase()]?.toUpperCase() ?? mark);
}

/**
 * A abertura e o recado da cabine eram sorteados até a v1.19.0. O sorteio continua sendo consumido
 * para não deslocar os seguintes: com os mesmos sorteios, a partida sai idêntica.
 */
function keepDrawSequence() {
  Math.random();
}

/**
 * Retorna catálogo enxuto de placas publicitárias paródia para o gramado do visor canvas.
 */
export function getVisorSponsorBoards() {
  return PARODY_SPONSORS.map(sp => ({
    brand: sp.brand,
    short: sp.short,
    bg: sp.bg,
    fg: sp.fg,
    tagline: sp.tagline
  }));
}

/** Segunda linha da cabine do pré-jogo, por emissora e tipo de jogo. */
const BOOTH_LINES = {
  classico: { final: 'GRANDE DECISAO EM CAMPO NEUTRO!', knockout: 'DUELO ELIMINATORIO HOJE!', regular: 'HAJA CORACAO NO GRAMADO!' },
  debochado: { final: 'VALE TACA! SEGURA O CHAT!', knockout: 'MATA-MATA SEM CHORO!', regular: 'PROMESSA DE RESENHA!' },
  radio: { final: 'CORACAO A MIL NA DECISAO!', knockout: 'SEGURA O FOLEGO QUE VAI ROLAR!', regular: 'SEGURA O FOLEGO QUE VAI ROLAR!' }
};

/**
 * Legenda curta exibida na vinheta de pré-jogo da cabine no visor pixel-art.
 */
export function getPreMatchVisorCaption(session, styleId = 'classico') {
  const style = getStyleKey(styleId);
  const line1 = `${(session?.homeAbbr || 'MAN').toUpperCase()} x ${(session?.awayAbbr || 'VIS').toUpperCase()}`;
  const occasion = session?.isNeutral ? 'final' : session?.isKnockout ? 'knockout' : 'regular';
  return { style, line1, line2: BOOTH_LINES[style][occasion] };
}

/* ==========================================================================
   COMENTÁRIO PRÉ-JOGO NA PERSONALIDADE DO NARRADOR
   ========================================================================== */
export function generatePreMatchIntro(session, styleId = 'classico') {
  const style = getStyleKey(styleId);
  const home = session.homeName;
  const away = session.awayName;
  const comp = session.compLabel || 'Campeonato Nacional';
  const diff = session.homeStr - session.awayStr;
  const isFinal = Boolean(session.isNeutral);

  let matchupFlavor = 'duelo equilibrado';
  if (isFinal) matchupFlavor = 'decisão em campo neutro';
  else if (diff >= 10) matchupFlavor = `amplo favoritismo do ${home}`;
  else if (diff <= -10) matchupFlavor = `missão ingrata para o ${home} diante do poderoso ${away}`;
  else if (session.isKnockout) matchupFlavor = 'mata-mata sem margem para erro';

  const lines = [];
  const sponsor = style === 'radio' ? getSponsor() : null;
  keepDrawSequence();
  lines.push({
    min: 0,
    type: 'prematch',
    tone: 'info',
    icon: COMMENTATOR_STYLES[style].icon,
    text: fillPhrase(takePhrase(session, style, 'intro'), {
      clube: home,
      rival: away,
      'competição': comp,
      'cenário': matchupFlavor
    })
  });
  if (sponsor) {
    lines.push({
      min: 0,
      type: 'merchan',
      tone: 'muted',
      icon: 'megaphone',
      text: `Oferecimento de ${sponsor.brand}: "${sponsor.tagline}" — Bola no centro do gramado!`
    });
  }

  // Nota de bastidores da Carreira (Carta armada ou Veto Tático)
  const userName = session.userSide === 'home' ? home : session.userSide === 'away' ? away : null;
  if (userName && session.activeCardName) {
    lines.push({
      min: 0,
      type: 'career_note',
      tone: 'info',
      icon: 'card',
      text: style === 'debochado'
        ? `Bastidores quentes: o ${userName} sacou a carta "${session.activeCardName}" do bolso pra esse jogo!`
        : `Informação de vestiário: o ${userName} entra em campo com a carta "${session.activeCardName}" ativada para esta partida.`
    });
  }
  if (userName && session.vetoedTactic && TACTICS_CONFIG[session.vetoedTactic]) {
    const vetoName = TACTICS_CONFIG[session.vetoedTactic].name;
    lines.push({
      min: 0,
      type: 'career_note',
      tone: 'warn',
      icon: 'warning',
      text: `Restrição da temporada: a postura "${vetoName}" está bloqueada hoje no banco do ${userName}.`
    });
  }

  return lines;
}

/* ==========================================================================
   NARRAÇÃO COBRANÇA A COBRANÇA NA DISPUTA DE PÊNALTIS (SPRINT 7)
   ========================================================================== */
const PENALTY_KICK_LOOKS = {
  goal: { tone: 'goal', icon: 'penalty' },
  save: { tone: 'chance', icon: 'glove' },
  post: { tone: 'warn', icon: 'woodwork' },
  miss: { tone: 'danger', icon: 'warning' }
};

export function narratePenaltyKick(kick, session, styleId = 'classico') {
  const style = getStyleKey(styleId);
  const label = kick.isSuddenDeath ? `Alternada #${kick.round - 5}` : `${kick.round}ª cobrança`;
  const scoreTxt = `(${session.homeAbbr} ${kick.phAfter} x ${kick.paAfter} ${session.awayAbbr})`;
  const outcome = PENALTY_KICK_LOOKS[kick.outcome] ? kick.outcome : 'miss';
  const phrase = fillPhrase(takePhrase(session, style, `kick.${outcome}`, kick), {
    clube: kick.side === 'home' ? session.homeName : session.awayName,
    rival: kick.side === 'home' ? session.awayName : session.homeName,
    jogador: kick.scorer
  });

  return {
    min: 90,
    type: 'penalty_kick',
    side: kick.side,
    ...PENALTY_KICK_LOOKS[outcome],
    text: style === 'radio'
      ? `PÊNALTIS (${label.toUpperCase()}): ${phrase} ${scoreTxt}!`
      : `Pênaltis (${label}): ${phrase} ${scoreTxt}`
  };
}

/* ==========================================================================
   AVALIAÇÃO DE ANOMALIA NARRATIVA (QUANDO TÁTICAS IMPROVÁVEIS DÃO CERTO)
   ========================================================================== */
export function evaluateMatchAnomaly(session) {
  if (!session || !session.userSide) return null;

  const isHome = session.userSide === 'home';
  const userGoals = isHome ? session.hg : session.ag;
  const oppGoals = isHome ? session.ag : session.hg;
  const userStr = isHome ? session.homeStr : session.awayStr;
  const oppStr = isHome ? session.awayStr : session.homeStr;
  const userName = isHome ? session.homeName : session.awayName;
  const oppName = isHome ? session.awayName : session.homeName;
  const oppChances = isHome ? session.chancesAway : session.chancesHome;
  const userReds = isHome ? session.redHome : session.redAway;

  const userWon = userGoals > oppGoals || (session.isKnockout && session.winnerId === (isHome ? session.homeId : session.awayId));
  const userDrew = userGoals === oppGoals;
  const userEliminated = Boolean(session.isKnockout) && !userWon;
  const tm = session.tacticMinutes || {};

  if ((tm.tudo_ou_nada || 0) >= 28 && userWon) {
    return {
      code: 'suicidal_genius',
      label: 'Loucura Genial',
      summary: `${userName} ignorou o manual, foi no "Tudo ou Nada" por ${tm.tudo_ou_nada} minutos e derrotou o ${oppName} (${session.hg}x${session.ag})!`
    };
  }

  if ((tm.retranca || 0) >= 32 && (userWon || (userDrew && !userEliminated && oppStr >= userStr + 5)) && oppChances >= 3) {
    return {
      code: 'bus_parked_heroics',
      label: 'Muralha Improvável',
      summary: `${userName} estacionou o ônibus por ${tm.retranca} minutos, suportou ${oppChances} chegadas de perigo do ${oppName} e saiu com o resultado (${session.hg}x${session.ag})!`
    };
  }

  if (userReds > 0 && userWon) {
    return {
      code: 'ten_men_miracle',
      label: 'Superação com 10',
      summary: `Mesmo com um expulso, o ${userName} superou a adversidade na raça e venceu o ${oppName} por ${session.hg}x${session.ag}!`
    };
  }

  if (oppStr - userStr >= 9 && userWon) {
    return {
      code: 'tactical_upset',
      label: 'Nó Tático',
      summary: `Contrariando todas as bolsas de apostas, o ${userName} deu nó tático no favorito ${oppName} (${session.hg}x${session.ag})!`
    };
  }

  return null;
}

/* ==========================================================================
   NARRAÇÃO DOS EVENTOS MINUTO A MINUTO
   ========================================================================== */
const CHANCE_LOOKS = {
  woodwork: { tone: 'warn', icon: 'woodwork' },
  save: { tone: 'chance', icon: 'glove' },
  wide: { tone: 'neutral', icon: 'chance' }
};

/** Complemento do gol: fim de jogo, empate ou goleada. Nos demais gols, nenhum. */
function getGoalExtraKey(min, { hg, ag }) {
  const isBlowout = Math.abs(hg - ag) >= 3;
  if (min >= 82 && !isBlowout) return 'late';
  if (hg === ag) return 'equalizer';
  return isBlowout ? 'blowout' : null;
}

export function narrateMatchEvent(ev, session, styleId = 'classico') {
  const style = getStyleKey(styleId);
  const out = [];
  const values = {
    clube: ev.side === 'home' ? session.homeName : session.awayName,
    rival: ev.side === 'home' ? session.awayName : session.homeName,
    jogador: ev.scorer ?? ev.actor,
    placar: `${session.homeAbbr} ${session.hg} x ${session.ag} ${session.awayAbbr}`
  };
  const say = (path, extraValues) => fillPhrase(takePhrase(session, style, path, ev), { ...values, ...extraValues });

  if (ev.type === 'goal') {
    const kind = BROADCAST_TEXTS[style].goalKind[ev.kind] ? ev.kind : 'placed';
    const detail = takeTaggedPhrase(session, style, `goalKind.${kind}`, ev);
    const text = say('goal', { lance: fillPhrase(detail.text, values) });
    const extraKey = getGoalExtraKey(ev.min, session);
    out.push({
      min: ev.min,
      type: 'goal',
      side: ev.side,
      tone: 'goal',
      icon: 'goal',
      text: extraKey ? `${text} ${say(`goalExtra.${extraKey}`)}` : text,
      take: pickTake(session, kind, detail.take),
      party: pickTake(session, 'party')
    });
    if (style === 'radio' && Math.random() < 0.35) {
      const sp = getSponsor();
      out.push({
        min: ev.min,
        type: 'merchan',
        tone: 'muted',
        icon: 'megaphone',
        text: `Golaço na velocidade de ${sp.brand} — "${sp.tagline}"`
      });
    }
    return out;
  }

  if (ev.type === 'chance') {
    const kind = CHANCE_LOOKS[ev.kind] ? ev.kind : 'wide';
    const { text, take } = takeTaggedPhrase(session, style, kind, ev);
    out.push({
      min: ev.min,
      type: 'chance',
      side: ev.side,
      ...CHANCE_LOOKS[kind],
      text: fillPhrase(text, values),
      take: pickTake(session, kind, take)
    });

    if (style === 'radio' && Math.random() < 0.14) {
      keepDrawSequence();
      out.push({ min: ev.min, type: 'flavor', tone: 'muted', icon: 'radio', text: say('booth') });
    }
    return out;
  }

  if (ev.type === 'yellow_card') {
    out.push({ min: ev.min, type: 'card', side: ev.side, tone: 'warn', icon: 'card-yellow', text: say('yellow') });
    return out;
  }

  if (ev.type === 'red_card') {
    out.push({ min: ev.min, type: 'red_card', side: ev.side, tone: 'danger', icon: 'card-red', text: say('red') });
    return out;
  }

  if (ev.type === 'tactic_change') {
    const tac = TACTICS_CONFIG[ev.tacticId] || TACTICS_CONFIG.equilibrado;
    const text = say('tactic', { 'tática': tac.name });
    out.push({ min: ev.min, type: 'tactic', side: ev.side, tone: 'info', icon: 'clipboard', text });
    return out;
  }

  if (ev.type === 'tactical_hint') {
    if (BROADCAST_TEXTS[style].hint[ev.code]) {
      out.push({ min: ev.min, type: 'hint', side: ev.side, tone: 'hint', icon: 'bulb', text: say(`hint.${ev.code}`) });
    }
    return out;
  }

  if (ev.type === 'halftime') {
    out.push({ min: 45, type: 'halftime', tone: 'info', icon: 'clock', text: say('halftime') });
    return out;
  }

  if (ev.type === 'penalties_start') {
    out.push({ min: 90, type: 'penalties_start', tone: 'info', icon: 'penalty', text: say('shootoutStart') });
    return out;
  }

  if (ev.type === 'penalties') {
    const text = say('shootoutEnd', {
      clube: session.winnerId === session.homeId ? session.homeName : session.awayName,
      placar: `${session.hg}x${session.ag}`,
      'pênaltis': style === 'radio' ? `${session.ph} a ${session.pa}` : `${session.ph} x ${session.pa}`
    });
    out.push({ min: 90, type: 'penalties', tone: 'goal', icon: 'penalty', text });
    return out;
  }

  if (ev.type === 'fulltime') {
    out.push({ min: 90, type: 'fulltime', tone: 'info', icon: 'flag', text: say('fulltime') });

    if (session.anomaly) {
      const anomText = style === 'classico'
        ? `PONDERAÇÃO DA CABINE (${session.anomaly.label}): ${session.anomaly.summary} O futebol mais uma vez desafiou a lógica!`
        : style === 'debochado'
          ? `QUEBRARAM A CALCULADORA (${session.anomaly.label}): ${session.anomaly.summary} Os teóricos da prancheta estão sem palavras!`
          : `HISTÓRICO, SURREAL, INACREDITÁVEL (${session.anomaly.label.toUpperCase()}): ${session.anomaly.summary} Amanhã é capa garantida no Jogada!!`;
      out.push({ min: 90, type: 'anomaly', tone: 'anomaly', icon: 'spark', text: anomText });
    }
    return out;
  }

  return out;
}

function getCareerNewsMeta(news) {
  if (!news || !news.title) return null;
  const map = {
    fired: { tag: 'BOMBA NA DIRETORIA', icon: 'warning', tone: 'red', promoteHeadline: true },
    transfer: { tag: 'DANÇA DAS CADEIRAS', icon: 'handshake', tone: 'gold', promoteHeadline: false },
    transfer_leak: { tag: 'BASTIDORES QUENTES', icon: 'warning', tone: 'red', promoteHeadline: true },
    hearing_survived: { tag: 'SALA DA DIRETORIA', icon: 'briefcase', tone: 'default', promoteHeadline: false },
    ultimatum_passed: { tag: 'PACTO CUMPRIDO', icon: 'check', tone: 'gold', promoteHeadline: false },
    market_sale: { tag: 'MERCADO DA BOLA', icon: 'coin', tone: 'default', promoteHeadline: false },
    market_release: { tag: 'VESTIÁRIO', icon: 'morale', tone: 'default', promoteHeadline: false },
    market_buy: { tag: 'REFORÇO', icon: 'handshake', tone: 'default', promoteHeadline: false },
    sponsor: { tag: 'NEGÓCIOS', icon: 'contract', tone: 'default', promoteHeadline: false },
    event: { tag: 'BASTIDORES', icon: 'briefcase', tone: 'default', promoteHeadline: false }
  };
  return map[news.type] || { tag: 'DIRETORIA', icon: 'briefcase', tone: 'default', promoteHeadline: false };
}

/**
 * Publica a edição do Jogada! no state e consome a notícia de bastidores, para
 * que ela saia em uma única edição em vez de se repetir a cada rodada.
 */
export function publishRoundGazette(state, dateResult, options = {}) {
  // Semana sem jogo não tem edição nova: a última continua na banca
  if (!dateResult || dateResult.type === 'special') return;
  const previousTunnel = state.gazette?.tunnel;
  state.gazette = buildRoundGazette(state, dateResult, options);
  state.gazette.tunnel = buildTunnel(state, previousTunnel);
  publishStory(state);
  if (state.career && !state.pureMode) state.career.lastNews = null;
}

/** Placar por extenso, do lado de quem venceu: "2 a 1" ou "1 a 1 e 4 a 3 nos pênaltis". */
function describeScore({ hg, ag, ph, pa }) {
  const inOrder = (a, b) => `${Math.max(a, b)} a ${Math.min(a, b)}`;
  return ph == null ? inOrder(hg, ag) : `${inOrder(hg, ag)} e ${inOrder(ph, pa)} nos pênaltis`;
}

/* ==========================================================================
   JOGADA! — CAPA E EDIÇÃO COMPLETA DA RODADA (COMPACTA PARA O STATE)
   Mantém o campo interno state.gazette para 100% de compatibilidade (v7).
   ========================================================================== */
export function buildRoundGazette(state, dateResult, options = {}) {
  if (!state || !dateResult || dateResult.type === 'special') return null;

  const year = state.year;
  const dateIndex = Math.max(0, getLastPlayedDateIndex(state));
  const dateObj = state.calendar[dateIndex];
  // Uma edição por semana com jogo: 46 por ano
  const editionNumber = (state.history.length * 46) + state.calendar.slice(0, dateIndex + 1).filter(isMatchDate).length;
  const sponsor = getSponsor();
  const divisions = getDivisionsConfig(state);
  const writeHeadline = (texts, facts) => {
    const [title, subtitle] = pickInTurn(texts, editionNumber)(facts);
    return { title, subtitle };
  };
  const stories = [];
  let headline = null;
  let isHistoricHeadline = false;

  if (dateResult.type === 'supercup') {
    isHistoricHeadline = true;
    const sc = state.supercup;
    const winner = getClubById(state, sc.winnerId);
    const loser = getClubById(state, sc.winnerId === sc.homeId ? sc.awayId : sc.homeId);
    const penTxt = sc.ph != null ? ` (${sc.ph}x${sc.pa} nos pênaltis)` : '';
    headline = {
      icon: 'trophy-supercup',
      badge: 'EDIÇÃO HISTÓRICA',
      title: `${winner.name.toUpperCase()} É CAMPEÃO DA SUPERCOPA ${year}!`,
      subtitle: `Em campo neutro, venceu o ${loser.name} por ${describeScore(sc)} e fechou a temporada com chave de ouro.`,
      tone: 'gold',
      homeId: sc.homeId,
      awayId: sc.awayId,
      score: `${sc.hg} x ${sc.ag}${penTxt}`
    };

    const stA = getSortedStandings(state.leagues[0], state.clubs);
    const champA = getClubById(state, stA[0].clubId);
    const champCup = getClubById(state, state.cup.championId);
    stories.push({
      tag: 'BALANÇO DO ANO',
      title: `Os donos da temporada ${year}`,
      text: `Série A ficou com ${champA.name} (${stA[0].pts} pts), Copa Nacional com ${champCup.name} e Supercopa nas mãos do ${winner.name}.`
    });
    stories.push({
      tag: 'BASTIDORES',
      title: 'Mercado já aquece para a virada do ano',
      text: `Diretorias das 4 divisões já fazem contas para a temporada ${year + 1}, com 12 acessos e 12 rebaixamentos mexendo no mapa nacional.`
    });
  } else if (dateResult.type === 'cup') {
    const sIdx = dateResult.stage;
    const stage = state.cup.stages[sIdx];
    const isFinal = sIdx === state.cup.stages.length - 1;

    if (isFinal) {
      isHistoricHeadline = true;
      const fm = stage.matches[0];
      const champ = getClubById(state, state.cup.championId);
      const runner = getClubById(state, state.cup.runnerUpId);
      const penTxt = fm.ph != null ? ` (${fm.ph}x${fm.pa} nos pênaltis)` : '';
      headline = {
        icon: 'trophy-cup',
        badge: 'CAMPEÃO DA COPA',
        title: `${champ.name.toUpperCase()} CONQUISTA A COPA NACIONAL ${year}!`,
        subtitle: `Triunfo sobre o ${runner.name} por ${describeScore(fm)}, na Grande Final em campo neutro.`,
        tone: 'gold',
        homeId: fm.homeId,
        awayId: fm.awayId,
        score: `${fm.hg} x ${fm.ag}${penTxt}`
      };
    } else {
      let bestUpset = null;
      let bestBlowout = null;
      let penCount = 0;

      for (const m of stage.matches) {
        if (m.ph != null) penCount += 1;
        const w = getClubById(state, m.winnerId);
        const l = getClubById(state, m.winnerId === m.homeId ? m.awayId : m.homeId);
        const divGap = w.div - l.div;
        const strGap = l.str - w.str;
        const scoreDiff = Math.abs(m.hg - m.ag);

        if (divGap >= 1 || strGap >= 8) {
          const upsetScore = divGap * 20 + strGap;
          if (!bestUpset || upsetScore > bestUpset.upsetScore) {
            bestUpset = { m, w, l, divGap, upsetScore };
          }
        }
        if (!bestBlowout || scoreDiff > bestBlowout.diff || (scoreDiff === bestBlowout.diff && (m.hg + m.ag) > bestBlowout.total)) {
          bestBlowout = { m, w, l, diff: scoreDiff, total: m.hg + m.ag };
        }
      }

      if (options.matchAnomaly) {
        const lm = options.liveSession;
        headline = {
          icon: 'spark',
          badge: options.matchAnomaly.label.toUpperCase(),
          title: options.matchAnomaly.summary,
          subtitle: `Repercussão imediata após a ${stage.name} da Copa Nacional ${year}.`,
          tone: 'gold',
          homeId: lm?.homeId ?? null,
          awayId: lm?.awayId ?? null,
          score: lm ? `${lm.hg} x ${lm.ag}` : ''
        };
      } else if (bestUpset) {
        const pm = bestUpset.m;
        const penTxt = pm.ph != null ? ` (${pm.ph}x${pm.pa} pên.)` : '';
        headline = {
          icon: 'tactic-contra',
          badge: 'ZEBRA NA COPA',
          ...writeHeadline(CUP_UPSET_HEADLINES, {
            win: bestUpset.w.name,
            lose: bestUpset.l.name,
            winDiv: DIV_NAMES[bestUpset.w.div],
            loseDiv: DIV_NAMES[bestUpset.l.div],
            score: describeScore(pm)
          }),
          tone: 'red',
          homeId: pm.homeId,
          awayId: pm.awayId,
          score: `${pm.hg} x ${pm.ag}${penTxt}`
        };
      } else if (bestBlowout) {
        const bm = bestBlowout.m;
        headline = {
          icon: 'trophy-cup',
          badge: `COPA — ${stage.name.toUpperCase()}`,
          ...writeHeadline(CUP_WIN_HEADLINES, { win: bestBlowout.w.name, lose: bestBlowout.l.name, score: describeScore(bm) }),
          tone: 'default',
          homeId: bm.homeId,
          awayId: bm.awayId,
          score: `${bm.hg} x ${bm.ag}`
        };
      }

      if (bestBlowout && (!headline || headline.homeId !== bestBlowout.m.homeId)) {
        stories.push({
          tag: 'BOLA CHEIA',
          title: `${bestBlowout.w.name} não tomou conhecimento`,
          text: `Aplicou ${bestBlowout.m.hg}x${bestBlowout.m.ag} no ${bestBlowout.l.name} e avançou com moral na Copa.`
        });
      }
      stories.push({
        tag: 'RESUMO DA FASE',
        title: `${stage.matches.length} confrontos e ${penCount} decisão(ões) nos pênaltis`,
        text: penCount > 0
          ? `A ${stage.name} exigiu coração forte: ${penCount} vaga(s) só saíram na marca da cal.`
          : `Rodada eliminatória decidida no tempo normal em todos os estádios da ${stage.name}.`
      });
    }
  } else if (dateResult.type === 'league') {
    const r = dateResult.round;
    const totalRounds = state.leagues[0].rounds.length;
    const isFinalRound = r === totalRounds - 1;
    const isLateSeason = r >= totalRounds - 4;
    const standingsA = getSortedStandings(state.leagues[0], state.clubs);
    const leaderA = getClubById(state, standingsA[0].clubId);
    const secondA = getClubById(state, standingsA[1].clubId);
    const gapA = standingsA[0].pts - standingsA[1].pts;

    // Goleada só ocupa duas capas seguidas com 5 gols de diferença ou mais
    const wasBlowout = Boolean(state.gazette?.headline.badge.startsWith('GOLEADA'));
    let biggestWin = null;
    let widestMargin = 0;
    let biggestUpset = null;
    let followedMatchInfo = null;

    for (const league of state.leagues) {
      const matches = league.rounds[r] || [];
      for (const m of matches) {
        const cH = getClubById(state, m.homeId);
        const cA = getClubById(state, m.awayId);
        const diff = Math.abs(m.hg - m.ag);
        const totalGoals = m.hg + m.ag;
        widestMargin = Math.max(widestMargin, diff);

        if (state.followedClubId !== null && (m.homeId === state.followedClubId || m.awayId === state.followedClubId)) {
          followedMatchInfo = { m, cH, cA, league };
        }

        const winBonus = league.div === 0 ? 1.5 : 0;
        if (!biggestWin || (diff + winBonus) > biggestWin.score || (diff + winBonus === biggestWin.score && totalGoals > biggestWin.totalGoals)) {
          biggestWin = { m, cH, cA, league, diff, totalGoals, score: diff + winBonus };
        }

        if (m.hg !== m.ag) {
          const w = m.hg > m.ag ? cH : cA;
          const l = m.hg > m.ag ? cA : cH;
          const strGap = l.str - w.str;
          if (strGap >= 7 && (!biggestUpset || strGap > biggestUpset.strGap)) {
            biggestUpset = { m, w, l, league, strGap };
          }
        }
      }
    }

    if (isFinalRound) {
      isHistoricHeadline = true;
      headline = {
        icon: 'trophy-a',
        badge: 'CAMPEÃO NACIONAL',
        title: `${leaderA.name.toUpperCase()} É CAMPEÃO DA SÉRIE A ${year}!`,
        subtitle: gapA > 0
          ? `Fechou as ${totalRounds} rodadas com ${standingsA[0].pts} pontos, ${gapA} à frente do vice ${secondA.name}.`
          : `Fechou as ${totalRounds} rodadas com ${standingsA[0].pts} pontos e superou o vice ${secondA.name} nos critérios de desempate.`,
        tone: 'gold',
        homeId: leaderA.id,
        awayId: secondA.id,
        score: `${standingsA[0].pts} pts`
      };
    } else if (options.matchAnomaly && followedMatchInfo) {
      headline = {
        icon: 'spark',
        badge: options.matchAnomaly.label.toUpperCase(),
        title: options.matchAnomaly.summary,
        subtitle: `Jogada ousada na ${r + 1}ª rodada da ${followedMatchInfo.league.name} vira assunto nas mesas-redondas.`,
        tone: 'gold',
        homeId: followedMatchInfo.cH.id,
        awayId: followedMatchInfo.cA.id,
        score: `${followedMatchInfo.m.hg} x ${followedMatchInfo.m.ag}`
      };
    } else if (gapA > (totalRounds - 1 - r) * 3) {
      isHistoricHeadline = true;
      headline = {
        icon: 'trophy-a',
        badge: 'TÍTULO ANTECIPADO',
        title: `FAIXA NO PEITO! ${leaderA.name} garante a Série A com antecedência!`,
        subtitle: `Com ${standingsA[0].pts} pontos (${gapA} de frente para o ${secondA.name}), ninguém mais alcança o líder.`,
        tone: 'gold',
        homeId: leaderA.id,
        awayId: secondA.id,
        score: `${standingsA[0].pts} pts`
      };
    } else if (biggestWin && biggestWin.diff >= (wasBlowout ? 5 : 4)) {
      const w = biggestWin.m.hg > biggestWin.m.ag ? biggestWin.cH : biggestWin.cA;
      const l = biggestWin.m.hg > biggestWin.m.ag ? biggestWin.cA : biggestWin.cH;
      headline = {
        icon: 'tactic-allout',
        badge: `GOLEADA NA ${biggestWin.league.name.toUpperCase()}`,
        ...writeHeadline(BLOWOUT_HEADLINES, {
          win: w.name,
          lose: l.name,
          goals: Math.max(biggestWin.m.hg, biggestWin.m.ag),
          score: describeScore(biggestWin.m)
        }),
        tone: 'red',
        homeId: biggestWin.cH.id,
        awayId: biggestWin.cA.id,
        score: `${biggestWin.m.hg} x ${biggestWin.m.ag}`
      };
    } else if (biggestUpset) {
      headline = {
        icon: 'tactic-contra',
        badge: 'ZEBRA DA RODADA',
        ...writeHeadline(UPSET_HEADLINES, {
          win: biggestUpset.w.name,
          lose: biggestUpset.l.name,
          league: biggestUpset.league.name,
          score: describeScore(biggestUpset.m)
        }),
        tone: 'red',
        homeId: biggestUpset.m.homeId,
        awayId: biggestUpset.m.awayId,
        score: `${biggestUpset.m.hg} x ${biggestUpset.m.ag}`
      };
    } else {
      headline = {
        icon: isLateSeason ? 'clock' : 'newspaper',
        badge: isLateSeason ? 'RETA FINAL QUENTE' : `${r + 1}ª RODADA`,
        ...writeHeadline(gapA <= 2 ? TIGHT_LEAD_HEADLINES : CLEAR_LEAD_HEADLINES, {
          first: leaderA.name,
          second: secondA.name,
          gap: gapA,
          points: standingsA[0].pts,
          gapText: gapA === 0
            ? `Os dois têm ${countPoints(standingsA[0].pts)}`
            : `São ${countPoints(standingsA[0].pts)} contra ${standingsA[1].pts}`
        }),
        tone: 'default',
        homeId: leaderA.id,
        awayId: secondA.id,
        score: `${standingsA[0].pts} pts`
      };
    }

    if (biggestWin) {
      const w = biggestWin.m.hg > biggestWin.m.ag ? biggestWin.cH : biggestWin.cA;
      const l = biggestWin.m.hg > biggestWin.m.ag ? biggestWin.cA : biggestWin.cH;
      stories.push({
        tag: 'BOLA CHEIA',
        title: `${w.name} brilha na ${biggestWin.league.name}`,
        text: `Vitória por ${Math.max(biggestWin.m.hg, biggestWin.m.ag)}x${Math.min(biggestWin.m.hg, biggestWin.m.ag)} sobre o ${l.name} foi ${biggestWin.diff === widestMargin ? 'o placar mais elástico' : 'o grande destaque'} da rodada.`
      });
    }

    const z4Start = Math.max(0, standingsA.length - divisions[0].relegateCount);
    const lanternA = getClubById(state, standingsA[standingsA.length - 1].clubId);
    const borderZ4 = getClubById(state, standingsA[z4Start]?.clubId);
    if (lanternA && borderZ4) {
      stories.push({
        tag: 'ALERTA NO Z4',
        title: `Sinal vermelho aceso para ${lanternA.name}`,
        text: `Lanterna da Série A soma ${standingsA[standingsA.length - 1].pts} pts; ${borderZ4.name} abre a zona de degola com ${standingsA[z4Start].pts} pts.`
      });
    }

    const leadersBCD = [1, 2, 3]
      .filter(i => state.leagues[i])
      .map(i => {
        const st = getSortedStandings(state.leagues[i], state.clubs);
        const c = getClubById(state, st[0].clubId);
        return `Série ${DIV_SHORT[i]}: ${c.name} (${st[0].pts} pts)`;
      });
    stories.push({
      tag: 'GIRO DO ACESSO',
      title: 'Quem puxa a fila nas divisões de acesso',
      text: leadersBCD.join(' • ') + '.'
    });
  }

  // Cobertura editorial do Modo Carreira (Diretoria, Mercado, Ultimato, Demissão e Dança das Cadeiras)
  // No modo Só Futebol, o jornal não fala de Diretoria nem de dinheiro
  const career = state.pureMode ? null : state.career;
  const careerNews = options.careerNews || career?.lastNews || null;
  if (careerNews && careerNews.title) {
    const meta = getCareerNewsMeta(careerNews);
    stories.unshift({
      tag: meta.tag,
      title: careerNews.title,
      text: careerNews.detail || 'Bastidores agitados nos corredores do clube.'
    });

    if (meta.promoteHeadline && !isHistoricHeadline && !options.matchAnomaly) {
      headline = {
        icon: meta.icon,
        badge: meta.tag,
        title: careerNews.title,
        subtitle: careerNews.detail || 'Crise política domina as capas esportivas da rodada.',
        tone: meta.tone,
        homeId: state.followedClubId,
        awayId: null,
        score: ''
      };
    }
  }

  const standingsA = getSortedStandings(state.leagues[0], state.clubs);
  const bottomClub = getClubById(state, standingsA[standingsA.length - 1]?.clubId) || state.clubs[0];
  const topClub = getClubById(state, standingsA[0]?.clubId) || state.clubs[0];
  const userClub = state.followedClubId !== null ? getClubById(state, state.followedClubId) : null;

  const cornetaPool = [
    {
      title: 'Nota Oficial de "Total Apoio"',
      text: `Diretoria do ${bottomClub.name} bancou o treinador em entrevista coletiva — no dicionário da bola, isso costuma valer até o próximo domingo.`
    },
    {
      title: 'Clima de "Racha" no Estacionamento?',
      text: `Setoristas juram que ouviram cobrança forte no vestiário após a rodada. Assessoria garante que era só discussão sobre o sabor da pizza.`
    },
    {
      title: 'Empolgação nas Redes',
      text: `Torcida do ${topClub.name} já faz contas, reserva churrasqueira e cria música nova — o departamento de futebol pede "pés no chão".`
    },
    {
      title: 'Chuva de Cartões e Reclamação',
      text: `Comentaristas de arbitragem passaram duas horas debatendo um lateral invertido no meio-campo. O futebol brasileiro segue intacto.`
    },
    {
      title: 'Prancheta Sob Suspeita',
      text: `Conselheiros de arquibancada afirmam que resolveriam o esquema tático do ${bottomClub.name} "em cinco minutos de conversa no bar".`
    }
  ];

  // Cornetas personalizadas pela situação da carreira do jogador
  if (userClub && career) {
    if (career.ultimatum) {
      cornetaPool.push({
        title: 'Relógio Correndo no CT!',
        text: `Torcida do ${userClub.name} já conta nos dedos: restam ${career.ultimatum.gamesLeft} jogo(s) para bater a meta do ultimato da diretoria.`
      });
    } else if (career.boardTrust <= 32) {
      cornetaPool.push({
        title: 'Fritura nos Bastidores',
        text: `Conselheiros do ${userClub.name} já circulam nomes de substitutos no grupo de mensagens — a confiança anda por um fio.`
      });
    } else if (career.cash < 0) {
      cornetaPool.push({
        title: 'Calculadora no Departamento Financeiro',
        text: `No ${userClub.name}, o tesoureiro já pediu café sem açúcar e sugeriu vender alguma promessa para tirar o caixa do vermelho.`
      });
    }
  }

  return {
    year,
    dateIndex,
    dateLabel: dateObj.label,
    editionNumber,
    headline: headline || {
      icon: 'newspaper',
      badge: 'JOGADA!',
      title: `Rodada movimentada na temporada ${year}`,
      subtitle: 'Confira os resultados completos na Central da Rodada.',
      tone: 'default',
      homeId: null,
      awayId: null,
      score: ''
    },
    stories: stories.slice(0, 4),
    corneta: pick(cornetaPool),
    sponsor
  };
}