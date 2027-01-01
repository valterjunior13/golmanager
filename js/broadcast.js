/* ==========================================================================
   AS CINCO TVs (Sprint 14.5 — v1.14.0; cinco TVs na v1.15.1; livres para todos na v1.42.0)
   A TV é uma preferência do jogador (`tvLevel`, em js/prefs.js). Sem DOM; o desenho fica em js/match-canvas.js.
   ========================================================================== */

/** A tela larga, com que todo mundo começa. */
export const MODERN_TV_LEVEL = 3;
export const SUPER_LEVEL = 4;

export const BROADCAST_LEVELS = [
  { name: 'TV preto e branco', iconKey: 'crt', isSquare: true, isGray: true, hasNoise: true, desc: 'Tela quadrada, sem cor e com muito chuvisco.' },
  { name: 'TV em cores com chuvisco', iconKey: 'crt', isSquare: true, hasNoise: true, desc: 'As cores chegaram. A antena continua ruim.' },
  { name: 'TV de tubo', iconKey: 'crt', isSquare: true, hasTube: true, desc: 'Imagem firme na tela quadrada, com as linhas e a curva do tubo.' },
  { name: 'TV widescreen', iconKey: 'tv', desc: 'Tela larga: mostra mais do campo, em imagem limpa.' },
  { name: 'Super Transmissão', iconKey: 'live', desc: 'Imagem em alta, replay automático dos gols, placar e números na tela e luz do time que marca em volta da TV.' }
];
