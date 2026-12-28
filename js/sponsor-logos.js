/* ==========================================================================
   LOGOS DOS PATROCINADORES (Sprint 14.4 — v1.13.0)
   Marcas inventadas, uma para cada nome de CAREER_CONFIG.sponsorTemplates.
   Desenho em 64x64. Só devolve SVG.
   ========================================================================== */

import { escapeHtml } from './icons.js';

const LOGOS = {
  'Banco Grana Certa': `
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#0b5d4b"/>
    <circle cx="32" cy="32" r="20" fill="#f7c948"/>
    <circle cx="32" cy="32" r="14.5" fill="none" stroke="#b7791f" stroke-width="2.4"/>
    <path d="M24.5 32.5l5.5 5.5 10-11.5" fill="none" stroke="#0b5d4b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  'Supermercados Preço Justo': `
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#d62828"/>
    <path d="M12 17h6l6 23h22l5-16H21" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="28" cy="48" r="4" fill="#fff"/><circle cx="43" cy="48" r="4" fill="#fff"/>
    <path d="M30 28.5h13M30 34h13" stroke="#ffd60a" stroke-width="3.6" stroke-linecap="round"/>`,
  'Tintas Pinta Tudo': `
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#1d3557"/>
    <rect x="13" y="12" width="33" height="13" rx="3.5" fill="#ff7b00"/>
    <path d="M46 18.5h6v13H32v6" fill="none" stroke="#e9ecef" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="28" y="37" width="8" height="16" rx="3" fill="#e9ecef"/>
    <path d="M17 25h6v9a3 3 0 0 1-6 0z" fill="#ff7b00"/>`,
  'Guaraná Chute Certo': `
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#1b7f3b"/>
    <path d="M32 22c-1-7 4-12 12-12 0 7-5 12-12 12z" fill="#8bd450"/>
    <circle cx="32" cy="37" r="17" fill="#d00000"/>
    <path d="M19 34c5-6 21-6 26 0-2 10-8 15-13 15s-11-5-13-15z" fill="#fff"/>
    <circle cx="32" cy="38.5" r="7.5" fill="#1a1a1a"/><circle cx="29.5" cy="36" r="2.2" fill="#fff"/>`,
  'Pneus Carecaço': `
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#ffbe0b"/>
    <circle cx="32" cy="32" r="22" fill="#212529"/>
    <circle cx="32" cy="32" r="13" fill="#dee2e6"/>
    <circle cx="32" cy="32" r="4" fill="#212529"/>
    <path d="M32 21.5v6M32 36.5v6M21.5 32h6M36.5 32h6" stroke="#212529" stroke-width="3" stroke-linecap="round"/>
    <path d="M16.5 24.5a17.5 17.5 0 0 1 9-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  'Construtora Cimento Forte': `
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#495057"/>
    <g fill="#f4a261"><rect x="11" y="38" width="20" height="10" rx="1.5"/><rect x="33" y="38" width="20" height="10" rx="1.5"/><rect x="22" y="26" width="20" height="10" rx="1.5"/></g>
    <path d="M20 22a12 9 0 0 1 24 0z" fill="#ffd60a"/><rect x="17" y="20.5" width="30" height="3.5" rx="1.7" fill="#ffd60a"/>`,
  'Churrascaria Boi na Linha': `
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#7f1d1d"/>
    <path d="M13 14c-1 9 4 13 11 13h16c7 0 12-4 11-13-3 5-7 6-12 6H25c-5 0-9-1-12-6z" fill="#fff3e0"/>
    <path d="M22 24h20l-2 17c-1 6-4 9-8 9s-7-3-8-9z" fill="#fff3e0"/>
    <path d="M26 42c2-3 10-3 12 0-1 5-3 7-6 7s-5-2-6-7z" fill="#e76f51"/>
    <circle cx="27.5" cy="33" r="2.2" fill="#2b0d0d"/><circle cx="36.5" cy="33" r="2.2" fill="#2b0d0d"/>
    <circle cx="30" cy="44" r="1.3" fill="#2b0d0d"/><circle cx="34" cy="44" r="1.3" fill="#2b0d0d"/>`,
  'Energético Vira-Lata': `
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#3a0ca3"/>
    <path d="M17 13l10 7h10l10-7 1 19c0 12-7 19-16 19s-16-7-16-19z" fill="#c8f31d"/>
    <path d="M35 21l-11 14h7l-3 12 12-15h-7z" fill="#3a0ca3"/>`,
  'Cervejaria Caneco Cheio': `
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#0f4c81"/>
    <path d="M42 28h6a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-6" fill="none" stroke="#fff" stroke-width="4.2"/>
    <path d="M16 24h27v24a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill="#ffb703"/>
    <path d="M23 31v14M29.5 31v14M36 31v14" stroke="#e08e00" stroke-width="3" stroke-linecap="round"/>
    <path d="M14 23c-2-6 4-9 7-7 2-5 10-5 12-1 5-3 12 1 11 7 0 4-4 5-7 4-3 3-7 3-9 0-3 3-7 2-8-1-3 1-5 0-6-2z" fill="#fff"/>`
};

export const SPONSOR_BRANDS = Object.keys(LOGOS);

export function renderSponsorLogo(name, size = 44) {
  return `<svg class="sponsor-logo" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="Logo: ${escapeHtml(name)}">${LOGOS[name] || ''}</svg>`;
}
