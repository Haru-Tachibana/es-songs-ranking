import { allUnits } from '../catalog.js';
import { closeDialog, openDialog } from '../components/dialog.js';
import { toast } from '../components/toast.js';
import { escapeHtml } from '../dom.js';
import { clearPicks, getPicks, restorePicks } from '../store.js';

// 直接清空，不再确认；点错了可以撤销。
export function clearWithUndo(units, onChange) {
  const cleared = clearPicks(units);
  onChange();
  toast(`已清空${units.length === 1 ? ` ${units[0].name}` : ` ${units.length} 个组合的排名`}`, {
    duration: 6000,
    action: {
      label: '撤销',
      onClick: () => {
        restorePicks(cleared);
        onChange();
      },
    },
  });
}

const option = (value, label, count = '') =>
  `<label class="option"><input type="checkbox" value="${value}"><span>${escapeHtml(label)}</span><span class="muted">${count}</span></label>`;

export function openClearRanking(onChange) {
  const units = allUnits.filter(unit => getPicks(unit).length);
  const dialog = openDialog({
    title: '清空排名',
    content: `
      <div class="options">
        ${option('all', '全选')}
        ${units.map(unit => option(unit.id, unit.name, `${getPicks(unit).length} 首`)).join('')}
      </div>
      <div class="dialog-actions"><button type="button" class="primary" disabled>清空</button></div>`,
  });
  if (!dialog) return;
  const [all, ...boxes] = dialog.querySelectorAll('input');
  const submit = dialog.querySelector('.primary');
  const chosen = () => units.filter((_, i) => boxes[i].checked);
  dialog.querySelector('.options').onchange = event => {
    if (event.target === all) boxes.forEach(box => (box.checked = all.checked));
    const count = chosen().length;
    all.checked = count === units.length;
    all.indeterminate = count > 0 && count < units.length;
    submit.disabled = !count;
  };
  submit.onclick = () => {
    const targets = chosen();
    closeDialog();
    clearWithUndo(targets, onChange);
  };
}
