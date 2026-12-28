import { closeDialog, showDialog } from '../components/dialog.js';
import { toast } from '../components/toast.js';
import { $, download, prefersReducedMotion } from '../dom.js';
import { getPerson } from '../store.js';
import { missingText } from './canvas.js';
import { REVIEW_TITLE, drawReviewPage, reviewPages } from './review-sheet.js';

const MAX_DOTS = 7;

export function openReviewExport() {
  const pages = reviewPages();
  if (!pages.length) return toast('还没有点评哦～');

  const author = getPerson();
  const total = pages.length;
  const dialog = $('dialog');
  dialog.classList.add('review-gallery');
  showDialog(`
    <h2 id="modalTitle">评语表预览</h2>
    <div class="sheet-track${total > 1 ? ' has-pages' : ''}">
      <button type="button" class="hero-back sheet-arrow" id="sheetPrev" aria-label="上一张" hidden>‹</button>
      <div id="sheetView"><span class="muted" id="sheetWait">正在生成…</span><img id="sheetImage" alt="评语表" draggable="false" hidden></div>
      <button type="button" class="hero-back sheet-arrow" id="sheetNext" aria-label="下一张" hidden>›</button>
    </div>
    <div id="sheetDots"></div>
    <div id="sheetPage"></div>
    <div class="actions">
      <button class="soft" id="sheetClose">关闭</button>
      <button class="primary" disabled id="sheetSave">导出当前 JPG</button>
    </div>`);

  const view = $('sheetView');
  const image = $('sheetImage');
  const wait = $('sheetWait');
  const saveButton = $('sheetSave');
  const dots = $('sheetDots');
  const ready = new Map();
  const failed = new Set();
  let index = 0;
  let direction = 0;
  let busy = false;
  let closed = false;

  // 弹窗可能被 Esc、点背景或别的弹窗关掉，统一在这里收尾。
  const observer = new MutationObserver(() => {
    if ($('modal').hidden || !view.isConnected) dispose();
  });
  observer.observe($('modal'), { attributes: true, attributeFilter: ['hidden'] });
  observer.observe(dialog, { childList: true });

  function dispose() {
    if (closed) return;
    closed = true;
    observer.disconnect();
    dialog.classList.remove('review-gallery');
    for (const { url } of ready.values()) URL.revokeObjectURL(url);
    ready.clear();
  }

  function showControls() {
    $('sheetPrev').hidden = index === 0;
    $('sheetNext').hidden = index === total - 1;
    dots.replaceChildren();
    if (total === 1) {
      dots.style.display = 'none';
      return;
    }
    const first = Math.max(0, Math.min(index - 3, total - MAX_DOTS));
    for (let i = first; i < Math.min(first + MAX_DOTS, total); i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-current', String(i === index));
      dot.setAttribute('aria-label', `第 ${i + 1} 张`);
      dot.onclick = () => goTo(i);
      dots.append(dot);
    }
    $('sheetPage').textContent = total > MAX_DOTS ? `${index + 1} / ${total}` : '';
  }

  function showSheet() {
    const sheet = ready.get(index);
    image.hidden = !sheet;
    wait.hidden = Boolean(sheet);
    saveButton.disabled = !sheet;
    if (!sheet) {
      wait.textContent = failed.has(index) ? '该页生成失败，请关闭后重试' : '正在生成…';
      return;
    }
    image.alt = `${REVIEW_TITLE} · 第 ${index + 1} 张`;
    image.src = sheet.url;
    if (sheet.missing) toast(missingText(sheet.missing), 6000);
    if (direction && image.animate && !prefersReducedMotion()) {
      image.animate(
        [
          { transform: `translateX(${direction * 24}%)`, opacity: 0.3 },
          { transform: 'translateX(0)', opacity: 1 },
        ],
        { duration: 210, easing: 'ease-out' },
      );
    }
    direction = 0;
  }

  // 先生成当前页，再依次生成其余页。
  async function renderNext() {
    if (closed || busy) return;
    const pending = i => !ready.has(i) && !failed.has(i);
    const next = pending(index) ? index : pages.findIndex((_, i) => pending(i));
    if (next < 0) return;
    busy = true;
    try {
      const { blob, missing } = await drawReviewPage(pages[next], author);
      if (closed) return;
      ready.set(next, { blob, missing, url: URL.createObjectURL(blob) });
    } catch {
      failed.add(next);
    } finally {
      busy = false;
    }
    if (closed) return;
    if (index === next) showSheet();
    setTimeout(renderNext, 65);
  }

  function goTo(next) {
    if (closed || next < 0 || next >= total || next === index) return;
    direction = Math.sign(next - index);
    index = next;
    showControls();
    showSheet();
    renderNext();
  }

  let start = null;
  view.addEventListener('pointerdown', event => {
    if (total < 2 || !event.isPrimary || event.button !== 0) return;
    start = { x: event.clientX, y: event.clientY, id: event.pointerId };
    view.setPointerCapture(event.pointerId);
  });
  view.addEventListener('pointercancel', () => (start = null));
  view.addEventListener('pointerup', event => {
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy) * 1.2) goTo(index - Math.sign(dx));
  });

  $('sheetPrev').onclick = () => goTo(index - 1);
  $('sheetNext').onclick = () => goTo(index + 1);
  $('sheetClose').onclick = closeDialog;
  saveButton.onclick = () => {
    const sheet = ready.get(index);
    if (sheet) download(sheet.blob, `${REVIEW_TITLE}_${String(index + 1).padStart(2, '0')}.jpg`);
  };

  showControls();
  showSheet();
  renderNext();
}
