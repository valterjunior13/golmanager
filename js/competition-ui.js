/* ==========================================================================
   JANELAS DAS COMPETIÇÕES: TABELAS, COPA E AGENDA
   Só montam o conteúdo. Quem abre e redesenha as janelas é js/sections.js.
   ========================================================================== */

import { DIV_NAMES } from './config.js';
import { renderCrest } from './crests.js';
import {
  getClubById,
  getClubSeasonGames,
  getCupEliminationStage,
  getCupFormat,
  getDivisionsConfig,
  summarizeClubGames,
  usesWeekCalendar
} from './engine.js';
import { escapeHtml, renderIcon, renderTrophyIcon } from './icons.js';
import { getScorersText, renderMatchCard } from './match-ui.js';
import { renderStandingsTable } from './standings-ui.js';
import { clubLinkAttrs, getLatestPlayedRoundIndex, renderResponsiveClubName, renderStepperHtml, uiState } from './ui-state.js';
import { findReport, getReportYears, getYearReports } from './match-report.js';
import { renderReportButton } from './match-report-ui.js';
import { isDerby } from './rivals.js';
import { renderDerbyTag } from './rivals-ui.js';
import { getTopWindowBox } from './windows.js';

/* ==========================================================================
   TABELAS
   ========================================================================== */
export function renderTablesHtml(state) {
  const league = state.leagues[uiState.tableDiv];
  const totalRounds = league.rounds.length;
  if (uiState.tableRound < 0 || uiState.tableRound >= totalRounds) {
    uiState.tableRound = getLatestPlayedRoundIndex(state, uiState.tableDiv);
  }

  const subtabs = DIV_NAMES.map((name, i) =>
    `<button class="subtab ${uiState.tableDiv === i ? 'active' : ''}" data-action="set-table-div" data-div="${i}">${name}</button>`
  ).join('');

  const roundMatches = league.rounds[uiState.tableRound] || [];
  const isPlayed = roundMatches.some(m => m.played);
  const statusDot = `<span class="stepper-done-dot ${isPlayed ? '' : 'pending'}" title="${isPlayed ? 'Rodada encerrada' : 'Rodada ainda não disputada'}"></span>`;

  return `
    <div class="subtabs">${subtabs}</div>
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('table', { size: 18 })} Classificação — ${league.name} (${state.year})</div>
          <span style="font-size:12px; color:var(--text-muted);">Turno e Returno (${totalRounds} rodadas • ${league.clubIds.length} clubes)</span>
        </div>
        ${renderStandingsTable(state, uiState.tableDiv)}
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderIcon('clock', { size: 18 })} Jogos por Rodada</div>
          ${renderStepperHtml({
            action: 'step-table-round',
            labelHtml: `${statusDot}${uiState.tableRound + 1}ª Rodada`,
            labelClass: 'stepper-label--round num',
            prev: 'Rodada anterior',
            next: 'Próxima rodada',
            isFirst: uiState.tableRound <= 0,
            isLast: uiState.tableRound >= totalRounds - 1,
            hasArrowKeys: true
          })}
        </div>
        <div class="matches-list">
          ${roundMatches.map(m => renderMatchCard(state, m)).join('')}
        </div>
      </div>
    </div>`;
}

/* ==========================================================================
   COPA E SUPERCOPA
   ========================================================================== */
function renderBracketColumns(state, stagesList) {
  return stagesList.map(stage => {
    const tiesHtml = stage.matches.length === 0
      ? '<div style="text-align:center; color:var(--text-dim); font-size:12px; padding:18px 8px;">Aguardando fase anterior</div>'
      : stage.matches.map(m => {
          const cH = getClubById(state, m.homeId);
          const cA = getClubById(state, m.awayId);
          if (!cH || !cA) return '';
          const isFollowed = state.followedClubId === cH.id || state.followedClubId === cA.id;
          const winH = m.played && m.winnerId === cH.id;
          const winA = m.played && m.winnerId === cA.id;

          return `
            <div class="bracket-tie ${isFollowed ? 'followed-match' : ''}">
              <div class="bracket-team ${winH ? 'winner' : ''}">
                <div class="bracket-team-left clickable" ${clubLinkAttrs(cH)} title="${escapeHtml(cH.name)} (${escapeHtml(cH.abbr)})">
                  ${renderCrest(cH, 18)}
                  ${renderResponsiveClubName(cH, 'bracket-team-name')}
                </div>
                <span class="num" style="font-weight:800;">
                  ${m.played ? m.hg : '–'}${m.ph != null ? ` <small class="pen-tag">(${m.ph})</small>` : ''}
                </span>
              </div>
              <div class="bracket-team ${winA ? 'winner' : ''}">
                <div class="bracket-team-left clickable" ${clubLinkAttrs(cA)} title="${escapeHtml(cA.name)} (${escapeHtml(cA.abbr)})">
                  ${renderCrest(cA, 18)}
                  ${renderResponsiveClubName(cA, 'bracket-team-name')}
                </div>
                <span class="num" style="font-weight:800;">
                  ${m.played ? m.ag : '–'}${m.pa != null ? ` <small class="pen-tag">(${m.pa})</small>` : ''}
                </span>
              </div>
            </div>`;
        }).join('');

    return `
      <div>
        <div class="bracket-col-title">${stage.name}</div>
        <div class="bracket-matches">${tiesHtml}</div>
      </div>`;
  }).join('');
}

function renderCupPrelimMatchesHtml(state) {
  const sIdx = Math.max(0, Math.min(2, uiState.cupPrelimStage));
  const stage = state.cup.stages[sIdx];
  if (!stage || stage.matches.length === 0) {
    return `
      <div class="tbd-notice">
        <div class="tbd-notice-icon">${renderTrophyIcon('cup', 32)}</div>
        <div class="tbd-notice-title">Confrontos da ${stage ? stage.name : 'Fase'} ainda não definidos</div>
        <p class="tbd-notice-text">
          Os duelos desta fase serão gerados automaticamente após a conclusão da fase anterior da Copa Nacional.
        </p>
      </div>`;
  }

  const q = uiState.cupSearch.trim().toLowerCase();
  const filtered = stage.matches.filter(m => {
    if (!q) return true;
    const cH = getClubById(state, m.homeId);
    const cA = getClubById(state, m.awayId);
    return (
      (cH && (cH.name.toLowerCase().includes(q) || cH.abbr.toLowerCase().includes(q))) ||
      (cA && (cA.name.toLowerCase().includes(q) || cA.abbr.toLowerCase().includes(q)))
    );
  });

  if (filtered.length === 0) {
    return '<div style="text-align:center; color:var(--text-muted); padding:20px;">Nenhum confronto encontrado para esta busca.</div>';
  }

  return `
    <div class="cup-prelim-grid">
      ${filtered.map(m => renderMatchCard(state, m, { showDivTag: true })).join('')}
    </div>`;
}

/** Refaz só a lista de jogos, para a busca não perder o cursor. */
export function updateCupPrelimView(state) {
  const container = getTopWindowBox()?.querySelector('#cupPrelimMatchesContainer');
  if (container) container.innerHTML = renderCupPrelimMatchesHtml(state);
}

export function renderCupHtml(state) {
  const sc = state.supercup;
  const scH = sc.homeId != null ? getClubById(state, sc.homeId) : null;
  const scA = sc.awayId != null ? getClubById(state, sc.awayId) : null;
  const cupFormat = getCupFormat(state);

  const supercupHtml = `
    <div class="supercup-hero">
      <h3 style="display:inline-flex; align-items:center; gap:8px;">${renderTrophyIcon('supercup', 22)} Supercopa Nacional ${state.year}</h3>
      <div style="font-size:12px; color:var(--text-muted);">Campo Neutro • Campeão da Série A vs. Campeão da Copa Nacional</div>
      ${scH && scA ? `
        <div class="supercup-match">
          <div class="supercup-team clickable" ${clubLinkAttrs(scH)}>
            ${renderCrest(scH, 42)}
            <strong>${escapeHtml(scH.name)}</strong>
            <span style="font-size:11px; color:var(--text-muted);">${sc.homeLabel}</span>
          </div>
          <div class="supercup-score num">
            ${sc.played ? `${sc.hg} x ${sc.ag}` : 'VS'}
            ${sc.played && sc.ph != null && sc.pa != null ? `<div class="pen-tag">Pênaltis: ${sc.ph} x ${sc.pa}</div>` : ''}
          </div>
          <div class="supercup-team clickable" ${clubLinkAttrs(scA)}>
            ${renderCrest(scA, 42)}
            <strong>${escapeHtml(scA.name)}</strong>
            <span style="font-size:11px; color:var(--text-muted);">${sc.awayLabel}</span>
          </div>
        </div>` : `<p style="margin-top:10px; color:var(--text-muted);">Os finalistas serão definidos após a rodada final da Série A e a Final da Copa.</p>`}
    </div>`;

  if (cupFormat.mode !== '80-7') {
    return `
      ${supercupHtml}
      <div class="card">
        <div class="card-header">
          <div class="card-title">${renderTrophyIcon('cup', 18)} Chaveamento da Copa Nacional (${state.year})</div>
          <div class="card-header-actions">
            <span style="font-size:12px; color:var(--text-muted);">Jogo único • Mando da divisão superior / Ranking</span>
            <button class="btn btn-manual-ctx" data-action="open-manual" data-topic="cup" title="Abrir regras da Copa no Manual">${renderIcon('manual', { size: 15 })} Regras</button>
          </div>
        </div>
        <div class="bracket-scroll">
          <div class="bracket-grid">${renderBracketColumns(state, state.cup.stages)}</div>
        </div>
      </div>`;
  }

  const hasFinalBracket = state.cup.stages[3] && state.cup.stages[3].matches.length > 0;
  const activeView = uiState.cupView || (hasFinalBracket ? 'final' : 'prelim');
  const prelimIdx = Math.max(0, Math.min(2, uiState.cupPrelimStage));

  const prelimNotes = [
    '1ª Fase (64 clubes → 32 jogos): 4 recém-promovidos à Série A + 60 clubes das Séries B, C e D. Divisão superior (ou melhor Ranking na mesma série) joga em casa.',
    '2ª Fase (32 clubes → 16 jogos): os 32 vencedores da 1ª Fase. Divisão superior (ou melhor Ranking na mesma série) joga em casa.',
    '3ª Fase (32 clubes → 16 jogos): entram os 16 remanescentes da Série A do ano anterior — todos os 16 jogam em casa contra os classificados da 2ª Fase.'
  ];

  const viewSwitchHtml = `
    <div class="subtabs" style="margin-bottom:12px;">
      <button class="subtab ${activeView === 'prelim' ? 'active' : ''}" data-action="set-cup-view" data-view="prelim">${renderIcon('tactic-ofensivo', { size: 16 })} Fases Preliminares (1ª a 3ª)</button>
      <button class="subtab ${activeView === 'final' ? 'active' : ''}" data-action="set-cup-view" data-view="final">${renderIcon('bracket', { size: 16 })} Fase Final (Oitavas → Final)</button>
    </div>`;

  let cupBodyHtml = '';
  if (activeView === 'prelim') {
    const stagePills = [0, 1, 2].map(idx => {
      const st = state.cup.stages[idx];
      const countTxt = idx === 0 ? '32 jogos' : '16 jogos';
      const done = st && st.matches.length > 0 && st.matches.every(m => m.played);
      return `
        <button class="subtab ${prelimIdx === idx ? 'active' : ''}" data-action="set-cup-prelim-stage" data-stage="${idx}">
          ${done ? `${renderIcon('check', { size: 14 })} ` : ''}${st.name} (${countTxt})
        </button>`;
    }).join('');

    cupBodyHtml = `
      <div class="search-toolbar">
        <div class="subtabs" style="margin-bottom:0;">${stagePills}</div>
        <input
          type="search"
          id="cupSearchInput"
          class="search-input"
          value="${escapeHtml(uiState.cupSearch)}"
          placeholder="Buscar clube na fase..."
        />
      </div>
      <div class="cup-stage-note">${prelimNotes[prelimIdx]}</div>
      <div id="cupPrelimMatchesContainer">
        ${renderCupPrelimMatchesHtml(state)}
      </div>`;
  } else {
    cupBodyHtml = `
      <div class="cup-stage-note">
        Oitavas, Quartas e Semifinais em jogo único com mando do clube de divisão superior (ou melhor Ranking Nacional na mesma série). Grande Final em campo neutro.
      </div>
      <div class="bracket-scroll">
        <div class="bracket-grid-4">${renderBracketColumns(state, state.cup.stages.slice(3))}</div>
      </div>`;
  }

  return `
    ${supercupHtml}
    <div class="card">
      <div class="card-header">
        <div class="card-title">${renderTrophyIcon('cup', 18)} Copa Nacional — 80 Clubes (${state.year})</div>
        <div class="card-header-actions">
          <span style="font-size:12px; color:var(--text-muted);">7 fases • Jogo único eliminatório</span>
          <button class="btn btn-manual-ctx" data-action="open-manual" data-topic="cup" title="Ler regras completas da Copa e Supercopa">${renderIcon('manual', { size: 15 })} Regras</button>
        </div>
      </div>
      ${viewSwitchHtml}
      ${cupBodyHtml}
    </div>`;
}

/* ==========================================================================
   AGENDA: TODOS OS JOGOS DO CLUBE DO JOGADOR NO ANO
   ========================================================================== */
/** Competições que o clube disputa no ano, para filtrar os jogos dele. Também usado no Perfil. */
export function getGameFilters(state, club, games) {
  return [
    { key: 'all', icon: 'table', label: 'Todas' },
    { key: 'league', trophy: getDivisionsConfig(state)[club.div].key, label: DIV_NAMES[club.div] },
    { key: 'cup', trophy: 'cup', label: 'Copa' },
    { key: 'supercup', trophy: 'supercup', label: 'Supercopa' }
  ].filter(({ key }) => key !== 'supercup' || games.some(({ kind }) => kind === 'supercup'));
}

export const renderGameFilters = (filters, active, attrs) => `
  <div class="subtabs">
    ${filters.map(({ key, icon, trophy, label }) => `<button type="button" class="subtab ${key === active ? 'active' : ''}" ${attrs} data-filter="${key}">${trophy ? renderTrophyIcon(trophy, 14) : renderIcon(icon, { size: 14 })} ${label}</button>`).join('')}
  </div>`;

function getGameTitle({ kind, label }) {
  if (kind === 'league') return `${label.slice(1)}ª rodada`;
  return kind === 'cup' ? `Copa, ${label.replace(' de Final', '')}` : label;
}

function renderAgendaSide(state, match, side) {
  const club = getClubById(state, side === 'home' ? match.homeId : match.awayId);
  const scorers = match.played ? getScorersText(match.events, side) : '';
  return `
    <td class="agenda-club is-${side}">
      <span class="clickable" ${clubLinkAttrs(club)} title="${escapeHtml(club.name)}">${renderCrest(club, 22)}${renderResponsiveClubName(club, 'club-link')}</span>
      ${scorers ? `<small>${escapeHtml(scorers)}</small>` : ''}
    </td>`;
}

/** `isPast`: jogo de outro ano, sem o selo de clássico, que só vale para as rivalidades de hoje. */
function renderAgendaRow(state, club, game, isNext, isPast = false) {
  const { dateIdx, kind, match, reportIndex = match?.played ? findReport(state, dateIdx, match) : -1 } = game;
  const [unit, shortUnit] = usesWeekCalendar(state) ? ['Semana', 'Sem.'] : ['Data', 'Data'];
  const dateCell = `
    <td class="agenda-date">
      <strong><span class="club-label-full">${unit}</span><span class="club-label-short">${shortUnit}</span> ${dateIdx + 1}</strong>
      <small>${kind === 'league' ? '' : `${renderTrophyIcon(kind, 12)} `}${getGameTitle(game)}${match?.isNeutral ? ', campo neutro' : ''}</small>
      ${match && !isPast && isDerby(state, match) ? renderDerbyTag() : ''}
    </td>`;
  if (!match) return `<tr>${dateCell}<td colspan="4" class="agenda-tbd">Adversário a definir</td></tr>`;

  const [own, other] = match.homeId === club.id ? [match.hg, match.ag] : [match.ag, match.hg];
  const result = own > other ? 'V' : own < other ? 'D' : 'E';
  const penalties = match.played && match.ph != null ? `<small class="pen-tag" title="Pênaltis">(${match.ph}-${match.pa})</small>` : '';
  return `
    <tr class="${isNext ? 'followed-row is-next-game' : ''}" ${isNext ? 'aria-current="true"' : ''}>
      ${dateCell}
      ${renderAgendaSide(state, match, 'home')}
      <td class="agenda-score num">${match.played ? `${match.hg} x ${match.ag}${penalties}` : 'x'}${reportIndex >= 0 ? renderReportButton(reportIndex) : ''}</td>
      ${renderAgendaSide(state, match, 'away')}
      <td class="agenda-result">${match.played ? `<span class="dot dot-${result}">${result}</span>` : isNext ? '<span class="agenda-next">Próximo</span>' : ''}</td>
    </tr>`;
}

/** Jogos da Agenda com o filtro aplicado: { club, filters, active, games }. */
function getAgenda(state) {
  const club = getClubById(state, state.followedClubId);
  const allGames = getClubSeasonGames(state, club.id);
  const filters = getGameFilters(state, club, allGames);
  const active = filters.some(({ key }) => key === uiState.agendaFilter) ? uiState.agendaFilter : 'all';
  return { club, filters, active, games: active === 'all' ? allGames : allGames.filter(({ kind }) => kind === active) };
}

/** Anos da Agenda, do mais antigo ao atual: os que têm súmula e o que está em curso. */
export const getAgendaYears = state => [...getReportYears(state).filter(year => year !== state.year).reverse(), state.year];
const getAgendaYear = state => (getAgendaYears(state).includes(uiState.agendaYear) ? uiState.agendaYear : state.year);

export function renderAgendaToolbar(state) {
  const { filters, active } = getAgenda(state);
  const years = getAgendaYears(state);
  const year = getAgendaYear(state);
  const stepper = years.length > 1 ? renderStepperHtml({
    action: 'step-agenda-year', labelHtml: year, labelClass: 'num', prev: 'Ano anterior', next: 'Próximo ano', isFirst: year === years[0], isLast: year === years.at(-1)
  }) : '';
  return `${stepper}${year === state.year ? renderGameFilters(filters, active, 'data-action="set-agenda-filter"') : ''}`;
}

/** Ano que já acabou: os jogos que ficaram guardados nas súmulas. */
function renderPastAgenda(state, year) {
  const games = getYearReports(state, year).map(report => ({
    clubId: report.side === 'home' ? report.homeId : report.awayId,
    dateIdx: report.dateIdx,
    kind: report.competition.startsWith('serie') ? 'league' : report.competition,
    label: report.competition === 'cup' ? getCupFormat(state).stageNames[report.round] : report.competition === 'supercup' ? 'Supercopa' : `R${report.round + 1}`,
    reportIndex: report.index,
    match: { ...report, events: report.goals, played: true }
  }));
  const clubs = [...new Set(games.map(({ clubId }) => clubId))].map(id => getClubById(state, id));
  const facts = clubs.map(club => {
    const { j, v, e, d, gp, gc } = summarizeClubGames(games.filter(({ clubId }) => clubId === club.id), club.id);
    return `${escapeHtml(club.name)}: ${j} ${j > 1 ? 'jogos' : 'jogo'}, ${v}V ${e}E ${d}D, gols ${gp}-${gc}`;
  });
  return { facts, rows: games.map(game => renderAgendaRow(state, getClubById(state, game.clubId), game, false, true)) };
}

/** Só abre com um clube escolhido (TOP_ITEMS, em js/panel-ui.js). */
export function renderAgendaHtml(state) {
  const year = getAgendaYear(state);
  if (year !== state.year) {
    const { facts, rows } = renderPastAgenda(state, year);
    return renderAgendaTable(facts, rows);
  }
  const { club, active, games } = getAgenda(state);
  const next = games.find(({ match }) => match && !match.played);
  const { j, v, e, d, gp, gc } = summarizeClubGames(games, club.id);
  const lostAt = getCupEliminationStage(state, club.id);
  const facts = [
    j ? `${j} ${j > 1 ? 'jogos disputados' : 'jogo disputado'}: ${v}V ${e}E ${d}D, gols ${gp}-${gc}` : 'Nenhum jogo disputado',
    games.length > j ? `${games.length - j} pela frente` : 'nenhum pela frente',
    active === 'cup' && lostAt ? `eliminado (${lostAt})` : ''
  ].filter(Boolean);
  return renderAgendaTable(facts, games.map(game => renderAgendaRow(state, club, game, game === next)));
}

function renderAgendaTable(facts, rows) {
  return `
    <p class="agenda-facts num">${facts.join(' • ')}</p>
    <div class="table-wrap">
      <table class="agenda-table">
        <thead><tr><th class="left">Data</th><th class="agenda-home"><span class="club-label-full">Mandante</span><span class="club-label-short">Casa</span></th><th>Placar</th><th class="left"><span class="club-label-full">Visitante</span><span class="club-label-short">Fora</span></th><th></th></tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    </div>`;
}
