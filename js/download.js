/* ==========================================================================
   DOWNLOAD DE TEXTO (JOGO E OFICINA)
   A URL temporária só é liberada depois que o navegador iniciou o download;
   liberar na mesma hora cancela o arquivo em alguns navegadores.
   ========================================================================== */
export function downloadTextFile(filename, content, mime = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
