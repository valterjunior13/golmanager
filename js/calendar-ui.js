/* ==========================================================================
   CALENDÁRIO DE 52 SEMANAS NA CENTRAL (Sprint 14.1 — v1.7.0)
   Faixa do ano inteiro, cartão das semanas sem jogo e lista das próximas.
   Só devolve HTML: quem muda o estado é js/engine.js e js/career.js.
   ========================================================================== */

import { CAREER_CONFIG, DIV_NAMES, SPECIAL_WEEKS } from './config.js';
import {
  getClubById,
  getDateTag,
  getSortedStandings,
  isMatchDate,
  usesWeekCalendar
} from './engine.js';
import { ensureCareerState, formatCash } from './career.js';
import { renderCrest } from './crests.js';
import { escapeHtml, renderIcon, renderTrophyIcon } from './icons.js';

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];
const UPCOMING_WEEKS_SHOWN = 8;
const DATE_KIND_LABELS = { league: 'Liga', cup: 'Copa', supercup: 'Supercopa', special: 'Sem jogo' };

function getWeekMonth(year, weekIdx) {
  return MONTH_NAMES[new Date(year, 0, 1 + weekIdx * 7).getMonth()];
}

export function getSpecialWeekSummary(state, dateObj) {
  const weekIdx = state.calendar.indexOf(dateObj);
  return `${getWeekMonth(state.year, weekIdx)}. ${SPECIAL_WEEKS[dateObj.special].summary}`;
}

/** Faixa do ano: um quadrinho por semana, cheio se já passou, mais alto na semana em exibição. */
export function renderSeasonStrip(state, viewIdx) {
  const cells = state.calendar.map((date, idx) => {
    const cls = `is-${date.type}${idx < state.dateIndex ? ' is-done' : ''}${idx === viewIdx ? ' is-viewed' : ''}`;
    return `<span class="season-strip-week ${cls}" title="${escapeHtml(`${getDateTag(state, idx)}: ${date.label}`)}"></span>`;
  }).join('');
  const months = usesWeekCalendar(state)
    ? '<div class="season-strip-months" aria-hidden="true"><span>Janeiro</span><span>Abril</span><span>Julho</span><span>Outubro</span><span>Dezembro</span></div>'
    : '';
  const done = Math.min(state.dateIndex, state.calendar.length);
  return `
    <div class="season-strip" role="img" aria-label="Temporada ${state.year}: ${done} de ${state.calendar.length} concluídas">
      <div class="season-strip-weeks" style="grid-template-columns:repeat(${state.calendar.length}, minmax(0, 1fr));">${cells}</div>
      ${months}
    </div>`;
}

/** Semanas que vêm depois da exibida, para a Central não ficar vazia quando não há jogos. */
export function renderUpcomingWeeks(state, viewIdx) {
  const first = viewIdx + 1;
  const rows = state.calendar.slice(first, first + UPCOMING_WEEKS_SHOWN).map((date, i) => `
    <div class="upcoming-week">
      <strong class="num">${getDateTag(state, first + i).split('/')[0]}</strong>
      <span>${escapeHtml(date.label)}</span>
      <span class="upcoming-week-tag is-${date.type}">${DATE_KIND_LABELS[date.type]}</span>
    </div>`).join('');
  return rows
    ? `<div class="upcoming-weeks">${rows}</div>`
    : '<p class="week-panel-text">Esta é a última semana do ano. Encerre a temporada para ver o resumo e começar a próxima.</p>';
}

function renderPanel({ kicker, title = '', body = '', button = '', tone = '' }) {
  return `
    <div class="week-panel ${tone}">
      <div class="week-panel-main">
        <span class="week-panel-kicker">${kicker}</span>
        ${title ? `<strong class="week-panel-title">${title}</strong>` : ''}
        ${body}
      </div>
      ${button}
    </div>`;
}

const panelText = text => `<span class="week-panel-text">${text}</span>`;
const panelRows = rows => `<div class="week-panel-rows">${rows.map(([label, value]) =>
  `<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div>`;

const BOARD_BUTTON = '<button type="button" class="btn" data-action="switch-tab" data-tab="board">Abrir Diretoria</button>';

function getClubPosition(state, club) {
  return getSortedStandings(state.leagues[club.div], state.clubs).findIndex(r => r.clubId === club.id) + 1;
}

/** Oferta das semanas 2 e 26: ficar com 1 de 3 cartas. Com a mão cheia, só dá para dispensar ou abrir espaço. */
function renderCardChoice(career) {
  if (!career.cardChoice) return '';
  const { cardsCatalog, maxCardsInHand } = CAREER_CONFIG;
  const isHandFull = career.cards.length >= maxCardsInHand;
  const tiles = career.cardChoice.map(id => {
    const card = cardsCatalog[id];
    return `
      <div class="career-card-tile ${card.kind === 'match' ? 'is-match' : 'is-instant'}">
        <div class="week-panel-main">
          <span class="career-card-tag">${renderIcon(card.iconKey, { size: 13 })} ${escapeHtml(card.badge)}</span>
          <div class="career-card-name">${escapeHtml(card.name)}</div>
          <div class="career-card-desc">${escapeHtml(card.summary)}</div>
        </div>
        <button type="button" class="btn btn-primary" data-action="pick-week-card" data-card-id="${id}" ${isHandFull ? 'disabled' : ''}>Ficar com esta</button>
      </div>`;
  }).join('');
  return `
    <div class="card-choice">
      <div class="card-choice-head">
        <strong class="week-panel-title">Escolha uma carta</strong>
        <span class="week-panel-text">${isHandFull ? 'Mão cheia: use uma carta na Diretoria ou dispense a oferta.' : `Sua mão: ${career.cards.length} de ${maxCardsInHand}`}</span>
      </div>
      <div class="card-choice-grid">${tiles}</div>
      <button type="button" class="btn btn-sm card-choice-skip" data-action="pick-week-card">Dispensar as três</button>
    </div>`;
}

function renderDecisionPanel(career) {
  if (career.pendingEvent) {
    return renderPanel({
      kicker: 'Decisão pendente',
      title: escapeHtml(career.pendingEvent.title),
      body: panelText(escapeHtml(career.pendingEvent.summary)),
      button: '<button type="button" class="btn btn-gold" data-action="open-career-event">Tomar Decisão</button>',
      tone: 'is-urgent'
    });
  }
  if (!career.sponsor) {
    return renderPanel({
      kicker: 'Patrocínio Máster',
      title: 'Falta escolher o patrocinador',
      body: panelText('Sem contrato, a cota de cada rodada não entra no caixa.'),
      button: '<button type="button" class="btn btn-gold" data-action="switch-tab" data-tab="board">Ver Propostas</button>',
      tone: 'is-urgent'
    });
  }
  return renderPanel({
    kicker: 'Decisões',
    title: 'Tudo em dia',
    body: panelText(`Nada pendente com a Diretoria. Patrocinador do ano: ${escapeHtml(career.sponsor.name)}.`)
  });
}

function renderMarketPanel(career) {
  const open = career.marketOffers.filter(offer => !offer.used);
  return renderPanel({
    kicker: 'Mercado',
    title: open.length === 0 ? 'Nenhum negócio em aberto' : open.length === 1 ? '1 negócio em aberto' : `${open.length} negócios em aberto`,
    body: open.length === 0 ? panelText('Você já fechou todos desta janela.') : panelText(`${open.map(offer => escapeHtml(offer.title)).join('; ')}.`),
    button: BOARD_BUTTON
  });
}

function renderClubNumbersPanel(state, club, career) {
  const pos = getClubPosition(state, club);
  const played = state.leagues[club.div].table[club.id].j > 0;
  return renderPanel({
    kicker: 'Seu clube',
    body: panelRows([
      ['Posição', played ? `${pos}º na ${DIV_NAMES[club.div]}` : DIV_NAMES[club.div]],
      ['Meta', `Até o ${career.expectation.targetPos}º lugar`],
      ['Confiança', `${career.boardTrust}/100`],
      ['Moral', career.morale > 0 ? `+${career.morale}` : career.morale],
      ['Caixa', formatCash(career.cash)]
    ])
  });
}

function renderChampionRows(state, champions) {
  return `<div class="week-panel-rows">${champions.map(([trophy, label, clubId]) => {
    const champ = getClubById(state, clubId);
    return `<div><span>${renderTrophyIcon(trophy, 18)} ${label}</span><strong>${renderCrest(champ, 20)} ${escapeHtml(champ.name)}</strong></div>`;
  }).join('')}</div>`;
}

function renderGalaPanels(state, club, career) {
  const keys = ['serieA', 'serieB', 'serieC', 'serieD'];
  const leagueChampions = state.leagues.map((league, div) =>
    [keys[div], DIV_NAMES[div], getSortedStandings(league, state.clubs)[0].clubId]);
  return [
    renderPanel({ kicker: 'Campeões das ligas', body: renderChampionRows(state, leagueChampions) }),
    renderPanel({
      kicker: 'Mata-mata',
      body: renderChampionRows(state, [
        ['cup', 'Copa', state.cup.championId],
        ['supercup', 'Supercopa', state.supercup.winnerId]
      ])
    }),
    career.pendingEvent ? renderDecisionPanel(career) : renderClubNumbersPanel(state, club, career)
  ];
}

function renderBalancePanels(state, club, career) {
  const pos = getClubPosition(state, club);
  const { targetPos, label } = career.expectation;
  const metTarget = pos <= targetPos;
  const { sponsor } = career;
  let sponsorText = 'Você não assinou patrocínio neste ano.';
  if (sponsor && metTarget) sponsorText = `${escapeHtml(sponsor.name)} paga ${formatCash(sponsor.goalBonus)} pela meta cumprida.`;
  else if (sponsor && sponsor.missPenalty > 0) sponsorText = `${escapeHtml(sponsor.name)} desconta ${formatCash(sponsor.missPenalty)} pela meta não cumprida.`;
  else if (sponsor) sponsorText = `${escapeHtml(sponsor.name)} não cobra multa pela meta não cumprida.`;
  return [
    renderPanel({
      kicker: 'Meta do ano',
      title: metTarget ? 'Meta cumprida' : 'Meta não cumprida',
      body: panelText(`${escapeHtml(label)}: era para terminar até o ${targetPos}º lugar, e o time ficou em ${pos}º.`),
      tone: metTarget ? 'is-good' : 'is-bad'
    }),
    renderPanel({
      kicker: 'Patrocínio',
      body: panelText(`${sponsorText} Prêmios e acertos entram no caixa na virada da temporada.`)
    }),
    renderClubNumbersPanel(state, club, career)
  ];
}

/**
 * Cartão da semana sem jogo: decisões, mercado e números; na Gala e no Balanço, o fechamento do ano.
 * Com `isWeekInBanner`, a faixa de cima já traz o nome da semana, e o cartão não o repete.
 */
export function renderSpecialWeekCard(state, club, isWeekInBanner) {
  const weekIdx = state.dateIndex;
  const date = state.calendar[weekIdx];
  const career = ensureCareerState(state);
  const isLastWeek = weekIdx === state.calendar.length - 1;
  const hasMatchAhead = state.calendar.slice(weekIdx).some(isMatchDate);

  let panels;
  if (date.special === 'gala') panels = renderGalaPanels(state, club, career);
  else if (date.special === 'balanco') panels = renderBalancePanels(state, club, career);
  else panels = [renderDecisionPanel(career), renderMarketPanel(career), renderClubNumbersPanel(state, club, career)];

  return `
    <section class="special-week-card" aria-label="${escapeHtml(date.label)}">
      <div class="special-week-head">
        <h2>${renderIcon('clock', { size: 18 })} ${isWeekInBanner ? `A semana do ${escapeHtml(club.name)}` : `${getDateTag(state, weekIdx)}: ${escapeHtml(date.label)}`}</h2>
        ${isWeekInBanner ? '' : `<span class="week-panel-text">${getSpecialWeekSummary(state, date)}</span>`}
      </div>
      ${renderCardChoice(career)}
      <div class="special-week-panels">${panels.join('')}</div>
      <div class="next-match-actions">
        <button type="button" class="btn btn-primary" data-action="sim-round">${renderIcon(isLastWeek ? 'flag' : 'play', { size: 17 })} ${isLastWeek ? 'Encerrar a Temporada' : `Avançar para a Semana ${weekIdx + 2}`}</button>
        ${hasMatchAhead ? `<button type="button" class="btn" data-action="skip-to-next-club-match">${renderIcon('fast-forward', { size: 16 })} Pular p/ Próximo Jogo</button>` : ''}
      </div>
    </section>`;
}
