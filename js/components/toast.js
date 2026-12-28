import { $ } from '../dom.js';

let timer;

export function hideToast() {
  const element = $('toast');
  clearTimeout(timer);
  element.hidden = true;
  if (element.matches(':popover-open')) element.hidePopover();
}

// action: { label, onClick }，例如「撤销」。
export function toast(text, { action, duration = 3000 } = {}) {
  hideToast();
  const element = $('toast');
  const message = document.createElement('span');
  message.textContent = text;
  element.replaceChildren(message);
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action.label;
    button.onclick = () => {
      hideToast();
      action.onClick();
    };
    element.append(button);
  }
  element.hidden = false;
  // 作为 popover 显示，才不会被打开的弹窗盖住。
  element.showPopover?.();
  timer = setTimeout(hideToast, duration);
}
