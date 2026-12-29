import { closeDialog, openDialog } from '../components/dialog.js';
import { escapeHtml } from '../dom.js';
import { clampName, getPerson, setPerson } from '../store.js';

export const nameInput = attributes =>
  `<input type="text" name="nickname" value="${escapeHtml(getPerson())}" placeholder="选填，最多 15 个字" autocomplete="off" enterkeyhint="done" ${attributes}>`;

// 输入法选字期间不处理，选完再截断。
export function watchName(input, onInput) {
  const update = () => {
    const name = clampName(input.value);
    if (name !== input.value) input.value = name;
    onInput?.(name);
  };
  input.addEventListener('input', event => {
    if (!event.isComposing) update();
  });
  input.addEventListener('compositionend', update);
}

export function openNameDialog(onSaved, { onClose } = {}) {
  const dialog = openDialog({
    title: '昵称',
    onClose,
    content: `
      <form>
        ${nameInput('aria-labelledby="dialogTitle" autofocus')}
        <div class="dialog-actions"><button class="primary">保存</button></div>
      </form>`,
  });
  if (!dialog) return;
  const input = dialog.querySelector('input');
  watchName(input);
  dialog.querySelector('form').onsubmit = event => {
    event.preventDefault();
    setPerson(input.value);
    closeDialog();
    onSaved();
  };
}

// 第一次打开网站时问一次。跳过也会记下来，以后不再问。
export function welcome(onSaved) {
  openNameDialog(onSaved, { onClose: () => setPerson(getPerson()) });
}
