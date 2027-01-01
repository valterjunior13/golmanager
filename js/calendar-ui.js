/* ==========================================================================
   CALENDÁRIO DE 52 SEMANAS NA ABA RODADA (Sprint 14.1 — v1.7.0)
   Faixa do ano inteiro e lista das próximas semanas.
   Só devolve HTML: quem muda o estado é js/engine.js.
   ========================================================================== */

import { SPECIAL_WEEKS } from './config.js';
import { getDateTag, usesWeekCalendar } from './engine.js';
import { escapeHtml } from './icons.js';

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

/** Semanas que vêm depois da exibida, para a aba Rodada não ficar vazia quando não há jogos. */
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
