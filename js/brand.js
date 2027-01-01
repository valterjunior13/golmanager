/* ==========================================================================
   MARCA DO GOLMANAGER
   O escudo do jogo, num lugar só: topo da tela, abertura e vinheta de replay da Super Transmissão.
   Trocar o desenho aqui troca nos três.
   ========================================================================== */

let brandSvgUid = 0;

export function renderBrandEmblemSvg(size = 34) {
  brandSvgUid += 1;
  const bgId = `gmLogoBg_${brandSvgUid}`;
  const goldId = `gmLogoGold_${brandSvgUid}`;

  return `
    <svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" style="display:block; flex-shrink:0;">
      <defs>
        <linearGradient id="${bgId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#10b981"/>
          <stop offset="100%" stop-color="#047857"/>
        </linearGradient>
        <linearGradient id="${goldId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#d97706"/>
        </linearGradient>
      </defs>
      <path d="M12 8 H56 V36 C56 49 34 60 34 60 C34 60 12 49 12 36 Z" fill="#050911"/>
      <path d="M9 5 H53 V33 C53 46 31 57 31 57 C31 57 9 46 9 33 Z" fill="url(#${goldId})" stroke="#0b1220" stroke-width="2.5" stroke-linejoin="miter"/>
      <path d="M14 10 H48 V32 C48 42 31 51 31 51 C31 51 14 42 14 32 Z" fill="url(#${bgId})" stroke="#0b1220" stroke-width="2"/>
      <rect x="14" y="21" width="34" height="14" fill="#0f172a"/>
      <rect x="14" y="21" width="34" height="2" fill="#facc15"/>
      <rect x="14" y="33" width="34" height="2" fill="#facc15"/>
      <circle cx="31" cy="15.5" r="4.2" fill="#f8fafc" stroke="#0f172a" stroke-width="1.4"/>
      <polygon points="31,13 33,14.5 32.2,17 29.8,17 29,14.5" fill="#0f172a"/>
      <text x="31" y="31.5" text-anchor="middle" fill="#fde047" font-family="monospace" font-weight="900" font-size="11.5" letter-spacing="0.5">GM</text>
      <polygon points="31,38.5 32.4,41.6 35.8,41.9 33.2,44.1 34,47.4 31,45.6 28,47.4 28.8,44.1 26.2,41.9 29.6,41.6" fill="#fde047"/>
    </svg>`;
}
