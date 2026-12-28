/* ==========================================================================
   HISTÓRIAS DO MODO CARREIRA (Sprint 14.2 — v1.8.0)
   Textos e efeitos dos eventos. Quem dispara e aplica é js/career.js.
   Módulo puro: sem DOM e sem estado.
   ========================================================================== */

/** Valores de dinheiro das histórias, na escala da divisão: [—, pequeno, médio, grande]. */
export function getStoryAmounts(eco) {
  const scale = (value, min) => Math.max(min, Math.round((value * eco.marketScale) / 10) * 10);
  return [0, scale(420, 70), scale(780, 120), scale(1150, 160)];
}

/**
 * Histórias de cada marco do ano. `eco` é a economia da divisão e `formatCash`, o texto do dinheiro:
 * vêm de js/career.js por parâmetro, para este arquivo não depender dele.
 */
export function buildMilestoneEventCatalog(club, eco, formatCash) {
  const [, smallCost, medCost, bigBonus] = getStoryAmounts(eco);
  const cName = club ? club.name : 'seu clube';

  return {
    preseason: [
      {
        id: 'pre_camp',
        milestone: 'preseason',
        tag: 'PRÉ-TEMPORADA',
        title: 'Planejamento da Pré-Temporada',
        summary: `A diretoria do ${cName} pergunta qual será o foco da preparação antes da bola rolar oficialmente.`,
        options: [
          {
            id: 'a',
            label: `Retiro fechado de alta intensidade (-${formatCash(medCost)})`,
            hint: '+1,2 força por 5 jogos e +2 Moral, mas pesa no caixa.',
            cashDelta: -medCost,
            moraleDelta: 2,
            trustDelta: 3,
            effect: { id: 'pre_boost', label: 'Pré-temporada Forte', kind: 'boost', strDelta: 1.2, roundsLeft: 5 }
          },
          {
            id: 'b',
            label: `Excursão de amistosos comerciais (+${formatCash(smallCost)})`,
            hint: 'Reforça o caixa inicial, mas time larga um pouco pesado (-0,8 força por 4 jogos).',
            cashDelta: smallCost,
            moraleDelta: 0,
            trustDelta: 2,
            effect: { id: 'pre_tired', label: 'Viagem Desgastante', kind: 'fatigue', strDelta: -0.8, roundsLeft: 4 }
          },
          {
            id: 'c',
            label: 'Treinos táticos internos no clube',
            hint: 'Custo zero e rende a carta "Treino Fechado" para usar quando quiser.',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: 0,
            grantCard: 'treino_fechado'
          }
        ]
      },
      {
        id: 'pre_fans_demand',
        milestone: 'preseason',
        tag: 'PRÉ-TEMPORADA',
        title: 'Pressão da Torcida por Futebol Ofensivo',
        summary: `Faixas no muro do CT do ${cName} cobram um time corajoso nesta temporada e rejeitam retranca.`,
        options: [
          {
            id: 'a',
            label: 'Assumir o compromisso ofensivo',
            hint: 'Postura "Retranca" vetada por 8 jogos, mas +3 Moral, +4 Confiança e +0,8 força por 6 jogos.',
            cashDelta: 0,
            moraleDelta: 3,
            trustDelta: 4,
            effect: { id: 'veto_retranca', label: 'Pacto Ofensivo (Sem Retranca)', kind: 'veto', strDelta: 0.8, vetoedTactic: 'retranca', roundsLeft: 8 }
          },
          {
            id: 'b',
            label: 'Reunião diplomática com lideranças',
            hint: 'Acalma o ambiente e garante a carta "Blindagem Política".',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: 2,
            grantCard: 'blindagem_politica'
          },
          {
            id: 'c',
            label: 'Fechar os portões e blindar a comissão',
            hint: 'Confiança cai -3, mas garante foco absoluto (+1,0 força por 4 jogos).',
            cashDelta: 0,
            moraleDelta: 0,
            trustDelta: -3,
            effect: { id: 'closed_gates', label: 'Vestiário Blindado', kind: 'boost', strDelta: 1.0, roundsLeft: 4 }
          }
        ]
      },
      {
        id: 'pre_youth_gem',
        milestone: 'preseason',
        tag: 'PRÉ-TEMPORADA',
        title: 'Joia da Base Chama Atenção nos Treinos',
        summary: `Um garoto do sub-20 destruiu nos coletivos do ${cName} e já despertou sondagens imediatas.`,
        options: [
          {
            id: 'a',
            label: 'Integrar direto ao time titular',
            hint: 'Dá gás novo ao elenco (+2 Moral e +0,9 força por 5 jogos).',
            cashDelta: 0,
            moraleDelta: 2,
            trustDelta: 3,
            effect: { id: 'youth_spark', label: 'Fôlego da Base', kind: 'boost', strDelta: 0.9, roundsLeft: 5 }
          },
          {
            id: 'b',
            label: `Negociar porcentagem antecipada (+${formatCash(medCost)})`,
            hint: 'Engorda o caixa logo no início, mas torcida chia um pouco (-1 Moral).',
            cashDelta: medCost,
            moraleDelta: -1,
            trustDelta: 2
          },
          {
            id: 'c',
            label: 'Fazer trabalho especial de lapidação',
            hint: 'Sem custo e rende a carta "Bicho de Vestiário" para um jogo decisivo.',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: 1,
            grantCard: 'bicho_vestiario'
          }
        ]
      }
    ],

    midseason: [
      {
        id: 'mid_star_injury',
        milestone: 'midseason',
        tag: 'VIRADA DE TURNO',
        title: 'Craque do Time Sente Lesão Muscular!',
        summary: `O principal jogador do ${cName} saiu mancado do treino na virada do turno. O DM aguarda sua decisão.`,
        options: [
          {
            id: 'a',
            label: `Tratamento de ponta em clínica externa (-${formatCash(medCost)})`,
            hint: 'Reduz a baixa para apenas 2 jogos (-0,7 força) e preserva a Moral.',
            cashDelta: -medCost,
            moraleDelta: 1,
            trustDelta: 1,
            effect: { id: 'star_injury', label: 'Craque no DM (Curto)', kind: 'injury', strDelta: -0.7, roundsLeft: 2 }
          },
          {
            id: 'b',
            label: 'Recuperação convencional e improviso tático',
            hint: 'Custo zero: desfalque por 5 jogos (-1,5 força), mas rende a carta "DM Relâmpago".',
            cashDelta: 0,
            moraleDelta: -1,
            trustDelta: 0,
            grantCard: 'dm_relampago',
            effect: { id: 'star_injury', label: 'Craque Lesionado', kind: 'injury', strDelta: -1.5, roundsLeft: 5 }
          },
          {
            id: 'c',
            label: 'Forçar infiltração e jogar no sacrifício',
            hint: 'Sem queda de força imediata, mas elenco se irrita (-3 Moral) e diretoria cobra (-3 Confiança).',
            cashDelta: 0,
            moraleDelta: -3,
            trustDelta: -3
          }
        ]
      },
      {
        id: 'mid_tactic_read',
        milestone: 'midseason',
        tag: 'VIRADA DE TURNO',
        title: 'Rivais Decifraram Seu Esquema Preferido',
        summary: `Analistas do Jogada! publicaram um dossiê expondo o padrão tático do ${cName}. Os adversários já marcam a jogada.`,
        options: [
          {
            id: 'a',
            label: 'Reinventar o time sem o esquema manjado',
            hint: 'Postura "Ofensivo" bloqueada por 7 jogos, mas surpresa tática dá +1,1 força por 6 jogos e carta "Pressão de Bastidores".',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: 2,
            grantCard: 'bastidores',
            effect: { id: 'veto_ofensivo', label: 'Reinventando o Esquema (Sem Ofensivo)', kind: 'veto', strDelta: 1.1, vetoedTactic: 'ofensivo', roundsLeft: 7 }
          },
          {
            id: 'b',
            label: `Contratar consultoria de análise de desempenho (-${formatCash(smallCost)})`,
            hint: 'Mantém todas as táticas livres e ainda soma +0,8 força por 5 jogos.',
            cashDelta: -smallCost,
            moraleDelta: 1,
            trustDelta: 2,
            effect: { id: 'analyst_boost', label: 'Ajuste de Análise', kind: 'boost', strDelta: 0.8, roundsLeft: 5 }
          },
          {
            id: 'c',
            label: 'Bancada de confiança: "Ninguém para nosso estilo"',
            hint: 'Economiza caixa, mas rivais exploram o padrão (-1,0 força por 4 jogos).',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: -2,
            effect: { id: 'predictable', label: 'Esquema Manjado', kind: 'debuff', strDelta: -1.0, roundsLeft: 4 }
          }
        ]
      },
      {
        id: 'mid_dressing_room',
        milestone: 'midseason',
        tag: 'VIRADA DE TURNO',
        title: 'Clima Quente no Vestiário',
        summary: `Uma discussão entre titulares após o último treino vazou para a rádio Transatlântica 100,3.`,
        options: [
          {
            id: 'a',
            label: 'Churrasco de integração e conversa franca',
            hint: `Pequeno custo (-${formatCash(smallCost)}), recupera +3 Moral e acalma a diretoria.`,
            cashDelta: -smallCost,
            moraleDelta: 3,
            trustDelta: 2
          },
          {
            id: 'b',
            label: 'Aplicar multa disciplinar exemplar',
            hint: `Gera receita (+${formatCash(smallCost)}) e agrada a diretoria (+3 Confiança), mas esfria o grupo (-2 Moral).`,
            cashDelta: smallCost,
            moraleDelta: -2,
            trustDelta: 3
          },
          {
            id: 'c',
            label: 'Usar a cobrança como combustível',
            hint: 'Sem mexer no caixa; rende a carta "Palestra de Vestiário".',
            cashDelta: 0,
            moraleDelta: 0,
            trustDelta: 0,
            grantCard: 'palestra_fogo'
          }
        ]
      }
    ],

    final_stretch: [
      {
        id: 'end_bicho_sprint',
        milestone: 'final_stretch',
        tag: 'RETA FINAL',
        title: 'Últimas Rodadas: Bicho Extra na Mesa!',
        summary: `A reta decisiva da temporada chegou para o ${cName}. O capitão sondou a diretoria sobre premiação por desempenho.`,
        options: [
          {
            id: 'a',
            label: `Liberar bicho gordo pela reta final (-${formatCash(medCost)})`,
            hint: 'Elenco voa nos jogos decisivos (+1,5 força por 4 jogos e +2 Moral).',
            cashDelta: -medCost,
            moraleDelta: 2,
            trustDelta: 2,
            effect: { id: 'bicho_final', label: 'Bicho da Reta Final', kind: 'boost', strDelta: 1.5, roundsLeft: 4 }
          },
          {
            id: 'b',
            label: 'Apelar à história e à camisa do clube',
            hint: 'Custo zero e garante a carta "Bicho de Vestiário" para o jogo mais quente.',
            cashDelta: 0,
            moraleDelta: 1,
            trustDelta: 1,
            grantCard: 'bicho_vestiario'
          },
          {
            id: 'c',
            label: 'Recusar bicho: "Salário em dia já é obrigação"',
            hint: 'Protege o caixa e agrada conselheiros (+3 Confiança), mas derruba o humor (-2 Moral).',
            cashDelta: 0,
            moraleDelta: -2,
            trustDelta: 3
          }
        ]
      },
      {
        id: 'end_jogada_cover',
        milestone: 'final_stretch',
        tag: 'RETA FINAL',
        title: 'Polêmica na Capa do Jornal Jogada!',
        summary: `A coluna "Bico na Canela" provocou o ${cName} chamando o time de "cavalo paraguaio" antes das rodadas finais.`,
        options: [
          {
            id: 'a',
            label: 'Colar a capa no vestiário e partir pra cima!',
            hint: 'Postura "Contra-ataque" vetada por 4 jogos, mas +3 Moral e +1,3 força pela garra.',
            cashDelta: 0,
            moraleDelta: 3,
            trustDelta: 2,
            effect: { id: 'jogada_fury', label: 'Mordidos com o Jogada! (Sem Contra-atq)', kind: 'veto', strDelta: 1.3, vetoedTactic: 'contra_ataque', roundsLeft: 4 }
          },
          {
            id: 'b',
            label: 'Lei do silêncio e foco nos bastidores',
            hint: 'Ganha a carta "Pressão de Bastidores" sem expor o elenco.',
            cashDelta: 0,
            moraleDelta: 0,
            trustDelta: 2,
            grantCard: 'bastidores'
          },
          {
            id: 'c',
            label: `Ação de marketing em resposta ao jornal (+${formatCash(smallCost)})`,
            hint: 'Transforma a zoeira em venda de camisas e engorda o caixa.',
            cashDelta: smallCost,
            moraleDelta: 1,
            trustDelta: 3
          }
        ]
      },
      {
        id: 'end_big_offer',
        milestone: 'final_stretch',
        tag: 'RETA FINAL',
        title: 'Proposta Irrecusável por Titular na Reta Final',
        summary: `Um clube estrangeiro oferece ${formatCash(bigBonus)} à vista por um titular do ${cName} antes das últimas rodadas.`,
        options: [
          {
            id: 'a',
            label: `Vender agora e encher o cofre (+${formatCash(bigBonus)})`,
            hint: 'Alivia qualquer dívida (+5 Confiança), mas time perde força na reta final (-1,6 força por 4 jogos).',
            cashDelta: bigBonus,
            moraleDelta: -2,
            trustDelta: 5,
            effect: { id: 'late_sale', label: 'Desmanche na Reta Final', kind: 'market', strDelta: -1.6, roundsLeft: 4 }
          },
          {
            id: 'b',
            label: 'Bater o pé e segurar até o fim do ano',
            hint: 'Elenco fecha com você (+2 Moral) e garante a carta "Blindagem Política".',
            cashDelta: 0,
            moraleDelta: 2,
            trustDelta: 1,
            grantCard: 'blindagem_politica'
          },
          {
            id: 'c',
            label: `Cobrir a oferta com bônus de permanência (-${formatCash(smallCost)})`,
            hint: 'Titular fica voando (+1,1 força por 4 jogos e +2 Moral).',
            cashDelta: -smallCost,
            moraleDelta: 2,
            trustDelta: 0,
            effect: { id: 'kept_star', label: 'Elenco Fechado até o Fim', kind: 'boost', strDelta: 1.1, roundsLeft: 4 }
          }
        ]
      }
    ]
  };
}

const GALA_TAG = 'GALA DOS CAMPEÕES';

function galaOption(id, label, effectText, grantCard, cardName, moraleDelta, trustDelta) {
  return {
    id,
    label,
    hint: `${effectText}${effectText ? ' e a' : 'Rende a'} carta "${cardName}" para o próximo ano.`,
    cashDelta: 0,
    moraleDelta,
    trustDelta,
    grantCard
  };
}

/** Discurso da Gala (semana 51), conforme o ano do clube: champion, promoted, relegated ou ordinary. */
export function buildGalaEvent(club, situation) {
  const stories = {
    champion: {
      title: 'Discurso de Campeão',
      summary: `O ${club.name} levantou taça neste ano, e o mestre de cerimônias chama você ao palco. O último discurso durou 40 minutos, e metade da plateia já pediu a conta.`,
      options: [
        galaOption('a', 'Dedicar a taça ao grupo', '+2 Moral', 'palestra_fogo', 'Palestra de Vestiário', 2, 0),
        galaOption('b', 'Agradecer à Diretoria, nome por nome', '+3 Confiança', 'bastidores', 'Pressão de Bastidores', 0, 3),
        galaOption('c', 'Prometer outra taça e largar o microfone', '-2 Confiança', 'espirito_copa', 'Espírito de Copa', 0, -2)
      ]
    },
    promoted: {
      title: 'A Mesa do Fundo Subiu',
      summary: `Há um ano, o ${club.name} nem foi convidado. Agora subiu de série e ganhou mesa perto do palco, coladinha na cozinha.`,
      options: [
        galaOption('a', 'Avisar que a próxima mesa será na frente do palco', '+1 Moral', 'bicho_vestiario', 'Bicho de Vestiário', 1, 0),
        galaOption('b', 'Pedir ingresso barato para quem veio de longe', '+2 Moral, -1 Confiança', 'ingresso_barato', 'Ingresso a Preço de Pão', 2, -1),
        galaOption('c', 'Agradecer à cozinha, que foi quem serviu primeiro', '+2 Confiança', 'treino_fechado', 'Treino Fechado', 0, 2)
      ]
    },
    relegated: {
      title: 'Mesa ao Lado da Saída',
      summary: `O ${club.name} caiu, e puseram vocês na mesa colada à porta. O garçom perguntou se era para dividir a conta.`,
      options: [
        galaOption('a', 'Assumir a culpa no microfone', '+3 Confiança, -1 Moral', 'bastidores', 'Pressão de Bastidores', -1, 3),
        galaOption('b', 'Prometer a volta em um ano', '+2 Moral, -1 Confiança', 'palestra_fogo', 'Palestra de Vestiário', 2, -1),
        galaOption('c', 'Sair de fininho antes da sobremesa', '', 'treino_fechado', 'Treino Fechado', 0, 0)
      ]
    },
    ordinary: {
      title: 'Troféu de Time Que Deu Trabalho',
      summary: `Sem taça neste ano, o ${club.name} foi lembrado numa categoria nova. O troféu é de acrílico e já veio com uma lasca.`,
      options: [
        galaOption('a', 'Oferecer o prêmio à torcida', '+1 Moral', 'ingresso_barato', 'Ingresso a Preço de Pão', 1, 0),
        galaOption('b', 'Cutucar o campeão no microfone', '+2 Moral, -2 Confiança', 'bicho_vestiario', 'Bicho de Vestiário', 2, -2),
        galaOption('c', 'Pular o discurso e negociar no cafezinho', '+2 Confiança', 'bastidores', 'Pressão de Bastidores', 0, 2)
      ]
    }
  };
  return { id: `gala_${situation}`, milestone: 'gala', tag: GALA_TAG, ...stories[situation] };
}
