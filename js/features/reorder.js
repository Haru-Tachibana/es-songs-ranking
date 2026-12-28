import { getSong } from '../catalog.js';
import { openDialog } from '../components/dialog.js';
import { songName } from '../components/song-name.js';
import { escapeHtml } from '../dom.js';
import { getPicks, setPicks } from '../store.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const moveButton = (step, song) => {
  const label = step < 0 ? '上移' : '下移';
  const path = step < 0 ? 'M3 10l5-5 5 5' : 'M3 6l5 5 5-5';
  return `<button type="button" class="icon-button" data-step="${step}" aria-label="${label}：${escapeHtml(song.name)}" title="${label}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg></button>`;
};

const row = song => `
  <li class="reorder-row" data-id="${song.id}">
    <span class="drag-handle"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5h10M3 10.5h10"/></svg></span>
    <img class="cover" src="${escapeHtml(song.cover)}" alt="" width="48" height="48" draggable="false">
    <span class="song-text"><small></small>${songName(song)}</span>
    ${moveButton(-1, song)}${moveButton(1, song)}
  </li>`;

export function openReorder(unit, onChange) {
  const dialog = openDialog({
    title: '调整名次',
    content: `
      <ol class="reorder" style="--unit:${unit.color}">${getPicks(unit).map(getSong).map(row).join('')}</ol>
      <div class="dialog-actions"><button type="button" class="primary" data-close>完成</button></div>`,
  });
  if (!dialog) return;
  const list = dialog.querySelector('.reorder');
  let drag = null; // { row, pointer, startY }

  function renumber() {
    [...list.children].forEach((item, i, { length }) => {
      item.querySelector('small').textContent = `TOP ${i + 1}`;
      item.querySelector('[data-step="-1"]').disabled = i === 0;
      item.querySelector('[data-step="1"]').disabled = i === length - 1;
    });
  }

  function save() {
    setPicks(unit, [...list.children].map(item => item.dataset.id));
    onChange();
  }

  function slide(item, from) {
    const distance = from - item.offsetTop;
    if (!distance || reducedMotion.matches) return;
    item.animate([{ transform: `translateY(${distance}px)` }, { transform: 'none' }], { duration: 250, easing: 'ease-out' });
  }

  // 移动的是旁边那一行，被拖的行留在原处，浏览器才不会中断拖动。
  function swap(item, step) {
    const other = step < 0 ? item.previousElementSibling : item.nextElementSibling;
    const from = other.offsetTop;
    if (step < 0) item.after(other);
    else item.before(other);
    slide(other, from);
    renumber();
  }

  list.onclick = event => {
    const button = event.target.closest('[data-step]');
    if (!button || drag) return;
    const item = button.closest('li');
    const from = item.offsetTop;
    swap(item, Number(button.dataset.step));
    slide(item, from);
    save();
    // 移到头后按钮不能再按，焦点换到另一个按钮上。
    if (button.disabled) item.querySelector('[data-step]:not(:disabled)').focus();
  };

  // 触屏只能从左边的把手拖，其他地方留给滚动。
  list.onpointerdown = event => {
    const item = event.target.closest('li');
    if (!item || drag || event.button !== 0 || event.target.closest('button')) return;
    if (event.pointerType !== 'mouse' && !event.target.closest('.drag-handle')) return;
    event.preventDefault();
    drag = { row: item, pointer: event.pointerId, startY: event.clientY + dialog.scrollTop };
    list.setPointerCapture(event.pointerId);
    item.classList.add('dragging');
  };

  list.onpointermove = event => {
    if (event.pointerId !== drag?.pointer) return;
    const { row: item } = drag;
    const y = event.clientY + dialog.scrollTop;
    const top = () => item.offsetTop + y - drag.startY;
    const middle = other => other.offsetTop + other.offsetHeight / 2;
    const step = direction => {
      const before = item.offsetTop;
      swap(item, direction);
      drag.startY += item.offsetTop - before;
    };
    while (item.previousElementSibling && top() < middle(item.previousElementSibling)) step(-1);
    while (item.nextElementSibling && top() + item.offsetHeight > middle(item.nextElementSibling)) step(1);
    const last = list.lastElementChild;
    const limit = last.offsetTop + last.offsetHeight - item.offsetHeight;
    const clamped = Math.min(limit, Math.max(list.firstElementChild.offsetTop, top()));
    item.style.transform = `translateY(${clamped - item.offsetTop}px)`;
  };

  // 松手、来电或切走窗口都会走到这里，停在当前位置。
  list.onlostpointercapture = () => {
    if (!drag) return;
    const { row: item } = drag;
    drag = null;
    item.classList.remove('dragging');
    item.style.transform = '';
    save();
  };

  renumber();
}
