/* ==========================================================================
   PAINEL CENTRAL (Sprint 22.3)
   A casa do jogo: barra do topo e três colunas. Esquerda, o que decidir agora; centro, o time
   ou a rodada; direita, o que está acontecendo. Só monta a tela: quem muda o jogo é js/main.js.
   ========================================================================== */

import { CROWD_LEVELS, getCrowd } from './attendance.js';
import { getClubNature, getFavoriteTactic, getShownAttributes, getShownStrength, getStartTactic, getTrainingTactic } from './attributes.js';
import { getClubBannerColors } from './club-colors.js';
import { DIV_NAMES, ENGINE_CONFIG, TACTICS_CONFIG } from './config.js';
import { renderCrest } from './crests.js';
import {
  getClubById,
  getClubSeasonGames,
  getCupEliminationStage,
  isMatchDate,
  summarizeClubGames,
  usesWeekCalendar
} from './engine.js';
import { getFinance } from './finance.js';
import { renderCash, renderSigned } from './finance-ui.js';
import { getDealsLeft } from './market.js';
import { renderGazetteCoverCard } from './gazette-ui.js';
import { escapeHtml, renderIcon, renderTextWithIcons, renderTrophyIcon } from './icons.js';
import { findFollowedMatchOnDate, renderCrowdLines } from './match-ui.js';
import { RIVAL_STYLES } from './rival-brain.js';
import { renderLegacyUniverseBanner, renderRoundHtml } from './round-ui.js';
import { getPositionLabel, renderFormDots, renderStandingsTable } from './standings-ui.js';
import { clubLinkAttrs, getTacticIconKey, renderStepperHtml, uiState } from './ui-state.js';
import { getDuel } from './head-to-head.js';
import { isDerby } from './rivals.js';
import { describeDuel, renderDerbyTag, renderDuelButton } from './rivals-ui.js';
import { openWindow } from './windows.js';

const GAMES_SHOWN = 5;
const HEADLINES_SHOWN = 8;
/** A partir de quantos pontos de força, já com o mando, um jogo deixa de ser equilibrado. */
const CLEAR_DIFFERENCE = 4;

const isLiveRunning = () => Boolean(uiState.live && !uiState.live.completed);
const isSeasonOver = state => state.dateIndex >= state.calendar.length;
const getFollowedClub = state => getClubById(state, state.followedClubId);

/* ==========================================================================
   BARRA DO TOPO
   ========================================================================== */
const TOP_ICON_SIZE = 40;
/** `section` é o identificador da janela em js/sections.js. */
const TOP_ITEMS = [
  { label: 'Início', icon: 'home', action: 'open-start-menu' },
  { label: 'Agenda', icon: 'calendar', section: 'agenda', needsClub: true },
  { label: 'Tabelas', icon: 'table', section: 'tables' },
  { label: 'Copa', icon: 'bracket', section: 'cup' },
  {
    label: 'Seu time', icon: 'shield', menu: 'team', items: [
      { label: 'Perfil do clube', icon: 'star', action: 'open-club-modal', isOwnClub: true, needsClub: true },
      { label: 'Painel Tático', icon: 'clipboard', section: 'tactics', needsClub: true },
      { label: 'Rivais e fregueses', icon: 'tactic-allout', section: 'rivals', needsClub: true },
      { label: 'Mercado', icon: 'handshake', section: 'market', needsClub: true },
      { label: 'Finanças', icon: 'coin', section: 'finance', needsClub: true },
      { label: 'Trocar de clube', icon: 'swap', action: 'open-club-selector' }
    ]
  },
  { label: 'Estádio', icon: 'stadium', section: 'stadium', needsClub: true },
  { label: 'Jogada!', icon: 'newspaper', action: 'open-gazette' },
  {
    label: 'História', icon: 'history', menu: 'history', items: [
      { label: 'Campeões e recordes', icon: 'trophy-supercup', section: 'champions' },
      { label: 'Ranking', icon: 'ranking', section: 'ranking' },
      { label: 'Clubes', icon: 'search', section: 'clubs' },
      { label: 'Gráficos e mapa', icon: 'chart', section: 'charts' }
    ]
  },
  { label: 'Manual', icon: 'manual', action: 'open-manual', worksLive: true },
  { label: 'Opções', icon: 'settings', action: 'open-settings', id: 'btnSettings' }
];

function renderTopButton(state, { label, icon, action = 'open-section', section = '', id = '', isOwnClub = false, needsClub = false, worksLive = false }, iconSize) {
  const isMissing = (action === 'open-gazette' && !state.gazette?.headline) || (needsClub && !getFollowedClub(state));
  const isDisabled = isMissing || (isLiveRunning() && !worksLive);
  return `
    <button type="button" ${id ? `id="${id}"` : ''} data-action="${action}" ${section ? `data-section="${section}"` : ''} ${isOwnClub ? `data-club-id="${state.followedClubId}"` : ''}
      ${isDisabled ? 'disabled' : ''}>${renderIcon(icon, { size: iconSize })}<span>${label}</span></button>`;
}

/** Com a partida rolando, o menu suspenso vira um botão apagado: `details` não se desliga. */
function renderTopMenu(state, { label, icon, menu, items }) {
  const face = `${renderIcon(icon, { size: TOP_ICON_SIZE })}<span>${label} ▾</span>`;
  if (isLiveRunning()) return `<button type="button" disabled>${face}</button>`;
  return `
    <details class="top-menu" name="top-menu">
      <summary data-action="top-menu" data-menu="${menu}">${face}</summary>
      <div class="top-menu-list">${items.map(item => renderTopButton(state, item, 22)).join('')}</div>
    </details>`;
}

function renderDateStatus(state) {
  if (isSeasonOver(state)) return `<strong>Temporada ${state.year}</strong><span>Encerrada</span>`;
  const unit = usesWeekCalendar(state) ? 'Semana' : 'Data';
  return `<strong>${unit} ${state.dateIndex + 1} de ${state.calendar.length}, ${state.year}</strong><span>${escapeHtml(state.calendar[state.dateIndex].label)}</span>`;
}

export function renderTopbarHtml(state) {
  return `
    <nav class="top-items" aria-label="Seções do jogo">
      ${TOP_ITEMS.map(item => (item.menu ? renderTopMenu(state, item) : renderTopButton(state, item, TOP_ICON_SIZE))).join('')}
    </nav>
    <div class="top-date num">${renderDateStatus(state)}</div>`;
}

/** As cores do clube pintam o cabeçalho dele e o fundo do painel. */
export function syncClubColors(state) {
  const club = getFollowedClub(state);
  const { style } = document.getElementById('appShell');
  const { background, ink } = club ? getClubBannerColors(club) : { background: '', ink: '' };
  style.setProperty('--club', background);
  style.setProperty('--club-ink', ink);
}

/* ==========================================================================
   COLUNA DA ESQUERDA
   ========================================================================== */
function getCupStatus(state, club) {
  if (state.cup.championId === club.id) return 'Campeão';
  const lostAt = getCupEliminationStage(state, club.id);
  if (!lostAt) return 'Em disputa';
  return lostAt === state.cup.stages.at(-1).name ? 'Vice-campeão' : `Eliminado (${lostAt.replace(' de Final', '')})`;
}

const renderMarketLink = () =>
  `<button type="button" class="panel-link" data-action="open-section" data-section="market" ${isLiveRunning() ? 'disabled' : ''}>Mercado aberto</button>`;

/** Caixa do clube e o saldo da última data, que abrem as Finanças. */
function renderCashButton(club, hasLast) {
  const { cash, last } = getFinance(club);
  return `
    <button type="button" class="panel-cash" data-action="open-section" data-section="finance" title="Abrir Finanças" ${isLiveRunning() ? 'disabled' : ''}>
      ${last && hasLast ? `<small title="Saldo da última data">${renderSigned(last)}</small>` : ''}${renderCash(cash)}
    </button>`;
}

function renderClubCard(state, club) {
  const { v, e, d, gp, gc } = summarizeClubGames(getClubSeasonGames(state, club.id), club.id);
  const isMarketOpen = getDealsLeft(state, club) > 0;
  return `
    <section class="panel-box" aria-label="Seu clube">
      <button type="button" class="panel-club" data-action="open-club-modal" data-club-id="${club.id}" title="Abrir o perfil">
        ${renderCrest(club, 42)}
        <span><strong>${escapeHtml(club.name)}</strong><small>${getPositionLabel(state, club.id)} • Força ${getShownStrength(club)}</small></span>
      </button>
      <dl class="panel-facts">
        <div><dt>Fase na liga</dt><dd>${renderFormDots(state, club.id)}</dd></div>
        <div><dt>No ano</dt><dd class="num">${v}V ${e}E ${d}D, gols ${gp}-${gc}</dd></div>
        <div><dt>${renderTrophyIcon('cup', 14)} Copa</dt><dd>${getCupStatus(state, club)}</dd></div>
        <div><dt>Caixa${isMarketOpen ? renderMarketLink() : ''}</dt><dd>${renderCashButton(club, !isMarketOpen)}</dd></div>
      </dl>
    </section>`;
}

/** Próximo jogo já marcado do clube: { info, dateIdx } ou null. */
export function getNextGame(state) {
  for (let dateIdx = state.dateIndex; dateIdx < state.calendar.length; dateIdx++) {
    const info = findFollowedMatchOnDate(state, state.calendar[dateIdx]);
    if (info) return { info, dateIdx };
  }
  return null;
}

export const getRival = (state, { homeId, awayId, userSide }) => getClubById(state, userSide === 'home' ? awayId : homeId);

/** Quão duro é o jogo para o clube do jogador, pela força e pelo mando. */
function getDifficulty(club, rival, { isNeutral, userSide }) {
  const venue = isNeutral ? 0 : ENGINE_CONFIG.homeAdvantage * (userSide === 'home' ? -1 : 1);
  const difference = rival.str - club.str + venue;
  if (difference > CLEAR_DIFFERENCE) return 'Difícil';
  return difference < -CLEAR_DIFFERENCE ? 'Favorável' : 'Equilibrado';
}

const getVenueLabel = ({ isNeutral, userSide }) => (isNeutral ? 'Campo neutro' : userSide === 'home' ? 'Em casa' : 'Fora de casa');

function renderNextGameCard(state, club, next) {
  if (!next) {
    return `
      <section class="panel-box panel-next">
        <h3>Próximo jogo</h3>
        <p>${isSeasonOver(state) ? `O ano de ${state.year} acabou.` : `O ${escapeHtml(club.name)} não tem mais jogos marcados neste ano.`}</p>
      </section>`;
  }
  const { info, dateIdx } = next;
  const rival = getRival(state, info);
  const wait = dateIdx - state.dateIndex;
  const waitText = `Seu clube não joga agora. Volta a campo em ${wait} ${usesWeekCalendar(state) ? 'semana' : 'data'}${wait > 1 ? 's' : ''}.`;
  return `
    <section class="panel-box panel-next">
      <h3>Próximo jogo <span>${getVenueLabel(info)}</span></h3>
      <div class="panel-rival">
        ${renderCrest(rival, 38)}
        <div>
          <span class="clickable club-link" ${clubLinkAttrs(rival)}>${escapeHtml(rival.name)}</span>
          <small>${getPositionLabel(state, rival.id)} • Força ${getShownStrength(rival)}</small>
          <small>${info.compLabel}</small>
        </div>
      </div>
      <p><span class="difficulty is-${getDifficulty(club, rival, info)}">${getDifficulty(club, rival, info)}</span>${isDerby(state, info) ? `${renderDerbyTag()} ` : ''}${wait ? waitText : ''}</p>
      <div class="panel-duel"><span class="num">${describeDuel(getDuel(state, club.id, rival.id))}</span><button type="button" class="panel-link" data-action="open-duel" data-club-id="${rival.id}" ${isLiveRunning() ? 'disabled' : ''}>Confronto direto</button></div>
      ${wait ? '' : `<div>${renderCrowdLines(state, state.calendar[dateIdx], info, 'panel-crowd')}</div>`}
    </section>`;
}

/** O tempo só anda aqui. O mesmo botão muda de nome conforme a data. */
function renderAdvance(state, next) {
  const button = (label, icon, extra = '') => `
    <button type="button" class="btn btn-primary panel-advance ${extra}" data-action="advance" ${isLiveRunning() ? 'disabled' : ''}>${renderIcon(icon, { size: 20 })} ${label}</button>`;
  if (isSeasonOver(state)) return button('Encerrar temporada', 'trophy-supercup', 'btn-gold');
  if (next?.dateIdx === state.dateIndex) return button('Jogar partida', 'play');

  const unit = usesWeekCalendar(state) ? 'semana' : 'data';
  const canWatch = isMatchDate(state.calendar[state.dateIndex]);
  const isDisabled = isLiveRunning() ? 'disabled' : '';
  return `
    ${button(`Avançar ${unit}`, 'play')}
    <div class="panel-advance-more">
      <button type="button" class="btn btn-sm" data-action="skip-to-next-club-match" ${isDisabled}>${renderIcon('fast-forward', { size: 16 })} ${next ? 'Pular até o próximo jogo' : 'Pular até o fim do ano'}</button>
      ${canWatch ? `<button type="button" class="btn btn-sm btn-live" data-action="watch-live" ${isDisabled}>${renderIcon('live', { size: 16 })} Assistir à rodada</button>` : ''}
    </div>`;
}

/** Radar dos cinco atributos. O anel do meio é a força do clube: para fora, acima dela; para dentro, abaixo. */
function renderRadar(club, attributes, selected) {
  const [cx, cy, radius] = [95, 78, 54];
  const at = (share, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / attributes.length;
    return [cx + radius * share * Math.cos(angle), cy + radius * share * Math.sin(angle)].map(n => n.toFixed(1));
  };
  const ring = share => `<polygon class="radar-ring" points="${attributes.map((_, i) => at(share, i)).join(' ')}"/>`;
  const shares = attributes.map(({ value }) => Math.max(0.1, Math.min(1, 0.5 + (value - club.str) / 30)));
  const points = shares.map(at);
  const labels = attributes.map(({ name }, i) => {
    const [x, y] = at(1.24, i);
    return `<text x="${x}" y="${Number(y) + 4}" class="${i === selected ? 'is-selected' : ''}">${name.slice(0, 3)}</text>`;
  }).join('');
  const dots = points.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === selected ? 5.5 : 3}" class="${i === selected ? 'is-selected' : ''}"/>`).join('');
  return `
    <svg class="radar" viewBox="0 0 190 150" role="img" aria-label="Radar: ${attributes.map(({ name, value }) => `${name} ${value}`).join(', ')}">
      ${[1, 0.5].map(ring).join('')}<polygon class="radar-shape" points="${points.join(' ')}"/>${dots}${labels}
    </svg>`;
}

const renderChange = change =>
  (change ? `<span class="attribute-change num ${change > 0 ? 'is-up' : 'is-down'}">${change > 0 ? '▲' : '▼'}${Math.abs(change)}</span>` : '<span class="attribute-change">=</span>');

const renderTactic = tacticId => `${renderIcon(getTacticIconKey(tacticId), { size: 16 })} ${TACTICS_CONFIG[tacticId].name}`;

function renderAttributeCard(club) {
  const index = uiState.panelAttribute;
  const attributes = getShownAttributes(club);
  const { name, summary, value } = attributes[index];
  return `
    <section class="panel-box panel-attribute" aria-label="Atributo em destaque">
      <h3>${name} <strong class="num">${value}</strong></h3>
      ${renderRadar(club, attributes, index)}
      <p>${summary}. Jogar em <span class="tactic-tag">${renderTactic(getTrainingTactic(index))}</span> aprimora.</p>
    </section>`;
}

function renderLeftColumn(state, club, next) {
  if (!club) {
    return `
      <section class="panel-box panel-next">
        <h3>Nenhum clube escolhido</h3>
        <button type="button" class="btn btn-primary" data-action="open-club-selector">${renderIcon('shield', { size: 18 })} Escolher clube</button>
      </section>
      <div class="panel-advance-box">${renderAdvance(state, next)}</div>`;
  }
  return `
    ${renderClubCard(state, club)}
    ${renderNextGameCard(state, club, next)}
    <div class="panel-advance-box">${renderAdvance(state, next)}</div>
    ${renderAttributeCard(club)}`;
}

/* ==========================================================================
   CENTRO: TIME E RODADA
   ========================================================================== */
const renderTabs = (action, tabs, current) => `
  <div class="panel-tabs">
    ${tabs.map(({ id, label }) => `<button type="button" data-action="${action}" data-view="${id}" ${id === current ? 'aria-current="true"' : ''}>${label}</button>`).join('')}
  </div>`;

function renderAttributeTable(state, club) {
  const { clubIds, name: leagueName } = state.leagues[club.div];
  const league = clubIds.map(id => getShownAttributes(getClubById(state, id)));
  const averageOf = i => Math.round(league.reduce((sum, attributes) => sum + attributes[i].value, 0) / league.length);
  const rows = getShownAttributes(club).map(({ name, value, change }, i) => `
    <tr class="${i === uiState.panelAttribute ? 'is-selected' : ''}" data-action="select-attribute" data-index="${i}">
      <th scope="row"><button type="button" data-action="select-attribute" data-index="${i}" data-role="name" aria-pressed="${i === uiState.panelAttribute}">${name}</button></th>
      <td class="num attribute-value">${value}</td>
      <td class="attribute-meter"><div><i style="width:${value}%"></i><b style="left:${averageOf(i)}%" title="Média da ${leagueName}"></b></div></td>
      <td class="num">${averageOf(i)}</td>
      <td>${renderChange(change)}</td>
      <td class="attribute-tactic">${renderTactic(getTrainingTactic(i))}</td>
    </tr>`).join('');
  return `
    <div class="table-wrap">
      <table class="attribute-table">
        <thead><tr><th class="left">Atributo</th><th>Valor</th><th class="attribute-meter"></th><th>Média da série</th><th title="Em relação à característica natural do clube">Mudou</th><th class="attribute-tactic left">Aprimora com</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

/** Os cinco atributos, um time de cada lado. O clube do jogador fica em verde. */
export function renderDuel(state, left, right) {
  const theirs = getShownAttributes(right);
  const color = ({ id }) => (id === state.followedClubId ? 'is-own' : '');
  const rows = getShownAttributes(left).map(({ name, value }, i) => {
    const other = theirs[i].value;
    return `
      <div class="duel-row">
        <strong class="num ${value > other ? 'is-best' : ''}">${value}</strong>
        <div class="duel-bar is-left ${color(left)}"><i style="width:${value}%"></i></div>
        <span>${name}</span>
        <div class="duel-bar ${color(right)}"><i style="width:${other}%"></i></div>
        <strong class="num ${other > value ? 'is-best' : ''}">${other}</strong>
      </div>`;
  }).join('');
  return `<div class="duel"><div class="duel-head"><span>${escapeHtml(left.name)}</span><span>${escapeHtml(right.name)}</span></div>${rows}</div>`;
}

export const describeHabit = club => `O ${escapeHtml(club.name)} ${RIVAL_STYLES[getClubNature(club).style].habit}.`;

function renderStyleCard(club) {
  const favorite = getFavoriteTactic(club);
  return `
    <section class="panel-card">
      <h3>Jeito de jogar <button type="button" class="panel-link" data-action="open-section" data-section="tactics">Painel Tático</button></h3>
      <dl class="panel-facts">
        <div><dt>Estilo natural</dt><dd>${RIVAL_STYLES[getClubNature(club).style].name}</dd></div>
        <div><dt>Tática que você mais usa</dt><dd>${favorite ? `<span class="tactic-tag">${renderTactic(favorite)}</span>` : 'Nenhuma ainda'}</dd></div>
        <div><dt>Postura de saída</dt><dd><span class="tactic-tag">${renderTactic(getStartTactic(club))}</span></dd></div>
      </dl>
      <p>${favorite
        ? `Ao vivo, o time aprimora a postura usada; no simulado, ${TACTICS_CONFIG[favorite].name}.`
        : 'Até você comandar uma partida ao vivo, cada jogo aprimora o estilo natural.'}</p>
    </section>`;
}

/** Casa, fora e copas: os mesmos jogos do total, em três linhas. */
function renderCampaignCard(state, club) {
  const games = getClubSeasonGames(state, club.id).filter(({ match }) => match?.played);
  const isHome = ({ match }) => match.homeId === club.id;
  const groups = [
    ['Liga, em casa', games.filter(game => game.kind === 'league' && isHome(game))],
    ['Liga, fora', games.filter(game => game.kind === 'league' && !isHome(game))],
    ['Copas', games.filter(game => game.kind !== 'league')],
    ['Total', games]
  ];
  const rows = groups.map(([label, list]) => {
    const { j, v, e, d, gp, gc } = summarizeClubGames(list, club.id);
    const share = j ? `${Math.round(((v * 3 + e) / (j * 3)) * 100)}%` : '–';
    return `<tr><th scope="row">${label}</th>${[j, v, e, d, `${gp}-${gc}`, share].map(value => `<td class="num">${value}</td>`).join('')}</tr>`;
  }).join('');
  return `
    <section class="panel-card panel-campaign">
      <h3>Campanha de ${state.year}</h3>
      <div class="table-wrap">
        <table class="campaign-table">
          <thead><tr><th></th><th>J</th><th>V</th><th>E</th><th>D</th><th>Gols</th><th title="Pontos ganhos, de cada 100 possíveis">Aprov.</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>`;
}

function renderTeamTab(state, club, next) {
  const rival = next && getRival(state, next.info);
  return `
    ${renderAttributeTable(state, club)}
    <div class="panel-pair">
      <section class="panel-card">
        <h3>${rival ? 'Contra o próximo adversário' : 'Próximo adversário'}</h3>
        ${rival ? `${renderDuel(state, club, rival)}<p>${describeHabit(rival)}</p>` : '<p>Sem jogo marcado até o fim do ano.</p>'}
      </section>
      ${renderStyleCard(club)}
    </div>
    ${renderCampaignCard(state, club)}`;
}

const CENTER_TABS = [{ id: 'team', label: 'Time' }, { id: 'round', label: 'Rodada' }];

function renderCenterColumn(state, club, next) {
  const view = club && !uiState.live ? uiState.panelCenter : 'round';
  const tabs = club && !uiState.live ? CENTER_TABS : CENTER_TABS.slice(1);
  return `
    <section class="panel-box panel-main">
      ${renderTabs('set-panel-center', tabs, view)}
      <div class="panel-body">${view === 'team' ? renderTeamTab(state, club, next) : renderRoundHtml(state)}</div>
    </section>`;
}

/* ==========================================================================
   COLUNA DA DIREITA: RESUMO, TABELA E NOTÍCIAS
   ========================================================================== */
function renderGameTile(state, club, { kind, match }) {
  const isHome = match.homeId === club.id;
  const rival = getClubById(state, isHome ? match.awayId : match.homeId);
  const venue = match.isNeutral ? 'Neutro' : isHome ? 'Casa' : 'Fora';
  const [own, other] = isHome ? [match.hg, match.ag] : [match.ag, match.hg];
  const result = own > other ? 'V' : own < other ? 'D' : 'E';
  const competition = { cup: 'Copa', supercup: 'Supercopa' }[kind];
  const text = match.played ? `${own}-${other}` : venue;
  return `
    <button type="button" class="game-tile ${match.played ? `is-${result}` : ''} ${competition ? 'is-cup' : ''}" data-action="open-club-modal" data-club-id="${rival.id}"
      title="${escapeHtml(`${rival.name}, ${venue}${competition ? `, ${competition}` : ''}`)}">${renderCrest(rival, 24)}<span class="num">${text}</span></button>`;
}

function renderGameTiles(state, club, title, games, emptyText) {
  return `
    <section>
      <h3>${title}</h3>
      ${games.length ? `<div class="game-tiles">${games.map(game => renderGameTile(state, club, game)).join('')}</div>` : `<p>${emptyText}</p>`}
    </section>`;
}

function renderSummaryTab(state, club) {
  const games = getClubSeasonGames(state, club.id).filter(({ match }) => match && match.homeId != null);
  const played = games.filter(({ match }) => match.played).slice(-GAMES_SHOWN);
  const coming = games.filter(({ match }) => !match.played).slice(0, GAMES_SHOWN);
  return `
    ${renderGameTiles(state, club, 'Últimos jogos', played, 'O ano ainda não começou para o seu clube.')}
    ${renderGameTiles(state, club, 'Próximos jogos', coming, 'Sem jogos marcados até o fim do ano.')}
    <section>
      <h3>${DIV_NAMES[club.div]} <button type="button" class="panel-link" data-action="set-panel-side" data-view="table">Ver a tabela</button></h3>
      ${renderStandingsTable(state, club.div, { isCompact: true, aroundClubId: club.id })}
    </section>`;
}

function renderTableTab(state) {
  const div = uiState.centralTableDiv;
  return `
    <div class="panel-side-head">
      ${renderStepperHtml({
        action: 'step-central-table-div',
        labelHtml: DIV_NAMES[div],
        labelClass: 'stepper-label--div',
        prev: 'Divisão anterior',
        next: 'Próxima divisão',
        isFirst: div <= 0,
        isLast: div >= state.leagues.length - 1
      })}
      <button type="button" class="btn btn-sm" data-action="open-section" data-section="tables" data-div="${div}" ${isLiveRunning() ? 'disabled' : ''}>Completa</button>
    </div>
    ${renderStandingsTable(state, div, { isCompact: true })}`;
}

function renderNewsTab(state) {
  // A primeira manchete de um universo novo é só texto; as demais têm também o tom
  const headlines = state.headlines.slice(0, HEADLINES_SHOWN).map(headline =>
    `<div class="headline-item ${headline.tone ?? ''}">${renderTextWithIcons(headline.text ?? headline, 15)}</div>`).join('');
  return `
    ${renderGazetteCoverCard(state)}
    <section>
      <h3>Plantão</h3>
      <div class="headline-list">${headlines || '<p>As notícias chegam com a primeira rodada.</p>'}</div>
    </section>`;
}

const SIDE_TABS = [
  { id: 'summary', label: 'Resumo', render: renderSummaryTab, needsClub: true },
  { id: 'table', label: 'Tabela', render: renderTableTab },
  { id: 'news', label: 'Notícias', render: renderNewsTab }
];

function renderRightColumn(state, club) {
  const tabs = SIDE_TABS.filter(tab => club || !tab.needsClub);
  const current = tabs.find(({ id }) => id === uiState.panelSide) ?? tabs[0];
  return `
    <section class="panel-box panel-side">
      ${renderTabs('set-panel-side', tabs, current.id)}
      <div class="panel-body">${current.render(state, club)}</div>
    </section>`;
}

export function renderPanelHtml(state) {
  const club = getFollowedClub(state);
  const next = club ? getNextGame(state) : null;
  return `
    ${renderLegacyUniverseBanner(state)}
    <div class="panel">
      <div class="panel-left">${renderLeftColumn(state, club, next)}</div>
      <div class="panel-center">${renderCenterColumn(state, club, next)}</div>
      <div class="panel-right">${renderRightColumn(state, club)}</div>
    </div>`;
}

/* ==========================================================================
   JANELA DIA DE JOGO
   ========================================================================== */
export function openMatchDayWindow(state) {
  const info = findFollowedMatchOnDate(state, state.calendar[state.dateIndex]);
  const club = getFollowedClub(state);
  const rival = getRival(state, info);
  const crowd = getCrowd(state, state.calendar[state.dateIndex], info);
  const side = (id, { level, reason }) => {
    const team = getClubById(state, id);
    return `
      <div class="match-day-club">
        ${renderCrest(team, 64)}
        <strong>${escapeHtml(team.name)}</strong>
        <small>${getPositionLabel(state, id)} • Força ${getShownStrength(team)}</small>
        ${renderFormDots(state, id)}
        <small>Torcida: <b>${CROWD_LEVELS[level]}</b><br>${reason}</small>
      </div>`;
  };
  openWindow('match-day', `
    <div class="modal-header">
      <h3>${renderIcon('stadium', { size: 20 })} Dia de jogo</h3>
      <button type="button" class="modal-close" data-action="close-modal" title="Fechar (Esc)" aria-label="Fechar">✕</button>
    </div>
    <div class="match-day">
      ${side(info.homeId, crowd.home)}
      <div class="match-day-middle">
        <span class="vs-pill">VS</span>
        <strong>${getVenueLabel(info)}</strong>
        <small>${info.compLabel}</small>
        ${isDerby(state, info) ? renderDerbyTag() : ''}
        <span class="difficulty is-${getDifficulty(club, rival, info)}">${getDifficulty(club, rival, info)}</span>
      </div>
      ${side(info.awayId, crowd.away)}
    </div>
    ${renderDuel(state, getClubById(state, info.homeId), getClubById(state, info.awayId))}
    <p class="match-day-note">Retrospecto do ${escapeHtml(club.name)}: <strong class="num">${describeDuel(getDuel(state, club.id, rival.id))}</strong>. ${renderDuelButton(rival.id, 'panel-link')}</p>
    <p class="match-day-note">${describeHabit(rival)}${info.isKnockout ? ' Jogo único: empate vai para os pênaltis.' : ''}</p>
    <div class="match-day-actions">
      <button type="button" class="btn btn-live" data-action="watch-live">${renderIcon('live', { size: 19 })} Ver ao vivo e comandar</button>
      <button type="button" class="btn btn-primary" data-action="sim-round">${renderIcon('play', { size: 18 })} Simular</button>
    </div>
    <p class="match-day-note">A postura e os uniformes são escolhidos no pré-jogo, ao vivo. Teclas: <kbd>L</kbd> ao vivo, <kbd>S</kbd> simular.</p>
  `, { title: 'Dia de jogo', boxClass: 'match-day-box' });
}
