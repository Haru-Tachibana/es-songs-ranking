import { $, escapeHtml } from '../dom.js';

export function showDialog(content) {
  $('dialog').innerHTML = content;
  $('modal').hidden = false;
  setTimeout(() => $('dialog').querySelector('input,button,a')?.focus(), 0);
}

export function closeDialog() {
  $('modal').hidden = true;
  $('dialog').innerHTML = '';
}

export function confirmAction(message, onConfirm) {
  showDialog(`
    <h2 id="modalTitle">请确认</h2>
    <p>${escapeHtml(message)}</p>
    <div class="actions">
      <button class="soft" id="cancelConfirm">取消</button>
      <button class="primary" id="acceptConfirm">确定</button>
    </div>`);
  $('cancelConfirm').onclick = closeDialog;
  $('acceptConfirm').onclick = () => {
    closeDialog();
    onConfirm();
  };
}

$('modal').addEventListener('click', event => {
  if (event.target === $('modal')) closeDialog();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('modal').hidden) closeDialog();
});
