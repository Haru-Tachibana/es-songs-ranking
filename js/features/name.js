import { closeDialog, showDialog } from '../components/dialog.js';
import { $, escapeHtml } from '../dom.js';
import { NAME_LIMIT, clampName, getPerson, hasSavedPerson, setPerson } from '../store.js';

export function openNameDialog(onSaved) {
  showDialog(`
    <h2 id="modalTitle">填表人：</h2>
    <input id="nameInput" type="text" value="${escapeHtml(getPerson())}" placeholder="输入昵称（选填）" autocomplete="off">
    <p class="muted" id="nameCount"></p>
    <p class="muted">无需选完所有组合，只选择部分组合也可以直接导出喜好表。</p>
    <div class="actions">
      <button class="soft" id="skipName">关闭</button>
      <button class="primary" id="saveName">确认</button>
    </div>`);
  const input = $('nameInput');
  const limit = () => {
    input.value = clampName(input.value);
    $('nameCount').textContent = `${Array.from(input.value).length}/${NAME_LIMIT}`;
  };
  limit();
  input.oninput = limit;
  $('skipName').onclick = () => {
    if (!hasSavedPerson()) setPerson(getPerson());
    closeDialog();
  };
  $('saveName').onclick = () => {
    setPerson(input.value);
    onSaved();
    closeDialog();
  };
  input.onkeydown = event => {
    if (event.key === 'Enter') $('saveName').click();
  };
}
