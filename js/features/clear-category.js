import { agencies, others, withSubunits } from '../catalog.js';
import { closeDialog, showDialog } from '../components/dialog.js';
import { toast } from '../components/toast.js';
import { $, escapeHtml } from '../dom.js';
import { clearPicks, getPicks } from '../store.js';

export function openClearCategory(type, onCleared) {
  const isAgency = type === 'agencies';
  const title = isAgency ? '事务所' : others.name;
  const items = isAgency
    ? agencies.map(({ id, name, units }) => ({ id, name, units: units.flatMap(withSubunits) }))
    : others.units.map(unit => ({ id: unit.id, name: unit.name, units: withSubunits(unit) }));
  const options = items.map(item => {
    const count = item.units.reduce((total, unit) => total + getPicks(unit).length, 0);
    return `<label class="category-option"><input type="checkbox" name="clearCategory" value="${item.id}"><span class="category-name">${escapeHtml(item.name)}</span><span class="category-count">已选 ${count} 首</span></label>`;
  });
  showDialog(`
    <h2 id="modalTitle">清除所选类别中歌曲</h2>
    <p class="muted">请选择需要清除的${title}（可多选）。确定后，仅清除选中类别中的歌曲排名。</p>
    <div class="category-options">${options.join('')}</div>
    <div class="actions">
      <button type="button" class="soft" id="cancelCategoryClear">取消</button>
      <button type="button" class="primary" id="confirmCategoryClear" disabled>确定</button>
    </div>`);

  const checkedIds = () =>
    [...$('dialog').querySelectorAll('input[name="clearCategory"]:checked')].map(input => input.value);
  $('dialog').querySelector('.category-options').onchange = () => {
    $('confirmCategoryClear').disabled = !checkedIds().length;
  };
  $('cancelCategoryClear').onclick = closeDialog;
  $('confirmCategoryClear').onclick = () => {
    const ids = checkedIds();
    clearPicks(items.filter(item => ids.includes(item.id)).flatMap(item => item.units));
    closeDialog();
    onCleared();
    toast('已清除所选类别中的歌曲');
  };
}
