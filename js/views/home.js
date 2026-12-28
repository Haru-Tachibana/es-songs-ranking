import { agencies, others } from '../catalog.js';
import { agencyTile, otherTile } from '../components/tile.js';

const heading = (title, key, className = '') => `
  <div class="sectionhead ${className} category-heading">
    <h2>${title}</h2>
    <button type="button" class="soft clear-category-btn" data-action="clear-category" data-key="${key}">清除所选类别中歌曲</button>
  </div>`;

export const homeView = () => `
  ${heading('事务所', 'agencies')}
  <div class="tiles">${agencies.map(agencyTile).join('')}</div>
  ${heading(others.name, 'others', 'other-heading')}
  <div class="tiles">${others.units.map(otherTile).join('')}</div>`;
