/* ==========================================================================
   MAPA DO BRASIL EM PIXEL-ART (27 UNIDADES DA FEDERAÇÃO, SVG NATIVO, ZERO DOM)
   Sprint 12.1 (v1.5.0). Grade de 89 x 92 células, uma forma por estado.
   Adaptado de MapSVG / @svg-maps/brazil (https://mapsvg.com/maps/brazil),
   licença CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
   Mudança em relação ao original: contornos convertidos para grade de pixels.
   ========================================================================== */

import { escapeHtml } from './icons.js';

const MAP_WIDTH = 89;
const MAP_HEIGHT = 92;

export const BRAZIL_STATES = Object.freeze({
  AC: { name: 'Acre', region: 'Norte', label: [7.5, 32.5], path: 'M0 28h2v1h-2zM1 29h5v1h-5zM1 30h8v1h-8zM2 31h9v1h-9zM2 32h11v1h-11zM4 33h11v1h-11zM7 34h9v1h-9zM7 35h7v1h-7zM8 36h1v1h-1zM11 36h2v1h-2z' },
  AL: { name: 'Alagoas', region: 'Nordeste', path: 'M80 32h3v1h-3zM84 32h3v1h-3zM82 33h4v1h-4zM83 34h2v1h-2z' },
  AM: { name: 'Amazonas', region: 'Norte', label: [20.5, 21.5], path: 'M14 7h1v1h-1zM22 7h3v1h-3zM9 8h7v1h-7zM21 8h4v1h-4zM10 9h7v1h-7zM20 9h6v1h-6zM9 10h17v1h-17zM9 11h17v1h-17zM31 11h3v1h-3zM9 12h17v1h-17zM31 12h3v1h-3zM10 13h16v1h-16zM28 13h7v1h-7zM10 14h17v1h-17zM28 14h8v1h-8zM10 15h27v1h-27zM10 16h29v1h-29zM10 17h29v1h-29zM10 18h29v1h-29zM9 19h29v1h-29zM9 20h29v1h-29zM6 21h31v1h-31zM4 22h33v1h-33zM2 23h35v1h-35zM2 24h34v1h-34zM2 25h34v1h-34zM1 26h34v1h-34zM0 27h35v1h-35zM2 28h34v1h-34zM6 29h29v1h-29zM9 30h14v1h-14zM26 30h9v1h-9zM11 31h11v1h-11zM13 32h7v1h-7zM15 33h2v1h-2z' },
  AP: { name: 'Amapá', region: 'Norte', label: [49.5, 8.5], path: 'M50 2h1v1h-1zM49 3h3v1h-3zM49 4h3v1h-3zM48 5h4v1h-4zM43 6h1v1h-1zM48 6h4v1h-4zM43 7h10v1h-10zM45 8h9v1h-9zM46 9h8v1h-8zM47 10h6v1h-6zM47 11h5v1h-5zM48 12h3v1h-3zM48 13h2v1h-2z' },
  BA: { name: 'Bahia', region: 'Nordeste', label: [72.5, 39.5], path: 'M73 31h1v1h-1zM77 31h2v1h-2zM72 32h8v1h-8zM68 33h13v1h-13zM68 34h13v1h-13zM63 35h1v1h-1zM67 35h14v1h-14zM62 36h18v1h-18zM62 37h19v1h-19zM62 38h20v1h-20zM62 39h19v1h-19zM62 40h18v1h-18zM62 41h17v1h-17zM62 42h17v1h-17zM62 43h17v1h-17zM63 44h2v1h-2zM68 44h11v1h-11zM63 45h1v1h-1zM70 45h9v1h-9zM73 46h6v1h-6zM76 47h3v1h-3zM76 48h3v1h-3zM76 49h2v1h-2zM75 50h3v1h-3zM75 51h3v1h-3zM76 52h2v1h-2z' },
  CE: { name: 'Ceará', region: 'Nordeste', label: [77.5, 23.5], path: 'M73 18h4v1h-4zM73 19h6v1h-6zM73 20h7v1h-7zM74 21h7v1h-7zM74 22h8v1h-8zM74 23h7v1h-7zM74 24h7v1h-7zM74 25h6v1h-6zM75 26h4v1h-4zM75 27h4v1h-4zM77 28h2v1h-2z' },
  DF: { name: 'Distrito Federal', region: 'Centro-Oeste', path: 'M58 47h2v1h-2z' },
  ES: { name: 'Espírito Santo', region: 'Sudeste', path: 'M75 52h1v1h-1zM74 53h3v1h-3zM74 54h3v1h-3zM74 55h3v1h-3zM74 56h3v1h-3zM73 57h3v1h-3zM72 58h3v1h-3zM72 59h3v1h-3z' },
  GO: { name: 'Goiás', region: 'Centro-Oeste', label: [54.5, 48.5], path: 'M52 41h6v1h-6zM59 41h3v1h-3zM52 42h10v1h-10zM52 43h10v1h-10zM52 44h11v1h-11zM51 45h10v1h-10zM50 46h11v1h-11zM49 47h9v1h-9zM60 47h1v1h-1zM48 48h12v1h-12zM48 49h12v1h-12zM47 50h13v1h-13zM47 51h13v1h-13zM47 52h13v1h-13zM47 53h9v1h-9zM58 53h1v1h-1zM49 54h4v1h-4zM51 55h1v1h-1z' },
  MA: { name: 'Maranhão', region: 'Nordeste', label: [64.5, 23.5], path: 'M63 14h1v1h-1zM62 15h4v1h-4zM62 16h4v1h-4zM62 17h8v1h-8zM61 18h11v1h-11zM61 19h10v1h-10zM60 20h10v1h-10zM59 21h11v1h-11zM58 22h12v1h-12zM58 23h12v1h-12zM59 24h10v1h-10zM60 25h10v1h-10zM59 26h11v1h-11zM59 27h8v1h-8zM60 28h5v1h-5zM60 29h4v1h-4zM61 30h2v1h-2zM61 31h2v1h-2zM61 32h2v1h-2zM61 33h2v1h-2zM62 34h1v1h-1z' },
  MG: { name: 'Minas Gerais', region: 'Sudeste', label: [65.5, 53.5], path: 'M65 44h3v1h-3zM61 45h2v1h-2zM64 45h6v1h-6zM61 46h12v1h-12zM61 47h15v1h-15zM60 48h16v1h-16zM60 49h16v1h-16zM60 50h15v1h-15zM60 51h15v1h-15zM60 52h15v1h-15zM56 53h2v1h-2zM59 53h15v1h-15zM53 54h21v1h-21zM52 55h22v1h-22zM52 56h22v1h-22zM55 57h3v1h-3zM60 57h13v1h-13zM60 58h12v1h-12zM60 59h12v1h-12zM61 60h10v1h-10zM61 61h10v1h-10zM61 62h6v1h-6zM62 63h2v1h-2z' },
  MS: { name: 'Mato Grosso do Sul', region: 'Centro-Oeste', label: [43.5, 58.5], path: 'M38 51h4v1h-4zM43 51h1v1h-1zM37 52h8v1h-8zM37 53h10v1h-10zM36 54h13v1h-13zM36 55h15v1h-15zM36 56h16v1h-16zM36 57h16v1h-16zM36 58h15v1h-15zM36 59h14v1h-14zM36 60h14v1h-14zM36 61h13v1h-13zM37 62h11v1h-11zM41 63h6v1h-6zM41 64h5v1h-5zM41 65h4v1h-4zM42 66h3v1h-3z' },
  MT: { name: 'Mato Grosso', region: 'Centro-Oeste', label: [40.5, 41.5], path: 'M35 29h1v1h-1zM35 30h2v1h-2zM28 31h9v1h-9zM28 32h10v1h-10zM28 33h20v1h-20zM28 34h25v1h-25zM28 35h25v1h-25zM30 36h22v1h-22zM31 37h21v1h-21zM31 38h21v1h-21zM32 39h20v1h-20zM31 40h22v1h-22zM31 41h21v1h-21zM30 42h22v1h-22zM30 43h22v1h-22zM31 44h21v1h-21zM31 45h20v1h-20zM31 46h19v1h-19zM31 47h18v1h-18zM31 48h17v1h-17zM35 49h13v1h-13zM35 50h12v1h-12zM36 51h2v1h-2zM42 51h1v1h-1zM44 51h3v1h-3zM45 52h2v1h-2z' },
  PA: { name: 'Pará', region: 'Norte', label: [46.5, 20.5], path: 'M40 6h3v1h-3zM37 7h6v1h-6zM35 8h10v1h-10zM34 9h12v1h-12zM34 10h13v1h-13zM53 10h1v1h-1zM34 11h13v1h-13zM52 11h3v1h-3zM34 12h14v1h-14zM51 12h6v1h-6zM35 13h13v1h-13zM50 13h7v1h-7zM58 13h3v1h-3zM36 14h27v1h-27zM37 15h25v1h-25zM39 16h23v1h-23zM39 17h23v1h-23zM39 18h22v1h-22zM38 19h23v1h-23zM38 20h22v1h-22zM37 21h22v1h-22zM37 22h21v1h-21zM37 23h20v1h-20zM36 24h22v1h-22zM36 25h22v1h-22zM35 26h22v1h-22zM35 27h21v1h-21zM36 28h19v1h-19zM36 29h20v1h-20zM37 30h18v1h-18zM37 31h18v1h-18zM38 32h16v1h-16zM48 33h5v1h-5z' },
  PB: { name: 'Paraíba', region: 'Nordeste', path: 'M79 26h3v1h-3zM84 26h4v1h-4zM79 27h9v1h-9zM79 28h3v1h-3zM83 28h4v1h-4zM82 29h2v1h-2z' },
  PE: { name: 'Pernambuco', region: 'Nordeste', path: 'M75 28h2v1h-2zM82 28h1v1h-1zM87 28h1v1h-1zM75 29h7v1h-7zM84 29h4v1h-4zM74 30h14v1h-14zM74 31h3v1h-3zM79 31h8v1h-8zM83 32h1v1h-1z' },
  PI: { name: 'Piauí', region: 'Nordeste', label: [69.5, 28.5], path: 'M72 18h1v1h-1zM71 19h2v1h-2zM70 20h3v1h-3zM70 21h4v1h-4zM70 22h4v1h-4zM70 23h4v1h-4zM69 24h5v1h-5zM70 25h4v1h-4zM70 26h5v1h-5zM67 27h8v1h-8zM65 28h10v1h-10zM64 29h11v1h-11zM63 30h11v1h-11zM63 31h10v1h-10zM63 32h9v1h-9zM63 33h5v1h-5zM63 34h5v1h-5zM64 35h3v1h-3z' },
  PR: { name: 'Paraná', region: 'Sul', label: [50.5, 68.5], path: 'M47 63h3v1h-3zM46 64h8v1h-8zM45 65h10v1h-10zM45 66h10v1h-10zM44 67h11v1h-11zM44 68h12v1h-12zM44 69h14v1h-14zM44 70h14v1h-14zM45 71h12v1h-12zM46 72h5v1h-5z' },
  RJ: { name: 'Rio de Janeiro', region: 'Sudeste', path: 'M71 60h3v1h-3zM71 61h3v1h-3zM67 62h6v1h-6zM66 63h6v1h-6zM66 64h3v1h-3z' },
  RN: { name: 'Rio Grande do Norte', region: 'Nordeste', path: 'M82 22h1v1h-1zM81 23h6v1h-6zM81 24h6v1h-6zM80 25h7v1h-7zM82 26h2v1h-2z' },
  RO: { name: 'Rondônia', region: 'Norte', label: [24.5, 36.5], path: 'M23 30h3v1h-3zM22 31h6v1h-6zM20 32h8v1h-8zM17 33h11v1h-11zM19 34h9v1h-9zM19 35h9v1h-9zM19 36h11v1h-11zM19 37h12v1h-12zM20 38h11v1h-11zM21 39h11v1h-11zM24 40h7v1h-7zM26 41h5v1h-5zM29 42h1v1h-1z' },
  RR: { name: 'Roraima', region: 'Norte', label: [28.5, 6.5], path: 'M30 0h1v1h-1zM29 1h3v1h-3zM21 2h1v1h-1zM26 2h6v1h-6zM22 3h10v1h-10zM22 4h10v1h-10zM22 5h10v1h-10zM23 6h9v1h-9zM25 7h7v1h-7zM25 8h8v1h-8zM26 9h8v1h-8zM26 10h8v1h-8zM26 11h5v1h-5zM26 12h5v1h-5zM26 13h2v1h-2zM27 14h1v1h-1z' },
  RS: { name: 'Rio Grande do Sul', region: 'Sul', label: [46.5, 81.5], path: 'M43 75h7v1h-7zM42 76h10v1h-10zM41 77h11v1h-11zM40 78h14v1h-14zM39 79h15v1h-15zM38 80h16v1h-16zM38 81h16v1h-16zM37 82h1v1h-1zM39 82h14v1h-14zM40 83h11v1h-11zM52 83h1v1h-1zM40 84h1v1h-1zM42 84h10v1h-10zM43 85h7v1h-7zM44 86h5v1h-5zM45 87h4v1h-4zM46 88h3v1h-3zM46 89h2v1h-2zM46 90h2v1h-2zM46 91h1v1h-1z' },
  SC: { name: 'Santa Catarina', region: 'Sul', label: [52.5, 74.5], path: 'M45 72h1v1h-1zM51 72h6v1h-6zM45 73h12v1h-12zM45 74h12v1h-12zM50 75h7v1h-7zM52 76h5v1h-5zM52 77h5v1h-5zM54 78h2v1h-2zM54 79h1v1h-1z' },
  SE: { name: 'Sergipe', region: 'Nordeste', path: 'M81 33h1v1h-1zM81 34h2v1h-2zM81 35h3v1h-3zM80 36h3v1h-3zM81 37h1v1h-1z' },
  SP: { name: 'São Paulo', region: 'Sudeste', label: [56.5, 62.5], path: 'M52 57h3v1h-3zM58 57h2v1h-2zM51 58h9v1h-9zM50 59h10v1h-10zM50 60h11v1h-11zM49 61h12v1h-12zM48 62h13v1h-13zM50 63h12v1h-12zM64 63h2v1h-2zM54 64h12v1h-12zM55 65h11v1h-11zM55 66h8v1h-8zM55 67h6v1h-6zM56 68h4v1h-4zM58 69h1v1h-1z' },
  TO: { name: 'Tocantins', region: 'Norte', label: [57.5, 34.5], path: 'M57 23h1v1h-1zM58 24h1v1h-1zM58 25h2v1h-2zM57 26h2v1h-2zM56 27h3v1h-3zM55 28h5v1h-5zM56 29h4v1h-4zM55 30h6v1h-6zM55 31h6v1h-6zM54 32h7v1h-7zM53 33h8v1h-8zM53 34h9v1h-9zM53 35h10v1h-10zM52 36h10v1h-10zM52 37h10v1h-10zM52 38h10v1h-10zM52 39h10v1h-10zM53 40h9v1h-9zM58 41h1v1h-1z' }
});

// UF no fim do campo cidade
const CITY_UF_PATTERN = /[/\-–,(]\s*([a-z]{2})\s*\)?\s*$/i;

const STATE_BORDERS_PATH = 'M0 28h1M1 28h1M2 28v1M2 29h1M3 29h1M6 29v1M6 30h1M7 30h1M9 30v1M9 31h1M11 31v1M11 32h1M13 32v1M13 33h1M14 33h1M15 33v1M15 34h1M17 33v1M80 32h1M81 32h1M84 32h1M85 32h1M86 32h1M80 33h1M81 33h1M83 32v1M84 32v1M83 33h1M81 33v1M82 33v1M82 34h1M83 34v1M83 35h1M43 8h1M44 8h1M45 8v1M45 9h1M46 10h1M53 10h1M47 10v1M53 10v1M52 11h1M47 11v1M47 12h1M52 11v1M51 12h1M48 12v1M51 12v1M50 13h1M48 13v1M48 14h1M50 13v1M49 14h1M23 7h1M24 7h1M25 7v1M25 8v1M25 9h1M26 9v1M26 10v1M26 11v1M31 11v1M34 11v1M26 12v1M28 13h1M31 12v1M30 13h1M34 12v1M34 13h1M26 13v1M26 14h1M28 13v1M35 13v1M27 14v1M28 14v1M27 15h1M36 14v1M36 15h1M37 15v1M37 16h1M39 16v1M39 17v1M39 18v1M38 19h1M38 19v1M38 20v1M37 21h1M37 21v1M37 22v1M37 23v1M36 24h1M36 24v1M36 25v1M35 26h1M35 26v1M35 27v1M35 28h1M4 29h1M5 29h1M36 28v1M35 29h1M8 30h1M23 30h1M24 30h1M25 30h1M35 29v1M36 29v1M10 31h1M23 30v1M22 31h1M26 30v1M26 31h1M27 31h1M28 31h1M29 31h1M30 31h1M31 31h1M32 31h1M33 31h1M35 30v1M34 31h1M12 32h1M20 32h1M22 31v1M21 32h1M28 31v1M17 33h1M18 33h1M20 32v1M19 33h1M77 31h1M73 31v1M72 32h1M74 31v1M74 32h1M77 31v1M76 32h1M79 31v1M79 32h1M68 33h1M69 33h1M70 33h1M72 32v1M71 33h1M80 32v1M68 33v1M63 35h1M68 34v1M67 35h1M81 34v1M63 35v1M62 36h1M64 35v1M64 36h1M65 36h1M67 35v1M66 36h1M81 35v1M80 36h1M62 36v1M80 36v1M80 37h1M62 37v1M81 37v1M81 38h1M62 44h1M65 44h1M66 44h1M67 44h1M63 44v1M62 45h1M65 44v1M64 45h1M68 44v1M68 45h1M69 45h1M63 45v1M64 45v1M63 46h1M70 45v1M70 46h1M71 46h1M72 46h1M73 46v1M73 47h1M74 47h1M75 47h1M76 47v1M76 48v1M76 49v1M75 50h1M75 50v1M75 51v1M75 52h1M76 52v1M76 53h1M73 21h1M74 21v1M74 22v1M82 22v1M81 23h1M74 23v1M81 23v1M81 24v1M80 25h1M74 26h1M80 25v1M79 26h1M80 26h1M75 26v1M79 26v1M75 27v1M75 28h1M76 28h1M79 27v1M77 28v1M77 29h1M79 28v1M78 29h1M79 29h1M58 47h1M59 47h1M58 47v1M58 48h1M60 47v1M59 48h1M75 52v1M74 53h1M74 53v1M74 54v1M74 56v1M73 57h1M73 57v1M72 58h1M72 60h1M73 60h1M53 40v1M52 41h1M53 41h1M54 41h1M55 41h1M56 41h1M62 40v1M61 41h1M58 41v1M59 41v1M58 42h1M62 41v1M52 42v1M62 42v1M52 43v1M62 43v1M52 44v1M51 45h1M61 45h1M51 45v1M50 46h1M61 45v1M50 46v1M49 47h1M61 46v1M49 47v1M48 48h1M61 47v1M60 48h1M48 48v1M60 48v1M48 49v1M47 50h1M60 49v1M47 50v1M60 50v1M47 51v1M60 51v1M47 52v1M46 53h1M56 53h1M57 53h1M60 52v1M59 53h1M47 53v1M47 54h1M48 54h1M53 54h1M54 54h1M56 53v1M55 54h1M58 53v1M59 53v1M58 54h1M49 54v1M49 55h1M50 55h1M53 54v1M52 55h1M51 55v1M52 55v1M51 56h1M52 56v1M63 14v1M62 15h1M62 16v1M62 17v1M61 18h1M72 18v1M71 19h1M73 18v1M61 19v1M60 20h1M71 19v1M70 20h1M60 20v1M59 21h1M70 20v1M70 21v1M58 22v1M57 23h1M70 22v1M57 23v1M58 23v1M57 24h1M58 24h1M70 23v1M69 24h1M59 25h1M69 24v1M69 25h1M60 25v1M59 26h1M70 25v1M67 27h1M68 27h1M70 26v1M69 27h1M59 27v1M59 28h1M65 28h1M67 27v1M66 28h1M60 28v1M65 28v1M64 29h1M60 29v1M60 30h1M64 29v1M63 30h1M61 30v1M63 30v1M61 31v1M63 31v1M61 32v1M63 32v1M61 34h1M63 33v1M62 34v1M63 34v1M62 35h1M36 30h1M37 30v1M37 31v1M37 32h1M28 32v1M38 32v1M38 33h1M39 33h1M28 33v1M48 33v1M48 34h1M49 34h1M50 34h1M51 34h1M53 33v1M52 34h1M28 34v1M53 34v1M28 35v1M28 36h1M29 36h1M53 35v1M52 36h1M30 36v1M30 37h1M52 36v1M52 37v1M31 39h1M52 38v1M32 39v1M31 40h1M52 39v1M52 40h1M31 40v1M31 41v1M30 42h1M52 41v1M30 42v1M38 51h1M39 51h1M40 51h1M41 51h1M43 51h1M38 51v1M37 52h1M42 51v1M43 51v1M42 52h1M44 51v1M44 52h1M45 52v1M45 53h1M52 57v1M51 58h1M51 58v1M50 59h1M50 59v1M50 60v1M49 61h1M49 61v1M48 62h1M48 62v1M47 63h1M48 63h1M47 63v1M46 64h1M46 64v1M45 65h1M45 65v1M45 66v1M44 67h1M74 55v1M52 57h1M53 57h1M54 57h1M58 57h1M59 57h1M55 57v1M55 58h1M56 58h1M58 57v1M57 58h1M60 57v1M60 58v1M72 58v1M60 60h1M72 59v1M71 60h1M61 60v1M71 60v1M67 62h1M68 62h1M69 62h1M71 61v1M70 62h1M61 63h1M64 63h1M65 63h1M67 62v1M66 63h1M62 63v1M62 64h1M64 63v1M63 64h1M66 63v1M43 6v1M43 7v1M34 9v1M46 9v1M34 10v1M33 11h1M35 14h1M38 16h1M62 15v1M61 18v1M59 21v1M58 22h1M58 24v1M58 25v1M57 26h1M57 26v1M56 27h1M56 27v1M55 28h1M55 28v1M55 29h1M56 29v1M55 30h1M55 30v1M55 31v1M54 32h1M40 33h1M41 33h1M42 33h1M43 33h1M44 33h1M45 33h1M46 33h1M47 33h1M54 32v1M53 33h1M81 26h1M84 26h1M82 26v1M82 27h1M84 26v1M83 27h1M82 28h1M87 28h1M80 29h1M82 28v1M81 29h1M83 28v1M82 29h1M84 29h1M85 29h1M87 28v1M86 29h1M82 30h1M84 29v1M83 30h1M50 63v1M50 64h1M51 64h1M54 64v1M54 65h1M55 65v1M55 66v1M55 67v1M55 68h1M56 68v1M56 69h1M57 69h1M58 69v1M45 72h1M51 72h1M52 72h1M53 72h1M54 72h1M55 72h1M56 72h1M46 72v1M46 73h1M47 73h1M48 73h1M49 73h1M51 72v1M50 73h1M75 28v1M75 29v1M74 30h1M82 29v1M74 30v1M73 31h1M78 31h1M75 32h1M82 32h1M73 19v1M73 20v1M74 24v1M74 25v1M66 64v1M85 26h1M86 26h1M45 75h1M46 75h1M47 75h1M48 75h1M50 75v1M50 76h1M52 76v1M52 77v1M52 78h1M53 78h1M54 78v1M54 79v1M31 37v1M31 38v1M31 11h1M32 11h1M29 13h1M49 75h1M51 76h1M60 59v1M61 61v1M49 63h1M61 62v1M52 64h1M53 64h1M59 24v1M59 26v1M61 33v1M62 38v1M62 39v1M57 41h1M59 41h1M60 41h1';

/**
 * UF do clube, lida do fim do campo cidade ("Santos/SP", "Santos - SP", "Santos (SP)").
 * A cidade é texto livre na Oficina: devolve null quando não há uma UF válida.
 */
export function getClubUf(club) {
  const match = CITY_UF_PATTERN.exec(String(club?.city || ''));
  const uf = match ? match[1].toUpperCase() : '';
  return Object.hasOwn(BRAZIL_STATES, uf) ? uf : null;
}

/** Mapa com todos os estados em amarelo e, se houver, a UF informada em vermelho. */
export function renderStateHighlightMap(uf) {
  const label = uf ? `Mapa do Brasil com destaque para ${BRAZIL_STATES[uf].name}` : 'Mapa do Brasil';
  const states = Object.entries(BRAZIL_STATES)
    .map(([key, st]) => `<path class="br-map-state${key === uf ? ' is-active' : ''}" d="${st.path}" />`)
    .join('');
  return `
    <svg class="br-map" viewBox="-1 -1 ${MAP_WIDTH + 2} ${MAP_HEIGHT + 2}" role="img" aria-label="${escapeHtml(label)}" shape-rendering="crispEdges">
      ${states}
      <path class="br-map-borders" d="${STATE_BORDERS_PATH}" />
    </svg>`;
}

/**
 * Quantidade de clubes por estado, região e cidade, da maior para a menor.
 * Cada item: { name, clubs } (estados também trazem `uf`). `unknown` são os clubes sem UF válida.
 */
export function getClubGeography(clubs) {
  const states = new Map(Object.keys(BRAZIL_STATES).map(uf => [uf, []]));
  const regions = new Map(Object.values(BRAZIL_STATES).map(st => [st.region, []]));
  const cities = new Map();
  const unknown = [];

  clubs.forEach(club => {
    const uf = getClubUf(club);
    if (!uf) {
      unknown.push(club);
      return;
    }
    states.get(uf).push(club);
    regions.get(BRAZIL_STATES[uf].region).push(club);
    const city = club.city.replace(CITY_UF_PATTERN, '').trim();
    if (!city) return;
    const key = `${city.toLocaleLowerCase('pt-BR')}/${uf}`;
    if (!cities.has(key)) cities.set(key, { name: `${city}/${uf}`, clubs: [] });
    cities.get(key).clubs.push(club);
  });

  const bySize = (a, b) => b.clubs.length - a.clubs.length || a.name.localeCompare(b.name, 'pt-BR');
  return {
    states: [...states].map(([uf, list]) => ({ uf, name: BRAZIL_STATES[uf].name, clubs: list })).sort(bySize),
    regions: [...regions].map(([name, list]) => ({ name, clubs: list })).sort(bySize),
    cities: [...cities.values()].sort(bySize),
    unknown
  };
}

/** Faixas de cor do mapa de calor, da maior para a menor. */
export const HEAT_LEVELS = [
  { min: 8, label: '8 ou mais', level: 5 },
  { min: 6, label: '6–7', level: 4 },
  { min: 4, label: '4–5', level: 3 },
  { min: 2, label: '2–3', level: 2 },
  { min: 1, label: '1', level: 1 },
  { min: 0, label: 'Nenhum', level: 0 }
];

/**
 * Mapa de calor. `states` vem de getClubGeography; `getTip(state)` devolve o texto da dica,
 * já escapado para atributo. Estado pequeno não recebe número: ele aparece só na dica.
 */
export function renderClubHeatMap(states, getTip) {
  const levelOf = count => HEAT_LEVELS.find(h => count >= h.min).level;
  const shapes = states.map(st =>
    `<path class="br-heat-${levelOf(st.clubs.length)} svg-tip-target" data-uf="${st.uf}" data-tip="${getTip(st)}" d="${BRAZIL_STATES[st.uf].path}" />`
  ).join('');
  const labels = states.filter(st => BRAZIL_STATES[st.uf].label && st.clubs.length > 0).map(st => {
    const [x, y] = BRAZIL_STATES[st.uf].label;
    return `<text class="br-heat-label br-heat-label-${levelOf(st.clubs.length)}" x="${x}" y="${y + 1.2}">${st.clubs.length}</text>`;
  }).join('');
  return `
    <svg class="br-map br-map--heat" viewBox="-1 -1 ${MAP_WIDTH + 2} ${MAP_HEIGHT + 2}" role="img" aria-label="Mapa do Brasil com a quantidade de clubes por estado" shape-rendering="crispEdges">
      ${shapes}
      <path class="br-map-borders" d="${STATE_BORDERS_PATH}" />
      ${labels}
    </svg>`;
}
