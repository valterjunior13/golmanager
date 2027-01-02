/* ==========================================================================
   CAMADA DE INTERFACE PRINCIPAL (MENU, PERFIL, OPÇÕES E DEMAIS JANELAS)
   O painel central fica em js/panel-ui.js, e as seções do jogo, em js/sections.js.
   ========================================================================== */

import { INITIAL_YEAR, INITIAL_CLUBS_DATA, DIV_NAMES, DIV_SHORT } from './config.js';
import { renderBrandEmblemSvg } from './brand.js';
import { BROADCAST_LEVELS } from './broadcast.js';
import { BUILD_INFO } from './build-info.js';
import { renderCrest } from './crests.js';
import { escapeHtml, renderIcon, renderTrophyIcon, renderStars } from './icons.js';
import { renderManualModalHtml } from './manuals.js';
import { NEWS } from './news.js';
import { getTopWindowBox, openWindow, replaceContent, returnToWindow } from './windows.js';
import { getClubNature, getShownAttributes, getShownStrength } from './attributes.js';
import { RIVAL_STYLES } from './rival-brain.js';
import { COMMENTATOR_STYLES, COMMENTATOR_ORDER } from './commentary.js';
import { createTitleCelebrationController } from './match-canvas.js';
import {
  getDivisionsConfig,
  getCupFormat,
  getClubById,
  getNationalRanking,
  getSortedStandings,
  getClubBadges,
  getClubSeasonGames,
  getCupEliminationStage,
  summarizeClubGames
} from './engine.js';
import { BRAZIL_STATES, getClubUf, renderStateHighlightMap } from './brazil-map.js';
import { isLegacyUniverse, getStateStorageStats } from './state.js';
import { getPrefs, FONT_MODES, CREST_STYLES } from './prefs.js';
import {
  uiState,
  clubLinkAttrs,
  syncUiWithPrefs,
  setLiveSpeed,
  getChannelIconKey,
  matchesClubFilter,
  getDefaultCentralDateIndex,
  getCentralViewDateIndex,
  syncTableRoundToLatest,
  syncUiWithFollowedClub,
  showToast
} from './ui-state.js';
import { buildGazetteModalHtml } from './gazette-ui.js';
import {
  findFollowedMatchOnDate,
  prepareLiveSimulation,
  refreshPreMatchIntro,
  setMatchKitChoice,
  getFeedToggleLabel,
  markFeedPlay,
  getOthersToggleLabel,
  stopLiveTimer,
  renderInteractiveMatchScreen,
  updateLiveView
} from './match-ui.js';
import {
  findMatchingClub,
  initStrengthChoice,
  readSelectedClub,
  refreshStrengthChoice,
  renderNewUniverseOptionsHtml,
  renderSaveClubOptionsHtml,
  renderStrengthChoiceHtml
} from './strength-choice.js';
import { renderPanelHtml, renderTopbarHtml, syncClubColors } from './panel-ui.js';
import { getGameFilters, renderGameFilters } from './competition-ui.js';
import { refreshOpenSections } from './sections.js';
import { isDerby } from './rivals.js';
import { renderDerbyTag, renderDuelButton } from './rivals-ui.js';

// Re-exportações para manter contrato estável com js/main.js e js/dev-tools.js
export {
  uiState,
  syncUiWithPrefs,
  setLiveSpeed,
  getDefaultCentralDateIndex,
  getCentralViewDateIndex,
  syncTableRoundToLatest,
  syncUiWithFollowedClub,
  showToast,
  findFollowedMatchOnDate,
  prepareLiveSimulation,
  refreshPreMatchIntro,
  setMatchKitChoice,
  getFeedToggleLabel,
  markFeedPlay,
  getOthersToggleLabel,
  stopLiveTimer,
  updateLiveView
};

let activeCelebrationCtrl = null;

function destroyCelebrationController() {
  if (activeCelebrationCtrl) {
    activeCelebrationCtrl.destroy();
    activeCelebrationCtrl = null;
  }
}

/* ==========================================================================
   LOGO VETORIAL ESTILIZADA DO GOLMANAGER & MONTAGEM DE ÍCONES ESTÁTICOS
   ========================================================================== */
export function mountStaticIcons(root = document) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('.icon-slot[data-icon]').forEach(slot => {
    const iconName = slot.dataset.icon;
    const size = Number(slot.dataset.size) || 16;
    slot.innerHTML = renderIcon(iconName, { size });
  });
}

export function mountStaticBrandLogos() {
  const splashSlot = document.getElementById('splashLogoSlot');
  if (splashSlot) {
    splashSlot.innerHTML = `
      ${renderBrandEmblemSvg(84)}
      <div class="start-menu-title" style="margin-top:4px;">GolManager</div>
    `;
  }
  const splashTag = document.getElementById('splashTagline');
  if (splashTag) {
    splashTag.textContent = `16-BIT FOOTBALL MANAGER • 80 CLUBES • ${BUILD_INFO.version.toUpperCase()}`;
  }
  mountStaticIcons(document);
}

/* ==========================================================================
   MENU PRINCIPAL
   ========================================================================== */
function renderMenuButton({ action, label, icon, extra = '', isPrimary = false }) {
  return `
    <button type="button" class="snes-menu-btn ${isPrimary ? 'is-primary' : ''}" data-action="${action}">
      <span class="snes-menu-icon">${renderIcon(icon, { size: 32 })}</span>
      <span class="snes-menu-label">${label}</span>${extra}
    </button>`;
}

function renderNewsHtml() {
  return NEWS.map(({ version, lines }) => `
    <h3>Versão ${version}</h3>
    <ul>${lines.map(line => `<li>${line}</li>`).join('')}</ul>`).join('');
}

export function renderStartMenu(state) {
  const container = document.getElementById('startMenuScreen');
  if (!container) return;

  const prefs = getPrefs();
  const club = state.followedClubId !== null ? getClubById(state, state.followedClubId) : null;
  const isDark = prefs.theme === 'dark';
  const clubTag = club
    ? `<span class="start-menu-club">${escapeHtml(club.name)} ${renderCrest(club, 28)}</span>`
    : '';

  container.innerHTML = `
    <div class="start-menu-wrap">
      <div class="start-menu-grid">
        <div>
          <header class="start-menu-brand">
            ${renderBrandEmblemSvg(76)}
            <div class="start-menu-logo-text">
              <h1 class="start-menu-title">GolManager</h1>
              <div class="start-menu-subtitle">Simulador Clássico de Futebol Brasileiro</div>
            </div>
          </header>
          <nav class="snes-menu-list" aria-label="Menu principal">
            ${renderMenuButton({ action: 'menu-new-universe', label: 'Novo jogo', icon: 'spark', isPrimary: !club })}
            ${club ? renderMenuButton({ action: 'menu-continue', label: 'Continuar', icon: 'play', extra: clubTag, isPrimary: true }) : ''}
            ${renderMenuButton({ action: 'open-editor', label: 'Editor', icon: 'studio' })}
            ${renderMenuButton({ action: 'open-settings', label: 'Opções', icon: 'settings' })}
          </nav>
        </div>
        <details class="snes-menu-panel menu-news" open>
          <summary class="snes-panel-kicker">Novidades</summary>
          ${renderNewsHtml()}
        </details>
      </div>

      <footer class="menu-footer">
        <button
          type="button"
          class="start-menu-build-tag num"
          id="buildInfoTag"
          data-action="dev-build-tap"
          title="Build ${escapeHtml(BUILD_INFO.label)} (${escapeHtml(BUILD_INFO.timezone)})"
        >${escapeHtml(BUILD_INFO.label)}</button>
        <button type="button" class="btn btn-sm" data-action="open-manual" data-topic="overview">${renderIcon('manual', { size: 18 })} Manual</button>
        <button type="button" class="btn btn-sm" data-action="toggle-theme">${renderIcon(isDark ? 'moon' : 'sun', { size: 18 })} ${isDark ? 'Estádio Noturno' : 'Dia de Jogo'}</button>
        <button type="button" class="btn btn-sm" data-action="toggle-sound">${renderIcon(prefs.soundEnabled ? 'sound-on' : 'sound-off', { size: 18 })} Som: ${prefs.soundEnabled ? 'ligado' : 'desligado'}</button>
      </footer>
    </div>
  `;
}

export function openGazetteModal(state, pageId = 'front') {
  const html = buildGazetteModalHtml(state, pageId);
  if (!html) return;
  uiState.gazettePage = pageId;
  openWindow('gazette', html, { title: 'Jogada!', isWide: true, boxClass: 'modal-gazette' });
}

/* ==========================================================================
   MODAL DE COMEMORAÇÃO DE TÍTULO (CANVAS PIXEL-ART + ESCUDO + TAÇA OFICIAL)
   ========================================================================== */
export function openTitleCelebrationModal(state, config = {}) {
  const club = getClubById(state, config.clubId);
  if (!club) return;

  const titleKey = config.titleKey || 'serieA';
  const competitionName = config.competitionName || 'Campeonato Nacional';
  const year = config.year || state.year;
  const isUserClub = state.followedClubId === club.id;

  openWindow('celebration', `
    <div class="title-celebration-wrap">
      <div class="modal-header" style="margin-bottom:0;">
        <div>
          <h3>${renderTrophyIcon(titleKey, 20)} Festa do Campeão — ${escapeHtml(competitionName)} ${year}</h3>
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
            ${isUserClub ? 'Conquista sob o seu comando!' : `Comemoração oficial de ${escapeHtml(club.name)}`}
          </div>
        </div>
        <button type="button" class="modal-close" data-action="close-modal">✕</button>
      </div>

      <div class="title-celebration-stage">
        <canvas id="titleCelebrationCanvas" width="512" height="256"></canvas>
      </div>

      <div class="title-celebration-hero">
        ${renderCrest(club, 56)}
        <div class="title-celebration-copy">
          <span class="title-celebration-kicker">${renderTrophyIcon(titleKey, 16)} CAMPEÃO • ${escapeHtml(competitionName.toUpperCase())} ${year}</span>
          <div class="title-celebration-club">${escapeHtml(club.name)}</div>
          <div class="title-celebration-sub">
            ${escapeHtml(club.city)} • Força <strong>${getShownStrength(club)}</strong>
            ${isUserClub ? ` • ${renderIcon('star-full', { size: 13 })} Seu Clube` : ''}
          </div>
        </div>
        ${renderTrophyIcon(titleKey, 42)}
      </div>

      <div class="title-celebration-footer">
        <button type="button" class="btn btn-primary" data-action="close-modal">${renderIcon('check', { size: 16 })} Fechar Festa</button>
      </div>
    </div>
  `, { title: 'Festa do Campeão', isWide: true, onClose: destroyCelebrationController });

  const canvas = document.getElementById('titleCelebrationCanvas');
  if (canvas) {
    activeCelebrationCtrl = createTitleCelebrationController(canvas, {
      club,
      titleKey,
      competitionName,
      year,
      broadcastLevel: config.broadcastLevel ?? getPrefs().tvLevel
    });
    activeCelebrationCtrl.start();
  }
}

/* ==========================================================================
   MODAL DE RESUMO DE FIM DE TEMPORADA (COM "VER FESTA" PARA OS 6 CAMPEÕES)
   ========================================================================== */
function getClubCupCampaignLabel(state, clubId) {
  if (!state.cup || !Array.isArray(state.cup.stages)) return '—';
  if (state.cup.championId === clubId) return 'Campeão da Copa Nacional';

  for (let i = state.cup.stages.length - 1; i >= 0; i--) {
    const st = state.cup.stages[i];
    if (!st || !Array.isArray(st.matches)) continue;
    const hit = st.matches.find(m => m.homeId === clubId || m.awayId === clubId);
    if (hit) {
      if (i === state.cup.stages.length - 1) return 'Vice-Campeão da Copa';
      return `Eliminado em ${st.name}`;
    }
  }
  return '—';
}

export function openSeasonSummaryModal(state) {
  const divsCfg = getDivisionsConfig(state);
  const standingsByDiv = state.leagues.map(lg => getSortedStandings(lg, state.clubs));

  const champA = getClubById(state, standingsByDiv[0]?.[0]?.clubId);
  const champB = getClubById(state, standingsByDiv[1]?.[0]?.clubId);
  const champC = getClubById(state, standingsByDiv[2]?.[0]?.clubId);
  const champD = getClubById(state, standingsByDiv[3]?.[0]?.clubId);
  const champCup = getClubById(state, state.cup?.championId);
  const champSC = getClubById(state, state.supercup?.winnerId);

  const userClub = state.followedClubId !== null ? getClubById(state, state.followedClubId) : null;
  let userHeroHtml = '';
  let focusDiv = 0;

  if (userClub) {
    focusDiv = userClub.div;
    const userDivCfg = divsCfg[userClub.div];
    const userStandings = standingsByDiv[userClub.div] || [];
    const userIdx = userStandings.findIndex(r => r.clubId === userClub.id);
    const userPos = userIdx >= 0 ? userIdx + 1 : 0;
    const row = userIdx >= 0 ? userStandings[userIdx] : null;
    const sg = row ? row.gp - row.gc : 0;
    const cupLabel = getClubCupCampaignLabel(state, userClub.id);

    const wonSerieA = userClub.div === 0 && userPos === 1;
    const wonLowerDiv = userClub.div > 0 && userPos === 1;
    const promoted = userClub.div > 0 && userPos > 0 && userPos <= userDivCfg.promoteCount;
    const relegated = userDivCfg.relegateCount > 0 && userPos > userDivCfg.clubCount - userDivCfg.relegateCount;
    const wonCup = champCup && champCup.id === userClub.id;
    const wonSC = champSC && champSC.id === userClub.id;

    let verdictHtml = `${renderIcon('check', { size: 16 })} Permanência Garantida`;
    let verdictTone = 'pitch';
    if (wonSerieA && wonCup) {
      verdictHtml = `${renderTrophyIcon('supercup', 18)} DOBRADINHA HISTÓRICA!`;
      verdictTone = 'gold';
    } else if (wonSerieA) {
      verdictHtml = `${renderTrophyIcon('serieA', 18)} CAMPEÃO DA SÉRIE A!`;
      verdictTone = 'gold';
    } else if (wonCup) {
      verdictHtml = `${renderTrophyIcon('cup', 18)} CAMPEÃO DA COPA!`;
      verdictTone = 'gold';
    } else if (wonLowerDiv) {
      const divKey = ['serieA', 'serieB', 'serieC', 'serieD'][userClub.div] || 'serieB';
      verdictHtml = `${renderTrophyIcon(divKey, 18)} CAMPEÃO DA ${DIV_NAMES[userClub.div].toUpperCase()}!`;
      verdictTone = 'gold';
    } else if (promoted) {
      verdictHtml = `${renderIcon('upload', { size: 16 })} ACESSO GARANTIDO (G${userDivCfg.promoteCount})!`;
      verdictTone = 'blue';
    } else if (relegated) {
      verdictHtml = `${renderIcon('warning', { size: 16 })} REBAIXADO (Z${userDivCfg.relegateCount})`;
      verdictTone = 'red';
    } else if (wonSC) {
      verdictHtml = `${renderTrophyIcon('supercup', 18)} CAMPEÃO DA SUPERCOPA!`;
      verdictTone = 'gold';
    }

    userHeroHtml = `
      <div class="season-summary-hero">
        <div class="season-summary-club-left">
          ${renderCrest(userClub, 58)}
          <div>
            <div class="season-summary-club-kicker">${renderIcon('star-full', { size: 15 })} BALANÇO DO SEU CLUBE • ${state.year}</div>
            <div class="season-summary-club-name">${escapeHtml(userClub.name)}</div>
            <div class="season-summary-club-line">
              <strong>${userPos}º na ${DIV_NAMES[userClub.div]}</strong>
              ${row ? ` • ${row.pts} pts (${row.v}V ${row.e}E ${row.d}D • SG ${sg > 0 ? '+' + sg : sg})` : ''}
            </div>
            <div class="season-summary-club-line">
              Copa Nacional: <strong>${escapeHtml(cupLabel)}</strong>${wonSC ? ` • ${renderTrophyIcon('supercup', 14)} Campeão da Supercopa` : ''}
            </div>
          </div>
        </div>
        <div class="season-verdict-badge ${verdictTone}">${verdictHtml}</div>
      </div>`;
  }

  const champCards = [
    { key: 'serieA', label: 'Campeão Série A', compName: 'Série A', club: champA, hi: true },
    { key: 'cup', label: 'Copa Nacional', compName: 'Copa Nacional', club: champCup, hi: true },
    { key: 'supercup', label: 'Supercopa Nacional', compName: 'Supercopa Nacional', club: champSC, hi: true },
    { key: 'serieB', label: 'Campeão Série B', compName: 'Série B', club: champB, hi: false },
    { key: 'serieC', label: 'Campeão Série C', compName: 'Série C', club: champC, hi: false },
    { key: 'serieD', label: 'Campeão Série D', compName: 'Série D', club: champD, hi: false }
  ].map(item => `
    <div class="summary-champ-card ${item.hi ? 'highlight' : ''}">
      <div class="summary-champ-top">
        <span class="summary-champ-label">${renderTrophyIcon(item.key, 18)} ${item.label}</span>
        ${item.club ? `
          <button
            type="button"
            class="btn btn-sm btn-celebrate-mini"
            data-action="open-title-celebration"
            data-club-id="${item.club.id}"
            data-title-key="${item.key}"
            data-comp-name="${escapeHtml(item.compName)}"
            data-year="${state.year}"
            title="Assistir comemoração pixel-art de ${escapeHtml(item.club.name)}"
          >${renderIcon('spark', { size: 12 })} Festa</button>` : ''}
      </div>
      <div class="summary-champ-club">
        ${item.club ? `${renderCrest(item.club, 24)} <span>${escapeHtml(item.club.name)}</span>` : '<span>—</span>'}
      </div>
    </div>`).join('');

  const promoSourceDiv = focusDiv === 0 ? 1 : focusDiv;
  const promoCfg = divsCfg[promoSourceDiv];
  const promoList = (standingsByDiv[promoSourceDiv] || []).slice(0, promoCfg.promoteCount);
  const promoTitle = `${renderIcon('upload', { size: 16 })} Sobem da ${DIV_NAMES[promoSourceDiv]} → ${DIV_NAMES[promoSourceDiv - 1]}`;

  const relegSourceDiv = focusDiv === 3 ? 2 : focusDiv;
  const relegCfg = divsCfg[relegSourceDiv];
  const relegList = (standingsByDiv[relegSourceDiv] || []).slice(-relegCfg.relegateCount);
  const relegTitle = `${renderIcon('warning', { size: 16 })} Caem da ${DIV_NAMES[relegSourceDiv]} → ${DIV_NAMES[relegSourceDiv + 1]}`;

  const renderMoverRows = list => list.map(row => {
    const c = getClubById(state, row.clubId);
    if (!c) return '';
    return `
      <div class="summary-mover-item">
        ${renderCrest(c, 20)}
        <span>${escapeHtml(c.name)}</span>
        <span class="num" style="margin-left:auto; font-size:11.5px; color:var(--text-muted);">${row.pts} pts</span>
      </div>`;
  }).join('');

  openWindow('season-summary', `
    <div class="season-summary-wrap">
      <div class="modal-header" style="margin-bottom:0;">
        <div>
          <h3>${renderIcon('flag', { size: 18 })} Resumo Oficial da Temporada ${state.year}</h3>
          <div style="font-size:12px; color:var(--text-muted); margin-top:3px;">Confira todos os campeões (clique em "Festa" para ver a comemoração 16-bit) antes de iniciar ${state.year + 1}.</div>
        </div>
        <button type="button" class="modal-close" data-action="close-modal">✕</button>
      </div>

      ${userHeroHtml}

      <div>
        <div class="settings-section-title" style="margin-bottom:8px;">
          <span>${renderTrophyIcon('supercup', 18)} Quadro de Campeões de ${state.year}</span>
        </div>
        <div class="season-summary-champions">
          ${champCards}
        </div>
      </div>

      <div class="season-summary-movers">
        <div class="summary-mover-box promo">
          <div class="summary-mover-title">${promoTitle}</div>
          <div class="summary-mover-list">${renderMoverRows(promoList)}</div>
        </div>
        <div class="summary-mover-box releg">
          <div class="summary-mover-title">${relegTitle}</div>
          <div class="summary-mover-list">${renderMoverRows(relegList)}</div>
        </div>
      </div>

      <div class="season-summary-footer">
        <button type="button" class="btn" data-action="close-modal">Continuar Conferindo ${state.year}</button>
        <button type="button" class="btn btn-gold" data-action="next-season">${renderIcon('play', { size: 16 })} Iniciar Temporada ${state.year + 1}</button>
      </div>
    </div>
  `, { title: `Resumo de ${state.year}`, isWide: true });
}

/* ==========================================================================
   MANUAL E PERFIL DO CLUBE
   ========================================================================== */
export function openManualModal(topicId = 'overview') {
  openWindow('manual', renderManualModalHtml(topicId), { title: 'Manual', isWide: true });
}

const COMPETITIONS = [
  { key: 'serieA', shortName: 'Série A', fullName: 'Série A' },
  { key: 'cup', shortName: 'Copa', fullName: 'Copa Nacional' },
  { key: 'supercup', shortName: 'Supercopa', fullName: 'Supercopa' },
  { key: 'serieB', shortName: 'Série B', fullName: 'Série B' },
  { key: 'serieC', shortName: 'Série C', fullName: 'Série C' },
  { key: 'serieD', shortName: 'Série D', fullName: 'Série D' }
];

function renderClubBadgesHtml(state, club) {
  const { titleKeys, climb } = getClubBadges(state, club);
  const badges = COMPETITIONS
    .filter(c => titleKeys.includes(c.key))
    .map(c => `<span class="club-badge club-badge--champion">${renderTrophyIcon(c.key, 17)} Atual campeão da ${c.fullName}</span>`);
  if (climb) {
    const text = climb === 'first' ? 'Primeira vez na' : 'De volta à';
    badges.push(`<span class="club-badge club-badge--climb">${renderIcon('spark', { size: 16 })} ${text} ${DIV_NAMES[club.div]}</span>`);
  }
  return badges.length > 0 ? `<div class="club-profile-row">${badges.join('')}</div>` : '';
}

function renderClubGameRowHtml(state, clubId, { kind, label, match }) {
  const rowClass = kind === 'league' ? 'season-game' : 'season-game season-game--cup';
  const trophy = kind === 'league' ? '' : `${renderTrophyIcon(kind, 12)} `;
  const labelHtml = `<span class="season-game-label">${trophy}${label.replace(' de Final', '')}</span>`;
  if (!match) {
    return `
      <div class="${rowClass}">
        ${labelHtml}<span class="season-game-venue">—</span>
        <span class="season-game-tbd">Adversário a definir</span>
        <span class="season-game-score">–</span><span></span>
      </div>`;
  }

  const isHome = match.homeId === clubId;
  const opponent = getClubById(state, isHome ? match.awayId : match.homeId);
  const venue = match.isNeutral ? 'Neutro' : isHome ? 'Casa' : 'Fora';
  let scoreHtml = '–';
  let resultHtml = '<span></span>';
  if (match.played) {
    const [gf, ga] = isHome ? [match.hg, match.ag] : [match.ag, match.hg];
    const [penFor, penAgainst] = isHome ? [match.ph, match.pa] : [match.pa, match.ph];
    const result = gf > ga ? 'V' : gf < ga ? 'D' : 'E';
    const penHtml = penFor != null
      ? ` <small class="pen-tag" title="Pênaltis: ${penFor} x ${penAgainst}">(${penFor}-${penAgainst})</small>`
      : '';
    scoreHtml = `${gf} x ${ga}${penHtml}`;
    resultHtml = `<span class="dot dot-${result}">${result}</span>`;
  }
  return `
    <div class="${rowClass}">
      ${labelHtml}<span class="season-game-venue">${venue}</span>
      <span class="season-game-club clickable" ${clubLinkAttrs(opponent)} title="${escapeHtml(opponent.name)}">
        ${renderCrest(opponent, 18)}<span class="club-link">${escapeHtml(opponent.name)}</span>
      </span>
      <span class="season-game-score num">${scoreHtml}</span>${resultHtml}
    </div>`;
}

function renderClubGamesListHtml(state, clubId, title, games, emptyText) {
  const drawnCount = games.filter(g => g.match).length;
  return `
    <div class="season-games">
      <div class="season-games-head"><span>${title}</span><span class="num">${drawnCount}</span></div>
      <div class="season-games-scroll" tabindex="0" role="region" aria-label="${title}">
        ${games.map(g => renderClubGameRowHtml(state, clubId, g)).join('') || `<div class="season-games-empty">${escapeHtml(emptyText)}</div>`}
      </div>
    </div>`;
}

function renderClubSeasonHtml(state, club) {
  const allGames = getClubSeasonGames(state, club.id);
  const filters = getGameFilters(state, club, allGames);
  const active = filters.some(f => f.key === uiState.profileGamesFilter) ? uiState.profileGamesFilter : 'all';
  const games = active === 'all' ? allGames : allGames.filter(g => g.kind === active);
  const played = games.filter(g => g.match && g.match.played).reverse();
  const upcoming = games.filter(g => !g.match || !g.match.played);

  const s = summarizeClubGames(games, club.id);
  const balance = s.gp - s.gc;
  const pct = s.j > 0 ? `${Math.round(((s.v * 3 + s.e) / (s.j * 3)) * 100)}%` : '—';
  const summary = [
    ['Jogos', s.j], ['Vitórias', s.v], ['Empates', s.e], ['Derrotas', s.d],
    ['Gols pró', s.gp], ['Gols contra', s.gc], ['Saldo', balance > 0 ? `+${balance}` : balance], ['Aproveit.', pct]
  ];

  const eliminated = getCupEliminationStage(state, club.id);
  const noUpcomingText = active === 'cup' && eliminated ? `Eliminado na Copa: ${eliminated}` : 'Nenhum jogo pela frente';
  const row = state.leagues[club.div].table[club.id];
  const pos = getSortedStandings(state.leagues[club.div], state.clubs).findIndex(r => r.clubId === club.id) + 1;

  return `
    <div class="club-season-head">
      <h3 class="card-title">Temporada ${state.year}</h3>
      ${renderGameFilters(filters, active, `data-action="set-profile-games-filter" data-club-id="${club.id}"`)}
    </div>
    <div class="club-season-summary">
      ${summary.map(([label, value]) => `<div><strong class="num">${value}</strong>${label}</div>`).join('')}
    </div>
    <div class="club-season-lists">
      ${renderClubGamesListHtml(state, club.id, 'Jogos disputados', played, 'Nenhum jogo disputado ainda')}
      ${renderClubGamesListHtml(state, club.id, 'Próximos jogos', upcoming, noUpcomingText)}
    </div>
    <div class="club-profile-row">
      <button class="btn btn-sm" data-action="open-club-table" data-club-id="${club.id}">${renderIcon('table', { size: 15 })} Ver tabela da ${DIV_NAMES[club.div]}${row.j > 0 ? ` (${pos}º)` : ''}</button>
      <button class="btn btn-sm" data-action="open-club-cup" data-club-id="${club.id}">${renderIcon('bracket', { size: 15 })} Ver chave da Copa</button>
    </div>`;
}

/** Troca o filtro de jogos do Perfil sem redesenhar a janela, para não perder a rolagem. */
export function setProfileGamesFilter(state, clubId, filter) {
  uiState.profileGamesFilter = filter;
  const section = getTopWindowBox()?.querySelector('.club-season');
  const club = getClubById(state, clubId);
  if (section && club) replaceContent(section, renderClubSeasonHtml(state, club));
}

/** Os cinco atributos do clube no Perfil; o risco na barra marca a força, que é a média deles. */
function renderClubAttributesHtml(club) {
  return `
    <section class="club-attributes" style="--club-strength:${club.str}%">
      <div class="club-attributes-head">
        <h3 class="card-title">Atributos</h3>
        <span>Estilo natural: <strong>${RIVAL_STYLES[getClubNature(club).style].name}</strong> • A força <strong class="num">${getShownStrength(club)}</strong> é a média dos cinco</span>
      </div>
      <div class="club-attributes-list">
        ${getShownAttributes(club).map(({ name, summary, value, change }) => `
          <div class="club-attribute" title="${summary}">
            <span>${name}</span>
            <div class="club-attribute-bar ${value > club.str ? 'is-high' : ''}"><i style="width:${value}%"></i></div>
            <strong class="num">${value}</strong>
            <span class="club-attribute-change num ${change > 0 ? 'is-up' : 'is-down'}">${change ? `${change > 0 ? '▲' : '▼'}${Math.abs(change)}` : ''}</span>
          </div>`).join('')}
      </div>
      <p>Cada jogo aprimora o atributo da tática usada: Ofensivo, Pontaria; Retranca, Defesa; Contra-ataque, Velocidade; Equilibrado, Psicológico; Tudo ou Nada, Garra. As setas mostram o que já mudou em relação à característica natural do clube.</p>
    </section>`;
}

/** Um perfil por clube: se o dele já está na pilha, volta a ele. */
export function openClubModal(state, clubId) {
  const club = getClubById(state, clubId);
  const windowId = `club-${clubId}`;
  if (!club || returnToWindow(windowId)) return;
  uiState.profileGamesFilter = 'all';

  const ranking = getNationalRanking(state);
  const rankPos = ranking.findIndex(c => c.id === club.id) + 1;
  const isFollowed = state.followedClubId === club.id;
  const uf = getClubUf(club);
  const histRows = [...club.seasonHistory].reverse().slice(0, 12).map(h => `
    <tr>
      <td class="num"><strong>${h.year}</strong></td>
      <td><span class="div-badge div-${h.div}">${DIV_NAMES[h.div]}</span></td>
      <td class="num">${h.pos}º</td>
      <td class="num">${h.pts}</td>
      <td class="num">${h.str}</td>
      <td>${escapeHtml(h.cup)}</td>
    </tr>`).join('');

  openWindow(windowId, `
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:12px;">
        ${renderCrest(club, 46)}
        <div>
          <h2 style="font-size:20px; font-weight:800;">${escapeHtml(club.name)}</h2>
          <div style="font-size:12.5px; color:var(--text-muted);">
            ${escapeHtml(club.city)} • <span class="div-badge div-${club.div}">${DIV_NAMES[club.div]}</span> • Força <strong>${getShownStrength(club)}</strong> • Ranking <strong>#${rankPos}</strong>
          </div>
        </div>
      </div>
      <button class="modal-close" data-action="close-modal">✕</button>
    </div>

    <div class="club-profile-top">
      <div class="club-profile-info">
        ${renderClubBadgesHtml(state, club)}
        <div class="club-profile-row">
          ${COMPETITIONS.map(c => `<span class="trophy-pill">${renderTrophyIcon(c.key, 16)} ${c.shortName}: ${club.titles[c.key]}</span>`).join('')}
        </div>
        <div class="club-profile-row">
          ${isFollowed
            ? `<button class="btn" data-action="open-club-selector">${renderIcon('swap', { size: 16 })} Trocar de Clube</button>`
            : `<button class="btn btn-primary" data-action="follow-club" data-club-id="${club.id}">${renderIcon('star-full', { size: 16 })} Comandar Clube</button>
              ${getClubById(state, state.followedClubId) ? renderDuelButton(club.id, 'btn') : ''}
              ${isDerby(state, { homeId: state.followedClubId, awayId: club.id }) ? renderDerbyTag() : ''}`}
        </div>
      </div>
      <div class="club-profile-map">
        ${renderStateHighlightMap(uf)}
        <span>${uf ? BRAZIL_STATES[uf].name : 'Sem estado'}</span>
      </div>
    </div>

    ${renderClubAttributesHtml(club)}

    <section class="club-season">${renderClubSeasonHtml(state, club)}</section>

    <h3 class="card-title club-history-title">Temporadas anteriores</h3>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Ano</th>
            <th>Divisão</th>
            <th>Posição</th>
            <th>Pts</th>
            <th>Força</th>
            <th>Copa Nacional</th>
          </tr>
        </thead>
        <tbody>
          ${histRows || '<tr><td colspan="6" style="color:var(--text-muted); padding:16px;">Nenhuma temporada finalizada ainda.</td></tr>'}
        </tbody>
      </table>
    </div>
  `, { title: club.name });
}

/* ==========================================================================
   TELA CLÁSSICA DE SELEÇÃO DE CLUBE (GRADE DE ESCUDOS + DOSSIÊ NO HOVER)
   ========================================================================== */
function getClubDossierProfile(state, club) {
  const sameDiv = state.clubs
    .filter(c => c.div === club.div)
    .sort((a, b) => b.str - a.str || a.id - b.id);
  const divRank = sameDiv.findIndex(c => c.id === club.id) + 1;
  const totalInDiv = Math.max(1, sameDiv.length);
  const relPos = divRank / totalInDiv;

  let expectationHtml = `${renderIcon('tactic-equilibrado', { size: 15 })} Meio de Tabela`;
  if (club.div === 0) {
    if (relPos <= 0.25) expectationHtml = `${renderTrophyIcon('serieA', 15)} Favorito ao Título`;
    else if (relPos <= 0.55) expectationHtml = `${renderIcon('tactic-ofensivo', { size: 15 })} Parte de Cima`;
    else if (relPos <= 0.80) expectationHtml = `${renderIcon('tactic-retranca', { size: 15 })} Permanência na Elite`;
    else expectationHtml = `${renderIcon('tactic-allout', { size: 15 })} Luta contra o Z4`;
  } else {
    if (relPos <= 0.25) expectationHtml = `${renderIcon('upload', { size: 15 })} Favorito ao Acesso (G4)`;
    else if (relPos <= 0.55) expectationHtml = `${renderIcon('chart', { size: 15 })} Briga pelo Acesso`;
    else if (relPos <= 0.80 || club.div === 3) expectationHtml = club.div === 3
      ? `${renderIcon('spark', { size: 15 })} Projeto de Escalada`
      : `${renderIcon('tactic-equilibrado', { size: 15 })} Meio de Tabela`;
    else expectationHtml = `${renderIcon('tactic-allout', { size: 15 })} Luta contra o Z4`;
  }

  let difficultyCount = 3;
  if (club.div === 0) {
    difficultyCount = relPos <= 0.25 ? 1 : relPos <= 0.60 ? 2 : 3;
  } else if (club.div === 1) {
    difficultyCount = relPos <= 0.30 ? 2 : relPos <= 0.75 ? 3 : 4;
  } else if (club.div === 2) {
    difficultyCount = relPos <= 0.35 ? 3 : 4;
  } else {
    difficultyCount = relPos <= 0.35 ? 4 : 5;
  }
  const difficultyLabels = ['', 'Muito Acessível', 'Equilibrado', 'Moderado', 'Difícil', 'Lendário'];

  const ranking = getNationalRanking(state);
  const rankPos = ranking.findIndex(c => c.id === club.id) + 1;

  const cupFormat = getCupFormat(state);
  const seeded = new Set(state.cup?.seededSerieAIds || state.cupQualification?.serieASeededIds || []);
  const cupEntry = cupFormat.mode === '80-7'
    ? (seeded.has(club.id) ? '3ª Fase (entra em casa)' : '1ª Fase (mata-mata inicial)')
    : '16-avos de Final';

  const totalTitles =
    (club.titles?.serieA || 0) +
    (club.titles?.serieB || 0) +
    (club.titles?.serieC || 0) +
    (club.titles?.serieD || 0) +
    (club.titles?.cup || 0) +
    (club.titles?.supercup || 0);

  return {
    divRank,
    totalInDiv,
    rankPos,
    expectationHtml,
    difficultyStarsHtml: renderStars(difficultyCount, 5, 14),
    difficultyLabel: difficultyLabels[difficultyCount],
    cupEntry,
    totalTitles,
    strPct: Math.max(8, Math.min(100, Math.round(((club.str - 44) / (92 - 44)) * 100)))
  };
}

function getFilteredPickerClubs(state) {
  const q = uiState.selectorSearch.trim().toLowerCase();
  const divF = uiState.selectorDivFilter;
  const activeDivFilter = q ? 'all' : divF;

  return state.clubs
    .filter(c => matchesClubFilter(c, q, activeDivFilter))
    .sort((a, b) => (a.div !== b.div ? a.div - b.div : b.str - a.str || a.name.localeCompare(b.name, 'pt-BR')));
}

/** Sem clube, o jogo não começa: a escolha não pode ser fechada. */
export function isChoosingFirstClub(state) {
  return Boolean(state.needsClubSelection) || !getClubById(state, state.followedClubId);
}

function renderClubDossierHtml(state, displayClubId) {
  const displayClub = getClubById(state, displayClubId) || state.clubs[0];
  if (!displayClub) return '';

  const selectedClub = getClubById(state, uiState.selectorSelectedId) || displayClub;
  const isHoverPreview = uiState.selectorHoverId != null && uiState.selectorHoverId !== selectedClub.id;

  const info = getClubDossierProfile(state, displayClub);
  const hasCustomSvg = Boolean(displayClub.crest && displayClub.crest.customSvg);
  const confirmBtnHtml = isChoosingFirstClub(state)
    ? `${renderIcon('goal', { size: 17 })} Começar com ${escapeHtml(selectedClub.name)}`
    : `${renderIcon('star-full', { size: 17 })} Comandar ${escapeHtml(selectedClub.name)}`;
  const statusPill = isHoverPreview
    ? `<span class="dossier-status-pill preview">${renderIcon('search', { size: 13 })} Prévia (clique no escudo para selecionar)</span>`
    : `<span class="dossier-status-pill selected">${renderIcon('check', { size: 13 })} Clube Selecionado</span>`;

  return `
    <div class="dossier-hero">
      ${statusPill}
      ${renderCrest(displayClub, 82)}
      <div class="dossier-club-name">${escapeHtml(displayClub.name)}</div>
      <div class="dossier-club-sub">
        <span class="div-badge div-${displayClub.div}">${DIV_NAMES[displayClub.div]}</span>
        <span>${escapeHtml(displayClub.abbr)}</span>
        <span>•</span>
        <span>${escapeHtml(displayClub.city)}</span>
      </div>
      ${hasCustomSvg ? `<span class="dossier-svg-pill">${renderIcon('svg-file', { size: 13 })} Escudo SVG Próprio</span>` : ''}
    </div>

    <div class="dossier-str-box">
      <div class="dossier-str-header">
        <span style="color:var(--text-muted); font-weight:700;">Força do Elenco</span>
        <strong class="num" style="font-size:15px;">${getShownStrength(displayClub)} / 92</strong>
      </div>
      <div class="dossier-str-bar">
        <div class="dossier-str-fill" style="width:${info.strPct}%;"></div>
      </div>
    </div>

    <div class="dossier-stats-grid">
      <div class="dossier-stat">
        <span class="dossier-stat-label">Ranking Nacional</span>
        <span class="dossier-stat-value num">#${info.rankPos} de ${state.clubs.length}</span>
      </div>
      <div class="dossier-stat">
        <span class="dossier-stat-label">Força na Série</span>
        <span class="dossier-stat-value num">${info.divRank}º de ${info.totalInDiv}</span>
      </div>
      <div class="dossier-stat span-2">
        <span class="dossier-stat-label">Expectativa na Temporada</span>
        <span class="dossier-stat-value">${info.expectationHtml}</span>
      </div>
      <div class="dossier-stat span-2">
        <span class="dossier-stat-label">Dificuldade do Desafio</span>
        <span class="dossier-stat-value">${info.difficultyStarsHtml} <span style="font-weight:600; color:var(--text-muted);">(${info.difficultyLabel})</span></span>
      </div>
      <div class="dossier-stat span-2">
        <span class="dossier-stat-label">Copa Nacional</span>
        <span class="dossier-stat-value">${info.cupEntry}</span>
      </div>
      ${info.totalTitles > 0 ? `
        <div class="dossier-stat span-2">
          <span class="dossier-stat-label">Títulos no Save</span>
          <span class="dossier-stat-value" style="display:flex; flex-wrap:wrap; align-items:center; gap:7px;">
            <span>${renderTrophyIcon('serieA', 13)} ${displayClub.titles.serieA}</span>
            <span>${renderTrophyIcon('cup', 13)} ${displayClub.titles.cup}</span>
            <span>${renderTrophyIcon('supercup', 13)} ${displayClub.titles.supercup}</span>
            <span>${renderTrophyIcon('serieB', 13)} ${displayClub.titles.serieB}</span>
            <span>${renderTrophyIcon('serieC', 13)} ${displayClub.titles.serieC}</span>
            <span>${renderTrophyIcon('serieD', 13)} ${displayClub.titles.serieD}</span>
          </span>
        </div>` : ''}
    </div>

    <div class="dossier-actions">
      <button class="btn btn-primary" style="width:100%; padding:10px 14px; font-size:13.5px;" data-action="follow-club" data-club-id="${selectedClub.id}">
        ${confirmBtnHtml}
      </button>
      <div class="dossier-hint">1 clique fixa o clube • 2 cliques começa direto</div>
    </div>
  `;
}

function renderClubPickerGridHtml(state) {
  const clubs = getFilteredPickerClubs(state);
  if (clubs.length === 0) {
    return '<div style="grid-column:1/-1; color:var(--text-muted); text-align:center; padding:26px;">Nenhum clube encontrado para esta busca.</div>';
  }

  const selectedId = uiState.selectorSelectedId;
  const hoveredId = uiState.selectorHoverId;
  const showingAll = uiState.selectorDivFilter === 'all' || uiState.selectorSearch.trim().length > 0;

  return clubs.map(c => {
    const isSelected = c.id === selectedId;
    const isHovered = hoveredId != null && c.id === hoveredId && !isSelected;
    const isCurrent = state.followedClubId === c.id;
    const hasCustomSvg = Boolean(c.crest && c.crest.customSvg);
    const badgeHtml = hasCustomSvg
      ? '<span class="club-crest-tile-badge svg-tag" title="Escudo SVG Próprio">SVG</span>'
      : showingAll
        ? `<span class="club-crest-tile-badge">${DIV_SHORT[c.div]}</span>`
        : '';

    return `
      <button
        type="button"
        class="club-crest-tile ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''} ${isCurrent ? 'is-current' : ''}"
        data-action="select-picker-club"
        data-hover-club="${c.id}"
        data-club-id="${c.id}"
        title="${escapeHtml(c.name)} (${escapeHtml(c.city)}) • Força ${getShownStrength(c)}"
      >
        ${badgeHtml}
        ${renderCrest(c, 42)}
        <span class="club-crest-tile-abbr">${escapeHtml(c.abbr)}</span>
        <span class="club-crest-tile-name">${escapeHtml(c.name)}</span>
      </button>`;
  }).join('');
}

function syncPickerTileStates() {
  document.querySelectorAll('#clubSelectorGrid .club-crest-tile').forEach(tile => {
    const tid = Number(tile.dataset.clubId);
    const isSel = tid === uiState.selectorSelectedId;
    const isHov = uiState.selectorHoverId != null && tid === uiState.selectorHoverId && !isSel;
    tile.classList.toggle('is-selected', isSel);
    tile.classList.toggle('is-hovered', isHov);
  });
}

export function selectClubInPicker(state, clubId) {
  const numId = Number(clubId);
  if (Number.isNaN(numId)) return;
  const club = getClubById(state, numId);
  if (!club) return;

  uiState.selectorSelectedId = numId;
  uiState.selectorHoverId = null;

  const dossierEl = document.getElementById('clubSelectorDossier');
  if (dossierEl) {
    dossierEl.innerHTML = renderClubDossierHtml(state, numId);
  }
  syncPickerTileStates();
}

export function hoverClubInPicker(state, clubId) {
  const numId = Number(clubId);
  if (Number.isNaN(numId) || uiState.selectorHoverId === numId) return;
  const club = getClubById(state, numId);
  if (!club) return;

  uiState.selectorHoverId = numId;

  const dossierEl = document.getElementById('clubSelectorDossier');
  if (dossierEl) {
    dossierEl.innerHTML = renderClubDossierHtml(state, numId);
  }
  syncPickerTileStates();
}

export function clearClubPickerHover(state) {
  if (uiState.selectorHoverId === null) return;
  uiState.selectorHoverId = null;

  const dossierEl = document.getElementById('clubSelectorDossier');
  if (dossierEl && uiState.selectorSelectedId != null) {
    dossierEl.innerHTML = renderClubDossierHtml(state, uiState.selectorSelectedId);
  }
  syncPickerTileStates();
}

export function updateClubSelectorView(state) {
  uiState.selectorHoverId = null;

  const gridEl = document.getElementById('clubSelectorGrid');
  if (gridEl) {
    gridEl.innerHTML = renderClubPickerGridHtml(state);
  }

  const dossierEl = document.getElementById('clubSelectorDossier');
  if (dossierEl && uiState.selectorSelectedId != null) {
    dossierEl.innerHTML = renderClubDossierHtml(state, uiState.selectorSelectedId);
  }
}

export function openClubSelectorModal(state, options = {}) {
  const isInitial = isChoosingFirstClub(state);
  uiState.selectorSearch = '';
  uiState.selectorHoverId = null;

  const preferredClub =
    (options.highlightClubId != null ? getClubById(state, Number(options.highlightClubId)) : null) ||
    (state.followedClubId != null ? getClubById(state, state.followedClubId) : null) ||
    state.clubs.find(c => c.div === 0) ||
    state.clubs[0];

  if (preferredClub) {
    uiState.selectorDivFilter = String(preferredClub.div);
    uiState.selectorSelectedId = preferredClub.id;
  } else {
    uiState.selectorDivFilter = '0';
    uiState.selectorSelectedId = 0;
  }

  const divPills = [
    ...DIV_NAMES.map((name, i) => ({ key: String(i), label: name })),
    { key: 'all', label: `Todos (${state.clubs.length})` }
  ].map(f => `
    <button type="button" class="subtab ${uiState.selectorDivFilter === f.key ? 'active' : ''}" data-action="set-selector-div" data-div="${f.key}">
      ${f.label}
    </button>`).join('');

  const headerTitle = isInitial
    ? `${renderIcon('goal', { size: 18 })} Escolha seu Clube — Temporada ${state.year}`
    : `${renderIcon('star-full', { size: 18 })} Trocar de Clube`;
  const headerSub = isInitial
    ? 'Passe o mouse para ver detalhes, clique 1× para fixar seu clube e confirme no botão (ou 2× para começar direto).'
    : 'Passe o mouse para comparar, clique 1× para selecionar ou 2× para assumir o comando direto.';

  openWindow('club-selector', `
    <div class="modal-header">
      <div>
        <h3>${headerTitle}</h3>
        <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${headerSub}</div>
      </div>
      <div class="modal-header-actions">
        <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="overview" title="Abrir guia no Manual">${renderIcon('manual', { size: 16 })}</button>
        ${isInitial ? '' : '<button type="button" class="modal-close" data-action="close-modal">✕</button>'}
      </div>
    </div>

    <div class="club-picker-toolbar">
      <div class="subtabs" id="clubSelectorDivTabs" style="margin-bottom:0;">${divPills}</div>
      <input
        type="search"
        id="clubSelectorSearch"
        class="search-input"
        value=""
        placeholder="Buscar clube, sigla ou cidade..."
      />
    </div>

    <div class="club-picker-layout">
      <div class="club-picker-grid" id="clubSelectorGrid">
        ${renderClubPickerGridHtml(state)}
      </div>
      <aside class="club-dossier" id="clubSelectorDossier">
        ${renderClubDossierHtml(state, uiState.selectorSelectedId)}
      </aside>
    </div>
  `, { title: 'Escolha de Clube', isWide: true, isLocked: isInitial });
}

/* ==========================================================================
   JANELA DE OPÇÕES (VISUAL, TV, EMISSORA & SAVE)
   ========================================================================== */
export function openSettingsModal(state) {
  const prefs = getPrefs();
  const stats = getStateStorageStats(state);
  const legacy = isLegacyUniverse(state);
  const meterColor = stats.pctOf5MB > 75 ? 'var(--red)' : stats.pctOf5MB > 45 ? 'var(--gold)' : 'var(--pitch)';

  const themeCardsHtml = [
    { id: 'light', icon: 'sun', title: 'Dia de Jogo', desc: 'Visual claro limpo com molduras sólidas 16-bit (padrão).' },
    { id: 'dark', icon: 'moon', title: 'Estádio Noturno', desc: 'Contraste arcade escuro de refletores.' }
  ].map(t => `
    <button
      type="button"
      class="settings-choice-card ${prefs.theme === t.id ? 'active' : ''}"
      data-action="set-pref"
      data-pref-key="theme"
      data-pref-val="${t.id}"
    >
      <span class="settings-choice-title">${renderIcon(t.icon, { size: 20 })} ${t.title}</span>
      <span class="settings-choice-desc">${t.desc}</span>
    </button>`).join('');

  const fontCardsHtml = Object.values(FONT_MODES).map(f => `
    <button
      type="button"
      class="settings-choice-card ${prefs.fontMode === f.id ? 'active' : ''}"
      data-action="set-pref"
      data-pref-key="fontMode"
      data-pref-val="${f.id}"
    >
      <span class="settings-choice-title">${renderIcon('font', { size: 20 })} ${escapeHtml(f.name)}</span>
      <span class="settings-choice-desc">${escapeHtml(f.desc)}</span>
    </button>`).join('');

  const followed = getClubById(state, state?.followedClubId);
  const previewClub = followed && !followed.crest?.customSvg
    ? followed
    : state?.clubs?.find(c => !c.crest?.customSvg) || null;
  const crestPreviewHtml = styleId => previewClub
    ? `<span class="crest-style-preview ${styleId === 'crisp' ? 'is-crisp' : ''}" ${styleId === 'retro' ? 'data-crest-style="retro"' : ''}>${renderCrest(previewClub, 46, styleId)}${renderCrest(previewClub, 22, styleId)}</span>`
    : '';
  const crestCardsHtml = Object.values(CREST_STYLES).map(cs => `
    <button
      type="button"
      class="settings-choice-card ${prefs.crestStyle === cs.id ? 'active' : ''}"
      data-action="set-pref"
      data-pref-key="crestStyle"
      data-pref-val="${cs.id}"
    >
      ${crestPreviewHtml(cs.id)}
      <span class="settings-choice-title">${escapeHtml(cs.name)}</span>
      <span class="settings-choice-desc">${escapeHtml(cs.desc)}</span>
    </button>`).join('');

  const channelsHtml = COMMENTATOR_ORDER.map(cid => {
    const st = COMMENTATOR_STYLES[cid];
    const isActive = prefs.commentatorStyle === cid;
    return `
      <button
        type="button"
        class="settings-channel-card ${isActive ? 'active' : ''}"
        data-action="set-pref"
        data-pref-key="commentatorStyle"
        data-pref-val="${cid}"
      >
        <span class="settings-channel-title">${renderIcon(getChannelIconKey(cid), { size: 20 })} ${escapeHtml(st.name)}</span>
        <span class="settings-channel-desc">${escapeHtml(st.desc)}</span>
      </button>`;
  }).join('');

  const tvCardsHtml = BROADCAST_LEVELS.map((tv, level) => `
    <button
      type="button"
      class="settings-choice-card ${prefs.tvLevel === level ? 'active' : ''}"
      data-action="set-pref"
      data-pref-key="tvLevel"
      data-pref-val="${level}"
    >
      <span class="settings-choice-title">${renderIcon(tv.iconKey, { size: 20 })} ${escapeHtml(tv.name)}</span>
      <span class="settings-choice-desc">${escapeHtml(tv.desc)}</span>
    </button>`).join('');

  openWindow('settings', `
    <div class="modal-header">
      <h3>${renderIcon('settings', { size: 19 })} Opções</h3>
      <div class="modal-header-actions">
        <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="visual-qol" title="Guia de Visual SNES e Atalhos">${renderIcon('manual', { size: 15 })} Visual &amp; Atalhos</button>
        <button type="button" class="modal-close" data-action="close-modal">✕</button>
      </div>
    </div>

    <div class="settings-section-title">
      <span>${renderIcon('crt', { size: 17 })} Identidade Visual, Tipografia &amp; Escudos</span>
      <button type="button" class="btn btn-sm" data-action="reset-prefs" title="Voltar para Dia de Jogo + Híbrida SNES + Escudos 16-bit">${renderIcon('reset', { size: 15 })} Restaurar Padrões</button>
    </div>

    <div class="settings-pref-grid-2">
      ${themeCardsHtml}
    </div>

    <div class="settings-pref-grid-3">
      ${fontCardsHtml}
    </div>

    <div class="settings-crest-grid">
      ${crestCardsHtml}
    </div>
    <p class="settings-choice-note">Pixel e Relevo valem para os escudos padrão. Escudos com SVG próprio não mudam.</p>

    <div class="settings-toggles-list">
      <button type="button" class="settings-toggle-row" data-action="toggle-pref" data-pref-key="scanlines">
        <span class="settings-toggle-info">
          <span class="settings-toggle-title">${renderIcon('crt', { size: 20 })} Scanlines (Filtro CRT 16-bit)</span>
          <span class="settings-toggle-desc">Adiciona ou remove linhas sutis de TV de tubo sobre qualquer modo de tipografia.</span>
        </span>
        <span class="settings-toggle-pill ${prefs.scanlines ? 'on' : ''}">${prefs.scanlines ? 'ATIVADO' : 'OFF'}</span>
      </button>

      <button type="button" class="settings-toggle-row" data-action="toggle-pref" data-pref-key="soundEnabled">
        <span class="settings-toggle-info">
          <span class="settings-toggle-title">${renderIcon(prefs.soundEnabled ? 'sound-on' : 'sound-off', { size: 20 })} Áudio 16-bit (Web Audio API)</span>
          <span class="settings-toggle-desc">Apitos, gols, trave, defesas, cartões, cobranças de pênalti e fanfarra de título.</span>
        </span>
        <span class="settings-toggle-pill ${prefs.soundEnabled ? 'on' : ''}">${prefs.soundEnabled ? 'ATIVADO' : 'MUDO'}</span>
      </button>

      <button type="button" class="settings-toggle-row" data-action="toggle-pref" data-pref-key="crowdSound">
        <span class="settings-toggle-info">
          <span class="settings-toggle-title">${renderIcon('stadium', { size: 20 })} Som da Torcida</span>
          <span class="settings-toggle-desc">Murmúrio do estádio e reações aos lances, conforme a lotação. Depende do Áudio 16-bit.</span>
        </span>
        <span class="settings-toggle-pill ${prefs.crowdSound ? 'on' : ''}">${prefs.crowdSound ? 'ATIVADO' : 'OFF'}</span>
      </button>

      <button type="button" class="settings-toggle-row" data-action="toggle-pref" data-pref-key="uiClicksEnabled">
        <span class="settings-toggle-info">
          <span class="settings-toggle-title">${renderIcon('whistle', { size: 20 })} Cliques Retrô de Menu &amp; Abas</span>
          <span class="settings-toggle-desc">Desative se quiser manter só os sons da partida (apitos, gols e lances).</span>
        </span>
        <span class="settings-toggle-pill ${prefs.uiClicksEnabled ? 'on' : ''}">${prefs.uiClicksEnabled ? 'ATIVADO' : 'OFF'}</span>
      </button>

      <button type="button" class="settings-toggle-row" data-action="toggle-pref" data-pref-key="skipIntro">
        <span class="settings-toggle-info">
          <span class="settings-toggle-title">${renderIcon('tactic-contra', { size: 20 })} Pular Tela de Abertura (Splash)</span>
          <span class="settings-toggle-desc">Vai direto para o Menu Principal sem exibir a vinheta de 1,2s ao abrir o jogo.</span>
        </span>
        <span class="settings-toggle-pill ${prefs.skipIntro ? 'on' : ''}">${prefs.skipIntro ? 'PULAR' : 'EXIBIR'}</span>
      </button>
    </div>

    <hr class="settings-divider" />

    <div class="settings-section-title">
      <span>${renderIcon('tv', { size: 17 })} Sua TV</span>
    </div>
    <div class="settings-crest-grid">
      ${tvCardsHtml}
    </div>
    <p class="settings-choice-note">Muda só a imagem da partida. O resultado dos jogos é o mesmo em qualquer uma.</p>

    <hr class="settings-divider" />

    <div class="settings-section-title">
      <span>${renderIcon('radio', { size: 17 })} Canal de Transmissão (Narração &amp; Cabine Ao Vivo)</span>
      <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="tactics">${renderIcon('manual', { size: 15 })} Sobre</button>
    </div>
    <div class="settings-channels-grid">
      ${channelsHtml}
    </div>

    <hr class="settings-divider" />

    <div class="settings-section-title">
      <span>${renderIcon('fast-forward', { size: 17 })} Avanço Rápido &amp; Ferramentas</span>
    </div>
    <div style="display:flex; flex-wrap:wrap; gap:8px;">
      <button type="button" class="btn" data-action="sim-season" ${state.dateIndex >= state.calendar.length ? 'disabled' : ''} title="Simula o resto do ano de uma vez">${renderIcon('fast-forward', { size: 17 })} Terminar a temporada</button>
      <button type="button" class="btn btn-primary" data-action="sim-multi-seasons" data-count="5" title="Simula 5 temporadas completas rapidamente">${renderIcon('fast-forward', { size: 17 })} +5 Temporadas</button>
      <button type="button" class="btn" data-action="open-start-menu">${renderIcon('home', { size: 17 })} Ir para o Menu Principal</button>
    </div>

    <hr class="settings-divider" />

    <p style="color:var(--text-muted); font-size:12.5px; margin-bottom:10px;">
      Build <strong>${escapeHtml(BUILD_INFO.label)}</strong> • Save <strong>v${state.saveVersion}</strong> • Temporada <strong>${state.year}</strong> • Universo: <strong>${legacy ? `${state.clubs.length} clubes (legado 4×8)` : `${state.clubs.length} clubes (4 Séries de 20)`}</strong>.
    </p>

    <div class="storage-meter">
      <div class="storage-meter-header">
        <span>${renderIcon('save', { size: 16 })} Espaço ocupado no navegador (localStorage)</span>
        <strong class="num">${stats.jsonKB} KB (${stats.pctOf5MB}% de ~5 MB)</strong>
      </div>
      <div class="storage-bar">
        <div class="storage-bar-fill" style="width:${Math.max(2, stats.pctOf5MB)}%; background:${meterColor};"></div>
      </div>
    </div>

    <div class="settings-section-title">
      <span>${renderIcon('backup', { size: 17 })} Save do Campeonato &amp; Clubes/Packs (.json)</span>
      <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="save-packs">${renderIcon('manual', { size: 15 })} Ajuda</button>
    </div>
    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
      <button type="button" class="btn btn-primary" data-action="export-save">${renderIcon('download', { size: 16 })} Exportar Save (.json)</button>
      <label class="btn clickable">
        ${renderIcon('backup', { size: 16 })} Importar Save (.json)
        <input type="file" accept=".json" id="importSaveInput" class="hidden" />
      </label>
      <label class="btn clickable">
        ${renderIcon('upload', { size: 16 })} Importar Clube ou Pack (.json)
        <input type="file" accept=".json" id="importClubOrPackInput" class="hidden" />
      </label>
      <button type="button" class="btn btn-danger" data-action="reset-universe">${renderIcon('trash', { size: 16 })} Reiniciar Universo (80)</button>
    </div>

    <div style="background:var(--bg-card); border:1.5px solid var(--border); border-radius:4px; padding:11px; font-size:12px; color:var(--text-muted);">
      <strong>Diagnóstico do Motor (F12):</strong> Abra o Console do navegador e execute <code>runDiagnostics(50)</code> (ou ative o Painel Modo Dev via <code>?dev=1</code> / <code>toggleDevMode()</code>) para validar 50 temporadas completas, ícones, visor pixel-art, pênaltis, táticas e calibração.
    </div>
  `, { title: 'Opções', isWide: true, keepScroll: true });
}

/**
 * Bloco da janela de importação (target: 'new' ou 'replace'), com a própria lista de clubes:
 * 'new' usa as divisões originais, porque é assim que um novo universo começa;
 * 'replace' usa as divisões do save em andamento.
 */
function renderImportClubOptionHtml({ target, optionsHtml, divIdx, icon, title, divLabel, slotLabel, buttonIcon, buttonText, extraHtml = '' }) {
  const isNew = target === 'new';
  const divOptions = DIV_NAMES.map((n, i) =>
    `<option value="${i}" ${i === divIdx ? 'selected' : ''}>${n}</option>`
  ).join('');

  return `
    <div style="background:var(--bg-card); border:2px solid var(${isNew ? '--pitch' : '--border'}); border-radius:var(--radius-sm); padding:12px; margin-bottom:10px;">
      <div style="display:flex; align-items:center; gap:6px; font-size:13.5px; font-weight:800; margin-bottom:8px;">${renderIcon(icon, { size: 18 })} ${title}</div>
      <div class="import-club-form" style="margin-bottom:10px;">
        <div class="import-club-field">
          <label for="importClubDiv-${target}">${divLabel}</label>
          <select id="importClubDiv-${target}" class="input-select" data-action="change-import-club-div" data-import-target="${target}">
            ${divOptions}
          </select>
        </div>
        <div class="import-club-field">
          <label for="importClubSlot-${target}">${slotLabel}</label>
          <select id="importClubSlot-${target}" class="input-select">
            ${optionsHtml}
          </select>
        </div>
      </div>
      ${extraHtml}
      <button type="button" class="btn ${isNew ? 'btn-primary' : ''}" data-action="confirm-import-club-${target}">
        ${renderIcon(buttonIcon, { size: 16 })} ${buttonText}
      </button>
    </div>`;
}

export function updateImportClubSlotOptions(state, target, divIdx) {
  const sel = document.getElementById(`importClubSlot-${target}`);
  if (sel) {
    sel.innerHTML = target === 'new'
      ? renderNewUniverseOptionsHtml(INITIAL_CLUBS_DATA, uiState.pendingClubImport, divIdx)
      : renderSaveClubOptionsHtml(state, uiState.pendingClubImport, divIdx);
  }
  refreshStrengthChoice();
}

export function openImportClubModal(state, clubData) {
  uiState.pendingClubImport = clubData;
  const targetDiv = Number.isInteger(clubData.div) && clubData.div >= 0 && clubData.div <= 3 ? clubData.div : 0;
  const replaceDiv = findMatchingClub(state, clubData)?.div ?? targetDiv;
  const hasCustomSvg = Boolean(clubData.crest && clubData.crest.customSvg);

  openWindow('import-club', `
    <div class="modal-header">
      <h3>${renderIcon('upload', { size: 18 })} Colocar Clube Importado na Liga</h3>
      <button type="button" class="modal-close" data-action="close-modal">✕</button>
    </div>

    <div class="import-club-preview">
      ${renderCrest(clubData, 58)}
      <div>
        <div style="font-size:16px; font-weight:800;">${escapeHtml(clubData.name)} (${escapeHtml(clubData.abbr)})</div>
        <div style="font-size:12.5px; color:var(--text-muted); margin-top:2px;">
          ${escapeHtml(clubData.city)} • Força <strong>${clubData.str}</strong>
          ${hasCustomSvg ? ` • <span class="dossier-svg-pill">${renderIcon('svg-file', { size: 13 })} SVG Próprio</span>` : ''}
        </div>
      </div>
    </div>

    ${renderImportClubOptionHtml({
      target: 'new',
      optionsHtml: renderNewUniverseOptionsHtml(INITIAL_CLUBS_DATA, clubData, targetDiv),
      divIdx: targetDiv,
      icon: 'spark',
      title: `Iniciar Novo Universo (${INITIAL_YEAR}) com este Clube`,
      divLabel: 'Divisão de estreia',
      slotLabel: 'Substituir qual clube?',
      buttonIcon: 'play',
      buttonText: 'Criar Novo Universo'
    })}
    ${renderImportClubOptionHtml({
      target: 'replace',
      optionsHtml: renderSaveClubOptionsHtml(state, clubData, replaceDiv),
      divIdx: replaceDiv,
      icon: 'swap',
      title: 'Atualizar Clube no Save Atual (mantém tabela e histórico)',
      divLabel: 'Divisão no save atual',
      slotLabel: 'Clube a atualizar',
      buttonIcon: 'swap',
      buttonText: 'Atualizar no Save Atual',
      extraHtml: renderStrengthChoiceHtml()
    })}
  `, { title: 'Clube Importado' });

  document.getElementById('importClubSlot-replace')?.addEventListener('change', refreshStrengthChoice);
  initStrengthChoice(() => readSelectedClub(state, 'importClubSlot-replace'), clubData, state);
}

/* ==========================================================================
   RENDER PRINCIPAL (BARRA DO TOPO E PAINEL OU PARTIDA)
   ========================================================================== */
export function renderApp(state) {
  const topbar = document.getElementById('topbar');
  const main = document.getElementById('mainContent');
  if (!topbar || !main) return;

  replaceContent(topbar, renderTopbarHtml(state));
  const { live } = uiState;
  const isMatchScreen = Boolean(live?.isMatchScreen && live.matchSession);
  main.classList.toggle('is-panel', !isMatchScreen);
  syncClubColors(state);

  // Na partida, o Espaço é do jogo: o foco não volta para o botão que foi redesenhado
  if (isMatchScreen) main.innerHTML = renderInteractiveMatchScreen(state, live);
  else replaceContent(main, renderPanelHtml(state));
  refreshOpenSections(state);
}
