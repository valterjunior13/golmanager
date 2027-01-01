/* ==========================================================================
   JORNAL "JOGADA!" — LOGOTIPO, ILUSTRAÇÕES PIXEL-ART, CAPA & PÁGINAS
   Desde a Sprint 15.1 (v1.16.0), o jornal abre em páginas, com abas. Aqui fica só
   o desenho; o conteúdo das páginas vem de js/gazette-pages.js.
   ========================================================================== */

import { INITIAL_YEAR } from './config.js';
import { renderCrest } from './crests.js';
import { escapeHtml, renderIcon, renderTextWithIcons } from './icons.js';
import { getClubById } from './engine.js';
import {
  getClubCampaign,
  getClubReport,
  getGazetteResults,
  getGazetteTables,
  getHeadlineScorers,
  getHomeAwayBox,
  getLastGames,
  getMarketNews,
  getNeighbourTable,
  getNextGame
} from './gazette-pages.js';
import { getStoryPart } from './gazette-stories.js';
import { getTunnelPage } from './gazette-tunnel.js';

function renderJogadaWordmarkHtml(size = 'lg') {
  const isLg = size === 'lg';
  const shieldW = isLg ? 26 : 17;
  const shieldH = isLg ? 29 : 19;
  const fontSize = isLg ? 36 : 21;
  const letterSp = isLg ? '-1.4px' : '-0.8px';
  const bangW = isLg ? 18 : 11;
  const bangH = isLg ? 34 : 21;

  return `
    <span class="jogada-wordmark" aria-label="Jogada!">
      <svg width="${shieldW}" height="${shieldH}" viewBox="0 0 28 32" fill="none" aria-hidden="true">
        <path d="M14 2.5 C19.2 2.5 23.6 3.9 25 5.4 L25 14.8 C25 22.4 19.4 27.6 14 29.7 C8.6 27.6 3 22.4 3 14.8 L3 5.4 C4.4 3.9 8.8 2.5 14 2.5 Z" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>
      </svg>
      <span style="display:inline-flex; align-items:center; gap:${isLg ? 3 : 2}px;">
        <span style="font-family:var(--font-sans); font-size:${fontSize}px; font-weight:900; color:#ffffff; letter-spacing:${letterSp}; line-height:0.95;">jogada</span>
        <svg width="${bangW}" height="${bangH}" viewBox="0 0 18 34" fill="none" aria-hidden="true" style="margin-top:${isLg ? -2 : -1}px;">
          <polygon points="6.2,1 16.4,2.8 11.4,22.4 4.4,21.2" fill="#ffee00"/>
          <circle cx="6.7" cy="28.2" r="4.1" fill="#ffee00"/>
        </svg>
      </span>
    </span>`;
}

function renderShinKickPixelSvg(size = 112) {
  return `
    <svg viewBox="0 0 24 24" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true" style="display:block;">
      <rect x="2" y="2" width="4" height="4" fill="#f5c29b"/>
      <rect x="1" y="3" width="1" height="2" fill="#7c2d12"/>
      <rect x="6" y="3" width="1" height="3" fill="#7c2d12"/>
      <rect x="2" y="1" width="4" height="1" fill="#7c2d12"/>
      <rect x="3" y="6" width="4" height="7" fill="#dc2626"/>
      <rect x="3" y="7" width="4" height="1" fill="#f8fafc"/>
      <rect x="3" y="9" width="4" height="1" fill="#f8fafc"/>
      <rect x="2" y="6" width="1" height="7" fill="#1e293b"/>
      <rect x="7" y="6" width="1" height="6" fill="#1e293b"/>
      <rect x="4" y="12" width="10" height="4" fill="#1d4ed8"/>
      <rect x="7" y="13" width="5" height="1" fill="#f8fafc"/>
      <rect x="3" y="13" width="1" height="3" fill="#0f172a"/>
      <rect x="4" y="16" width="9" height="1" fill="#0f172a"/>
      <rect x="5" y="17" width="1" height="1" fill="#94a3b8"/>
      <rect x="8" y="17" width="1" height="1" fill="#94a3b8"/>
      <rect x="11" y="17" width="1" height="1" fill="#94a3b8"/>
      <rect x="16" y="2" width="5" height="4" fill="#f5c29b"/>
      <rect x="15" y="2" width="1" height="4" fill="#7c2d12"/>
      <rect x="21" y="2" width="1" height="4" fill="#7c2d12"/>
      <rect x="16" y="1" width="5" height="1" fill="#7c2d12"/>
      <rect x="16" y="6" width="5" height="11" fill="#15803d"/>
      <rect x="16" y="8" width="5" height="1" fill="#facc15"/>
      <rect x="16" y="10" width="5" height="1" fill="#facc15"/>
      <rect x="15" y="6" width="1" height="11" fill="#0f172a"/>
      <rect x="21" y="6" width="1" height="11" fill="#0f172a"/>
      <rect x="12" y="17" width="10" height="4" fill="#111827"/>
      <rect x="15" y="18" width="4" height="1" fill="#facc15"/>
      <rect x="11" y="18" width="1" height="3" fill="#0f172a"/>
      <rect x="12" y="21" width="10" height="1" fill="#ca8a04"/>
      <rect x="13" y="22" width="1" height="1" fill="#0f172a"/>
      <rect x="16" y="22" width="1" height="1" fill="#0f172a"/>
      <rect x="20" y="22" width="1" height="1" fill="#0f172a"/>
      <rect x="13" y="11" width="3" height="5" fill="#f97316"/>
      <rect x="14" y="12" width="2" height="3" fill="#fef08a"/>
      <rect x="11" y="10" width="2" height="1" fill="#facc15"/>
      <rect x="13" y="9" width="1" height="2" fill="#facc15"/>
      <rect x="11" y="15" width="1" height="1" fill="#facc15"/>
      <rect x="16" y="11" width="1" height="1" fill="#fef08a"/>
      <rect x="16" y="15" width="1" height="1" fill="#f97316"/>
    </svg>`;
}

/** Desenho da goleada: cada letra é um pixel da paleta abaixo; o ponto é transparente. */
const BEATEN_KEEPER_PIXELS = [
  'ccccccccccccccccccccccccc',
  'c.w.w.w.w.w.w.w.w.w.w.w.c',
  'cw.w.w.w.w.w.w.w.w.w.w.wc',
  'c.w.w.w.w.w.w.wkkkw.w.w.c',
  'cw.w.w.w.w.w.wkwwwkw.w.wc',
  'c.w.w.w.w.w.w.kwkwk.w.w.c',
  'cw.w.w.w.w.w.wkwwwkw.w.wc',
  'c.w.w.w.w.w.w.wkkk.w.w.wc',
  'cw.whhhh.w.w.wo.w.w.w.w.c',
  'c.whsssshw.woo.w.w.w.w.wc',
  'cw..ssss.w.w.w.w.w.w.w.wc',
  'c.oooooooossw.w.w.w.w.w.c',
  'css.oooo.w.w.w.w.w.w.w.wc',
  'c.w.oooow.w.w.w.w.w.w.w.c',
  'cw..kkkk.w.w.w.w.w.w.w.wc',
  'gggkkggkkgggggggggggggggg',
  'GGGGGGGGGGGGGGGGGGGGGGGGG'
];
const PIXEL_PALETTE = {
  k: '#0f172a', s: '#f5c29b', r: '#dc2626', h: '#7c2d12', o: '#f97316',
  w: '#e7e5e4', g: '#15803d', G: '#4ade80', c: '#94a3b8'
};

/** Retrato da entrevista: cabelo ou boné (h), têmporas (b), orelha (e), mechas (l) e camisa (o), nas cores de INTERVIEW_ARTS. */
const INTERVIEWEE_PIXELS = [
  '...hhhhh............',
  '..hhhhhhh...........',
  '..bsssssb...........',
  '..bskskse........kk.',
  '..lsssssl.......kcck',
  '..lssrssl.......kcck',
  '..l.sss.l........kk.',
  '.ooooooooo.......k..',
  'ooooooooooo.....rrr.',
  'oo.ooooo.ooo....rrr.',
  'oo.ooooo..ooossssk..',
  'ss.ooooo....ooss....',
  '...ooooo............',
  '...kkkkk............',
  '...kk.kk............'
];
const MASCOT_PIXELS = [
  '.hh...hh............',
  '.hhhhhhh............',
  '.hsshssh............',
  '.hskhksh.........kk.',
  '.hhhkhhh........kcck',
  '.hhrrrhh........kcck',
  '..hhhhh..........kk.',
  ...INTERVIEWEE_PIXELS.slice(7)
];
/** Quem fala, pelo campo `art` da entrevista. Quem tem cabelo curto fica sem mechas. */
const INTERVIEW_ARTS = {
  keeper: { rows: INTERVIEWEE_PIXELS, h: '#7c2d12', b: '#7c2d12', e: '#f5c29b', l: 'none', o: '#f97316' },
  player: { rows: INTERVIEWEE_PIXELS, h: '#0f172a', b: '#0f172a', e: '#f5c29b', l: 'none', o: '#1d4ed8' },
  staff: { rows: INTERVIEWEE_PIXELS, h: '#15803d', b: '#7c2d12', e: '#f5c29b', l: 'none', o: '#475569' },
  fan: { rows: INTERVIEWEE_PIXELS, h: '#78716c', b: '#78716c', e: '#f5c29b', l: 'none', o: '#dc2626' },
  woman: { rows: INTERVIEWEE_PIXELS, h: '#7c2d12', b: '#7c2d12', e: '#7c2d12', l: '#7c2d12', o: '#7c3aed' },
  mascot: { rows: MASCOT_PIXELS, h: '#ca8a04', o: '#15803d' }
};

function renderPixelRowsSvg(rows, palette = PIXEL_PALETTE) {
  const rects = rows.flatMap((row, y) =>
    [...row.matchAll(/([^.])\1*/g)].map(({ 0: run, 1: key, index }) =>
      `<rect x="${index}" y="${y}" width="${run.length}" height="1" fill="${palette[key]}"/>`));
  return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${rects.join('')}</svg>`;
}

/** Ilustração da capa, conforme o tipo de manchete. */
const COVER_ARTS = {
  crisis: {
    svg: renderShinKickPixelSvg(114),
    caption: 'Ilustração da Redação: "Na dúvida, tira o pé... ou não!"'
  },
  title: {
    svg: `
      <svg viewBox="0 0 24 24" width="114" height="114" shape-rendering="crispEdges" aria-hidden="true" style="display:block;">
        <rect x="3" y="3" width="2" height="2" fill="#dc2626"/>
        <rect x="19" y="4" width="2" height="2" fill="#2563eb"/>
        <rect x="5" y="15" width="2" height="2" fill="#10b981"/>
        <rect x="18" y="14" width="2" height="2" fill="#f59e0b"/>
        <rect x="7" y="4" width="10" height="2" fill="#facc15"/>
        <rect x="6" y="5" width="12" height="6" fill="#eab308"/>
        <rect x="8" y="5" width="3" height="5" fill="#fef08a"/>
        <rect x="4" y="6" width="2" height="4" fill="#ca8a04"/>
        <rect x="18" y="6" width="2" height="4" fill="#ca8a04"/>
        <rect x="7" y="11" width="10" height="2" fill="#ca8a04"/>
        <rect x="9" y="13" width="6" height="2" fill="#eab308"/>
        <rect x="10" y="15" width="4" height="3" fill="#ca8a04"/>
        <rect x="8" y="18" width="8" height="2" fill="#78350f"/>
        <rect x="6" y="20" width="12" height="2" fill="#451a03"/>
        <rect x="10" y="19" width="4" height="1" fill="#facc15"/>
      </svg>`,
    caption: 'Edição Histórica: "Faixa no peito e festa na avenida!"'
  },
  blowout: {
    svg: renderPixelRowsSvg(BEATEN_KEEPER_PIXELS),
    caption: 'A rede pediu para sair, e ninguém deixou.'
  },
  upset: {
    svg: `
      <svg viewBox="0 0 24 24" width="114" height="114" shape-rendering="crispEdges" aria-hidden="true" style="display:block;">
        <rect x="7" y="4" width="10" height="12" fill="#0f172a"/>
        <rect x="8" y="5" width="8" height="10" fill="#f8fafc"/>
        <rect x="7" y="2" width="2" height="3" fill="#0f172a"/>
        <rect x="15" y="2" width="2" height="3" fill="#0f172a"/>
        <rect x="8" y="6" width="3" height="2" fill="#111827"/>
        <rect x="13" y="7" width="3" height="2" fill="#111827"/>
        <rect x="8" y="10" width="4" height="2" fill="#111827"/>
        <rect x="14" y="11" width="2" height="2" fill="#111827"/>
        <rect x="9" y="8" width="2" height="2" fill="#facc15"/>
        <rect x="13" y="8" width="2" height="2" fill="#facc15"/>
        <rect x="9" y="13" width="6" height="4" fill="#334155"/>
        <rect x="10" y="14" width="1" height="1" fill="#f8fafc"/>
        <rect x="13" y="14" width="1" height="1" fill="#f8fafc"/>
        <rect x="19" y="4" width="2" height="6" fill="#dc2626"/>
        <rect x="19" y="11" width="2" height="2" fill="#dc2626"/>
        <rect x="4" y="19" width="16" height="2" fill="#15803d"/>
      </svg>`,
    caption: 'Zebra Solta na Rodada: "Os palpites foram todos para o ralo!"'
  },
  regular: {
    svg: `
      <svg viewBox="0 0 24 24" width="114" height="114" shape-rendering="crispEdges" aria-hidden="true" style="display:block;">
        <rect x="3" y="4" width="18" height="2" fill="#475569"/>
        <rect x="3" y="6" width="2" height="12" fill="#475569"/>
        <rect x="19" y="6" width="2" height="12" fill="#475569"/>
        <rect x="7" y="6" width="1" height="10" fill="#cbd5e1"/>
        <rect x="11" y="6" width="1" height="10" fill="#cbd5e1"/>
        <rect x="15" y="6" width="1" height="10" fill="#cbd5e1"/>
        <rect x="5" y="9" width="14" height="1" fill="#cbd5e1"/>
        <rect x="5" y="13" width="14" height="1" fill="#cbd5e1"/>
        <rect x="2" y="17" width="20" height="4" fill="#15803d"/>
        <rect x="4" y="18" width="16" height="2" fill="#10b981"/>
        <rect x="9" y="11" width="6" height="6" fill="#0f172a"/>
        <rect x="10" y="12" width="4" height="4" fill="#f8fafc"/>
        <rect x="11" y="13" width="2" height="2" fill="#0f172a"/>
      </svg>`,
    caption: 'Cobertura Especial: "A bola rolou e a tabela mexeu!"'
  }
};

function getCoverArt({ badge, tone }) {
  if (/^(GOLEADA|MASSACRE)/.test(badge)) return COVER_ARTS.blowout;
  if (badge.startsWith('ZEBRA')) return COVER_ARTS.upset;
  if (tone === 'gold') return COVER_ARTS.title;
  return tone === 'red' ? COVER_ARTS.crisis : COVER_ARTS.regular;
}

function renderGazetteBadgeHtml(headline) {
  const iconHtml = headline?.icon ? `${renderIcon(headline.icon, { size: 14 })} ` : '';
  return `${iconHtml}${renderTextWithIcons(headline?.badge || 'JOGADA!', 14)}`;
}

export function renderGazetteCoverCard(state) {
  const g = state.gazette;
  if (!g || !g.headline) return '';

  const cH = g.headline.homeId != null ? getClubById(state, g.headline.homeId) : null;
  const cA = g.headline.awayId != null ? getClubById(state, g.headline.awayId) : null;
  const toneCls = g.headline.tone ? `tone-${g.headline.tone}` : '';

  return `
    <div class="gazette-card ${toneCls}">
      <div class="gazette-masthead">
        ${renderJogadaWordmarkHtml('sm')}
        <span class="gazette-edition num">Ed. #${g.editionNumber} • ${g.year}</span>
      </div>
      <div class="gazette-badge-row">
        <span class="gazette-kicker">${renderGazetteBadgeHtml(g.headline)}</span>
        ${g.headline.score ? `<span class="gazette-score-chip num">${escapeHtml(g.headline.score)}</span>` : ''}
      </div>
      <h3 class="gazette-headline">${escapeHtml(g.headline.title)}</h3>
      <p class="gazette-sub">${escapeHtml(g.headline.subtitle)}</p>
      <div class="gazette-cover-footer">
        <div class="gazette-crests-mini">
          ${cH ? renderCrest(cH, 22) : ''}
          ${cH && cA ? '<span style="font-size:11px; color:#57534e; font-weight:800;">×</span>' : ''}
          ${cA ? renderCrest(cA, 22) : ''}
        </div>
        <button type="button" class="btn btn-sm btn-primary" data-action="open-gazette">${renderIcon('newspaper', { size: 16 })} Abrir Jornal</button>
      </div>
    </div>`;
}

/** Páginas do jornal, na ordem das abas. */
const GAZETTE_PAGES = [
  { id: 'front', label: 'Capa', render: renderFrontPage },
  { id: 'tables', label: 'Tabelas', render: renderTablesPage },
  { id: 'club', label: 'Seu clube', render: renderClubPage, needsClub: true },
  { id: 'tunnel', label: 'Boca do Túnel', render: renderTunnelPage }
];

/** As páginas desta edição: a do clube só existe para quem comanda um. */
function getPages(state) {
  return GAZETTE_PAGES.filter(page => !page.needsClub || state.followedClubId !== null);
}

/** Matérias que têm os números na página de tabelas. */
const STORIES_WITH_TABLES = new Set(['BOLA CHEIA', 'ALERTA NO Z4', 'GIRO DO ACESSO', 'RESUMO DA FASE', 'BALANÇO DO ANO']);

/** Página vizinha (-1 ou +1), ou null quando o jornal acaba. */
export function getAdjacentGazettePage(state, pageId, delta) {
  const pages = getPages(state);
  return pages[pages.findIndex(page => page.id === pageId) + delta]?.id ?? null;
}

function renderPageLink(pageId) {
  const number = GAZETTE_PAGES.findIndex(page => page.id === pageId) + 1;
  return `<button type="button" class="gz-page-link" data-action="set-gazette-page" data-page="${pageId}">Ver na página ${number}</button>`;
}

const MAX_COVER_STORIES = 4;

/** Chamadas da capa: a do nosso clube vem primeiro, e a que repete a manchete sai. */
function getCoverStories(state) {
  const { headline, stories } = state.gazette;
  const isRepeated = ({ tag }) => tag === 'BOLA CHEIA' && /^(GOLEADA|MASSACRE|COPA —)/.test(headline.badge);
  const others = stories.filter(story => !isRepeated(story))
    .map(story => ({ ...story, page: STORIES_WITH_TABLES.has(story.tag) ? 'tables' : null }));
  if (state.followedClubId === null) return others;

  const club = getClubById(state, state.followedClubId);
  const { title, facts } = getClubReport(state, club);
  return [{ tag: 'SEU CLUBE', title, text: facts[0], page: 'club', club }, ...others].slice(0, MAX_COVER_STORIES);
}

function renderClubLink(club, content) {
  return `<span class="clickable" role="button" tabindex="0" data-action="open-club-modal" data-club-id="${club.id}">${content}</span>`;
}

function renderScorersHtml(state, headline) {
  const sides = getHeadlineScorers(state, headline);
  if (sides.length === 0) return '';
  return `<span class="gz-scorers">${sides.map(({ club, goals }) =>
    `<strong>${escapeHtml(club.abbr)}:</strong> ${escapeHtml(goals.map(({ scorer, min }) => `${scorer} ${min}'`).join(', '))}`).join(' • ')}</span>`;
}

/** Mercado da bola: sai enquanto a janela está aberta. */
function renderMarketNewsHtml(state) {
  const news = getMarketNews(state);
  if (!news.length) return '';
  return `
    <section class="gz-market">
      <h3><span class="gz-tag">Mercado da bola</span></h3>
      <ul>${news.map(({ buyer, title, joke }) => `<li>${renderClubLink(buyer, renderCrest(buyer, 30))}<p><strong>${escapeHtml(title)}</strong> ${escapeHtml(joke)}</p></li>`).join('')}</ul>
    </section>`;
}

function renderFrontPage(state) {
  const { headline, corneta, sponsor } = state.gazette;
  const [home, away] = [headline.homeId, headline.awayId].map(id => (id != null ? getClubById(state, id) : null));
  const art = getCoverArt(headline);

  const clubsHtml = [home, away].filter(Boolean)
    .map(club => renderClubLink(club, `${renderCrest(club, 28)} <strong>${escapeHtml(club.name)}</strong>`))
    .join('<span class="gz-versus">x</span>');

  const storiesHtml = getCoverStories(state).map(story => `
    <article class="gz-story">
      <span class="gz-tag">${story.club ? `${renderCrest(story.club, 18)} ` : ''}${escapeHtml(story.tag)}</span>
      <h3>${escapeHtml(story.title)}</h3>
      <p>${escapeHtml(story.text)}</p>
      ${story.page ? renderPageLink(story.page) : ''}
    </article>`).join('');

  return `
    <section class="gz-lead">
      <div class="gz-lead-text">
        <div class="gazette-badge-row">
          <span class="gazette-kicker">${renderGazetteBadgeHtml(headline)}</span>
          ${headline.score ? `<span class="gazette-score-chip num">${escapeHtml(headline.score)}</span>` : ''}
        </div>
        <h2>${escapeHtml(headline.title)}</h2>
        <p>${escapeHtml(headline.subtitle)}</p>
        ${clubsHtml ? `<div class="gz-lead-clubs">${clubsHtml}</div>` : ''}
        ${renderScorersHtml(state, headline)}
      </div>
      <figure class="gz-art">
        ${art.svg}
        <figcaption>${escapeHtml(art.caption)}</figcaption>
      </figure>
    </section>

    ${storiesHtml ? `<section class="gz-stories">${storiesHtml}</section>` : ''}

    ${renderMarketNewsHtml(state)}

    <section class="gz-bottom">
      ${corneta ? `
        <aside class="gz-corneta">
          <span class="gz-tag">${renderIcon('megaphone', { size: 15 })} Corneta da redação</span>
          <p><strong>${escapeHtml(corneta.title)}:</strong> ${escapeHtml(corneta.text)}</p>
        </aside>` : ''}
      ${sponsor ? `
        <aside class="gz-ad">
          <span>Publicidade</span>
          <strong>${escapeHtml(sponsor.brand)}</strong>
          <em>${escapeHtml(sponsor.tagline)}</em>
        </aside>` : ''}
    </section>`;
}

function renderLeagueTableHtml(state, { rows }) {
  const rowsHtml = rows.map(({ club, pos, points, goalDiff, zone }) => {
    const isMine = club.id === state.followedClubId;
    return `
      <tr class="${zone ? `is-${zone}` : ''} ${isMine ? 'is-mine' : ''}">
        <td class="num">${pos}</td>
        <th scope="row">${renderClubLink(club, escapeHtml(club.name))}</th>
        <td class="num"><strong>${points}</strong></td>
        <td class="num">${goalDiff > 0 ? '+' : ''}${goalDiff}</td>
      </tr>`;
  }).join('');
  return `
    <table class="gz-table">
      <thead><tr>
        <th scope="col"><span class="gz-sr">Posição</span></th><th scope="col">Clube</th>
        <th scope="col"><abbr title="Pontos ganhos">PG</abbr></th><th scope="col"><abbr title="Saldo de gols">SG</abbr></th>
      </tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>`;
}

function renderResultHtml(state, match, hasFullNames) {
  const { homeId, awayId, hg, ag, ph, pa, winnerId } = match;
  const isMine = [homeId, awayId].includes(state.followedClubId);
  const sideHtml = clubId => {
    const club = getClubById(state, clubId);
    const label = hasFullNames
      ? escapeHtml(club.name)
      : `<abbr title="${escapeHtml(club.name)}">${escapeHtml(club.abbr)}</abbr>`;
    return `<span class="${winnerId === clubId ? 'is-winner' : ''}">${renderClubLink(club, label)}</span>`;
  };
  return `
    <li class="${isMine ? 'is-mine' : ''}">
      ${sideHtml(homeId)}
      <strong class="num">${hg} x ${ag}${ph != null ? ` <small>(${ph} x ${pa})</small>` : ''}</strong>
      ${sideHtml(awayId)}
    </li>`;
}

function renderResultsHtml(state, results) {
  const { title, groups, hasFullNames, hasPenalties } = results;
  return `
    <section class="gz-results ${hasFullNames ? 'has-full-names' : ''}">
      <h3>${escapeHtml(title)}</h3>
      ${hasPenalties ? '<p class="gz-legend">Entre parênteses: pênaltis</p>' : ''}
      <div class="gz-results-grid">
        ${groups.map(({ name, matches }) => `
          <div>
            ${name ? `<h4>${escapeHtml(name)}</h4>` : ''}
            <ul>${matches.map(match => renderResultHtml(state, match, hasFullNames)).join('')}</ul>
          </div>`).join('')}
      </div>
    </section>`;
}

function renderTablesPage(state) {
  const results = getGazetteResults(state);
  const tablesHtml = `
    <section>
      <p class="gz-legend"><i class="is-promo"></i> Sobe <i class="is-releg"></i> Cai ${state.followedClubId !== null ? '<i class="is-mine"></i> Seu clube' : ''}</p>
      <div class="gz-tables">${getGazetteTables(state).map(table => `<div><h3>${escapeHtml(table.name)}</h3>${renderLeagueTableHtml(state, table)}</div>`).join('')}</div>
    </section>`;
  const resultsHtml = results ? renderResultsHtml(state, results) : '';

  return `
    <h2 class="gz-page-title">${escapeHtml(results?.heading || 'As quatro séries')}</h2>
    ${results?.isLeague ? tablesHtml + resultsHtml : resultsHtml + tablesHtml}`;
}

const CHART = { width: 380, top: 14, bottom: 118, left: 34, right: 14 };
const MIN_CHART_RANGE = 6;

/** Linha com a posição do clube em cada rodada e o limite das zonas que aparecem no desenho. */
function renderCampaignSvg(club, { positions, clubCount, promoteCount, safeCount }) {
  const [best, worst] = [Math.min(...positions), Math.max(...positions)];
  const missing = Math.max(0, MIN_CHART_RANGE - (worst - best));
  const first = Math.max(1, best - Math.ceil(missing / 2));
  const last = Math.min(clubCount, Math.max(worst, first + MIN_CHART_RANGE));
  const xAt = i => CHART.left + (positions.length === 1 ? 0 : i * (CHART.width - CHART.left - CHART.right) / (positions.length - 1));
  const yAt = pos => CHART.top + (pos - first) * (CHART.bottom - CHART.top) / (last - first);
  const end = positions.length - 1;

  // O nome da zona fica no trecho em que a linha do clube passa mais longe dele
  const findLabelX = y => {
    const spots = [0.12, 0.31, 0.5, 0.69, 0.88].map(share => CHART.left + share * (CHART.width - CHART.left - CHART.right));
    const clearance = x => Math.min(...Array.from({ length: 9 }, (_, i) => {
      const at = Math.max(0, Math.min(end, (x + (i - 4) * 10 - CHART.left) * end / (CHART.width - CHART.left - CHART.right)));
      const from = Math.floor(at);
      const to = Math.min(end, from + 1);
      return Math.abs(yAt(positions[from] + (positions[to] - positions[from]) * (at - from)) - y);
    }));
    return spots.reduce((best, x) => (clearance(x) > clearance(best) ? x : best));
  };
  const zoneLine = (pos, label, cls) => (pos > first && pos < last ? `
    <line class="${cls}" x1="${CHART.left - 6}" x2="${CHART.width - 4}" y1="${yAt(pos)}" y2="${yAt(pos)}"/>
    <text class="${cls}" x="${findLabelX(yAt(pos) - 8)}" y="${yAt(pos) - 4}" text-anchor="middle">${label}</text>` : '');
  const yLabels = [...new Set([first, Math.round((first + last) / 2), last])]
    .map(pos => `<text x="${CHART.left - 10}" y="${yAt(pos) + 4}" text-anchor="end">${pos}º</text>`).join('');
  const xLabels = [...new Set([0, Math.floor(end / 2), end])]
    .map(i => `<text x="${xAt(i)}" y="${CHART.bottom + 20}" text-anchor="middle">R${i + 1}</text>`).join('');

  return `
    <svg class="gz-campaign" viewBox="0 0 ${CHART.width} ${CHART.bottom + 26}" role="img" aria-label="Posição do ${escapeHtml(club.name)} em cada rodada: começou em ${positions[0]}º e está em ${positions[end]}º">
      ${promoteCount > 0 ? zoneLine(promoteCount + 0.5, 'acesso', 'is-promo') : ''}
      ${safeCount ? zoneLine(safeCount + 0.5, 'rebaixamento', 'is-releg') : ''}
      ${yLabels}${xLabels}
      <polyline points="${positions.map((pos, i) => `${xAt(i).toFixed(1)},${yAt(pos).toFixed(1)}`).join(' ')}"/>
      ${positions.map((pos, i) => `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(pos).toFixed(1)}" r="${i === end ? 5 : 2.6}" class="${i === end ? 'is-now' : ''}"/>`).join('')}
    </svg>`;
}

const OUTCOME_LABELS = { V: 'Vitória', E: 'Empate', D: 'Derrota' };

function renderLastGamesHtml(games) {
  return `<ul class="gz-last-games">${games.map(({ kind, label, isHome, match, rival, outcome }) => `
    <li>
      <span>${kind === 'league' ? label : kind === 'cup' ? 'Copa' : 'Super'}</span>
      <span>${renderClubLink(rival, escapeHtml(rival.name))}</span>
      <abbr title="${match.isNeutral ? 'Campo neutro' : isHome ? 'Em casa' : 'Fora de casa'}">${match.isNeutral ? 'N' : isHome ? 'C' : 'F'}</abbr>
      <strong class="num">${match.hg} x ${match.ag}</strong>
      <abbr class="gz-outcome is-${outcome}" title="${OUTCOME_LABELS[outcome]}">${outcome}</abbr>
    </li>`).join('')}</ul>`;
}

function renderNextGameHtml(next) {
  if (!next) {
    return `<span class="gz-tag">Próximo jogo</span><h3>Só no ano que vem</h3><p>A temporada do clube acabou. A chuteira pode descansar, e o joelho agradece.</p>`;
  }
  if (!next.rival) {
    return `<span class="gz-tag">Próximo jogo • ${escapeHtml(next.competition)}</span><h3>Adversário a definir</h3><p>Falta o sorteio. O olheiro já está de malas prontas, só não sabe para onde.</p>`;
  }
  const { competition, rival, venue, standing, facts, note } = next;
  return `
    <span class="gz-tag">Próximo jogo • ${escapeHtml(competition)}, ${venue}</span>
    <h3 class="gz-rival">${renderClubLink(rival, `${renderCrest(rival, 34)} ${escapeHtml(rival.name)}`)}</h3>
    <p class="gz-facts">${escapeHtml(standing)}</p>
    <p>${escapeHtml([...facts, note].join(' '))}</p>`;
}

function renderClubBoxHtml({ tag, title, text, lines, footer }) {
  return `
    <span class="gz-tag">${escapeHtml(tag)}</span>
    <h3>${escapeHtml(title)}</h3>
    <p>${escapeHtml(text)}</p>
    <ul class="gz-facts">${lines.map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
    ${footer ? `<p class="gz-facts">Novela: ${escapeHtml(footer)}</p>` : ''}`;
}

function renderClubPage(state) {
  const club = getClubById(state, state.followedClubId);
  const { title, facts, joke, quote, by } = getClubReport(state, club);
  const neighbours = getNeighbourTable(state, club);
  const campaign = getClubCampaign(state, club);

  return `
    <section class="gz-club-top">
      <article class="gz-report">
        <span class="gz-tag">${escapeHtml(club.name)}</span>
        <div class="gz-report-title">${renderCrest(club, 54)}<h2>${escapeHtml(title)}</h2></div>
        <p>${escapeHtml(facts[0])} ${escapeHtml(joke)}</p>
        <p>${escapeHtml(facts[1])}</p>
        ${quote ? `<blockquote><p>"${escapeHtml(quote)}"</p><footer>${escapeHtml(by)}</footer></blockquote>` : ''}
      </article>
      <div class="gz-club-side">
        <div><h3>A vizinhança na ${escapeHtml(neighbours.name)}</h3>${renderLeagueTableHtml(state, neighbours)}</div>
        ${campaign.positions.length > 0 ? `<div><h3>A campanha, rodada a rodada</h3>${renderCampaignSvg(club, campaign)}</div>` : ''}
      </div>
    </section>
    <section class="gz-club-bottom">
      <div>
        <h3>Últimos jogos</h3>
        ${renderLastGamesHtml(getLastGames(state, club))}
        <p class="gz-legend">C: em casa • F: fora • N: campo neutro</p>
      </div>
      <aside class="gz-corneta">${renderNextGameHtml(getNextGame(state, club))}</aside>
      <aside class="gz-corneta is-light">${renderClubBoxHtml(getHomeAwayBox(state, club))}</aside>
    </section>`;
}

function renderInterviewHtml({ title, art, who, game, talk }) {
  const { rows, ...colors } = INTERVIEW_ARTS[art];
  return `
    <section class="gz-interview">
      <article>
        <span class="gz-tag">Entrevista da rodada</span>
        <h2>"${escapeHtml(title)}"</h2>
        <p class="gz-facts">Fala ${escapeHtml(who)}.${game ? ` ${escapeHtml(game)}.` : ''}</p>
        <dl>${talk.map(([question, answer]) => `<dt>${escapeHtml(question)}</dt><dd>${escapeHtml(answer)}</dd>`).join('')}</dl>
      </article>
      <figure class="gz-art">${renderPixelRowsSvg(rows, { ...PIXEL_PALETTE, ...colors })}</figure>
    </section>`;
}

/** O Rei da história "A corte está completa": o único desenho próprio; as outras levam o escudo do clube. */
const KING_PIXELS = [
  '....y....y....y....',
  '....yy..yyy..yy....',
  '....yyyyyyyyyyy....',
  '....yrydybydyry....',
  '....ddddddddddd....',
  '.....hhhhhhhhh.....',
  '.....hssssssss.....',
  '.....ssksssKss.....',
  '.....sssssssss.....',
  '.....sssrrrsss.....',
  '......sssssss......',
  '...bbbbbwwwbbbbb...',
  '..bbbbbbwwwbbbbbb..',
  '..bbyybbwwwbbyybb..',
  '..bbbbbbwwwbbbbbb..'
];
const KING_PALETTE = { ...PIXEL_PALETTE, y: '#facc15', d: '#ca8a04', b: '#1d4ed8', w: '#f8fafc', K: '#0f172a' };

function renderStoryHtml({ id, club, tag, title, summary, text, stake, game }) {
  return `
    <section class="gz-chapter">
      <div class="gz-chapter-art">${id === 'corte' ? renderPixelRowsSvg(KING_PIXELS, KING_PALETTE) : renderClubLink(club, renderCrest(club, 84))}</div>
      <div>
        <span class="gz-tag">${escapeHtml(tag)}</span>
        <h2>${escapeHtml(title)}</h2>
        ${summary ? `<p class="gz-summary"><strong>Resumo:</strong> ${escapeHtml(summary)}</p>` : ''}
        <p>${escapeHtml(text)}</p>
        ${stake || game ? `<p class="gz-facts">${escapeHtml(stake || game)}</p>` : ''}
      </div>
    </section>`;
}

function renderLetterHtml([letter, author, answer]) {
  return `
    <p>"${escapeHtml(letter)}"</p>
    <p class="gz-author">${escapeHtml(author)}</p>
    <p><strong>Resposta:</strong> ${escapeHtml(answer)}</p>`;
}

function renderTunnelPage(state) {
  const { interview, letters, correction, classified, horoscope } = getTunnelPage(state);
  const story = getStoryPart(state);
  const topHtml = interview ? renderInterviewHtml(interview) : `
    <section>
      <h2 class="gz-page-title">Cartas do leitor</h2>
      <div class="gz-letters">${letters.map(letter => `<article>${renderLetterHtml(letter)}</article>`).join('')}</div>
    </section>`;

  return `
    ${topHtml}
    ${story ? renderStoryHtml(story) : ''}
    <section class="gz-humor ${interview ? 'has-letter' : ''}">
      ${interview ? `<article><h3>Carta do leitor</h3>${renderLetterHtml(letters[0])}</article>` : ''}
      <article><h3>Erramos</h3><p>${escapeHtml(correction)}</p></article>
      <article><h3>Classificados</h3><p><strong>${escapeHtml(classified[0])}</strong> ${escapeHtml(classified[1])}</p></article>
      <article><h3>Horóscopo do boleiro</h3><p><strong>${escapeHtml(horoscope[0])}:</strong> ${escapeHtml(horoscope[1])}</p></article>
    </section>`;
}

/** O jornal inteiro, aberto na página pedida. */
export function buildGazetteModalHtml(state, pageId) {
  const g = state.gazette;
  if (!g || !g.headline) return '';

  const pages = getPages(state);
  const idx = Math.max(0, pages.findIndex(page => page.id === pageId));
  const yearNum = Math.max(1, (g.year || INITIAL_YEAR) - (INITIAL_YEAR - 1));
  const isFront = idx === 0;
  const [dateMain, dateDetail = ''] = g.dateLabel.split(' — ');
  const pagerButton = (delta, label) => {
    const target = getAdjacentGazettePage(state, pages[idx].id, delta);
    return `<button type="button" class="gz-pager-btn" ${target ? `data-action="set-gazette-page" data-page="${target}"` : 'disabled'}>${label}</button>`;
  };

  return `
    <div class="gazette-paper">
      <button type="button" class="gz-close" data-action="close-modal" aria-label="Fechar Jogada!">✕</button>
      <header class="gz-header jogada-banner ${isFront ? 'is-front' : ''}">
        <div class="gz-ear"><strong>Edição nº ${g.editionNumber}</strong><span>Ano ${yearNum} • ${g.year}</span></div>
        <div class="gz-masthead">
          ${renderJogadaWordmarkHtml(isFront ? 'lg' : 'sm')}
          ${isFront ? '<div class="gz-motto">"O diário esportivo que nunca perde a piada — desde 1994"</div>' : ''}
        </div>
        <div class="gz-ear">${isFront ? '<strong>Exemplar</strong><span>Cr$ 16,00</span>' : `<strong>${escapeHtml(dateMain)}</strong><span>${escapeHtml(dateDetail)}</span>`}</div>
      </header>

      <nav class="gz-tabs" aria-label="Páginas do jornal">
        ${pages.map((page, i) => `
          <button type="button" data-action="set-gazette-page" data-page="${page.id}" ${i === idx ? 'aria-current="page"' : ''}>${i + 1}. ${page.label}</button>`).join('')}
      </nav>

      <div class="gz-page">
        ${isFront ? `<div class="gz-dateline"><span>${escapeHtml(g.dateLabel)}</span><span>Temporada ${g.year}</span></div>` : ''}
        ${pages[idx].render(state)}
        <footer class="gz-pager">
          ${pagerButton(-1, '‹ Anterior')}
          <span>Página ${idx + 1} de ${pages.length}</span>
          ${pagerButton(1, 'Próxima ›')}
        </footer>
      </div>
    </div>`;
}
