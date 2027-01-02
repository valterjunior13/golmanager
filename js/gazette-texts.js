/* ==========================================================================
   TEXTOS DO JORNAL "JOGADA!" (Sprint 15.2 — v1.17.0)
   Módulo puro: sem DOM, sem estado e sem sorteio. Quem chama escolhe a versão com pickInTurn,
   que segue a fila e só repete um texto depois de passar por todos os outros.
   ========================================================================== */

/** O texto da vez: a lista roda conforme o número recebido (edição, jogos parecidos no ano...). */
export function pickInTurn(list, turn) {
  return list[turn % list.length];
}

export const countOf = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const countPoints = n => countOf(n, 'ponto', 'pontos');

const GOAL_WORDS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete'];
export const goalWord = goals => GOAL_WORDS[goals] ?? String(goals);
const capitalize = text => text[0].toUpperCase() + text.slice(1);

/* ---------- MANCHETES DA CAPA: [título, linha fina] ---------- */

/** Goleada na liga. `win` e `lose` são os nomes; `score`, "4 a 0". */
export const BLOWOUT_HEADLINES = [
  ({ win, lose, goals }) => [`${win} faz ${goalWord(goals)} e derruba o ${lose}`, `O goleiro do ${lose} buscou tanta bola no fundo da rede que pediu adicional por distância.`],
  ({ win, lose, goals }) => [`${win} marca ${goalWord(goals)} e leva a bola de lembrança`, `O ${lose} pediu a bola de volta. Ouviu que ela já estava gasta.`],
  ({ win, lose, goals }) => [`${lose} leva ${goalWord(goals)} do ${win} e pede a conta`, 'O garçom trouxe os gols e cobrou os dez por cento.'],
  ({ win, lose, score }) => [`Chove gol: ${win} faz ${score} no ${lose}`, 'O placar do estádio trabalhou mais que a zaga.'],
  ({ win, lose, score }) => [`${win} não tira o pé e faz ${score} no ${lose}`, 'O gandula já esperava a bola no meio-campo, para adiantar o serviço.'],
  ({ win, lose, score }) => [`${win} vence por ${score}, e o ${lose} procura a zaga`, 'Quem tiver notícia dos zagueiros pode ligar para a redação.'],
  ({ win, lose, score }) => [`Tarde longa para o ${lose}: ${score} para o ${win}`, 'O time pediu desconto no lugar de acréscimo. O juiz consultou a regra e não achou.'],
  ({ win, lose, goals }) => [`${win} passeia e marca ${goalWord(goals)} no ${lose}`, 'Teve olé, teve toque de calcanhar e teve zagueiro perguntando quanto faltava.'],
  ({ win, lose, goals }) => [`${capitalize(goalWord(goals))} gols do ${win}, nenhuma explicação do ${lose}`, 'A entrevista coletiva durou menos que a defesa.'],
  ({ win, lose, score }) => [`${win} abre a porteira do ${lose}: ${score}`, 'A porteira foi vista pela última vez na altura da intermediária.'],
  ({ win, lose, score }) => [`${win} atropela o ${lose} e faz ${score}`, 'A placa foi anotada por três testemunhas e um bandeirinha.']
];

/** Clássico do clube do jogador. No empate, `win` é o mandante. */
export const DERBY_HEADLINES = [
  ({ win, lose, score }) => [`O clássico é do ${win}`, `Com ${score}, a segunda-feira do torcedor do ${lose} foi cancelada por falta de ânimo.`],
  ({ win, lose, score }) => [`${win} vence o ${lose} e fica com a cidade por uma semana`, `O placar de ${score} já foi impresso em três tamanhos de camiseta.`],
  ({ win, lose, score }) => [`Deu ${win} no clássico: ${score}`, `No bar da esquina, o torcedor do ${lose} pediu a conta antes do café.`],
  ({ win, lose, score }) => [`${win} leva o clássico, e o ${lose} leva a fama de bom perdedor`, `A fama durou até a primeira pergunta sobre o ${score}.`],
  ({ win, lose, score }) => [`Clássico com dono: ${win} faz ${score} no ${lose}`, 'O cunhado do vencedor já confirmou presença no almoço de domingo.']
];
export const DERBY_DRAW_HEADLINES = [
  ({ win, lose, score }) => [`${win} e ${lose} empatam o clássico e a discussão`, `Foi ${score}. As duas torcidas saíram com razão, segundo elas.`],
  ({ win, lose, score }) => [`Clássico sem dono: ${win} e ${lose} ficam no ${score}`, 'O troféu imaginário será guardado pela redação até o próximo.'],
  ({ win, lose, score }) => [`Nem ${win}, nem ${lose}: clássico acaba em ${score}`, 'O juiz foi o único a ir embora sem ninguém para cumprimentar.']
];

/** Zebra na liga. */
export const UPSET_HEADLINES = [
  ({ win, lose, score }) => [`${win} contraria o palpite e vence o ${lose}`, `O bolão da firma ficou sem ganhador: o ${score} não estava em nenhuma cartela.`],
  ({ win, lose, score }) => [`${win} derruba o favorito ${lose}`, `O favoritismo durou até a bola rolar. O placar foi de ${score}.`],
  ({ win, lose, score }) => [`Deu ${win}: o ${lose} cai por ${score}`, 'A zebra foi vista saindo do estádio pela porta da frente.'],
  ({ win, lose, score }) => [`O ${lose} era favorito, mas o ${win} não leu o jornal`, `Nós lemos, e também erramos: ${score}.`],
  ({ win, lose, score }) => [`${win} apronta com o ${lose}: ${score}`, 'Os comentaristas explicaram depois o que ninguém disse antes.'],
  ({ win, lose, score }) => [`${win} vence o ${lose} e rasga a cartela`, `O ${score} deixou a calculadora sem serviço até segunda-feira.`],
  ({ win, lose, league }) => [`Zebra na ${league}: ${win} passa pelo ${lose}`, 'Ela entrou sem ingresso e saiu com três pontos.']
];

/** Zebra na Copa. `score` já traz os pênaltis, quando houve. */
export const CUP_UPSET_HEADLINES = [
  ({ win, lose, winDiv, loseDiv, score }) => [`${win} apronta e tira o ${lose} da Copa`, `O time da ${winDiv} passou com ${score}. O ${lose}, da ${loseDiv}, já tinha reservado o hotel da fase seguinte.`],
  ({ win, lose, winDiv, score }) => [`Adeus, ${lose}: quem segue na Copa é o ${win}`, `O time da ${winDiv} fez ${score} e pediu desculpas só pelo barulho.`],
  ({ win, lose, winDiv, score }) => [`${lose} cai na Copa diante do ${win}`, `O placar de ${score} foi parar na parede do vestiário do clube da ${winDiv}.`],
  ({ win, lose, winDiv, score }) => [`${win} elimina o ${lose} e pede mais Copa`, `O time da ${winDiv} jogou como quem tem ônibus para pegar: ${score}.`],
  ({ win, lose, winDiv, score }) => [`Tem zebra na Copa: ${win} elimina o ${lose}`, `Ela veio da ${winDiv}, assistiu ao ${score} e voltou de carona com a torcida.`]
];

/** Rodada comum da Copa: a maior vitória da fase. */
export const CUP_WIN_HEADLINES = [
  ({ win, lose, score }) => [`${win} passa pelo ${lose} e segue na Copa`, `Com ${score}, o time carimbou a vaga. O carimbo ficou meio torto, mas vale.`],
  ({ win, lose, score }) => [`${win} elimina o ${lose} por ${score}`, 'O ônibus do visitante da vez já estava com o motor ligado.'],
  ({ win, lose, score }) => [`A Copa continua para o ${win} e acaba para o ${lose}`, `O placar de ${score} resolveu a conversa.`]
];

/** Topo da Série A com até 2 pontos de diferença. `gapText` compara os pontos dos dois. */
export const TIGHT_LEAD_HEADLINES = [
  ({ first, second, gapText }) => [`${first} lidera a Série A com o ${second} no retrovisor`, `${gapText}. O retrovisor avisa que os objetos estão mais perto do que parecem.`],
  ({ first, second, gapText }) => [`Briga boa na Série A: ${first} na frente, ${second} na cola`, `${gapText}. A cola é da boa.`],
  ({ first, second, gapText }) => [`${second} aperta, e o ${first} não larga a ponta`, `${gapText}. A ponta já reclamou do puxão.`],
  ({ first, second, gapText }) => [`${first} dorme líder, com um olho aberto no ${second}`, `${gapText}. O outro olho está na tabela.`],
  ({ first, second, gapText }) => [`${first} segue na ponta, e o ${second} segue o ${first}`, `${gapText}. A distância cabe em uma rodada.`]
];

/** Topo da Série A com 3 pontos ou mais de diferença. */
export const CLEAR_LEAD_HEADLINES = [
  ({ first, second, gap }) => [`${first} lidera a Série A com ${gap} pontos de folga`, `O ${second} vem atrás e pede que esperem por ele na próxima esquina.`],
  ({ first, second, gap }) => [`${first} abre ${gap} pontos e já repara na paisagem`, `Quem vem atrás é o ${second}, que por enquanto vê principalmente poeira.`],
  ({ first, second, points, gap }) => [`${first} chega a ${points} pontos e não empresta nenhum`, `O ${second}, com ${points - gap}, perguntou com educação.`],
  ({ first, second, gap }) => [`${first} segue sozinho na frente da Série A`, `São ${gap} pontos de vantagem sobre o ${second}. O líder diz que não se sente só.`],
  ({ first, second, gap }) => [`${second} corre atrás, e o ${first} continua na frente`, `A diferença é de ${gap} pontos. O líder nega que esteja de bicicleta.`]
];

/* ---------- PÁGINA "SEU CLUBE" ---------- */

/** Matéria do jogo, por situação: título, piada que fecha o relato e a frase de quem estava lá. */
export const CLUB_REPORTS = {
  bigWin: [
    { title: 'Goleada para guardar o ingresso', joke: 'O placar do estádio pediu hora extra.', quote: 'Eu ia comemorar o último, mas ainda estava voltando do penúltimo.', by: 'O centroavante' },
    { title: 'Vitória com sobra, e a sobra foi para casa', joke: 'O técnico pediu calma aos reservas, que já estavam escolhendo a pose.', quote: 'Treinamos isso a semana toda. Menos a parte de dar certo.', by: 'O meia' },
    { title: 'Deu tudo certo, até o que não estava combinado', joke: 'O lateral acertou três cruzamentos seguidos e pediu para guardar o vídeo.', quote: 'Se eu soubesse que ia ser assim, tinha trazido minha mãe.', by: 'O volante' }
  ],
  homeWin: [
    { title: 'Três pontos que não saem de casa', joke: 'O time passou os últimos minutos chutando a bola para o bairro vizinho. O bairro devolveu todas.', quote: 'Achei ótimo. Cheguei aos 40 do segundo tempo. Quando chego antes, a gente perde.', by: 'Uma torcedora, na saída' },
    { title: 'Casa cheia de motivo', joke: 'O gandula repôs a bola com calma no fim, por orientação de ninguém.', quote: 'Foi sofrido, mas foi do jeito que a gente ensaiou sofrer.', by: 'O zagueiro' },
    { title: 'Vitória com cheiro de churrasco', joke: 'A fumaça no segundo tempo não era sinalizador. Era linguiça.', quote: 'O professor pediu entrega. Eu entreguei até a caneleira.', by: 'O volante' },
    { title: 'O dever de casa, feito em casa', joke: 'O roupeiro conferiu os três pontos antes de trancar o vestiário.', quote: 'Fiz o simples. O difícil eu deixei para quem ganha mais.', by: 'O lateral' }
  ],
  awayWin: [
    { title: 'Três pontos no bagageiro', joke: 'O ônibus voltou mais pesado, e o motorista jura que mais rápido.', quote: 'Fora de casa é bom que ninguém conhece meu apelido.', by: 'O meia' },
    { title: 'Visita que chega, vence e ainda leva marmita', joke: 'A torcida da casa saiu cedo, para pegar o trânsito vazio.', quote: 'A gente veio fechado. Fechado, mas com a janela aberta.', by: 'O zagueiro' },
    { title: 'Vitória na estrada, com parada para o lanche', joke: 'O pão de queijo do posto entrou na lista de titulares.', quote: 'Dormi a viagem toda. O gol eu fiz no embalo.', by: 'O centroavante' },
    { title: 'Longe de casa e perto do gol', joke: 'O time agradeceu a hospitalidade e não devolveu a bola.', quote: 'Hotel bom, café bom, três pontos. Só o travesseiro deixou a desejar.', by: 'O goleiro' }
  ],
  scoreless: [
    { title: 'Zero a zero, com todos os zeros no lugar', joke: 'A bola passou perto do gol uma vez, a caminho da lateral.', quote: 'Zero a zero é um placar muito injustiçado. Ninguém erra a conta.', by: 'O meia' },
    { title: 'Faltou o gol, sobrou o empate', joke: 'Os dois goleiros trocaram de camisa. Estavam limpas.', quote: 'Para sair o gol, faltou o chute. Fora isso, foi tudo ensaiado.', by: 'O centroavante' },
    { title: 'Um ponto, nenhum gol e muita conversa', joke: 'O placar do estádio ficou ligado só por educação.', quote: 'Não tomamos gol. A outra parte a gente vê na terça.', by: 'O zagueiro' }
  ],
  draw: [
    { title: 'Um ponto para cada lado e reclamação para os dois', joke: 'O juiz saiu com a sensação de ter agradado a ninguém, que é o ideal.', quote: 'Empate é igual rodízio: você sai cheio, mas fica pensando no que faltou.', by: 'O volante' },
    { title: 'Empate dividido em partes iguais', joke: 'As duas comissões técnicas disseram que mereciam vencer. As duas atas batem.', quote: 'A gente fez o nosso, eles fizeram o deles. Ficou feio reclamar.', by: 'O lateral' },
    { title: 'Ponto somado, assunto encerrado', joke: 'Teve abraço no fim, e um deles foi de verdade.', quote: 'Ponto é ponto. Eu queria três, mas não quis parecer ganancioso.', by: 'O meia' }
  ],
  homeLoss: [
    { title: 'Derrota em casa, e a visita nem lavou a louça', joke: 'A torcida aplaudiu o gandula, que não errou nenhuma.', quote: 'O gramado estava ótimo. Nós é que estávamos em cima dele.', by: 'O zagueiro' },
    { title: 'Três pontos saíram pela porta da frente', joke: 'O porteiro disse que achou estranho, mas eles estavam com crachá.', quote: 'Vou ser sincero: eu vi o jogo daqui e também não entendi.', by: 'O goleiro reserva' },
    { title: 'Em casa, mas sem achar o interruptor', joke: 'O sistema de som tocou a música da vitória por engano e pediu desculpas.', quote: 'Vim, sofri e vou voltar. Já paguei o mês.', by: 'Um sócio, na saída' }
  ],
  awayLoss: [
    { title: 'Viagem longa, volta mais longa ainda', joke: 'No ônibus, ninguém pediu para trocar a música.', quote: 'O segundo tempo foi melhor. Do segundo tempo a gente gostou mais do fim.', by: 'O volante' },
    { title: 'Voltou sem os pontos e com o carregador do hotel', joke: 'O carregador será devolvido. Os pontos, não há previsão.', quote: 'Faltou um detalhe. Na verdade, faltaram uns quatro.', by: 'O meia' },
    { title: 'Fora de casa e fora do jogo', joke: 'O time só achou o caminho quando procurou o vestiário.', quote: 'Eles jogaram em casa. A gente jogou onde deu.', by: 'O lateral' }
  ],
  bigLoss: [
    { title: 'Um jogo para apagar do celular', joke: 'A análise em vídeo foi marcada para segunda e desmarcada na mesma hora.', quote: 'Que jogo?', by: 'O goleiro' },
    { title: 'Goleada sofrida, com ênfase no sofrida', joke: 'O auxiliar anotou os erros até acabar o caderno.', quote: 'Passei a tarde de costas, buscando bola.', by: 'O goleiro' },
    { title: 'A defesa folgou, e ninguém avisou o goleiro', joke: 'O departamento médico examinou a zaga e não achou nada. Nem a zaga.', quote: 'Cada gol foi uma aula. Eu preferia ter faltado.', by: 'O zagueiro' }
  ],
  cupPass: [
    { title: 'A Copa continua, e a mala fica pronta', joke: 'O roupeiro já separou as meias da próxima fase.', quote: 'Mata-mata é bom porque não precisa fazer conta.', by: 'O centroavante' },
    { title: 'Vaga na mão e voz no fim', joke: 'O capitão falou no vestiário. Pelo menos mexeu a boca.', quote: 'Copa é assim: ou você passa ou você explica. Hoje não precisei explicar.', by: 'O volante' },
    { title: 'Classificado, carimbado e com fome', joke: 'O jantar atrasou uma hora por causa da comemoração, e ninguém achou ruim.', quote: 'A gente respeita todo mundo. Principalmente depois que passa.', by: 'O zagueiro' }
  ],
  cupOut: [
    { title: 'A Copa seguiu viagem e não esperou', joke: 'O calendário ficou mais leve. O vestiário, não.', quote: 'Agora é foco total na liga. Antes também era, mas agora é por falta de opção.', by: 'O capitão' },
    { title: 'Fim da linha na Copa', joke: 'O ônibus voltou em silêncio, inclusive o motor.', quote: 'Caímos de pé. Depois sentamos, que estava todo mundo cansado.', by: 'O meia' }
  ],
  cupTitle: [
    { title: 'A Copa é nossa, e o roupeiro já escondeu a taça', joke: 'O desfile só atrasou porque ninguém queria soltar a taça.', quote: 'Passei a vida ouvindo que Copa é detalhe. Hoje eu fui o detalhe.', by: 'O capitão' },
    { title: 'Campeão da Copa, com direito a banho de isotônico', joke: 'O técnico agradeceu o banho e pediu uma toalha.', quote: 'Vou guardar a medalha onde guardo o controle da TV: na mão.', by: 'O goleiro' }
  ],
  supercupWin: [
    { title: 'Supercampeão, com o ano fechado a chave', joke: 'A taça foi no banco da frente, de cinto.', quote: 'Vou dormir com a taça. Minha esposa já sabe.', by: 'O capitão' }
  ],
  supercupLoss: [
    { title: 'Faltou a última taça do ano', joke: 'A prateleira já estava com o lugar marcado e agora vai ganhar um vaso.', quote: 'Chegar até aqui é para poucos. Ganhar, para menos um pouco.', by: 'O capitão' }
  ]
};

/** Edição em que o clube não jogou. */
export const CLUB_REST_REPORTS = [
  { title: 'Semana de folga, com o rádio ligado', joke: 'O elenco treinou cobrança de lateral e descobriu que sabia.' },
  { title: 'Os outros jogam, e o clube assiste', joke: 'O churrasco no CT foi classificado como atividade regenerativa.' },
  { title: 'Folga na tabela e trabalho no treino', joke: 'O preparador físico comemorou sozinho.' }
];

/** Próximo adversário, pela fase dele. */
export const RIVAL_NOTES = {
  hot: [
    'Vem embalado. O nosso conselho é não ficar na frente.',
    'Está em boa fase e sabe disso. Alguém precisa contar a novidade ruim.',
    'Anda ganhando até par ou ímpar. Convém escolher ímpar.'
  ],
  cold: [
    'Uma hora essa fase acaba, e ninguém quer ser a hora.',
    'Procura uma vitória como quem procura a chave de casa: já olhou em todo lugar.',
    'Vem precisando de abraço. O regulamento permite só depois do jogo.'
  ],
  steady: [
    'Ganha umas, perde outras e nunca explica o critério.',
    'É daqueles times que ninguém escolhe no bolão e todo mundo respeita no dia.',
    'O olheiro voltou com três páginas de anotações e uma receita de bolo.'
  ]
};

/** Quadro do pé no modo Só Futebol: [título, frase]. */
export const HOME_AWAY_NOTES = {
  home: [
    ['Em casa, manda mesmo', 'Fora dela, o time ainda está se ambientando.'],
    ['Melhor anfitrião que visitante', 'O problema parece ser o ônibus.']
  ],
  away: [
    ['Melhor visitante que anfitrião', 'A torcida de casa prefere não comentar.'],
    ['A estrada faz bem', 'O motorista do ônibus já pede participação nos resultados.']
  ],
  even: [
    ['Tanto faz o endereço', 'Em casa ou fora, o rendimento é o mesmo. Só muda o travesseiro.'],
    ['O mesmo time, com ou sem vizinhos', 'O mando de campo pediu para não ser citado.']
  ]
};

/** Notícias do mercado: um título para cada vez, e duas piadas por tipo de jogador, na ordem de ATTRIBUTES. */
export const MARKET_TITLES = [
  (role, buyer, seller) => `${buyer} tira um ${role} do ${seller}.`,
  (role, buyer, seller) => `${seller} perde um ${role} para o ${buyer}.`,
  (role, buyer, seller) => `Reforço no ${buyer}: chega um ${role} do ${seller}.`
];
export const MARKET_JOKES = [
  ['Prometeu vinte gols. Não disse em quantos anos.', 'A torcida já decorou o nome; a bola, ainda não.'],
  ['Chegou avisando que canela não é documento.', 'Os atacantes da série mandaram flores.'],
  ['Corre tanto que a apresentação acabou antes de começar.', 'O GPS do clube pediu férias.'],
  ['Deu a primeira palestra ainda no estacionamento.', 'Fala pouco, mas o vestiário inteiro escuta.'],
  ['Sujou o uniforme já na foto da apresentação.', 'Deu carrinho no tapete do aeroporto.']
];
