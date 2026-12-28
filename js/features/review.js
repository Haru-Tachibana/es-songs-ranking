import { getSong } from '../catalog.js';
import { openDialog } from '../components/dialog.js';
import { escapeHtml } from '../dom.js';
import { commitReviewOrder, getReview, setReview } from '../store.js';
import { splitText } from '../text.js';

const LIMIT = 100;

// 超出字数时，从刚输入或粘贴的部分裁掉，不动原来写好的内容。
function trimToLimit(text, before) {
  const cut = value => splitText(value).slice(0, LIMIT).join('');
  if (!before) return cut(text);
  const left = before.value.slice(0, before.start);
  const right = before.value.slice(before.end);
  if (!text.startsWith(left) || !text.endsWith(right) || text.length < left.length + right.length) return cut(text);
  const inserted = splitText(text.slice(left.length, text.length - right.length));
  const space = Math.max(0, LIMIT - splitText(left + right).length);
  return cut(left + inserted.slice(0, space).join('') + right);
}

export function openReview(songId, onClosed) {
  const song = getSong(songId);
  let composing = false;
  let before = null;

  const finish = () => {
    composing = false;
    save();
    commitReviewOrder(songId);
  };
  const dialog = openDialog({
    title: '评语',
    className: 'review-dialog',
    canClose: () => !composing,
    onClose: () => {
      window.removeEventListener('pagehide', finish);
      finish();
      onClosed();
    },
    content: `
      <div class="review-song">
        <img class="cover" src="${escapeHtml(song.cover)}" alt="" width="48" height="48">
        <span class="song-text"><strong>${escapeHtml(song.title)}</strong><small lang="ja">${escapeHtml(song.original)}</small></span>
      </div>
      <textarea aria-label="评语" aria-describedby="reviewCount" placeholder="amazing...!在这里畅所欲言吧~" autofocus></textarea>
      <div class="dialog-actions">
        <span class="muted" id="reviewCount"></span>
        <button type="button" class="primary" data-close>完成</button>
      </div>`,
  });
  if (!dialog) return;

  const field = dialog.querySelector('textarea');
  const count = dialog.querySelector('#reviewCount');

  const remember = () => {
    before = { value: field.value, start: field.selectionStart, end: field.selectionEnd };
  };
  function save() {
    if (composing) return;
    if (splitText(field.value).length > LIMIT) {
      const trimmed = trimToLimit(field.value, before);
      const cursor = Math.max(0, field.selectionEnd - (field.value.length - trimmed.length));
      field.value = trimmed;
      field.setSelectionRange(cursor, cursor);
    }
    before = null;
    count.textContent = `${splitText(field.value).length} / ${LIMIT}`;
    setReview(songId, field.value);
  }

  field.value = getReview(songId);
  field.setSelectionRange(field.value.length, field.value.length);
  save();
  field.addEventListener('beforeinput', event => {
    if (!composing && !event.isComposing) remember();
  });
  field.addEventListener('compositionstart', () => {
    remember();
    composing = true;
  });
  field.addEventListener('compositionend', () => {
    composing = false;
    save();
  });
  field.addEventListener('input', event => {
    if (!event.isComposing) save();
  });
  window.addEventListener('pagehide', finish);
}
