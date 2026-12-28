import { escapeHtml } from '../dom.js';
import { getSong, pickLimit } from '../catalog.js';
import { getPicks, hasReview } from '../store.js';

const reviewIcon = document.querySelector('#reviewMorph svg').outerHTML;
const coverColors = new Map();

export const reviewLabel = song => `${hasReview(song.id) ? '编辑' : '添加'}歌曲评语 ${song.title}`;

function rankState(song) {
  const picks = getPicks(song.unit);
  const index = picks.indexOf(song.id);
  return {
    picked: index >= 0,
    disabled: index < 0 && picks.length >= pickLimit(song.unit),
    label: index >= 0 ? `TOP ${index + 1}` : '—',
  };
}

export function songRow(song) {
  const { picked, disabled, label } = rankState(song);
  const color = coverColors.get(song.cover) ?? song.unit.color;
  const performer =
    song.performer && !song.unit.hidePerformer
      ? `<small class="extra-performer">${escapeHtml(song.performer)}</small>`
      : '';
  return `
    <div class="song" data-id="${song.id}">
      <div class="cover" style="--tone:${color}"><img src="${escapeHtml(song.cover)}" alt="${escapeHtml(song.title)} 封面" loading="lazy" data-cover></div>
      <div class="song-info">
        <button class="name ${picked ? 'selected' : ''}" style="--tone:${color}" data-action="rank" data-key="${song.id}" ${disabled ? 'disabled' : ''} aria-pressed="${picked}"><strong>${escapeHtml(song.title)}</strong><small>${escapeHtml(song.original)}</small>${performer}</button>
        <button class="review-btn" ${hasReview(song.id) ? 'data-noted' : ''} type="button" aria-haspopup="dialog" aria-controls="reviewLayer" aria-label="${escapeHtml(reviewLabel(song))}">${reviewIcon}</button>
      </div>
      <span class="rank ${picked ? 'on' : ''}">${label}</span>
    </div>`;
}

export function refreshSongRow(row) {
  const { picked, disabled, label } = rankState(getSong(row.dataset.id));
  const name = row.querySelector('.name');
  const rank = row.querySelector('.rank');
  name.classList.toggle('selected', picked);
  name.disabled = disabled;
  name.setAttribute('aria-pressed', String(picked));
  rank.classList.toggle('on', picked);
  rank.textContent = label;
}

// 取封面里有颜色的像素求平均，跳过接近灰、黑、白的部分。
function averageColor(image) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, 16, 16);
  const pixels = context.getImageData(0, 0, 16, 16).data;
  const total = [0, 0, 0];
  let count = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const rgb = pixels.slice(i, i + 3);
    const max = Math.max(...rgb);
    const min = Math.min(...rgb);
    if (pixels[i + 3] < 128 || max - min < 22 || max < 50 || min > 235) continue;
    rgb.forEach((value, channel) => (total[channel] += value));
    count++;
  }
  if (!count) return null;
  return '#' + total.map(sum => Math.round(sum / count).toString(16).padStart(2, '0')).join('');
}

function tintRow(image) {
  const row = image.closest('.song');
  const cover = row && getSong(row.dataset.id).cover;
  if (!cover) return;
  const color = coverColors.get(cover) ?? averageColor(image);
  if (!color) return;
  coverColors.set(cover, color);
  row.querySelectorAll('.cover,.name').forEach(element => element.style.setProperty('--tone', color));
}

export function watchCovers(container) {
  container.querySelectorAll('img[data-cover]').forEach(image => {
    if (!image.complete) image.addEventListener('load', () => tintRow(image), { once: true });
    else if (image.naturalWidth) tintRow(image);
  });
}
