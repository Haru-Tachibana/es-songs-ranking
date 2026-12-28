import { escapeHtml } from '../dom.js';

export function logoMark(logo, name) {
  const content = logo
    ? `<img src="${escapeHtml(logo)}" alt="${escapeHtml(name)}" data-fallback="${escapeHtml(name)}">`
    : escapeHtml(name);
  return `<span class="mark">${content}</span>`;
}

function tile({ color, action, key, label, className = '', content }) {
  return `<button class="tile ${className}" style="--tone:${color}" data-action="${action}" data-key="${escapeHtml(key)}" aria-label="${escapeHtml(label)}">${content}</button>`;
}

// 平时显示名称，悬停或触屏时显示 logo。
function namedLogo(name, short, logo) {
  const fullName = name === short ? '' : `<span class="muted">${escapeHtml(name)}</span>`;
  return `<span class="agency-copy"><span class="mark">${escapeHtml(short)}</span>${fullName}</span><span class="agency-logo">${logoMark(logo, short)}</span>`;
}

export const agencyTile = agency =>
  tile({
    color: agency.color,
    action: 'agency',
    key: agency.id,
    label: agency.name,
    className: 'agency-tile',
    content: namedLogo(agency.name, agency.short, agency.logo),
  });

export const otherTile = unit =>
  tile({
    color: unit.color,
    action: 'other',
    key: unit.id,
    label: unit.name,
    className: unit.logo ? 'agency-tile' : `other-tile${unit.serifName ? ' serif' : ''}`,
    content: unit.logo ? namedLogo(unit.name, unit.name, unit.logo) : logoMark(null, unit.name),
  });

export const unitTile = (unit, extra) =>
  tile({
    color: unit.color,
    action: 'unit',
    key: unit.id,
    label: unit.name,
    content: logoMark(unit.logo, unit.name) + extra,
  });
