import { $ } from '../dom.js';

let timer;

export function toast(text, duration = 2800) {
  const element = $('toast');
  element.textContent = text;
  element.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (element.hidden = true), duration);
}
