/* ==========================================================================
   UTILITÁRIOS DE SVG PRÓPRIO (SANITIZAÇÃO XSS, MINIFICAÇÃO E ISOLAMENTO)
   Usa DOMParser nativo do navegador. Sem dependências externas.
   ========================================================================== */

export const SVG_LIMITS = {
  idealKB: 6,
  warnKB: 20,
  maxKB: 30,
  hardMaxBytes: 30 * 1024
};

const ALLOWED_TAGS = new Set([
  'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline',
  'line', 'text', 'tspan', 'defs', 'clippath', 'lineargradient',
  'radialgradient', 'stop', 'mask', 'pattern', 'symbol', 'use', 'style'
]);

const BLOCKED_TAGS = new Set([
  'script', 'foreignobject', 'iframe', 'object', 'embed', 'audio', 'video',
  'canvas', 'image', 'animate', 'animatetransform', 'animatemotion', 'set',
  'a', 'link', 'meta', 'feimage', 'title', 'desc', 'metadata'
]);

const ALLOWED_ATTRS = new Set([
  'viewbox', 'preserveaspectratio', 'xmlns', 'id', 'class',
  'd', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
  'width', 'height', 'points',
  'fill', 'fill-opacity', 'fill-rule',
  'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity',
  'opacity', 'transform', 'clip-path', 'clip-rule', 'mask', 'style',
  'offset', 'stop-color', 'stop-opacity',
  'gradientunits', 'gradienttransform', 'spreadmethod', 'fx', 'fy', 'fr',
  'patternunits', 'patterncontentunits', 'patterntransform',
  'font-family', 'font-size', 'font-weight', 'font-style',
  'text-anchor', 'dominant-baseline', 'letter-spacing', 'dx', 'dy', 'paint-order',
  'href', 'xlink:href', 'vector-effect', 'color', 'display', 'visibility'
]);

const PRECISION_ATTRS = new Set(['d', 'points', 'transform', 'viewbox']);

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getUtf8ByteLength(str) {
  if (!str) return 0;
  try {
    return new TextEncoder().encode(str).length;
  } catch (e) {
    return str.length;
  }
}

export function getSvgSizeInfo(svgString) {
  const bytes = getUtf8ByteLength(svgString || '');
  const kb = Number((bytes / 1024).toFixed(2));
  let level = 'ok';
  if (bytes > SVG_LIMITS.hardMaxBytes) level = 'too-large';
  else if (kb > SVG_LIMITS.warnKB) level = 'high';
  else if (kb > SVG_LIMITS.idealKB) level = 'warn';
  return { bytes, kb, level };
}

function sanitizeInlineStyleValue(styleText) {
  if (!styleText) return '';
  const cleaned = String(styleText)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(';')
    .map(decl => decl.trim())
    .filter(decl => {
      if (!decl || !decl.includes(':')) return false;
      const lower = decl.toLowerCase();
      if (
        lower.includes('javascript:') ||
        lower.includes('vbscript:') ||
        lower.includes('expression(') ||
        lower.includes('behavior:') ||
        lower.includes('-moz-binding')
      ) {
        return false;
      }
      // Permite url(...) apenas se for referência interna #id
      const urlMatches = lower.match(/url\s*\(([^)]*)\)/g);
      if (urlMatches) {
        for (const m of urlMatches) {
          const inner = m.replace(/^url\s*\(/, '').replace(/\)$/, '').trim().replace(/^['"]|['"]$/g, '');
          if (!inner.startsWith('#')) return false;
        }
      }
      return true;
    })
    .join(';');
  return cleaned;
}

function sanitizeStyleTagContent(cssText) {
  if (!cssText) return '';
  // Remove comentários e @-rules potencialmente perigosas (@import, @font-face, etc.)
  let clean = String(cssText)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@[a-z-]+[^{;]*;/gi, '')
    .replace(/@[a-z-]+[^{]*\{[\s\S]*?\}/gi, '');

  const safeBlocks = [];
  const blockRegex = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  while ((match = blockRegex.exec(clean)) !== null) {
    const rawSel = match[1].trim();
    const rawBody = sanitizeInlineStyleValue(match[2]);
    if (!rawSel || !rawBody) continue;
    if (rawSel.toLowerCase().includes('expression') || rawSel.includes('<') || rawSel.includes('>')) continue;
    safeBlocks.push(`${rawSel.replace(/\s+/g, ' ')}{${rawBody}}`);
  }
  return safeBlocks.join('');
}

function roundLongDecimals(value) {
  return String(value).replace(/(\d+\.\d{2})\d+/g, '$1');
}

function sanitizeNodeTree(node, report) {
  const children = Array.from(node.childNodes);
  for (const child of children) {
    // Remove comentários e processing instructions
    if (child.nodeType === 8 || child.nodeType === 7) {
      node.removeChild(child);
      continue;
    }

    if (child.nodeType !== 1) continue;

    const tag = child.tagName.toLowerCase();
    const localTag = tag.includes(':') ? tag.split(':').pop() : tag;

    if (localTag === 'image') {
      report.hadRasterImage = true;
    }

    if (BLOCKED_TAGS.has(localTag) || !ALLOWED_TAGS.has(localTag)) {
      report.removedElements.add(localTag);
      node.removeChild(child);
      continue;
    }

    // Limpa atributos perigosos ou fora da allowlist
    const attrs = Array.from(child.attributes);
    for (const attr of attrs) {
      const name = attr.name;
      const lowerName = name.toLowerCase();
      const val = attr.value || '';

      if (
        lowerName.startsWith('on') ||
        lowerName.startsWith('data-') ||
        lowerName.startsWith('inkscape:') ||
        lowerName.startsWith('sodipodi:') ||
        lowerName.startsWith('xmlns:') ||
        !ALLOWED_ATTRS.has(lowerName)
      ) {
        child.removeAttribute(name);
        continue;
      }

      const lowerVal = val.trim().toLowerCase();
      if (
        lowerVal.includes('javascript:') ||
        lowerVal.includes('vbscript:') ||
        lowerVal.includes('data:')
      ) {
        child.removeAttribute(name);
        continue;
      }

      if (lowerName === 'href' || lowerName === 'xlink:href') {
        if (!val.trim().startsWith('#')) {
          child.removeAttribute(name);
          continue;
        }
        // Padroniza xlink:href -> href
        if (lowerName === 'xlink:href') {
          child.removeAttribute(name);
          child.setAttribute('href', val.trim());
        }
        continue;
      }

      if (lowerName === 'style') {
        const cleanStyle = sanitizeInlineStyleValue(val);
        if (cleanStyle) child.setAttribute('style', cleanStyle);
        else child.removeAttribute(name);
        continue;
      }

      if (val.includes('url(')) {
        const urls = val.match(/url\s*\(([^)]*)\)/gi) || [];
        const hasExternal = urls.some(u => {
          const inner = u.replace(/^url\s*\(/i, '').replace(/\)$/, '').trim().replace(/^['"]|['"]$/g, '');
          return !inner.startsWith('#');
        });
        if (hasExternal) {
          child.removeAttribute(name);
          continue;
        }
      }

      if (PRECISION_ATTRS.has(lowerName)) {
        child.setAttribute(name, roundLongDecimals(val.trim().replace(/\s+/g, ' ')));
      }
    }

    if (localTag === 'style') {
      const cleanCss = sanitizeStyleTagContent(child.textContent || '');
      if (!cleanCss) {
        node.removeChild(child);
        continue;
      }
      child.textContent = cleanCss;
    } else {
      sanitizeNodeTree(child, report);
    }
  }
}

function parseNumericDimension(raw) {
  if (!raw) return null;
  const str = String(raw).trim();
  if (str.endsWith('%')) return null;
  const num = parseFloat(str);
  return Number.isFinite(num) && num > 0 ? num : null;
}

/**
 * Sanitiza, normaliza o viewBox e minifica um código SVG bruto.
 * Protege contra XSS, imagens raster base64 e bloat no localStorage.
 */
export function sanitizeCustomSvg(rawInput) {
  const emptyResult = (error) => ({
    ok: false,
    svg: '',
    rawBytes: getUtf8ByteLength(rawInput || ''),
    bytes: 0,
    kb: 0,
    level: 'error',
    removedElements: [],
    hadRasterImage: false,
    warnings: [],
    error
  });

  if (typeof rawInput !== 'string' || !rawInput.trim()) {
    return emptyResult('Cole um código SVG ou envie um arquivo .svg.');
  }

  const rawBytes = getUtf8ByteLength(rawInput);
  const trimmed = rawInput
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .trim();

  if (!trimmed.toLowerCase().includes('<svg')) {
    return emptyResult('Tag <svg> não encontrada no conteúdo enviado.');
  }

  if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') {
    return emptyResult('Ambiente sem suporte a DOMParser para sanitização SVG.');
  }

  const parser = new DOMParser();
  let doc = parser.parseFromString(trimmed, 'image/svg+xml');
  let parseErr = doc.querySelector('parsererror');
  let svgRoot = !parseErr ? doc.documentElement : null;

  // Fallback tolerante para SVGs com namespaces faltando (comum em trechos copiados)
  if (!svgRoot || svgRoot.tagName.toLowerCase() !== 'svg') {
    const htmlDoc = parser.parseFromString(trimmed, 'text/html');
    svgRoot = htmlDoc.querySelector('svg');
  }

  if (!svgRoot || svgRoot.tagName.toLowerCase() !== 'svg') {
    return emptyResult('SVG inválido ou malformado. Verifique se as tags estão fechadas corretamente.');
  }

  const report = {
    removedElements: new Set(),
    hadRasterImage: false,
    warnings: []
  };

  // Normaliza viewBox antes de limpar atributos da raiz
  let viewBox = svgRoot.getAttribute('viewBox') || svgRoot.getAttribute('viewbox');
  if (!viewBox) {
    const w = parseNumericDimension(svgRoot.getAttribute('width'));
    const h = parseNumericDimension(svgRoot.getAttribute('height'));
    if (w && h) {
      viewBox = `0 0 ${roundLongDecimals(w)} ${roundLongDecimals(h)}`;
      report.warnings.push(`viewBox ausente: inferido automaticamente como "${viewBox}".`);
    } else {
      viewBox = '0 0 100 100';
      report.warnings.push('SVG sem viewBox ou dimensões numéricas: aplicado fallback "0 0 100 100".');
    }
  } else {
    viewBox = roundLongDecimals(viewBox.trim().replace(/,/g, ' ').replace(/\s+/g, ' '));
  }

  // Sanitiza atributos da raiz <svg>
  const rootAttrs = Array.from(svgRoot.attributes);
  for (const attr of rootAttrs) {
    const lower = attr.name.toLowerCase();
    if (
      lower === 'viewbox' ||
      lower === 'fill' ||
      lower === 'stroke' ||
      lower === 'stroke-width' ||
      lower === 'stroke-linecap' ||
      lower === 'stroke-linejoin'
    ) {
      continue;
    }
    svgRoot.removeAttribute(attr.name);
  }

  svgRoot.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svgRoot.setAttribute('viewBox', viewBox);
  svgRoot.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  // Sanitiza recursivamente todos os nós internos
  sanitizeNodeTree(svgRoot, report);

  if (svgRoot.children.length === 0) {
    return emptyResult('O SVG ficou vazio após a limpeza de segurança (nenhuma forma vetorial válida encontrada).');
  }

  if (report.hadRasterImage) {
    report.warnings.push('Imagens raster (<image>/PNG/JPG embutidos) foram removidas para manter nitidez vetorial e leveza.');
  }
  if (report.removedElements.size > 0) {
    const filtered = [...report.removedElements].filter(t => t !== 'title' && t !== 'desc' && t !== 'metadata' && t !== 'image');
    if (filtered.length > 0) {
      report.warnings.push(`Elementos não permitidos removidos por segurança: ${filtered.join(', ')}.`);
    }
  }

  const serializer = new XMLSerializer();
  let serialized = serializer.serializeToString(svgRoot)
    .replace(/\s+xmlns:ns\d+="[^"]*"/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Garante que apenas um xmlns exista
  const sizeInfo = getSvgSizeInfo(serialized);
  if (sizeInfo.level === 'too-large') {
    return {
      ok: false,
      svg: '',
      rawBytes,
      bytes: sizeInfo.bytes,
      kb: sizeInfo.kb,
      level: 'too-large',
      removedElements: [...report.removedElements],
      hadRasterImage: report.hadRasterImage,
      warnings: [
        ...report.warnings,
        `Arquivo muito pesado (${sizeInfo.kb} KB após minificação). O limite seguro é ${SVG_LIMITS.maxKB} KB para proteger o localStorage.`
      ],
      error: `SVG acima do limite seguro de ${SVG_LIMITS.maxKB} KB (${sizeInfo.kb} KB). Simplifique os vetores ou use um otimizador SVG (como SVGOMG).`
    };
  }

  if (sizeInfo.level === 'high') {
    report.warnings.push(`SVG pesado (${sizeInfo.kb} KB). Considere simplificar caminhos se planeja usar muitos escudos próprios.`);
  } else if (sizeInfo.level === 'warn') {
    report.warnings.push(`Peso moderado (${sizeInfo.kb} KB). Ideal ficar abaixo de ${SVG_LIMITS.idealKB} KB.`);
  }

  return {
    ok: true,
    svg: serialized,
    rawBytes,
    bytes: sizeInfo.bytes,
    kb: sizeInfo.kb,
    level: sizeInfo.level,
    removedElements: [...report.removedElements],
    hadRasterImage: report.hadRasterImage,
    warnings: report.warnings,
    error: null
  };
}

function scopeCssSelectors(cssContent, scopeClass) {
  return cssContent.replace(/([^{}]+)\{([^{}]*)\}/g, (_, selectorList, body) => {
    const scoped = selectorList
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .map(s => (s.startsWith(`.${scopeClass}`) ? s : `.${scopeClass} ${s}`))
      .join(',');
    return `${scoped}{${body}}`;
  });
}

/**
 * Prepara um SVG sanitizado para renderização segura em múltiplas instâncias na mesma página:
 * - Extrai viewBox e miolo interno
 * - Prefixa todos os IDs e referências url(#id) / href="#id" com uid único
 * - Escopa regras de <style> com a classe única .uid (impedindo vazamento de cores)
 */
export function prepareCustomSvgForRender(sanitizedSvg, uid) {
  if (typeof sanitizedSvg !== 'string' || !sanitizedSvg.trim().startsWith('<svg')) {
    return null;
  }

  const openTagMatch = sanitizedSvg.match(/^<svg\b([^>]*)>/i);
  const closeIdx = sanitizedSvg.lastIndexOf('</svg>');
  if (!openTagMatch || closeIdx < 0) return null;

  const rootAttrsStr = openTagMatch[1] || '';
  const vbMatch = rootAttrsStr.match(/viewBox\s*=\s*["']([^"']+)["']/i);
  const viewBox = vbMatch ? vbMatch[1].trim() : '0 0 100 100';

  // Preserva eventuais atributos de pintura herdados da tag raiz <svg> (ex.: fill="#fff")
  const inheritedAttrs = [];
  ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'].forEach(attrName => {
    const m = rootAttrsStr.match(new RegExp(`\\b${attrName}\\s*=\\s*["']([^"']+)["']`, 'i'));
    if (m) inheritedAttrs.push(`${attrName}="${m[1]}"`);
  });

  let inner = sanitizedSvg.slice(openTagMatch[0].length, closeIdx);

  // 1. Coleta e prefixa todos os IDs internos (do maior para o menor para evitar colisões parciais)
  const idSet = new Set();
  const idRegex = /\bid\s*=\s*["']([^"']+)["']/g;
  let idMatch;
  while ((idMatch = idRegex.exec(inner)) !== null) {
    if (idMatch[1]) idSet.add(idMatch[1]);
  }

  if (idSet.size > 0) {
    const sortedIds = [...idSet].sort((a, b) => b.length - a.length);
    for (const rawId of sortedIds) {
      const esc = escapeRegExp(rawId);
      const nextId = `${uid}_${rawId}`;
      inner = inner.replace(new RegExp(`\\bid\\s*=\\s*"${esc}"`, 'g'), `id="${nextId}"`);
      inner = inner.replace(new RegExp(`\\bid\\s*=\\s*'${esc}'`, 'g'), `id="${nextId}"`);
      inner = inner.replace(new RegExp(`url\\(\\s*['"]?#${esc}['"]?\\s*\\)`, 'g'), `url(#${nextId})`);
      inner = inner.replace(new RegExp(`\\b(xlink:)?href\\s*=\\s*"#${esc}"`, 'g'), `href="#${nextId}"`);
      inner = inner.replace(new RegExp(`\\b(xlink:)?href\\s*=\\s*'#${esc}'`, 'g'), `href="#${nextId}"`);
    }
  }

  // 2. Escopa qualquer <style> interno para a classe única deste escudo
  inner = inner.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_, cssBody) => {
    return `<style>${scopeCssSelectors(cssBody, uid)}</style>`;
  });

  return {
    viewBox,
    innerMarkup: inner,
    inheritedAttrs: inheritedAttrs.join(' '),
    scopedClass: uid
  };
}