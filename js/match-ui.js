/* ==========================================================================
   INTERFACE DA PARTIDA AO VIVO, VISOR, PÊNALTIS, CORES & CARDS DE JOGO
   Extraído de js/ui.js na Sprint 9 (v1.1) — pronto para Sprints 11 e 16.
   ========================================================================== */

import {
  DIV_SHORT,
  TACTICS_ORDER,
  TACTICS_CONFIG,
  ENGINE_CONFIG
} from './config.js';
import {
  renderCrest,
  isValidHexColor,
  normalizeHex,
  colorDistanceRgb,
  extractColorsFromCustomSvg
} from './crests.js';
import {
  escapeHtml,
  renderIcon,
  renderTrophyIcon,
  renderTextWithIcons
} from './icons.js';
import {
  COMMENTATOR_ORDER,
  COMMENTATOR_STYLES,
  generatePreMatchIntro,
  joinPhraseQueue
} from './commentary.js';
import { getPrefs } from './prefs.js';
import { CROWD_LEVELS, getCrowd, getCrowdLevels } from './attendance.js';
import { getPressure } from './match-flow.js';
import { SQUARE_W, resolveMatchKitColors } from './visor-draw.js';
import { BROADCAST_LEVELS } from './broadcast.js';
import { getClubKits, renderShirtSvg, renderShortsSvg } from './kits.js';
import {
  getClubById,
  simulateMatchResult,
  createLiveMatchSession,
  getSortedStandings,
  getProvisionalStandings,
  getCupCampaign
} from './engine.js';
import { ALL_IN, getAllInMinutesLeft, isAllInActive, isAllInSpent } from './all-in.js';
import {
  getActiveOrder, getOrderBlock, getOrderMinutesLeft, getOrderOfHalf, getTalkReaction, MOODS, ORDER_IDS, ORDER_MINUTES, ORDERS, readHalftime,
  TALK_IDS, TALKS
} from './bench.js';
import { getShownAttributes, getShownStrength, getStartTactic } from './attributes.js';
import { addRival } from './rival-brain.js';
import { describeRival, getRivalContext } from './rival-context.js';
import { getDuel } from './head-to-head.js';
import { isDerby } from './rivals.js';
import { renderDerbyTag, renderDuelSentence } from './rivals-ui.js';
import {
  uiState,
  clubLinkAttrs,
  renderResponsiveClubName,
  getChannelIconKey,
  getTacticIconKey
} from './ui-state.js';

/** "Léo 34', Bruno 42'": quem marcou por um dos lados. */
export const getScorersText = (events = [], side) =>
  events.filter(e => e.side === side).map(e => `${e.scorer} ${e.min}'`).join(', ');

export function renderMatchCard(state, m, options = {}) {
  const clubH = getClubById(state, m.homeId);
  const clubA = getClubById(state, m.awayId);
  if (!clubH || !clubA) return '';

  const isFollowed = state.followedClubId === clubH.id || state.followedClubId === clubA.id;
  const isLive = Boolean(options.isLive);
  const scoreH = isLive ? options.curH : (m.played ? m.hg : '–');
  const scoreA = isLive ? options.curA : (m.played ? m.ag : '–');
  const events = isLive ? options.shownEvents : (m.events || []);

  const homeEv = getScorersText(events, 'home');
  const awayEv = getScorersText(events, 'away');
  const showDivTag = Boolean(options.showDivTag);
  const hasPenalties = !isLive && m.played && m.ph != null && m.pa != null;
  const penInfo = hasPenalties
    ? `<div style="text-align:center; margin-top:4px;"><span class="pen-tag">Pênaltis: ${m.ph} x ${m.pa}</span></div>`
    : '';

  return `
    <div class="match-card ${isFollowed ? 'followed-match' : ''} ${options.flash ? 'goal-flash' : ''}">
      <div class="match-row">
        <div class="team-side home">
          ${showDivTag ? `<span class="team-div-tag">${DIV_SHORT[clubH.div]}</span>` : ''}
          <span class="team-name" ${clubLinkAttrs(clubH)} title="${escapeHtml(clubH.name)}">${renderResponsiveClubName(clubH)}</span>
          ${renderCrest(clubH, 24)}
        </div>
        <div class="score-box num ${isLive ? 'live' : ''}">
          <span>${scoreH}</span>
          <span style="opacity:0.45; font-size:11px;">x</span>
          <span>${scoreA}</span>
        </div>
        <div class="team-side away">
          ${renderCrest(clubA, 24)}
          <span class="team-name" ${clubLinkAttrs(clubA)} title="${escapeHtml(clubA.name)}">${renderResponsiveClubName(clubA)}</span>
          ${showDivTag ? `<span class="team-div-tag">${DIV_SHORT[clubA.div]}</span>` : ''}
        </div>
      </div>
      ${penInfo}
      ${(homeEv || awayEv) ? `
        <div class="match-events">
          <div class="events-home">${homeEv ? `${renderIcon('goal', { size: 11 })} ${escapeHtml(homeEv)}` : ''}</div>
          <div class="events-away">${awayEv ? `${renderIcon('goal', { size: 11 })} ${escapeHtml(awayEv)}` : ''}</div>
        </div>` : ''}
    </div>`;
}

export function findFollowedMatchOnDate(state, dateObj) {
  if (state.followedClubId === null || !dateObj) return null;
  const fid = state.followedClubId;

  if (dateObj.type === 'league') {
    const r = dateObj.round;
    for (const lg of state.leagues) {
      const roundMatches = lg.rounds[r] || [];
      for (let idx = 0; idx < roundMatches.length; idx++) {
        const m = roundMatches[idx];
        if (m.homeId === fid || m.awayId === fid) {
          return {
            key: `L_${lg.div}_${idx}`,
            div: lg.div,
            match: m,
            compLabel: `${lg.name} — ${r + 1}ª Rodada`,
            homeId: m.homeId,
            awayId: m.awayId,
            isNeutral: false,
            isKnockout: false,
            userSide: m.homeId === fid ? 'home' : 'away',
            homeLeague: lg,
            awayLeague: lg
          };
        }
      }
    }
    return null;
  }

  if (dateObj.type === 'cup') {
    const sIdx = dateObj.stage;
    const stage = state.cup.stages[sIdx];
    if (!stage || !Array.isArray(stage.matches)) return null;
    for (let idx = 0; idx < stage.matches.length; idx++) {
      const m = stage.matches[idx];
      if (m.homeId === fid || m.awayId === fid) {
        const cH = getClubById(state, m.homeId);
        const cA = getClubById(state, m.awayId);
        return {
          key: `C_${sIdx}_${idx}`,
          div: -1,
          match: m,
          compLabel: `Copa Nacional — ${stage.name}`,
          homeId: m.homeId,
          awayId: m.awayId,
          isNeutral: Boolean(m.isNeutral),
          isKnockout: true,
          userSide: m.homeId === fid ? 'home' : 'away',
          homeLeague: state.leagues[cH?.div] || null,
          awayLeague: state.leagues[cA?.div] || null
        };
      }
    }
    return null;
  }

  if (dateObj.type === 'supercup') {
    const sc = state.supercup;
    if (sc && (sc.homeId === fid || sc.awayId === fid)) {
      const cH = getClubById(state, sc.homeId);
      const cA = getClubById(state, sc.awayId);
      return {
        key: 'SC_0',
        div: -2,
        match: sc,
        compLabel: 'Supercopa Nacional — Decisão',
        homeId: sc.homeId,
        awayId: sc.awayId,
        isNeutral: true,
        isKnockout: true,
        userSide: sc.homeId === fid ? 'home' : 'away',
        homeLeague: state.leagues[cH?.div] || null,
        awayLeague: state.leagues[cA?.div] || null
      };
    }
  }

  return null;
}

/** Uma linha por torcida: "Torcida do Laranjeiras: Pouca gente (3 derrotas nos últimos 5 jogos)". */
export function renderCrowdLines(state, date, game, className) {
  const crowd = getCrowd(state, date, game);
  return [[game.homeId, crowd.home], [game.awayId, crowd.away]].map(([clubId, { level, reason }]) =>
    `<div class="${className}">Torcida do ${escapeHtml(getClubById(state, clubId).name)}: <strong>${CROWD_LEVELS[level]}</strong> (${reason})</div>`).join('');
}

/**
 * Cria a sessão da partida do clube comandado.
 */
function createFollowedMatchSession(state, matchInfo, initialTactic = 'equilibrado') {
  const session = createLiveMatchSession(
    getClubById(state, matchInfo.homeId),
    getClubById(state, matchInfo.awayId),
    {
      matchKey: matchInfo.key,
      compLabel: matchInfo.compLabel,
      isNeutral: matchInfo.isNeutral,
      isKnockout: matchInfo.isKnockout,
      userSide: matchInfo.userSide,
      homeLeague: matchInfo.homeLeague,
      awayLeague: matchInfo.awayLeague,
      initialTactic
    }
  );
  // Clássico: o retrospecto do lado do mandante, para as emissoras; null nos outros jogos
  session.derby = isDerby(state, matchInfo) ? getDuel(state, matchInfo.homeId, matchInfo.awayId) : null;
  session.crowd = getCrowdLevels(state, state.calendar[state.dateIndex], matchInfo); // lotação: nível de cada torcida
  addRival(session, getRivalContext(state, matchInfo));
  joinPhraseQueue(session, state.dateIndex);
  return session;
}

/** Refaz a abertura na voz da emissora atual. Só no pré-jogo, quando não há lances a perder. */
export function refreshPreMatchIntro(live) {
  if (!live || !live.isPreMatch || !live.matchSession) return false;
  live.feed = generatePreMatchIntro(live.matchSession, uiState.commentatorStyle).reverse();
  live.feedDirty = true;
  return true;
}

export function prepareLiveSimulation(state) {
  if (state.dateIndex >= state.calendar.length) return null;
  const dateObj = state.calendar[state.dateIndex];
  const precomputed = {};
  const liveMatches = [];

  const userMatchInfo = findFollowedMatchOnDate(state, dateObj);
  let matchSession = null;
  let feed = [];

  if (userMatchInfo) {
    matchSession = createFollowedMatchSession(state, userMatchInfo, getStartTactic(getClubById(state, state.followedClubId)));
    feed = generatePreMatchIntro(matchSession, uiState.commentatorStyle).reverse();
  }

  if (dateObj.type === 'league') {
    const r = dateObj.round;
    state.leagues.forEach(lg => {
      lg.rounds[r].forEach((m, idx) => {
        const key = `L_${lg.div}_${idx}`;
        if (userMatchInfo && userMatchInfo.key === key) return;
        const clubH = getClubById(state, m.homeId);
        const clubA = getClubById(state, m.awayId);
        const res = simulateMatchResult(clubH, clubA, false, false, lg, lg);
        precomputed[key] = res;
        liveMatches.push({
          key,
          div: lg.div,
          homeId: m.homeId,
          awayId: m.awayId,
          isKnockout: false,
          res,
          curH: 0,
          curA: 0,
          shownEvents: [],
          flash: false
        });
      });
    });
  } else if (dateObj.type === 'cup') {
    const sIdx = dateObj.stage;
    const stage = state.cup.stages[sIdx];
    stage.matches.forEach((m, idx) => {
      const key = `C_${sIdx}_${idx}`;
      if (userMatchInfo && userMatchInfo.key === key) return;
      const clubH = getClubById(state, m.homeId);
      const clubA = getClubById(state, m.awayId);
      const res = simulateMatchResult(
        clubH,
        clubA,
        m.isNeutral,
        true,
        state.leagues[clubH.div] || null,
        state.leagues[clubA.div] || null
      );
      precomputed[key] = res;
      liveMatches.push({
        key,
        div: -1,
        homeId: m.homeId,
        awayId: m.awayId,
        isKnockout: true,
        res,
        curH: 0,
        curA: 0,
        shownEvents: [],
        flash: false
      });
    });
  } else if (dateObj.type === 'supercup') {
    const sc = state.supercup;
    const key = 'SC_0';
    if (!userMatchInfo || userMatchInfo.key !== key) {
      const clubH = getClubById(state, sc.homeId);
      const clubA = getClubById(state, sc.awayId);
      const res = simulateMatchResult(
        clubH,
        clubA,
        true,
        true,
        state.leagues[clubH.div] || null,
        state.leagues[clubA.div] || null
      );
      precomputed[key] = res;
      liveMatches.push({
        key,
        div: -2,
        homeId: sc.homeId,
        awayId: sc.awayId,
        isKnockout: true,
        res,
        curH: 0,
        curA: 0,
        shownEvents: [],
        flash: false
      });
    }
  }

  return {
    isMatchScreen: Boolean(matchSession),
    isPreMatch: Boolean(matchSession), // relógio parado até "Começar Partida"
    completed: false,
    isHalftime: false,
    dateObj,
    minute: 0,
    paused: Boolean(matchSession),
    speed: uiState.liveSpeed,
    timerId: null,
    precomputed,
    matchSession,
    feed,
    feedDirty: true,
    showOthers: false,
    goalFlash: false,
    decidedTitle: null,
    kitChoice: null, // { home, away } se o jogador escolher os uniformes no pré-jogo
    keeperDraw: Date.now() % 2, // qual goleiro joga de laranja; fora de Math.random, para não mexer nos sorteios do jogo
    matches: liveMatches
  };
}

export function stopLiveTimer() {
  if (uiState.live && uiState.live.timerId) {
    clearInterval(uiState.live.timerId);
    uiState.live.timerId = null;
  }
}

function renderFeedPlayButtonHtml(index, minBadge, isPlaying, isLocked) {
  const title = isLocked ? 'Disponível depois da disputa de pênaltis' : 'Ver o lance de novo';
  return `<button type="button" class="feed-play ${isPlaying ? 'is-playing' : ''}" data-action="watch-feed-play" data-feed-index="${index}" title="${title}" aria-label="${title} (${minBadge})" ${isLocked ? 'disabled' : ''}>${renderIcon('play', { size: 15 })}</button>`;
}

/** Destaca na lista o lance que está passando no visor. */
export function markFeedPlay(live) {
  const playing = String(live.feed.indexOf(live.clipItem));
  document.querySelectorAll('#matchCommentaryFeed .feed-play').forEach(btn => {
    btn.classList.toggle('is-playing', btn.dataset.feedIndex === playing);
  });
}

function renderCommentaryFeedItemsHtml({ feed, clipItem, matchSession }) {
  if (!Array.isArray(feed) || feed.length === 0) {
    return '<div class="feed-empty">Aguardando o apito inicial...</div>';
  }
  const isLocked = Boolean(matchSession?.inPenalties);
  return feed.map((item, index) => {
    const minBadge = item.type === 'penalty_kick' ? 'PÊN' : (item.min > 0 ? `${item.min}'` : 'PRÉ');
    const toneCls = item.tone ? `feed-tone-${item.tone}` : 'feed-tone-neutral';
    const iconHtml = item.icon
      ? `<span class="feed-icon">${renderIcon(item.icon, { size: 17 })}</span>`
      : '';
    return `
      <div class="feed-item ${toneCls}">
        <span class="feed-min num">${minBadge}</span>
        <span class="feed-text">${iconHtml}${renderTextWithIcons(item.text, 16)}</span>
        ${item.play ? renderFeedPlayButtonHtml(index, minBadge, item === clipItem, isLocked) : ''}
      </div>`;
  }).join('');
}

function renderMatchCardsTags(yellows, reds) {
  const parts = [];
  if (yellows > 0) parts.push(`<span class="card-pill yellow">${renderIcon('card-yellow', { size: 14 })} ${yellows}</span>`);
  if (reds > 0) parts.push(`<span class="card-pill red">${renderIcon('card-red', { size: 14 })} ${reds}</span>`);
  return parts.join(' ');
}

function renderPenaltyProgressRowsHtml(state, s) {
  if (!s || !Array.isArray(s.penaltyKicks) || s.penaltyKicks.length === 0) return '';

  const clubH = getClubById(state, s.homeId);
  const clubA = getClubById(state, s.awayId);
  const revealed = s.penaltyKicks.slice(0, s.penaltyKickIndex || 0);
  const homeKicks = revealed.filter(k => k.side === 'home');
  const awayKicks = revealed.filter(k => k.side === 'away');

  const homeScore = homeKicks.filter(k => k.scored).length;
  const awayScore = awayKicks.filter(k => k.scored).length;
  const slots = Math.max(5, homeKicks.length, awayKicks.length);

  const renderDots = list => {
    let out = '';
    for (let i = 0; i < slots; i++) {
      const k = list[i];
      if (!k) {
        out += '<span class="pen-dot pending">•</span>';
      } else if (k.scored) {
        out += `<span class="pen-dot goal" title="${escapeHtml(k.scorer)}: Gol">✓</span>`;
      } else {
        const missLabel = k.outcome === 'save' ? 'Defesa' : k.outcome === 'post' ? 'Trave' : 'Fora';
        out += `<span class="pen-dot miss" title="${escapeHtml(k.scorer)}: ${missLabel}">✕</span>`;
      }
    }
    return out;
  };

  return `
    <div class="pen-team-row">
      <span class="pen-team-id">${clubH ? renderCrest(clubH, 18) : ''} ${escapeHtml(s.homeAbbr)}</span>
      <div class="pen-dots-row">${renderDots(homeKicks)}</div>
      <span class="pen-team-score num">${homeScore}</span>
    </div>
    <div class="pen-team-row">
      <span class="pen-team-id">${clubA ? renderCrest(clubA, 18) : ''} ${escapeHtml(s.awayAbbr)}</span>
      <div class="pen-dots-row">${renderDots(awayKicks)}</div>
      <span class="pen-team-score num">${awayScore}</span>
    </div>`;
}

function getPartialPenaltyScore(s) {
  if (!s || !Array.isArray(s.penaltyKicks)) return null;
  if (s.finished && s.ph != null && s.pa != null) {
    return { ph: s.ph, pa: s.pa };
  }
  const revealed = s.penaltyKicks.slice(0, s.penaltyKickIndex || 0);
  let ph = 0;
  let pa = 0;
  for (const k of revealed) {
    if (k.scored) {
      if (k.side === 'home') ph += 1;
      else pa += 1;
    }
  }
  return { ph, pa };
}

const ROUND_STRIP_LIMIT = 9;
const RECENT_GOAL_MINUTES = 5;

/**
 * Divide os jogos simultâneos: `strip` vai para a faixa do placar (até 9, da mesma
 * divisão do usuário) e `rest` fica atrás do botão Espiar.
 */
export function splitOtherGames(state, live) {
  const session = live?.matchSession;
  if (!session) return { strip: [], rest: [] };
  const userDiv = session.userSide === 'home' ? session.homeDiv : session.awayDiv;
  if (live.dateObj.type === 'league') {
    return {
      strip: live.matches.filter(m => m.div === userDiv),
      rest: live.matches.filter(m => m.div !== userDiv)
    };
  }
  const isSameDiv = m => [m.homeId, m.awayId].some(id => getClubById(state, id)?.div === userDiv);
  const ordered = [...live.matches.filter(isSameDiv), ...live.matches.filter(m => !isSameDiv(m))];
  return { strip: ordered.slice(0, ROUND_STRIP_LIMIT), rest: ordered.slice(ROUND_STRIP_LIMIT) };
}

function getUserLeague(state, live) {
  const s = live.matchSession;
  return state.leagues[s.userSide === 'home' ? s.homeDiv : s.awayDiv];
}

/** Posições antes da rodada, para mostrar quem sobe e quem desce. Só vale antes de o resultado entrar na tabela. */
function getRoundStartPositions(state, live) {
  if (!live.startPositions && !live.completed) {
    live.startPositions = {};
    getSortedStandings(getUserLeague(state, live), state.clubs).forEach((row, idx) => {
      if (row.j > 0) live.startPositions[row.clubId] = idx + 1;
    });
  }
  return live.startPositions || {};
}

/** Situação do clube mostrada ao lado da força: posição no campeonato, campanha na Copa ou vaga na Supercopa. */
export function getClubStanding(state, live, clubId) {
  if (live.dateObj.type === 'supercup') {
    return { text: clubId === state.supercup.homeId ? state.supercup.homeLabel : state.supercup.awayLabel, delta: 0 };
  }
  if (live.dateObj.type === 'cup') {
    const c = getCupCampaign(state, clubId);
    return { text: c.j > 0 ? `Copa: ${c.v}V ${c.e}E ${c.d}D` : 'Estreia na Copa', delta: 0 };
  }

  const s = live.matchSession;
  const league = getUserLeague(state, live);
  const start = getRoundStartPositions(state, live);
  const inProgress = !live.isPreMatch && !live.completed;
  const games = inProgress
    ? [
        ...splitOtherGames(state, live).strip.map(m => ({ homeId: m.homeId, awayId: m.awayId, hg: m.curH, ag: m.curA })),
        { homeId: s.homeId, awayId: s.awayId, hg: s.hg, ag: s.ag }
      ]
    : [];
  const rows = getProvisionalStandings(league, state.clubs, games);
  const idx = rows.findIndex(row => row.clubId === clubId);
  if (idx < 0) return { text: '', delta: 0 };
  if (rows[idx].j === 0) return { text: 'Estreia', delta: 0 };
  return {
    text: `${idx + 1}º • ${rows[idx].pts} ${rows[idx].pts === 1 ? 'pt' : 'pts'}`,
    delta: start[clubId] ? start[clubId] - (idx + 1) : 0
  };
}

function renderClubStandingHtml(state, live, clubId) {
  const { text, delta } = getClubStanding(state, live, clubId);
  if (!text) return '';
  const title = delta === 0 ? '' : ` title="${delta > 0 ? 'Subiu' : 'Caiu'} ${Math.abs(delta)} em relação ao início da rodada"`;
  const move = delta === 0
    ? ''
    : ` <span class="${delta > 0 ? 'standing-up' : 'standing-down'}">${delta > 0 ? '▲' : '▼'}${Math.abs(delta)}</span>`;
  return `<span class="standing-pill"${title}>${escapeHtml(text)}${move}</span>`;
}

function hasRecentGoal(live, m) {
  if (live.isPreMatch || live.completed || live.matchSession.inPenalties) return false;
  return m.shownEvents.some(ev => live.minute - ev.min < RECENT_GOAL_MINUTES);
}

function renderRoundStripHtml(state, live) {
  const { strip } = splitOtherGames(state, live);
  if (strip.length === 0) return '';
  const isLeague = live.dateObj.type === 'league';
  const compName = isLeague ? getUserLeague(state, live).name : state.cup.stages[live.dateObj.stage].name;
  const phase = live.isPreMatch ? 'jogos ao mesmo tempo' : live.completed ? 'placares finais' : 'agora';
  return `
    <div class="round-strip-header">
      <strong>${escapeHtml(compName)}: ${phase}</strong>
      <span>${live.isPreMatch || live.completed ? '' : 'Borda dourada: gol recente'}</span>
    </div>
    <div class="round-strip-grid" style="--strip-cols:${strip.length};">
      ${strip.map(m => {
        const cH = getClubById(state, m.homeId);
        const cA = getClubById(state, m.awayId);
        const pens = live.completed && m.res.ph != null ? `<small>(${m.res.ph}x${m.res.pa})</small>` : '';
        return `
          <div class="round-strip-game ${hasRecentGoal(live, m) ? 'recent-goal' : ''}" title="${escapeHtml(cH.name)} x ${escapeHtml(cA.name)}">
            <span class="round-strip-team">${renderCrest(cH, 16)}<span>${escapeHtml(cH.abbr)}</span></span>
            <strong class="round-strip-score">${live.isPreMatch ? 'x' : `${m.curH} x ${m.curA}`}${pens}</strong>
            <span class="round-strip-team"><span>${escapeHtml(cA.abbr)}</span>${renderCrest(cA, 16)}</span>
          </div>`;
      }).join('')}
    </div>`;
}

export function getOthersToggleLabel(state, live) {
  const count = splitOtherGames(state, live).rest.length;
  const what = live.dateObj.type === 'league' ? 'Outras Séries' : 'Mais Jogos da Fase';
  return `${live.showOthers ? '▼ Ocultar' : '▶ Espiar'} ${what} (${count})`;
}

function renderMatchScreenOtherGamesHtml(state, live) {
  const isLeague = live.dateObj.type === 'league';
  return `
    <div class="other-live-grid">
      ${splitOtherGames(state, live).rest.map(lm => {
        const cH = getClubById(state, lm.homeId);
        const cA = getClubById(state, lm.awayId);
        const penTxt = live.completed && lm.res.ph != null ? ` (${lm.res.ph}x${lm.res.pa})` : '';
        return `
          <div class="other-live-row ${lm.flash ? 'goal-flash' : ''}" title="${escapeHtml(cH.name)} x ${escapeHtml(cA.name)}">
            ${isLeague ? `<span class="div-badge div-${lm.div}">${DIV_SHORT[lm.div]}</span>` : ''}
            <span class="other-live-team home">${escapeHtml(cH.abbr)} ${renderCrest(cH, 16)}</span>
            <span class="other-live-score num">${lm.curH} x ${lm.curA}${penTxt}</span>
            <span class="other-live-team away">${renderCrest(cA, 16)} ${escapeHtml(cA.abbr)}</span>
          </div>`;
      }).join('')}
    </div>`;
}

const lastHtml = new WeakMap();

/** Troca o conteúdo só quando ele muda (a tela é atualizada a cada minuto de jogo). */
const EDGE_TEXTS = { 1: 'você era o favorito', 0: 'o jogo era parelho', [-1]: 'o rival era o favorito' };
const REACTION_TEXTS = { good: 'O time gostou do que ouviu.', flat: 'O time ouviu em silêncio.', bad: 'O time não recebeu bem.' };

/** O vestiário: como está o resultado e o que dizer ao time. Não aponta a conversa certa (escolha do Valter). */
function renderTeamTalkHtml({ matchSession: session }) {
  const { lead, edge } = readHalftime(session);
  const mood = session.teamTalk?.mood ?? readHalftime(session).mood;
  const result = lead > 0 ? 'Você vence' : lead < 0 ? 'Você perde' : 'Empate';
  const reading = `${result}, e pela força e pelo mando ${EDGE_TEXTS[edge]}: <strong>${MOODS[mood]}</strong>.`;
  if (session.teamTalk) {
    const { name, lines } = TALKS[session.teamTalk.id];
    return `<div class="match-halftime-sub">${reading}</div>
      <div class="talk-said"><strong>${name}:</strong> “${lines[mood]}” ${REACTION_TEXTS[getTalkReaction(session.teamTalk)]}</div>`;
  }
  return `<div class="match-halftime-sub">${reading} O que você diz ao time? Vale até os 60 minutos.</div>
    <div class="talk-grid">${TALK_IDS.map(id => `
      <button type="button" class="tactic-btn talk-btn" data-action="give-team-talk" data-talk="${id}">
        <div class="tactic-btn-top"><span class="tactic-icon">${renderIcon(TALKS[id].icon, { size: 20 })}</span><span class="tactic-name">${TALKS[id].name}</span></div>
        <div class="tactic-badge">“${TALKS[id].lines[mood]}”</div>
      </button>`).join('')}
    </div>`;
}

/** Redesenha as ordens sem tirar o foco do botão. */
function refreshOrders(live) {
  const focused = document.activeElement?.dataset.order;
  if (setHtmlIfChanged('matchOrders', renderOrdersHtml(live)) && focused) document.querySelector(`[data-order="${focused}"]`)?.focus();
}

function setHtmlIfChanged(id, html) {
  const el = document.getElementById(id);
  if (!el || lastHtml.get(el) === html) return false;
  el.innerHTML = html;
  lastHtml.set(el, html);
  return true;
}

function getClubColorCandidates(club) {
  const list = [];
  const pushUnique = hex => {
    const norm = isValidHexColor(hex) ? normalizeHex(hex) : null;
    if (norm && !list.includes(norm)) list.push(norm);
  };

  if (club?.crest?.customSvg) {
    extractColorsFromCustomSvg(club.crest.customSvg).forEach(pushUnique);
  }
  pushUnique(club?.crest?.c1);
  pushUnique(club?.crest?.c2);
  pushUnique(club?.crest?.c3);
  return list;
}

function resolveMomentumBarColors(clubH, clubA) {
  const candsH = getClubColorCandidates(clubH);
  const candsA = getClubColorCandidates(clubA);

  const home = candsH[0] || '#10b981';
  let away = candsA.find(hex => colorDistanceRgb(home, hex) >= 55) || null;

  if (!away) {
    const fallbacks = ['#3b82f6', '#f59e0b', '#ef4444', '#f8fafc', '#111827'];
    away = fallbacks.reduce((best, cand) =>
      colorDistanceRgb(home, cand) > colorDistanceRgb(home, best) ? cand : best
    , fallbacks[0]);
  }

  return { home, away };
}

export function renderPauseButtonInner(live) {
  if (live.isHalftime) return `${renderIcon('play', { size: 16 })} Iniciar 2º Tempo`;
  if (live.paused) return `${renderIcon('play', { size: 16 })} Retomar`;
  return `${renderIcon('pause', { size: 16 })} Pausar`;
}

function getMatchClockLabel(live) {
  const s = live.matchSession;
  if (live.completed) return 'FIM';
  if (live.isPreMatch) return 'PRÉ';
  if (s.inPenalties) return 'PÊN';
  if (live.isHalftime) return 'INT';
  return `${s.minute}'`;
}

/** O aviso "Alto" só aparece quando o cansaço já reduz o rendimento no motor. */
export function getFatigueDisplay(fatigue) {
  const pct = Math.round(fatigue);
  if (pct >= 70) return { pct, color: 'var(--red)', label: 'Crítico' };
  if (fatigue > ENGINE_CONFIG.liveFatigueThreshold) return { pct, color: 'var(--gold)', label: 'Alto' };
  return { pct, color: 'var(--pitch)', label: 'Bom' };
}

export function getFeedToggleLabel() {
  return uiState.feedCollapsed ? '▼ Mostrar' : '▲ Recolher';
}

/** Troca o uniforme de um dos times no pré-jogo; side null volta à escolha automática. */
export function setMatchKitChoice(state, live, side, uniform) {
  if (!live || !live.isPreMatch || !live.matchSession) return false;
  if (side === null) {
    live.kitChoice = null;
    return true;
  }
  if (!['home', 'away'].includes(side) || ![1, 2].includes(uniform)) return false;
  const { homeId, awayId } = live.matchSession;
  const { home, away } = resolveMatchKitColors(getClubById(state, homeId), getClubById(state, awayId), live.kitChoice);
  live.kitChoice = { home: home.uniform, away: away.uniform, [side]: uniform };
  return true;
}

function getKitPickerNote(isSimilar, isManual) {
  if (isSimilar) return isManual ? 'Estas camisas são parecidas.' : 'As camisas destes clubes são parecidas. Se quiser, troque aqui.';
  return isManual ? 'Escolha sua, só para este jogo.' : 'Escolha automática. Toque em um uniforme para trocar.';
}

/** Uniformes dos dois times no pré-jogo, em miniatura. Vale só para esta partida. */
function renderKitPickerHtml(clubH, clubA, kits, isManual) {
  const teamHtml = (side, club) => {
    const clubKits = getClubKits(club);
    return `
      <div class="prematch-kits-team" role="group" aria-label="Uniforme do ${escapeHtml(club.name)}">
        <span class="prematch-kits-name">${escapeHtml(club.name)}</span>
        <div class="prematch-kits-options">
          ${[1, 2].map(n => `
            <button
              type="button"
              class="tactic-btn prematch-kit-btn ${kits[side].uniform === n ? 'active' : ''}"
              data-action="set-match-kit"
              data-kit-side="${side}"
              data-kit-uniform="${n}"
              aria-label="Uniforme ${n} do ${escapeHtml(club.name)}"
              aria-pressed="${kits[side].uniform === n}"
            >${renderShirtSvg(clubKits[`k${n}`], 46)}${renderShortsSvg(clubKits[`k${n}`], 46)}<span class="prematch-kit-label">Unif. ${n}</span></button>`).join('')}
        </div>
      </div>`;
  };
  return `
    <div class="prematch-kits">
      <div class="prematch-section-title">${renderIcon('shield', { size: 16 })} Uniformes deste jogo
        <button type="button" class="btn btn-xs prematch-kits-auto" data-action="set-match-kit" ${isManual ? '' : 'disabled'}>Automático</button>
      </div>
      <div class="prematch-kits-grid">${teamHtml('home', clubH)}${teamHtml('away', clubA)}</div>
      <div class="prematch-kits-note ${kits.isSimilar ? 'is-warning' : ''}">${kits.isSimilar ? `${renderIcon('warning', { size: 14 })} ` : ''}${getKitPickerNote(kits.isSimilar, isManual)}</div>
    </div>`;
}

/** Escolha da emissora no pré-jogo. Usa a mesma preferência das Opções. */
function renderChannelPickerHtml(activeId) {
  return `
    <div class="prematch-channels">
      <div class="prematch-section-title">${renderIcon('tv', { size: 16 })} Quem narra este jogo?</div>
      <div class="prematch-channels-grid">
        ${COMMENTATOR_ORDER.map(id => {
          const channel = COMMENTATOR_STYLES[id];
          return `
            <button
              type="button"
              class="tactic-btn prematch-channel-btn ${id === activeId ? 'active' : ''}"
              data-action="set-pref"
              data-pref-key="commentatorStyle"
              data-pref-val="${id}"
              title="${escapeHtml(channel.desc)}"
              aria-pressed="${id === activeId}"
            >
              <span class="tactic-icon">${renderIcon(getChannelIconKey(id), { size: 20 })}</span>
              <span class="tactic-name">${escapeHtml(channel.name)}</span>
            </button>`;
        }).join('')}
      </div>
    </div>`;
}

function renderKickoffButtonHtml(extraClass = '') {
  return `<button type="button" class="btn btn-primary ${extraClass}" data-action="live-kickoff" title="Começar partida (Espaço)">${renderIcon('play', { size: 16 })} Começar Partida</button>`;
}

/** Texto pequeno do botão da postura: o resumo dela ou, no Tudo ou Nada, quanto falta e se já foi usado. */
function getTacticBadge(session, tacticId) {
  const side = session.userSide;
  if (tacticId === ALL_IN && isAllInActive(session, side)) return `Faltam ${getAllInMinutesLeft(session, side)} min`;
  if (tacticId === ALL_IN && isAllInSpent(session, side)) return 'Já usado neste jogo';
  return TACTICS_CONFIG[tacticId].badge;
}

/** Os três botões das ordens, com o tempo que falta ou quando a próxima libera. */
function renderOrdersHtml(live) {
  const session = live.matchSession;
  const active = getActiveOrder(session);
  const block = live.completed ? 'A partida acabou.' : getOrderBlock(session);
  const given = getOrderOfHalf(session);
  const getBadge = id => {
    if (active?.id === id) return `Faltam ${getOrderMinutesLeft(session)} min`;
    return given?.id === id ? 'Já usada' : ORDERS[id].badge;
  };
  const buttons = ORDER_IDS.map(id => {
    const { name, shortName, icon, hotkey, summary } = ORDERS[id];
    return `
      <button type="button" class="tactic-btn order-btn ${active?.id === id ? 'active' : ''}" data-action="give-order" data-order="${id}"
        title="${escapeHtml(`${name} (tecla ${hotkey}): ${summary}`)}" aria-pressed="${active?.id === id}" ${block ? 'disabled' : ''}>
        <div class="tactic-btn-top">
          <span class="tactic-icon">${renderIcon(icon, { size: 20 })}</span>
          <span class="tactic-name">${shortName}</span>
          <span class="tactic-key">${hotkey}</span>
        </div>
        <div class="tactic-badge">${getBadge(id)}</div>
      </button>`;
  }).join('');
  const note = active ? ORDERS[active.id].summary : block ?? `Por cima da postura, por ${ORDER_MINUTES} minutos. Uma ordem em cada tempo.`;
  return `
    <div class="orders-title"><strong>${renderIcon('megaphone', { size: 15 })} Ordens do banco</strong> <span>${escapeHtml(note)}</span></div>
    <div class="orders-grid">${buttons}</div>`;
}

const isTacticSpent = (session, tacticId) => tacticId === ALL_IN && isAllInSpent(session, session.userSide);

/** O selo de clássico e o retrospecto com o adversário, no pré-jogo. */
function renderDuelNote(state, { matchSession: { homeId, awayId, userSide, derby } }) {
  const [clubId, rivalId] = userSide === 'home' ? [homeId, awayId] : [awayId, homeId];
  return `<p class="prematch-duel">${derby ? renderDerbyTag() : ''} ${renderDuelSentence(getClubById(state, clubId), getDuel(state, clubId, rivalId))}</p>`;
}

/** A linha do pré-jogo sobre o adversário. */
function getRivalNote(state, live) {
  const matchInfo = findFollowedMatchOnDate(state, live.dateObj);
  if (!matchInfo || !live.matchSession.rival) return '';
  const rival = getClubById(state, matchInfo.userSide === 'home' ? matchInfo.awayId : matchInfo.homeId);
  return describeRival(rival, getRivalContext(state, matchInfo));
}

/** Os cinco atributos dos dois times no pré-jogo, na ordem do placar, com o maior em destaque. */
function renderAttributesDuelHtml(clubH, clubA) {
  const away = getShownAttributes(clubA);
  const pick = (own, other) => (own >= other ? `<strong class="num">${own}</strong>` : `<span class="num">${own}</span>`);
  return `
    <div class="prematch-attributes" id="matchAttributes">
      ${getShownAttributes(clubH).map(({ name, summary, value }, i) => `
        <div title="${summary}">${name}<p>${pick(value, away[i].value)}<span>×</span>${pick(away[i].value, value)}</p></div>`).join('')}
    </div>`;
}

/** Etiqueta com a postura do rival, ao lado do nome dele. Só com a bola rolando: antes do apito, ninguém sabe. */
function renderRivalTacticTag(live, side) {
  const { rival, userSide } = live.matchSession;
  if (!rival || live.isPreMatch || side === userSide) return '';
  const { name } = TACTICS_CONFIG[rival.tactic];
  return `<span class="rival-tactic-tag" title="Postura do rival agora">${renderIcon(getTacticIconKey(rival.tactic), { size: 13 })} ${name}</span>`;
}

export function renderInteractiveMatchScreen(state, live) {
  const s = live.matchSession;
  const clubH = getClubById(state, s.homeId);
  const clubA = getClubById(state, s.awayId);
  const activeTac = TACTICS_CONFIG[s.tactic] || TACTICS_CONFIG.equilibrado;
  const activeChannel = COMMENTATOR_STYLES[uiState.commentatorStyle] || COMMENTATOR_STYLES.classico;
  const channelIcon = getChannelIconKey(activeChannel.id);
  const barColors = resolveMomentumBarColors(clubH, clubA);
  const kits = resolveMatchKitColors(clubH, clubA, live.kitChoice);
  const momH = getPressure(live);
  const momA = 100 - momH;
  const isPreMatch = Boolean(live.isPreMatch);
  const fatigue = getFatigueDisplay(s.fatigue);

  const venueBadge = s.isNeutral
    ? `<span class="venue-badge neutral">${renderIcon('tactic-equilibrado', { size: 15 })} Campo Neutro</span>`
    : s.userSide === 'home'
      ? `<span class="venue-badge home">${renderIcon('stadium', { size: 15 })} Em Casa</span>`
      : `<span class="venue-badge away">${renderIcon('fast-forward', { size: 15 })} Fora de Casa</span>`;

  const homeEv = s.events.filter(e => e.side === 'home').map(e => `${e.scorer} ${e.min}'`).join(', ');
  const awayEv = s.events.filter(e => e.side === 'away').map(e => `${e.scorer} ${e.min}'`).join(', ');

  const clockLabel = getMatchClockLabel(live);
  const isPausedNow = Boolean(live.paused || live.isHalftime);
  const miniPauseTitle = live.isHalftime
    ? 'Iniciar 2º Tempo (Espaço)'
    : live.paused
      ? 'Retomar partida (Espaço)'
      : 'Pausar partida (Espaço)';

  const tacticsDisabled = Boolean(live.completed || s.inPenalties);
  const tacticButtonsHtml = TACTICS_ORDER.map(tid => {
    const t = TACTICS_CONFIG[tid];
    return `
      <button
        type="button"
        class="tactic-btn ${s.tactic === tid ? 'active' : ''}"
        data-action="set-live-tactic"
        data-tactic="${tid}"
        ${tacticsDisabled || isTacticSpent(s, tid) ? 'disabled' : ''}
        title="${escapeHtml(t.summary)}"
      >
        <div class="tactic-btn-top">
          <span class="tactic-icon">${renderIcon(getTacticIconKey(tid), { size: 22 })}</span>
          <span class="tactic-name">${t.shortName}</span>
          <span class="tactic-key">${t.hotkey}</span>
        </div>
        <div class="tactic-badge">${getTacticBadge(s, tid)}</div>
      </button>`;
  }).join('');

  const showPenPanel = Boolean(s.inPenalties || (live.completed && s.ph != null && s.pa != null && Array.isArray(s.penaltyKicks)));
  const penScore = getPartialPenaltyScore(s);
  const penHtml = (s.inPenalties || (s.ph != null && s.pa != null)) && penScore
    ? `<div class="match-pen-banner" id="matchPenTag">${renderIcon('penalty', { size: 15 })} Pênaltis: ${penScore.ph} x ${penScore.pa}</div>`
    : '<div class="match-pen-banner hidden" id="matchPenTag"></div>';

  const { tvLevel } = getPrefs();
  const broadcast = BROADCAST_LEVELS[tvLevel];
  const visorCardHtml = `
      <div class="card match-visor-card" id="matchVisorCard">
        <div class="match-visor-header">
          <div class="match-visor-title">
            ${renderIcon(channelIcon, { size: 16 })}
            <span>VISOR AO VIVO 16-BIT</span>
          </div>
          <div class="match-visor-meta">
            <span class="visor-kit-pill" title="Sua TV: troque em Opções">${renderIcon(broadcast.iconKey, { size: 14 })} ${broadcast.name}</span>
            <span class="visor-kit-pill" title="Uniformes em campo">
              <span class="visor-kit-swatch" style="background:${kits.home.shirt};"></span>${escapeHtml(kits.home.abbr)}${kits.home.uniform === 2 ? ' (Unif. 2)' : ''}
              <span style="opacity:0.5;">×</span>
              <span class="visor-kit-swatch" style="background:${kits.away.shirt};"></span>${escapeHtml(kits.away.abbr)}${kits.away.uniform === 2 ? ' (Unif. 2)' : ''}
            </span>
          </div>
        </div>
        <div class="match-visor-stage" data-tv="${tvLevel}">
          <canvas id="matchVisorCanvas" width="${broadcast.isSquare ? SQUARE_W * 2 : 512}" height="256" data-action="visor-click"${isPreMatch ? ' title="Clique para trocar a cabine pelo gramado"' : ''}></canvas>
          ${broadcast.isSquare ? '<div class="tv-panel" aria-hidden="true"><span class="tv-knob"></span><span class="tv-knob"></span><span class="tv-speaker"></span></div>' : ''}
        </div>
        ${isPreMatch ? renderKitPickerHtml(clubH, clubA, kits, Boolean(live.kitChoice)) + renderChannelPickerHtml(activeChannel.id) : ''}
      </div>`;

  const roundStripHtml = renderRoundStripHtml(state, live);
  const otherGamesHtml = splitOtherGames(state, live).rest.length === 0 ? '' : `
      <div class="card match-others-card">
        <div class="match-others-header">
          <button type="button" class="btn btn-sm" data-action="toggle-live-others">${getOthersToggleLabel(state, live)}</button>
          <span style="font-size:12px; color:var(--text-muted);">Atualizados em paralelo ao seu jogo</span>
        </div>
        <div id="matchOtherGamesList" class="${live.showOthers ? '' : 'hidden'}" style="margin-top:10px;">
          ${live.showOthers ? renderMatchScreenOtherGamesHtml(state, live) : ''}
        </div>
      </div>`;

  const penaltyPanelHtml = `
    <div class="match-penalty-panel ${showPenPanel ? '' : 'hidden'}" id="matchPenaltyPanel">
      <div class="match-penalty-top">
        <span class="match-penalty-title">${renderIcon('penalty', { size: 16 })} DISPUTA DE PÊNALTIS COBRANÇA A COBRANÇA</span>
        ${live.completed ? '' : `
          <button type="button" class="btn btn-sm btn-primary" data-action="live-skip">
            ${renderIcon('fast-forward', { size: 15 })} Pular Pênaltis
          </button>`}
      </div>
      <div class="match-penalty-rows" id="matchPenaltyRows">
        ${showPenPanel ? renderPenaltyProgressRowsHtml(state, s) : ''}
      </div>
    </div>`;

  const preMatchBannerHtml = isPreMatch
    ? `
      <div class="match-halftime-banner" id="matchPreMatchBanner">
        <div>
          <div class="match-halftime-title">${renderIcon('clipboard', { size: 18 })} Pré-jogo: defina sua postura</div>
          <div class="match-halftime-sub">A partida só começa quando você apertar Começar Partida.</div>
          <div class="match-halftime-sub" id="matchRivalNote">${renderIcon('search', { size: 14 })} ${escapeHtml(getRivalNote(state, live))}</div>
          <div id="matchCrowdNote">${renderCrowdLines(state, live.dateObj, s, 'match-halftime-sub')}</div>
        </div>
        <div class="match-prematch-actions">
          <button type="button" class="btn btn-sm" data-action="live-leave-prematch">Voltar ao Painel</button>
          ${renderKickoffButtonHtml('btn-sm')}
        </div>
      </div>`
    : '';

  const halftimeBannerHtml = `
    <div class="match-halftime-banner ${live.isHalftime && !live.completed ? '' : 'hidden'}" id="matchHalftimeBanner">
      <div class="match-halftime-main">
        <div class="match-halftime-title">${renderIcon('clock', { size: 18 })} Intervalo: o vestiário é seu</div>
        <div id="matchTeamTalk">${live.isHalftime ? renderTeamTalkHtml(live) : ''}</div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" id="btnStartSecondHalf" data-action="live-toggle-pause">${renderIcon('play', { size: 16 })} Iniciar 2º Tempo</button>
    </div>`;

  const celebrateBtnHtml = live.completed && live.decidedTitle
    ? `<button type="button" class="btn btn-gold" data-action="open-title-celebration" data-club-id="${live.decidedTitle.clubId}" data-title-key="${live.decidedTitle.titleKey}" data-comp-name="${escapeHtml(live.decidedTitle.competitionName)}" data-year="${live.decidedTitle.year}">${renderTrophyIcon(live.decidedTitle.titleKey, 17)} Ver Festa</button>`
    : '';

  const finishedBannerHtml = live.completed
    ? `
      <div class="match-finished-banner" id="matchFinishedBanner">
        <div>
          <div class="match-finished-title">${renderIcon('flag', { size: 18 })} Apito Final — Resultados Consolidados</div>
          <div class="match-finished-sub">
            ${s.anomaly
              ? `${renderIcon('spark', { size: 16 })} <strong>${escapeHtml(s.anomaly.label)}:</strong> ${escapeHtml(s.anomaly.summary)}`
              : 'A tabela, o ranking e a edição do Jogada! já foram atualizados.'}
          </div>
        </div>
        <div class="match-finished-actions">
          ${celebrateBtnHtml}
          <button type="button" class="btn btn-gold" data-action="live-open-gazette">${renderIcon('newspaper', { size: 17 })} Ler Jogada!</button>
          <button type="button" class="btn btn-primary" data-action="live-exit">${renderIcon('check', { size: 16 })} Voltar ao Painel</button>
        </div>
      </div>`
    : '';

  return `
    <div class="match-screen">
      <div class="match-topbar">
        <div class="match-topbar-left">
          <span class="live-clock num ${live.completed ? 'done' : ''}" id="matchClockValue">${clockLabel}</span>
          <div>
            <div class="match-comp-title">${escapeHtml(s.compLabel)} ${venueBadge}</div>
            <div class="broadcast-badge">${renderIcon(channelIcon, { size: 18 })} ${escapeHtml(activeChannel.name)} • ${isPreMatch ? 'troque a emissora junto ao visor' : 'emissora escolhida no pré-jogo'}</div>
          </div>
        </div>
        <div class="match-topbar-controls">
          ${live.completed || isPreMatch ? '' : `
            <button type="button" class="btn btn-sm" id="btnLivePause" data-action="live-toggle-pause">${renderPauseButtonInner(live)}</button>
            <button type="button" class="btn btn-sm" id="btnLiveSpeed" data-action="live-cycle-speed">${renderIcon('speed', { size: 16 })} Velocidade: ${live.speed}x</button>
            <button type="button" class="btn btn-sm btn-primary" id="btnLiveSkip" data-action="live-skip" title="Simula até o final mantendo o placar parcial e sua tática ativa">${renderIcon('fast-forward', { size: 16 })} ${s.inPenalties ? 'Pular Pênaltis' : 'Ir p/ Final'}</button>
          `}
        </div>
      </div>

      ${preMatchBannerHtml}
      ${halftimeBannerHtml}
      ${finishedBannerHtml}

      <div class="match-scoreboard ${live.goalFlash ? 'goal-flash' : ''}" id="matchScoreboardCard">
        <div class="scoreboard-side home ${s.userSide === 'home' ? 'is-user' : ''}">
          <div class="scoreboard-meta">
            <div class="scoreboard-name">${escapeHtml(clubH.name)}</div>
            <div class="scoreboard-sub">
              <span class="div-badge div-${clubH.div}">${DIV_SHORT[clubH.div]}</span>
              <span>F${getShownStrength(clubH)}</span>
              <span id="matchStandingHome">${renderClubStandingHtml(state, live, clubH.id)}</span>
              ${s.userSide === 'home' ? `<span class="user-star-tag">${renderIcon('star-full', { size: 13 })} Seu Clube</span>` : ''}
              <span id="matchRivalHome">${renderRivalTacticTag(live, 'home')}</span>
              <span id="matchCardsHome">${renderMatchCardsTags(s.yellowHome, s.redHome)}</span>
            </div>
          </div>
          ${renderCrest(clubH, 52)}
        </div>

        <div class="scoreboard-center">
          <div class="scoreboard-digits num">
            <span id="matchScoreH">${s.hg}</span>
            <span class="scoreboard-x">x</span>
            <span id="matchScoreA">${s.ag}</span>
          </div>
          ${penHtml}
        </div>

        <div class="scoreboard-side away ${s.userSide === 'away' ? 'is-user' : ''}">
          ${renderCrest(clubA, 52)}
          <div class="scoreboard-meta">
            <div class="scoreboard-name">${escapeHtml(clubA.name)}</div>
            <div class="scoreboard-sub">
              <span class="div-badge div-${clubA.div}">${DIV_SHORT[clubA.div]}</span>
              <span>F${getShownStrength(clubA)}</span>
              <span id="matchStandingAway">${renderClubStandingHtml(state, live, clubA.id)}</span>
              ${s.userSide === 'away' ? `<span class="user-star-tag">${renderIcon('star-full', { size: 13 })} Seu Clube</span>` : ''}
              <span id="matchRivalAway">${renderRivalTacticTag(live, 'away')}</span>
              <span id="matchCardsAway">${renderMatchCardsTags(s.yellowAway, s.redAway)}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="scoreboard-scorers" id="matchScorersRow">
        <div class="events-home">${homeEv ? `${renderIcon('goal', { size: 12 })} ${escapeHtml(homeEv)}` : ''}</div>
        <div class="events-away">${awayEv ? `${renderIcon('goal', { size: 12 })} ${escapeHtml(awayEv)}` : ''}</div>
      </div>

      ${isPreMatch ? renderDuelNote(state, live) + renderAttributesDuelHtml(clubH, clubA) : ''}

      ${roundStripHtml ? `<div class="card round-strip" id="matchRoundStrip">${roundStripHtml}</div>` : ''}

      ${penaltyPanelHtml}

      <div class="match-main-grid">
        <div class="card match-tactics-card">
          <div class="card-header">
            <div class="card-title">${renderIcon('clipboard', { size: 18 })} ${isPreMatch ? 'Prancheta do Pré-jogo' : 'Prancheta ao Vivo'}</div>
            <div class="tactics-header-actions">
              ${live.completed || isPreMatch ? '' : `
                <button
                  type="button"
                  class="btn btn-mini-sq ${isPausedNow ? 'is-paused' : ''}"
                  id="btnMiniPause"
                  data-action="live-toggle-pause"
                  title="${miniPauseTitle}"
                  aria-label="Pausar ou retomar partida"
                >${renderIcon(isPausedNow ? 'play' : 'pause', { size: 16 })}</button>
                <button
                  type="button"
                  class="btn btn-mini-sq num"
                  id="btnMiniSpeed"
                  data-action="live-cycle-speed"
                  title="Alternar velocidade (1x / 2x / 4x)"
                  aria-label="Alternar velocidade"
                >${live.speed}x</button>
              `}
              <button type="button" class="btn btn-manual-ctx" data-action="open-manual" data-topic="tactics" title="Entender trade-offs das 5 táticas">${renderIcon('manual', { size: 15 })} Guia</button>
            </div>
          </div>

          <div class="tactics-grid" id="matchTacticsGrid">
            ${tacticButtonsHtml}
          </div>

          <div class="tactic-active-desc" id="activeTacticSummary">
            ${renderIcon(getTacticIconKey(s.tactic), { size: 17 })} <strong>${activeTac.name}:</strong> ${escapeHtml(activeTac.summary)}
          </div>

          ${isPreMatch ? `
            ${renderKickoffButtonHtml('prematch-kickoff-bottom')}
          ` : `
          <div class="match-orders" id="matchOrders">${renderOrdersHtml(live)}</div>
          <div class="match-meters">
            <div class="meter-block">
              <div class="meter-header momentum-header" title="Pressão: quem está com mais bola e mais perto do gol do outro, conforme as posturas e o que se viu nos últimos minutos.">
                <span class="momentum-side-tag" title="${escapeHtml(clubH.name)}">
                  <span class="momentum-swatch" style="background:${barColors.home};"></span>
                  <strong>${escapeHtml(clubH.abbr)}</strong>
                  <span class="num" id="matchMomentumPctH">${momH}%</span>
                </span>
                <span class="momentum-center-label">${renderIcon('tactic-contra', { size: 15 })} Pressão</span>
                <span class="momentum-side-tag" title="${escapeHtml(clubA.name)}">
                  <span class="num" id="matchMomentumPctA">${momA}%</span>
                  <strong>${escapeHtml(clubA.abbr)}</strong>
                  <span class="momentum-swatch" style="background:${barColors.away};"></span>
                </span>
              </div>
              <div class="momentum-bar">
                <div class="momentum-fill-home" id="matchMomentumFillHome" style="width:${momH}%; background:${barColors.home};"></div>
                <div class="momentum-fill-away" id="matchMomentumFillAway" style="width:${momA}%; background:${barColors.away};"></div>
              </div>
            </div>

            <div class="meter-block">
              <div class="meter-header">
                <span>${renderIcon('warning', { size: 15 })} Desgaste Físico (Seu Clube)</span>
                <strong class="num" id="matchFatigueValue" style="color:${fatigue.color};">${fatigue.pct}% (${fatigue.label})</strong>
              </div>
              <div class="fatigue-bar">
                <div class="fatigue-fill" id="matchFatigueFill" style="width:${fatigue.pct}%; background:${fatigue.color};"></div>
              </div>
            </div>
          </div>

          <div class="match-stats-mini" id="matchStatsMini">
            <span>${renderIcon('penalty', { size: 15 })} Perigo: <strong class="num">${s.chancesHome}</strong> x <strong class="num">${s.chancesAway}</strong></span>
            <span>${renderIcon('woodwork', { size: 15 })} Trave: <strong class="num">${s.woodworkHome}</strong> x <strong class="num">${s.woodworkAway}</strong></span>
            <span>${renderIcon('glove', { size: 15 })} Defesas: <strong class="num">${s.savesAway}</strong> x <strong class="num">${s.savesHome}</strong></span>
          </div>`}
        </div>

        ${visorCardHtml}
      </div>

      <div class="card match-feed-card">
        <div class="card-header">
          <div class="card-title">${renderIcon(channelIcon, { size: 18 })} Lance a Lance (${escapeHtml(activeChannel.name)})</div>
          <span class="match-feed-order">Mais recentes no topo</span>
          <button type="button" class="btn btn-sm" id="btnToggleMatchFeed" data-action="toggle-match-feed" aria-expanded="${!uiState.feedCollapsed}">${getFeedToggleLabel()}</button>
        </div>
        <div class="commentary-feed ${uiState.feedCollapsed ? 'hidden' : ''}" id="matchCommentaryFeed">
          ${renderCommentaryFeedItemsHtml(live)}
        </div>
      </div>

      ${otherGamesHtml}
    </div>`;
}

export function renderLiveMatchesHtml(state) {
  const live = uiState.live;
  if (!live) return '';

  if (live.dateObj.type === 'league') {
    const filtered = live.matches.filter(m => m.div === uiState.centralDiv);
    return filtered.map(lm => renderMatchCard(state, lm, {
      isLive: true,
      curH: lm.curH,
      curA: lm.curA,
      shownEvents: lm.shownEvents,
      flash: lm.flash
    })).join('');
  }

  return live.matches.map(lm => renderMatchCard(state, lm, {
    isLive: true,
    curH: lm.curH,
    curA: lm.curA,
    shownEvents: lm.shownEvents,
    flash: lm.flash,
    showDivTag: true
  })).join('');
}

export function updateLiveView(state) {
  const live = uiState.live;
  if (!live) return;

  if (live.isMatchScreen && live.matchSession) {
    const s = live.matchSession;
    const activeTac = TACTICS_CONFIG[s.tactic] || TACTICS_CONFIG.equilibrado;

    const clockEl = document.getElementById('matchClockValue');
    if (clockEl) {
      clockEl.textContent = getMatchClockLabel(live);
      clockEl.classList.toggle('done', Boolean(live.completed));
    }

    const halftimeBanner = document.getElementById('matchHalftimeBanner');
    if (halftimeBanner) {
      halftimeBanner.classList.toggle('hidden', !live.isHalftime || Boolean(live.completed));
      if (live.isHalftime) setHtmlIfChanged('matchTeamTalk', renderTeamTalkHtml(live));
    }

    const scoreHEl = document.getElementById('matchScoreH');
    const scoreAEl = document.getElementById('matchScoreA');
    if (scoreHEl) scoreHEl.textContent = String(s.hg);
    if (scoreAEl) scoreAEl.textContent = String(s.ag);

    const penEl = document.getElementById('matchPenTag');
    const penScore = getPartialPenaltyScore(s);
    if (penEl) {
      if ((s.inPenalties || (s.ph != null && s.pa != null)) && penScore) {
        penEl.innerHTML = `${renderIcon('penalty', { size: 15 })} Pênaltis: ${penScore.ph} x ${penScore.pa}`;
        penEl.classList.remove('hidden');
      } else {
        penEl.classList.add('hidden');
      }
    }

    const penPanel = document.getElementById('matchPenaltyPanel');
    const penRows = document.getElementById('matchPenaltyRows');
    const showPenPanel = Boolean(s.inPenalties || (live.completed && s.ph != null && s.pa != null && Array.isArray(s.penaltyKicks)));
    if (penPanel) {
      penPanel.classList.toggle('hidden', !showPenPanel);
    }
    if (penRows && showPenPanel) {
      penRows.innerHTML = renderPenaltyProgressRowsHtml(state, s);
    }

    const skipBtn = document.getElementById('btnLiveSkip');
    if (skipBtn) {
      skipBtn.innerHTML = `${renderIcon('fast-forward', { size: 16 })} ${s.inPenalties ? 'Pular Pênaltis' : 'Ir p/ Final'}`;
    }

    const sbCard = document.getElementById('matchScoreboardCard');
    if (sbCard) {
      sbCard.classList.toggle('goal-flash', Boolean(live.goalFlash));
    }

    const cardsH = document.getElementById('matchCardsHome');
    const cardsA = document.getElementById('matchCardsAway');
    if (cardsH) cardsH.innerHTML = renderMatchCardsTags(s.yellowHome, s.redHome);
    if (cardsA) cardsA.innerHTML = renderMatchCardsTags(s.yellowAway, s.redAway);
    setHtmlIfChanged('matchRivalHome', renderRivalTacticTag(live, 'home'));
    setHtmlIfChanged('matchRivalAway', renderRivalTacticTag(live, 'away'));

    const scorersEl = document.getElementById('matchScorersRow');
    if (scorersEl) {
      const homeEv = s.events.filter(e => e.side === 'home').map(e => `${e.scorer} ${e.min}'`).join(', ');
      const awayEv = s.events.filter(e => e.side === 'away').map(e => `${e.scorer} ${e.min}'`).join(', ');
      scorersEl.innerHTML = `
        <div class="events-home">${homeEv ? `${renderIcon('goal', { size: 12 })} ${escapeHtml(homeEv)}` : ''}</div>
        <div class="events-away">${awayEv ? `${renderIcon('goal', { size: 12 })} ${escapeHtml(awayEv)}` : ''}</div>`;
    }

    setHtmlIfChanged('matchStandingHome', renderClubStandingHtml(state, live, s.homeId));
    setHtmlIfChanged('matchStandingAway', renderClubStandingHtml(state, live, s.awayId));
    setHtmlIfChanged('matchRoundStrip', renderRoundStripHtml(state, live));

    const isPausedNow = Boolean(live.paused || live.isHalftime);
    const pauseBtn = document.getElementById('btnLivePause');
    if (pauseBtn) {
      pauseBtn.innerHTML = renderPauseButtonInner(live);
    }

    const miniPauseBtn = document.getElementById('btnMiniPause');
    if (miniPauseBtn) {
      miniPauseBtn.innerHTML = renderIcon(isPausedNow ? 'play' : 'pause', { size: 16 });
      miniPauseBtn.classList.toggle('is-paused', isPausedNow);
      miniPauseBtn.title = live.isHalftime
        ? 'Iniciar 2º Tempo (Espaço)'
        : live.paused
          ? 'Retomar partida (Espaço)'
          : 'Pausar partida (Espaço)';
    }

    const speedBtn = document.getElementById('btnLiveSpeed');
    if (speedBtn) speedBtn.innerHTML = `${renderIcon('speed', { size: 16 })} Velocidade: ${live.speed}x`;

    const miniSpeedBtn = document.getElementById('btnMiniSpeed');
    if (miniSpeedBtn) miniSpeedBtn.textContent = `${live.speed}x`;

    const momH = getPressure(live);
    const momA = 100 - momH;
    const momFillH = document.getElementById('matchMomentumFillHome');
    const momFillA = document.getElementById('matchMomentumFillAway');
    const momPctH = document.getElementById('matchMomentumPctH');
    const momPctA = document.getElementById('matchMomentumPctA');
    if (momFillH) momFillH.style.width = `${momH}%`;
    if (momFillA) momFillA.style.width = `${momA}%`;
    if (momPctH) momPctH.textContent = `${momH}%`;
    if (momPctA) momPctA.textContent = `${momA}%`;

    const fatigue = getFatigueDisplay(s.fatigue);
    const fatFill = document.getElementById('matchFatigueFill');
    const fatVal = document.getElementById('matchFatigueValue');
    if (fatFill) {
      fatFill.style.width = `${fatigue.pct}%`;
      fatFill.style.background = fatigue.color;
    }
    if (fatVal) {
      fatVal.textContent = `${fatigue.pct}% (${fatigue.label})`;
      fatVal.style.color = fatigue.color;
    }

    const statsMini = document.getElementById('matchStatsMini');
    if (statsMini) {
      statsMini.innerHTML = `
        <span>${renderIcon('penalty', { size: 15 })} Perigo: <strong class="num">${s.chancesHome}</strong> x <strong class="num">${s.chancesAway}</strong></span>
        <span>${renderIcon('woodwork', { size: 15 })} Trave: <strong class="num">${s.woodworkHome}</strong> x <strong class="num">${s.woodworkAway}</strong></span>
        <span>${renderIcon('glove', { size: 15 })} Defesas: <strong class="num">${s.savesAway}</strong> x <strong class="num">${s.savesHome}</strong></span>`;
    }

    const tacticsDisabled = Boolean(live.completed || s.inPenalties);
    document.querySelectorAll('#matchTacticsGrid .tactic-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tactic === s.tactic);
      btn.disabled = tacticsDisabled || isTacticSpent(s, btn.dataset.tactic);
      if (btn.dataset.tactic === ALL_IN) btn.querySelector('.tactic-badge').textContent = getTacticBadge(s, ALL_IN);
    });

    const tacSummaryEl = document.getElementById('activeTacticSummary');
    if (tacSummaryEl) {
      tacSummaryEl.innerHTML = `${renderIcon(getTacticIconKey(s.tactic), { size: 17 })} <strong>${activeTac.name}:</strong> ${escapeHtml(activeTac.summary)}`;
    }

    refreshOrders(live);

    if (live.feedDirty) {
      const feedEl = document.getElementById('matchCommentaryFeed');
      if (feedEl) {
        feedEl.innerHTML = renderCommentaryFeedItemsHtml(live);
      }
      live.feedDirty = false;
    }

    if (live.showOthers) {
      const othersEl = document.getElementById('matchOtherGamesList');
      if (othersEl) {
        othersEl.innerHTML = renderMatchScreenOtherGamesHtml(state, live);
      }
    }
    return;
  }

  const clockEl = document.getElementById('liveClockValue');
  if (clockEl) clockEl.textContent = `${live.minute}'`;

  const pauseBtn = document.getElementById('btnLivePause');
  if (pauseBtn) pauseBtn.innerHTML = renderPauseButtonInner(live);

  const speedBtn = document.getElementById('btnLiveSpeed');
  if (speedBtn) speedBtn.innerHTML = `${renderIcon('speed', { size: 16 })} Velocidade: ${live.speed}x`;

  const listEl = document.getElementById('liveMatchesList');
  if (listEl) listEl.innerHTML = renderLiveMatchesHtml(state);
}