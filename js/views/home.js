import { groups } from '../catalog.js';
import { unitTile } from '../components/tile.js';
import { escapeHtml } from '../dom.js';
import { hasAnyPicks } from '../store.js';

const groupSection = group => `
  <section class="group">
    <h2>${group.logo ? `<img class="agency-logo" src="${escapeHtml(group.logo)}" alt="">` : ''}${escapeHtml(group.name)}</h2>
    <div class="tiles">${group.units.map(unitTile).join('')}</div>
  </section>`;

export const homeView = () => `
  ${groups.map(groupSection).join('')}
  ${hasAnyPicks() ? '<button type="button" class="text-button clear-ranking" data-action="clear-ranking">清空排名</button>' : ''}`;
