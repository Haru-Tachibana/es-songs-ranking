import { getSong } from '../catalog.js';
import { reviewLabel } from '../components/song-row.js';
import { $, prefersReducedMotion } from '../dom.js';
import { commitReviewOrder, getReview, hasReview, setReview } from '../store.js';
import { splitText } from '../text.js';

const LIMIT = 100;
const NEAR_LIMIT = 80;

const layer = $('reviewLayer');
const morph = $('reviewMorph');
const card = $('reviewCard');
const inside = $('reviewInside');
const shade = $('reviewShade');
const field = $('reviewField');
const count = $('reviewCount');
const viewport = window.visualViewport;

let active = null; // { id, trigger, animations }
let composing = false;
let closing = false;
let beforeEdit = null;
let unlockScroll = null;

function showCount(length) {
  count.textContent = `${length}/${LIMIT}`;
  count.dataset.level = length >= LIMIT ? 'full' : length >= NEAR_LIMIT ? 'near' : 'normal';
}

function rememberEdit() {
  beforeEdit = { value: field.value, start: field.selectionStart, end: field.selectionEnd };
}

// 超出字数时，从刚输入或粘贴的部分裁掉，不动原来写好的内容。
function trimToLimit(text) {
  const cut = value => splitText(value).slice(0, LIMIT).join('');
  if (!beforeEdit) return cut(text);
  const left = beforeEdit.value.slice(0, beforeEdit.start);
  const right = beforeEdit.value.slice(beforeEdit.end);
  if (!text.startsWith(left) || !text.endsWith(right) || text.length < left.length + right.length) return cut(text);
  const inserted = splitText(text.slice(left.length, text.length - right.length));
  const space = Math.max(0, LIMIT - splitText(left + right).length);
  return cut(left + inserted.slice(0, space).join('') + right);
}

function save() {
  if (!active || composing) return;
  let length = splitText(field.value).length;
  if (length > LIMIT) {
    const trimmed = trimToLimit(field.value);
    const cursor = Math.max(0, field.selectionEnd - (field.value.length - trimmed.length));
    field.value = trimmed;
    field.setSelectionRange(cursor, cursor);
    length = splitText(trimmed).length;
  }
  beforeEdit = null;
  showCount(length);
  setReview(active.id, field.value);
}

function finish() {
  if (!active) return;
  commitReviewOrder(active.id);
  active.trigger.toggleAttribute('data-noted', hasReview(active.id));
  active.trigger.setAttribute('aria-label', reviewLabel(getSong(active.id)));
}

// 手机键盘弹出时，让卡片留在可见区域中间。
function layout() {
  if (!active || closing) return;
  const width = viewport?.width ?? innerWidth;
  const height = viewport?.height ?? innerHeight;
  const side = Math.max(0, Math.min(380, width * 0.85, height - 30));
  card.style.width = card.style.height = `${side}px`;
  card.style.left = `${(viewport?.offsetLeft ?? 0) + (width - side) / 2}px`;
  card.style.top = `${(viewport?.offsetTop ?? 0) + (height - side) / 2}px`;
}

// 气泡按钮放大成卡片；back 为 true 时反过来。
function animate(back) {
  if (!card.animate || prefersReducedMotion()) return Promise.resolve();
  const button = active.trigger.getBoundingClientRect();
  const target = card.getBoundingClientRect();
  const buttonStyle = getComputedStyle(active.trigger);
  const dx = button.left + button.width / 2 - target.left - target.width / 2;
  const dy = button.top + button.height / 2 - target.top - target.height / 2;
  const scale = button.width / Math.max(1, target.width);
  const from = {
    transform: `translate(${dx}px,${dy}px) scale(${scale})`,
    borderRadius: `${Math.min(target.width / 2, parseFloat(buttonStyle.borderRadius) / scale)}px`,
    backgroundColor: 'var(--bg)',
    borderColor: buttonStyle.color,
    boxShadow: '0 0 0 #4b3f2a00',
  };
  const to = {
    transform: 'translate(0px,0px) scale(1)',
    borderRadius: '24px',
    backgroundColor: '#fffdf7',
    borderColor: '#e7ddcb',
    boxShadow: '0 16px 60px #4b3f2a22',
  };
  for (const side of ['left', 'top', 'width', 'height']) morph.style[side] = card.style[side];
  morph.toggleAttribute('data-noted', hasReview(active.id));
  morph.style.color = from.borderColor;

  const duration = back ? 260 : 320;
  const easing = back ? 'cubic-bezier(.65,0,.35,1)' : 'cubic-bezier(.22,.75,.28,1)';
  const options = { duration, easing, fill: 'both', direction: back ? 'reverse' : 'normal' };
  const fade = back ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }];
  active.animations = [
    card.animate([{ ...from, opacity: 0 }, { offset: 0.16, opacity: 1 }, { ...to, opacity: 1 }], options),
    morph.animate(
      [
        { transform: from.transform, opacity: 1 },
        { offset: 0.16, opacity: 0 },
        { transform: to.transform, opacity: 0 },
      ],
      options,
    ),
    shade.animate(fade, { duration, easing, fill: 'both' }),
    inside.animate(fade, { delay: back ? 0 : 295, duration: back ? 75 : 135, fill: 'both' }),
  ];
  return Promise.all(active.animations.map(animation => animation.finished.catch(() => {})));
}

function cancelAnimations() {
  active?.animations?.forEach(animation => animation.cancel());
  if (active) active.animations = null;
}

// 锁住背景滚动。桌面浏览器的滚动条消失后页面会变宽，这里补上差值。
function lockScroll() {
  const root = document.documentElement;
  const { overflow, scrollbarGutter } = root.style;
  const hasScrollbar = innerWidth > root.clientWidth;
  const targets = hasScrollbar
    ? [document.body, document.querySelector('footer.bottom')].map(el => [el, el.getBoundingClientRect().width])
    : [];
  if (hasScrollbar && 'scrollbarGutter' in root.style) root.style.scrollbarGutter = 'stable';
  root.style.overflow = 'hidden';
  const undo = [];
  for (const [element, width] of targets) {
    const delta = element.getBoundingClientRect().width - width;
    if (delta <= 0) continue;
    const property = element === document.body ? 'marginRight' : 'right';
    const previous = element.style[property];
    element.style[property] = `${delta}px`;
    undo.push(() => (element.style[property] = previous));
  }
  return () => {
    root.style.overflow = overflow;
    if (hasScrollbar && 'scrollbarGutter' in root.style) root.style.scrollbarGutter = scrollbarGutter;
    undo.forEach(reset => reset());
  };
}

export function openReview(trigger) {
  if (active) return;
  const song = getSong(trigger.closest('.song').dataset.id);
  active = { id: song.id, trigger, animations: null };
  beforeEdit = null;
  composing = false;
  closing = false;
  field.value = getReview(song.id);
  showCount(splitText(field.value).length);
  layer.setAttribute('aria-label', `${song.title} · 歌曲评语`);
  unlockScroll = lockScroll();
  layer.showModal();
  layout();
  field.scrollTop = 0;
  const opened = active;
  animate(false).then(() => {
    if (active === opened && !closing) cancelAnimations();
  });
}

async function dismiss() {
  if (!active || closing) return;
  closing = true;
  field.blur();
  composing = false;
  save();
  finish();
  cancelAnimations();
  await animate(true);
  const { trigger } = active;
  layer.close();
  cancelAnimations();
  active = null;
  closing = false;
  unlockScroll();
  if (trigger.isConnected) trigger.focus({ preventScroll: true });
}

field.addEventListener('beforeinput', event => {
  if (!composing && !event.isComposing) rememberEdit();
});
field.addEventListener('compositionstart', () => {
  rememberEdit();
  composing = true;
});
field.addEventListener('compositionend', () => {
  composing = false;
  save();
});
field.addEventListener('input', event => {
  if (!event.isComposing) save();
});
window.addEventListener('pagehide', () => {
  if (!active || composing) return;
  save();
  finish();
});
window.addEventListener('resize', layout);
viewport?.addEventListener('resize', layout);
viewport?.addEventListener('scroll', layout);

$('reviewMinus').addEventListener('click', dismiss);
layer.addEventListener('cancel', event => {
  event.preventDefault();
  if (!composing) dismiss();
});
layer.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  event.stopPropagation();
  if (composing || event.isComposing) return;
  event.preventDefault();
  dismiss();
});

// 按下和松开都在卡片外才关闭，避免选中文字时拖出去误关。
let pressedOutside = false;
layer.addEventListener('pointerdown', event => {
  pressedOutside = event.target === layer;
});
layer.addEventListener('click', event => {
  if (event.target === layer && pressedOutside) return void dismiss();
  if (closing || event.target === field || event.target.closest('#reviewMinus')) return;
  if (card.contains(event.target)) field.focus({ preventScroll: true });
});
