/* ==========================================================================
   ABA RODADA DO PAINEL
   O ano inteiro, uma data por vez: jogos das ligas, da Copa e da Supercopa, o resultado do
   clube do jogador e a rodada assistida ao vivo quando ele não entra em campo.
   ========================================================================== */

import { DIV_NAMES } from './config.js';
import { renderSeasonStrip, renderUpcomingWeeks, getSpecialWeekSummary } from './calendar-ui.js';
import { renderCrest } from './crests.js';
import { getClubById, getCupFormat, getDateTag, getSortedStandings, isMatchDate } from './engine.js';
import { escapeHtml, renderIcon, renderTrophyIcon } from './icons.js';
import { findFollowedMatchOnDate, renderLiveMatchesHtml, renderMatchCard, renderPauseButtonInner } from './match-ui.js';
import { isLegacyUniverse } from './state.js';
import { getCentralViewDateIndex, getDefaultCentralDateIndex, renderStepperHtml, uiState } from './ui-state.js';

function renderLeagueSubtabs() {
  const allBtn = `<button type="button" class="subtab ${uiState.centralDiv === 'all' ? 'active' : ''}" data-action="set-central-div" data-div="all">Todas as Ligas</button>`;
  const divBtns = DIV_NAMES.map((name, i) =>
    `<button type="button" class="subtab ${uiState.centralDiv === i ? 'active' : ''}" data-action="set-central-div" data-div="${i}">${name}</button>`
  ).join('');
  return `<div class="subtabs">${allBtn}${divBtns}</div>`;
}

function renderLeagueRoundMatches(state, roundIdx) {
  if (uiState.centralDiv === 'all') {
    return `
      <div class="league-groups-stack">
        ${state.leagues.map(lg => {
          const roundMatches = lg.rounds[roundIdx] || [];
          return `
            <div class="league-group">
              <div class="league-group-header">
                <span class="div-badge div-${lg.div}">${lg.name}</span>
                <span class="league-group-meta">${roundIdx + 1}ª Rodada (${roundMatches.length} jogos)</span>
              </div>
              <div class="matches-list">
                ${roundMatches.map(m => renderMatchCard(state, m)).join('')}
              </div>
            </div>`;
        }).join('')}
      </div>`;
  }

  const league = state.leagues[uiState.centralDiv] || state.leagues[0];
  const roundMatches = league.rounds[roundIdx] || [];
  return `
    <div class="matches-list">
      ${roundMatches.map(m => renderMatchCard(state, m)).join('')}
    </div>`;
}

function getDateDescription(state, dateObj) {
  if (!dateObj) return '';
  if (!isMatchDate(dateObj)) return getSpecialWeekSummary(state, dateObj);
  if (dateObj.type === 'league') {
    return 'Todos os jogos das Séries A, B, C e D acontecem nesta data.';
  }
  if (dateObj.type === 'cup') {
    const cupFormat = getCupFormat(state);
    if (dateObj.stage === state.cup.stages.length - 1) {
      return 'Jogo único em campo neutro. Empate vai para os pênaltis.';
    }
    if (cupFormat.mode === '80-7' && dateObj.stage === 2) {
      return 'Jogo único eliminatório. Entrada dos 16 remanescentes da Série A, que jogam em casa.';
    }
    return 'Jogo único eliminatório. Clube de divisão superior (ou melhor ranqueado na mesma divisão) joga em casa.';
  }
  return 'Decisão única em campo neutro entre o Campeão da Série A e o Campeão da Copa.';
}

function renderDateNavigator(state, viewIdx, isCurrent) {
  return `
    <div class="date-nav-group">
      <button type="button" class="btn ${isCurrent ? '' : 'btn-primary'} btn-return-current" data-action="reset-central-date" ${isCurrent ? 'disabled' : ''} title="${isCurrent ? 'Você já está na data atual' : 'Voltar direto para a data atual'}">↩ Atual</button>
      ${renderStepperHtml({
        action: 'step-central-date',
        labelHtml: `${viewIdx + 1}/${state.calendar.length}`,
        labelClass: 'stepper-label--date-compact num',
        prev: 'Data anterior',
        next: 'Próxima data',
        isFirst: viewIdx <= 0,
        isLast: viewIdx >= state.calendar.length - 1,
        hasArrowKeys: true
      })}
    </div>`;
}

export function renderLegacyUniverseBanner(state) {
  if (!isLegacyUniverse(state) || uiState.legacyBannerDismissed) return '';
  return `
    <div class="legacy-banner">
      <div class="legacy-banner-text">
        ${renderIcon('info', { size: 17 })} <strong>Save legado detectado (${state.clubs.length} clubes • 4×8):</strong>
        seu campeonato antigo continua 100% jogável. Para estrear a expansão de <strong>80 clubes (4 Séries de 20, 38 rodadas e Copa em 7 fases)</strong>, salve um backup e inicie um novo universo.
      </div>
      <div class="legacy-banner-actions">
        <button type="button" class="btn btn-sm" data-action="export-save">${renderIcon('save', { size: 15 })} Backup</button>
        <button type="button" class="btn btn-sm btn-primary" data-action="start-80-universe">${renderIcon('spark', { size: 15 })} Iniciar 80 Clubes</button>
        <button type="button" class="btn btn-sm" data-action="dismiss-legacy-banner" title="Ocultar aviso nesta sessão">✕</button>
      </div>
    </div>`;
}

/** Título, etiqueta e linha de apoio da data em exibição. */
function getDateHeading(state, viewIdx, isCurrent) {
  const date = state.calendar[viewIdx];
  const isFinished = state.dateIndex >= state.calendar.length;
  const next = isFinished ? null : state.calendar[state.dateIndex];
  const nextText = next && `A seguir: ${getDateTag(state, state.dateIndex)} (${next.label}).`;

  if (isFinished && isCurrent) {
    const nameOf = id => escapeHtml(getClubById(state, id).name);
    const championA = getSortedStandings(state.leagues[0], state.clubs)[0].clubId;
    return {
      icon: 'flag',
      title: `Temporada ${state.year} encerrada!`,
      text: `Série A: ${nameOf(championA)} • Copa: ${nameOf(state.cup.championId)} • Supercopa: ${nameOf(state.supercup.winnerId)}`
    };
  }
  if (viewIdx < state.dateIndex) {
    return { icon: 'check', title: date.label, badge: ['done', 'Encerrada'], text: nextText || `Resultados da temporada ${state.year}.` };
  }
  if (viewIdx === state.dateIndex) {
    return { icon: 'stadium', title: date.label, badge: ['next', 'Próxima'], text: getDateDescription(state, date) };
  }
  return { icon: 'clock', title: date.label, badge: ['future', 'Futura'], text: nextText };
}

function renderLiveBar(live) {
  return `
    <div class="live-bar">
      <div class="live-bar-info">
        <span class="live-clock num" id="liveClockValue">${live.minute}'</span>
        <div>
          <strong>Ao vivo: ${live.dateObj.label}</strong>
          <p>Acompanhe os placares da rodada em tempo real</p>
        </div>
      </div>
      <div class="live-bar-actions">
        <button type="button" class="btn btn-sm" id="btnLivePause" data-action="live-toggle-pause">${renderPauseButtonInner(live)}</button>
        <button type="button" class="btn btn-sm" id="btnLiveSpeed" data-action="live-cycle-speed">${renderIcon('speed', { size: 16 })} Velocidade: ${live.speed}x</button>
        <button type="button" class="btn btn-sm btn-primary" data-action="live-skip">${renderIcon('fast-forward', { size: 16 })} Ir p/ Final</button>
      </div>
    </div>`;
}

function renderUndefinedGames({ trophy, title, text }) {
  return `
    <div class="tbd-notice">
      <div class="tbd-notice-icon">${renderTrophyIcon(trophy, 32)}</div>
      <div class="tbd-notice-title">${title}</div>
      <p class="tbd-notice-text">${text}</p>
      <button type="button" class="btn btn-sm" data-action="switch-tab" data-tab="cup">${renderIcon('bracket', { size: 16 })} Ver Copa &amp; Supercopa</button>
    </div>`;
}

function renderDateGames(state, viewIdx) {
  const date = state.calendar[viewIdx];
  if (!isMatchDate(date)) return renderUpcomingWeeks(state, viewIdx);
  if (date.type === 'league') return `${renderLeagueSubtabs()}${renderLeagueRoundMatches(state, date.round)}`;

  if (date.type === 'cup') {
    const { name, matches } = state.cup.stages[date.stage];
    if (matches.length) {
      return `<div class="matches-list">${matches.map(m => renderMatchCard(state, m, { showDivTag: true })).join('')}</div>`;
    }
    return renderUndefinedGames({
      trophy: 'cup',
      title: `Confrontos da fase "${name}" ainda não definidos`,
      text: 'Os clubes e os mandos de campo saem assim que a fase anterior da Copa Nacional terminar.'
    });
  }

  const { supercup } = state;
  if (supercup.homeId != null && supercup.awayId != null) {
    return `<div class="matches-list">${renderMatchCard(state, supercup, { showDivTag: true })}</div>`;
  }
  return renderUndefinedGames({
    trophy: 'supercup',
    title: `Finalistas da Supercopa ${state.year} ainda não definidos`,
    text: 'A decisão única, em campo neutro, reúne o campeão da Série A e o campeão da Copa Nacional (ou o vice da Série A, se o mesmo clube vencer as duas).'
  });
}

/** O que o resultado valeu: a mudança na tabela ou o destino no mata-mata. */
function getResultMeaning(state, viewIdx, { match, isKnockout }) {
  const clubId = state.followedClubId;
  if (isKnockout) {
    const isFinal = state.calendar[viewIdx].type === 'supercup' || state.cup.stages[state.calendar[viewIdx].stage] === state.cup.stages.at(-1);
    if (match.winnerId === clubId) return isFinal ? 'Campeão!' : 'Classificado';
    return isFinal ? 'Vice-campeão' : 'Eliminado';
  }
  const { lastResult } = uiState;
  if (lastResult?.year !== state.year || lastResult.dateIdx !== viewIdx || lastResult.clubId !== clubId) return '';
  const { before, after } = lastResult;
  const division = DIV_NAMES[getClubById(state, clubId).div];
  if (before === after) return `Segue em ${after}º na ${division}`;
  return `${after < before ? '▲' : '▼'} De ${before}º para ${after}º na ${division}`;
}

/** Destaque do jogo do clube do jogador na data em exibição, se já foi disputado. */
function renderOwnResult(state, viewIdx) {
  const info = findFollowedMatchOnDate(state, state.calendar[viewIdx]);
  if (!info?.match.played) return '';
  const { match, userSide } = info;
  const [own, other] = userSide === 'home' ? [match.hg, match.ag] : [match.ag, match.hg];
  const result = own > other ? 'V' : own < other ? 'D' : 'E';
  const side = id => {
    const club = getClubById(state, id);
    return `<span class="own-result-club">${renderCrest(club, 34)}<strong>${escapeHtml(club.name)}</strong></span>`;
  };
  const penalties = match.ph != null ? `<small class="pen-tag">Pênaltis: ${match.ph} x ${match.pa}</small>` : '';
  const meaning = getResultMeaning(state, viewIdx, info);
  return `
    <section class="own-result is-${result}" aria-label="Resultado do seu clube">
      ${side(match.homeId)}
      <div class="own-result-score">
        <span class="num">${match.hg} x ${match.ag}</span>
        ${penalties}
        ${meaning ? `<small>${meaning}</small>` : ''}
      </div>
      ${side(match.awayId)}
    </section>`;
}

export function renderRoundHtml(state) {
  const { live } = uiState;
  if (live) {
    return `
      ${renderLiveBar(live)}
      ${live.dateObj.type === 'league' ? renderLeagueSubtabs() : ''}
      <div class="matches-list" id="liveMatchesList">${renderLiveMatchesHtml(state)}</div>`;
  }

  const viewIdx = getCentralViewDateIndex(state);
  const isCurrent = viewIdx === getDefaultCentralDateIndex(state);
  const { icon, title, badge, text } = getDateHeading(state, viewIdx, isCurrent);
  return `
    <div class="round-head">
      <div>
        <h2>${renderIcon(icon, { size: 18 })} ${title}${badge ? ` <span class="date-status-badge ${badge[0]}">${badge[1]}</span>` : ''}</h2>
        <p>${text}</p>
      </div>
      ${renderDateNavigator(state, viewIdx, isCurrent)}
      ${renderSeasonStrip(state, viewIdx)}
    </div>
    ${renderOwnResult(state, viewIdx)}
    ${renderDateGames(state, viewIdx)}`;
}
