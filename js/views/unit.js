import { getSongs, getUnit, others, pickLimit, withSubunits } from '../catalog.js';
import { refreshSongRow, songRow } from '../components/song-row.js';
import { logoMark } from '../components/tile.js';
import { escapeHtml } from '../dom.js';
import { getPicks } from '../store.js';
import { historicalTag } from './agency.js';

const tabText = unit => `${unit.name} · ${getPicks(unit).length}/${pickLimit(unit)}`;
const pickedText = unit => `已选 ${getPicks(unit).length} / ${pickLimit(unit)}`;

function tabs(parent, current) {
  if (!parent.subunits) return '';
  const buttons = withSubunits(parent).map(
    unit =>
      `<button class="${unit === current ? 'active' : ''}" data-action="tab" data-key="${unit.id}">${escapeHtml(tabText(unit))}</button>`,
  );
  return `<div class="tabs">${buttons.join('')}</div>`;
}

// parent 是从列表点进来的组合，unit 是当前显示的组合；只有切到小队时两者不同。
export function unitView(group, parent, unit) {
  const back = group === others ? '返回首页' : '返回组合选择';
  return `
    <div class="hero" style="--tone:${unit.color}">
      <button class="hero-back" data-action="back" aria-label="${back}" title="${back}">‹</button>
      ${logoMark(unit.logo, unit.name)}${historicalTag(unit)}
    </div>
    ${tabs(parent, unit)}
    <div class="sectionhead">
      <div class="section-left">
        <span class="muted">${unit.songs.length} 首</span>
        <button class="soft clear-unit-btn" data-action="clear-unit" data-key="${unit.id}">取消已选择歌曲</button>
      </div>
      <span class="sub">${pickedText(unit)}</span>
    </div>
    <div class="songs">${getSongs(unit).map(songRow).join('')}</div>
    <p class="statusline">点击歌名选择或取消，取消后名次自动递补。</p>`;
}

export function refreshUnitView(screen, unit) {
  screen.querySelectorAll('.song').forEach(refreshSongRow);
  screen.querySelector('.sectionhead .sub').textContent = pickedText(unit);
  screen.querySelectorAll('.tabs button').forEach(button => {
    button.textContent = tabText(getUnit(button.dataset.key));
  });
}
