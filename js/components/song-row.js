import { getSong } from '../catalog.js';
import { escapeHtml } from '../dom.js';
import { getPicks, hasReview } from '../store.js';

const reviewIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.7C18.75 1.7 23 5.35 23 10.95C23 16.3 18.46 19.86 12.15 19.86Q11.04 19.86 10.1 19.68Q7.56 21.92 4.57 22.05Q3.75 22.08 4.19 21.31Q5.05 19.98 5.1 18.15C2.5 16.54 1 14.19 1 10.95C1 5.47 5.25 1.7 12 1.7Z"/><g><circle cx="7.6" cy="11" r="1.12"/><circle cx="12" cy="11" r="1.12"/><circle cx="16.4" cy="11" r="1.12"/></g></svg>';

const reviewLabel = song => `${hasReview(song.id) ? '编辑' : '添加'}评语：${song.title}`;

export function songRow(song) {
  const performer =
    song.performer && !song.unit.hidePerformer ? `<small>${escapeHtml(song.performer)}</small>` : '';
  return `
    <div class="song" data-id="${song.id}">
      <button type="button" class="pick" data-action="pick" data-key="${song.id}">
        <img class="cover" src="${escapeHtml(song.cover)}" alt="" width="48" height="48" loading="lazy">
        <span class="song-text"><strong>${escapeHtml(song.title)}</strong><small lang="ja">${escapeHtml(song.original)}</small>${performer}</span>
        <span class="rank"></span>
      </button>
      <button type="button" class="icon-button review-button" data-action="review" data-key="${song.id}" aria-haspopup="dialog">${reviewIcon}</button>
    </div>`;
}

export function refreshSongRow(row) {
  const song = getSong(row.dataset.id);
  const index = getPicks(song.unit).indexOf(song.id);
  const picked = index >= 0;
  row.classList.toggle('picked', picked);
  row.querySelector('.pick').setAttribute('aria-pressed', String(picked));
  row.querySelector('.rank').textContent = picked ? `TOP ${index + 1}` : '';
  const review = row.querySelector('.review-button');
  review.classList.toggle('has-review', hasReview(song.id));
  review.setAttribute('aria-label', reviewLabel(song));
}
