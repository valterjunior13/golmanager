/* ==========================================================================
   TEXTOS DAS HISTÓRIAS DO UNIVERSO, NA PÁGINA 4 DO "JOGADA!" (Sprint 15.4 — v1.19.0)
   Módulo puro: só textos, revisados pelo Valter. O jogo preenche [clube], [rival] e [placar].
   Quando cada história começa e qual final vale: js/gazette-stories.js.
   ========================================================================== */

/**
 * `summary` abre o capítulo 2 e o final (com `recap`, o capítulo 2 usa ele, para não adiantar a piada); `chapters` são os capítulos 1 e 2; `stake` diz o que
 * está em jogo; `good` e `bad` são os finais, na ordem do teste de STORY_RULES.
 */
export const STORIES = [
  {
    id: 'corte',
    title: 'A corte está completa',
    summary: 'o camisa 10 do [clube] quer ser chamado de Rei.',
    chapters: [
      'O camisa 10 do [clube] pediu para ser chamado de Rei. O pedido foi feito por escrito, com carimbo.',
      'Ele nomeou o roupeiro duque e o massagista, conde da pomada. O goleiro recusou o cargo de bobo da corte: disse que já tem função parecida.'
    ],
    stake: 'O reino dura enquanto durar a liderança.',
    good: 'O reino cresceu. O ônibus agora é carruagem, e o motorista exige reverência na lombada.',
    bad: 'O vestiário proclamou a República às 18h. A coroa, de papelão, foi para a reciclagem.'
  },
  {
    id: 'camisa',
    title: 'A camisa que anda sozinha',
    summary: 'o treinador do [clube] não lava a camisa da sorte.',
    chapters: [
      'O treinador do [clube] não lava a camisa desde a primeira vitória da série. Diz que é tática. O auxiliar diz que é de longe.',
      'A camisa ganhou cadeira própria no banco de reservas. Ninguém quis a do lado.'
    ],
    stake: 'Se vencer, a camisa fica. Se não, tem tanque esperando.',
    good: '[placar], e a camisa segue invicta. Ontem ela foi vista chegando ao treino antes dele.',
    bad: 'A camisa foi lavada depois do [placar]. Era branca, e ninguém sabia.'
  },
  {
    id: 'barbeiro',
    title: 'Corte grátis',
    summary: 'um barbeiro corta de graça enquanto o [clube] estiver entre os quatro primeiros.',
    chapters: [
      'O barbeiro da esquina prometeu corte grátis ao elenco do [clube] enquanto o time estiver entre os quatro primeiros. Há fila desde as seis.',
      'O lateral já cortou três vezes nesta semana. O barbeiro informa que agora está só passando a mão.'
    ],
    stake: 'Saiu dos quatro primeiros, volta a tabela de preços.',
    good: 'A promoção continua. O goleiro, careca, pediu o dele em vale-pente.',
    bad: 'A promoção acabou no meio de um corte. O volante joga de boné até segunda ordem.'
  },
  {
    id: 'estatua',
    title: 'A estátua do artilheiro',
    recap: 'a torcida do [clube] encomendou uma estátua do artilheiro.',
    summary: 'a torcida do [clube] encomendou a estátua do artilheiro, e saiu parecida com outra pessoa.',
    chapters: [
      'Depois da goleada, a torcida do [clube] encomendou uma estátua do artilheiro. O escultor pediu uma foto. Recebeu uma dele de costas, comemorando.',
      'A estátua ficou pronta. Parece o tio do escultor, que posou no lugar.'
    ],
    stake: 'A inauguração depende da próxima vitória.',
    good: 'Inaugurada depois do [placar]. O tio do escultor deu autógrafos por duas horas.',
    bad: 'A inauguração foi adiada. Por enquanto, a estátua segura a porta do vestiário.'
  },
  {
    id: 'palavra',
    title: 'A palavra proibida',
    summary: 'no [clube], quem diz "invicto" paga uma dúzia de laranjas.',
    chapters: [
      'O treinador do [clube] proibiu a palavra "invicto" no vestiário. Quem disser paga uma dúzia de laranjas.',
      'Já são onze dúzias. O roupeiro foi pego dizendo "in-vi-c" e pagou meia.'
    ],
    stake: 'A regra vale até a próxima derrota.',
    good: 'O time segue sem perder, e o vestiário abriu uma barraca de suco.',
    bad: 'A palavra foi liberada. Ninguém teve motivo para usar.'
  },
  {
    id: 'gato',
    title: 'O gato do gol',
    summary: 'um gato dorme no gol do [clube], e a rede parou de balançar.',
    chapters: [
      'Um gato passou a dormir dentro do gol no estádio do [clube]. A rede não balança há dias, e ele agradece.',
      'O goleiro pediu para o gato entrar na súmula. O gato pediu para não ser incomodado.'
    ],
    stake: 'Se a rede balançar no próximo jogo em casa, o gato acorda.',
    good: 'O gato dormiu os 90 minutos e foi eleito o melhor em campo. Não compareceu para receber.',
    bad: 'A rede balançou, e o gato se mudou para o gol do outro lado. Não deixou contato.'
  },
  {
    id: 'fila',
    title: 'O dono do primeiro lugar',
    summary: 'um torcedor do [clube] mora na fila da bilheteria há duas semanas.',
    chapters: [
      'Um torcedor do [clube] acampou na bilheteria para ser o primeiro da fila. Faltavam duas semanas para o jogo.',
      'Já tem sofá, abajur e uma samambaia. Recebeu duas correspondências no endereço da bilheteria.'
    ],
    stake: 'Ele prometeu ficar na fila se o time vencer.',
    good: '[placar]. Ele viu o jogo e voltou para a fila. Agora está em segundo: a samambaia guardou o lugar.',
    bad: 'Ele foi embora depois do [placar] e deixou o ponto. Aluga-se, com abajur.'
  },
  {
    id: 'padaria',
    title: 'A conta da padaria',
    summary: 'o [clube] deve 340 pães na chapa e quer pagar em pontos.',
    chapters: [
      'A padaria da esquina cobra do [clube] 340 pães na chapa. O clube reconhece 338.',
      'A padaria aceita receber em pontos na tabela. O clube pediu parcelamento.'
    ],
    stake: 'A primeira parcela vence no próximo jogo.',
    good: 'Primeira parcela paga. O pão voltou, sem manteiga.',
    bad: 'A padaria executou a garantia e levou a cafeteira do vestiário.'
  },
  {
    id: 'mascote',
    title: 'O mascote de folga',
    recap: 'a torcida do [clube] acusa o mascote de pé-frio.',
    summary: 'acusado de pé-frio, o mascote do [clube] saiu de folga.',
    chapters: [
      'A torcida do [clube] desconfia que o pé-frio é o mascote. Ele nega e diz que só o pé esquerdo.',
      'O mascote tirou folga para provar que não é com ele. Mandou um cartão-postal da praia, vestido.'
    ],
    stake: 'Se o time vencer sem ele, a conversa vai ser longa.',
    good: 'Venceu sem ele: [placar]. O mascote pediu para ver o replay sozinho.',
    bad: 'O mascote voltou bronzeado e de braços abertos. O pé-frio agora é o papagaio do porteiro.'
  },
  {
    id: 'cabelo',
    title: 'Cabelo por um gol',
    summary: 'o atacante do [clube] vai pintar o cabelo de verde quando o time marcar.',
    chapters: [
      'O atacante do [clube] prometeu pintar o cabelo de verde quando a bola entrar. O cabeleireiro já comprou a tinta.',
      'A tinta vence nesta semana. O cabeleireiro começou a ir aos treinos para incentivar.'
    ],
    stake: 'Um gol, de quem for, e a promessa vale.',
    good: 'A bola entrou, e o cabelo está verde. No treino, ele sumiu no gramado duas vezes.',
    bad: 'A tinta venceu. O cabeleireiro usou o resto no portão de casa, que ficou ótimo.'
  },
  {
    id: 'poeta',
    title: 'O zagueiro poeta',
    summary: 'o zagueiro do [clube] virou poeta e escreve sobre os gols que sofre.',
    chapters: [
      'O zagueiro do [clube] lançou um livro de poemas. O primeiro se chama "Passou por mim".',
      'Saiu a segunda edição, com três poemas novos: "Era minha?", "Achei que era sua" e "Olhamos os dois".'
    ],
    stake: 'Se a defesa melhorar, falta assunto para o próximo livro.',
    good: 'A defesa segurou, e o poeta ficou sem assunto. A editora está preocupada.',
    bad: 'Saiu o volume dois, em capa dura. A capa resiste mais que a zaga.'
  },
  {
    id: 'fantasma',
    title: 'O barulho do vestiário',
    summary: 'o elenco do [clube] acha que o vestiário é assombrado.',
    chapters: [
      'O vestiário do [clube] faz um barulho estranho desde a última derrota em casa. O elenco garante que é assombração. O encanador garante que é torneira.',
      'O elenco dormiu de luz acesa na concentração. A torneira foi trocada, e o barulho pediu para ficar.'
    ],
    stake: 'Uma vitória em casa espanta qualquer torneira.',
    good: 'O barulho parou depois do [placar]. O fantasma deixou um bilhete: só queria ver um jogo bom.',
    bad: 'O fantasma pediu transferência. Disse que assim não tem condições de trabalho.'
  },
  {
    id: 'fazenda',
    title: 'Uma semana na fazenda',
    recap: 'o [clube] foi se concentrar numa fazenda.',
    summary: 'o [clube] foi se concentrar numa fazenda e perdeu o treino para os bezerros.',
    chapters: [
      'O treinador do [clube] levou o elenco para uma fazenda, longe de tudo. O sinal de celular pega em cima do galinheiro.',
      'O time perdeu o coletivo para os bezerros. A comissão destacou a marcação alta do adversário.'
    ],
    stake: 'Se pontuar, a fazenda vira centro de treinamento.',
    good: 'Deu certo, e o elenco quer voltar. Um dos bezerros recebeu proposta.',
    bad: 'O elenco voltou da fazenda. Dois jogadores preferiram ficar e estão bem na ordenha.'
  },
  {
    id: 'lanterna',
    title: 'A lanterna na estante',
    summary: 'o [clube] ganhou uma lanterna de verdade quando estava em último.',
    chapters: [
      'Uma loja de camping mandou uma lanterna de presente ao [clube], último colocado. Veio sem pilha.',
      'O elenco combinou de não acender. O volante acendeu para procurar a meia, e o vestiário parou de falar com ele.'
    ],
    stake: 'Saiu do último lugar, a lanterna muda de dono.',
    good: 'A lanterna foi enviada pelo correio ao novo dono, com as pilhas e um abraço.',
    bad: 'A lanterna ganhou suporte na parede. O elenco admite que ela ajuda a ler.'
  },
  {
    id: 'fita',
    title: 'Quem viu a fita?',
    recap: 'sumiu a gravação da goleada sofrida pelo [clube].',
    summary: 'a gravação da goleada sofrida pelo [clube] virou receita de bolo.',
    chapters: [
      'Sumiu a gravação da goleada que o [clube] sofreu. O treinador ia mostrar ao elenco. Vinte e dois jogadores dizem que não viram, e do jogo falam a mesma coisa.',
      'A fita apareceu na sacola do lateral, regravada com uma receita de bolo de fubá. O elenco assistiu duas vezes.'
    ],
    stake: 'Se o time perder de novo, ninguém come.',
    good: 'O bolo cresceu, e a pontuação também. O treinador pediu a fita emprestada.',
    bad: 'O bolo solou. O treinador reconheceu ali o segundo tempo inteiro.'
  },
  {
    id: 'bar',
    title: 'Visto no bar',
    summary: 'o lateral do [clube] foi visto num bar de madrugada, pedindo informação.',
    chapters: [
      'O lateral do [clube] foi visto num bar às 3h da véspera do jogo. Ele diz que entrou para pedir informação.',
      'O dono do bar confirma: ele pediu informação sobre a porção, a cerveja e o karaokê.'
    ],
    stake: 'Se o time vencer, ninguém viu nada.',
    good: 'O bar pôs a foto dele na parede. A comissão técnica pediu uma mesa para doze.',
    bad: 'O bar soltou uma nota de repúdio: aqui, ele rende mais.'
  },
  {
    id: 'atalho',
    title: 'O atalho do motorista',
    summary: 'o motorista do [clube] pegou um atalho e levou o time a um casamento.',
    chapters: [
      'O motorista do [clube] garante que conhece um atalho para o próximo jogo fora. A última vez que usou, o time chegou a um casamento.',
      'Os noivos mandaram as fotos. O zagueiro aparece em todas, e o volante pegou o buquê.'
    ],
    stake: 'Ele vai usar o atalho de novo.',
    good: 'O atalho funcionou, e o [placar] também. Os noivos pediram o motorista para padrinho.',
    bad: 'O ônibus chegou na hora. O time, só no segundo tempo.'
  },
  {
    id: 'grupo',
    title: 'O capitão saiu do grupo',
    summary: 'o capitão do [clube] saiu do grupo de mensagens do elenco.',
    chapters: [
      'O capitão do [clube] saiu do grupo de mensagens do elenco. A última mensagem era dele: "kkk".',
      'Criaram um grupo novo para falar da saída dele. Ele foi adicionado por engano e leu tudo.'
    ],
    stake: 'Ele volta se o time vencer.',
    good: 'Ele voltou depois do [placar], com uma figurinha. O elenco discute há dois dias o que ela quis dizer.',
    bad: 'Saíram mais nove. O grupo agora é do roupeiro, que posta fotos de meia.'
  },
  {
    id: 'empate',
    title: 'Tudo empatado',
    summary: 'o [clube] só empata, até no almoço.',
    chapters: [
      'O [clube] só empata. O treinador pediu opinião ao auxiliar, e a votação terminou um a um.',
      'No treino, dois toques: um para cada lado. O almoço foi meio a meio, e a conta também.'
    ],
    stake: 'O próximo jogo tem três resultados possíveis. O elenco só lembra de um.',
    good: 'Acabou a série: [placar]. Metade do vestiário gostou, metade não.',
    bad: 'Outro empate. O placar do estádio pediu para mostrar só um número.'
  },
  {
    id: 'dieta',
    title: 'A dieta do elenco',
    recap: 'o nutricionista do [clube] cortou a feijoada de sábado.',
    summary: 'o nutricionista do [clube] trocou a feijoada por uma folha.',
    chapters: [
      'O nutricionista do [clube] cortou a feijoada de sábado. O elenco pediu o direito de resposta.',
      'Entrou no cardápio uma folha. O ponta perguntou se era para comer ou para assinar.'
    ],
    stake: 'Se vencer, a dieta fica.',
    good: 'A folha venceu por [placar]. O elenco comemorou em silêncio, com fome.',
    bad: 'A feijoada voltou, e o nutricionista repetiu o prato.'
  },
  {
    id: 'drone',
    title: 'O espião do treino',
    recap: 'um drone sobrevoou o treino do [clube], e as instruções agora são ao contrário.',
    summary: 'com medo de um drone, o [clube] treinou tudo ao contrário.',
    chapters: [
      'Um drone sobrevoou o treino secreto do [clube]. O treinador suspeita de espionagem e passou a dar instruções ao contrário.',
      'O drone era entrega de pizza para o goleiro. As instruções ao contrário já tinham sido decoradas.'
    ],
    stake: 'Agora é ver para que lado o time vai atacar.',
    good: 'Ao contrário deu certo: [placar]. O treinador pediu outra pizza, para manter o método.',
    bad: 'O time entendeu direito o que era para entender ao contrário. A pizza chegou fria.'
  },
  {
    id: 'retrato',
    title: 'O retrato do rival',
    summary: 'o [clube] pôs a foto do [rival] no vestiário para o reencontro.',
    chapters: [
      'O treinador do [clube] colou no vestiário a foto do [rival], que venceu no turno. É para dar raiva. O meia achou a foto bonita.',
      'O elenco votou e trocou a moldura. O treinador insiste que a raiva era o objetivo.'
    ],
    stake: 'O reencontro é no próximo jogo.',
    good: '[placar] no reencontro. A foto foi devolvida pelo correio, autografada por todos.',
    bad: 'A foto continua na parede. O [rival] pediu uma cópia maior.'
  }
];
