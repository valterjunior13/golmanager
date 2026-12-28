/* ==========================================================================
   CAMADA DE INTERFACE DO MODO CARREIRA (ABA DIRETORIA & MODAIS v1.0)
   Módulo puro de renderização HTML: aba Diretoria, faixa de resumo na Central,
   indicadores da Prancheta ao Vivo e modais de Evento, Audiência, Demissão
   e Negociação de Troca de Clube.
   ========================================================================== */

import {
  INITIAL_YEAR,
  DIV_NAMES,
  CAREER_CONFIG,
  TACTICS_CONFIG
} from './config.js';
import { renderCrest } from './crests.js';
import {
  escapeHtml,
  renderIcon
} from './icons.js';
import {
  getClubById,
  getSortedStandings
} from './engine.js';
import {
  ensureCareerState,
  formatCash,
  getCardBlockReason,
  getMissingCash,
  isPureMode,
  getUpgradeCost,
  getDivEconomy,
  getRoundCost,
  getCareerMatchModifiers,
  evaluateClubTransferEligibility,
  computeManagerReputation
} from './career.js';
import { BROADCAST_LEVELS, getBroadcastLevel, getNextGear, getOwnedLevel } from './broadcast.js';
import { getRaisePressure } from './finance.js';
import { renderCashBookHtml, renderSponsorSectionHtml, renderStadiumCardHtml } from './finance-ui.js';
import { getStoryProgress } from './story-planner.js';
import { getBoardVerdict, getGoalsProgress, getYearRequests } from './board-goals.js';

function getTrustTone(trust) {
  if (trust >= 60) return { cls: 'good', color: 'var(--pitch)', label: 'Estável' };
  if (trust >= 35) return { cls: 'warn', color: 'var(--gold)', label: 'Observação' };
  if (trust > CAREER_CONFIG.criticalTrustThreshold) return { cls: 'bad', color: 'var(--red)', label: 'Pressionado' };
  return { cls: 'bad', color: 'var(--red)', label: 'Risco de Demissão!' };
}

function getMoraleTone(morale) {
  if (morale >= 4) return { cls: 'good', color: 'var(--pitch)', label: 'Em Alta' };
  if (morale >= -2) return { cls: 'warn', color: 'var(--blue)', label: 'Normal' };
  return { cls: 'bad', color: 'var(--red)', label: 'Vestiário Tenso' };
}

/* ==========================================================================
   1. FAIXA COMPACTA NO CARD DO CLUBE (CENTRAL DA RODADA)
   ========================================================================== */
export function renderCareerMiniStripHtml(state) {
  if (!state || state.followedClubId === null || isPureMode(state)) return '';
  const career = ensureCareerState(state);
  if (!career) return '';

  const trustInfo = getTrustTone(career.boardTrust);
  const moraleInfo = getMoraleTone(career.morale);
  const cashCls = career.cash < 0 ? 'bad' : 'good';
  const moraleSign = career.morale > 0 ? `+${career.morale}` : String(career.morale);
  const armedCard = career.activeMatchCard ? CAREER_CONFIG.cardsCatalog[career.activeMatchCard] : null;
  const mods = getCareerMatchModifiers(state, state.followedClubId);

  let urgentBtn = `<button type="button" class="btn btn-sm" data-action="switch-tab" data-tab="board">${renderIcon('briefcase', { size: 15 })} Diretoria</button>`;
  if (career.firedState) {
    urgentBtn = `<button type="button" class="btn btn-sm btn-danger" data-action="open-fired-modal">${renderIcon('warning', { size: 15 })} Ver Propostas</button>`;
  } else if (career.pendingHearing) {
    urgentBtn = `<button type="button" class="btn btn-sm btn-danger" data-action="open-board-hearing">${renderIcon('warning', { size: 15 })} Audiência!</button>`;
  } else if (career.pendingEvent) {
    urgentBtn = `<button type="button" class="btn btn-sm btn-gold" data-action="open-career-event">${renderIcon('briefcase', { size: 15 })} Decisão Pendente</button>`;
  }

  return `
    <div class="career-mini-strip">
      <div class="career-mini-metrics">
        <span class="career-pill ${trustInfo.cls}" title="Confiança da Diretoria (${trustInfo.label})">
          ${renderIcon('briefcase', { size: 14 })} Confiança: <strong class="num">${career.boardTrust}%</strong>
        </span>
        <span class="career-pill ${moraleInfo.cls}" title="Moral do Grupo (${moraleInfo.label})">
          ${renderIcon('morale', { size: 14 })} Moral: <strong class="num">${moraleSign}</strong>
        </span>
        <span class="career-pill ${cashCls}" title="Saldo em Caixa">
          ${renderIcon('coin', { size: 14 })} Clube: <strong class="num">${formatCash(career.cash)}</strong>
        </span>
        ${armedCard
          ? `<span class="career-pill card-armed" title="${escapeHtml(armedCard.summary)}">${renderIcon('card', { size: 14 })} ${escapeHtml(armedCard.name)}</span>`
          : `<span class="career-pill" title="Cartas na mão">${renderIcon('card', { size: 14 })} Cartas: <strong class="num">${career.cards.length}/${CAREER_CONFIG.maxCardsInHand}</strong></span>`}
        ${mods && mods.vetoedTactic && TACTICS_CONFIG[mods.vetoedTactic]
          ? `<span class="career-pill bad" title="Postura bloqueada por evento temporário">${renderIcon('warning', { size: 14 })} Sem ${escapeHtml(TACTICS_CONFIG[mods.vetoedTactic].shortName)}</span>`
          : ''}
      </div>
      ${urgentBtn}
    </div>`;
}

/* ==========================================================================
   2. FAIXA DE CARTA ARMADA & VETO TÁTICO NA PRANCHETA AO VIVO
   ========================================================================== */
export function renderMatchCareerStripHtml(session) {
  if (!session) return '';
  const pills = [];

  if (session.activeCardName) {
    pills.push(`
      <span class="career-pill card-armed">
        ${renderIcon('card', { size: 14 })} Carta Ativa: <strong>${escapeHtml(session.activeCardName)}</strong>
      </span>`);
  }
  if (session.vetoedTactic && TACTICS_CONFIG[session.vetoedTactic]) {
    pills.push(`
      <span class="career-pill bad">
        ${renderIcon('warning', { size: 14 })} Postura "${escapeHtml(TACTICS_CONFIG[session.vetoedTactic].shortName)}" vetada neste jogo
      </span>`);
  }
  if (session.careerStrDelta && Math.abs(session.careerStrDelta) >= 0.1) {
    const sign = session.careerStrDelta > 0 ? '+' : '';
    const cls = session.careerStrDelta > 0 ? 'good' : 'bad';
    pills.push(`
      <span class="career-pill ${cls}" title="Impacto combinado de Moral, CT, Carta e Eventos (teto ±4,5)">
        ${renderIcon('briefcase', { size: 14 })} Gestão: <strong class="num">${sign}${session.careerStrDelta.toFixed(1)}</strong>
      </span>`);
  }

  if (pills.length === 0) return '';
  return `<div class="match-career-strip">${pills.join('')}</div>`;
}

/** Cartas de jogo da mão, para usar no pré-jogo. As de uso imediato ficam na Diretoria. */
export function renderPreMatchCardsHtml(state) {
  const career = ensureCareerState(state);
  if (!career) return '';
  const matchCards = (career.cards || [])
    .map((cardId, index) => ({ card: CAREER_CONFIG.cardsCatalog[cardId], index }))
    .filter(({ card }) => card && card.kind === 'match');
  if (matchCards.length === 0) return '';

  return `
    <div class="prematch-cards">
      <div class="prematch-section-title">${renderIcon('card', { size: 16 })} Cartas para este jogo</div>
      ${matchCards.map(({ card, index }) => {
        const blocked = getCardBlockReason(state, card);
        return `
        <div class="prematch-card-row">
          <span><strong>${escapeHtml(card.name)}:</strong> ${escapeHtml(card.summary)}</span>
          <button
            type="button"
            class="btn btn-sm"
            data-action="use-career-card"
            data-card-index="${index}"
            ${blocked ? `disabled title="${escapeHtml(blocked.text)}"` : ''}
          >Usar</button>
        </div>`;
      }).join('')}
    </div>`;
}

const GOAL_STATUS = {
  met: { iconKey: 'check', label: 'Cumprida' },
  missed: { iconKey: 'warning', label: 'Não deu' },
  open: { iconKey: 'clock', label: 'Em jogo' }
};

/** Lista das metas do ano com o andamento de cada uma. */
function renderGoalsList(goals) {
  return `
    <div class="goal-list">
      ${goals.map(goal => `
        <div class="goal-row is-${goal.status}">
          <span class="goal-status">${renderIcon(GOAL_STATUS[goal.status].iconKey, { size: 16 })} ${GOAL_STATUS[goal.status].label}</span>
          <strong class="goal-label">${escapeHtml(goal.label)}${goal.isMain ? ' <span class="goal-main">Principal</span>' : ''}</strong>
          <span class="goal-progress num">${escapeHtml(goal.progress)}</span>
        </div>`).join('')}
    </div>`;
}

/** Reunião de fim de ano: o balanço das metas e um pedido, que não é obrigatório. */
export function renderBoardReviewHtml(state) {
  const career = ensureCareerState(state);
  const goals = getGoalsProgress(state);
  const verdict = getBoardVerdict(goals);
  return `
    <section class="board-review" aria-label="Reunião de fim de ano">
      <div class="card-choice-head">
        <strong class="week-panel-title">Reunião de fim de ano: ${verdict.title}</strong>
        <span class="week-panel-text">${verdict.met} de ${goals.length} metas cumpridas. ${verdict.text}</span>
      </div>
      ${renderGoalsList(goals)}
      <span class="week-panel-text"><strong>Quer fazer um pedido para ${state.year + 1}?</strong> Escolha um, se quiser.</span>
      <div class="request-grid">
        ${getYearRequests(state).map(request => `
          <button type="button" class="request-btn ${career.yearRequest === request.id ? 'is-picked' : ''}" data-action="pick-year-request" data-request-id="${request.id}" aria-pressed="${career.yearRequest === request.id}" ${request.blocked ? 'disabled' : ''}>
            <strong>${request.label}${request.cash ? ` (${request.id === 'ousada' ? 'até ' : ''}+${formatCash(request.cash)})` : ''}</strong>
            <span>${request.hint}</span>
            ${request.blocked ? `<em>${request.blocked}</em>` : ''}
          </button>`).join('')}
      </div>
    </section>`;
}

/** Equipamento de transmissão: o que o técnico tem, o que usa e o próximo à venda. */
function renderBroadcastCardHtml(state, club) {
  const { career } = state;
  const owned = getOwnedLevel(career);
  const inUse = getBroadcastLevel(state);
  const next = getNextGear(career);
  const { salaryByDiv, prices } = CAREER_CONFIG.broadcast;
  const levels = BROADCAST_LEVELS.map(({ name, iconKey, desc }, level) => {
    const isNext = next?.level === level;
    let action = `<span class="week-panel-text">Primeiro, a ${BROADCAST_LEVELS[level - 1]?.name}. Custa ${formatCash(prices[level])}.</span>`;
    if (level === inUse) action = `<span class="goal-status is-on">${renderIcon('check', { size: 16 })} Em uso</span>`;
    else if (level <= owned) action = `<button type="button" class="btn btn-sm" data-action="choose-gear" data-level="${level}">Usar</button>`;
    else if (isNext) action = `<button type="button" class="btn btn-sm btn-primary" data-action="buy-gear" ${next.missing > 0 ? 'disabled' : ''}>${next.missing > 0 ? `Faltam ${formatCash(next.missing)}` : `Comprar por ${formatCash(next.price)}`}</button>`;
    return `
      <div class="gear-card ${level === inUse ? 'is-on' : level > owned ? 'is-locked' : ''}">
        <strong>${renderIcon(iconKey, { size: 22 })} ${name}</strong>
        <span class="week-panel-text">${desc}</span>
        ${action}
      </div>`;
  }).join('');
  return `
    <div class="card" id="broadcastCard">
      <div class="card-header">
        <div class="card-title">${renderIcon('tv', { size: 18 })} Sua Transmissão</div>
      </div>
      <div class="wallet-line">
        ${renderIcon('coin', { size: 28 })}
        <span>Seu bolso <strong class="num">${formatCash(career.managerStats.wallet)}</strong></span>
        <span class="week-panel-text">Você recebe ${formatCash(salaryByDiv[club.div])} por jogo. Este dinheiro é seu, não do clube.${career.firingEnabled ? '' : ' No Modo Livre, todas as TVs estão liberadas.'}</span>
      </div>
      <div class="gear-grid">${levels}</div>
    </div>`;
}

/* ==========================================================================
   3. ABA DIRETORIA (CONFIANÇA, MORAL, PATROCÍNIO, UPGRADES, CARTAS & MERCADO)
   ========================================================================== */
export function renderBoardTabHtml(state) {
  if (state.followedClubId === null) {
    return `
      <div class="card" style="text-align:center; padding:28px;">
        <p style="margin-bottom:12px; color:var(--text-muted);">Escolha um clube primeiro para abrir a Sala da Diretoria.</p>
        <button type="button" class="btn btn-primary" data-action="open-club-selector">${renderIcon('star-full', { size: 16 })} Escolher Clube</button>
      </div>`;
  }

  const career = ensureCareerState(state);
  const club = getClubById(state, career.clubId);
  if (!club) return '';

  const league = state.leagues[club.div];
  const sorted = league ? getSortedStandings(league, state.clubs) : [];
  const curPos = sorted.findIndex(r => r.clubId === club.id) + 1;
  const trustInfo = getTrustTone(career.boardTrust);
  const moraleInfo = getMoraleTone(career.morale);
  const moralePct = Math.round(((career.morale + 10) / 20) * 100);
  const moraleSign = career.morale > 0 ? `+${career.morale}` : String(career.morale);
  const roundCost = getRoundCost(career, club.div);
  const raise = getRaisePressure(career, getDivEconomy(club.div));
  const mods = getCareerMatchModifiers(state, club.id);
  const rep = computeManagerReputation(state);

  // Alertas prioritários (Demissão, Audiência ou Evento pendente)
  let alertBannerHtml = '';
  if (career.firedState) {
    alertBannerHtml = `
      <div class="board-alert-banner is-hearing">
        <div>
          <div class="board-alert-title">${renderIcon('warning', { size: 18 })} CICLO ENCERRADO NO ${escapeHtml(career.firedState.clubName.toUpperCase())}</div>
          <div class="board-alert-sub">Você foi demitido e tem 3 propostas concretas de novos clubes na mesa.</div>
        </div>
        <button type="button" class="btn btn-danger" data-action="open-fired-modal">${renderIcon('handshake', { size: 16 })} Avaliar 3 Propostas</button>
      </div>`;
  } else if (career.pendingHearing) {
    alertBannerHtml = `
      <div class="board-alert-banner is-hearing">
        <div>
          <div class="board-alert-title">${renderIcon('warning', { size: 18 })} AUDIÊNCIA EXTRAORDINÁRIA CONVOCADA!</div>
          <div class="board-alert-sub">${escapeHtml(career.pendingHearing.reason)}</div>
        </div>
        <button type="button" class="btn btn-danger" data-action="open-board-hearing">${renderIcon('briefcase', { size: 16 })} Encarar Diretoria</button>
      </div>`;
  } else if (career.pendingEvent) {
    alertBannerHtml = `
      <div class="board-alert-banner">
        <div>
          <div class="board-alert-title">${renderIcon('briefcase', { size: 18 })} ${career.pendingEvent.storyKind ? 'ACONTECEU NO CLUBE' : 'DECISÃO DE TEMPORADA'}: ${escapeHtml(career.pendingEvent.title)}</div>
          <div class="board-alert-sub">${escapeHtml(career.pendingEvent.summary)}</div>
        </div>
        <button type="button" class="btn btn-gold" data-action="open-career-event">${renderIcon('play', { size: 16 })} Tomar Decisão</button>
      </div>`;
  }

  const ultimatumHtml = career.ultimatum ? `
    <div class="ultimatum-banner">
      <span>${renderIcon('warning', { size: 16 })} <strong>ULTIMATO ATIVO:</strong> você precisa somar <strong>${career.ultimatum.pointsNeeded} pts</strong> nos próximos <strong>${career.ultimatum.gamesLeft}</strong> jogo(s) de liga (atual: <strong>${career.ultimatum.pointsEarned} pts</strong>).</span>
      <span class="career-pill bad">Pressão Máxima</span>
    </div>` : '';

  const storyHtml = career.story
    ? `<div class="effects-pills-row"><span class="effect-pill story">${renderIcon('newspaper', { size: 13 })} ${escapeHtml(getStoryProgress(career))}</span></div>`
    : '';

  const activeEffectsHtml = (career.activeEffects || []).length > 0
    ? `
      <div class="effects-pills-row">
        <span style="font-size:11.5px; font-weight:800; color:var(--text-muted);">Efeitos Ativos:</span>
        ${career.activeEffects.map(eff => {
          const cls = eff.vetoedTactic ? 'veto' : (eff.strDelta || 0) >= 0 ? 'pos' : 'neg';
          const deltaTxt = eff.strDelta ? ` (${eff.strDelta > 0 ? '+' : ''}${eff.strDelta} F)` : '';
          return `<span class="effect-pill ${cls}">${escapeHtml(eff.label)}${deltaTxt} • ${eff.roundsLeft}j</span>`;
        }).join('')}
      </div>`
    : '';

  // Upgrades de Estrutura (4 áreas, Nv 1..4)
  const upgradesHtml = Object.values(CAREER_CONFIG.upgrades).map(cfg => {
    const lvl = career.upgrades[cfg.id] || 1;
    const isMax = lvl >= cfg.maxLevel;
    const cost = getUpgradeCost(cfg.id, lvl, club.div);
    const canAfford = !isMax && cost !== null && career.cash >= cost;
    let pips = '';
    for (let i = 1; i <= cfg.maxLevel; i++) {
      pips += `<span class="upgrade-pip ${i <= lvl ? 'filled' : ''}"></span>`;
    }

    return `
      <div class="upgrade-card">
        <div style="display:flex; flex-direction:column; gap:6px;">
          <div class="upgrade-top">
            <span class="upgrade-name">${renderIcon(cfg.iconKey, { size: 17 })} ${escapeHtml(cfg.name)}</span>
            <span class="div-badge div-${Math.max(0, 4 - lvl)}">Nv. ${lvl}/${cfg.maxLevel}</span>
          </div>
          <div class="upgrade-pips">${pips}</div>
          <div class="upgrade-desc">${escapeHtml(cfg.effectLabel)}</div>
        </div>
        ${isMax
          ? `<button type="button" class="btn btn-sm" disabled>${renderIcon('check', { size: 14 })} Nível Máximo</button>`
          : `<button type="button" class="btn btn-sm ${canAfford ? 'btn-primary' : ''}" data-action="buy-upgrade" data-upgrade-id="${cfg.id}" ${canAfford ? '' : 'disabled'}>
              ${renderIcon('upgrade', { size: 14 })} Evoluir (${formatCash(cost)})
            </button>`}
      </div>`;
  }).join('');

  // Mão de Cartas (até 4) + Carta Armada
  const armedCard = career.activeMatchCard ? CAREER_CONFIG.cardsCatalog[career.activeMatchCard] : null;
  const armedHtml = armedCard ? `
    <div class="armed-card-box">
      <span>${renderIcon(armedCard.iconKey, { size: 17 })} <strong>ARMADA PARA O PRÓXIMO JOGO:</strong> ${escapeHtml(armedCard.name)} — ${escapeHtml(armedCard.summary)}</span>
      <span class="career-pill card-armed">Ativa</span>
    </div>` : '';

  const cardsHtml = (career.cards || []).length === 0
    ? '<div style="color:var(--text-muted); font-size:12.5px; padding:12px 4px;">Nenhuma carta na mão no momento. Escolha uma nas semanas 2 e 26 e ganhe outras nos eventos, no discurso da Gala e evoluindo a Base &amp; Scout!</div>'
    : `
      <div class="cards-hand-grid">
        ${career.cards.map((cid, idx) => {
          const card = CAREER_CONFIG.cardsCatalog[cid];
          if (!card) return '';
          const isMatch = card.kind === 'match';
          const blocked = getCardBlockReason(state, card);
          return `
            <div class="career-card-tile ${isMatch ? 'is-match' : 'is-instant'}">
              <div style="display:flex; flex-direction:column; gap:5px;">
                <span class="career-card-tag">${renderIcon(card.iconKey, { size: 13 })} ${escapeHtml(card.badge)}</span>
                <div class="career-card-name">${escapeHtml(card.name)}</div>
                <div class="career-card-desc">${escapeHtml(card.summary)}</div>
              </div>
              <button
                type="button"
                class="btn btn-sm ${isMatch ? 'btn-live' : 'btn-primary'}"
                data-action="use-career-card"
                data-card-index="${idx}"
                ${blocked ? `disabled title="${escapeHtml(blocked.text)}"` : ''}
              >
                ${renderIcon('card', { size: 14 })} ${blocked ? blocked.short : isMatch ? 'Armar p/ Próx. Jogo' : 'Usar Agora'}
              </button>
            </div>`;
        }).join('')}
      </div>`;

  // Mercado Abstrato (3 negociações por janela)
  const marketHtml = (career.marketOffers || []).map(off => {
    const isExpense = off.cashDelta < 0;
    const canAfford = !isExpense || career.cash >= Math.abs(off.cashDelta);
    const valTxt = off.cashDelta >= 0 ? `+${formatCash(off.cashDelta)}` : `-${formatCash(Math.abs(off.cashDelta))}`;
    return `
      <div class="market-card ${off.used ? 'is-used' : ''}">
        <div style="display:flex; flex-direction:column; gap:6px;">
          <span class="sponsor-tier-tag">${renderIcon(off.cashDelta >= 0 ? 'coin' : 'handshake', { size: 13 })} ${valTxt}</span>
          <div class="market-title">${escapeHtml(off.title)}</div>
          <div class="market-desc">${escapeHtml(off.desc)}</div>
        </div>
        <button
          type="button"
          class="btn btn-sm ${off.used ? '' : off.cashDelta >= 0 ? 'btn-gold' : 'btn-primary'}"
          data-action="execute-market-offer"
          data-offer-id="${escapeHtml(off.id)}"
          ${off.used || !canAfford ? 'disabled' : ''}
        >
          ${off.used ? 'Concluída nesta janela' : !canAfford ? 'Caixa Insuficiente' : 'Fechar Negócio'}
        </button>
      </div>`;
  }).join('');

  // Extrato Compacto (últimas 10 movimentações)
  const ledgerHtml = (career.ledger || []).length === 0
    ? '<div style="color:var(--text-muted); font-size:12px;">Sem movimentações registradas ainda.</div>'
    : `
      <div class="ledger-list">
        ${career.ledger.map(item => `
          <div class="ledger-row">
            <span>${escapeHtml(item.label)} <small style="color:var(--text-dim);">(${item.year})</small></span>
            <span class="ledger-delta num ${item.delta >= 0 ? 'pos' : 'neg'}">${item.delta >= 0 ? '+' : '-'}${formatCash(Math.abs(item.delta))}</span>
          </div>`).join('')}
      </div>`;

  return `
    <div class="board-stack">
      ${alertBannerHtml}
      ${ultimatumHtml}

      <section class="board-hero">
        <div class="board-hero-top">
          <div class="board-club-id">
            ${renderCrest(club, 52)}
            <div>
              <div class="board-club-name">${escapeHtml(club.name)}</div>
              <div class="board-club-meta">
                <span class="div-badge div-${club.div}">${DIV_NAMES[club.div]}</span>
                <span>Posição Atual: <strong>${curPos > 0 ? `${curPos}º` : '—'}</strong></span>
                <span>• Força <strong>${club.str}</strong>${mods && mods.strDelta !== 0 ? ` (${mods.strDelta > 0 ? '+' : ''}${mods.strDelta.toFixed(1)} gestão)` : ''}</span>
                <span>• Ano no Cargo: <strong>${career.seasonsAtClub}º</strong></span>
                <span>• Reputação: <strong>${rep}/99</strong></span>
              </div>
            </div>
          </div>
          <div class="board-hero-actions">
            <span class="snes-pill ${career.firingEnabled ? 'gold' : 'pitch'}">
              ${career.firingEnabled ? 'Modo Carreira (Demissão ON)' : 'Modo Livre (Sem Demissão)'}
            </span>
            <button type="button" class="btn btn-sm" data-action="open-club-selector">${renderIcon('handshake', { size: 15 })} Negociar Outro Clube</button>
            <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="career">${renderIcon('manual', { size: 15 })} Guia</button>
          </div>
        </div>

        <div class="board-kpi-grid">
          <div class="board-kpi-card">
            <span class="board-kpi-label">${renderIcon('briefcase', { size: 15 })} Confiança da Diretoria</span>
            <div class="board-kpi-value num" style="color:${trustInfo.color};">${career.boardTrust} / 100</div>
            <div class="board-meter-bar">
              <div class="board-meter-fill" style="width:${career.boardTrust}%; background:${trustInfo.color};"></div>
            </div>
            <span class="board-kpi-sub">${trustInfo.label}${!career.firingEnabled ? ' (imune no Modo Livre)' : ''}</span>
          </div>

          <div class="board-kpi-card">
            <span class="board-kpi-label">${renderIcon('penalty', { size: 15 })} Expectativa ${state.year}</span>
            <div class="board-kpi-value">${escapeHtml(career.expectation?.label || 'Meio de Tabela')}</div>
            <span class="board-kpi-sub">Meta do conselho: terminar até o <strong>${career.expectation?.targetPos || 12}º lugar</strong> na ${DIV_NAMES[club.div]}.</span>
          </div>

          <div class="board-kpi-card">
            <span class="board-kpi-label">${renderIcon('morale', { size: 15 })} Moral do Vestiário</span>
            <div class="board-kpi-value num" style="color:${moraleInfo.color};">${moraleSign} / +10</div>
            <div class="board-meter-bar">
              <div class="board-meter-fill" style="width:${moralePct}%; background:${moraleInfo.color};"></div>
            </div>
            <span class="board-kpi-sub">${moraleInfo.label} (${(career.morale * CAREER_CONFIG.moraleStrFactor) >= 0 ? '+' : ''}${(career.morale * CAREER_CONFIG.moraleStrFactor).toFixed(1)} força em campo)</span>
          </div>

          <div class="board-kpi-card">
            <span class="board-kpi-label">${renderIcon('coin', { size: 15 })} Caixa do Clube</span>
            <div class="board-kpi-value num" style="color:${career.cash < 0 ? 'var(--red)' : 'var(--pitch)'};">${formatCash(career.cash)}</div>
            <span class="board-kpi-sub">Folha e estrutura: <strong>-${formatCash(roundCost)}</strong> por rodada de liga${raise > 0 ? `, com ${formatCash(raise)} de aumento porque o cofre está cheio` : ''}.</span>
          </div>
        </div>

        ${storyHtml}
        ${activeEffectsHtml}
      </section>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('penalty', { size: 18 })} Metas de ${state.year}</div>
          <span style="font-size:12px; color:var(--text-muted);">Cada meta extra cumprida rende prêmio e Confiança no fim do ano</span>
        </div>
        ${renderGoalsList(getGoalsProgress(state))}
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('contract', { size: 18 })} Patrocínio Máster (${state.year})</div>
          <span style="font-size:12px; color:var(--text-muted);">${career.sponsor ? 'Contrato vigente até o fim do ano' : 'Escolha 1 proposta para financiar a temporada'}</span>
        </div>
        ${renderSponsorSectionHtml(career)}
      </div>

      ${renderCashBookHtml(state)}

      <div class="grid-equal">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${renderIcon('card', { size: 18 })} Mão de Cartas (${career.cards.length}/${CAREER_CONFIG.maxCardsInHand})</div>
            <span style="font-size:12px; color:var(--text-muted);">Máx. 1 carta de jogo ativa por partida</span>
          </div>
          ${armedHtml}
          ${cardsHtml}
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${renderIcon('upgrade', { size: 18 })} Estrutura &amp; Upgrades</div>
            <span style="font-size:12px; color:var(--text-muted);">Evolução permanente neste clube</span>
          </div>
          <div class="upgrades-grid">
            ${upgradesHtml}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('handshake', { size: 18 })} Mercado &amp; Gestão de Elenco (Abstrato)</div>
          <span style="font-size:12px; color:var(--text-muted);">Novas ofertas na Pré-temporada, Virada de Turno e Reta Final</span>
        </div>
        <div class="market-offers-grid">
          ${marketHtml}
        </div>
      </div>

      <div class="grid-equal">
        ${renderStadiumCardHtml(state, club)}

        <div class="card">
          <div class="card-header">
            <div class="card-title">${renderIcon('coin', { size: 18 })} Últimas Movimentações do Caixa</div>
          </div>
          ${ledgerHtml}
        </div>
      </div>

      ${renderBroadcastCardHtml(state, club)}

      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('history', { size: 18 })} Currículo do Técnico</div>
        </div>
        <div class="save-slot-stats">
          <div class="save-slot-stat">
            <span class="save-slot-stat-label">Clubes Comandados</span>
            <span class="save-slot-stat-value num">${career.managerStats?.clubsManaged || 1}</span>
          </div>
          <div class="save-slot-stat">
            <span class="save-slot-stat-label">Jogos (V / E / D)</span>
            <span class="save-slot-stat-value num">${career.managerStats?.matches || 0} (${career.managerStats?.wins || 0}/${career.managerStats?.draws || 0}/${career.managerStats?.losses || 0})</span>
          </div>
          <div class="save-slot-stat">
            <span class="save-slot-stat-label">Títulos na Carreira</span>
            <span class="save-slot-stat-value num">${career.managerStats?.titles || 0}</span>
          </div>
          <div class="save-slot-stat">
            <span class="save-slot-stat-label">Demissões</span>
            <span class="save-slot-stat-value num">${career.managerStats?.firings || 0}</span>
          </div>
        </div>
      </div>
    </div>`;
}

/* ==========================================================================
   4. MODAIS DO MODO CARREIRA (EVENTO, AUDIÊNCIA, DEMISSÃO & TRANSFERÊNCIA)
   ========================================================================== */
export function renderCareerEventModalHtml(state) {
  const career = ensureCareerState(state);
  const ev = career?.pendingEvent;
  const club = getClubById(state, career?.clubId);
  if (!ev || !club) return '';

  return `
    <div class="career-modal-wrap">
      <div class="modal-header" style="margin-bottom:0;">
        <h3>${renderIcon('briefcase', { size: 18 })} ${ev.storyKind ? 'Aconteceu no clube' : 'Decisão da Diretoria'} • ${escapeHtml(club.name)}</h3>
        <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="career">${renderIcon('manual', { size: 15 })} Ajuda</button>
      </div>

      <div class="career-event-hero">
        <span class="career-event-tag">${renderIcon('spark', { size: 13 })} ${escapeHtml(ev.tag || 'EVENTO DE TEMPORADA')} • ${ev.year}</span>
        <div class="career-event-title">${escapeHtml(ev.title)}</div>
        ${ev.recap ? `<p class="career-event-recap">${escapeHtml(ev.recap)}</p>` : ''}
        <p class="career-event-summary">${escapeHtml(ev.summary)}</p>
        <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">
          Caixa atual: <strong class="num">${formatCash(career.cash)}</strong> • Moral: <strong class="num">${career.morale > 0 ? `+${career.morale}` : career.morale}</strong> • Confiança: <strong class="num">${career.boardTrust}%</strong>
        </div>
      </div>

      <div class="career-options-list">
        ${ev.options.map((opt, idx) => {
          const missingCash = getMissingCash(career, ev, opt);
          return `
          <button type="button" class="career-option-btn" data-action="resolve-career-event" data-option-id="${escapeHtml(opt.id)}" ${missingCash > 0 ? 'disabled' : ''}>
            <div class="career-option-top">
              <span>${ev.options.length > 1 ? `${idx + 1}. ` : ''}${escapeHtml(opt.label)}</span>
              ${missingCash > 0 ? `<span class="career-option-missing">Faltam ${formatCash(missingCash)}</span>` : ''}
              ${opt.grantCard ? `<span class="career-card-tag">${renderIcon('card', { size: 12 })} +Carta</span>` : ''}
            </div>
            <div class="career-option-hint">${escapeHtml(opt.hint)}</div>
          </button>`;
        }).join('')}
      </div>
    </div>`;
}

export function renderBoardHearingModalHtml(state) {
  const career = ensureCareerState(state);
  const h = career?.pendingHearing;
  const club = getClubById(state, career?.clubId);
  if (!h || !club) return '';

  return `
    <div class="career-modal-wrap">
      <div class="modal-header" style="margin-bottom:0;">
        <h3>${renderIcon('warning', { size: 18 })} Audiência Extraordinária — ${escapeHtml(h.clubName)}</h3>
      </div>

      <div class="career-event-hero is-danger">
        <span class="career-event-tag">${renderIcon('warning', { size: 13 })} CARGO POR UM FIO • CONFIANÇA ${career.boardTrust}/100</span>
        <div class="career-event-title">O Conselho Quer Ouvir Sua Defesa!</div>
        <p class="career-event-summary">${escapeHtml(h.reason)} Escolha sua linha de argumentação para tentar reverter a demissão.</p>
      </div>

      <div class="career-options-list">
        ${h.options.map((opt, idx) => {
          const pct = Math.round((Number(opt.baseChance) || 0.45) * 100);
          const pctCls = pct >= 65 ? 'high' : pct >= 42 ? 'mid' : 'low';
          return `
            <button type="button" class="career-option-btn" data-action="resolve-board-hearing" data-option-id="${escapeHtml(opt.id)}">
              <div class="career-option-top">
                <span>${idx + 1}. ${escapeHtml(opt.label)}</span>
                <span class="hearing-chance-pill ${pctCls} num">Chance ~${pct}%</span>
              </div>
              <div class="career-option-hint">${escapeHtml(opt.hint)}</div>
            </button>`;
        }).join('')}
      </div>
    </div>`;
}

export function renderFiredModalHtml(state) {
  const career = ensureCareerState(state);
  const f = career?.firedState;
  if (!f) return '';

  const offersHtml = (f.offers || []).map(off => {
    const c = getClubById(state, off.clubId);
    if (!c) return '';
    return `
      <div class="fired-offer-card">
        ${renderCrest(c, 52)}
        <div style="font-size:15px; font-weight:900; line-height:1.2;">${escapeHtml(c.name)}</div>
        <div style="display:flex; align-items:center; gap:6px; font-size:12px;">
          <span class="div-badge div-${c.div}">${DIV_NAMES[c.div]}</span>
          <span>Força <strong>${c.str}</strong></span>
        </div>
        <div style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(off.pitch)}</div>
        <button type="button" class="btn btn-primary btn-sm" style="width:100%; margin-top:auto;" data-action="accept-firing-offer" data-club-id="${c.id}">
          ${renderIcon('handshake', { size: 15 })} Assumir Clube
        </button>
      </div>`;
  }).join('');

  return `
    <div class="career-modal-wrap">
      <div class="modal-header" style="margin-bottom:0;">
        <h3>${renderIcon('warning', { size: 18 })} Fim de Ciclo — Demitido do ${escapeHtml(f.clubName)}</h3>
      </div>

      <div class="career-event-hero is-danger">
        <span class="career-event-tag">${renderIcon('briefcase', { size: 13 })} DEMISSÃO • TEMPORADA ${f.year}</span>
        <div class="career-event-title">A Diretoria Decidiu Pela Mudança no Comando</div>
        <p class="career-event-summary">
          Após ${f.seasonsAtClub || 1} temporada(s) no ${escapeHtml(f.clubName)}, o conselho optou pela sua saída.
          Mas sua história neste universo continua: <strong>3 clubes procuraram seu empresário</strong> com propostas imediatas!
        </p>
      </div>

      <div class="fired-offers-grid">
        ${offersHtml}
      </div>

      <div class="season-summary-footer">
        <button type="button" class="btn btn-danger" data-action="reset-universe">
          ${renderIcon('trash', { size: 15 })} Encerrar Carreira e Iniciar Novo Universo (${INITIAL_YEAR})
        </button>
      </div>
    </div>`;
}

export function renderClubTransferModalHtml(state, targetClubId) {
  const check = evaluateClubTransferEligibility(state, targetClubId);
  const target = check.targetClub || getClubById(state, Number(targetClubId));
  const current = check.currentClub || getClubById(state, state.followedClubId);
  if (!target) return '';

  if (!check.allowed) {
    return `
      <div class="career-modal-wrap">
        <div class="modal-header" style="margin-bottom:0;">
          <h3>${renderIcon('handshake', { size: 18 })} Negociação Indisponível</h3>
          <button type="button" class="modal-close" data-action="close-modal">✕</button>
        </div>

        <div class="transfer-blocked-box">
          <strong>${renderIcon('warning', { size: 16 })} O ${escapeHtml(target.name)} fechou as portas no momento:</strong>
          <p style="margin-top:6px;">${escapeHtml(check.reason)}</p>
        </div>

        <div class="season-summary-footer">
          <button type="button" class="btn btn-primary" data-action="close-modal">Entendido</button>
        </div>
      </div>`;
  }

  const pctCls = check.chancePct >= 65 ? 'high' : check.chancePct >= 40 ? 'mid' : 'low';

  return `
    <div class="career-modal-wrap">
      <div class="modal-header" style="margin-bottom:0;">
        <h3>${renderIcon('handshake', { size: 18 })} Proposta de Transferência de Técnico</h3>
        <button type="button" class="modal-close" data-action="close-modal">✕</button>
      </div>

      <div class="transfer-versus">
        <div class="transfer-club-box">
          ${current ? renderCrest(current, 46) : ''}
          <strong>${current ? escapeHtml(current.name) : 'Atual'}</strong>
          ${current ? `<span class="div-badge div-${current.div}">${DIV_NAMES[current.div]} • F${current.str}</span>` : ''}
        </div>
        <div style="text-align:center;">
          ${renderIcon('swap', { size: 24 })}
          <div style="font-size:10.5px; font-weight:800; color:var(--text-muted); margin-top:4px;">PROPOSTA</div>
        </div>
        <div class="transfer-club-box">
          ${renderCrest(target, 46)}
          <strong>${escapeHtml(target.name)}</strong>
          <span class="div-badge div-${target.div}">${DIV_NAMES[target.div]} • F${target.str}</span>
        </div>
      </div>

      <div class="transfer-chance-box">
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
          <span>Reputação Atual: <strong class="num">${check.reputation || 60}/99</strong></span>
          <span class="hearing-chance-pill ${pctCls} num">Chance de Aceite: ${check.chancePct}%</span>
        </div>
        <p style="font-size:12.5px; color:var(--text-muted); line-height:1.45;">
          ${escapeHtml(check.summary)}
        </p>
        <p style="font-size:11.5px; color:var(--text-dim);">
          Se aceita, você assume o ${escapeHtml(target.name)} com caixa, patrocínio e metas zeradas para o novo clube (preservando todo o histórico do universo e seu currículo).
        </p>
      </div>

      <div class="season-summary-footer">
        <button type="button" class="btn" data-action="close-modal">Desistir da Conversa</button>
        <button type="button" class="btn btn-primary" data-action="confirm-club-transfer" data-club-id="${target.id}">
          ${renderIcon('handshake', { size: 16 })} Enviar Proposta ao ${escapeHtml(target.abbr)}
        </button>
      </div>
    </div>`;
}