/* ==========================================================================
   JORNAL "JOGADA!" — LOGOTIPO, ILUSTRAÇÕES PIXEL-ART, CAPA & FOLHA IMPRESSA
   Extraído de js/ui.js na Sprint 9 (v1.1) — pronto para expansão na Sprint 15.
   ========================================================================== */

import { INITIAL_YEAR } from './config.js';
import { renderCrest } from './crests.js';
import { escapeHtml, renderIcon, renderTextWithIcons } from './icons.js';
import { getClubById } from './engine.js';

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

function renderGazetteEditorialArt(headline) {
  const txt = `${headline?.badge || ''} ${headline?.title || ''} ${headline?.subtitle || ''}`.toLowerCase();

  if (
    headline?.tone === 'red' ||
    txt.includes('lógica') ||
    txt.includes('anomalia') ||
    txt.includes('rebaix') ||
    txt.includes('z4') ||
    txt.includes('tudo ou nada') ||
    txt.includes('retranca') ||
    txt.includes('expuls') ||
    txt.includes('drama') ||
    txt.includes('crise')
  ) {
    return {
      svg: renderShinKickPixelSvg(114),
      caption: 'Ilustração da Redação: "Na dúvida, tira o pé... ou não!"'
    };
  }

  if (
    headline?.tone === 'gold' ||
    txt.includes('campe') ||
    txt.includes('título') ||
    txt.includes('taça') ||
    txt.includes('supercopa') ||
    txt.includes('final')
  ) {
    return {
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
    };
  }

  if (
    txt.includes('goleada') ||
    txt.includes('atropel') ||
    txt.includes('show') ||
    txt.includes('massacre') ||
    txt.includes('passeio') ||
    txt.includes('chuva de gols')
  ) {
    return {
      svg: `
        <svg viewBox="0 0 24 24" width="114" height="114" shape-rendering="crispEdges" aria-hidden="true" style="display:block;">
          <rect x="2" y="10" width="6" height="5" fill="#ef4444"/>
          <rect x="4" y="8" width="6" height="8" fill="#f97316"/>
          <rect x="6" y="10" width="6" height="4" fill="#facc15"/>
          <rect x="2" y="8" width="3" height="2" fill="#f97316"/>
          <rect x="3" y="15" width="4" height="2" fill="#dc2626"/>
          <rect x="12" y="7" width="8" height="10" fill="#0f172a"/>
          <rect x="11" y="8" width="10" height="8" fill="#0f172a"/>
          <rect x="13" y="8" width="6" height="8" fill="#f8fafc"/>
          <rect x="12" y="9" width="8" height="6" fill="#f8fafc"/>
          <rect x="15" y="11" width="2" height="2" fill="#0f172a"/>
          <rect x="14" y="8" width="3" height="1" fill="#1e293b"/>
          <rect x="18" y="12" width="2" height="2" fill="#1e293b"/>
          <rect x="13" y="14" width="2" height="1" fill="#cbd5e1"/>
        </svg>`,
      caption: 'Chuva de Gols: "A rede ainda está balançando até agora!"'
    };
  }

  if (
    txt.includes('zebra') ||
    txt.includes('surpresa') ||
    txt.includes('choque') ||
    txt.includes('derruba') ||
    txt.includes('gigante')
  ) {
    return {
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
    };
  }

  return {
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
  };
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

export function buildGazetteModalHtml(state) {
  const g = state.gazette;
  if (!g || !g.headline) return '';

  const cH = g.headline.homeId != null ? getClubById(state, g.headline.homeId) : null;
  const cA = g.headline.awayId != null ? getClubById(state, g.headline.awayId) : null;
  const art = renderGazetteEditorialArt(g.headline);
  const yearNum = Math.max(1, (g.year || INITIAL_YEAR) - (INITIAL_YEAR - 1));

  const storiesHtml = (g.stories || []).map(st => `
    <article class="gazette-column-item">
      <span class="gazette-story-tag">${escapeHtml(st.tag)}</span>
      <h4>${escapeHtml(st.title)}</h4>
      <p>${escapeHtml(st.text)}</p>
    </article>`).join('');

  const bottomGridHtml = (g.corneta || g.sponsor) ? `
    <div class="gazette-bottom-row">
      ${g.corneta ? `
        <aside class="gazette-corneta-box">
          <div class="gazette-corneta-icon" title="Selo Oficial da Corneta da Redação">
            ${renderShinKickPixelSvg(48)}
          </div>
          <div>
            <div class="gazette-corneta-label">${renderIcon('megaphone', { size: 15 })} CORNETA DA REDAÇÃO</div>
            <div class="gazette-corneta-text">
              <strong>${escapeHtml(g.corneta.title)}:</strong> ${escapeHtml(g.corneta.text)}
            </div>
          </div>
        </aside>` : ''}

      ${g.sponsor ? `
        <footer class="gazette-classifieds">
          <span class="gazette-ad-tag">CLASSIFICADOS</span>
          <div class="gazette-ad-brand">${escapeHtml(g.sponsor.brand)}</div>
          <div class="gazette-ad-quote">"${escapeHtml(g.sponsor.tagline)}"</div>
        </footer>` : ''}
    </div>` : '';

  return `
    <div class="gazette-paper">
      <header class="gazette-paper-header jogada-banner">
        <div class="gazette-ear">
          <strong>EDIÇÃO #${g.editionNumber}</strong>
          <span>Ano ${yearNum} • ${g.year}</span>
        </div>
        <div class="gazette-masthead-center">
          ${renderJogadaWordmarkHtml('lg')}
          <div class="gazette-paper-motto">"O diário esportivo que nunca perde a piada — desde 1994"</div>
        </div>
        <div class="gazette-ear">
          <strong>EXEMPLAR</strong>
          <span>Cr$ 16,00 • Nacional</span>
        </div>
        <button type="button" class="gazette-close-paper" data-action="close-modal" aria-label="Fechar Jogada!">✕</button>
      </header>

      <div class="gazette-dateline">
        <span>${renderIcon('clock', { size: 14 })} ${escapeHtml(g.dateLabel)} • Temporada ${g.year}</span>
        <span>CADERNO DE ESPORTES • 80 CLUBES</span>
        <span>${renderGazetteBadgeHtml(g.headline)}</span>
      </div>

      <section class="gazette-front-grid">
        <div class="gazette-lead-col">
          <div class="gazette-badge-row">
            <span class="gazette-kicker">${renderGazetteBadgeHtml(g.headline)}</span>
            ${g.headline.score ? `<span class="gazette-score-chip num">${escapeHtml(g.headline.score)}</span>` : ''}
          </div>
          <h2 class="gazette-lead-title">${escapeHtml(g.headline.title)}</h2>
          <p class="gazette-lead-sub">${escapeHtml(g.headline.subtitle)}</p>
          ${(cH || cA) ? `
            <div class="gazette-lead-clubs">
              ${cH ? `<span class="clickable" data-action="open-club-modal" data-club-id="${cH.id}">${renderCrest(cH, 28)} <strong>${escapeHtml(cH.name)}</strong></span>` : ''}
              ${cH && cA ? '<span style="opacity:0.55; font-weight:900;">VS</span>' : ''}
              ${cA ? `<span class="clickable" data-action="open-club-modal" data-club-id="${cA.id}">${renderCrest(cA, 28)} <strong>${escapeHtml(cA.name)}</strong></span>` : ''}
            </div>` : ''}
        </div>

        <figure class="gazette-art-frame">
          <div class="gazette-art-stage">
            ${art.svg}
          </div>
          <figcaption class="gazette-art-caption">${escapeHtml(art.caption)}</figcaption>
        </figure>
      </section>

      ${storiesHtml ? `<div class="gazette-columns">${storiesHtml}</div>` : ''}

      ${bottomGridHtml}
    </div>`;
}