import { pickLimit, withSubunits } from '../catalog.js';
import { unitTile } from '../components/tile.js';
import { escapeHtml } from '../dom.js';
import { getPicks } from '../store.js';

export const historicalTag = unit => (unit.historical ? '<span class="tag">历史组合</span>' : '');

const sum = (units, count) => units.reduce((total, unit) => total + count(unit), 0);

function pickCount(unit) {
  const units = withSubunits(unit);
  const picked = sum(units, u => getPicks(u).length);
  const songs = sum(units, u => u.songs.length);
  return `<span class="count">${picked} / ${sum(units, pickLimit)} · ${songs} 首</span>`;
}

export const agencyView = agency => `
  <div class="sectionhead">
    <button class="soft" data-action="home">‹ 全部事务所</button>
    <span class="sub">${escapeHtml(agency.short)}</span>
  </div>
  <div class="tiles">${agency.units.map(unit => unitTile(unit, historicalTag(unit) + pickCount(unit))).join('')}</div>`;
