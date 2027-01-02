/* ==========================================================================
   SISTEMA DE MANUAIS DO GOLMANAGER (MANUAL GERAL + MANUAIS CONTEXTUAIS)
   Compartilhado entre o Jogo Principal (index.html) e o Editor (tools/).
   ========================================================================== */

import { INITIAL_YEAR } from './config.js';
import { renderIcon, renderTrophyIcon } from './icons.js';

export const MANUAL_TOPICS = [
  {
    id: 'overview',
    icon: 'goal',
    shortLabel: 'Primeiros Passos',
    title: 'Primeiros Passos & Regras das Ligas',
    subtitle: 'Como funciona o universo de 80 clubes, a navegação e a evolução entre temporadas.'
  },
  {
    id: 'tactics',
    icon: 'clipboard',
    shortLabel: 'Táticas & Partida',
    title: 'Tela de Partida, Visor Pixel-Art, Táticas & Pênaltis',
    subtitle: 'Visor retrô em Canvas, 5 posturas táticas, pênaltis cobrança a cobrança e 3 emissoras.'
  },
  {
    id: 'money',
    icon: 'coin',
    shortLabel: 'Dinheiro',
    title: 'Dinheiro, Mercado & Estádio',
    subtitle: 'De onde vem o caixa, para onde ele vai e como reforçar o time.'
  },
  {
    id: 'cup',
    icon: 'trophy-cup',
    shortLabel: 'Copa & Supercopa',
    title: 'Regras da Copa Nacional (7 Fases) & Supercopa',
    subtitle: 'Critérios de entrada, mando de campo e desempates em mata-mata.'
  },
  {
    id: 'visual-qol',
    icon: 'crt',
    shortLabel: 'Visual & Atalhos',
    title: 'Visual SNES, Visor, Scanlines, Áudio 16-bit & Atalhos',
    subtitle: 'Tipografia, escudos 16-bit, visor retrô, filtro CRT, preferências e atalhos no PC.'
  },
  {
    id: 'svg',
    icon: 'svg-file',
    shortLabel: 'Escudo SVG Próprio',
    title: 'Como Criar e Subir um Escudo SVG Próprio',
    subtitle: 'Boas práticas de viewBox, peso em KB, nitidez em 18px e segurança.'
  },
  {
    id: 'club-to-league',
    icon: 'upload',
    shortLabel: 'Time na Liga',
    title: 'Passo a Passo: Colocar seu Clube na Liga',
    subtitle: 'Do Editor direto para o campeonato em poucos cliques.'
  },
  {
    id: 'save-packs',
    icon: 'backup',
    shortLabel: 'Saves & Packs',
    title: 'Saves, Clubes (.json) e Packs de Liga',
    subtitle: 'Como salvar backups, compartilhar times individuais ou trocar os 80 clubes.'
  }
];

function renderTopicBody(topicId) {
  switch (topicId) {
    case 'tactics':
      return `
        <div class="manual-section">
          <h4>${renderIcon('tv', { size: 15 })} Visor Retrô Pixel-Art &amp; Disputa de Pênaltis</h4>
          <p>A Tela de Partida conta com um <strong>visor nativo em Canvas 2D pixel-art (16-bit)</strong> pintado dinamicamente com as cores reais dos clubes em campo (incluindo troca automática para <strong>Uniforme 2</strong> quando há choque de camisas):</p>
          <ul class="manual-list">
            <li><strong>Cabine Pré-Jogo:</strong> ao abrir o jogo, a emissora ativa (<em>Rede Blob</em>, <em>JoséTV</em> ou <em>Transatlântica 100,3</em>) faz a abertura na sua própria cabine. Em <strong>Quem narra este jogo?</strong>, logo abaixo do visor, você troca a emissora antes de começar; a escolha fica valendo para os próximos jogos.</li>
            <li><strong>A Partida em Campo:</strong> o jogo inteiro é simulado, do apito ao apito, com cinco jogadores de linha de cada lado. Nada é cena pronta: o gol sai da jogada, o escanteio e o lateral, da bola que saiu, e a falta é cobrada onde aconteceu. Entrada dura pode dar cartão, e os times trocam de lado no intervalo. A câmera segue a bola num campo maior que a tela, com torcida e placas fictícias em volta. Um goleiro joga de laranja e o outro, de roxo, por sorteio.</li>
            <li><strong>Sua Postura no Gramado:</strong> na Retranca, o time recua e deixa a bola com o rival; no Ofensivo, avança e fica mais com ela. A mudança aparece na hora e pesa no resultado. A barra de <em>Pressão</em> mostra quem está com mais bola e mais perto do gol do outro.</li>
            <li><strong>Lances do Jogo:</strong> chute de longe, cabeçada, contra-ataque, bola enfiada, passe para trás, tabela, drible, bate-rebate na área, falta com barreira, pênalti, bola na trave, bola tirada em cima da linha, defesa espalmada ou segura e chute que cai na torcida, que devolve a bola. O goleiro sai nos pés de quem chega livre, que pode tentar a cavadinha, e às vezes leva um frango. Mais raros: voleio, peixinho, bicicleta, escanteio curto e gol contra, que aparece com (contra) ao lado do nome. Numa falta com o time em bom ataque, o juiz pode dar vantagem, e o cartão sai na parada seguinte. Atendimento e maca não tiram ninguém do jogo. No fim, quem vence por um gol pode prender a bola no canto (Retranca e Contra-ataque fazem isso mais; Ofensivo e Tudo ou Nada, nunca), e quem perde manda o goleiro para a área no escanteio. Na comemoração, o artilheiro desliza de joelhos, some no montinho, dança ou vai até as placas.</li>
            <li><strong>Pênaltis Cobrança a Cobrança (Copa &amp; Supercopa):</strong> em caso de empate aos 90' em mata-mata, a câmera vai para trás do batedor com cobranças em tempo real, placar de bolinhas e botão <strong>Pular Pênaltis</strong> (com blindagem anti-F5 preservando a disputa).</li>
            <li><strong>Lance a Lance:</strong> a narração em texto fica embaixo da prancheta e do visor. Use <strong>Recolher</strong> para esconder e <strong>Mostrar</strong> para trazer de volta. Quer rever um gol, uma defesa, uma bola na trave, um chute para fora, um cartão ou uma cobrança de pênalti? Aperte o botão ao lado do lance: o jogo espera, e clicar no visor volta a ele. As cobranças abrem depois da disputa.</li>
            <li><strong>Placar ao Vivo:</strong> ao lado da força aparecem a posição e os pontos de cada clube como se a rodada acabasse agora, com ▲ ou ▼ em relação ao início dela. Na Copa, aparece a campanha na edição atual. A faixa abaixo do placar mostra os outros jogos da sua série ou da mesma fase; borda dourada indica gol recente.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('stadium', { size: 15 })} Como funciona a Tela de Partida (Motor Híbrido)</h4>
          <p>No <strong>Painel</strong>, aperte <strong>Jogar partida</strong> e depois <strong>${renderIcon('live', { size: 13 })} Ver ao vivo e comandar</strong>: você entra no <strong>pré-jogo</strong>, com o relógio parado. Escolha a postura inicial, troque os uniformes dos dois times se quiser e aperte <strong>Começar Partida</strong>. A partir daí, o jogo é <strong>jogado em campo</strong> (0' a 90'), com a força e a postura dos dois times, enquanto as outras 39 partidas da rodada correm em paralelo. Aos <strong>45 minutos</strong>, a partida <strong>pausa automaticamente no intervalo</strong> para você falar com o time e reavaliar a estratégia antes do 2º tempo.</p>
          <ul class="manual-list">
            <li><strong>Pré-jogo:</strong> todo jogo começa na <strong>postura de saída</strong> que você escolheu em <strong>Seu time, Painel Tático</strong>, ou em <strong>Equilibrado</strong>, se não escolheu nenhuma. Lá também estão a leitura do time, o cansaço de cada postura, o próximo adversário e quando mandar cada ordem. <strong>Voltar ao Painel</strong> sai sem jogar. A postura só vale no Ao Vivo: <strong>Simular</strong> não usa táticas.</li>
            <li><strong>Controles Rápidos na Prancheta:</strong> além da barra superior, há botões quadrados de <strong>Pausa/Retomar</strong> e <strong>Velocidade</strong> (<code>1x/2x/4x</code>) direto na <em>Prancheta ao Vivo</em> para ajustar o ritmo sem tirar o mouse das táticas.</li>
            <li><strong>Ritmo:</strong> em <code>1x</code>, a partida leva cerca de dois minutos e meio, sem contar o intervalo. Em <code>2x</code> e <code>4x</code>, você vê o mesmo jogo acelerado.</li>
            <li><strong>Integridade da Partida:</strong> o botão <strong>Ir p/ Final</strong> joga de uma vez o restante da partida, respeitando o placar parcial e sua postura ativa (ele nunca congela o resultado). Se o navegador for recarregado no meio da partida ou dos pênaltis, o jogo retoma exatamente de onde parou.</li>
            <li><strong>Datas em que seu clube não joga:</strong> quando seu time está de folga na Copa ou fora da Supercopa, você pode usar <strong>Pular p/ Próximo Jogo</strong> ou acompanhar a rodada normalmente.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('clipboard', { size: 15 })} As 5 Posturas Táticas (Trade-offs Reais)</h4>
          <ul class="manual-list">
            <li><strong>${renderIcon('tactic-retranca', { size: 14 })} Retranca (<code>ATA ▼▼ | DEF ▲▲</code>):</strong> reduz bastante o perigo adversário, mas sacrifica seu próprio ataque. É a postura que menos cansa e a melhor para segurar uma vantagem no fim; usada o jogo inteiro, rende poucos pontos.</li>
            <li><strong>${renderIcon('tactic-contra', { size: 14 })} Contra-ataque (<code>DEF ▲ | Contra ▲</code>):</strong> compacta o meio e ganha <strong>bônus real de finalização</strong> quando o adversário é mais forte, está em Ofensivo ou Tudo ou Nada, ou está correndo atrás do placar. Fora dessas situações, ataca menos que o Equilibrado. O rival usa a mesma arma contra você.</li>
            <li><strong>${renderIcon('tactic-equilibrado', { size: 14 })} Equilibrado (<code>ATA ▬ | DEF ▬</code>):</strong> linha de base natural da equipe. Cansa no ritmo normal e chega ao apito final sem perder rendimento.</li>
            <li><strong>${renderIcon('tactic-ofensivo', { size: 14 })} Ofensivo (<code>ATA ▲ | DEF ▼</code>):</strong> adianta as linhas para buscar o gol, abrindo espaço moderado nas costas da defesa. Rende mais contra adversários mais fracos e começa a pesar nas pernas no início do 2º tempo.</li>
            <li><strong>${renderIcon('tactic-allout', { size: 14 })} Tudo ou Nada (<code>1 vez por jogo | 20 min</code>):</strong> faca de dois gumes. O time <strong>pega fogo</strong> em cerca de 40% das vezes (mais, se tiver muita Garra), cria muito mais e pode buscar uma virada; nas outras, <strong>desanda</strong> e fica aberto para uma goleada. Dá para saber em 2 minutos. Enquanto dura, o relógio em campo anda mais devagar. Depois, o time volta ao Equilibrado e joga exposto até o fim. O rival também pode usar.</li>
            <li><strong>${renderIcon('megaphone', { size: 14 })} Ordens do banco (<code>6</code>, <code>7</code> e <code>8</code>):</strong> valem por cima da postura, por 10 minutos, uma em cada tempo. <em>Pressionar a saída</em> rende contra quem joga aberto, cansa e sofre com o Contra-ataque. <em>Segurar a bola</em> diminui os gols dos dois lados e serve para proteger a vantagem. <em>Bola na área</em> fura a Retranca; contra os outros, abre espaço também para o rival. Olhe a etiqueta da postura dele antes de mandar. Com o Tudo ou Nada em andamento, não há ordem. O rival não usa ordens, e <strong>Simular</strong> também não.</li>
            <li><strong>${renderIcon('clock', { size: 14 })} Conversa de intervalo:</strong> no intervalo, você pode <em>Cobrar</em>, <em>Incentivar</em> ou <em>Acalmar</em> o time, uma vez só, e o efeito vale até os 60 minutos. A tela diz se o resultado está abaixo, dentro ou acima do esperado pela força e pelo mando; ler o momento é com você. A palavra errada atrapalha. Começar o 2º tempo sem falar não muda nada.</li>
            <li><strong>${renderIcon('search', { size: 14 })} O rival também pensa:</strong> cada clube tem um estilo (copeiro, ofensivo, fechado, toque de bola, contra-ataque ou imprevisível) e muda de postura conforme o placar, o minuto, a força dos times, as expulsões, o que você faz e o que a partida vale para ele no campeonato. O pré-jogo diz como ele costuma jogar; com a bola rolando, a etiqueta ao lado do nome mostra a postura dele, e a emissora avisa quando muda. Ele leva uns minutos para perceber uma troca sua.</li>
            <li><strong>Como funciona o cansaço:</strong> toda postura cansa e, durante a partida, o fôlego não volta. Até <strong>45%</strong> não há perda; acima disso, seu ataque cai e o rival cria mais. Um time acostumado com o Ofensivo ou o Tudo ou Nada também cansa menos neles.</li>
            <li><strong>${renderIcon('chart', { size: 14 })} Atributos:</strong> a força é a média de cinco. <em>Pontaria</em> marca mais; <em>Defesa</em> sofre menos; <em>Velocidade</em> ajuda um pouco nos dois, corre mais e contra-ataca melhor; <em>Psicológico</em> rende fora de casa; <em>Garra</em> cresce perdendo, no fim do jogo, nos pênaltis e no Tudo ou Nada. Cada jogo aprimora o atributo da tática usada e tira um pouco dos outros; a força não muda. No jogo simulado, vale a tática que você mais usa. Na virada do ano, o time volta um pouco à característica natural.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('tactic-allout', { size: 15 })} Clássicos, Confronto Direto e Súmulas</h4>
          <ul class="manual-list">
            <li><strong>Rivais para sempre:</strong> os clubes da mesma cidade e o rival que você escolhe ao assumir o time. Nenhuma diferença de força ou de série desfaz isso.</li>
            <li><strong>Rivais do momento:</strong> nascem do campeonato. Terminar o ano brigando pelas mesmas posições, cruzar na Copa ou numa decisão e jogar três vezes ou mais no mesmo ano esquentam a rivalidade; anos sem se encontrar a esfriam. Clubes do mesmo estado e de força parecida já começam rivais. O terceiro jogo do ano entre dois times é clássico na hora.</li>
            <li><strong>Fregueses e carrascos:</strong> em <strong>Seu time &rsaquo; Rivais e fregueses</strong>. Freguês é quem perdeu para você em pelo menos 60% dos jogos, com 6 jogos ou mais e 4 vitórias de vantagem. Carrasco é o contrário.</li>
            <li><strong>Confronto direto:</strong> vitórias, empates, derrotas, gols, maiores vitórias e jogos contra qualquer clube. Abre pelo Próximo jogo, pelo Dia de jogo, pelo Perfil e pela lista de rivais. Pênaltis contam como empate.</li>
            <li><strong>Súmulas:</strong> todo jogo do seu clube fica guardado, com gols e lotação. Nos jogos ao vivo, também posse, finalizações, defesas, cartões e a postura no fim. Abra pela <strong>Agenda</strong>, que mostra os anos anteriores, pelo confronto direto ou pela aba Rodada.</li>
            <li><strong>Dia de clássico:</strong> as duas torcidas vão um nível acima do que iriam, até o lotado, e a bilheteria acompanha a lotação. As emissoras lembram o retrospecto, e o clássico do seu clube na liga vira capa do Jogada!.</li>
            <li><strong>Sem efeito no resultado:</strong> clássico, freguês e carrasco não mudam a chance de ninguém.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('bulb', { size: 15 })} Memória Tática, 3 Canais &amp; ${renderIcon('newspaper', { size: 15 })} Jogada!</h4>
          <ul class="manual-list">
            <li><strong>Dicas veladas &amp; Anomalias:</strong> a cabine comenta quando seu time se expõe demais ou estoura o fôlego — e quando uma postura improvável funciona, o feito vira <strong>manchete no Jogada!</strong>.</li>
            <li><strong>Jogada! em páginas:</strong> troque de página pelas abas ou pelas setas <code>←</code> e <code>→</code>. A página de tabelas traz as quatro séries e todos os resultados da rodada ou da fase da Copa. A do seu clube traz a matéria do jogo, a campanha, os últimos jogos e o próximo adversário. A Boca do Túnel traz entrevistas, histórias em capítulos de outros clubes, com o final decidido em campo, e o humor da redação, só para ler: nada ali muda o jogo.</li>
            <li><strong>3 Emissoras em Opções:</strong> <strong>${renderIcon('tv', { size: 14 })} Rede Blob</strong> (clássica), <strong>${renderIcon('laptop', { size: 14 })} JoséTV</strong> (irreverente) e <strong>${renderIcon('radio', { size: 14 })} Transatlântica 100,3</strong> (rádio acelerada). As frases de cada uma se revezam de um jogo para o outro.</li>
          </ul>
        </div>
      `;

    case 'money':
      return `
        <div class="manual-section">
          <h4>${renderIcon('coin', { size: 15 })} O caixa do clube</h4>
          <p>O caixa aparece no cartão do seu clube, no Painel. Clique nele, ou em <strong>Seu time &rsaquo; Finanças</strong>, para ver o livro do ano. Cada série paga e cobra conforme o tamanho dela: a B, metade da A; a C, um quarto; a D, 13%.</p>
          <ul class="manual-list">
            <li><strong>Cota de TV e patrocínio:</strong> um valor fixo por rodada da liga, sem contrato para escolher.</li>
            <li><strong>Bilheteria:</strong> só em casa, conforme a lotação. Time em boa fase enche o estádio e rende mais. Jogo de Copa rende 30% a mais, e campo neutro, metade.</li>
            <li><strong>Prêmios:</strong> cada fase vencida da Copa, com o mesmo valor em todas as séries, e a colocação final na liga.</li>
            <li><strong>Estádio:</strong> cada uma das três obras soma 18% à bilheteria, para sempre, e aparece nas suas partidas em casa: do alambrado com campo gasto aos três anéis com gramado perfeito. O estádio dos outros clubes acompanha a melhor série em que eles já jogaram, e quem cai não perde nada. Ao assumir um clube no meio do campeonato, você herda o estádio dele; num campeonato novo, começa do zero. O ingresso Popular enche mais e cobra menos; o Caro faz o contrário. O preço vale por um turno e só muda com o mercado aberto. Nada disso muda o resultado dos jogos.</li>
            <li><strong>Folha:</strong> é o único gasto fixo. Sai em toda rodada da liga e acompanha a força do time.</li>
            <li><strong>No vermelho:</strong> ninguém é demitido e nada é tirado do time, mas não dá para gastar até o caixa voltar a ficar positivo.</li>
            <li><strong>Trocar de clube:</strong> cada clube que você comanda tem o próprio caixa, que fica guardado se você sair e voltar.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('handshake', { size: 15 })} Mercado de reforços</h4>
          <p>Em <strong>Seu time &rsaquo; Mercado</strong>, você diz o que o time precisa e escolhe o nível do reforço. Os jogadores não têm nome: cada um melhora um atributo, e 5 pontos num atributo valem 1 de força.</p>
          <ul class="manual-list">
            <li><strong>Duas janelas por ano:</strong> do começo do ano até a 3ª rodada, e da 19ª até a 22ª. São dois negócios em cada uma, contando compra e venda.</li>
            <li><strong>Aposta (0 a +6):</strong> custa pouco mais da metade de um Titular e pode não render nada.</li>
            <li><strong>Titular (+4 a +6):</strong> rende sempre perto do esperado.</li>
            <li><strong>Craque (+8 a +12):</strong> só aceita clube entre os 10 da série no Ranking Nacional.</li>
            <li><strong>Preço:</strong> sobe 20% a cada ponto de força acima do normal da série, e cai para quem está abaixo.</li>
            <li><strong>Venda:</strong> tira 5 pontos do atributo e paga 60% do preço de um Titular.</li>
            <li><strong>Quanto dura:</strong> o reforço fica no time. A cada virada de ano, a força volta um pouco para o normal da série.</li>
            <li><strong>Os outros clubes também negociam:</strong> em cada janela, três trocas por série. O que um ganha, o outro perde. A lista fica no Mercado, e as principais saem na capa do Jogada!.</li>
          </ul>
        </div>
      `;

    case 'visual-qol':
      return `
        <div class="manual-section">
          <h4>${renderIcon('crt', { size: 15 })} Preferências Visuais SNES, Visor, Scanlines &amp; Áudio 16-bit</h4>
          <p>Em <strong>${renderIcon('settings', { size: 13 })} Opções</strong> você personaliza o visual e o som do GolManager de forma independente do seu save (guardado em <code>golmanager_prefs_v1</code>). O padrão oficial de estreia é <strong>Dia de Jogo (Claro) + Híbrida SNES + Escudos Retrô 16-bit</strong> — e você pode voltar a ele a qualquer momento com <strong>Restaurar Padrões</strong>:</p>
          <ul class="manual-list">
            <li><strong>${renderIcon('sun', { size: 14 })} Tema:</strong> escolha entre <em>Dia de Jogo</em> (claro, padrão) e <em>Estádio Noturno</em> (escuro), ambos com molduras duplas, sombras sólidas e placares adaptados ao contraste do tema.</li>
            <li><strong>${renderIcon('font', { size: 14 })} Tipografia:</strong> <em>Híbrida SNES</em> (padrão — títulos e placares 16-bit com tabelas nítidas), <em>100% Pixel</em> (arcade completo com proteção de largura nas tabelas) ou <em>Moderna Limpa</em>.</li>
            <li><strong>${renderIcon('shield', { size: 14 })} Renderização dos Escudos:</strong> escolha entre <em>Retrô 16-bit</em> (padrão), <em>Pixel 16-bit</em>, <em>Pixel Grosso</em>, <em>Relevo Arcade</em> e <em>Nítido (Vetorial)</em>. Pixel e Relevo não mudam escudos com SVG próprio.</li>
            <li><strong>${renderIcon('crt', { size: 14 })} Scanlines (CRT 16-bit):</strong> flag opcional que adiciona linhas sutis de TV de tubo sobre a tela.</li>
            <li><strong>${renderIcon('tv', { size: 14 })} Sua TV:</strong> escolha em que aparelho você vê o Ao Vivo: <em>preto e branco</em>, <em>em cores com chuvisco</em>, <em>de tubo</em> (imagem firme), <em>widescreen</em> (padrão; mostra mais do campo) ou <em>Super Transmissão</em> (imagem em alta, placar e números na tela, replay automático dos gols em 1x e luz em volta da TV; clique na tela para pular o replay). Todas estão livres, e nenhuma muda o resultado dos jogos.</li>
            <li><strong>${renderIcon('sound-on', { size: 14 })} Áudio 16-bit:</strong> sintetizador chiptune nativo (apitos, gols, bola na trave, defesaça, cartões, cobranças de pênalti, cliques de menu e fanfarra de título). O <strong>Som da Torcida</strong> tem chave própria em Opções: murmúrio do estádio e reações aos lances, conforme a lotação.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderTrophyIcon('supercup', 15)} Comemoração de Títulos, Resumo Anual &amp; Menu Principal</h4>
          <ul class="manual-list">
            <li><strong>${renderTrophyIcon('serieA', 14)} Comemoração Pixel-Art:</strong> quando seu clube levanta uma taça ao vivo (Série A–D, Copa ou Supercopa), a vinheta festiva com fogos, pódio, taça oficial e confetes nas cores do campeão toca automaticamente. No <strong>Resumo Oficial de Fim de Temporada</strong>, o botão <strong>Ver Festa</strong> também permite assistir à comemoração de qualquer um dos 6 campeões do ano!</li>
            <li><strong>${renderIcon('home', { size: 14 })} Menu Principal:</strong> acessível pelo botão de casa no topo esquerdo (travado durante partidas ao vivo).</li>
            <li><strong>${renderIcon('fast-forward', { size: 14 })} +5 Temporadas:</strong> disponível em <strong>Opções → Avanço Rápido</strong>.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('speed', { size: 15 })} Atalhos de Teclado (PC)</h4>
          <ul class="manual-list">
            <li><code>1</code> a <code>5</code> — Trocar postura tática em tempo real na Tela de Partida.</li>
            <li><code>Espaço</code> — Começar a partida no pré-jogo, pausar / retomar ou iniciar o 2º tempo no intervalo.</li>
            <li><code>←</code> e <code>→</code> — Navegar entre datas na aba <em>Rodada</em> do Painel ou entre rodadas na janela <em>Tabelas</em>.</li>
            <li><code>S</code> — Simular a data atual, no Painel ou na janela <em>Dia de jogo</em>.</li>
            <li><code>L</code> — Abrir o pré-jogo / Tela de Partida na data atual.</li>
            <li><code>Esc</code> — Fechar a janela de cima e voltar à anterior (exceto na escolha do primeiro clube). Numa busca com texto, limpa a busca primeiro.</li>
          </ul>
        </div>
      `;

    case 'cup':
      return `
        <div class="manual-section">
          <h4>${renderIcon('bracket', { size: 15 })} Formato Oficial — 80 Clubes em 7 Fases</h4>
          <p>Todos os 80 clubes das Séries A, B, C e D disputam a Copa Nacional em <strong>jogo único eliminatório</strong>. Em caso de empate no tempo normal, a vaga é decidida nos <strong>pênaltis</strong> (com animação cobrança a cobrança no visor quando você comanda ao vivo).</p>
          <ul class="manual-list">
            <li><strong>1ª Fase (64 clubes → 32 jogos):</strong> disputada pelos 4 recém-promovidos à Série A + os 60 clubes das Séries B, C e D. (Na temporada inicial de ${INITIAL_YEAR}, os 4 clubes de menor força/ranking da Série A simulam os recém-promovidos.)</li>
            <li><strong>2ª Fase (32 clubes → 16 jogos):</strong> os 32 vencedores da 1ª Fase se enfrentam.</li>
            <li><strong>3ª Fase (32 clubes → 16 jogos):</strong> entram os <strong>16 remanescentes da Série A</strong> do ano anterior contra os 16 classificados da 2ª Fase, todos jogando em casa.</li>
            <li><strong>Fase Final (Oitavas, Quartas, Semifinais e Grande Final):</strong> chaveamento em árvore até o campeão.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('stadium', { size: 15 })} Regra Oficial de Mando de Campo</h4>
          <ul class="manual-list">
            <li><strong>Fases 1, 2, Oitavas, Quartas e Semifinais:</strong> o clube de <strong>divisão superior</strong> joga em casa (Série A manda sobre B/C/D; Série B sobre C/D; Série C sobre D). Quando ambos os clubes são da <strong>mesma divisão</strong>, o clube <strong>melhor colocado no Ranking Nacional</strong> manda o jogo.</li>
            <li><strong>3ª Fase:</strong> os 16 remanescentes da Série A sempre jogam em casa contra os 16 classificados da 2ª Fase.</li>
            <li><strong>Grande Final e Supercopa Nacional:</strong> disputadas em <strong>campo neutro</strong> (sem bônus de mando de campo).</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderTrophyIcon('supercup', 15)} Supercopa Nacional &amp; Troféus Oficiais</h4>
          <p>A Supercopa encerra a temporada logo após a Grande Final da Copa, reunindo o <strong>Campeão da Série A</strong> contra o <strong>Campeão da Copa Nacional</strong> em jogo único neutro (se for o mesmo clube, enfrenta o Vice da Série A).</p>
          <div class="manual-grid-pills" style="margin-top:8px;">
            <span class="manual-badge">${renderTrophyIcon('supercup', 14)} Supercopa</span>
            <span class="manual-badge">${renderTrophyIcon('serieA', 14)} Série A (Ouro)</span>
            <span class="manual-badge">${renderTrophyIcon('cup', 14)} Copa Nacional</span>
            <span class="manual-badge">${renderTrophyIcon('serieB', 14)} Série B (Prata)</span>
            <span class="manual-badge">${renderTrophyIcon('serieC', 14)} Série C (Bronze)</span>
            <span class="manual-badge">${renderTrophyIcon('serieD', 14)} Série D (Ferro)</span>
          </div>
        </div>
      `;

    case 'svg':
      return `
        <div class="manual-section">
          <h4>${renderIcon('upload', { size: 15 })} Duas formas de usar seu próprio escudo SVG</h4>
          <ol class="manual-list">
            <li>Abra o <strong>${renderIcon('studio', { size: 13 })} Editor</strong>, no Menu Principal, selecione um clube (ou crie um novo com <strong>+ Novo Clube</strong>) e mude o modo do escudo para <strong>${renderIcon('svg-file', { size: 13 })} SVG Próprio</strong>.</li>
            <li>Clique em <strong>Subir arquivo .svg</strong> ou cole diretamente o código começando com <code>&lt;svg ...&gt;</code> na caixa de texto e clique em <strong>Aplicar SVG</strong>.</li>
            <li>Confira imediatamente o preview nos <strong>4 tamanhos reais</strong> (128px, 46px, 24px e 18px) nos fundos escuro e claro.</li>
          </ol>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('check', { size: 15 })} Boas práticas para um escudo perfeito</h4>
          <ul class="manual-list">
            <li><strong>Defina um <code>viewBox</code> quadrado ou levemente vertical</strong> (ex.: <code>viewBox="0 0 100 100"</code> ou <code>0 0 80 92</code>) sem sobras gigantes transparentes ao redor.</li>
            <li><strong>Pense nos 18px e 24px:</strong> linhas muito finas e textos minúsculos viram borrão nas tabelas e na Copa. Formas vetoriais limpas e cores de alto contraste ficam nítidas em qualquer tela.</li>
            <li><strong>Cores do clube:</strong> com SVG próprio, os <strong>gráficos</strong>, os uniformes do <strong>Visor Pixel-Art</strong> (se você não editou as camisas) e a barra de pressão usam as cores principais do próprio SVG. As cores c1 / c2 / c3 só valem se nenhuma cor for reconhecida nele (escreva as cores como <code>#rrggbb</code> ou <code>rgb()</code>).</li>
            <li><strong>Evite PNG/JPG embutido dentro do SVG:</strong> tags <code>&lt;image&gt;</code> são removidas automaticamente para manter nitidez vetorial e não lotar a memória do navegador.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('warning', { size: 15 })} Medidor de Peso (KB) e Segurança</h4>
          <div class="manual-grid-pills">
            <span class="manual-badge ok"><span class="manual-dot ok"></span> Até 6 KB — Ideal (super leve)</span>
            <span class="manual-badge warn"><span class="manual-dot warn"></span> 6 a 20 KB — Aceitável</span>
            <span class="manual-badge high"><span class="manual-dot high"></span> 20 a 30 KB — Pesado</span>
            <span class="manual-badge err"><span class="manual-dot err"></span> Acima de 30 KB — Bloqueado</span>
          </div>
          <p style="margin-top:8px;">Todo SVG passa por <strong>sanitização nativa</strong> (remove scripts e eventos inseguros), <strong>minificação automática</strong> e <strong>isolamento de IDs e estilos</strong>, evitando que um escudo vaze cores ou gradientes para outros times na tabela. Se o arquivo estiver acima de 30 KB, otimize antes no <em>SVGOMG</em> ou simplifique os nós no Inkscape/Figma.</p>
        </div>
      `;

    case 'club-to-league':
      return `
        <div class="manual-section">
          <h4>${renderIcon('upload', { size: 15 })} Como colocar o clube criado no Editor dentro do campeonato</h4>
          <ol class="manual-list">
            <li>No <strong>${renderIcon('studio', { size: 13 })} Editor</strong>, crie ou edite seu clube (Nome, Sigla única de 3–4 letras, Cidade/UF, Divisão, Força, Estilo de jogo e Escudo procedural ou SVG próprio). O <strong>Estilo</strong> define os cinco atributos de nascença e como o clube joga quando é seu rival. No escudo procedural, clique nas miniaturas de formato, padrão, símbolo e sigla; para um desenho diferente, use o SVG próprio. Em <strong>Camisas do Clube</strong>, edite os Uniformes 1 e 2, peça por peça (camisa, gola, mangas e calção); clique em uma cor para abrir a paleta dela; sem edição, as camisas saem do escudo.</li>
            <li>Clique no botão verde <strong>Enviar Clube para o Jogo</strong> (disponível na barra superior ou no card de preview do clube).</li>
            <li>Escolha o modo de envio:
              <ul class="manual-sublist">
                <li><strong>Iniciar Novo Universo com este Clube (Recomendado):</strong> escolha em qual divisão (Séries A–D) ele vai estrear e qual dos 20 clubes daquela série ele substituirá. O jogo abre direto na <strong>Tela Clássica de Seleção</strong> com o seu clube em destaque pronto para dar o pontapé inicial em ${INITIAL_YEAR}!</li>
                <li><strong>Atualizar Clube no Save Atual:</strong> substitui o nome, sigla, cidade, escudo e camisas de um time dentro do seu campeonato já em andamento, preservando toda a tabela, calendário e histórico. A força do clube fica como está no save, a menos que você marque <strong>Mudar a força</strong> e escolha outra.</li>
              </ul>
            </li>
          </ol>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('bulb', { size: 15 })} Dica: usando o pacote completo de 80 clubes</h4>
          <p>Se você editou vários times (ou montou uma liga personalizada inteira com 80 clubes — 20 por série), clique em <strong>Exportar Pack</strong> no Editor. Depois, no jogo principal, abra <strong>${renderIcon('settings', { size: 13 })} Opções → Importar Clube ou Pack de Liga (.json)</strong> para iniciar um universo inteiro com o seu catálogo!</p>
        </div>
      `;

    case 'save-packs':
      return `
        <div class="manual-section">
          <h4>${renderIcon('backup', { size: 15 })} Os 3 tipos de arquivo .json no GolManager</h4>
          <ul class="manual-list">
            <li><strong>${renderIcon('save', { size: 14 })} Save Completo do Campeonato:</strong> exportado em <em>Opções</em> no jogo. Guarda temporada atual, rodadas jogadas, Copa, Supercopa, recordes e todo o histórico de anos anteriores.</li>
            <li><strong>${renderIcon('shield', { size: 14 })} Clube Único (.json):</strong> exportado no Editor (botão <em>Exportar Clube</em>). Guarda apenas os dados e o escudo (inclusive SVG próprio) de um único time, ideal para guardar seus times favoritos ou trocar com amigos.</li>
            <li><strong>${renderIcon('table', { size: 14 })} Pack de Liga (.json):</strong> exportado no Editor (<em>Exportar Pack</em>). Contém a lista completa de 80 clubes (20 por série) para iniciar um novo universo personalizado em <em>Opções</em>.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('info', { size: 15 })} Armazenamento no navegador (localStorage)</h4>
          <p>Seu campeonato é salvo automaticamente no navegador (chave isolada das preferências visuais e do rascunho do Editor). O log detalhado da narração e a sequência de cobranças de pênaltis ficam apenas em memória para não inflar seu navegador. Acompanhe a barra de uso em <strong>Opções</strong> e exporte um backup <code>.json</code> periodicamente.</p>
        </div>
      `;

    case 'overview':
    default:
      return `
        <div class="manual-section">
          <h4>${renderIcon('stadium', { size: 15 })} Estrutura do Campeonato (80 Clubes)</h4>
          <ul class="manual-list">
            <li><strong>4 Divisões (Séries A, B, C e D):</strong> 20 clubes em cada série jogando em turno e returno (<strong>38 rodadas</strong>) com revezamento equilibrado casa/fora (no máximo 2 jogos seguidos na mesma condição).</li>
            <li><strong>Acesso e Rebaixamento:</strong> o <strong>G4</strong> (1º ao 4º) das Séries B, C e D sobe; o <strong>Z4</strong> (17º ao 20º) das Séries A, B e C cai.</li>
            <li><strong>Calendário de 52 semanas:</strong> no máximo um jogo por semana. São <strong>46 semanas com jogo</strong> (38 rodadas de liga, 7 fases da Copa Nacional e a Supercopa) e <strong>6 sem jogo</strong>: 1 e 2, 25 e 26, 51 e 52. Elas passam sozinhas. Temporadas começadas em versões anteriores terminam com 46 datas.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('star-full', { size: 15 })} Escolher &amp; Comandar seu Clube</h4>
          <p>Ao iniciar um novo universo, você escolhe o clube que vai comandar na <strong>Tela Clássica de Seleção</strong> (passando o mouse ou tocando nos escudos para conferir força, dificuldade, Ranking e expectativa). Dá para trocar de clube a qualquer momento, em <strong>Seu time</strong>, no topo, ou pelo Perfil.</p>
          <p><strong>Perfil do Clube:</strong> clique no nome de qualquer clube para ver títulos, os jogos disputados e os próximos (com filtro por liga e Copa), temporadas anteriores, o estado dele no mapa e os selos de <em>Atual campeão</em>, <em>Primeira vez</em> ou <em>De volta</em> a uma série depois de um acesso.</p>
          <p><strong>Gráfico de Evolução:</strong> em <em>História → Gráficos e mapa</em>, só a linha do seu clube aparece em cor. A chave <em>Cores de todos os clubes</em> colore as demais com as cores das camisas; quando duas se confundiriam, a linha usa outra cor da camisa, sai listrada em duas cores ou em outro tom. Logo abaixo, o <em>Mapa dos Clubes</em> mostra quantos há em cada estado, região e cidade; passe o mouse num estado para ver quais são. O <em>Quadro Geral de Títulos</em> fica em <em>História → Campeões e recordes</em>.</p>
          <p><strong>Agenda:</strong> todos os jogos do seu clube no ano, com a semana, o placar e quem marcou; abre no próximo jogo e filtra por competição. <strong>Clubes:</strong> em <em>História</em>, os 80 clubes com posição, estilo, força e os cinco atributos; clique no título de uma coluna para ordenar por ela.</p>
          <p style="font-size:11px; color:var(--text-muted);">Mapa do Brasil adaptado de <a href="https://mapsvg.com/maps/brazil" target="_blank" rel="noopener">MapSVG</a>, licença <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('play', { size: 15 })} Simulação, Visor Pixel-Art &amp; Jogada!</h4>
          <ul class="manual-list">
            <li><strong>Painel:</strong> à esquerda, seu clube, o próximo jogo e o botão que faz o tempo andar; no centro, as abas <em>Time</em> e <em>Rodada</em>; à direita, <em>Resumo</em>, <em>Tabela</em> e <em>Notícias</em>. Clique num atributo para vê-lo em destaque. Tabelas, Copa, Agenda e as demais seções da barra do topo abrem em janelas por cima do Painel; feche e volte a ele.</li>
            <li><strong>${renderIcon('play', { size: 13 })} Simular:</strong> resolve a data atual na hora, atualiza o jornal <strong>Jogada!</strong> e mostra o resultado na aba <em>Rodada</em>. Para simular o resto do ano, use <strong>Terminar a temporada</strong>, em Opções.</li>
            <li><strong>${renderIcon('live', { size: 13 })} Ao Vivo / Tela de Partida:</strong> acompanhe a partida inteira e os pênaltis no <strong>Visor Pixel-Art</strong>, gerencie as <strong>5 posturas táticas em tempo real</strong> com pausa no intervalo (45'), 3 canais de narração (<strong>Rede Blob</strong>, <strong>JoséTV</strong> e <strong>Transatlântica 100,3</strong>) e velocidade 1x/2x/4x memorizada na sessão.</li>
            <li><strong>${renderIcon('fast-forward', { size: 13 })} Semana sem jogo seu:</strong> nas datas da Copa ou da Supercopa em que seu clube não atua, avance uma semana, assista à rodada ou pule até o próximo jogo do seu time.</li>
            <li><strong>Controles <code>&lt; &gt;</code> e <code>↩ Atual</code>:</strong> permitem consultar resultados passados ou datas futuras do calendário sem travar a simulação.</li>
          </ul>
        </div>
      `;
  }
}

/**
 * Gera o HTML completo do Modal do Sistema de Manuais.
 * Usa data-manual-tab / data-manual-close para fácil integração no jogo e no Editor.
 */
export function renderManualModalHtml(activeTopicId = 'overview') {
  const active = MANUAL_TOPICS.find(t => t.id === activeTopicId) || MANUAL_TOPICS[0];

  const tabsHtml = MANUAL_TOPICS.map(t => `
    <button
      type="button"
      class="manual-tab ${t.id === active.id ? 'active' : ''}"
      data-action="switch-manual-tab"
      data-manual-tab="${t.id}"
    >${renderIcon(t.icon, { size: 14 })} ${t.shortLabel}</button>
  `).join('');

  return `
    <div class="modal-header manual-modal-header">
      <div>
        <h3 style="display:flex; align-items:center; gap:8px;">${renderIcon('manual', { size: 17 })} Manual do GolManager</h3>
        <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${active.subtitle}</div>
      </div>
      <button type="button" class="modal-close" data-action="close-modal" data-manual-close="true">✕</button>
    </div>

    <div class="manual-tabs">${tabsHtml}</div>

    <div class="manual-body">
      <h3 class="manual-topic-heading">${renderIcon(active.icon, { size: 17 })} ${active.title}</h3>
      ${renderTopicBody(active.id)}
    </div>
  `;
}