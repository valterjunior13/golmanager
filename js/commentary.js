/* ==========================================================================
   MOTOR DE NARRAÇÃO INTELIGENTE, 3 CANAIS DE TRANSMISSÃO & JOGADA!
   100% puro (zero dependência de DOM/window) e 100% autoral/paródia.
   Sprint 7: Placas paródia para o visor canvas, legendas de pré-jogo na cabine
   e narração cobrança a cobrança da disputa de pênaltis.
   Sprint 8 (v1.0): Cobertura de Diretoria, Cartas, Mercado, Ultimatos,
   Demissões e Dança das Cadeiras no jornal Jogada! e na cabine pré-jogo.
   ========================================================================== */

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

/**
 * Legenda curta exibida na vinheta de pré-jogo da cabine no visor pixel-art.
 */
export function getPreMatchVisorCaption(session, styleId = 'classico') {
  const style = getStyleKey(styleId);
  const homeAbbr = (session?.homeAbbr || 'MAN').toUpperCase();
  const awayAbbr = (session?.awayAbbr || 'VIS').toUpperCase();
  const isFinal = Boolean(session?.isNeutral);
  const isKo = Boolean(session?.isKnockout);

  if (style === 'debochado') {
    return {
      style,
      channelName: 'JOSETV AO VIVO',
      hostLabel: 'LIVE DA RESENHA',
      line1: `${homeAbbr} x ${awayAbbr} NO AR!`,
      line2: isFinal ? 'VALE TACA! SEGURA O CHAT!' : isKo ? 'MATA-MATA SEM CHORO!' : 'PROMESSA DE RESENHA!'
    };
  }

  if (style === 'radio') {
    return {
      style,
      channelName: 'TRANSATLANTICA 100,3',
      hostLabel: 'CABINE DE RADIO',
      line1: `ALO OUVINTE: ${homeAbbr} x ${awayAbbr}!`,
      line2: isFinal ? 'CORACAO A MIL NA DECISAO!' : 'SEGURA O FOLEGO QUE VAI ROLAR!'
    };
  }

  return {
    style,
    channelName: 'REDE BLOB ESPORTES',
    hostLabel: 'TRANSMISSAO OFICIAL',
    line1: `BEM-VINDOS: ${homeAbbr} x ${awayAbbr}`,
    line2: isFinal ? 'GRANDE DECISAO EM CAMPO NEUTRO!' : isKo ? 'DUELO ELIMINATORIO HOJE!' : 'HAJA CORACAO NO GRAMADO!'
  };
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

  if (style === 'classico') {
    lines.push({
      min: 0,
      type: 'prematch',
      tone: 'info',
      icon: 'tv',
      text: pick([
        `Boa noite, torcedor ligado na Rede Blob! ${comp}: ${home} e ${away} entram em campo. Cenário de ${matchupFlavor}.`,
        `Atenção, amigos do futebol na Rede Blob! Tudo pronto no gramado para ${home} x ${away}, pela ${comp}. Expectativa de grande espetáculo!`,
        `Equipes perfiladas, estádio pulsante na tela da Rede Blob! ${home} recebe o ${away} (${comp}) — haja coração para acompanhar os próximos 90 minutos!`
      ])
    });
  } else if (style === 'debochado') {
    lines.push({
      min: 0,
      type: 'prematch',
      tone: 'info',
      icon: 'laptop',
      text: pick([
        `Salve, rapaziada da JoséTV! ${home} x ${away} (${comp}). Promessa de futebol arte… ou de um 0x0 sonolento com três chutões pra fora. Vamos ver!`,
        `Está no ar a live oficial da JoséTV para ${home} x ${away}! Cenário de ${matchupFlavor} — prepara o café porque a prancheta vai ferver hoje.`,
        `Boa noite pro chat da JoséTV e pra quem acredita em milagre tático! ${home} e ${away} se encaram pela ${comp}. Já escolheu quem vai culpar se der errado?`
      ])
    });
  } else {
    const sp = getSponsor();
    lines.push({
      min: 0,
      type: 'prematch',
      tone: 'info',
      icon: 'radio',
      text: pick([
        `ALÔ, ALÔ, AMIGO OUVINTE DA TRANSATLÂNTICA 100,3! Microfone aberto, coração a mil por hora para ${home} e ${away} pela ${comp}! Cenário de ${matchupFlavor}, arquibancada pegando fogo e o cronômetro já coçando o dedo do árbitro!`,
        `ATENÇÃO CORRENTE ESPORTIVA! Transatlântica 100,3 no ar direto da cabine de imprensa! ${home} contra ${away} (${comp}) — se piscar perde lance, porque aqui a palavra corre mais rápido que ponta-esquerda em contra-ataque!`
      ])
    });
    lines.push({
      min: 0,
      type: 'merchan',
      tone: 'muted',
      icon: 'megaphone',
      text: `Oferecimento de ${sp.brand}: "${sp.tagline}" — Bola no centro do gramado!`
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
export function narratePenaltyKick(kick, session, styleId = 'classico') {
  const style = getStyleKey(styleId);
  const sideName = kick.side === 'home' ? session.homeName : session.awayName;
  const oppName = kick.side === 'home' ? session.awayName : session.homeName;
  const label = kick.isSuddenDeath ? `Alternada #${kick.round - 5}` : `${kick.round}ª cobrança`;
  const scoreTxt = `(${session.homeAbbr} ${kick.phAfter} x ${kick.paAfter} ${session.awayAbbr})`;

  if (kick.outcome === 'goal') {
    const text = style === 'classico'
      ? `Pênaltis (${label}): ${kick.scorer} (${sideName}) bate firme e CONVERTE! ${scoreTxt}`
      : style === 'debochado'
        ? `Pênaltis (${label}): ${kick.scorer} (${sideName}) tirou onda e GUARDOU com frieza! ${scoreTxt}`
        : `PÊNALTIS (${label.toUpperCase()}): PARTIU ${kick.scorer.toUpperCase()}... É REDE DO ${sideName.toUpperCase()}! ${scoreTxt}!`;
    return {
      min: 90,
      type: 'penalty_kick',
      side: kick.side,
      tone: 'goal',
      icon: 'penalty',
      text
    };
  }

  if (kick.outcome === 'save') {
    const text = style === 'classico'
      ? `Pênaltis (${label}): DEFENDEU O GOLEIRO DO ${oppName.toUpperCase()}! Parou a cobrança de ${kick.scorer} (${sideName})! ${scoreTxt}`
      : style === 'debochado'
        ? `Pênaltis (${label}): PEGOU O PAREDÃO! Goleiro do ${oppName} leu a mente de ${kick.scorer} (${sideName})! ${scoreTxt}`
        : `PÊNALTIS (${label.toUpperCase()}): ESPETACULAR O GOLEIRO DO ${oppName.toUpperCase()}! VOOU NO CANTO E BUSCOU O CHUTE DE ${kick.scorer.toUpperCase()}! ${scoreTxt}!`;
    return {
      min: 90,
      type: 'penalty_kick',
      side: kick.side,
      tone: 'chance',
      icon: 'glove',
      text
    };
  }

  if (kick.outcome === 'post') {
    const text = style === 'classico'
      ? `Pênaltis (${label}): NA TRAVE! ${kick.scorer} (${sideName}) carimba o poste e desperdiça! ${scoreTxt}`
      : style === 'debochado'
        ? `Pênaltis (${label}): EXPLODIU NO FERRO! A trave salvou o ${oppName} no chute de ${kick.scorer} (${sideName})! ${scoreTxt}`
        : `PÊNALTIS (${label.toUpperCase()}): PÁÁÁ NO POSTE! ${kick.scorer.toUpperCase()} (${sideName}) ACERTOU A TRAVE E A BOLA NÃO ENTROU! ${scoreTxt}!`;
    return {
      min: 90,
      type: 'penalty_kick',
      side: kick.side,
      tone: 'warn',
      icon: 'woodwork',
      text
    };
  }

  const text = style === 'classico'
    ? `Pênaltis (${label}): PARA FORA! ${kick.scorer} (${sideName}) bate por cima do travessão! ${scoreTxt}`
    : style === 'debochado'
      ? `Pênaltis (${label}): ISOLOU! ${kick.scorer} (${sideName}) mandou a bola de presente pra arquibancada! ${scoreTxt}`
      : `PÊNALTIS (${label.toUpperCase()}): PRA FORAAA! ${kick.scorer.toUpperCase()} (${sideName}) MANDOU POR CIMA DA META! ${scoreTxt}!`;
  return {
    min: 90,
    type: 'penalty_kick',
    side: kick.side,
    tone: 'danger',
    icon: 'warning',
    text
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
const GOAL_KIND_PHRASES = {
  classico: {
    long_shot: 'um petardo de fora da área no ângulo',
    header: 'cabeçada firme no cantinho após cobrança de escanteio',
    counter: 'contra-ataque mortal em três toques',
    keeper_error: 'chute rasteiro que passou por baixo do goleiro',
    penalty: 'cobrança de pênalti com muita categoria',
    placed: 'chute colocado sem nenhuma chance de defesa'
  },
  debochado: {
    long_shot: 'um foguete lá da casa do chapéu que o goleiro só fotografou',
    header: 'testada certeira no meio de uma zaga que estava só olhando a paisagem',
    counter: 'contra-ataque de manual enquanto a defesa adversária voltava de ônibus',
    keeper_error: 'frangaço histórico — a bola pediu licença e entrou mansa',
    penalty: 'pênalti batido com frieza de quem não deve nada no carnê',
    placed: 'tapinha estiloso no canto, com direito a pose pra câmera'
  },
  radio: {
    long_shot: 'UM CANHONAÇO DE MUITO LONGE ONDE A CORUJA FAZ O NINHO, EXPLODINDO A GARGANTA DA TORCIDA',
    header: 'SUBIU NO TERCEIRO ANDAR DE CABEÇA PARA MANDAR NO FUNDO DO BARBANTE',
    counter: 'CONTRAGOLPE RELÂMPAGO EM VELOCIDADE DE FOGUETE, NÃO DEU NEM TEMPO DE RESPIRAR',
    keeper_error: 'BATEU MASCARADO, A BOLA ENGANOU TODO MUNDO E MORREU LÁ DENTRO DO CAJADO',
    penalty: 'BATEU NA MARCA DA CAL COM O CORAÇÃO NA PONTA DA CHUTEIRA E ESTUFOU A REDE',
    placed: 'CHAPA COM AÇÚCAR NO CANTINHO, UMA PINTURA DE QUADRO PARA A HISTÓRIA DO RÁDIO'
  }
};

export function narrateMatchEvent(ev, session, styleId = 'classico') {
  const style = getStyleKey(styleId);
  const out = [];
  const sideName = ev.side === 'home' ? session.homeName : session.awayName;
  const oppName = ev.side === 'home' ? session.awayName : session.homeName;
  const scoreTxt = `${session.homeAbbr} ${session.hg} x ${session.ag} ${session.awayAbbr}`;

  if (ev.type === 'goal') {
    const flavor = (GOAL_KIND_PHRASES[style] && GOAL_KIND_PHRASES[style][ev.kind]) || GOAL_KIND_PHRASES[style].placed;
    const isLate = ev.min >= 82;
    const isEqualizer = session.hg === session.ag;
    const isBlowout = Math.abs(session.hg - session.ag) >= 3;

    let extra = '';
    if (isLate && !isBlowout) {
      extra = style === 'radio'
        ? ' É NO APAGAR DAS LUZES, MEU DEUS DO CÉU!'
        : style === 'debochado'
          ? ' Golzinho cruel pra estragar o domingo do rival!'
          : ' Momento dramático na reta final da partida!';
    } else if (isEqualizer) {
      extra = style === 'radio'
        ? ' TUDO IGUAL NO PLACAR, O JOGO PEGOU FOGO!'
        : style === 'debochado'
          ? ' Empatou e deixou a resenha viva!'
          : ' Tudo igual novamente no marcador!';
    } else if (isBlowout) {
      extra = style === 'debochado'
        ? ' Já virou passeio — pode chamar o intervalo técnico!'
        : ' Goleada se desenhando em campo!';
    }

    if (style === 'classico') {
      out.push({
        min: ev.min,
        type: 'goal',
        side: ev.side,
        tone: 'goal',
        icon: 'goal',
        text: `GOOOOL DO ${sideName.toUpperCase()}! ${ev.scorer} marca com ${flavor}! Placar: ${scoreTxt}.${extra}`
      });
    } else if (style === 'debochado') {
      out.push({
        min: ev.min,
        type: 'goal',
        side: ev.side,
        tone: 'goal',
        icon: 'goal',
        text: `CAIU NA REDE! ${ev.scorer} (${sideName}) mandou ${flavor}! Agora ${scoreTxt}.${extra}`
      });
    } else {
      out.push({
        min: ev.min,
        type: 'goal',
        side: ev.side,
        tone: 'goal',
        icon: 'goal',
        text: `GOOOOOOOOOOL! É REDE, É REDE, É REDE DO ${sideName.toUpperCase()}! ${ev.scorer.toUpperCase()}! ${flavor}! Marca no seu caderninho, ouvinte: ${scoreTxt}!${extra}`
      });
      if (Math.random() < 0.35) {
        const sp = getSponsor();
        out.push({
          min: ev.min,
          type: 'merchan',
          tone: 'muted',
          icon: 'megaphone',
          text: `Golaço na velocidade de ${sp.brand} — "${sp.tagline}"`
        });
      }
    }
    return out;
  }

  if (ev.type === 'chance') {
    if (ev.kind === 'woodwork') {
      const text = style === 'classico'
        ? `NA TRAVE! ${ev.actor} (${sideName}) finaliza com perigo e carimba o poste do ${oppName}!`
        : style === 'debochado'
          ? `PÁÁÁ! ${ev.actor} (${sideName}) quase entorta a trave! Faltou um dedinho de calibragem.`
          : `UUUUUUUH! EXPLODIU NO FERRO! ${ev.actor} (${sideName}) soltou a bomba, a trave ainda está tremendo e o torcedor quase caiu da cadeira!`;
      out.push({ min: ev.min, type: 'chance', side: ev.side, tone: 'warn', icon: 'woodwork', text });
    } else if (ev.kind === 'save') {
      const text = style === 'classico'
        ? `DEFESAÇA! O goleiro do ${oppName} voa no canto para impedir o gol de ${ev.actor} (${sideName})!`
        : style === 'debochado'
          ? `MILAGRE! O goleiro do ${oppName} tirou uma bola impossível de ${ev.actor} — vai pedir aumento depois dessa.`
          : `DEFENDEU NO PURO REFLEXO! Que ponte cinematográfica do paredão do ${oppName} salvando o chute à queima-roupa de ${ev.actor}!`;
      out.push({ min: ev.min, type: 'chance', side: ev.side, tone: 'chance', icon: 'glove', text });
    } else {
      const text = style === 'classico'
        ? `Passou perto! ${ev.actor} (${sideName}) arrisca e a bola tira tinta da trave do ${oppName}.`
        : style === 'debochado'
          ? `Quase! ${ev.actor} (${sideName}) assustou o goleiro… e por pouco não acerta o fotógrafo atrás do gol.`
          : `RASPANDO A FORQUILHA! ${sideName} chega em bloco, ${ev.actor} solta o pé e a bola passa tirando tinta do travessão!`;
      out.push({ min: ev.min, type: 'chance', side: ev.side, tone: 'neutral', icon: 'chance', text });
    }

    if (style === 'radio' && Math.random() < 0.14) {
      out.push({
        min: ev.min,
        type: 'flavor',
        tone: 'muted',
        icon: 'radio',
        text: pick([
          'Segura o fôlego, ouvinte, que o telex da cabine não está vencendo digitar tudo que acontece nesse gramado!',
          'Não pisca não! Se o texto passou rápido demais aí na tela, é porque o jogo está a duzentos por hora!',
          'A gente narra até o gandula correndo atrás da bola — ritmo frenético na Transatlântica 100,3!'
        ])
      });
    }
    return out;
  }

  if (ev.type === 'yellow_card') {
    const text = style === 'classico'
      ? `Cartão amarelo para ${ev.actor} (${sideName}) após falta dura no meio-campo.`
      : style === 'debochado'
        ? `Amarelou! ${ev.actor} (${sideName}) chegou atrasado e levou o bilhete de advertência do juiz.`
        : `SUBIU O AMARELO! ${ev.actor} (${sideName}) parou o lance na base do carinho bruto e entrou no caderninho da arbitragem!`;
    out.push({ min: ev.min, type: 'card', side: ev.side, tone: 'warn', icon: 'card-yellow', text });
    return out;
  }

  if (ev.type === 'red_card') {
    const text = style === 'classico'
      ? `EXPULSO! ${ev.actor} (${sideName}) recebe o cartão vermelho direto! ${sideName} fica com 10 em campo.`
      : style === 'debochado'
        ? `CHUVEIRO MAIS CEDO! ${ev.actor} (${sideName}) perdeu a cabeça e deixou o time na mão com um a menos!`
        : `VERMELHO DIRETO! CONFUSÃO NO GRAMADO! ${ev.actor} (${sideName}) está fora do combate — drama total para o ${sideName} com 10 jogadores!`;
    out.push({ min: ev.min, type: 'red_card', side: ev.side, tone: 'danger', icon: 'card-red', text });
    return out;
  }

  if (ev.type === 'tactic_change') {
    const tac = TACTICS_CONFIG[ev.tacticId] || TACTICS_CONFIG.equilibrado;
    const text = style === 'classico'
      ? `Alteração tática no ${sideName}: equipe ajusta a postura para ${tac.name}.`
      : style === 'debochado'
        ? `Mexida na prancheta do ${sideName}: o professor chamou o capitão e mandou ir de ${tac.name}.`
        : `ATENÇÃO REPÓRTER DE CAMPO! O banco do ${sideName} gesticula muito e vira a chave imediatamente para ${tac.name}!`;
    out.push({ min: ev.min, type: 'tactic', side: ev.side, tone: 'info', icon: 'clipboard', text });
    return out;
  }

  if (ev.type === 'tactical_hint') {
    const hintTexts = {
      early_all_out: {
        classico: `Análise da cabine: ${sideName} se lança inteiro no ataque muito cedo e já oferece um corredor perigoso nas costas da zaga.`,
        debochado: `Corajoso (ou imprudente?): o ${sideName} ligou o modo "seja o que Deus quiser" antes do intervalo e a defesa ficou no mano a mano.`,
        radio: `OLHA O PERIGO NA RETAGUARDA! O ${sideName} adiantou todo mundo muito cedo, o fôlego vai cobrar a conta e o ${oppName} já fareja o contragolpe!`
      },
      losing_retranca: {
        classico: `Observação tática: atrás no placar, o ${sideName} segue muito recuado — fica difícil buscar o empate sem avançar as linhas.`,
        debochado: `Alguém avisa o banco do ${sideName} que estão perdendo o jogo? A retranca está linda, só faltou tentar empatar.`,
        radio: `A TORCIDA COBRA! Perdendo o jogo e todo fechado atrás, o ${sideName} precisa soltar o freio de mão se quiser reagir!`
      },
      early_retranca: {
        classico: `Cuidado estratégico: o ${sideName} recuou demais ainda muito cedo e começa a chamar o ${oppName} para a entrada da área.`,
        debochado: `Estacionar o ônibus tão cedo assim é teste de fé… o ${oppName} já montou acampamento na intermediária.`,
        radio: `PRESSÃO ENORME! O ${sideName} se fechou cedo demais e está chamando o ${oppName} pro abafa!`
      },
      high_fatigue: {
        classico: `Atenção ao desgaste físico: a intensidade alta começa a pesar nas pernas do ${sideName}, que perde precisão na volta defensiva.`,
        debochado: `Oxigênio no banco do ${sideName}! Os caras correram uma maratona em 20 minutos e já estão com a língua pra fora.`,
        radio: `PERNAS PESADAS NO GRAMADO! O ${sideName} queimou todo o combustível nessa blitz e o fôlego está no vermelho!`
      },
      counter_working: {
        classico: `Leitura precisa: a postura de Contra-ataque do ${sideName} encaixou bem e vem encontrando espaços nas costas do ${oppName}.`,
        debochado: `Olha a armadilha funcionando! O ${sideName} deixou o ${oppName} se empolgar e está espetando bonito no contra-ataque.`,
        radio: `QUE LEITURA DE JOGO! O ${sideName} arma a arapuca no contragolpe e cada roubada de bola vira perigo real!`
      }
    };

    const pool = hintTexts[ev.code];
    if (pool && pool[style]) {
      out.push({ min: ev.min, type: 'hint', side: ev.side, tone: 'hint', icon: 'bulb', text: pool[style] });
    }
    return out;
  }

  if (ev.type === 'halftime') {
    const text = style === 'classico'
      ? `Fim do 1º tempo! Placar parcial: ${scoreTxt}. Momento ideal para reavaliar a estratégia.`
      : style === 'debochado'
        ? `Intervalo na JoséTV! ${scoreTxt}. Hora da preleção motivacional (ou da bronca no vestiário).`
        : `APITA O ÁRBITRO, FIM DOS PRIMEIROS 45 MINUTOS! ${scoreTxt} no placar eletrônico da Transatlântica 100,3!`;
    out.push({ min: 45, type: 'halftime', tone: 'info', icon: 'clock', text });
    return out;
  }

  if (ev.type === 'penalties_start') {
    const text = style === 'classico'
      ? `Tudo igual aos 90 minutos (${scoreTxt})! Teremos disputa de pênaltis para definir a vaga!`
      : style === 'debochado'
        ? `Empate em ${scoreTxt}! Prepara o coração porque agora é a loteria da marca da cal!`
        : `EMPATE NO TEMPO NORMAL (${scoreTxt})! HORA DA VERDADE NOS PÊNALTIS, TESTE CARDÍACO NA TRANSATLÂNTICA 100,3!`;
    out.push({ min: 90, type: 'penalties_start', tone: 'info', icon: 'penalty', text });
    return out;
  }

  if (ev.type === 'penalties') {
    const winnerName = session.winnerId === session.homeId ? session.homeName : session.awayName;
    const text = style === 'classico'
      ? `DISPUTA DE PÊNALTIS! Após empate em ${session.hg}x${session.ag}, ${winnerName} vence nas penalidades por ${session.ph} x ${session.pa}!`
      : style === 'debochado'
        ? `LOTERIA DA MARCA DA CAL! Haja unha pra roer: ${winnerName} leva nos pênaltis (${session.ph} x ${session.pa})!`
        : `É TESTE CARDÍACO NAS COBRANÇAS! ${session.ph} a ${session.pa} nos pênaltis — ${winnerName.toUpperCase()} SOBREVIVE E FAZ A FESTA!`;
    out.push({ min: 90, type: 'penalties', tone: 'goal', icon: 'penalty', text });
    return out;
  }

  if (ev.type === 'fulltime') {
    const text = style === 'classico'
      ? `Fim de papo na Rede Blob! Placar final: ${scoreTxt}.`
      : style === 'debochado'
        ? `Acabou a peleja na JoséTV! ${scoreTxt} no placar final — agora é conferir a repercussão no Jogada!.`
        : `APITA O ÁRBITRO, FIM DE JOGO EM DEFINITIVO! Placar fechado em ${scoreTxt} — que jornada inesquecível na Transatlântica 100,3!`;
    out.push({ min: 90, type: 'fulltime', tone: 'info', icon: 'flag', text });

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