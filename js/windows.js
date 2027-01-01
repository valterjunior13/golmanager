/* ==========================================================================
   JANELAS EMPILHADAS
   Cada janela abre por cima da anterior, que continua montada como estava.
   Só a de cima responde: o resto da página fica inerte. Não conhece regra do jogo.
   ========================================================================== */

import { escapeHtml } from './icons.js';

const PAGE_IDS = ['startMenuScreen', 'appShell'];
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

/** Da mais antiga para a de cima: { id, title, isLocked, onClose, opener, layer, box }. */
const stack = [];
let notifyChange = () => {};

const getTop = () => stack.at(-1) ?? null;
const findWindow = id => stack.find(win => win.id === id) ?? null;

export const isAnyWindowOpen = () => stack.length > 0;
export const isTopWindow = id => getTop()?.id === id;
export const isWindowOpen = id => Boolean(findWindow(id));
/** Conteúdo da janela de cima, ou null. Duas janelas iguais podem estar abertas: procurar sempre dentro dela. */
export const getTopWindowBox = () => getTop()?.box ?? null;

/** Avisa quando a primeira janela abre (true) e quando a última fecha (false). */
export function onWindowsChange(listener) {
  notifyChange = listener;
}

/** O mesmo botão, depois de a tela em volta dele ter sido redesenhada. */
function findTwin(root, element) {
  const { action } = element?.dataset ?? {};
  if (!action) return null;
  const key = JSON.stringify(element.dataset);
  return [...root.querySelectorAll('[data-action]')].find(el => JSON.stringify(el.dataset) === key) ?? null;
}

function setInert(element, isInert) {
  if (element) element.inert = isInert;
}

function syncInert() {
  PAGE_IDS.forEach(id => setInert(document.getElementById(id), stack.length > 0));
  stack.forEach((win, i) => setInert(win.layer, i < stack.length - 1));
}

/** Troca o conteúdo de um elemento sem tirar o foco do botão que estava nele. */
export function replaceContent(element, html) {
  const focused = element.contains(document.activeElement) ? document.activeElement : null;
  element.innerHTML = html;
  if (focused && focused !== element) findTwin(element, focused)?.focus({ preventScroll: true });
}

function createLayer(below, { title, isWide, isFull, boxClass }) {
  const layer = document.createElement('div');
  layer.className = 'window-layer';
  layer.innerHTML = `
    <section class="window ${isFull ? 'is-full' : isWide ? 'is-wide' : ''}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      ${below ? `<button type="button" class="btn btn-sm window-back" data-action="close-modal">‹ Voltar para ${escapeHtml(below.title)}</button>` : ''}
      <div class="modal-box ${boxClass}" tabindex="-1"></div>
    </section>`;
  return layer;
}

/**
 * Abre uma janela por cima das outras. Se ela já estiver aberta, atualiza no lugar.
 * isWide e isFull: 980 e 1240 px de largura, em vez de 860. isLocked: o jogador não pode fechar.
 * keepScroll: ao atualizar, fica no mesmo ponto.
 */
export function openWindow(id, html, { title, isWide = false, isFull = false, boxClass = '', isLocked = false, keepScroll = false, onClose = null }) {
  const current = findWindow(id);
  if (current) {
    while (getTop() !== current) removeTop();
    current.onClose?.();
    Object.assign(current, { title, isLocked, onClose });
    const scrollTop = keepScroll ? current.box.scrollTop : 0;
    replaceContent(current.box, html);
    current.box.scrollTop = scrollTop;
    if (!current.box.contains(document.activeElement)) current.box.focus({ preventScroll: true });
    return;
  }

  const opener = document.activeElement === document.body ? null : document.activeElement;
  const layer = createLayer(getTop(), { title, isWide, isFull, boxClass });
  const box = layer.querySelector('.modal-box');
  box.innerHTML = html;
  document.getElementById('windowStack').append(layer);
  stack.push({ id, title, isLocked, onClose, opener, layer, box });
  syncInert();
  box.focus({ preventScroll: true });
  if (stack.length === 1) notifyChange(true);
}

/** Redesenha uma janela aberta sem mexer na rolagem nem nas que estão por cima dela. */
export function updateWindow(id, html) {
  const { box } = findWindow(id);
  const { scrollTop } = box;
  const hadFocus = box.contains(document.activeElement);
  replaceContent(box, html);
  box.scrollTop = scrollTop;
  if (hadFocus && !box.contains(document.activeElement)) box.focus({ preventScroll: true });
}

/** Volta a uma janela que está por baixo, fechando as de cima. Diz se ela estava lá. */
export function returnToWindow(id) {
  const win = findWindow(id);
  if (!win || win === getTop()) return false;
  while (getTop() !== win) closeTopWindow();
  return true;
}

function removeTop() {
  const win = stack.pop();
  win.onClose?.();
  win.layer.remove();
  syncInert();
  return win;
}

/** Fecha só a de cima e devolve o foco a quem a abriu. */
export function closeTopWindow() {
  if (!stack.length) return;
  const { opener } = removeTop();
  const below = getTopWindowBox();
  const target = opener?.isConnected ? opener : findTwin(below ?? document, opener);
  (target ?? below)?.focus({ preventScroll: true });
  if (!stack.length) notifyChange(false);
}

/** Fecha todas, para as ações que mudam o campeonato ou a tela. */
export function closeAllWindows() {
  if (!stack.length) return;
  while (stack.length) removeTop();
  notifyChange(false);
}

/** O jogador pode fechar a janela de cima? */
export const canDismissWindow = () => Boolean(getTop()) && !getTop().isLocked;

/** Clique no fundo escuro, fora da janela de cima. */
export const isOutsideWindow = element => Boolean(element?.matches?.('.window-layer, .window'));

/** Mantém o Tab dando a volta dentro da janela de cima. */
export function keepTabInside(evt) {
  const top = getTop();
  const active = document.activeElement;
  const isInside = top?.layer.contains(active);
  // O Painel Dev fica por cima das janelas e cuida do próprio foco
  if (!top || (!isInside && active !== document.body)) return;

  const items = [...top.layer.querySelectorAll(FOCUSABLE)].filter(el => el.getClientRects().length > 0);
  if (!items.length) {
    evt.preventDefault();
    return;
  }
  const first = items[0];
  const last = items.at(-1);
  const isAtStart = active === first || (active === top.box && top.box.contains(first));
  let target = null;
  if (!isInside) target = evt.shiftKey ? last : first;
  else if (evt.shiftKey && isAtStart) target = last;
  else if (!evt.shiftKey && active === last) target = first;
  if (!target) return;
  evt.preventDefault();
  target.focus();
}
