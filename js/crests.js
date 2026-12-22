/* ==========================================================================
   MOTOR DE RENDERIZAÇÃO DE ESCUDOS SVG (REUTILIZÁVEL NO JOGO E NA OFICINA)
   ========================================================================== */

let crestUidCounter = 0;

/**
 * Extrai a configuração visual do escudo suportando o formato em camadas (v2)
 * e o formato legado plano da v0.1.
 */
export function getClubCrestConfig(club) {
  if (!club) {
    return { shape: 'shield', c1: '#1e293b', c2: '#f8fafc', pat: 'solid' };
  }
  if (club.crest) {
    return {
      shape: club.crest.shape || 'shield',
      c1: club.crest.c1 || '#1e293b',
      c2: club.crest.c2 || '#f8fafc',
      pat: club.crest.pat || 'solid'
    };
  }
  return {
    shape: 'shield',
    c1: club.c1 || '#1e293b',
    c2: club.c2 || '#f8fafc',
    pat: club.pat || 'solid'
  };
}

/**
 * Renderiza o escudo SVG inline do clube com estrelas de títulos da Série A.
 */
export function renderCrest(club, size = 26) {
  if (!club) return '';
  crestUidCounter += 1;
  const uid = `cr_${club.id ?? 'x'}_${size}_${crestUidCounter}`;
  const { c1, c2, pat } = getClubCrestConfig(club);

  let patternSvg = `<rect width="40" height="44" fill="${c1}" />`;

  if (pat === 'stripes') {
    patternSvg = `
      <rect width="40" height="44" fill="${c1}" />
      <rect x="8" width="8" height="44" fill="${c2}" />
      <rect x="24" width="8" height="44" fill="${c2}" />`;
  } else if (pat === 'hoops') {
    patternSvg = `
      <rect width="40" height="44" fill="${c1}" />
      <rect y="11" width="40" height="9" fill="${c2}" />
      <rect y="28" width="40" height="9" fill="${c2}" />`;
  } else if (pat === 'halves') {
    patternSvg = `
      <rect width="20" height="44" fill="${c1}" />
      <rect x="20" width="20" height="44" fill="${c2}" />`;
  } else if (pat === 'quarters') {
    patternSvg = `
      <rect width="20" height="22" fill="${c1}" />
      <rect x="20" width="20" height="22" fill="${c2}" />
      <rect y="22" width="20" height="22" fill="${c2}" />
      <rect x="20" y="22" width="20" height="22" fill="${c1}" />`;
  } else if (pat === 'sash') {
    patternSvg = `
      <rect width="40" height="44" fill="${c1}" />
      <polygon points="-6,36 36,-6 46,4 4,46" fill="${c2}" />`;
  }

  const titlesA = club.titles ? club.titles.serieA : 0;
  let starsSvg = '';
  if (titlesA > 0 && size >= 22) {
    const count = Math.min(titlesA, 5);
    const startX = 20 - ((count - 1) * 6) / 2;
    for (let i = 0; i < count; i++) {
      starsSvg += `<circle cx="${startX + i * 6}" cy="5" r="2.2" fill="#facc15" stroke="#78350f" stroke-width="0.6" />`;
    }
  }

  return `
    <svg width="${size}" height="${Math.round(size * 1.1)}" viewBox="0 0 40 44" style="flex-shrink:0; display:inline-block; vertical-align:middle;">
      <defs>
        <clipPath id="${uid}">
          <path d="M4,8 L20,3 L36,8 L36,24 C36,34 20,42 20,42 C20,42 4,34 4,24 Z" />
        </clipPath>
      </defs>
      <g clip-path="url(#${uid})">
        ${patternSvg}
        <rect x="4" y="16" width="32" height="12" fill="rgba(0,0,0,0.58)" />
      </g>
      <path d="M4,8 L20,3 L36,8 L36,24 C36,34 20,42 20,42 C20,42 4,34 4,24 Z" fill="none" stroke="#e2e8f0" stroke-width="1.8" />
      <text x="20" y="25.2" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="900" font-family="sans-serif">${club.abbr}</text>
      ${starsSvg}
    </svg>`;
}
