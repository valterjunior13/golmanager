/* ==========================================================================
   JANELA SÚMULA (Sprint 26)
   O registro de um jogo do clube do jogador. Só monta o conteúdo; quem guarda e lê é js/match-report.js.
   ========================================================================== */

import { CROWD_LEVELS } from './attendance.js';
import { TACTICS_CONFIG } from './config.js';
import { renderCrest } from './crests.js';
import { getClubById, usesWeekCalendar } from './engine.js';
import { escapeHtml, renderIcon } from './icons.js';
import { getReportTitle, readReport } from './match-report.js';
import { clubLinkAttrs, getTacticIconKey } from './ui-state.js';
import { openWindow } from './windows.js';

export const renderReportButton = index =>
  `<button type="button" class="report-link" data-action="open-report" data-report="${index}" title="Abrir a súmula">Súmula</button>`;

/** Gols e cartões na ordem do jogo, cada um do lado do seu time. */
function renderTimeline({ goals, live }) {
  const cards = (live?.cards ?? []).map(({ isRed, actor, ...card }) => ({ ...card, icon: isRed ? 'card-red' : 'card-yellow', label: isRed ? 'Expulsão' : 'Amarelo', name: actor }));
  const events = [...goals.map(({ scorer, ...goal }) => ({ ...goal, icon: 'goal', label: 'Gol', name: scorer })), ...cards].sort((a, b) => a.min - b.min);
  if (!events.length) return `<p class="report-empty">${live ? 'Nenhum gol e nenhum cartão.' : 'Nenhum gol.'}</p>`;
  return `
    <ol class="report-timeline">${events.map(({ min, side, icon, label, name }) => `
      <li class="is-${side}"><span class="num">${min}'</span><span>${renderIcon(icon, { size: 17 })} ${escapeHtml(name)}<span class="visually-hidden">, ${label}</span></span></li>`).join('')}
    </ol>`;
}

function renderNumbers({ possession, shots, saves, cards }) {
  const countCards = side => cards.filter(card => card.side === side).length;
  const rows = [['Posse', possession, '%', true], ['Finalizações', shots, '', true], ['Defesas', saves, '', true], ['Cartões', { home: countCards('home'), away: countCards('away') }, '', false]];
  return `
    <div class="report-numbers">${rows.map(([label, { home, away }, unit, isGood]) => {
      const total = home + away || 1;
      return `
      <div class="duel-row"><strong class="num ${isGood && home > away ? 'is-best' : ''}">${home}${unit}</strong>
        <div class="duel-bar is-left is-own"><i style="width:${(100 * home) / total}%"></i></div><span>${label}</span>
        <div class="duel-bar"><i style="width:${(100 * away) / total}%"></i></div><strong class="num ${isGood && away > home ? 'is-best' : ''}">${away}${unit}</strong></div>`;
    }).join('')}
    </div>`;
}

export function renderReportHtml(state, index) {
  const report = readReport(state.reports[index]);
  const { homeId, awayId, hg, ag, ph, pa, crowd, live, year, dateIdx, isNeutral, side } = report;
  const [home, away] = [homeId, awayId].map(id => getClubById(state, id));
  const team = club => `<span class="duel-team clickable" ${clubLinkAttrs(club)}>${renderCrest(club, 54)}<strong class="club-link">${escapeHtml(club.name)}</strong></span>`;
  const facts = [
    ['Estádio', isNeutral ? 'Campo neutro' : `Casa do ${escapeHtml(home.name)}`],
    ...(crowd ? [[`Torcida do ${escapeHtml(home.name)}`, CROWD_LEVELS[crowd.home]], [`Torcida do ${escapeHtml(away.name)}`, CROWD_LEVELS[crowd.away]]] : []),
    ...(live?.tactic ? [[`Postura do ${escapeHtml((side === 'home' ? home : away).name)} no fim`, `<span class="tactic-tag">${renderIcon(getTacticIconKey(live.tactic), { size: 16 })} ${TACTICS_CONFIG[live.tactic].name}</span>`]] : [])
  ];
  return `
    <div class="modal-header">
      <div>
        <h3>${renderIcon('clipboard', { size: 20 })} Súmula</h3>
        <p class="rival-intro">${usesWeekCalendar(state) ? 'Semana' : 'Data'} ${dateIdx + 1} de ${year}, ${getReportTitle(state, report)}</p>
      </div>
      <button type="button" class="modal-close" data-action="close-modal" title="Fechar (Esc)" aria-label="Fechar">✕</button>
    </div>
    <div class="duel-header">
      ${team(home)}
      <div class="duel-middle"><strong class="report-score num">${hg} x ${ag}</strong>${ph === null ? '' : `<small class="pen-tag">Pênaltis: ${ph} x ${pa}</small>`}</div>
      ${team(away)}
    </div>
    ${renderTimeline(report)}
    ${live ? renderNumbers(live) : ''}
    <dl class="panel-facts report-facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
    ${live ? '' : '<p class="report-note">Jogo simulado: posse, finalizações, defesas e cartões só existem nas partidas ao vivo.</p>'}`;
}

export function openReportWindow(state, index) {
  if (state.reports[index]) openWindow('match-report', renderReportHtml(state, index), { title: 'Súmula' });
}
