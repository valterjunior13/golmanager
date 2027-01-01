/* ==========================================================================
   SISTEMA DE MANUAIS DO GOLMANAGER (MANUAL GERAL + MANUAIS CONTEXTUAIS)
   Compartilhado entre o Jogo Principal (index.html) e a Oficina (tools/).
   Sprint 8 (v1.0): Nova 8ª aba — Carreira, Diretoria, Cartas & Mercado.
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
    id: 'career',
    icon: 'briefcase',
    shortLabel: 'Carreira & Diretoria',
    title: 'Modo Carreira: Diretoria, Eventos, Cartas & Mercado',
    subtitle: 'Confiança, Moral, audiências de demissão, patrocínios, upgrades e troca de clube.'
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
    subtitle: 'Da Oficina de Escudos direto para o campeonato em poucos cliques.'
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
    case 'career':
      return `
        <div class="manual-section">
          <h4>${renderIcon('briefcase', { size: 15 })} Diretoria, Expectativa &amp; Moral do Grupo</h4>
          <p>Na aba <strong>${renderIcon('briefcase', { size: 13 })} Diretoria</strong> você acompanha o pulso político e financeiro do seu clube — sempre <strong>sem elenco individual de jogadores</strong>, mantendo o ritmo ágil clássico:</p>
          <ul class="manual-list">
            <li><strong>Confiança da Diretoria (0 a 100):</strong> sobe quando você cumpre ou supera a <strong>Expectativa da Temporada</strong>, avança na Copa e mantém o caixa saudável; cai com tropeços em casa, goleadas sofridas e dívidas.</li>
            <li><strong>Metas do Ano:</strong> a principal é a posição na liga; outras duas, de Copa ou de campanha (gols, defesa, jogos em casa, sequências), mudam a cada ano. Cada extra cumprida rende prêmio e Confiança; a não cumprida tira um pouco de Confiança. O andamento fica na Diretoria.</li>
            <li><strong>Reunião de Fim de Ano:</strong> na semana 52 e no resumo da temporada, a Diretoria avalia as metas, e você pode fazer <strong>um pedido</strong> para o ano seguinte: mais verba (com duas metas cumpridas), paciência ou uma meta ousada, com prêmio extra para quem a cumprir (o contrato do patrocinador continua valendo pela meta normal). No Modo Livre, a paciência dá lugar a uma festa para o grupo.</li>
            <li><strong>Moral do Grupo (-10 a +10):</strong> reflete o ambiente do vestiário e aplica um ajuste equilibrado em campo (até <code>±2,0</code> de força). Todo modificador combinado de Carreira respeita o teto rígido de <code>±4,5</code> para preservar o realismo do campeonato.</li>
            <li><strong>Audiência de Demissão (Não Determinística):</strong> se a confiança entrar na zona crítica (<code>≤ 20</code>), existe chance crescente de convocação para uma <strong>Audiência Extraordinária</strong> com 3 argumentos para tentar convencer o conselho (como assumir um <em>Ultimato de 5 jogos</em> ou usar a carta <em>Blindagem Política</em>). Se for demitido, você recebe <strong>3 propostas de novos clubes</strong> no mesmo universo (ou pode iniciar um Novo Universo).</li>
            <li><strong>Sua Transmissão:</strong> cada jogo rende um salário para o <strong>seu bolso</strong>, separado do caixa do clube e sempre à vista no topo da tela. Com ele, você troca a TV do Ao Vivo: <em>preto e branco</em>, <em>em cores com chuvisco</em>, <em>de tubo</em> (imagem firme), <em>widescreen</em> (mostra mais do campo) e <em>Super Transmissão</em> (imagem em alta, placar e números na tela, replay automático dos gols em 1x e luz em volta da TV; clique na tela para pular o replay). A TV vai com você se trocar de clube, não muda o resultado dos jogos e fica todo liberado no Modo Livre.</li>
            <li><strong>Modo Só Futebol:</strong> quer só jogos, tabelas e animações? Escolha <em>Só Futebol</em> no <strong>Menu Inicial</strong>: sem Diretoria, dinheiro, cartas e histórias, e as semanas sem jogo passam sozinhas. Cada modo tem o próprio campeonato, e trocar de modo não mexe no outro.</li>
            <li><strong>Modo Livre (Sem Demissão):</strong> prefere simular livremente sem risco de queda? Ative o toggle <em>Modo Livre</em> em <strong>Configurações</strong>.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('card', { size: 15 })} Eventos de Temporada &amp; Sistema de Cartas</h4>
          <ul class="manual-list">
            <li><strong>3 Marcos Decisivos:</strong> na <em>Pré-Temporada</em>, na <em>Virada de Turno</em> e na <em>Reta Final</em>, surgem situações inesperadas com <strong>3 escolhas de trade-offs reais</strong> — como lesão do destaque, polêmica no <em>Jogada!</em> ou veto temporário a uma postura tática em troca de bônus. Na <em>Gala dos Campeões</em> (semana 51), o discurso rende uma carta para o ano seguinte.</li>
            <li><strong>Novelas:</strong> uma por ano, em <strong>3 capítulos</strong>. Nos dois primeiros, você escolhe; o final depende das suas escolhas e do que o time faz em campo nos três jogos seguintes ao capítulo 2. O andamento aparece na Diretoria.</li>
            <li><strong>Surpresas:</strong> duas por ano, em semanas com jogo, provocadas pela situação do clube: sequência de derrotas ou de vitórias, caixa baixo, Copa contra time de série acima e outras.</li>
            <li><strong>Sem caixa, sem escolha:</strong> nas decisões, novelas e surpresas, a opção que custa mais do que o clube tem fica travada. Gastar demais pode empurrar uma novela para o final ruim.</li>
            <li><strong>Escolha de Carta:</strong> nas semanas 2 e 26, a Central oferece 3 cartas, e você fica com uma. Com a mão cheia, use uma carta antes ou dispense a oferta.</li>
            <li><strong>Mão de até 4 Cartas:</strong> cartas de <strong>Próximo Jogo</strong> (<em>Bicho de Vestiário</em>, <em>Treino Fechado</em> e <em>Pressão de Bastidores</em>) podem ser armadas para 1 partida específica; <em>Espírito de Copa</em> só vale antes de jogo da Copa ou da Supercopa, e <em>Casa Cheia</em> e <em>Ingresso a Preço de Pão</em>, antes de jogo em casa; cartas de <strong>Uso Imediato</strong> (<em>Palestra</em>, <em>DM Relâmpago</em>, <em>Blindagem Política</em> e <em>Adiar a Reunião</em>) resolvem crises na hora (e <em>Blindagem Política</em> também turbina sua defesa em uma Audiência).</li>
            <li><strong>Simulações Rápidas:</strong> ao usar <em>Simular Temporada</em> ou <em>+5 Temporadas</em>, eventos pendentes são resolvidos de forma neutra automática para não travar o fluxo com pop-ups.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('coin', { size: 15 })} Finanças, Patrocínio, Upgrades &amp; Mercado Abstrato</h4>
          <ul class="manual-list">
            <li><strong>Patrocínio Máster:</strong> no início de cada ano, escolha entre 3 contratos (<em>Fixo Seguro</em>, <em>Misto com Meta</em> ou <em>Performance Alta</em>). Cada proposta mostra quanto rende no ano com e sem a meta principal: quanto maior o risco, maior o prêmio. Os valores mudam conforme a série.</li>
            <li><strong>Bilheteria &amp; Premiações:</strong> jogos em casa e fases vencidas na Copa alimentam o caixa automaticamente; folha e estrutura cobram custo operacional por rodada.</li>
            <li><strong>Livro-caixa:</strong> na Diretoria, cada mês tem uma pilha de moedas do que entrou e outra do que saiu. Clique num mês para ver de onde veio e para onde foi o dinheiro.</li>
            <li><strong>Cofre Cheio, Folha Maior:</strong> quando o caixa passa de 3 vezes o caixa inicial da série, o elenco pede aumento, e a folha sobe a cada rodada. Dinheiro parado custa: invista.</li>
            <li><strong>Ingresso:</strong> <em>Popular</em> rende menos, mas a vitória em casa anima mais o grupo; <em>Caro</em> rende mais, mas a torcida cobra quando o time não vence em casa. Dá para trocar a qualquer momento.</li>
            <li><strong>4 Upgrades (Níveis 1 a 4):</strong> <em>CT</em> (rendimento e proteção contra lesões), <em>DM &amp; Fisiologia</em> (menos desgaste físico no Ao Vivo), <em>Estádio &amp; Sócio</em> (+bilheteria) e <em>Base &amp; Scout</em> (+valor na venda de promessas e bônus de cartas).</li>
            <li><strong>Negociações Genéricas:</strong> a cada janela, você pode <em>Vender uma Promessa</em> (caixa alto, queda temporária de rendimento), <em>Rescindir com "Laranja Podre"</em> (custo moderado, +Moral) ou trazer um <em>Reforço Pontual</em>.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('handshake', { size: 15 })} Negociar Troca de Clube no Meio do Campeonato</h4>
          <p>Ao tentar trocar de clube pelo topo ou pelo Perfil durante a temporada, você envia uma <strong>Proposta de Contrato</strong> avaliada pela sua reputação atual e pelo salto de divisão. Se o clube recusar, o flerte vaza para o <em>Jogada!</em> (custa confiança na diretoria atual e aplica espera de 3 datas). Em <strong>zona de crise (<code>≤ 25</code>)</strong> ou com Audiência pendente, a troca fica bloqueada — não dá para fugir da demissão!</p>
        </div>
      `;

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
          <p>Ao clicar em <strong>${renderIcon('live', { size: 13 })} Comandar Ao Vivo (Táticas)</strong> ou <strong>${renderIcon('live', { size: 13 })} Ao Vivo</strong>, você entra no <strong>pré-jogo</strong>, com o relógio parado. Escolha a postura inicial, troque os uniformes dos dois times ou use uma carta se quiser e aperte <strong>Começar Partida</strong>. A partir daí, o jogo é <strong>jogado em campo</strong> (0' a 90'), com a força e a postura dos dois times, enquanto as outras 39 partidas da rodada correm em paralelo. Aos <strong>45 minutos</strong>, a partida <strong>pausa automaticamente no intervalo</strong> para você reavaliar a estratégia antes do 2º tempo.</p>
          <ul class="manual-list">
            <li><strong>Pré-jogo:</strong> todo jogo começa em <strong>Equilibrado</strong>, seja qual for a postura usada na partida anterior. <strong>Voltar à Central</strong> sai sem jogar. A postura só vale no Ao Vivo: <strong>Simular Rápido</strong> não usa táticas.</li>
            <li><strong>Controles Rápidos na Prancheta:</strong> além da barra superior, há botões quadrados de <strong>Pausa/Retomar</strong> e <strong>Velocidade</strong> (<code>1x/2x/4x</code>) direto na <em>Prancheta ao Vivo</em> para ajustar o ritmo sem tirar o mouse das táticas.</li>
            <li><strong>Ritmo:</strong> em <code>1x</code>, a partida leva cerca de dois minutos e meio, sem contar o intervalo. Em <code>2x</code> e <code>4x</code>, você vê o mesmo jogo acelerado.</li>
            <li><strong>Cartas &amp; Veto Tático:</strong> use uma Carta de Jogo no próprio pré-jogo ou arme antes na aba Diretoria (uma por partida); ela aparece destacada na prancheta. Caso um evento da temporada tenha bloqueado uma postura tática temporariamente, o botão ficará sinalizado e bloqueado até o efeito passar.</li>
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
            <li><strong>${renderIcon('search', { size: 14 })} O rival também pensa:</strong> cada clube tem um estilo (copeiro, ofensivo, fechado, toque de bola, contra-ataque ou imprevisível) e muda de postura conforme o placar, o minuto, a força dos times, as expulsões, o que você faz e o que a partida vale para ele no campeonato. O pré-jogo diz como ele costuma jogar; com a bola rolando, a etiqueta ao lado do nome mostra a postura dele, e a emissora avisa quando muda. Ele leva uns minutos para perceber uma troca sua.</li>
            <li><strong>Como funciona o cansaço:</strong> toda postura cansa e, durante a partida, o fôlego não volta. Até <strong>45%</strong> não há perda; acima disso, seu ataque cai e o rival cria mais. O upgrade <strong>DM &amp; Fisiologia</strong> e a carta <strong>Treino Fechado</strong> reduzem o desgaste em todas as posturas. Um time acostumado com o Ofensivo ou o Tudo ou Nada também cansa menos neles.</li>
            <li><strong>${renderIcon('chart', { size: 14 })} Atributos:</strong> a força é a média de cinco. <em>Pontaria</em> marca mais; <em>Defesa</em> sofre menos; <em>Velocidade</em> ajuda um pouco nos dois, corre mais e contra-ataca melhor; <em>Psicológico</em> rende fora de casa; <em>Garra</em> cresce perdendo, no fim do jogo, nos pênaltis e no Tudo ou Nada. Cada jogo aprimora o atributo da tática usada e tira um pouco dos outros; a força não muda. No jogo simulado, vale a tática que você mais usa. Na virada do ano, o time volta um pouco à característica natural.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('bulb', { size: 15 })} Memória Tática, 3 Canais &amp; ${renderIcon('newspaper', { size: 15 })} Jogada!</h4>
          <ul class="manual-list">
            <li><strong>Dicas veladas &amp; Anomalias:</strong> a cabine comenta quando seu time se expõe demais ou estoura o fôlego — e quando uma postura improvável funciona, o feito vira <strong>manchete no Jogada!</strong>.</li>
            <li><strong>Jogada! em páginas:</strong> troque de página pelas abas ou pelas setas <code>←</code> e <code>→</code>. A página de tabelas traz as quatro séries e todos os resultados da rodada ou da fase da Copa. A do seu clube traz a matéria do jogo, a campanha, os últimos jogos e o próximo adversário. A Boca do Túnel traz entrevistas, histórias em capítulos de outros clubes, com o final decidido em campo, e o humor da redação, só para ler: nada ali muda o jogo.</li>
            <li><strong>3 Emissoras em Configurações:</strong> <strong>${renderIcon('tv', { size: 14 })} Rede Blob</strong> (clássica), <strong>${renderIcon('laptop', { size: 14 })} JoséTV</strong> (irreverente) e <strong>${renderIcon('radio', { size: 14 })} Transatlântica 100,3</strong> (rádio acelerada). As frases de cada uma se revezam de um jogo para o outro.</li>
          </ul>
        </div>
      `;

    case 'visual-qol':
      return `
        <div class="manual-section">
          <h4>${renderIcon('crt', { size: 15 })} Preferências Visuais SNES, Visor, Scanlines &amp; Áudio 16-bit</h4>
          <p>Em <strong>${renderIcon('settings', { size: 13 })} Configurações</strong> você personaliza o visual e o som do GolManager de forma independente do seu save (guardado em <code>golmanager_prefs_v1</code>). O padrão oficial de estreia é <strong>Dia de Jogo (Claro) + Híbrida SNES + Escudos Retrô 16-bit</strong> — e você pode voltar a ele a qualquer momento com <strong>Restaurar Padrões</strong>:</p>
          <ul class="manual-list">
            <li><strong>${renderIcon('sun', { size: 14 })} Tema:</strong> escolha entre <em>Dia de Jogo</em> (claro, padrão) e <em>Estádio Noturno</em> (escuro), ambos com molduras duplas, sombras sólidas e placares adaptados ao contraste do tema.</li>
            <li><strong>${renderIcon('font', { size: 14 })} Tipografia:</strong> <em>Híbrida SNES</em> (padrão — títulos e placares 16-bit com tabelas nítidas), <em>100% Pixel</em> (arcade completo com proteção de largura nas tabelas) ou <em>Moderna Limpa</em>.</li>
            <li><strong>${renderIcon('shield', { size: 14 })} Renderização dos Escudos:</strong> escolha entre <em>Retrô 16-bit</em> (padrão), <em>Pixel 16-bit</em>, <em>Pixel Grosso</em>, <em>Relevo Arcade</em> e <em>Nítido (Vetorial)</em>. Pixel e Relevo não mudam escudos com SVG próprio.</li>
            <li><strong>${renderIcon('crt', { size: 14 })} Scanlines (CRT 16-bit):</strong> flag opcional que adiciona linhas sutis de TV de tubo sobre a tela.</li>
            <li><strong>${renderIcon('sound-on', { size: 14 })} Áudio 16-bit:</strong> sintetizador chiptune nativo (apitos, gols, bola na trave, defesaça, cartões, cobranças de pênalti, moedas/caixa, alertas de diretoria, cliques de menu e fanfarra de título).</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderTrophyIcon('supercup', 15)} Comemoração de Títulos, Resumo Anual &amp; Menu Inicial</h4>
          <ul class="manual-list">
            <li><strong>${renderTrophyIcon('serieA', 14)} Comemoração Pixel-Art:</strong> quando seu clube levanta uma taça ao vivo (Série A–D, Copa ou Supercopa), a vinheta festiva com fogos, pódio, taça oficial e confetes nas cores do campeão toca automaticamente. No <strong>Resumo Oficial de Fim de Temporada</strong>, o botão <strong>Ver Festa</strong> também permite assistir à comemoração de qualquer um dos 6 campeões do ano!</li>
            <li><strong>${renderIcon('home', { size: 14 })} Menu Inicial:</strong> acessível pelo botão de casa no topo esquerdo (travado durante partidas ao vivo).</li>
            <li><strong>${renderIcon('fast-forward', { size: 14 })} +5 Temporadas:</strong> disponível em <strong>Configurações → Avanço Rápido</strong>.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('speed', { size: 15 })} Atalhos de Teclado (PC)</h4>
          <ul class="manual-list">
            <li><code>1</code> a <code>5</code> — Trocar postura tática em tempo real na Tela de Partida.</li>
            <li><code>Espaço</code> — Começar a partida no pré-jogo, pausar / retomar ou iniciar o 2º tempo no intervalo.</li>
            <li><code>←</code> e <code>→</code> — Navegar entre datas na <em>Central da Rodada</em> ou entre rodadas em <em>Tabelas (A–D)</em>.</li>
            <li><code>S</code> — Simular rodada rapidamente (fora de modais e partidas ao vivo).</li>
            <li><code>L</code> — Abrir o pré-jogo / Tela de Partida na data atual.</li>
            <li><code>Esc</code> — Fechar modal aberto (exceto decisões obrigatórias de Evento, Audiência, Demissão ou seleção inicial).</li>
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
            <li>Abra a <strong>${renderIcon('studio', { size: 13 })} Oficina de Escudos</strong>, selecione um clube (ou crie um novo com <strong>+ Novo Clube</strong>) e mude o modo do escudo para <strong>${renderIcon('svg-file', { size: 13 })} SVG Próprio</strong>.</li>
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
          <h4>${renderIcon('upload', { size: 15 })} Como colocar o clube criado na Oficina dentro do campeonato</h4>
          <ol class="manual-list">
            <li>Na <strong>${renderIcon('studio', { size: 13 })} Oficina de Escudos</strong>, crie ou edite seu clube (Nome, Sigla única de 3–4 letras, Cidade/UF, Divisão, Força, Estilo de jogo e Escudo procedural ou SVG próprio). O <strong>Estilo</strong> define os cinco atributos de nascença e como o clube joga quando é seu rival. No escudo procedural, clique nas miniaturas de formato, padrão, símbolo e sigla; para um desenho diferente, use o SVG próprio. Em <strong>Camisas do Clube</strong>, edite os Uniformes 1 e 2, peça por peça (camisa, gola, mangas e calção); clique em uma cor para abrir a paleta dela; sem edição, as camisas saem do escudo.</li>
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
          <p>Se você editou vários times (ou montou uma liga personalizada inteira com 80 clubes — 20 por série), clique em <strong>Exportar Pack</strong> na Oficina. Depois, no jogo principal, abra <strong>${renderIcon('settings', { size: 13 })} Configurações → Importar Clube ou Pack de Liga (.json)</strong> para iniciar um universo inteiro com o seu catálogo!</p>
        </div>
      `;

    case 'save-packs':
      return `
        <div class="manual-section">
          <h4>${renderIcon('backup', { size: 15 })} Os 3 tipos de arquivo .json no GolManager</h4>
          <ul class="manual-list">
            <li><strong>${renderIcon('save', { size: 14 })} Save Completo do Campeonato:</strong> exportado em <em>Configurações</em> no jogo. Guarda temporada atual, rodadas jogadas, Copa, Supercopa, Diretoria/Carreira, recordes e todo o histórico de anos anteriores.</li>
            <li><strong>${renderIcon('shield', { size: 14 })} Clube Único (.json):</strong> exportado na Oficina (botão <em>Exportar Clube</em>). Guarda apenas os dados e o escudo (inclusive SVG próprio) de um único time, ideal para guardar seus times favoritos ou trocar com amigos.</li>
            <li><strong>${renderIcon('table', { size: 14 })} Pack de Liga (.json):</strong> exportado na Oficina (<em>Exportar Pack</em>). Contém a lista completa de 80 clubes (20 por série) para iniciar um novo universo personalizado em <em>Configurações</em>.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('info', { size: 15 })} Armazenamento no navegador (localStorage)</h4>
          <p>Seu campeonato é salvo automaticamente no navegador (chave isolada das preferências visuais e do rascunho da Oficina). O log detalhado da narração e a sequência de cobranças de pênaltis ficam apenas em memória para não inflar seu navegador. Acompanhe a barra de uso em <strong>Configurações</strong> e exporte um backup <code>.json</code> periodicamente.</p>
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
            <li><strong>Calendário de 52 semanas:</strong> no máximo um jogo por semana. São <strong>46 semanas com jogo</strong> (38 rodadas de liga, 7 fases da Copa Nacional e a Supercopa) e <strong>6 sem jogo</strong>: 1 e 2, 25 e 26, 51 e 52. Nelas, a Central mostra um cartão com as decisões, o mercado e os números do clube. Temporadas começadas em versões anteriores terminam com 46 datas.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('star-full', { size: 15 })} Escolher &amp; Comandar seu Clube (Modo Carreira v1.0)</h4>
          <p>Ao iniciar um novo universo, você escolhe o clube que vai comandar na <strong>Tela Clássica de Seleção</strong> (passando o mouse ou tocando nos escudos para conferir força, dificuldade, Ranking e expectativa). Durante o campeonato, gerencie finanças, patrocínios, upgrades, cartas e decisões na aba <strong>${renderIcon('briefcase', { size: 13 })} Diretoria</strong> — e, quando quiser buscar novos ares, negocie sua transferência para outro clube pelo topo ou pelo Perfil.</p>
          <p><strong>Perfil do Clube:</strong> clique no nome de qualquer clube para ver títulos, os jogos disputados e os próximos (com filtro por liga e Copa), temporadas anteriores, o estado dele no mapa e os selos de <em>Atual campeão</em>, <em>Primeira vez</em> ou <em>De volta</em> a uma série depois de um acesso.</p>
          <p><strong>Gráfico de Evolução:</strong> na aba <em>Gráficos &amp; Análises</em>, só a linha do seu clube aparece em cor. A chave <em>Cores de todos os clubes</em> colore as demais com as cores das camisas; quando duas se confundiriam, a linha usa outra cor da camisa, sai listrada em duas cores ou em outro tom. Logo abaixo, o <em>Mapa dos Clubes</em> mostra quantos há em cada estado, região e cidade; passe o mouse num estado para ver quais são. O <em>Quadro Geral de Títulos</em> fica na aba <em>Histórico &amp; Hall da Fama</em>.</p>
          <p style="font-size:11px; color:var(--text-muted);">Mapa do Brasil adaptado de <a href="https://mapsvg.com/maps/brazil" target="_blank" rel="noopener">MapSVG</a>, licença <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>
        </div>

        <div class="manual-section">
          <h4>${renderIcon('play', { size: 15 })} Simulação, Visor Pixel-Art &amp; Jogada!</h4>
          <ul class="manual-list">
            <li><strong>${renderIcon('play', { size: 13 })} Simular:</strong> resolve a data atual instantaneamente, atualiza o jornal <strong>Jogada!</strong> e mantém os placares visíveis na Central.</li>
            <li><strong>${renderIcon('live', { size: 13 })} Ao Vivo / Tela de Partida:</strong> acompanhe a partida inteira e os pênaltis no <strong>Visor Pixel-Art</strong>, gerencie as <strong>5 posturas táticas em tempo real</strong> com pausa no intervalo (45'), 3 canais de narração (<strong>Rede Blob</strong>, <strong>JoséTV</strong> e <strong>Transatlântica 100,3</strong>) e velocidade 1x/2x/4x memorizada na sessão.</li>
            <li><strong>${renderIcon('fast-forward', { size: 13 })} Pular p/ Próximo Jogo:</strong> em datas da Copa ou Supercopa em que seu clube não atua, salte direto para o próximo jogo do seu time.</li>
            <li><strong>Controles <code>&lt; &gt;</code> e <code>↩ Atual</code>:</strong> permitem consultar resultados passados ou datas futuras do calendário sem travar a simulação.</li>
          </ul>
        </div>
      `;
  }
}

/**
 * Gera o HTML completo do Modal do Sistema de Manuais.
 * Usa data-manual-tab / data-manual-close para fácil integração no jogo e na Oficina.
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