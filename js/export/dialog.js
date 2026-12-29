import { openDialog } from '../components/dialog.js';
import { download, escapeHtml } from '../dom.js';
import { nameInput, watchName } from '../features/name.js';
import { getPerson, setPerson } from '../store.js';
import { RANKING_TITLE, drawRanking } from './ranking-sheet.js';
import { REVIEW_TITLE, drawReviewPage, reviewPages, reviewedUnits } from './review-sheet.js';

const REDRAW_DELAY = 300;
let lastType = 'ranking';
const hiddenUnits = new Set(); // 不放进乐评表的组合 id，刷新页面后恢复全选

// iOS 长按保存需要 data URL，blob URL 存不了。
const toDataUrl = blob =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const unitOption = (value, label) =>
  `<label class="option"><input type="checkbox" value="${value}"><span>${escapeHtml(label)}</span></label>`;

export function openExport(onNameChange) {
  const units = reviewedUnits();
  let pages = reviewPages(hiddenUnits);
  const cache = new Map();
  let type = lastType;
  let page = 0;
  let latest = 0; // 只显示最后一次请求的结果
  let shown = null;
  let timer;

  const dialog = openDialog({
    title: '导出',
    className: 'export-dialog',
    onClose: () => {
      latest = -1;
      clearTimeout(timer);
    },
    content: `
      <div class="segments">
        <button type="button" data-type="ranking">喜好表</button>
        <button type="button" data-type="review">乐评表</button>
      </div>
      <div class="preview">
        <img alt="" draggable="false" hidden>
        <p role="status"></p>
        <button type="button" class="secondary" id="retry" hidden>重试</button>
      </div>
      <div class="pager">
        <button type="button" class="icon-button" id="previous" aria-label="上一张"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg></button>
        <span class="muted" id="pageNumber"></span>
        <button type="button" class="icon-button" id="next" aria-label="下一张"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg></button>
      </div>
      <label class="field"><span>昵称</span>${nameInput('')}</label>
      <details class="unit-filter" id="unitFilter">
        <summary><span>组合</span><span class="muted"><span id="unitCount"></span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></span></summary>
        ${units.map(unit => unitOption(unit.id, unit.name)).join('')}
        ${unitOption('all', '全选')}
      </details>
      <label class="field" id="emptyField"><span>显示空位</span><input type="checkbox" role="switch"></label>
      <div class="dialog-actions">
        <span class="muted touch-only">长按图片也能保存</span>
        <button type="button" class="primary" id="save" disabled>保存图片</button>
      </div>`,
  });
  if (!dialog) return;

  const $ = selector => dialog.querySelector(selector);
  const view = $('.preview');
  const image = $('.preview img');
  const status = $('.preview p');
  const showEmpty = $('[role=switch]');

  function draw() {
    if (type === 'ranking') return drawRanking(showEmpty.checked);
    return pages.length ? drawReviewPage(pages[page], getPerson()) : null;
  }

  function emptyMessage() {
    if (type === 'ranking') return '还没有选歌';
    return units.length ? '还没有选组合' : '还没有点评哦～';
  }

  function show(message, result = null) {
    shown = result;
    status.textContent = message;
    status.hidden = !message;
    image.hidden = !result;
    if (result) image.src = result.url;
    $('#save').disabled = !result;
    $('#retry').hidden = true;
  }

  async function render() {
    clearTimeout(timer);
    const request = ++latest;
    const key = JSON.stringify([type, page, showEmpty.checked, getPerson(), [...hiddenUnits].sort()]);
    view.toggleAttribute('data-busy', !cache.has(key));
    if (cache.has(key)) return show('', cache.get(key));
    // 有旧图时先留着，避免预览区闪烁。
    if (!shown) show('正在生成……');
    $('#save').disabled = true;
    try {
      const drawn = await draw();
      const result = drawn && { ...drawn, url: await toDataUrl(drawn.blob) };
      if (request !== latest) return;
      if (!result) show(emptyMessage());
      else if (result.missing) {
        show(`有 ${result.missing} 张图没加载出来`, result);
        $('#retry').hidden = false;
      } else {
        cache.set(key, result);
        show('', result);
      }
    } catch {
      if (request !== latest) return;
      show('生成失败');
      $('#retry').hidden = false;
    }
    view.removeAttribute('data-busy');
  }

  function update() {
    dialog.querySelectorAll('[data-type]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.type === type));
    });
    $('#emptyField').hidden = type !== 'ranking';
    $('#unitFilter').hidden = type !== 'review' || units.length < 2;
    $('.pager').hidden = type !== 'review' || pages.length < 2;
    $('#pageNumber').textContent = `${page + 1} / ${pages.length}`;
    $('#previous').disabled = page === 0;
    $('#next').disabled = page >= pages.length - 1;
    image.alt = type === 'ranking' ? RANKING_TITLE : `${REVIEW_TITLE}，第 ${page + 1} 张`;
    render();
  }

  function goTo(next) {
    if (type !== 'review' || next < 0 || next >= pages.length) return;
    page = next;
    update();
  }

  $('.segments').onclick = event => {
    const next = event.target.closest('[data-type]')?.dataset.type;
    if (!next || next === type) return;
    type = lastType = next;
    shown = null;
    update();
  };
  showEmpty.onchange = render;

  const boxes = [...dialog.querySelectorAll('.unit-filter input')];
  const allBox = boxes.pop();
  function updateFilter() {
    const count = units.filter(unit => !hiddenUnits.has(unit.id)).length;
    boxes.forEach(box => (box.checked = !hiddenUnits.has(box.value)));
    allBox.checked = count === units.length;
    allBox.indeterminate = count > 0 && count < units.length;
    $('#unitCount').textContent = allBox.checked ? '全部' : `已选 ${count} / ${units.length}`;
  }
  $('#unitFilter').onchange = ({ target }) => {
    for (const box of target === allBox ? boxes : [target]) {
      if (target.checked) hiddenUnits.delete(box.value);
      else hiddenUnits.add(box.value);
    }
    pages = reviewPages(hiddenUnits);
    page = Math.max(0, Math.min(page, pages.length - 1));
    updateFilter();
    update();
  };
  updateFilter();
  watchName($('[name=nickname]'), name => {
    if (name === getPerson()) return;
    setPerson(name);
    onNameChange();
    $('#save').disabled = true;
    latest++;
    clearTimeout(timer);
    timer = setTimeout(render, REDRAW_DELAY);
  });
  $('#previous').onclick = () => goTo(page - 1);
  $('#next').onclick = () => goTo(page + 1);
  $('#retry').onclick = () => {
    shown = null;
    render();
  };
  $('#save').onclick = () => {
    const suffix = type === 'review' ? `_${String(page + 1).padStart(2, '0')}` : '';
    download(shown.blob, `${type === 'ranking' ? RANKING_TITLE : REVIEW_TITLE}${suffix}.jpg`);
  };

  // 左右滑动翻页。
  let start = null;
  view.addEventListener('pointerdown', event => {
    start = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY } : null;
  });
  view.addEventListener('pointercancel', () => (start = null));
  view.addEventListener('pointerup', event => {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy) * 1.2) goTo(page - Math.sign(dx));
  });

  update();
}
