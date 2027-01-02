/* ==========================================================================
   FRASES DAS TRÊS EMISSORAS NA NARRAÇÃO AO VIVO (Sprint 15.5 — v1.20.0)
   Módulo puro: só textos, revisados pelo Valter. Quem escolhe a frase da vez é js/commentary.js.

   O jogo preenche o que está entre colchetes, e [CLUBE] em maiúsculas sai em maiúsculas:
   [clube] quem ataca, [rival] quem defende, [jogador], [placar], [lance] (descrição do gol),
   [tática], [competição] e [cenário] (abertura) e [pênaltis] (placar da disputa).
   Na abertura, em `crowd` (a arquibancada, por lotação) e em `derby` (dia de clássico), [clube] é o mandante, e [rival], o visitante.
   Em `derbyEnd`, o fim do clássico, [clube] é quem venceu; no empate, o mandante.

   Frase que só vale em certo lance vem como { when, text }; as condições ficam em PHRASE_CONDITIONS.
   Frase que descreve um jeito da jogada vem como { take, text } e só sai quando o campo mostra aquilo: defesa
   (fly, tip, block, catch, fumble), trave (post, bar), gol de cabeça (corner, cross) e frango (tunnel, slip). Quem diz é js/match-field.js.
   ========================================================================== */

export const BROADCAST_TEXTS = {
  classico: {
    intro: [
      'Boa noite, torcedor ligado na Rede Blob! [competição]: [clube] e [rival] entram em campo. Cenário de [cenário].',
      'Atenção, amigos do futebol na Rede Blob! Tudo pronto no gramado para [clube] x [rival], pela [competição]. Expectativa de grande espetáculo!',
      { when: 'bigCrowd', text: 'Equipes perfiladas, estádio pulsante na tela da Rede Blob! [clube] recebe o [rival] ([competição]) — haja coração para acompanhar os próximos 90 minutos!' },
      'Muito boa noite. A Rede Blob interrompe a sua programação para [clube] x [rival]. A novela volta amanhã, com o mesmo final.',
      'Está no ar o futebol da Rede Blob. [clube] e [rival] já se cumprimentaram, e foi o último gesto cordial da noite.',
      'Senhoras e senhores, [clube] x [rival]. Nossa equipe estudou os dois times por uma semana e está pronta para se surpreender.'
    ],
    derby: [
      'Hoje é clássico. [clube] e [rival] se conhecem tão bem que já entram em campo discordando.',
      'É dia de clássico na Rede Blob. Recomendamos ao telespectador retirar os objetos frágeis da sala.',
      '[clube] x [rival] é clássico, e clássico não tem favorito. Tem vizinho insuportável na segunda-feira.',
      'Clássico em campo. A estatística foi consultada, e pediu para não opinar.'
    ],
    derbyEnd: {
      win: [
        'O clássico é do [clube]. A cidade amanhece dividida entre quem comenta e quem falta ao trabalho.',
        'Vitória do [clube] no clássico. Ao [rival], resta a frase de sempre: domingo tem mais.'
      ],
      draw: [
        'O clássico termina empatado. As duas torcidas saem certas de que mereciam vencer.',
        'Empate no clássico. A discussão continua, agora sem a bola.'
      ]
    },
    crowd: {
      empty: [
        'Público discreto nesta partida. Nossa equipe contou duas vezes, e sobrou tempo para a terceira.',
        'Há bons lugares disponíveis. Praticamente todos.'
      ],
      few: [
        'A torcida do [clube] veio em número reduzido, e cada um escolheu a própria fileira.',
        'Arquibancada com espaço de sobra. Quem veio trouxe a família e esticou as pernas.'
      ],
      medium: [
        'Bom público para [clube] x [rival]. Metade veio pelo jogo, a outra metade veio com a primeira.',
        'Presença razoável na arquibancada, dentro da margem de erro.'
      ],
      full: [
        'Casa cheia para [clube] x [rival]. Restam poucos lugares, e todos atrás de alguém alto.',
        'Arquibancada tomada. A fila do pipoqueiro já tem fila.'
      ],
      packed: [
        'Estádio lotado! Não cabe mais ninguém, e ainda há gente chegando.',
        'Lotação esgotada para ver o [clube]. Até as escadas pediram licença.'
      ],
      invasion: [
        'Situação curiosa: a torcida do [rival] canta tão alto que o visitante parece ser o [clube].',
        'O setor do [rival] está cheio. No resto do estádio, ouve-se o eco.'
      ],
      neutral: [
        'Metade do estádio para cada torcida. No meio, os seguranças pedem um empate.'
      ]
    },
    goal: [
      'GOOOOL DO [CLUBE]! [jogador] marca com [lance]! Placar: [placar].',
      'É GOL DO [CLUBE]! Assinado por [jogador]: [lance]. Placar: [placar].',
      'GOOOOL! [jogador] põe o [clube] no marcador com [lance]. Temos [placar].',
      'ESTÁ LÁ DENTRO! Gol do [clube], de [jogador]: [lance]. O placar aponta [placar].'
    ],
    goalKind: {
      long_shot: [
        'um petardo de fora da área no ângulo',
        'um chute de longa distância, com escala no travessão',
        'uma finalização de fora da área que dispensou apresentações'
      ],
      header: [
        { take: 'corner', text: 'cabeçada firme no cantinho após cobrança de escanteio' },
        'uma cabeçada de quem estudou a trajetória',
        'um cabeceio limpo, no ponto mais alto do salto'
      ],
      counter: [
        'contra-ataque mortal em três toques',
        'um contra-ataque conduzido do início ao fim sem pedir licença',
        'uma transição rápida, concluída antes do replay da jogada anterior'
      ],
      chip: [
        'um toque por cobertura, por cima do goleiro que saía',
        'uma cavadinha calculada em casas decimais',
        'uma bola que subiu, pensou e desceu atrás do goleiro'
      ],
      cutback: [
        'chute de primeira após passe para trás da linha de fundo',
        'uma finalização de quem chegou de frente, com a bola rolada para trás',
        'um passe para trás que valeu mais do que muitos para a frente'
      ],
      one_two: [
        'uma tabela de manual, com devolução na medida',
        'um toque, uma parede e a conclusão, nessa ordem',
        'uma troca de passes curta que a defesa acompanhou de longe'
      ],
      scramble: [
        'um chute no meio do bate-rebate dentro da área',
        'uma sobra na área, depois de várias opiniões divergentes',
        'uma conclusão no meio da confusão, a única pessoa calma nela'
      ],
      volley: [
        'um voleio de primeira, sem deixar a bola tocar o chão',
        'um voleio que o manual ilustra e quase ninguém executa',
        'uma bola pega no ar, com o corpo na horizontal da elegância'
      ],
      diving_header: [
        'um peixinho rasante, na altura do joelho dos outros',
        'um mergulho de cabeça que dispensou a piscina',
        'uma cabeçada em voo, com aterrissagem de peito'
      ],
      bicycle: [
        'uma bicicleta, sem capacete e sem hesitação',
        'um gol de bicicleta, de costas para o gol e de frente para a história',
        'uma bicicleta executada com rigor geométrico'
      ],
      keeper_error: [
        'um chute defensável, segundo todos, menos o goleiro',
        'uma bola que o goleiro acompanhou com educação até a rede',
        { take: 'tunnel', text: 'chute rasteiro que passou por baixo do goleiro' },
        { take: 'tunnel', text: 'um chute que passou por entre as pernas do goleiro' },
        { take: 'slip', text: 'uma bola que o goleiro teve nas mãos, por um instante' }
      ],
      penalty: [
        'cobrança de pênalti com muita categoria',
        'uma cobrança de pênalti sóbria, no canto',
        'um pênalti batido com a serenidade de um cartório'
      ],
      placed: [
        'chute colocado sem nenhuma chance de defesa',
        'um toque preciso, longe do alcance do goleiro',
        'um chute no canto, com endereço completo',
        'uma finalização de rara elegância'
      ]
    },
    goalExtra: {
      late: [
        'Momento dramático na reta final da partida!',
        'Restam poucos minutos, e já não resta unha.',
        'O relógio pede calma, e ninguém atende.'
      ],
      equalizer: [
        'Tudo igual novamente no marcador!',
        'O placar volta à igualdade, e o banco volta a sentar.',
        { when: 'secondHalf', text: 'Está tudo empatado, e a análise do intervalo perdeu a validade.' }
      ],
      blowout: [
        'Goleada se desenhando em campo!',
        'O placar se alonga, e a nossa arte já pede mais espaço na tela.',
        'A vantagem é confortável para um lado e longa para o outro.'
      ]
    },
    ownGoal: [
      'Gol contra. [jogador] desvia para a própria rede, e o [clube] agradece por escrito. [placar].',
      '[jogador], do [rival], acerta o gol errado com uma precisão rara. [placar].',
      'Infelicidade de [jogador]: a bola bate nele e entra. Gol para o [clube]. [placar].'
    ],
    scene: {
      advantage: [
        'O árbitro viu a falta e mandou seguir. Vantagem para o [clube].',
        'Lei da vantagem aplicada: o [clube] segue com a bola.',
        'Falta no [clube], mas a jogada continua. O cartão, se houver, fica para depois.'
      ],
      stall: [
        '[jogador] leva a bola ao canto e administra o resultado, que é o nome educado da cera.',
        'O [clube] descobre a bandeirinha de escanteio e se apaixona por ela.',
        '[jogador] protege a bola no canto. O relógio joga pelo [clube].'
      ],
      keeper_up: [
        'O goleiro do [clube] sobe para o escanteio. É a matemática do desespero.',
        'Todos na área, inclusive o goleiro do [clube]. O gol dele ficou sem ninguém.'
      ],
      care: [
        '[jogador] fica no chão, e o atendimento é autorizado.',
        { take: 'medic', text: 'O médico atende [jogador], que por enquanto conversa com o joelho.' },
        { take: 'stretcher', text: 'A maca entra para buscar [jogador]. Ele volta em seguida, segundo a tradição.' }
      ]
    },
    save: [
      { take: 'fly', text: 'DEFESAÇA! O goleiro do [rival] voa no canto para impedir o gol de [jogador] ([clube])!' },
      { take: 'block', text: 'O goleiro do [rival] cresce diante de [jogador] e fecha o ângulo.' },
      { take: 'catch', text: 'Segura firme o goleiro do [rival]. [jogador] já ensaiava a comemoração.' },
      { take: 'fly', text: 'Grande intervenção! O goleiro do [rival] espalma a finalização de [jogador].' },
      '[jogador] finaliza bem, e o goleiro do [rival] responde melhor.',
      { take: 'catch', text: 'Defesa segura no chute de [jogador]. O goleiro do [rival] nem despenteou.' },
      { take: 'fly', text: '[jogador] escolheu o canto. O goleiro do [rival] escolheu o mesmo.' },
      { take: 'block', text: 'Que reflexo! [jogador] chuta à queima-roupa, e a bola encontra a luva.' },
      { take: 'catch', text: 'Bem colocado, o goleiro do [rival] encaixa a tentativa de [jogador].' },
      { take: 'tip', text: 'Escanteio para o [clube]. O goleiro do [rival] desviou com a ponta dos dedos o chute de [jogador].' },
      { take: 'fumble', text: 'A bola escapa do goleiro do [rival] no chute de [jogador], e ele a recupera antes de alguém chegar.' }
    ],
    wide: [
      'Passou perto! [jogador] ([clube]) arrisca e a bola tira tinta da trave do [rival].',
      'Finalização para fora. [jogador] lamenta, e o banco do [clube] também.',
      'Sai pela linha de fundo o chute de [jogador]. Era boa a oportunidade.',
      '[jogador] tenta de primeira e erra o alvo. Tiro de meta para o [rival].',
      { when: 'over', text: 'A bola de [jogador] sobe mais do que o recomendado.' },
      'Faltou direção a [jogador]. A intenção constará em ata.',
      'O [clube] chega bem, mas [jogador] conclui sem precisão.',
      { when: 'beside', text: '[jogador] arrisca, e a bola passa ao lado. O goleiro do [rival] acompanhou com os olhos.' },
      'Tentativa ousada de [jogador]. A arquibancada devolve a bola.',
      'Por muito pouco! [jogador] bate cruzado, e ninguém do [clube] completa.'
    ],
    line: [
      'Em cima da linha! A defesa do [rival] tira o gol de [jogador].',
      '[jogador] já erguia os braços, e a zaga do [rival] salvou sobre a linha.',
      'Faltou um palmo ao [clube]. A bola de [jogador] foi tirada quase dentro do gol.'
    ],
    woodwork: [
      { take: 'post', text: 'NA TRAVE! [jogador] ([clube]) finaliza com perigo e carimba o poste do [rival]!' },
      { take: 'bar', when: 'goodCrowd', text: '[jogador] acerta o travessão, e o estádio inteiro respira ao mesmo tempo.' },
      { take: 'post', text: 'No poste! [jogador] fez quase tudo certo.' },
      'A trave impede o gol do [clube]. [jogador] põe as mãos na cabeça.',
      'Bola na trave! O goleiro do [rival] já não chegaria ao chute de [jogador].',
      { take: 'post', text: 'O poste devolve a finalização de [jogador]. Sem comentários do poste.' },
      'Caprichosamente na trave o chute de [jogador]!'
    ],
    yellow: [
      'Cartão amarelo para [jogador] ([clube]) após falta dura no meio-campo.',
      'Amarelo para [jogador], do [clube]. A arbitragem considerou o carrinho fora de hora.',
      '[jogador] é advertido por falta tática. Ele discorda, com gestos.',
      'Cartão para [jogador]. O capitão do [clube] pede explicações e recebe uma.',
      'Falta de [jogador], e o árbitro não hesita: amarelo.',
      '[jogador] chega depois da bola e antes do bom senso. Cartão amarelo.'
    ],
    red: [
      'Vermelho para [jogador]! O [clube] terá de se reorganizar com um a menos.',
      { when: 'straightRed', text: 'EXPULSO! [jogador] ([clube]) recebe o cartão vermelho direto! [clube] fica com 10 em campo.' },
      'A arbitragem expulsa [jogador]. O caminho até o vestiário é longo e silencioso.',
      'Está fora da partida [jogador], do [clube]. O lance não deixou margem a debate.'
    ],
    tactic: [
      'Alteração tática no [clube]: equipe ajusta a postura para [tática].',
      'O treinador do [clube] redesenha a equipe: agora, [tática].',
      'Novas instruções no [clube]. A postura passa a ser [tática].'
    ],
    // Como o time recebeu a conversa de intervalo (js/bench.js)
    teamTalk: {
      good: [
        'O recado do vestiário surtiu efeito: o [clube] volta com outra atitude.',
        'Foi a conversa certa. O [clube] retorna concentrado para o segundo tempo.'
      ],
      flat: [
        'A conversa no vestiário do [clube] foi protocolar. O time volta como saiu.',
        'O [clube] ouviu, assentiu e voltou do mesmo jeito.'
      ],
      bad: [
        'O tom no vestiário não agradou. O [clube] volta com a cara fechada.',
        'A conversa não caiu bem: o [clube] retorna disperso para o segundo tempo.'
      ]
    },
    // As ordens do banco (js/bench.js)
    orders: {
      press: [
        'O [clube] adianta a marcação e aperta a saída de bola do [rival].',
        'Ordem do banco: o [clube] passa a morder no campo adversário.'
      ],
      hold: [
        'O [clube] põe a bola no chão e administra o ritmo da partida.',
        'O recado do banco é claro: o [clube] agora valoriza a posse.'
      ],
      box: [
        'O [clube] passa a procurar a área a cada jogada.',
        'Ordem do banco: bola na área do [rival], sem demora.'
      ]
    },
    // No que deu o Tudo ou Nada (js/all-in.js)
    allIn: {
      fire: [
        'A aposta deu certo: o [clube] encontrou o ritmo e sufoca o adversário.',
        'O [clube] está em chamas. O [rival] não consegue sair do próprio campo.'
      ],
      bust: [
        'O [clube] se desorganizou. O tudo virou quase nada, e sobra espaço para o [rival].',
        'A ousadia cobra o preço: o [clube] perdeu a forma e se expõe a cada bola perdida.'
      ],
      over: [
        'O abafa do [clube] terminou. O time volta ao plano original, com as pernas pesadas.',
        'Fim do tudo ou nada do [clube]. Agora é administrar o que sobrou.'
      ]
    },
    // O time do computador trocou de postura (js/rival-brain.js)
    rival: {
      retranca: [
        'O [clube] recolhe as linhas e passa a proteger a própria área.',
        'Todos atrás da linha da bola: o [clube] agora joga para não sofrer.'
      ],
      contra_ataque: [
        'O [clube] cede campo e aposta na saída em velocidade.',
        'O treinador do [clube] pede linhas compactas e contra-ataque.'
      ],
      equilibrado: [
        'O [clube] reorganiza o meio-campo e volta a jogar em equilíbrio.',
        'Postura mais equilibrada no [clube] a partir de agora.'
      ],
      ofensivo: [
        'O [clube] adianta a marcação e passa a pressionar.',
        'Sinal claro do banco do [clube]: o time vai mais ao ataque.'
      ],
      tudo_ou_nada: [
        'O [clube] se lança inteiro ao ataque. É tudo ou nada.',
        'O [clube] abandona a cautela e manda todos para a frente.'
      ]
    },
    hint: {
      early_all_out: [
        'Análise da cabine: [clube] se lança inteiro no ataque muito cedo e já oferece um corredor perigoso nas costas da zaga.',
        'O [clube] avançou todas as linhas ainda no primeiro tempo. O espaço às costas da defesa é considerável.'
      ],
      losing_retranca: [
        'Observação tática: atrás no placar, o [clube] segue muito recuado — fica difícil buscar o empate sem avançar as linhas.',
        'Em desvantagem, o [clube] mantém a retranca. Defende-se com zelo de um resultado ruim.'
      ],
      early_retranca: [
        'Cuidado estratégico: o [clube] recuou demais ainda muito cedo e começa a chamar o [rival] para a entrada da área.',
        'O [clube] recua muito cedo, e o [rival] agradece o convite.'
      ],
      high_fatigue: [
        'Atenção ao desgaste físico: a intensidade alta começa a pesar nas pernas do [clube], que perde precisão na volta defensiva.',
        'O ritmo cobra seu preço. O [clube] já corre com meio segundo de atraso.'
      ],
      counter_working: [
        'Leitura precisa: a postura de Contra-ataque do [clube] encaixou bem e vem encontrando espaços nas costas do [rival].',
        'O [clube] espera, rouba e sai em velocidade. O plano segue à risca.'
      ]
    },
    halftime: [
      'Fim do 1º tempo! Placar parcial: [placar]. Momento ideal para reavaliar a estratégia.',
      'Encerrada a primeira etapa: [placar]. Voltamos após os comerciais e após o café.',
      'Intervalo de jogo, com [placar]. Nossos comentaristas já discordam entre si.',
      'O árbitro encerra o primeiro tempo. [placar], e muito ainda por explicar.',
      'Fim da etapa inicial: [placar]. Hora de ouvir os vestiários, se deixarem.',
      'Quarenta e cinco minutos cumpridos: [placar]. A segunda metade promete, como toda segunda metade.'
    ],
    fulltime: [
      'Fim de papo na Rede Blob! Placar final: [placar].',
      'Termina a partida: [placar]. A Rede Blob agradece a audiência e a paciência.',
      'Apito final! [placar]. Os melhores momentos vêm a seguir, em versão resumida.',
      'Está encerrado o confronto, com [placar]. Boa noite, e até a próxima rodada.',
      'O árbitro põe fim ao jogo: [placar]. Os jogadores trocam camisas e versões.',
      'Fim de jogo: [placar]. Fique agora com a nossa programação normal, com menos emoção.'
    ],
    shootoutStart: [
      'Tudo igual aos 90 minutos ([placar])! Teremos disputa de pênaltis para definir a vaga!',
      'Persiste o empate: [placar]. A vaga será decidida da marca do pênalti.'
    ],
    kick: {
      goal: [
        '[jogador] ([clube]) bate firme e CONVERTE!',
        { when: 'keeperWrongSide', text: '[jogador] desloca o goleiro e marca para o [clube].' },
        'cobrança perfeita de [jogador], do [clube].',
        { when: 'keeperRightSide', text: '[jogador] converte. O goleiro do [rival] acertou o canto, mas não a hora.' }
      ],
      save: [
        'DEFENDEU O GOLEIRO DO [RIVAL]! Parou a cobrança de [jogador] ([clube])!',
        'o goleiro do [rival] espera, escolhe o lado e defende a cobrança de [jogador].',
        'pegou! [jogador] bateu firme, e o goleiro do [rival] foi mais firme ainda.'
      ],
      post: [
        'NA TRAVE! [jogador] ([clube]) carimba o poste e desperdiça!',
        'a cobrança de [jogador] para no poste. O goleiro do [rival] agradece com um tapinha.'
      ],
      miss: [
        'PARA FORA! [jogador] ([clube]) bate por cima do travessão!',
        '[jogador] desperdiça. A bola saiu sem oferecer perigo ao [rival].',
        'não entrou! [jogador] busca o ângulo e encontra a arquibancada.'
      ]
    },
    shootoutEnd: [
      'DISPUTA DE PÊNALTIS! Após empate em [placar], [clube] vence nas penalidades por [pênaltis]!',
      'A vaga é do [clube]: [pênaltis] nas penalidades. O tempo normal ficou para os arquivos.'
    ]
  },

  debochado: {
    intro: [
      'Salve, rapaziada da JoséTV! [clube] x [rival] ([competição]). Promessa de futebol arte… ou de um 0x0 sonolento com três chutões pra fora. Vamos ver!',
      'Está no ar a live oficial da JoséTV para [clube] x [rival]! Cenário de [cenário] — prepara o café porque a prancheta vai ferver hoje.',
      'Boa noite pro chat da JoséTV e pra quem acredita em milagre tático! [clube] e [rival] se encaram pela [competição]. Já escolheu quem vai culpar se der errado?',
      'Tá valendo, chat! [clube] x [rival]. Quem falou “só vou ver o primeiro tempo” já pode ir mentindo em outra live.',
      'Boa noite, JoséTV! Hoje tem [clube] contra [rival]. O comentarista não chegou, então vai ter análise de verdade.',
      'Abriu a live! [clube] x [rival], e o moderador já baniu três técnicos de sofá.'
    ],
    derby: [
      'É CLÁSSICO, chat! [clube] x [rival]: amizade suspensa por noventa minutos!',
      'Dia de clássico! Se o seu cunhado torce pro outro lado, já deixa o grupo da família no mudo!',
      '[clube] x [rival], clássico! Hoje até lateral é comemorado com a mão no escudo!',
      'Clássico na JoséTV! O moderador do chat pediu adicional de insalubridade!'
    ],
    derbyEnd: {
      win: [
        'DEU [CLUBE] NO CLÁSSICO! Torcedor do [rival], a saída é pela lateral, sem olhar o celular!',
        'O clássico tem dono, e é o [clube]! Figurinha liberada no grupo da família!'
      ],
      draw: [
        'Clássico empatado! Ninguém zoa ninguém, que é o pior resultado possível!',
        'Empate no clássico! Um ponto pra cada e zero sossego pros dois!'
      ]
    },
    crowd: {
      empty: [
        'Chat, tem mais gente aqui na live do que na arquibancada! Oi, sumidos!',
        'Dá pra ouvir o vendedor pensando. Cadê a torcida do [clube], gente?'
      ],
      few: [
        'Meia dúzia de guerreiros na arquibancada! Dá pra chamar todo mundo pelo nome!',
        'Tá sobrando cadeira, chat! Dá pra deitar e ainda pôr a mochila do lado!'
      ],
      medium: [
        'Público honesto, chat! Nem festa, nem velório!',
        'Tem gente, tem cadeira, tem paz. Equilíbrio é tudo!'
      ],
      full: [
        'Encheu, chat! Quem levantou pra buscar espetinho já perdeu o lugar!',
        'Olha essa arquibancada! Só cabe mais um, e de lado!'
      ],
      packed: [
        'LOTOU, CHAT! Tem gente dividindo a mesma cadeira e o mesmo refrigerante!',
        'Não cabe nem opinião nessa arquibancada! A torcida do [clube] veio INTEIRA!'
      ],
      invasion: [
        'Gente, a torcida do [rival] invadiu! O [clube] tá jogando fora de casa na própria casa!',
        'Um canto lotado e o resto deserto. Parabéns pro [rival], que trouxe até o cachorro!'
      ],
      neutral: [
        'Meio a meio, chat! Metade vai sair feliz, e a outra vai sair pedindo VAR de arquibancada!'
      ]
    },
    goal: [
      'CAIU NA REDE! [jogador] ([clube]) mandou [lance]! Agora [placar].',
      'GOOOL, CHAT! [jogador], do [clube]: [lance]! Tá [placar].',
      'ENTROU! Clipa isso: [lance], de [jogador], do [clube]! [placar].',
      'OLHA O [CLUBE] AÍ! [jogador] resolveu: [lance]! [placar] na tela.'
    ],
    goalKind: {
      long_shot: [
        'um foguete lá da casa do chapéu que o goleiro só fotografou',
        'chute de tão longe que devia pagar pedágio',
        'pancada do meio da rua, com a rua inteira olhando'
      ],
      header: [
        { take: 'corner', text: 'testada certeira no meio de uma zaga que estava só olhando a paisagem' },
        { take: 'cross', text: 'cabeçada sozinho, sem ninguém nem para dar bom dia' },
        'testada de quem subiu e esqueceu de descer'
      ],
      counter: [
        'contra-ataque de manual enquanto a defesa adversária voltava de ônibus',
        'contra-ataque tão rápido que a live travou',
        'arrancada com a zaga adversária ainda procurando o capacete'
      ],
      chip: [
        'cavadinha com assinatura e firma reconhecida',
        'toquinho por cima, e o goleiro ficou procurando no teto',
        'cobertura tão mansa que deu tempo de comentar no chat'
      ],
      cutback: [
        'passe para trás, chute para a frente, e a zaga olhando para o lado',
        'rolou para trás com carinho, e o companheiro agradeceu com a rede',
        'deu ré na bola e estacionou no gol'
      ],
      one_two: [
        'tabelinha de rua, com direito a "devolve aqui"',
        'toca e passa, igual conta dividida no bar',
        'um-dois que deixou a zaga no três'
      ],
      scramble: [
        'pinball na área, e quem apertou o botão por último ganhou',
        'bate, rebate, bate, e alguém lembrou de chutar',
        'confusão digna de fila de estacionamento, e a bola entrou'
      ],
      volley: [
        'voleio de comercial de chuteira, sem precisar de dublê',
        'pegou no ar igual quem salva copo caindo da mesa',
        'voleio tão bonito que o zagueiro pediu o link'
      ],
      diving_header: [
        'peixinho com nota dez dos jurados e zero respingo',
        'se jogou de cabeça na oportunidade, literalmente',
        'mergulho digno de quem viu promoção no fundo da piscina'
      ],
      bicycle: [
        'BICICLETA, chat! Sem rodinha e sem as mãos',
        'bicicleta parcelada em doze vezes de puro talento',
        'deu uma pedalada no ar, e a entrega chegou no ângulo'
      ],
      keeper_error: [
        'frangaço histórico — a bola pediu licença e entrou mansa',
        'bola que passou por um goleiro em modo avião',
        'frango com farofa, e ainda sobrou para viagem',
        { take: 'tunnel', text: 'caneta no goleiro, sem devolver a tampa' },
        { take: 'slip', text: 'sabonete puro: a bola escorregou da mão e foi tomar banho na rede' }
      ],
      penalty: [
        'pênalti batido com frieza de quem não deve nada no carnê',
        'pênalti batido com a calma de quem deixou o carro em fila dupla',
        'cobrança no canto, e o goleiro foi buscar um lanche do outro lado'
      ],
      placed: [
        'tapinha estiloso no canto, com direito a pose pra câmera',
        'tapa no cantinho, sem fazer barulho para não acordar a zaga',
        'chutinho com GPS',
        'finalização tão bonita que o goleiro quase aplaudiu'
      ]
    },
    goalExtra: {
      late: [
        'Golzinho cruel pra estragar o domingo do rival!',
        'Quem desligou para dormir cedo perdeu, literalmente.',
        'O chat parou de respirar, moderador, faz alguma coisa!'
      ],
      equalizer: [
        'Empatou e deixou a resenha viva!',
        'Tudo igual, e quem já tinha comemorado apaga a mensagem!',
        'Empatou! O “já era” do chat envelheceu mal.'
      ],
      blowout: [
        'Já virou passeio — pode chamar o intervalo técnico!',
        'Alguém confere se o outro time ainda está conectado.',
        'O placar pediu para sair no print sozinho.'
      ]
    },
    ownGoal: [
      'GOL CONTRA! [jogador] fez questão de participar da festa do [clube]. [placar].',
      '[jogador] errou de lado no aplicativo, e o [clube] ganhou frete grátis. [placar].',
      'Artilheiro improvável: [jogador], do [rival], marca a favor do [clube]. [placar].'
    ],
    scene: {
      advantage: [
        'Falta? Teve. Mas o juiz deslizou para cima e mandou seguir. Bola do [clube].',
        'Vantagem para o [clube]: o juiz visualizou e não respondeu.',
        'Segue o baile! O cartão ficou salvo nos rascunhos.'
      ],
      stall: [
        '[jogador] estacionou a bola no canto e foi buscar o tíquete.',
        'CERA PREMIUM: o [clube] alugou a bandeirinha até o fim do jogo.',
        '[jogador] abraçou o cantinho. O chat do [rival] está em chamas.'
      ],
      keeper_up: [
        'O goleiro do [clube] largou o posto e foi para a área! Alguém tranca o gol dele!',
        'GOLEIRO NA ÁREA, chat! O [clube] ativou o modo tudo ou print.'
      ],
      care: [
        '[jogador] caiu e abriu chamado no suporte técnico.',
        { take: 'medic', text: 'O médico chegou em [jogador] e já perguntou se tentou desligar e ligar de novo.' },
        { take: 'stretcher', text: '[jogador] pediu carro por aplicativo, e veio a maca. Daqui a pouco ele volta correndo.' }
      ]
    },
    save: [
      'MILAGRE! O goleiro do [rival] tirou uma bola impossível de [jogador] — vai pedir aumento depois dessa.',
      { take: 'tip', text: 'NÃO, NÃO, NÃO! O goleiro do [rival] pegou essa de [jogador] com a unha!' },
      '[jogador] já estava escolhendo a dancinha, e o goleiro do [rival] cancelou.',
      'Que defesa! O goleiro do [rival] tirou de [jogador] o clipe da semana.',
      { take: 'tip', text: 'O goleiro do [rival] esticou tanto que mudou de fuso. Escanteio.' },
      { take: 'block', text: 'Defesa com o pé, com o joelho, com o que tinha. Obrigado, goleiro do [rival]!' },
      { take: 'fly', text: 'Pegou! O chat pede exame de elástico no goleiro do [rival].' },
      { take: 'catch', text: '[jogador] chutou forte, e o goleiro do [rival] guardou. Vai devolver na segunda-feira.' },
      'Goleiro do [rival] em modo difícil. [jogador] pede para trocar o controle.',
      { take: 'fly', text: '[jogador] mirou no canto, e o goleiro do [rival] já morava lá.' },
      { take: 'fumble', text: 'O goleiro do [rival] largou, e catou de novo, disfarçando. Quase virou meme com o chute de [jogador].' }
    ],
    wide: [
      'Quase! [jogador] ([clube]) assustou o goleiro… e por pouco não acerta o fotógrafo atrás do gol.',
      '[jogador] chutou tão longe que a bola já pediu transferência de título de eleitor.',
      'Para fora! [jogador] mirou no gol da semana que vem.',
      'O chute de [jogador] saiu, foi embora e não deixou bilhete.',
      '[jogador] isolou. Se a bola cair no seu quintal, manda foto.',
      'Quase! Na régua do chat, faltou meio metro. Na do VAR do chat, faltou futebol.',
      '[jogador] bateu de canela e de coração. O coração foi bem.',
      'Era só rolar, [jogador]! Tinha dois livres, e um deles está chorando.',
      'O [clube] fez tudo certo até a parte do gol.',
      '[jogador] chutou de olho fechado, e a bola também não viu nada.'
    ],
    line: [
      'EM CIMA DA LINHA! A zaga do [rival] apagou o gol de [jogador] do rascunho.',
      '[jogador] já tinha postado o gol, e o zagueiro do [rival] mandou apagar.',
      'Tiraram na linha! O [clube] pede medição com régua escolar.'
    ],
    woodwork: [
      'PÁÁÁ! [jogador] ([clube]) quase entorta a trave! Faltou um dedinho de calibragem.',
      { take: 'post', text: 'No poste! O chat pede cartão para a trave.' },
      'TRAVE! [jogador] acertou um alvo de 12 centímetros. Pena que era o errado.',
      'A trave é a melhor zagueira do [rival] hoje.',
      'Na trave! O goleiro do [rival] fez cara de quem tinha calculado.',
      { take: 'bar', text: '[jogador] carimbou o travessão. Vale brinde na secretaria.' },
      { take: 'post', text: 'PÓIN! A bola de [jogador] bateu, pensou e voltou.' }
    ],
    yellow: [
      'Amarelou! [jogador] ([clube]) chegou atrasado e levou o bilhete de advertência do juiz.',
      'Amarelo para [jogador]. Ele foi na bola. Na bola do joelho.',
      '[jogador] deu um abraço por trás com a perna. O juiz não curtiu.',
      'Cartão para [jogador], que jura que nem estava lá.',
      'Chegou atrasado, [jogador]! A bola já tinha até jantado.',
      '[jogador] amarelado. A partir de agora, só entra em dividida com advogado.'
    ],
    red: [
      'CHUVEIRO MAIS CEDO! [jogador] ([clube]) perdeu a cabeça e deixou o time na mão com um a menos!',
      'RUA! [jogador] vai ver o resto pela JoséTV, seja bem-vindo ao chat.',
      'Vermelho para [jogador]! O [clube] agora joga com um a menos e um ótimo motivo para reclamar.',
      'Expulso! [jogador] saiu tão bravo que esqueceu a chuteira.'
    ],
    tactic: [
      'Mexida na prancheta do [clube]: o professor chamou o capitão e mandou ir de [tática].',
      'O professor do [clube] riscou a prancheta toda e escreveu [tática] em cima.',
      'Plano novo no [clube]: [tática]. O plano velho não quis dar entrevista.'
    ],
    // Como o time recebeu a conversa de intervalo (js/bench.js)
    teamTalk: {
      good: [
        'O professor achou a palavra certa. O [clube] voltou com sangue nos olhos.',
        'Vestiário do [clube] saiu cantando. Ou o papo foi bom, ou tinha bolo.'
      ],
      flat: [
        'O [clube] voltou do vestiário com a mesma cara. O papo entrou por um ouvido e saiu pelo outro.',
        'Teve conversa no [clube]. Teve. Foi isso.'
      ],
      bad: [
        'Climão no vestiário do [clube]. Teve gente amarrando a chuteira para não olhar o professor.',
        'O professor falou, e o [clube] voltou pior. Da próxima, manda áudio.'
      ]
    },
    // As ordens do banco (js/bench.js)
    orders: {
      press: [
        'O professor gritou "pega!", e o [clube] foi todo mundo atrás da bola.',
        'O [clube] apertou a saída do [rival]. Tem zagueiro suando frio.'
      ],
      hold: [
        'O [clube] resolveu esconder a bola. O [rival] que procure.',
        'Toque para o lado, toque para trás. O [clube] está cozinhando o jogo em fogo baixo.'
      ],
      box: [
        'Acabou a paciência no [clube]: agora é bola na área e seja o que for.',
        'O [clube] desistiu do passe bonito. O negócio é jogar na área do [rival].'
      ]
    },
    // No que deu o Tudo ou Nada (js/all-in.js)
    allIn: {
      fire: [
        'O [clube] ligou o turbo, e a chave quebrou dentro! Ninguém segura!',
        'Alguém deixou o [clube] perto do fogão: o time pegou fogo!'
      ],
      bust: [
        'O [clube] foi com tudo e esqueceu o resto em casa. O [rival] agradece.',
        'Deu ruim no [clube]: metade do time atacou, a outra metade também.'
      ],
      over: [
        'Acabou a pilha do [clube]. O carregador ficou no vestiário.',
        'O [clube] desceu da montanha-russa e agora procura onde sentar.'
      ]
    },
    // O time do computador trocou de postura (js/rival-brain.js)
    rival: {
      retranca: [
        'O [clube] estacionou o ônibus, puxou o freio de mão e jogou a chave fora.',
        'Reunião de condomínio na área do [clube]: compareceram todos.'
      ],
      contra_ataque: [
        'O [clube] recuou com cara de quem não quer nada. Cuidado com essa cara.',
        'O [clube] armou a arapuca: chama para dentro e sai correndo.'
      ],
      equilibrado: [
        'O [clube] respirou fundo e voltou para o arroz com feijão.',
        'Nem lá, nem cá: o [clube] arrumou a casa e o time voltou para o meio.'
      ],
      ofensivo: [
        'O [clube] cansou de esperar e veio tocar a campainha.',
        'O professor do [clube] apontou para o gol. O time entendeu de primeira.'
      ],
      tudo_ou_nada: [
        'O [clube] mandou até o roupeiro para a área. É tudo ou nada!',
        'A zaga do [clube] foi vista pela última vez correndo para o ataque.'
      ]
    },
    hint: {
      early_all_out: [
        'Corajoso (ou imprudente?): o [clube] ligou o modo "seja o que Deus quiser" antes do intervalo e a defesa ficou no mano a mano.',
        'O [clube] foi todo mundo para a frente e deixou o goleiro com saudade.'
      ],
      losing_retranca: [
        'Alguém avisa o banco do [clube] que estão perdendo o jogo? A retranca está linda, só faltou tentar empatar.',
        'O [clube] perde e se defende. Deve estar guardando a derrota para depois.'
      ],
      early_retranca: [
        'Estacionar o ônibus tão cedo assim é teste de fé… o [rival] já montou acampamento na intermediária.',
        'O [clube] já trancou a porta, passou o ferrolho e apagou a luz. Ainda é cedo.'
      ],
      high_fatigue: [
        'Oxigênio no banco do [clube]! Os caras correram uma maratona em 20 minutos e já estão com a língua pra fora.',
        'O [clube] correu tudo o que tinha. Tem jogador pedindo carona ao bandeirinha.'
      ],
      counter_working: [
        'Olha a armadilha funcionando! O [clube] deixou o [rival] se empolgar e está espetando bonito no contra-ataque.',
        'O [clube] fica quietinho, quietinho, e pá. O [rival] cai em todas.'
      ]
    },
    halftime: [
      'Intervalo na JoséTV! [placar]. Hora da preleção motivacional (ou da bronca no vestiário).',
      'Intervalo, chat! [placar]. Quem saiu para pegar água volta até a meia-noite.',
      'Acabou o primeiro tempo: [placar]. Deixa o like, que o segundo a gente finge que é melhor.',
      '[placar] no intervalo. Vamos à enquete: culpa do técnico ou culpa do técnico?',
      'Pausa! [placar]. O editor já tem três memes e nenhum lance.',
      'Metade foi: [placar]. A outra metade é por conta e risco de vocês.'
    ],
    fulltime: [
      'Acabou a peleja na JoséTV! [placar] no placar final — agora é conferir a repercussão no Jogada!.',
      'ACABOU! [placar]. Quem acertou no chat, print. Quem errou, silêncio.',
      'Fim de live: [placar]. Obrigado a quem ficou, e a quem esqueceu aberto também.',
      'Terminou: [placar]. Agora são quatro horas de análise para dois lances.',
      'É isso, [placar]! O pessoal do “eu avisei” pode entrar em fila.',
      'Apitou! [placar]. A JoséTV volta na próxima rodada, se a internet do estúdio deixar.'
    ],
    shootoutStart: [
      'Empate em [placar]! Prepara o coração porque agora é a loteria da marca da cal!',
      '[placar] e pênaltis! Quem tem pressão alta, hoje é dia de olhar só o chat.'
    ],
    kick: {
      goal: [
        '[jogador] ([clube]) tirou onda e GUARDOU com frieza!',
        '[jogador] bateu, fez e nem mudou a cara. Dá medo.',
        { when: 'keeperWrongSide', text: 'goleiro para um lado, bola para o outro e [jogador] para o abraço.' },
        'entrou! [jogador] do [clube] agora respira, e a gente também.'
      ],
      save: [
        'PEGOU O PAREDÃO! Goleiro do [rival] leu a mente de [jogador] ([clube])!',
        'PEGOU! O goleiro do [rival] vai cobrar aluguel nesse canto.',
        '[jogador] fez paradinha, e o goleiro do [rival] fez paradona.'
      ],
      post: [
        'EXPLODIU NO FERRO! A trave salvou o [rival] no chute de [jogador] ([clube])!',
        'a trave não estava na lista de batedores, mas participou. Azar de [jogador].'
      ],
      miss: [
        'ISOLOU! [jogador] ([clube]) mandou a bola de presente pra arquibancada!',
        '[jogador] bateu tão alto que o drone desviou.',
        'para fora! [jogador], a marca da cal pede desculpas por qualquer coisa.'
      ]
    },
    shootoutEnd: [
      'LOTERIA DA MARCA DA CAL! Haja unha pra roer: [clube] leva nos pênaltis ([pênaltis])!',
      'Deu [clube] nos pênaltis: [pênaltis]! O chat desmaiou, e o moderador também.'
    ]
  },

  radio: {
    intro: [
      'ATENÇÃO CORRENTE ESPORTIVA! Transatlântica 100,3 no ar direto da cabine de imprensa! [clube] contra [rival] ([competição]) — se piscar perde lance, porque aqui a palavra corre mais rápido que ponta-esquerda em contra-ataque!',
      { when: 'bigCrowd', text: 'ALÔ, ALÔ, AMIGO OUVINTE DA TRANSATLÂNTICA 100,3! Microfone aberto, coração a mil por hora para [clube] e [rival] pela [competição]! Cenário de [cenário], arquibancada pegando fogo e o cronômetro já coçando o dedo do árbitro!' },
      'AUMENTA O VOLUME E AVISA O VIZINHO! Transatlântica 100,3 no ar para [clube] e [rival]! O narrador já gargarejou, o operador já rezou, e a bola já está nervosa!',
      'ESTÁ ABERTA A JORNADA! [clube] x [rival] na Transatlântica 100,3! Se faltar luz, a gente narra no escuro; se faltar voz, a gente narra no gesto!',
      'BOA NOITE PARA QUEM ESTÁ NO CARRO, NA COZINHA E ESCONDIDO NO TRABALHO! [clube] contra [rival], aqui, na sua Transatlântica 100,3!'
    ],
    derby: [
      'É DIA DE CLÁSSICO, OUVINTE! [CLUBE] E [RIVAL]! TRANCA O PORTÃO, QUE O VIZINHO VEM COBRAR!',
      'CLÁSSICO NÃO SE JOGA, CLÁSSICO SE SOFRE! E EU SOFRO AO VIVO, AQUI NA TRANSATLÂNTICA 100,3!',
      '[CLUBE] CONTRA [RIVAL], O JOGO QUE SEPARA CASAL E JUNTA FILA NA FARMÁCIA!',
      'HOJE O RADINHO VAI SUAR! É CLÁSSICO, É [CLUBE] E [RIVAL], É CORAÇÃO NA GARGANTA!'
    ],
    derbyEnd: {
      win: [
        'O CLÁSSICO É DO [CLUBE]! BUZINA, TORCEDOR, QUE HOJE A RUA É SUA!',
        'ACABOU O CLÁSSICO, E QUEM CANTA É O [CLUBE]! O [RIVAL] VOLTA PRA CASA PELO CAMINHO MAIS ESCURO!'
      ],
      draw: [
        'TUDO IGUAL NO CLÁSSICO! NINGUÉM RI, NINGUÉM CHORA, E NINGUÉM DORME!',
        'EMPATE NO CLÁSSICO! GUARDA A BUZINA, OUVINTE, QUE ELA FICA PARA O PRÓXIMO!'
      ]
    },
    crowd: {
      empty: [
        'AMIGO OUVINTE, SE VOCÊ FALAR ALTO AÍ, O PESSOAL ESCUTA AQUI! Tem eco na arquibancada do [clube]!',
        'MEIA DÚZIA DE HERÓIS NA ARQUIBANCADA! E três deles são meus parentes!'
      ],
      few: [
        'TEM LUGAR PRA VOCÊ, OUVINTE! Larga a louça e vem, que a arquibancada tá espaçosa!',
        'POUCA GENTE, MUITA GARGANTA! Quem veio ver o [clube] grita por três!'
      ],
      medium: [
        'BOM PÚBLICO NA CASA! Dá pra cantar junto e ainda achar o banheiro!',
        'ARQUIBANCADA PELA METADE, CORAÇÃO INTEIRO! Vem jogo aí!'
      ],
      full: [
        'TÁ CHEIO, OUVINTE! O cimento já começou a tremer, e a bola nem rolou!',
        'CASA CHEIA PARA O [CLUBE]! Quem sentou, sentou! Quem não sentou, canta em pé!'
      ],
      packed: [
        'NÃO CABE MAIS NEM SUSPIRO! A torcida do [clube] está até no telhado da minha cabine!',
        'LOTADO, LOTADO, LOTADO! Eu narro daqui espremido entre o bumbo e a corneta!'
      ],
      invasion: [
        'QUE INVASÃO, AMIGO! A torcida do [rival] fez do canto dela o estádio inteiro!',
        'O MANDANTE É O [CLUBE], MAS QUEM MANDA NO GRITO É O [RIVAL]!'
      ],
      neutral: [
        'METADE DE CADA COR, OUVINTE! Hoje o estádio tem dois corações, e os dois disparados!'
      ]
    },
    goal: [
      'GOOOOOOOOOOL! É REDE, É REDE, É REDE DO [CLUBE]! [JOGADOR]! [lance]! Marca no seu caderninho, ouvinte: [placar]!',
      'GOOOOOOL! SOLTA A VOZ, TORCEDOR DO [CLUBE]! [JOGADOR]! [lance]! ANOTA AÍ: [placar]!',
      'É GOL, É GOL, É GOL! [JOGADOR] FAZ O RÁDIO PULAR DA MESA! [lance]! DEU [placar]!',
      'BALANÇOU! O [CLUBE] CHEGOU LÁ! [JOGADOR] É O NOME DELE! [lance]! PLACAR NO AR: [placar]!'
    ],
    goalKind: {
      long_shot: [
        'UM CANHONAÇO DE MUITO LONGE ONDE A CORUJA FAZ O NINHO, EXPLODINDO A GARGANTA DA TORCIDA',
        'CHUTOU DO OUTRO LADO DA CIDADE, E A BOLA VEIO SEM PARAR EM NENHUM SEMÁFORO',
        'MANDOU UMA PEDRADA DE LONGE QUE APAGOU ATÉ A LUZ DA CABINE'
      ],
      header: [
        'SUBIU NO TERCEIRO ANDAR DE CABEÇA PARA MANDAR NO FUNDO DO BARBANTE',
        'SUBIU SEM ESCADA E TESTOU PARA O FUNDO DA REDE',
        'A CABEÇA CHEGOU ANTES DE TODO MUNDO, E A REDE FOI A ÚLTIMA A SABER'
      ],
      counter: [
        'CONTRAGOLPE RELÂMPAGO EM VELOCIDADE DE FOGUETE, NÃO DEU NEM TEMPO DE RESPIRAR',
        'SAIU DA DEFESA E CHEGOU AO GOL ANTES DE EU TERMINAR ESTA FRASE',
        'FOI NA VENTANIA, NO EMBALO, NA DESCIDA SEM FREIO'
      ],
      chip: [
        'COBRIU O GOLEIRO COM UM LENÇOL DE CASAL',
        'CAVOU, CAVOU, CAVOU E ACHOU O TESOURO',
        'A BOLA SUBIU DE ELEVADOR E DESCEU DE ESCADA ATRÁS DO GOLEIRO'
      ],
      cutback: [
        'FOI NA LINHA DE FUNDO, ROLOU PARA TRÁS E MANDOU BUSCAR LÁ DENTRO',
        'PASSE PARA TRÁS AÇUCARADO, E O COMPANHEIRO TOMOU SEM CAFÉ',
        'VEIO DE TRÁS, VEIO DE FRENTE, VEIO COM TUDO'
      ],
      one_two: [
        'TABELOU, RECEBEU, INVADIU E NEM PEDIU LICENÇA',
        'TOCA AQUI, DEVOLVE LÁ, E A ZAGA RODOU FEITO PIÃO',
        'UM-DOIS DE CINEMA, COM A DEFESA PAGANDO O INGRESSO'
      ],
      scramble: [
        'NO BATE-REBATE, NO EMPURRA-EMPURRA, NO SALVE-SE QUEM PUDER',
        'A ÁREA VIROU LIQUIDAÇÃO, E ELE SAIU COM A MELHOR PEÇA',
        'BATEU NUM, BATEU NOUTRO, SOBROU E ESTUFOU'
      ],
      volley: [
        'PEGOU NO AR, DE VOLEIO, ANTES QUE A BOLA PENSASSE EM CAIR',
        'VOLEIO DE FAZER POEIRA LEVANTAR NO RADINHO',
        'SOLTOU A PERNA NO VENTO E A BOLA FOI JUNTO'
      ],
      diving_header: [
        'VOOU DE PEIXINHO, MERGULHOU NO VERDE E SAIU COM O GOL NA BOCA',
        'DE PEIXINHO, OUVINTE, RASPANDO O NARIZ NA GRAMA',
        'SE ATIROU FEITO MANJUBA NA REDE'
      ],
      bicycle: [
        'DE BICICLETA, MEU POVO, SUBIU NA GARUPA DO VENTO',
        'BICICLETOU NO AR E DESCEU A LADEIRA DA GLÓRIA',
        'PEDALOU NAS NUVENS E ENTREGOU A ENCOMENDA NA REDE'
      ],
      keeper_error: [
        'BATEU MASCARADO, A BOLA ENGANOU TODO MUNDO E MORREU LÁ DENTRO DO CAJADO',
        'A BOLA PASSOU DEVAGAR, DEU BOA NOITE AO GOLEIRO E ENTROU',
        { take: 'slip', text: 'ESCORREGOU FEITO SABONETE, E O GOLEIRO FICOU COM A ESPUMA' },
        { take: 'tunnel', text: 'PASSOU NO MEIO DAS PERNAS, E O GOLEIRO FECHOU A PORTA DEPOIS DO ASSALTO' },
        { take: 'slip', text: 'A LUVA ESTAVA COM MANTEIGA, E A BOLA FOI PARA O PÃO' }
      ],
      penalty: [
        'BATEU NA MARCA DA CAL COM O CORAÇÃO NA PONTA DA CHUTEIRA E ESTUFOU A REDE',
        'TOMOU DISTÂNCIA, TOMOU CORAGEM E ESTUFOU O BARBANTE',
        'OLHOU PARA UM LADO, BATEU NO OUTRO E DEIXOU O GOLEIRO FALANDO SOZINHO'
      ],
      placed: [
        'CHAPA COM AÇÚCAR NO CANTINHO, UMA PINTURA DE QUADRO PARA A HISTÓRIA DO RÁDIO',
        'PÔS COM A MÃO, SÓ QUE COM O PÉ',
        'FOI NO CANTINHO, ONDE NEM A VASSOURA ALCANÇA',
        'TIROU DO GOLEIRO COM RÉGUA, ESQUADRO E COMPASSO'
      ]
    },
    goalExtra: {
      late: [
        'É NO APAGAR DAS LUZES, MEU DEUS DO CÉU!',
        'NO FINALZINHO, OUVINTE, NO FINALZINHO! ALGUÉM TRAZ UM COPO D’ÁGUA!',
        'O PONTEIRO JÁ ESTAVA DE CHAPÉU NA MÃO, E SAI O GOL!'
      ],
      equalizer: [
        'TUDO IGUAL NO PLACAR, O JOGO PEGOU FOGO!',
        'EMPATOU! COMEÇA TUDO DE NOVO, E EU JÁ ESTOU SEM VOZ!',
        'IGUALOU A BALANÇA! QUEM FOI EMBORA PODE VOLTAR!'
      ],
      blowout: [
        'Goleada se desenhando em campo!',
        'O PLACAR NÃO CABE MAIS NO MEU PAPEL! MANDA OUTRO CADERNO!',
        'É GOL ATRÁS DE GOL, E O OPERADOR JÁ GASTOU A VINHETA!'
      ]
    },
    ownGoal: [
      'GOL CONTRA, OUVINTE! [JOGADOR] MANDOU PARA A PRÓPRIA REDE, E QUEM GRITA É O [CLUBE]! [placar]!',
      'ENTROU! E FOI [JOGADOR], DO [RIVAL], QUEM EMPURROU! O [clube] recebe de presente! [placar]!',
      'TROCOU O ENDEREÇO DA ENCOMENDA! [JOGADOR] entrega o gol ao [clube]! [placar]!'
    ],
    scene: {
      advantage: [
        'TEVE FALTA, MAS O HOMEM DE PRETO ABRIU OS BRAÇOS! Segue o [clube]!',
        'VANTAGEM, VANTAGEM, VANTAGEM! O [clube] continua com a bola, ouvinte!',
        'O JUIZ MANDOU TOCAR O BARCO! O cartão ficou no bolso, esperando a parada.'
      ],
      stall: [
        '[JOGADOR] ESCONDEU A BOLA NO CANTINHO E SENTOU EM CIMA DO RELÓGIO!',
        'É CERA, É CERA, É CERA DE DAR BRILHO EM ASSOALHO! O [clube] prende a bola no canto!',
        '[JOGADOR] FEZ DA BANDEIRINHA A SUA CASA, E NÃO ABRE A PORTA!'
      ],
      keeper_up: [
        'LÁ VEM O GOLEIRO DO [CLUBE] PARA A ÁREA! SEGURA O CORAÇÃO, OUVINTE!',
        'ABANDONOU A CASA! O goleiro do [clube] atravessou o campo para cabecear!'
      ],
      care: [
        { take: 'medic', text: 'ENTRA O DOUTOR COM A MALETA! [JOGADOR] recebe o atendimento.' },
        { when: 'goodCrowd', text: '[JOGADOR] FICOU NO CHÃO, E A TORCIDA PRENDEU A RESPIRAÇÃO!' },
        { take: 'stretcher', text: 'LÁ VEM A MACA, OUVINTE! [JOGADOR] sai carregado, mas já avisou que volta.' }
      ]
    },
    save: [
      { take: 'fly', text: 'DEFENDEU NO PURO REFLEXO! Que ponte cinematográfica do paredão do [rival] salvando o chute à queima-roupa de [jogador]!' },
      { take: 'tip', text: 'NÃO PASSA NADA! [jogador] bateu, e o goleiro do [rival] buscou lá na divisa do município!' },
      { take: 'catch', text: 'SEGUROU! O GOLEIRO DO [RIVAL] FECHOU A PORTA, A JANELA E A GARAGEM NO CHUTE DE [jogador]!' },
      { take: 'fly', text: 'ESPALMA O GOLEIRO DO [RIVAL]! [jogador] encheu o pé, e a luva encheu de história!' },
      'DEFESA PARA GRAVAR EM FITA! O goleiro do [rival] parou [jogador] no susto!',
      'O [clube] já gritava gol, ouvinte, e o goleiro do [rival] MANDOU PARAR O GRITO!',
      { take: 'catch', text: 'ENCAIXOU! [jogador] mandou uma carta registrada, e o goleiro do [rival] ASSINOU O RECIBO!' },
      { take: 'fly', text: 'VOOOOU! O goleiro do [rival] saiu do chão sem passagem e salvou o chute de [jogador]!' },
      { take: 'tip', text: 'NA PONTA DA UNHA, NA RAIZ DA UNHA! O goleiro do [rival] desvia a bomba de [jogador]!' },
      { take: 'catch', text: 'MUITA CALMA NESSA HORA! O goleiro do [rival] abraçou o chute de [jogador] e não larga mais!' },
      { take: 'fumble', text: 'LARGOU! SEGUROU! QUE SUSTO! O goleiro do [rival] soltou o chute de [jogador] e agarrou de segunda!' }
    ],
    wide: [
      'PASSOU PERTO! Perto do estacionamento, mas passou perto! Era [jogador]!',
      { when: 'over', text: 'RASPANDO A FORQUILHA! [clube] chega em bloco, [jogador] solta o pé e a bola passa tirando tinta do travessão!' },
      'PARA FORAAA! [jogador] mandou a bola visitar a família no interior!',
      { when: 'over', text: 'SUBIU, SUBIU, SUBIU! Avisa a torre de controle que o chute de [jogador] está sem rota!' },
      'Bateu cruzado [jogador], e a bola ATRAVESSOU A ÁREA SEM CUMPRIMENTAR NINGUÉM!',
      { when: 'beside', text: 'TIROU A POEIRA DO POSTE! [jogador] assusta o goleiro do [rival]!' },
      'FOI POR UM FIO DE CABELO, OUVINTE! E olha que [jogador] caprichou!',
      'O [clube] veio em bando, a bola sobrou para [jogador], E ELE CHUTOU O VENTO JUNTO!',
      'NÃO ERA HOJE, NÃO ERA AGORA! [jogador] erra o alvo, e o gandula já está correndo!',
      'A BOLA SAIU PELA LINHA DE FUNDO E PELO FUNDO DO MEU CORAÇÃO! Quase, [jogador]!'
    ],
    line: [
      'TIROU EM CIMA DA LINHA! A ZAGA DO [RIVAL] ARRANCOU O GOL DA GARGANTA DE [JOGADOR]!',
      'NÃO ENTROU, NÃO ENTROU, NÃO ENTROU! O [RIVAL] salva sobre a cal o chute de [jogador]!',
      'FALTOU UMA UNHA, OUVINTE! A bola de [jogador] foi tirada de dentro da boca do gol!'
    ],
    woodwork: [
      'UUUUUUUH! EXPLODIU NO FERRO! [jogador] ([clube]) soltou a bomba, a trave ainda está tremendo e o torcedor quase caiu da cadeira!',
      { take: 'bar', text: 'TREMEU O TRAVESSÃO! Dá para ouvir daqui o chute de [jogador]!' },
      { take: 'post', text: 'BATEU NO POSTE E VOLTOU PARA CONTAR! Que bomba de [jogador]!' },
      'NO PAU, NO PAU, NO PAU! [jogador] fez a trave cantar na sua Transatlântica!',
      'A TRAVE DISSE NÃO! Era gol feito de [jogador], ouvinte, era gol feito!',
      'ACERTOU O FERRO! O [clube] pede gol, a trave pede socorro!',
      { when: 'goodCrowd', text: 'SAIU FAÍSCA! [jogador] carimba a trave do [rival], e o estádio vem abaixo!' }
    ],
    yellow: [
      'SUBIU O AMARELO! [jogador] ([clube]) parou o lance na base do carinho bruto e entrou no caderninho da arbitragem!',
      'AMARELOU! [jogador] chegou de caminhão na dividida, e o juiz multou!',
      'OLHA O CARTÃO! [jogador] parou a jogada, e o árbitro parou [jogador]!',
      'FALTA FEIA, OUVINTE! Daqui eu fiz “ai”! Amarelo para [jogador]!',
      'O JUIZ FOI AO BOLSO, E NÃO ERA PARA PAGAR A CONTA! Amarelo para [jogador]!',
      'PENDUROU! [jogador], do [clube], agora joga na ponta dos pés!'
    ],
    red: [
      'É VERMELHO, É VERMELHO! [jogador] VAI MAIS CEDO PARA O CHUVEIRO, E O [CLUBE] QUE SE VIRE!',
      { when: 'straightRed', text: 'VERMELHO DIRETO! CONFUSÃO NO GRAMADO! [jogador] ([clube]) está fora do combate — drama total para o [clube] com 10 jogadores!' },
      'ACABOU PARA ELE! [jogador] está fora, e o banco do [clube] está de pé, sentado e de pé de novo!',
      'SUBIU O VERMELHO! O [clube] perde [jogador], e eu perco a voz!'
    ],
    tactic: [
      'ATENÇÃO REPÓRTER DE CAMPO! O banco do [clube] gesticula muito e vira a chave imediatamente para [tática]!',
      'MUDOU TUDO, OUVINTE! O [clube] agora vem de [tática], e quem estava anotando joga o papel fora!',
      'TEM RECADO NOVO DO BANCO! O treinador do [clube] grita, assobia e pede [tática]!'
    ],
    // Como o time recebeu a conversa de intervalo (js/bench.js)
    teamTalk: {
      good: [
        'ARREPIOU NO VESTIÁRIO! O [clube] volta mordendo a grama, torcedor!',
        'QUE CONVERSA FOI ESSA? O [clube] sobe o túnel com fome de bola!'
      ],
      flat: [
        'O [clube] volta do vestiário sem novidade, ouvinte. Segue o baile!',
        'Conversa morna no [clube]! Nem quente, nem fria, e a bola vai rolar!'
      ],
      bad: [
        'IH, TORCEDOR! O clima pesou no vestiário do [clube]!',
        'Saiu faísca no túnel! O [clube] volta de bico, e o [rival] está adorando!'
      ]
    },
    // As ordens do banco (js/bench.js)
    orders: {
      press: [
        'APERTOU, torcedor! O [clube] marca lá em cima e não deixa o [rival] respirar!',
        'O banco mandou e o [clube] subiu a marcação! É dente na canela e olho na bola!'
      ],
      hold: [
        'SEGURA a redonda, [clube]! É toque, é giro, e o relógio trabalhando!',
        'O [clube] prende a bola, torcedor! Quem quiser que venha buscar!'
      ],
      box: [
        'É BOLA NA ÁREA, torcedor! O [clube] quer resolver na marra!',
        'O [clube] joga tudo para dentro da área do [rival]! Segura, zagueirada!'
      ]
    },
    // No que deu o Tudo ou Nada (js/all-in.js)
    allIn: {
      fire: [
        'PEGOU FOGO, OUVINTE! O [clube] virou um caminhão sem freio na descida!',
        'QUE BLITZ! O [clube] não deixa o [rival] respirar!'
      ],
      bust: [
        'DESANDOU! O [clube] se jogou para a frente e deixou a porta dos fundos escancarada!',
        'AI, MEU CORAÇÃO! O [clube] se perdeu na própria correria, e o [rival] vem com campo livre!'
      ],
      over: [
        'ACABOU O GÁS! O [clube] volta para o seu campo com a língua de fora!',
        'TERMINOU A BLITZ! O [clube] agora joga com o que sobrou no tanque!'
      ]
    },
    // O time do computador trocou de postura (js/rival-brain.js)
    rival: {
      retranca: [
        'FECHOU A PORTA, OUVINTE! O [clube] põe todo mundo atrás e não quer mais conversa!',
        'OLHA A MURALHA! O [clube] recua inteiro para segurar o que tem!'
      ],
      contra_ataque: [
        'ATENÇÃO, TORCIDA! O [clube] recua de propósito e espera a hora do bote!',
        'O [clube] JOGA A ISCA! Dá o campo e fica de olho no contra-ataque!'
      ],
      equilibrado: [
        'ACALMOU O JOGO! O [clube] volta a se arrumar no meio-campo!',
        'O BANCO DO [CLUBE] PEDE CALMA, e o time volta ao plano original!'
      ],
      ofensivo: [
        'LÁ VEM O [CLUBE]! O time sobe a marcação e quer o gol agora!',
        'MUDOU O VENTO, OUVINTE! O [clube] solta o time e parte para cima!'
      ],
      tudo_ou_nada: [
        'É TUDO OU NADA! O [clube] manda todo mundo para a área!',
        'LOUCURA NO BANCO DO [CLUBE]! Não ficou ninguém para trás!'
      ]
    },
    hint: {
      early_all_out: [
        'OLHA O PERIGO NA RETAGUARDA! O [clube] adiantou todo mundo muito cedo, o fôlego vai cobrar a conta e o [rival] já fareja o contragolpe!',
        'O [CLUBE] FOI TODO PARA A FRENTE! Lá atrás ficou o goleiro, a trave e uma oração!'
      ],
      losing_retranca: [
        'A TORCIDA COBRA! Perdendo o jogo e todo fechado atrás, o [clube] precisa soltar o freio de mão se quiser reagir!',
        'ACORDA, [CLUBE]! O time perde, está trancado na defesa, e o relógio não vende desconto!'
      ],
      early_retranca: [
        'PRESSÃO ENORME! O [clube] se fechou cedo demais e está chamando o [rival] pro abafa!',
        'O [clube] ESTÁ MORANDO NA PRÓPRIA ÁREA, e o [rival] já bate palma no portão!'
      ],
      high_fatigue: [
        'PERNAS PESADAS NO GRAMADO! O [clube] queimou todo o combustível nessa blitz e o fôlego está no vermelho!',
        'FALTA PERNA, FALTA AR, SÓ NÃO FALTA JOGO! O [clube] sente o cansaço!'
      ],
      counter_working: [
        'QUE LEITURA DE JOGO! O [clube] arma a arapuca no contragolpe e cada roubada de bola vira perigo real!',
        'OLHA O BOTE DO [CLUBE]! Rouba, corre e assusta, e o [rival] ainda está virando de lado!'
      ]
    },
    halftime: [
      'APITA O ÁRBITRO, FIM DOS PRIMEIROS 45 MINUTOS! [placar] no placar eletrônico da Transatlântica 100,3!',
      'ACABA O PRIMEIRO TEMPO! [placar]! Vai tomar uma água, ouvinte, que eu vou tomar o copo inteiro!',
      'INTERVALO NA TRANSATLÂNTICA! [placar]! Quinze minutos para a garganta, e nem um a mais!',
      'O JUIZ APONTA O CENTRO! [placar]! O repórter já corre atrás de alguém que queira falar!',
      'RESPIRA, CORAÇÃO! Primeiro tempo encerrado, com [placar]!',
      'FOI-SE A PRIMEIRA METADE: [placar]! E a segunda vem aí, quer queira, quer não queira!'
    ],
    fulltime: [
      'APITA O ÁRBITRO, FIM DE JOGO EM DEFINITIVO! Placar fechado em [placar] — que jornada inesquecível na Transatlântica 100,3!',
      'ACABOOOOU! [placar]! Desliga o fogão, ouvinte, que o feijão queimou no segundo tempo!',
      'FIM DE JOGO! [placar]! A Transatlântica fica no ar, e a minha voz fica por aqui!',
      'NÃO TEM MAIS NADA! [placar]! Quem riu, riu; quem chorou, tem reprise à meia-noite!',
      'APITO FINAL! [placar]! Pode devolver o rádio do vizinho!',
      'ESTÁ TERMINADA A BATALHA! [placar]! O gramado agradece, e o narrador também!'
    ],
    shootoutStart: [
      'EMPATE NO TEMPO NORMAL ([placar])! HORA DA VERDADE NOS PÊNALTIS, TESTE CARDÍACO NA TRANSATLÂNTICA 100,3!',
      'EMPATE: [placar]! VAMOS PARA OS PÊNALTIS! Quem for de vela, acende; quem for de unha, começa a roer!'
    ],
    kick: {
      goal: [
        'PARTIU [JOGADOR]... É REDE DO [CLUBE]!',
        'GUARDOU! [JOGADOR] BATEU COMO QUEM FECHA A PORTA DE CASA!',
        'LÁ DENTRO! O GOLEIRO DO [RIVAL] AINDA ESTÁ PROCURANDO O CHUTE DE [JOGADOR]!',
        'É REDE! [JOGADOR] DO [CLUBE] NÃO QUIS CONVERSA!'
      ],
      save: [
        'ESPETACULAR O GOLEIRO DO [RIVAL]! VOOU NO CANTO E BUSCOU O CHUTE DE [JOGADOR]!',
        'PEGOOOU! O GOLEIRO DO [RIVAL] FICOU MAIOR DO QUE O GOL NA COBRANÇA DE [JOGADOR]!',
        'ESPALMOU! [JOGADOR] BATE, O GOLEIRO DO [RIVAL] VOA, E EU CAIO DA CADEIRA!'
      ],
      post: [
        'PÁÁÁ NO POSTE! [JOGADOR] ([clube]) ACERTOU A TRAVE E A BOLA NÃO ENTROU!',
        'NO POSTE! A COBRANÇA DE [JOGADOR] FEZ BARULHO E NÃO FEZ GOL!'
      ],
      miss: [
        'PRA FORAAA! [JOGADOR] ([clube]) MANDOU POR CIMA DA META!',
        'PASSOU POR CIMA! [JOGADOR] MANDOU A BOLA PARA OUTRA FREQUÊNCIA!',
        'FOI PARA A LUA, OUVINTE! [JOGADOR] NÃO ACREDITA, E NEM EU!'
      ]
    },
    shootoutEnd: [
      'É TESTE CARDÍACO NAS COBRANÇAS! [pênaltis] nos pênaltis — [CLUBE] SOBREVIVE E FAZ A FESTA!',
      'ACABOU O SOFRIMENTO, COMEÇOU A FESTA! [CLUBE] PASSA NOS PÊNALTIS: [pênaltis]!'
    ],
    booth: [
      'Segura o fôlego, ouvinte, que o telex da cabine não está vencendo digitar tudo que acontece nesse gramado!',
      'Não pisca não! Se o texto passou rápido demais aí na tela, é porque o jogo está a duzentos por hora!',
      'A gente narra até o gandula correndo atrás da bola — ritmo frenético na Transatlântica 100,3!',
      'O repórter de campo pediu silêncio para ouvir o treinador. O treinador pediu silêncio para ouvir o rádio!',
      'Já troquei de microfone, de cadeira e de lado, e o jogo não para!',
      'Se ouvir um barulho, foi o operador caindo da mesa de som. Ele passa bem!',
      'Ouvinte, me empresta um fôlego, que o meu acabou no lance passado!',
      'Tem gente ouvindo a Transatlântica dentro do estádio para saber o que está vendo!'
    ]
  }
};

/** Conversas do intervalo no visor (Sprint 16.5): uma por jogo, conforme o placar do clube do jogador. Até 40 letras por fala. */
export const HALFTIME_TALKS = {
  classico: {
    winning: [
      { ask: 'Qual é o segredo do bom resultado?', answer: 'Foi o professor. Ele está olhando.' },
      { ask: 'Vantagem no placar. Dá para relaxar?', answer: 'Relaxar, só no ônibus. E sentado.' },
      { ask: 'O que o time fez de melhor?', answer: 'Seguimos o plano. Eu li até o fim.' },
      { ask: 'O que muda no segundo tempo?', answer: 'A gente troca de lado. O resto fica.' },
      { ask: 'Você imaginava esse primeiro tempo?', answer: 'Sonhei igual. Só que eu voava.' },
      { ask: 'Dá para sorrir com esse placar?', answer: 'Por dentro. Por fora é foco total.' }
    ],
    drawing: [
      { ask: 'Placar justo até aqui?', answer: 'Justo, é. Eu queria um injusto.' },
      { ask: 'O que faltou para estar na frente?', answer: 'Um gol. O professor fez a conta.' },
      { ask: 'Como o time volta para o segundo tempo?', answer: 'Pela mesma porta, e mais ligado.' },
      { ask: 'O jogo está aberto?', answer: 'Aberto demais. Está até ventando.' }
    ],
    goalless: [
      { ask: 'Por que a bola não entrou?', answer: 'Ela é tímida. Vamos conversar.' },
      { ask: 'O que o professor vai pedir?', answer: 'Um gol. Ele falou com jeitinho.' },
      { ask: 'Foi um primeiro tempo de estudo?', answer: 'Estudamos muito. Falta fazer a prova.' },
      { ask: 'O zero a zero preocupa?', answer: 'O zero, não. O outro zero, um pouco.' }
    ],
    losing: [
      { ask: 'O que faltou no primeiro tempo?', answer: 'O nosso gol. O resto a gente tinha.' },
      { ask: 'Dá para virar?', answer: 'Dá. Eu já virei até a camisa.' },
      { ask: 'O que o professor tanto gritou?', answer: 'Meu nome. Umas quarenta vezes.' },
      { ask: 'Qual foi o maior problema?', answer: 'O adversário também veio jogar.' },
      { ask: 'O que vai ser dito no vestiário?', answer: 'Eu vou ouvir. E olhar para o chão.' },
      { ask: 'Qual é o recado para a torcida?', answer: 'Fica, gente. A gente também vai ficar.' }
    ]
  },
  debochado: {
    winning: [
      { ask: 'E aí, tio, tá gostando?', answer: 'Tô, mas não espalha, que dá azar.' },
      { ask: 'Já dá para comemorar, tio?', answer: 'Eu comecei ontem. Tô adiantado.' },
      { ask: 'Nota para o time, de zero a dez?', answer: 'Onze. Um ponto é do espetinho.' },
      { ask: 'Vai ver o segundo tempo onde?', answer: 'Nesta cadeira. Ela tá dando sorte!' },
      { ask: 'O técnico é bom mesmo, tio?', answer: 'Gênio! Eu só falava mal por amor.' },
      { ask: 'Manda um recado para o rival!', answer: 'Volta sempre! Traz até a família!' }
    ],
    drawing: [
      { ask: 'E esse empate, tio?', answer: 'Meu coração pediu substituição!' },
      { ask: 'Quem tá jogando melhor?', answer: 'O moço do espetinho. Não erra uma!' },
      { ask: 'Como segura essa emoção?', answer: 'Com as duas mãos. E um guardanapo.' },
      { ask: 'O chat quer palpite!', answer: 'A gente ganha. Ou empata. Ou não.' }
    ],
    goalless: [
      { ask: 'Melhor lance até agora, tio?', answer: 'A hora que chegou o espetinho!' },
      { ask: 'Zero a zero. Tá com sono?', answer: 'Sono, não. Só tô de olho fechado.' },
      { ask: 'O que falta nesse jogo?', answer: 'Gol! E farofa. Mas primeiro o gol!' },
      { ask: 'Resume o jogo para o chat?', answer: 'Um foi, o outro voltou. Fim.' }
    ],
    losing: [
      { ask: 'Que tal o time hoje, tio?', answer: 'Eu jogava mais que isso daí!' },
      { ask: 'Ainda dá para virar?', answer: 'Dá! Eu já virei três espetinhos!' },
      { ask: 'Quem você tirava do time?', answer: 'Eu tirava o placar!' },
      { ask: 'Vai embora no intervalo, tio?', answer: 'Eu moro aqui em cima. Não tem jeito!' },
      { ask: 'O que você diria ao técnico?', answer: 'Nada. Já gritei tudo na televisão!' },
      { ask: 'Tá bravo, tio?', answer: 'Não! Eu seguro o espetinho assim mesmo!' }
    ]
  },
  radio: {
    winning: [
      { ask: 'Que primeiro tempo, ouvinte!', answer: 'Eu tô aqui, e pelo rádio foi melhor!' },
      { ask: 'A torcida canta sem parar!', answer: 'Canto nada, tô ouvindo o senhor!' },
      { ask: 'Segura o coração, ouvinte!', answer: 'Seguro o rádio. O coração já foi!' },
      { ask: 'Que vantagem bonita, ouvinte!', answer: 'Fala baixo, moço, que ela escuta!' },
      { ask: 'Vêm aí mais quarenta e cinco!', answer: 'Por mim, apitava o fim agora mesmo!' },
      { ask: 'O segundo tempo promete!', answer: 'Promete nada! Deixa do jeito que tá!' }
    ],
    drawing: [
      { ask: 'Jogo de tirar o fôlego!', answer: 'O meu acabou aos dez minutos!' },
      { ask: 'Tudo igual, e tudo pegando fogo!', answer: 'Pega leve, que a pilha é a mesma!' },
      { ask: 'Quem leva essa, ouvinte?', answer: 'Eu levei foi um susto atrás do outro!' },
      { ask: 'Aqui, até o intervalo é emoção!', answer: 'Então me espera, que eu vou ao banheiro!' }
    ],
    goalless: [
      { ask: 'Zero a zero eletrizante!', answer: 'Moço, nós estamos no mesmo estádio?' },
      { ask: 'A bola passou raspando!', answer: 'Pelo rádio, passou. Daqui, nem vi!' },
      { ask: 'O gol está maduro, ouvinte!', answer: 'Faz tempo! Já tá caindo do pé!' },
      { ask: 'Ninguém pisca nesta partida!', answer: 'Eu pisquei uma meia hora. Perdi algo?' }
    ],
    losing: [
      { ask: 'Nem tudo está perdido, ouvinte!', answer: 'Não mesmo. O rádio ainda tá comigo!' },
      { ask: 'Tem muito jogo pela frente!', answer: 'Tem para trás também, e eu vi tudo!' },
      { ask: 'Respira fundo, torcedor!', answer: 'Respirei. O placar continua lá!' },
      { ask: 'O futebol é uma caixinha de surpresas!', answer: 'Então troca, que a minha veio errada!' },
      { ask: 'A reação vem aí, meu povo!', answer: 'Vou aumentar o volume, para ajudar!' },
      { ask: 'Quarenta e cinco minutos de esperança!', answer: 'A pilha dá para trinta. Corre, time!' }
    ]
  }
};

/** Lances em que uma frase { when, text } vale. Recebe o evento da partida ou a cobrança de pênalti. */
export const PHRASE_CONDITIONS = {
  // Público da casa, de 0 a 4 (js/attendance.js): cheio, ou pelo menos médio
  bigCrowd: ({ crowd }) => crowd.home >= 3,
  goodCrowd: ({ crowd }) => crowd.home >= 2,
  over: ({ isOver }) => Boolean(isOver),
  beside: ({ isOver }) => !isOver,
  straightRed: ({ isSecondYellow }) => !isSecondYellow,
  secondHalf: ({ min }) => min > 45,
  keeperWrongSide: ({ targetCorner, keeperDive }) => targetCorner !== keeperDive,
  keeperRightSide: ({ targetCorner, keeperDive }) => targetCorner === keeperDive
};
