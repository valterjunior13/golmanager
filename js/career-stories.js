/* ==========================================================================
   NOVELAS E SURPRESAS DO MODO CARREIRA (Sprint 14.2b — v1.9.0)
   Textos e efeitos. Quando cada uma aparece: js/story-planner.js.
   Módulo puro: sem DOM e sem estado.
   ========================================================================== */

import { getStoryAmounts } from './career-events.js';

const signed = value => `${value > 0 ? '+' : '-'}${String(Math.abs(value)).replace('.', ',')}`;

/** Monta a opção; o texto do efeito sai dos próprios números, para nunca divergir deles. */
function buildOption(money, formatCash, [id, label, fx]) {
  // Dinheiro que entra vale um terço do que sai: com valores iguais, as histórias enriqueciam o clube a cada ano
  const cashDelta = fx.cash > 0 ? Math.round(money[fx.cash] / 30) * 10 : -money[-fx.cash || 0] || 0;
  const parts = [];
  if (cashDelta) parts.push(`${cashDelta > 0 ? '+' : '-'}${formatCash(Math.abs(cashDelta))}`);
  if (fx.str) parts.push(`${signed(fx.str)} força por ${fx.games} jogo${fx.games > 1 ? 's' : ''}`);
  if (fx.morale) parts.push(`${signed(fx.morale)} Moral`);
  if (fx.trust) parts.push(`${signed(fx.trust)} Confiança`);
  if (fx.card) parts.push(`carta "${fx.card[1]}"`);
  const option = {
    id,
    label,
    hint: `${parts.join(', ')}.${fx.note ? ` ${fx.note}` : ''}`,
    cashDelta,
    moraleDelta: fx.morale || 0,
    trustDelta: fx.trust || 0
  };
  if (fx.card) option.grantCard = fx.card[0];
  if (fx.str) option.effect = { id: `story_${fx.name}`, label: fx.name, kind: fx.str > 0 ? 'boost' : 'debuff', strDelta: fx.str, roundsLeft: fx.games };
  return option;
}

// Valores de `cash`: 1 = pequeno, 2 = médio, 3 = grande (o sinal diz se entra ou sai)
const BICHO = ['bicho_vestiario', 'Bicho de Vestiário'];
const COPA = ['espirito_copa', 'Espírito de Copa'];
const PALESTRA = ['palestra_fogo', 'Palestra de Vestiário'];
const CASA_CHEIA = ['casa_cheia', 'Casa Cheia'];
const BLINDAGEM = ['blindagem_politica', 'Blindagem Política'];

const GOOD_POINTS = 5;
const closing = fx => [['a', 'Continuar', fx]];

/** Cada novela: dois capítulos com escolha e o final, que depende das escolhas (`picks`) e do campo. */
const NOVELAS = {
  carnaval: {
    name: 'A Promessa do Carnaval',
    counts: 'goals',
    chapter1: club => ({
      title: 'O camisa 9 entrou sambando',
      summary: `O camisa 9 entrou na sua sala sambando e pediu folga no Carnaval. Em troca, promete que o ${club} fará 5 gols nos três jogos seguintes à volta. Já trouxe a promessa escrita num guardanapo, com uma mancha de feijoada no lugar da assinatura.`,
      options: [
        ['a', 'Liberar e guardar o guardanapo', { morale: 2, trust: -1 }],
        ['b', 'Liberar só com a promessa registrada em ata', { morale: -1, trust: 2 }],
        ['c', 'Negar a folga', { morale: -2, trust: 1, note: 'Ele vai assim mesmo.' }]
      ]
    }),
    recaps: {
      a: 'você liberou o camisa 9 para o Carnaval. Em troca, ele prometeu 5 gols do time nos três jogos seguintes à volta.',
      b: 'você liberou o camisa 9 e registrou em ata a promessa: 5 gols do time nos três jogos seguintes à volta.',
      c: 'você negou a folga, e o camisa 9 foi assim mesmo. Para ser perdoado, promete 5 gols do time nos três próximos jogos.'
    },
    chapter2: () => ({
      title: 'Quarta-feira de cinzas, e nada do camisa 9',
      summary: 'O treino começou às 9h. Às 11h chegou uma foto: ele em cima de um trio elétrico, com a camisa do clube e um chapéu de abacaxi. O roupeiro jura que é montagem.',
      options: [
        ['a', 'Multar e mandar treinar em separado', { cash: 1, morale: -2, trust: 2 }],
        ['b', 'Rir junto e postar a foto no perfil do clube', { morale: 2, trust: -2 }],
        ['c', 'Dar um dia de folga para todo o elenco', { morale: 3, str: -0.8, games: 1, name: 'Ressaca Coletiva' }]
      ]
    }),
    ending: (club, { goals }) => {
      if (goals >= 5) {
        return {
          title: 'Promessa é dívida, e ele pagou',
          summary: 'O time fez os gols, e o guardanapo foi emoldurado na sala de troféus, ao lado da vaga para o próximo troféu.',
          options: [
            ['a', 'Pedir bicho para o elenco', { morale: 2, trust: 2, card: BICHO }],
            ['b', 'Pedir a mesma garra na Copa', { morale: 2, trust: 2, card: COPA }],
            ['c', 'Pedir que ele faça a próxima palestra', { morale: 2, trust: 2, card: PALESTRA }]
          ]
        };
      }
      if (goals >= 3) {
        return {
          title: 'Faltou perna, sobrou fantasia',
          summary: 'O camisa 9 não chegou aos 5 gols, mas pagou um churrasco para o elenco. Foi de chapéu de abacaxi.',
          options: closing({ morale: 1 })
        };
      }
      return {
        title: 'O abacaxi ficou com você',
        summary: 'A Diretoria convocou uma reunião de pauta única: a folga. O chapéu estava em cima da mesa, como prova.',
        options: closing({ morale: -1, trust: -4 })
      };
    }
  },

  menino: {
    name: 'O Menino da Base',
    counts: 'points',
    chapter1: club => ({
      title: 'O garoto que recolhe os cones',
      summary: `O ${club} tem um garoto da base que recolhe os cones no fim do treino. Ontem ele driblou todos, um por um, e depois o auxiliar técnico. O auxiliar pediu para não constar em ata.`,
      options: [
        ['a', 'Pôr no time já no próximo jogo', { morale: 2, str: -0.5, games: 3, name: 'Garoto Aprendendo' }],
        ['b', 'Levar para o banco e ensinar com calma', { morale: 1, trust: 1 }],
        ['c', 'Manter nos cones, que estão bem recolhidos', { morale: -1, trust: 2 }]
      ]
    }),
    recaps: {
      a: 'você pôs o garoto dos cones direto no time.',
      b: 'você levou o garoto dos cones para o banco.',
      c: 'você deixou o garoto nos cones, e ele passou a driblar os cones de propósito, na frente da imprensa.'
    },
    chapter2: () => ({
      title: 'A mãe do menino ligou',
      summary: 'Um clube grande quer levar o garoto. A mãe dele ligou antes do empresário. Fez duas perguntas: se o contrato é bom e se ele está comendo direito. A segunda ela fez três vezes.',
      options: [
        ['a', 'Assinar contrato longo, com almoço no papel', { cash: -1, trust: 2 }],
        ['b', 'Vender agora', { cash: 2, morale: -2 }],
        ['c', 'Pedir à mãe mais três jogos para convencer', { morale: 1, note: 'O final depende do campo.' }]
      ]
    }),
    ending: (club, { points, picks }) => {
      const isGood = points >= GOOD_POINTS;
      if (picks[1] === 'b') {
        return {
          title: 'Chegou um cartão-postal',
          summary: 'O garoto agradece por tudo e manda um abraço ao auxiliar, "que cai bonito". O auxiliar não quis ler em voz alta.',
          options: closing({ morale: 1, trust: 1 })
        };
      }
      if (picks[1] === 'a') {
        return isGood
          ? {
              title: 'Quem recolhe os cones agora?',
              summary: 'O garoto virou titular. Os cones estão espalhados há duas semanas, e ninguém quer assumir o cargo.',
              options: closing({ str: 1, games: 5, name: 'Cria da Casa', morale: 1 })
            }
          : {
              title: 'Ainda faltam uns bifes',
              summary: 'Ele tem futebol, mas voa longe em toda dividida. A mãe já mandou uma marmita, com bilhete para o preparador físico.',
              options: closing({ str: 0.5, games: 4, name: 'Reforço na Marmita' })
            };
      }
      return isGood
        ? {
            title: 'A mãe assinou primeiro',
            summary: 'Ela viu os três jogos, conferiu o refeitório e assinou. O garoto fica, e o cardápio de quinta mudou.',
            options: closing({ str: 0.8, games: 4, name: 'Cria da Casa', trust: 2 })
          }
        : {
            title: 'O menino foi, e levou um cone',
            summary: 'Ele se despediu de todos e pediu um cone de lembrança. A Diretoria perguntou quanto o clube recebeu. Um abraço.',
            options: closing({ morale: -2, trust: -2 })
          };
    }
  },

  alvara: {
    name: 'O Alvará do Estádio',
    counts: 'points',
    chapter1: () => ({
      title: 'O fiscal e o quero-quero',
      summary: 'O fiscal da prefeitura mediu a arquibancada, contou os extintores e parou na saída 3: há um ninho de quero-quero no meio do caminho. O alvará do estádio está por um fio. O quero-quero não reconhece a autoridade do fiscal.',
      options: [
        ['a', 'Fazer a obra completa, com uma saída nova', { cash: -2, trust: 3, note: 'Garante o alvará.' }],
        ['b', 'Arrumar só o que o fiscal anotou', { cash: -1, morale: 1, trust: 1 }],
        ['c', 'Pôr uma placa: "Cuidado com o dono do estádio"', { morale: 1, trust: -1 }]
      ]
    }),
    recaps: {
      a: 'você fez a obra completa e abriu uma saída nova. O quero-quero gostou dela também.',
      b: 'você arrumou o que o fiscal anotou. O ninho continua na saída 3.',
      c: 'você pôs uma placa na saída 3. O fiscal anotou a placa.'
    },
    chapter2: () => ({
      title: 'O quero-quero chamou a família',
      summary: 'Agora são cinco. O fiscal voltou de capacete e disse que decide depois de três jogos. Quer ver o estádio funcionando e, já que está ali, o time também.',
      options: [
        ['a', 'Chamar um biólogo para mudar o ninho com cuidado', { cash: -1, trust: 1, note: 'Garante o alvará.' }],
        ['b', 'Vender a camisa oficial do quero-quero', { cash: 1, trust: -2 }],
        ['c', 'Dar carteirinha de sócio à família toda', { morale: 2, trust: -1 }]
      ]
    }),
    ending: (club, { points, picks }) => {
      if (picks.includes('a')) {
        return {
          title: 'Alvará na parede',
          summary: 'O fiscal carimbou, elogiou a saída 3 e pediu licença ao quero-quero para passar. A Diretoria mandou emoldurar o papel.',
          options: closing({ trust: 2, card: CASA_CHEIA })
        };
      }
      return points >= GOOD_POINTS
        ? {
            title: 'O fiscal pediu autógrafo',
            summary: `Ele carimbou o alvará, guardou a prancheta e tirou da pasta uma camisa do ${club}. Era para o sobrinho, disse. Serviu nele.`,
            options: closing({ morale: 2, trust: 1 })
          }
        : {
            title: 'Multa com pena e tudo',
            summary: 'Veio a multa por obstrução da saída 3. Pelas contas do fiscal, a culpa é do clube. O quero-quero foi ouvido como testemunha.',
            options: closing({ cash: -1, trust: -3 })
          };
    }
  },

  investidor: {
    name: 'O Investidor Misterioso',
    counts: 'points',
    chapter1: club => ({
      title: 'Um homem de óculos escuros, às 21h',
      summary: `Ele apareceu no CT à noite, de óculos escuros, e tropeçou em duas cadeiras. Diz que quer investir no ${club}. No cartão de visita está escrito só "Investidor", e falta um número no telefone.`,
      options: [
        ['a', 'Aceitar o adiantamento em dinheiro', { cash: 2, trust: -3 }],
        ['b', 'Pedir os documentos antes de conversar', { trust: 2, note: 'Você fica sabendo quem ele é.' }],
        ['c', 'Marcar um almoço e ver quem paga', { morale: 1 }]
      ]
    }),
    recaps: {
      a: 'você aceitou o adiantamento do homem de óculos escuros.',
      b: 'você pediu os documentos do homem de óculos escuros. Vieram, numa pasta com cheiro de protetor solar.',
      c: 'você almoçou com o homem de óculos escuros. Ele esqueceu a carteira, e você pagou.'
    },
    chapter2: () => ({
      title: 'Ele tem três ideias',
      summary: 'O investidor quer virar o escudo de cabeça para baixo, trocar o hino por um assobio e jogar com dois goleiros. Para os dois goleiros, trouxe slides.',
      options: [
        ['a', 'Ver os slides até o fim, por educação', { morale: 1 }],
        ['b', 'Alugar um treino para ele testar os dois goleiros', { cash: 1, str: -0.8, games: 3, name: 'Dois Goleiros no Treino' }],
        ['c', 'Mandar conferir quem ele é', { cash: -1, trust: 1, note: 'Você fica sabendo quem ele é.' }]
      ]
    }),
    ending: (club, { points, picks }) => {
      const isChecked = picks[0] === 'b' || picks[1] === 'c';
      const isGood = points >= GOOD_POINTS;
      if (isChecked) {
        return isGood
          ? {
              title: 'Ele era rico mesmo',
              summary: 'Dono de uma fábrica de óculos escuros, investiu e pediu só uma coisa: um lugar na sombra.',
              options: closing({ cash: 3, trust: 2 })
            }
          : {
              title: 'O dinheiro existia, a paciência não',
              summary: 'Os documentos eram bons, mas ele preferiu um clube que vence. Deixou os slides. A Diretoria elogiou o seu cuidado.',
              options: closing({ trust: 1, card: BLINDAGEM })
            };
      }
      return isGood
        ? {
            title: 'Ficou só pela resenha',
            summary: 'Ninguém descobriu quem ele é. Virou sócio, senta sempre na mesma cadeira e tropeça nela antes.',
            options: closing({ morale: 2, trust: 1 })
          }
        : {
            title: 'Sumiu e deixou a conta',
            summary: `O telefone, com ou sem o número que faltava, não atende. Chegou a nota de 40 óculos escuros em nome do ${club}.`,
            options: closing({ cash: -1, trust: -3 })
          };
    }
  }
};

/** As frases da pichação se revezam: cada vez que o muro aparece, vem a próxima. */
const WALL_VARIANTS = [
  {
    summary: 'Três derrotas seguidas, e o muro amanheceu escrito: "Até o cone marca melhor". O cone pediu para não ser envolvido.',
    training: ['Abrir o treino: titulares contra os cones', 'Mordidos com o Cone']
  },
  {
    summary: 'Três derrotas seguidas, e o clássico voltou ao muro: "TIME SEM VERGONHA". A letra é tão caprichada que o porteiro achou que era obra do clube e já assinou o recebimento.',
    training: ['Abrir o treino, para a torcida cobrar de perto', 'Mordidos com o Muro']
  },
  {
    summary: 'Três derrotas seguidas, e o muro amanheceu escrito: "ACABOU O AMOR". Embaixo, em letra menor, alguém completou: "mas domingo eu venho".',
    training: ['Abrir o treino e pedir mais uma chance', 'Prova de Amor']
  }
];

/** Surpresas: `variants` diz quantas versões do texto se revezam (1 quando não há). */
const SURPRISES = {
  pichacao: {
    name: 'Pichação no muro do CT',
    variants: WALL_VARIANTS.length,
    build: (club, variant) => {
      const { summary, training } = WALL_VARIANTS[variant];
      return {
        summary,
        options: [
          ['a', 'Contratar o pichador para pintar um mural', { cash: -1, morale: 3, trust: 1 }],
          ['b', training[0], { str: 0.7, games: 3, name: training[1], trust: -2 }],
          ['c', 'Passar tinta branca e não tocar no assunto', { morale: -1, trust: 2 }]
        ]
      };
    }
  },
  oba_oba: {
    name: 'Oba-oba no vestiário',
    variants: 1,
    build: () => ({
      summary: 'Quatro vitórias seguidas, e o elenco já ensaia a dança do título. Tem coreografia, tem camisa comemorativa e tem carro aberto reservado. Só falta o título.',
      options: [
        ['a', 'Cancelar o carro e guardar as camisas', { morale: -1, trust: 2 }],
        ['b', 'Aprender a coreografia', { morale: 3, str: -0.8, games: 2, name: 'Cabeça na Festa' }],
        ['c', 'Vender ingresso para o ensaio', { cash: 1, str: -0.6, games: 2, name: 'Cabeça na Festa' }]
      ]
    })
  },
  zebra: {
    name: 'Dia de zebra',
    variants: 1,
    build: club => ({
      summary: `O próximo adversário na Copa é de uma série acima. O ônibus deles tem ar-condicionado, geladeira e massagista. O do ${club} tem janela.`,
      options: [
        ['a', 'Pendurar uma zebra de pelúcia no vestiário', { str: 1.2, games: 1, name: 'Zebra no Vestiário', trust: -1 }],
        ['b', 'Poupar o time para o campeonato', { str: -1, games: 1, name: 'Time Poupado', trust: 2 }],
        ['c', 'Pedir carona no ônibus deles', { morale: 2, trust: -2 }]
      ]
    })
  },
  onibus: {
    name: 'O ônibus quebrou',
    variants: 1,
    build: () => ({
      summary: 'O ônibus parou no meio da estrada, soltando fumaça. O motorista olhou o motor, coçou a cabeça e disse que é a rebimboca. Ninguém teve coragem de perguntar o que é.',
      options: [
        ['a', 'Chamar vans e chegar descansado', { cash: -1, morale: 1, trust: 1 }],
        ['b', 'Descer todo mundo e empurrar', { morale: 3, str: -0.8, games: 1, name: 'Pernas de Quem Empurrou' }],
        ['c', 'Ir de carona com a torcida, cantando', { morale: 2, trust: -2 }]
      ]
    })
  },
  gramado: {
    name: 'Gramado virou piscina',
    variants: 1,
    build: () => ({
      summary: 'Choveu a noite toda, e há um pato nadando na grande área. O auxiliar conferiu: não está impedido.',
      options: [
        ['a', 'Alugar bombas e secar o campo', { cash: -1, str: 0.8, games: 1, name: 'Gramado Impecável', trust: 1 }],
        ['b', 'Treinar na lama desde cedo', { str: 0.8, games: 1, name: 'Especialistas em Lama', morale: -2 }],
        ['c', 'Vender capa de chuva na arquibancada', { cash: 1, str: -0.8, games: 1, name: 'Campo Pesado' }]
      ]
    })
  },
  goleiro_cantor: {
    name: 'O goleiro cantor',
    variants: 1,
    build: () => ({
      summary: 'O goleiro gravou uma música sobre a própria defesa. Dura seis minutos, e em cinco ele repete "eu peguei". O zagueiro faz a segunda voz, contrariado.',
      options: [
        ['a', 'Tocar no estádio antes do jogo', { str: 0.6, games: 2, name: 'Eu Peguei', trust: -1 }],
        ['b', 'Fechar três shows para ele', { cash: 1, str: -0.7, games: 2, name: 'Goleiro sem Dormir' }],
        ['c', 'Pedir que cante só no chuveiro', { morale: -1, trust: 2 }]
      ]
    })
  },
  mascote: {
    name: 'Mascote suspenso',
    variants: 1,
    build: () => ({
      summary: 'Na festa da vitória, o mascote abraçou o quarto árbitro e não soltou mais. Pegou dois jogos de gancho. Já entrou com recurso, escrito à mão, de luva.',
      options: [
        ['a', 'Pagar um advogado para o mascote', { cash: -1, morale: 3, trust: 1 }],
        ['b', 'Pôr o auxiliar técnico dentro da fantasia', { morale: 2, trust: -2 }],
        ['c', 'Aceitar o gancho e pedir desculpas ao árbitro', { morale: -1, trust: 2 }]
      ]
    })
  },
  vaquinha: {
    name: 'Vaquinha da torcida',
    variants: 1,
    build: club => ({
      summary: `A torcida soube do caixa do ${club} e passou o chapéu. Juntou um bom dinheiro, 14 rifas, um frango assado e um bilhete: "Devolvam o chapéu".`,
      options: [
        ['a', 'Aceitar, agradecer e devolver o chapéu', { cash: 1, trust: -2 }],
        ['b', 'Devolver tudo, menos o frango', { morale: 1, trust: 2 }],
        ['c', 'Fazer um almoço com a torcida', { morale: 3, trust: -1 }]
      ]
    })
  }
};

export const NOVELA_IDS = Object.freeze(Object.keys(NOVELAS));
export const SURPRISE_IDS = Object.freeze(Object.keys(SURPRISES));

/** Nome da novela ou da surpresa. */
export function getStoryName(id) {
  return (NOVELAS[id] || SURPRISES[id])?.name || '';
}

export function getSurpriseVariantCount(id) {
  return SURPRISES[id].variants;
}

/** O que a novela conta nos três jogos antes do final: 'goals' ou 'points'. */
export function getNovelaCounter(id) {
  return NOVELAS[id].counts;
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** Evento do capítulo atual da novela. `story` é o andamento guardado em career.story. */
export function buildNovelaEvent(story, club, eco, formatCash) {
  const novela = NOVELAS[story.id];
  const isEnding = story.chapter === 3;
  const chapter = isEnding ? novela.ending(club.name, story) : novela[`chapter${story.chapter}`](club.name);
  const money = getStoryAmounts(eco);

  let recap = '';
  if (story.chapter === 2) {
    recap = `Até aqui: ${novela.recaps[story.picks[0]]}`;
    if (novela.counts === 'points') recap += ' O final leva em conta os pontos nos três próximos jogos.';
  } else if (isEnding) {
    recap = `Nos três jogos, o time fez ${novela.counts === 'goals' ? plural(story.goals, 'gol') : plural(story.points, 'ponto')}.`;
  }

  return {
    id: `${story.id}_${story.chapter}`,
    storyKind: 'novela',
    tag: `${novela.name.toUpperCase()} • CAPÍTULO ${story.chapter} DE 3`,
    title: chapter.title,
    summary: chapter.summary,
    recap,
    options: chapter.options.map(o => buildOption(money, formatCash, o))
  };
}

export function buildSurpriseEvent(id, variant, club, eco, formatCash) {
  const { name, build } = SURPRISES[id];
  const { summary, options } = build(club.name, variant);
  return {
    id,
    storyKind: 'surprise',
    tag: 'SURPRESA',
    title: name,
    summary,
    recap: '',
    options: options.map(o => buildOption(getStoryAmounts(eco), formatCash, o))
  };
}
