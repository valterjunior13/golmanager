/* ==========================================================================
   JANELAS DAS RIVALIDADES (Sprint 26): CONFRONTO DIRETO, RIVAIS E FREGUESES, E ESCOLHA DO RIVAL
   Só montam o conteúdo; as regras ficam em js/rivals.js, js/head-to-head.js e js/match-report.js.
   ========================================================================== */

import { getShownStrength } from './attributes.js';
import { DIV_NAMES, DIV_SHORT } from './config.js';
import { renderCrest } from './crests.js';
import { getClubById, usesWeekCalendar } from './engine.js';
import { CUSTOMER, getDuel, getDuels, judgeDuel } from './head-to-head.js';
import { escapeHtml, renderIcon } from './icons.js';
import { getReportsBetween, getReportTitle } from './match-report.js';
import { renderReportButton } from './match-report-ui.js';
import { canChooseRival, describeRivalry, getRivalry, getRivals, suggestRivals } from './rivals.js';
import { clubLinkAttrs, matchesClubFilter, renderResponsiveClubName, uiState } from './ui-state.js';
import { openWindow } from './windows.js';

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const VERDICTS = { customer: 'Freguês', nemesis: 'Carrasco' };

export const renderDerbyTag = () => `<span class="derby-tag">${renderIcon('tactic-allout', { size: 13 })} Clássico</span>`;

/** Barra de vitórias, empates e derrotas, do lado do clube. */
function renderRecordBar({ j, v, e, d }) {
  const part = (count, className) => (count ? `<i class="${className}" style="flex-grow:${count}"></i>` : '');
  return `<div class="record-bar" role="img" aria-label="${v} vitórias, ${e} empates e ${d} derrotas">${j ? `${part(v, 'is-V')}${part(e, 'is-E')}${part(d, 'is-D')}` : ''}</div>`;
}

/** "3V 1E 2D, gols 9-7", ou o aviso de que nunca se enfrentaram. */
export function describeDuel({ j, v, e, d, gp, gc }) {
  return j ? `${v}V ${e}E ${d}D, gols ${gp}-${gc}` : 'Ainda não se enfrentaram neste campeonato';
}

/** O retrospecto numa frase, para o Dia de jogo e o pré-jogo. */
export const renderDuelSentence = (club, duel) => (duel.j
  ? `Retrospecto do ${escapeHtml(club.name)}: <strong class="num">${describeDuel(duel)}</strong>.`
  : 'Os dois ainda não se enfrentaram neste campeonato.');

const openDuelAttrs = rivalId => `data-action="open-duel" data-club-id="${rivalId}"`;
export const renderDuelButton = (rivalId, className = 'btn btn-sm') =>
  `<button type="button" class="${className}" ${openDuelAttrs(rivalId)}>${renderIcon('history', { size: 15 })} Confronto direto</button>`;

/* ==========================================================================
   CONFRONTO DIRETO
   ========================================================================== */
/** O adversário em exibição: o último aberto ou, sem ele, o primeiro rival ou qualquer outro clube. */
function getShownRival(state, club) {
  const last = getClubById(state, uiState.duelClubId);
  if (last && last.id !== club.id) return last;
  const [rival] = getRivals(state, club.id);
  return rival ? getClubById(state, rival.id) : state.clubs.find(({ id }) => id !== club.id);
}

export function renderDuelToolbar(state) {
  const club = getClubById(state, state.followedClubId);
  if (!club) return '';
  const shown = getShownRival(state, club);
  const groups = DIV_NAMES.map((name, div) => `
    <optgroup label="${name}">${state.clubs.filter(other => other.div === div && other.id !== club.id)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
      .map(other => `<option value="${other.id}" ${other.id === shown.id ? 'selected' : ''}>${escapeHtml(other.name)}</option>`).join('')}</optgroup>`).join('');
  return `<label class="duel-picker">Adversário <select class="input-select" data-action="set-duel-club">${groups}</select></label>`;
}

/** As maiores vitórias de cada lado, entre os jogos com súmula. */
function renderBiggestWins(state, club, rival, reports) {
  const line = owner => {
    const isOwnerHome = ({ homeId }) => homeId === owner.id;
    const margin = report => (report.hg - report.ag) * (isOwnerHome(report) ? 1 : -1);
    const [best] = reports.filter(report => margin(report) > 0).sort((a, b) => margin(b) - margin(a) || (b.hg + b.ag) - (a.hg + a.ag) || b.index - a.index);
    if (!best) return `<div><dt>Do ${escapeHtml(owner.name)}</dt><dd>Nenhuma ainda</dd></div>`;
    const [own, other] = isOwnerHome(best) ? [best.hg, best.ag] : [best.ag, best.hg];
    return `<div><dt>Do ${escapeHtml(owner.name)}</dt><dd><strong class="num">${own} x ${other}</strong> <small>${getReportTitle(state, best)}, ${best.year}</small></dd></div>`;
  };
  return `<dl class="panel-facts">${line(club)}${line(rival)}</dl>`;
}

function renderDuelGames(state, club, reports) {
  const unit = usesWeekCalendar(state) ? 'Sem.' : 'Data';
  const rows = reports.map(report => {
    const [own, other] = report.homeId === club.id ? [report.hg, report.ag] : [report.ag, report.hg];
    const result = own > other ? 'V' : own < other ? 'D' : 'E';
    const [home, away] = [report.homeId, report.awayId].map(id => getClubById(state, id));
    return `
      <tr>
        <td class="left"><strong class="num">${report.year}</strong><small>${unit} ${report.dateIdx + 1}, ${getReportTitle(state, report)}</small></td>
        <td class="duel-side is-home">${renderResponsiveClubName(home)}</td>
        <td class="num duel-score">${report.hg} x ${report.ag}${report.ph === null ? '' : `<small>(${report.ph}-${report.pa})</small>`}</td>
        <td class="duel-side">${renderResponsiveClubName(away)}</td>
        <td><span class="dot dot-${result}">${result}</span></td>
        <td>${renderReportButton(report.index)}</td>
      </tr>`;
  }).join('');
  return `<div class="duel-games" tabindex="0" role="region" aria-label="Jogos entre os dois"><table><tbody>${rows}</tbody></table></div>`;
}

export function renderDuelSectionHtml(state) {
  const club = getClubById(state, state.followedClubId);
  if (!club) return '<p>Escolha um clube para ver o confronto direto.</p>';
  const rival = getShownRival(state, club);
  const duel = getDuel(state, club.id, rival.id);
  const reports = getReportsBetween(state, club.id, rival.id);
  const why = describeRivalry(state, club.id, rival.id);
  const verdict = judgeDuel(duel);
  const share = duel.j ? `${Math.round((100 * (duel.v * 3 + duel.e)) / (duel.j * 3))}%` : '–';
  const side = team => `
    <span class="duel-team clickable" ${clubLinkAttrs(team)}>${renderCrest(team, 54)}<strong class="club-link">${escapeHtml(team.name)}</strong><small>${DIV_NAMES[team.div]} • Força ${getShownStrength(team)}</small></span>`;
  const facts = [['Jogos', duel.j], ['Vitórias', duel.v], ['Empates', duel.e], ['Derrotas', duel.d], ['Gols pró', duel.gp], ['Gols contra', duel.gc], ['Aproveit.', share]];
  const missing = duel.j - reports.length;
  return `
    <div class="duel-header">
      ${side(club)}
      <div class="duel-middle">
        ${why ? `${renderDerbyTag()}<small>${escapeHtml(why)}</small>` : '<small>Sem rivalidade</small>'}
        ${verdict ? `<span class="verdict is-${verdict}">${VERDICTS[verdict]} do ${escapeHtml(club.name)}</span>` : ''}
      </div>
      ${side(rival)}
    </div>
    ${duel.j ? `
      ${renderRecordBar(duel)}
      <div class="duel-facts">${facts.map(([label, value]) => `<div><strong class="num">${value}</strong>${label}</div>`).join('')}</div>
      <div class="duel-columns">
        <section class="panel-card"><h3>Maiores vitórias</h3>${renderBiggestWins(state, club, rival, reports)}</section>
        <section class="panel-card">
          <h3>Jogos guardados <small>${reports.length}</small></h3>
          ${reports.length ? renderDuelGames(state, club, reports) : '<p>Nenhum com você no comando.</p>'}
          ${missing > 0 ? `<p>${plural(missing, 'jogo conta', 'jogos contam')} só nos números: ${missing === 1 ? 'aconteceu' : 'aconteceram'} sem você no comando de um dos dois.</p>` : ''}
        </section>
      </div>` : '<p class="duel-empty">Os dois ainda não se enfrentaram neste campeonato. O retrospecto começa no primeiro jogo.</p>'}`;
}

/* ==========================================================================
   RIVAIS E FREGUESES
   ========================================================================== */
function renderRivalRow(state, rivalId, duel, note) {
  const rival = getClubById(state, rivalId);
  return `
    <li>
      <button type="button" class="rival-row" ${openDuelAttrs(rivalId)} title="Abrir o confronto direto">
        ${renderCrest(rival, 34)}
        <span class="rival-name"><strong>${escapeHtml(rival.name)}</strong><small>${escapeHtml(note)}</small></span>
        <span class="rival-record">${renderRecordBar(duel)}<small class="num">${duel.j ? describeDuel(duel) : 'Nenhum jogo ainda'}</small></span>
      </button>
    </li>`;
}

export function renderRivalsHtml(state) {
  const club = getClubById(state, state.followedClubId);
  if (!club) return '<p>Escolha um clube para ver os rivais.</p>';
  const duels = getDuels(state, club.id);
  const getOwnDuel = id => duels.get(id) ?? { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
  const rivals = getRivals(state, club.id);
  const byVerdict = verdict => [...duels].filter(([, duel]) => judgeDuel(duel) === verdict)
    .sort(([, a], [, b]) => Math.abs(b.v - b.d) - Math.abs(a.v - a.d) || b.j - a.j);
  const list = (title, text, rows, empty) => `
    <section class="panel-card">
      <h3>${title} <small>${rows.length}</small></h3>
      <p>${text}</p>
      ${rows.length ? `<ul class="rival-list">${rows.join('')}</ul>` : `<p class="rival-empty">${empty}</p>`}
    </section>`;
  const rivalRows = isPermanent => rivals.filter(rival => rival.isPermanent === isPermanent)
    .map(({ id }) => renderRivalRow(state, id, getOwnDuel(id), describeRivalry(state, club.id, id)));
  const verdictRows = verdict => byVerdict(verdict).map(([id, duel]) =>
    renderRivalRow(state, id, duel, `${DIV_NAMES[getClubById(state, id).div]} • ${plural(duel.j, 'jogo', 'jogos')}`));
  return `
    <div class="rivals-board">
      ${list('Rivais para sempre', 'Os da mesma cidade e o que você escolheu. Nada muda isso.', rivalRows(true), 'Nenhum.')}
      ${list('Rivais do momento', 'O campo decide: brigar pelas mesmas posições ou se encontrar muito cria um clássico, e ele esfria quando isso para.', rivalRows(false), 'Nenhum agora.')}
      ${list('Fregueses', `Pelo menos ${CUSTOMER.games} jogos, ${CUSTOMER.share * 100}% de vitórias e ${CUSTOMER.margin} vitórias a mais que derrotas.`, verdictRows('customer'), 'Ninguém ainda.')}
      ${list('Carrascos', 'A mesma conta, do lado errado.', verdictRows('nemesis'), 'Ninguém, por enquanto.')}
    </div>`;
}

/* ==========================================================================
   ESCOLHA DO RIVAL
   ========================================================================== */
function renderRivalTiles(state, club) {
  const query = uiState.rivalSearch.trim().toLowerCase();
  const isSuggesting = uiState.rivalDiv === 'suggested' && !query;
  const clubs = isSuggesting
    ? suggestRivals(state, club, 10)
    : state.clubs.filter(rival => canChooseRival(club, rival) && matchesClubFilter(rival, query, query ? 'all' : uiState.rivalDiv))
      .sort((a, b) => a.div - b.div || b.str - a.str || a.name.localeCompare(b.name, 'pt-BR'));
  if (!clubs.length) return '<p class="rival-empty">Nenhum clube encontrado. Os da mesma cidade já são rivais e não aparecem aqui.</p>';
  return clubs.map(rival => `
    <button type="button" class="club-crest-tile ${rival.id === uiState.rivalPickId ? 'is-selected' : ''}" data-action="select-rival" data-club-id="${rival.id}"
      aria-pressed="${rival.id === uiState.rivalPickId}" title="${escapeHtml(`${rival.name} (${rival.city})`)}">
      <span class="club-crest-tile-badge">${DIV_SHORT[rival.div]}</span>
      ${renderCrest(rival, 42)}
      <span class="club-crest-tile-abbr">${escapeHtml(rival.abbr)}</span>
      <span class="club-crest-tile-name">${escapeHtml(rival.name)}</span>
    </button>`).join('');
}

function renderRivalConfirm(state) {
  const rival = getClubById(state, uiState.rivalPickId);
  return `
    <p>${rival ? `<strong>${escapeHtml(rival.name)}</strong>, ${escapeHtml(rival.city)}, ${DIV_NAMES[rival.div]}. A escolha vale para sempre.` : 'Clique num escudo para escolher.'}</p>
    <button type="button" class="btn btn-primary" data-action="confirm-rival" ${rival ? '' : 'disabled'}>${renderIcon('check', { size: 17 })} ${rival ? `O rival é o ${escapeHtml(rival.name)}` : 'Escolha um rival'}</button>`;
}

export function openRivalPicker(state) {
  const club = getClubById(state, state.followedClubId);
  Object.assign(uiState, { rivalSearch: '', rivalDiv: 'suggested', rivalPickId: null });
  const natural = state.clubs.filter(other => getRivalry(state, club.id, other.id) === 'city').map(other => escapeHtml(other.name));
  const tabs = [['suggested', 'Sugestões'], ...DIV_NAMES.map((name, i) => [String(i), name]), ['all', 'Todos']];
  openWindow('rival-picker', `
    <div class="modal-header">
      <div>
        <h3>${renderIcon('tactic-allout', { size: 20 })} Quem é o grande rival do ${escapeHtml(club.name)}?</h3>
        <p class="rival-intro">Ele será rival para sempre, em qualquer série e com qualquer diferença de força.${natural.length ? ` ${natural.join(', ').replace(/, ([^,]*)$/, ' e $1')} já ${natural.length > 1 ? 'são rivais' : 'é rival'}, por ser${natural.length > 1 ? 'em' : ''} da mesma cidade.` : ''} Outros nascem com o campeonato.</p>
      </div>
    </div>
    <div class="club-picker-toolbar">
      <div class="subtabs" id="rivalTabs">${tabs.map(([key, label]) => `<button type="button" class="subtab ${key === uiState.rivalDiv ? 'active' : ''}" data-action="set-rival-div" data-div="${key}">${label}</button>`).join('')}</div>
      <input type="search" id="rivalSearchInput" class="search-input" value="" placeholder="Buscar clube, sigla ou cidade..." aria-label="Buscar clube" />
    </div>
    <div class="club-picker-grid rival-grid" id="rivalGrid">${renderRivalTiles(state, club)}</div>
    <div class="rival-confirm" id="rivalConfirm">${renderRivalConfirm(state)}</div>
  `, { title: 'Escolha do rival', isLocked: true });
}

/** Redesenha os escudos e a confirmação, sem perder a busca nem o foco. */
export function updateRivalPicker(state) {
  const grid = document.getElementById('rivalGrid');
  if (!grid) return;
  const focusedId = grid.contains(document.activeElement) ? document.activeElement.dataset.clubId : null;
  grid.innerHTML = renderRivalTiles(state, getClubById(state, state.followedClubId));
  document.getElementById('rivalConfirm').innerHTML = renderRivalConfirm(state);
  document.querySelectorAll('#rivalTabs [data-div]').forEach(tab => tab.classList.toggle('active', tab.dataset.div === uiState.rivalDiv));
  if (focusedId) grid.querySelector(`[data-club-id="${focusedId}"]`)?.focus({ preventScroll: true });
}
