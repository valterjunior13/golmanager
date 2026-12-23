/* ==========================================================================
   SISTEMA DE MANUAIS DO GOLMANAGER (MANUAL GERAL + MANUAIS CONTEXTUAIS 📖)
   Compartilhado entre o Jogo Principal (index.html) e a Oficina (tools/).
   ========================================================================== */

export const MANUAL_TOPICS = [
  {
    id: 'overview',
    shortLabel: '⚽ Primeiros Passos',
    title: '⚽ Primeiros Passos & Regras das Ligas',
    subtitle: 'Como funciona o universo de 80 clubes, a navegação e a evolução entre temporadas.'
  },
  {
    id: 'cup',
    shortLabel: '🏅 Copa & Supercopa',
    title: '🏅 Regras da Copa Nacional (7 Fases) & Supercopa',
    subtitle: 'Critérios de entrada, mando de campo e desempates em mata-mata.'
  },
  {
    id: 'svg',
    shortLabel: '🧩 Escudo SVG Próprio',
    title: '🧩 Como Criar e Subir um Escudo SVG Próprio',
    subtitle: 'Boas práticas de viewBox, peso em KB, nitidez em 18px e segurança.'
  },
  {
    id: 'club-to-league',
    shortLabel: '📥 Time na Liga',
    title: '📥 Passo a Passo: Colocar seu Clube na Liga',
    subtitle: 'Da Oficina de Escudos direto para o campeonato em poucos cliques.'
  },
  {
    id: 'save-packs',
    shortLabel: '💾 Saves & Packs',
    title: '💾 Saves, Clubes (.json) e Packs de Liga',
    subtitle: 'Como salvar backups, compartilhar times individuais ou trocar os 80 clubes.'
  }
];

function renderTopicBody(topicId) {
  switch (topicId) {
    case 'cup':
      return `
        <div class="manual-section">
          <h4>⚔️ Formato Oficial — 80 Clubes em 7 Fases</h4>
          <p>Todos os 80 clubes das Séries A, B, C e D disputam a Copa Nacional em <strong>jogo único eliminatório</strong>. Em caso de empate no tempo normal, a vaga é decidida nos <strong>pênaltis</strong>.</p>
          <ul class="manual-list">
            <li><strong>1ª Fase (64 clubes → 32 jogos):</strong> disputada pelos 4 recém-promovidos à Série A + os 60 clubes das Séries B, C e D. (Na temporada inicial de 2026, os 4 clubes de menor força/ranking da Série A simulam os recém-promovidos.)</li>
            <li><strong>2ª Fase (32 clubes → 16 jogos):</strong> os 32 vencedores da 1ª Fase se enfrentam.</li>
            <li><strong>3ª Fase (32 clubes → 16 jogos):</strong> entram os <strong>16 remanescentes da Série A</strong> do ano anterior contra os 16 classificados da 2ª Fase. <em>Regra exclusiva desta fase: os 16 remanescentes da Série A jogam em casa.</em></li>
            <li><strong>Fase Final (Oitavas, Quartas, Semifinais e Grande Final):</strong> chaveamento em árvore até o campeão.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>🏟️ Regra de Mando de Campo</h4>
          <ul class="manual-list">
            <li><strong>Fases 1, 2, Oitavas, Quartas e Semifinais:</strong> o clube de <strong>menor divisão</strong> joga em casa (favorecendo zebras). Se ambos forem da mesma divisão, o clube <strong>melhor colocado no Ranking Nacional</strong> manda o jogo.</li>
            <li><strong>3ª Fase:</strong> exclusivamente os 16 remanescentes da Série A jogam em casa.</li>
            <li><strong>Grande Final e Supercopa Nacional:</strong> disputadas em <strong>campo neutro</strong> (sem bônus de mando de campo).</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>🏆 Supercopa Nacional</h4>
          <p>Encerra a temporada logo após a Grande Final da Copa, reunindo o <strong>Campeão da Série A</strong> contra o <strong>Campeão da Copa Nacional</strong> em jogo único neutro. Se o mesmo clube conquistar ambos os títulos, o adversário será o <strong>Vice-Campeão da Série A</strong>.</p>
        </div>
      `;

    case 'svg':
      return `
        <div class="manual-section">
          <h4>📤 Duas formas de usar seu próprio escudo SVG</h4>
          <ol class="manual-list">
            <li>Abra a <strong>🎨 Oficina de Escudos</strong>, selecione um clube (ou crie um novo com <strong>+ Novo Clube</strong>) e mude o modo do escudo para <strong>🧩 SVG Próprio</strong>.</li>
            <li>Clique em <strong>📂 Subir arquivo .svg</strong> ou cole diretamente o código começando com <code>&lt;svg ...&gt;</code> na caixa de texto e clique em <strong>✅ Aplicar SVG</strong>.</li>
            <li>Confira imediatamente o preview nos <strong>4 tamanhos reais</strong> (128px, 46px, 24px e 18px) nos fundos escuro e claro.</li>
          </ol>
        </div>

        <div class="manual-section">
          <h4>✅ Boas práticas para um escudo perfeito</h4>
          <ul class="manual-list">
            <li><strong>Defina um <code>viewBox</code> quadrado ou levemente vertical</strong> (ex.: <code>viewBox="0 0 100 100"</code> ou <code>0 0 80 92</code>) sem sobras gigantes transparentes ao redor.</li>
            <li><strong>Pense nos 18px e 24px:</strong> linhas muito finas e textos minúsculos viram borrão nas tabelas e na Copa. Formas vetoriais limpas e cores de alto contraste ficam nítidas em qualquer tela.</li>
            <li><strong>Ajuste as cores c1 / c2 / c3 do clube:</strong> mesmo usando SVG próprio, essas cores continuam definindo a cor do seu time nos <strong>Gráficos de Evolução</strong> (e futuramente nos placares e animações).</li>
            <li><strong>Evite PNG/JPG embutido dentro do SVG:</strong> tags <code>&lt;image&gt;</code> são removidas automaticamente para manter nitidez vetorial e não lotar a memória do navegador.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>⚖️ Medidor de Peso (KB) e Segurança</h4>
          <div class="manual-grid-pills">
            <span class="manual-badge ok">🟢 Até 6 KB — Ideal (super leve)</span>
            <span class="manual-badge warn">🟡 6 a 20 KB — Aceitável</span>
            <span class="manual-badge high">🟠 20 a 30 KB — Pesado</span>
            <span class="manual-badge err">🔴 Acima de 30 KB — Bloqueado</span>
          </div>
          <p style="margin-top:8px;">Todo SVG passa por <strong>sanitização nativa</strong> (remove scripts e eventos inseguros), <strong>minificação automática</strong> e <strong>isolamento de IDs e estilos</strong>, evitando que um escudo vaze cores ou gradientes para outros times na tabela. Se o arquivo estiver acima de 30 KB, otimize antes no <em>SVGOMG</em> ou simplifique os nós no Inkscape/Figma.</p>
        </div>
      `;

    case 'club-to-league':
      return `
        <div class="manual-section">
          <h4>🚀 Como colocar o clube criado na Oficina dentro do campeonato</h4>
          <ol class="manual-list">
            <li>Na <strong>🎨 Oficina de Escudos</strong>, crie ou edite seu clube (Nome, Sigla única de 3–4 letras, Cidade/UF, Divisão, Força e Escudo procedural ou SVG próprio).</li>
            <li>Clique no botão verde <strong>📥 Enviar Clube para o Jogo</strong> (disponível na barra superior ou no card de preview do clube).</li>
            <li>Escolha o modo de envio:
              <ul class="manual-sublist">
                <li><strong>🚀 Iniciar Novo Universo com este Clube (Recomendado):</strong> escolha em qual divisão (Séries A–D) ele vai estrear e qual dos 20 clubes daquela série ele substituirá. O jogo abre direto na <strong>Tela Clássica de Seleção</strong> com o seu clube em destaque pronto para dar o pontapé inicial em 2026!</li>
                <li><strong>🔄 Atualizar Clube no Save Atual:</strong> substitui o nome, sigla, cidade e escudo de um time dentro do seu campeonato já em andamento, preservando toda a tabela, calendário e histórico.</li>
              </ul>
            </li>
          </ol>
        </div>

        <div class="manual-section">
          <h4>💡 Dica: usando o pacote completo de 80 clubes</h4>
          <p>Se você editou vários times (ou montou uma liga personalizada inteira com 80 clubes — 20 por série), clique em <strong>💾 Exportar JSON</strong> na Oficina. Depois, no jogo principal, abra <strong>⚙️ Configurações → 📦 Importar Clube ou Pack de Liga (.json)</strong> para iniciar um universo inteiro com o seu catálogo!</p>
        </div>
      `;

    case 'save-packs':
      return `
        <div class="manual-section">
          <h4>📦 Os 3 tipos de arquivo .json no GolManager</h4>
          <ul class="manual-list">
            <li><strong>💾 Save Completo do Campeonato:</strong> exportado em <em>⚙️ Configurações</em> no jogo. Guarda temporada atual, rodadas jogadas, Copa, Supercopa, recordes e todo o histórico de anos anteriores.</li>
            <li><strong>🛡️ Clube Único (.json):</strong> exportado na Oficina (botão <em>Exportar Clube</em>). Guarda apenas os dados e o escudo (inclusive SVG próprio) de um único time, ideal para guardar seus times favoritos ou trocar com amigos.</li>
            <li><strong>📚 Pack de Liga (.json):</strong> exportado na Oficina (<em>Exportar JSON</em>). Contém a lista completa de 80 clubes (20 por série) para iniciar um novo universo personalizado em <em>⚙️ Configurações</em>.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>🧠 Armazenamento no navegador (localStorage)</h4>
          <p>Seu campeonato é salvo automaticamente no navegador (chave isolada do rascunho da Oficina). Acompanhe a barra de uso em <strong>⚙️ Configurações</strong> e exporte um backup <code>.json</code> periodicamente se quiser guardar seu save fora do navegador ou jogar em outro aparelho.</p>
        </div>
      `;

    case 'overview':
    default:
      return `
        <div class="manual-section">
          <h4>🏟️ Estrutura do Campeonato (80 Clubes)</h4>
          <ul class="manual-list">
            <li><strong>4 Divisões (Séries A, B, C e D):</strong> 20 clubes em cada série jogando em turno e returno (<strong>38 rodadas</strong>).</li>
            <li><strong>Acesso e Rebaixamento:</strong> o <strong>G4</strong> (1º ao 4º) das Séries B, C e D sobe; o <strong>Z4</strong> (17º ao 20º) das Séries A, B e C cai.</li>
            <li><strong>Calendário Unificado:</strong> <strong>46 datas</strong> por ano intercalando as 38 rodadas de liga com as 7 fases da Copa Nacional e encerrando com a Supercopa Nacional.</li>
          </ul>
        </div>

        <div class="manual-section">
          <h4>⭐ Escolher Clube vs. Modo Comissário</h4>
          <p>Antes de iniciar uma nova temporada/universo, você escolhe o clube que deseja acompanhar na <strong>Tela Clássica de Seleção</strong> (passando o mouse ou tocando nos escudos para ver força, dificuldade e expectativa). Também é possível trocar de clube ou alternar para o <strong>👁️ Modo Comissário</strong> (observar todas as ligas sem destaque fixo) a qualquer momento clicando no clube na barra superior.</p>
        </div>

        <div class="manual-section">
          <h4>▶️ Simulação, Ao Vivo e Navegação por Datas</h4>
          <ul class="manual-list">
            <li><strong>▶ Simular Rodada:</strong> resolve a data atual instantaneamente e mantém os placares visíveis na Central.</li>
            <li><strong>📺 Assistir Ao Vivo:</strong> acompanha os gols de 0' a 90' com som e velocidade ajustável (1x, 2x ou 4x, memorizada na sessão).</li>
            <li><strong>Controles <code>&lt; &gt;</code> e <code>↩ Atual</code>:</strong> permitem consultar resultados passados ou datas futuras do calendário sem travar a simulação.</li>
            <li><strong>Evolução Anual:</strong> na virada de temporada, os clubes evoluem ou perdem força (faixa 44–92) conforme títulos, acessos, rebaixamentos e o nível da divisão.</li>
          </ul>
        </div>
      `;
  }
}

/**
 * Gera o HTML completo do Modal do Sistema de Manuais (📖).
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
    >${t.shortLabel}</button>
  `).join('');

  return `
    <div class="modal-header manual-modal-header">
      <div>
        <h3 style="font-size:17px; font-weight:800;">📖 Manual do GolManager</h3>
        <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${active.subtitle}</div>
      </div>
      <button type="button" class="modal-close" data-action="close-modal" data-manual-close="true">✕</button>
    </div>

    <div class="manual-tabs">${tabsHtml}</div>

    <div class="manual-body">
      <h3 class="manual-topic-heading">${active.title}</h3>
      ${renderTopicBody(active.id)}
    </div>
  `;
}