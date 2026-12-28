/* ==========================================================================
   TEXTOS DA BOCA DO TÚNEL, PÁGINA 4 DO "JOGADA!" (Sprint 15.3 — v1.18.0)
   Módulo puro: só textos, revisados pelo Valter. O jogo preenche [clube], [rival],
   [placar], [gols] e [faltam]. Quem escolhe o texto da vez é js/gazette-tunnel.js.
   ========================================================================== */

/**
 * Entrevistas. `when` é a situação que precisa ter acontecido (SITUATIONS, em js/gazette-tunnel.js)
 * ou 'any'; `art`, o retrato; `talk`, as perguntas com as respostas.
 */
export const INTERVIEWS = [
  { id: 'quejogo', when: 'blowout', art: 'keeper', title: 'Que jogo?', who: 'o goleiro do [clube]', talk: [
    ['O que aconteceu hoje?', 'Hoje quando?'],
    ['No jogo.', 'Que jogo?'],
    ['Contra o [rival]. [placar].', 'Não acompanhei.'],
    ['O senhor era o goleiro.', 'Então. Passei a tarde de costas, buscando bola.']] },
  { id: 'barreira', when: 'blowout', art: 'player', title: 'A barreira abriu para ventilar', who: 'o zagueiro do [clube]', talk: [
    ['O que houve com a defesa?', 'Defesa é uma palavra forte.'],
    ['E a barreira, por que abriu?', 'Estava calor.'],
    ['O treinador falou alguma coisa no intervalo?', 'Falou. Pediu para a gente se apresentar uns aos outros.']] },
  { id: 'placar', when: 'blowout', art: 'staff', title: 'Acabaram as plaquinhas', who: 'o operador do placar', talk: [
    ['O placar demorou a mudar. Foi defeito?', 'Foi fila.'],
    ['Fila de quê?', 'De gol. Eu pendurava um e já vinha outro.'],
    ['O senhor já tinha visto isso?', 'Já, mas com ajudante.']] },
  { id: 'zero', when: 'scoreless', art: 'player', title: 'Zero também é número', who: 'o atacante do [clube]', talk: [
    ['Faltou o gol?', 'Faltou. O resto a gente trouxe.'],
    ['O que é o resto?', 'Chuteira, caneleira, vontade.'],
    ['E a pontaria?', 'Essa ficou no hotel. Já ligamos para lá.']] },
  { id: 'gandula', when: 'scoreless', art: 'staff', title: 'Tive uma tarde tranquila', who: 'o gandula', talk: [
    ['Como foi trabalhar neste 0 a 0?', 'Atrás do gol, corrido. Dentro, nada consta.'],
    ['Quantas bolas o senhor buscou?', 'Vinte e três. Duas na padaria.'],
    ['Na padaria?', 'A segunda eu demorei um pouco. O pão estava saindo.']] },
  { id: 'plano', when: 'upsetWin', art: 'staff', title: 'O plano era outro', who: 'o treinador do [clube]', talk: [
    ['O senhor esperava vencer o [rival]?', 'Claro. Desde os 47 do segundo tempo.'],
    ['Qual foi o segredo?', 'Segurar o empate.'],
    ['Mas o time venceu.', 'Pois é. Desobedeceram.']] },
  { id: 'jogoajogo', when: 'clearLeader', art: 'player', title: 'É jogo a jogo', who: 'o capitão do [clube]', talk: [
    ['Já dá para falar em título?', 'É jogo a jogo.'],
    ['Faltam quantos?', '[faltam].'],
    ['O senhor contou.', 'Contei por educação.']] },
  { id: 'calculadora', when: 'lastRounds', art: 'fan', title: 'A calculadora é do meu filho', who: 'um torcedor do [clube]', talk: [
    ['O senhor está fazendo conta?', 'Estou. A gente só depende da gente.'],
    ['Isso é bom?', 'Aí é que está o problema.'],
    ['E o que diz a calculadora?', 'Pediu para falar com um adulto.']] },
  { id: 'sacada', when: 'leaderFans', art: 'woman', title: 'Já escolhi a sacada', who: 'uma torcedora do [clube]', talk: [
    ['A senhora já está comemorando?', 'Imagina. Dá azar.'],
    ['E essa faixa na janela?', 'É cortina.'],
    ['Está escrito "campeão".', 'Veio assim da loja.']] },
  { id: 'mala', when: 'spoiler', art: 'player', title: 'Chegou uma mala', who: 'o volante do [clube]', talk: [
    ['Falam em mala branca na concentração.', 'Chegou.'],
    ['Chegou?', 'É do roupeiro. Comprou na promoção.'],
    ['E o que tinha dentro?', 'Meia. Quarenta, todas do pé esquerdo.']] },
  { id: 'ferias', when: 'seasonOver', art: 'player', title: 'Agora eu ligo para casa', who: 'o lateral do [clube]', talk: [
    ['Acabou o campeonato. E agora?', 'Agora férias.'],
    ['Vai para onde?', 'Para casa. Quero ver se ainda moro lá.'],
    ['E o futebol?', 'Só pela televisão. Desligada.']] },
  { id: 'favorito', when: 'upsetLoss', art: 'player', title: 'Eles vieram jogar', who: 'o atacante do [clube]', talk: [
    ['O time entrou com salto alto?', 'Não. O roupeiro só trabalha com chuteira.'],
    ['O [rival] surpreendeu?', 'Surpreendeu. Eles vieram jogar.'],
    ['E vocês?', 'Nós viemos também. Isso ninguém pode tirar da gente.']] },
  { id: 'bandeirinha', when: 'goalFeast', art: 'staff', title: 'Fui de sapato novo', who: 'o bandeirinha', talk: [
    ['Como foi trabalhar num jogo com [gols] gols?', 'Fiz meia maratona.'],
    ['O senhor se arrepende de algum lance?', 'De ter ido de sapato novo.'],
    ['E o impedimento no terceiro gol?', 'Qual terceiro? Foram uns dois terceiros.']] },
  { id: 'valetudo', when: 'eve', art: 'player', title: 'Vale tudo?', who: 'o zagueiro do [clube]', talk: [
    ['No próximo jogo vale tudo?', 'Vale.'],
    ['Tudo mesmo?', 'Tudo, não. Mordida o juiz já avisou que não.'],
    ['E carrinho?', 'Depende do carrinho.'],
    ['E puxão de camisa?', 'Na minha, não. É emprestada.']] },
  { id: 'batedor', when: 'shootoutLoss', art: 'player', title: 'Escolhi o canto da arquibancada', who: 'um batedor do [clube]', talk: [
    ['O senhor tinha escolhido o canto?', 'Tinha. O esquerdo.'],
    ['E a bola foi para onde?', 'Para a esquerda também. Só que mais longe.'],
    ['O que passou pela sua cabeça?', 'A bola não foi. Essa passou bem mais alto.']] },
  { id: 'pegador', when: 'shootoutWin', art: 'keeper', title: 'Pulei para o lado que tinha', who: 'o goleiro do [clube]', talk: [
    ['O senhor estudou os batedores?', 'Estudei a noite toda.'],
    ['E ajudou?', 'Dormi no lance do segundo pênalti.'],
    ['Mas o time passou.', 'Caí na hora certa.']] },
  { id: 'chefe', when: 'cupUpset', art: 'player', title: 'Vou ter que explicar ao chefe', who: 'o capitão do [clube]', talk: [
    ['O [clube] fez história hoje?', 'Fez. Geografia também: já tem gente procurando a cidade no mapa.'],
    ['Vocês acreditavam?', 'Eu nem pedi folga no outro emprego para a próxima fase.'],
    ['E agora?', 'Agora vou ter que explicar ao chefe. Ele torce para o [rival].']] },
  { id: 'supercopa', when: 'supercup', art: 'player', title: 'Agora tem o que lustrar', who: 'o capitão do [clube]', talk: [
    ['Terminar o ano com taça muda alguma coisa?', 'Muda. Agora tem o que lustrar nas férias.'],
    ['O time ainda tem perna para mais um jogo?', 'Tem perna. Falta quem levante.'],
    ['E a taça, quem leva?', 'Quem tiver porta-malas.']] },
  { id: 'revanche', when: 'revenge', art: 'player', title: 'Zoaram nóis', who: 'o meia do [clube]', talk: [
    ['Teve clima de revanche?', 'No último jogo zoaram nóis.'],
    ['Zoaram como?', 'Fizeram [gols] e ainda elogiaram o nosso gramado.'],
    ['Mas isso é educação.', 'Foi o jeito que elogiaram.']] },
  { id: 'salgrosso', when: 'slump', art: 'woman', title: 'Já tentamos sal grosso', who: 'a cozinheira do [clube]', talk: [
    ['O que falta para vencer?', 'Gol, meu filho.'],
    ['E a senhora tem ajudado?', 'Pus sal grosso na porta do vestiário.'],
    ['Funcionou?', 'O roupeiro escorregou. Está sem vencer também.']] },
  // Fala de salário e diretoria: fica fora do Só Futebol
  { id: 'salario', when: 'slump', isCareerOnly: true, art: 'player', title: 'Está em dia, só não disseram qual', who: 'o volante do [clube]', talk: [
    ['O salário está em dia?', 'Está em dia. Só não disseram qual.'],
    ['E os treinos?', 'A diretoria finge que paga, e a gente finge que treina. O ambiente é muito profissional.'],
    ['E hoje, fingiram que jogaram?', 'Hoje, não. Hoje foi sincero.']] },
  { id: 'motorista', when: 'myAwayWin', art: 'staff', title: 'Eu dirijo, eles que defendam', who: 'o motorista do ônibus do [clube]', talk: [
    ['A volta para casa foi animada?', 'Foi. Cantaram a viagem toda.'],
    ['E o senhor gostou?', 'Gostei até a terceira hora. Eles só sabem uma música.'],
    ['Prefere quando perdem?', 'Não posso responder. Mas eu chego menos surdo.']] },
  { id: 'aos40', when: 'myHomeWin', art: 'woman', title: 'Cheguei aos 40', who: 'a torcedora do [clube]', talk: [
    ['O que a senhora achou do jogo?', 'Achei ótimo. Cheguei aos 40 do segundo tempo.'],
    ['Por que tão tarde?', 'Toda vez que chego antes, a gente perde.'],
    ['E paga o ingresso inteiro?', 'Pago. É investimento.']] },
  { id: 'nuncamais', when: 'myLoss', art: 'fan', title: 'Nunca mais volto. Que horas é o próximo?', who: 'o torcedor do [clube]', talk: [
    ['O que o senhor achou da derrota?', 'Para mim, acabou. Nunca mais vejo esse time.'],
    ['É uma decisão definitiva?', 'Definitiva.'],
    ['E esse radinho?', 'É para saber quando joga de novo. Aí eu não vejo com mais certeza.']] },
  { id: 'umponto', when: 'myDraw', art: 'staff', title: 'Um ponto é um ponto', who: 'o auxiliar técnico do [clube]', talk: [
    ['O empate foi bom?', 'Um ponto é um ponto.'],
    ['E dois pontos?', 'Dois pontos: vem uma explicação.'],
    ['E qual é a explicação?', 'Ponto final.']] },
  { id: 'roupeiro', when: 'any', art: 'staff', title: 'A camisa 10 encolheu', who: 'o roupeiro', talk: [
    ['Qual é a parte mais difícil do trabalho?', 'Desvirar meia.'],
    ['Só isso?', 'São vinte e dois pares. Faça a conta e me abrace.'],
    ['E a camisa 10?', 'Encolheu. Falei que foi ele que cresceu, e ele ficou feliz.']] },
  { id: 'gramado', when: 'any', art: 'staff', title: 'O gramado está ótimo, evitem pisar', who: 'o cuidador do gramado', talk: [
    ['Como está o campo para o próximo jogo?', 'Lindo. Pena o jogo.'],
    ['O senhor não gosta de futebol?', 'Gosto. Só acho que podiam jogar em outro lugar.'],
    ['E o que o senhor faz durante a partida?', 'Olho para o chão e sofro.']] },
  { id: 'mascote', when: 'any', art: 'mascot', title: 'Dentro da fantasia faz 48 graus', who: 'o mascote', talk: [
    ['Como é ser o mascote?', 'Quente.'],
    ['O senhor sempre anda animado.', 'Aquilo é falta de ar.'],
    ['E as crianças?', 'Carinhosas. Uma me mordeu, mas disse que me ama.']] },
  { id: 'reserva', when: 'any', fromEdition: 8, art: 'player', title: 'Aqueci o ano inteiro', who: 'um jogador do banco', talk: [
    ['O senhor está pronto para entrar?', 'Estou aquecido desde a primeira rodada.'],
    ['E o treinador, o que diz?', '"Já, já."'],
    ['Desde quando?', 'Desde a primeira rodada.']] },
  { id: 'analista', when: 'any', art: 'staff', title: 'Tenho um gráfico para isso', who: 'o analista de desempenho', talk: [
    ['Os números explicam o futebol?', 'Explicam 83% dele.'],
    ['E os outros 17%?', 'Bola que bate na canela e entra.'],
    ['Dá para treinar isso?', 'Já pedimos canelas maiores.']] },
  { id: 'decorado', when: 'any', art: 'player', title: 'A gente respeita o adversário', who: 'o meia que decorou as respostas', talk: [
    ['O que esperar do próximo jogo?', 'Vai ser um jogo difícil, a gente respeita o adversário.'],
    ['E o que o senhor almoçou?', 'Um arroz difícil, mas a gente respeitou o feijão.'],
    ['O senhor está me ouvindo?', 'O grupo está fechado.']] },
  { id: 'arremesso', when: 'any', art: 'player', title: 'Arremesso com sotaque', who: 'o lateral que cobra o lateral', talk: [
    ['O senhor treina cobrança de lateral?', 'Todo dia. Treino até em casa.'],
    ['Com bola?', 'Com travesseiro. O sofá devolve bem.'],
    ['E no jogo?', 'No jogo falta sofá.']] },
  { id: 'narrador', when: 'any', art: 'player', title: 'Eu mesmo narro', who: 'um centroavante', talk: [
    ['É verdade que o senhor narra os próprios lances?', 'Baixinho.'],
    ['E narra os gols perdidos?', 'Nesses eu chamo o comercial.'],
    ['O zagueiro não estranha?', 'Um deles pediu replay.']] },
  { id: 'preparador', when: 'any', art: 'staff', title: 'O preparo físico está em dia', who: 'o preparador físico', talk: [
    ['O time está correndo mais?', 'Muito mais. Ontem o almoço atrasou, e eles chegaram antes dele.'],
    ['E em campo?', 'Em campo depende. Tem que saber o que vai ser servido.'],
    ['Qual é o próximo passo?', 'Pôr uma panela em cada área.']] }
];

/** Cartas do leitor: [carta, quem assina, resposta da redação]. */
export const LETTERS = [
  ['Moro atrás do gol. Já devolvi 31 bolas nesta temporada. Conta como assistência?', 'Vizinha do estádio', 'não conta, mas abrimos uma estatística só para a senhora.'],
  ['Meu marido diz que entende de impedimento. Como confirmo?', 'Leitora desconfiada', 'peça que ele explique sem usar o saleiro.'],
  ['Meu radinho grita gol antes da televisão. Troco de rádio ou de televisão?', 'Torcedor adiantado', 'troque de vizinho, que ele também já sabe.'],
  ['Dei ao meu cachorro o nome do nosso camisa 9. Agora ele não vem quando chamo.', 'Dono do cachorro', 'os dois são parecidos também na marcação.'],
  ['Posso usar a mesma cueca da sorte o campeonato todo?', 'Supersticioso', 'pode. Sente-se longe e boa sorte a todos.'],
  ['O que é volante moderno?', 'Avô curioso', 'é o volante antigo com corte de cabelo novo.'],
  ['Vi o jogo do lugar mais barato e não enxerguei nada. Posso opinar?', 'Sócio da última fila', 'pode. Aqui na redação funciona assim há anos.'],
  ['Meu filho quer ser juiz. Onde foi que errei?', 'Pai preocupado', 'o senhor não errou. O bandeirinha é que levantou.'],
  ['Quanto dura um ‘já, já’ de treinador?', 'Reserva que não quis se identificar', 'entre duas rodadas e uma carreira.'],
  ['O pipoqueiro do estádio comenta melhor que a televisão.', 'Leitor da arquibancada', 'concordamos. E ele ainda entrega pipoca.'],
  ['Escrevi uma escalação no guardanapo e o garçom levou.', 'Técnico de mesa', 'o time jogou com ela no domingo. O senhor não vai querer saber o placar.'],
  ['É verdade que ex-jogador vira comentarista?', 'Estudante', 'é. E comentarista vira ex-comentarista quando faz previsão.'],
  ['Minha sogra foi ao estádio e o time venceu. Sou obrigado a levar de novo?', 'Genro dividido', 'pelo regulamento, é. E no banco da frente.'],
  ['Por que o goleiro bebe água o tempo todo?', 'Criança de 8 anos', 'porque a garrafinha é a única que não chuta nele.'],
  ['Fiz promessa de subir a escadaria se o time ganhasse. Ganhou. São 300 degraus.', 'Devoto cansado', 'suba em ida e volta. Vale o gol fora.'],
  ['O jornal errou o meu palpite.', 'Leitor confiante', 'o palpite era do senhor. Nós só publicamos o placar.'],
  ['Meu time joga melhor quando não assisto. O que faço?', 'Torcedor exemplar', 'em nome da torcida, obrigado pelo sacrifício.'],
  ['Comprei um apito. Desde então ninguém me convida para a pelada.', 'Isolado do bairro', 'é a solidão da arbitragem. Procure um bandeirinha.'],
  ['Quem inventou o ‘vamos levantar a cabeça’?', 'Leitora do interior', 'alguém que estava procurando uma lente de contato.'],
  ['Posso cobrar escanteio curto na vida?', 'Leitor filosófico', 'pode, mas todo mundo vai reclamar que devia ter cruzado.'],
  ['Meu chefe pediu para eu vestir a camisa. Vesti a do meu time.', 'Funcionário dedicado', 'o senhor entendeu certo. Quem errou foi o chefe.'],
  ['Assisto ao jogo sem som, e parece que jogam melhor.', 'Leitor do silêncio', 'experimente também sem imagem.'],
  ['O zagueiro do meu time dá chutão para onde o nariz aponta.', 'Sócia atenta', 'é saída de bola orientada. O nariz é que precisa treinar.'],
  ['Guardo todas as edições do Jogada!.', 'Colecionador', 'ficamos emocionados. A peixaria também guarda.']
];

export const CORRECTIONS = [
  'Dissemos que o gramado estava uma pintura. Estava pintado.',
  'Publicamos que o volante corre 12 quilômetros por jogo. Nove deles são até o juiz.',
  'O "toque refinado" do zagueiro foi, na verdade, canela.',
  'Chamamos de "chute colocado" um cruzamento. O autor pediu para não corrigir.',
  'A foto do treino secreto saiu com a legenda "treino secreto". Lamentamos.',
  'Informamos que o time treinou finalização. As traves confirmam; o gol, não.',
  'O treinador não disse que "o grupo está unido". Disse que "o grupo está no Unido", um restaurante.',
  'Escrevemos que o estádio "tremeu". Era o caminhão do gás.',
  'O gol aos 47 foi aos 48. O juiz também se confundiu.',
  'A nota 7 do goleiro era a camisa do ponta.',
  'Anunciamos chuva para o domingo. Pedimos desculpas a quem foi de galocha.',
  'O "reforço de peso" do elenco era o novo cozinheiro.',
  'O lateral não "subiu bem". Ele subiu e estamos aguardando a volta.',
  'Onde se leu "esquema ousado", leia-se "faltou um zagueiro".',
  'A torcida não cantou o jogo todo. Parou para comer pastel.',
  'O bandeirinha citado como "estátua" procurou a redação. Ele se move, sim.',
  'A palavra cruzada da semana passada não tinha solução. O jogo ao lado também não.',
  'O camisa 8 não "sumiu em campo". Foi localizado no círculo central, onde estava desde o início.',
  'Dissemos que o técnico "mexeu bem". Era no café.',
  'A tabela do bolão saiu certa. Foi um erro, e já tomamos providências.',
  'O mascote não desmaiou de emoção. Foi o calor.',
  'Publicamos que "a bola pune". A bola procurou a redação e nega.',
  'O jogador fotografado no aquecimento era o vendedor de amendoim. Está em ótima forma.',
  'Na edição passada, não houve erro. Pedimos desculpas pela falha.'
];

/** Classificados: [chamada, texto]. */
export const CLASSIFIEDS = [
  ['PROCURA-SE', 'lateral-direito, visto pela última vez no ataque, aos 12 minutos.'],
  ['VENDO', 'apito seminovo. Só apitou para o time da casa.'],
  ['ALUGO', 'varanda com vista para meio campo. O outro meio é do vizinho.'],
  ['TROCO', 'ponta veloz por ponta que olhe para a área.'],
  ['PERDEU-SE', 'a marcação, na altura da segunda trave. Gratifica-se.'],
  ['COMPRO', 'centímetros. Tratar com a barreira.'],
  ['VENDO', 'prancheta usada. Acompanha seta que ninguém seguiu.'],
  ['CONTRATA-SE', 'gandula com noção de tempo. Muita, se estivermos perdendo.'],
  ['DOA-SE', 'chuteira esquerda. A direita ainda faz gol.'],
  ['AULAS', 'de cai-cai com professor experiente. Colchonete por conta do aluno.'],
  ['ACHADO', 'cartão amarelo no bolso de paletó. O dono pode retirar sem reclamar.'],
  ['FAÇO', 'contas de rebaixamento. Trago a calculadora e o lenço.'],
  ['VENDO', 'ingresso para o jogo de ontem. Preço a combinar.'],
  ['PROCURO', 'companhia para ver a Série D. Falo pouco e levo o amendoim.'],
  ['CONSERTO', 'redes. Atendo goleiros em domicílio.'],
  ['TROCO', 'corneta por tampão de ouvido. Assinado: vizinho da corneta.'],
  ['ALUGA-SE', 'banco de reservas. Pouco uso, segundo os reservas.'],
  ['VENDO', 'bola murcha. Ideal para quem chuta por cima.'],
  ['PERDI', 'a cabeça aos 30 do segundo tempo. Quem achar, favor entregar no vestiário.'],
  ['OFEREÇO-ME', 'para bater lateral. Tenho os dois braços e disposição.'],
  ['PRECISA-SE', 'de meia que pense. Pode ser devagar.'],
  ['VENDO', 'bandeira gigante. Motivo: a sala é pequena.'],
  ['TREINADOR', 'com três esquemas aceita proposta. O quarto é surpresa, inclusive para ele.'],
  ['PROCURA-SE', 'quem gritou "chuta!". O zagueiro quer conversar.']
];

/** Horóscopo do boleiro: [posição, previsão]. As 12 posições passam uma vez antes de repetir. */
export const HOROSCOPES = [
  ['Goleiro', 'Dia bom para ficar em casa. Se sair, saia decidido.'],
  ['Lateral', 'Você irá longe. A volta é que preocupa.'],
  ['Zagueiro', 'Afaste os problemas. De preferência, para a arquibancada.'],
  ['Volante', 'Dia de proteger quem está atrás. Ninguém vai agradecer.'],
  ['Meia', 'Uma boa ideia vem aí. O centroavante não vai entender.'],
  ['Ponta', 'Corra atrás dos sonhos, mas pare antes da linha de fundo.'],
  ['Centroavante', 'A oportunidade baterá na porta. Bata de primeira.'],
  ['Reserva', 'Grandes mudanças se aproximam. Vão ser do lateral.'],
  ['Treinador', 'Favorável a mudanças. Se não mudar, mudam você.'],
  ['Juiz', 'Você será lembrado hoje. Sua mãe também.'],
  ['Bandeirinha', 'Levante a mão só quando tiver certeza. Ou quando gritarem.'],
  ['Torcedor', 'O amor está no ar. O gol também, mas passou por cima.'],
  ['Goleiro', 'Alguém vai jogar algo na sua direção. Use as mãos.'],
  ['Lateral', 'Um cruzamento mudará seu caminho. Olhe para os dois lados.'],
  ['Zagueiro', 'Evite sair jogando com pessoas que você mal conhece.'],
  ['Volante', 'O amarelo é a sua cor da semana. Tente não repetir.'],
  ['Meia', 'Os astros pedem calma. A torcida pede o contrário.'],
  ['Ponta', 'Semana de dribles. A conta de luz não cai no seu.'],
  ['Centroavante', 'Sua sorte está dentro da área. Pare de voltar para buscar.'],
  ['Reserva', 'Sua hora vai chegar. Mantenha o colete limpo.'],
  ['Treinador', 'Não confie em quem elogia o seu trabalho no meio da semana.'],
  ['Juiz', 'Dia de decisões difíceis. As fáceis você também vai errar.'],
  ['Bandeirinha', 'Mantenha-se na linha. É o seu emprego.'],
  ['Torcedor', 'Evite calcular. Os números não estão prontos para conversar.']
];
