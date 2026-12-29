/* ==========================================================================
   VISOR PIXEL-ART: CABINE DO PRÉ-JOGO DE CADA EMISSORA (separada de js/match-canvas.js na Sprint 16.1 — v1.21.0)
   ========================================================================== */

import {
  camera, cleanAscii, drawBigCrest, drawBigShirt, drawOverlay, isSquareView, LOGICAL_H, LOGICAL_W, pxRect,
  pxText
} from './visor-draw.js';

export function drawPreMatchScene(ctx, tick, kits, caption) {
  const style = caption?.style || 'classico';
  camera.focusX = style === 'radio' ? 106 : 94;

  if (style === 'debochado') {
    // JoséTV: Estúdio/Live moderno roxo-escuro com chat colorido rolando à direita
    pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#140c29');
    pxRect(ctx, 0, 0, LOGICAL_W, 18, '#2e1065');
    pxRect(ctx, 0, 18, LOGICAL_W, 2, '#a855f7');

    // Badge AO VIVO
    if ((tick >> 3) % 2 === 0) {
      pxRect(ctx, 8, 5, 36, 9, '#dc2626');
      pxText(ctx, 'LIVE', 26, 9.5, '#ffffff', 7, 'center', false);
    }
    drawOverlay(ctx, 100, isSquareView() ? 118 : 128, 0, () => pxText(ctx, cleanAscii(caption?.channelName || 'JOSETV AO VIVO'), 136, 9.5, '#facc15', 8, 'center'));

    // Parede gamer LED
    pxRect(ctx, 10, 26, 152, 62, '#1e1b4b');
    pxRect(ctx, 10, 26, 152, 2, '#38bdf8');
    // Telão com o escudo dos dois clubes
    pxRect(ctx, 14, 31, 88, 53, '#090f1d');
    pxRect(ctx, 16, 33, 84, 49, '#2e1065');
    drawBigCrest(ctx, 36, 35, kits.home);
    drawBigCrest(ctx, 80, 35, kits.away);
    pxText(ctx, 'X', 58, 53, '#facc15', 9, 'center');
    pxText(ctx, kits.home.abbr, 36, 76, '#ffffff', 7.5, 'center', false);
    pxText(ctx, kits.away.abbr, 80, 76, '#ffffff', 7.5, 'center', false);
    // Apresentador com headset e boné
    const mouth = (tick >> 2) % 2 === 0 ? 2 : 1;
    pxRect(ctx, 110, 52, 34, 36, '#0f172a');
    pxRect(ctx, 112, 54, 30, 34, '#3b82f6');
    pxRect(ctx, 118, 34, 18, 18, '#f4c29f');
    pxRect(ctx, 116, 30, 22, 6, '#dc2626'); // Boné
    pxRect(ctx, 134, 34, 8, 2, '#dc2626');
    pxRect(ctx, 116, 38, 3, 9, '#0f172a'); // Fone
    pxRect(ctx, 135, 38, 3, 9, '#0f172a');
    pxRect(ctx, 122, 40, 2, 2, '#0f172a');
    pxRect(ctx, 130, 40, 2, 2, '#0f172a');
    pxRect(ctx, 124, 46, 6, mouth, '#7f1d1d');
    // Microfone condensador
    pxRect(ctx, 148, 64, 6, 12, '#334155');
    pxRect(ctx, 150, 76, 2, 12, '#94a3b8');

    // Painel de Chat da Live à direita
    pxRect(ctx, 168, 26, 80, 62, '#090d1a');
    pxRect(ctx, 168, 26, 80, 10, '#312e81');
    pxText(ctx, 'CHAT AO VIVO', 208, 31, '#e0e7ff', 6.5, 'center', false);
    const chatCols = ['#38bdf8', '#4ade80', '#facc15', '#f472b6', '#fb923c'];
    for (let i = 0; i < 6; i++) {
      const cy = 40 + ((i * 8 + (tick >> 2)) % 46);
      pxRect(ctx, 172, cy, 14, 3, chatCols[i % chatCols.length]);
      pxRect(ctx, 189, cy, 40 + ((i * 11) % 16), 3, '#cbd5e1');
    }
  } else if (style === 'radio') {
    // Transatlântica 100,3: Cabine de rádio vintage com dial e VU Meter pulsando
    pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#1c1208');
    pxRect(ctx, 0, 0, LOGICAL_W, 18, '#78350f');
    pxRect(ctx, 0, 18, LOGICAL_W, 2, '#facc15');
    drawOverlay(ctx, 160, 128, 0, () => pxText(ctx, 'TRANSATLANTICA 100,3 FM', 128, 9.5, '#fef08a', 8, 'center'));

    // Janela da cabine para o estádio
    pxRect(ctx, 12, 24, 232, 26, '#0f172a');
    pxRect(ctx, 14, 42, 228, 8, '#15803d');
    // Locutor empolgado + microfone de mesa
    const talk = (tick >> 1) % 2 === 0 ? 3 : 1;
    pxRect(ctx, 26, 54, 34, 34, '#334155');
    pxRect(ctx, 34, 36, 18, 18, '#f4c29f');
    pxRect(ctx, 32, 34, 22, 5, '#475569'); // Fone de cabine
    pxRect(ctx, 32, 39, 3, 8, '#0f172a');
    pxRect(ctx, 51, 39, 3, 8, '#0f172a');
    pxRect(ctx, 38, 42, 2, 2, '#0f172a');
    pxRect(ctx, 45, 42, 2, 2, '#0f172a');
    pxRect(ctx, 39, 48, 7, talk, '#991b1b');
    // Microfone espuma vermelha
    pxRect(ctx, 64, 58, 8, 11, '#dc2626');
    pxRect(ctx, 67, 69, 2, 19, '#cbd5e1');

    // Painel do Dial + VU Meter pulsando
    pxRect(ctx, 88, 54, 154, 34, '#090d16');
    pxRect(ctx, 90, 56, 150, 12, '#1e293b');
    pxText(ctx, 'FM 88  94  [100.3]  104  108', 165, 62, '#facc15', 6.5, 'center', false);
    for (let b = 0; b < 14; b++) {
      const h = 3 + Math.abs(Math.round(Math.sin(tick * 0.45 + b * 0.8) * 11));
      const col = h > 11 ? '#ef4444' : h > 7 ? '#facc15' : '#22c55e';
      pxRect(ctx, 94 + b * 10, 85 - h, 7, h, col);
    }
  } else {
    // Rede Blob: Bancada de TV aberta clássica azul/prata anos 90
    pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#0c1c3a');
    for (let y = 20; y < 90; y += 6) {
      pxRect(ctx, 0, y, LOGICAL_W, 2, 'rgba(56, 189, 248, 0.12)');
    }
    pxRect(ctx, 0, 0, LOGICAL_W, 18, '#1d4ed8');
    pxRect(ctx, 0, 18, LOGICAL_W, 2, '#facc15');
    // Logo estilizado Rede Blob
    pxRect(ctx, 10, 4, 10, 10, '#f8fafc');
    pxRect(ctx, 12, 6, 6, 6, '#38bdf8');
    pxRect(ctx, 14, 8, 2, 2, '#facc15');
    drawOverlay(ctx, 160, 128, 0, () => pxText(ctx, 'REDE BLOB ESPORTES', 132, 9.5, '#ffffff', 8, 'center'));

    // Telão atrás com cores dos dois clubes
    pxRect(ctx, 16, 28, 72, 42, '#090f1d');
    pxRect(ctx, 18, 30, 32, 38, '#1e3a5f');
    pxRect(ctx, 54, 30, 32, 38, '#1e3a5f');
    drawBigShirt(ctx, 34, 31.5, kits.home);
    drawBigShirt(ctx, 70, 31.5, kits.away);
    pxText(ctx, kits.home.abbr, 34, 62.5, '#ffffff', 7.5, 'center', false);
    pxText(ctx, kits.away.abbr, 70, 62.5, '#ffffff', 7.5, 'center', false);

    // Narrador de terno na bancada
    const mouth = (tick >> 2) % 2 === 0 ? 2 : 1;
    pxRect(ctx, 126, 52, 40, 28, '#1e293b'); // Terno
    pxRect(ctx, 142, 52, 8, 16, '#f8fafc'); // Camisa
    pxRect(ctx, 145, 54, 2, 13, '#dc2626'); // Gravata
    pxRect(ctx, 137, 32, 18, 20, '#f4c29f');
    pxRect(ctx, 136, 29, 20, 6, '#64748b'); // Cabelo grisalho clássico
    pxRect(ctx, 141, 39, 2, 2, '#0f172a');
    pxRect(ctx, 149, 39, 2, 2, '#0f172a');
    pxRect(ctx, 143, 46, 6, mouth, '#7f1d1d');
    // Bancada
    pxRect(ctx, 96, 76, 148, 14, '#334155');
    pxRect(ctx, 96, 76, 148, 2, '#94a3b8');
  }

  // Tarja inferior de legenda da cabine
  pxRect(ctx, 0, 90, LOGICAL_W, 38, '#050a14');
  pxRect(ctx, 0, 90, LOGICAL_W, 2, '#facc15');
  drawOverlay(ctx, 236, 128, 104, () => {
    pxText(ctx, cleanAscii(caption?.line1 || `${kits.home.abbr} x ${kits.away.abbr}`), 128, 103, '#4ade80', 8.5, 'center');
    pxText(ctx, cleanAscii(caption?.line2 || 'TRANSMISSAO AO VIVO!'), 128, 117, '#f8fafc', 7.5, 'center');
  });
}
