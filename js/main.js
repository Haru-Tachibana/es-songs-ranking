import { agencies, allUnits, getUnit, others, pickLimit } from './catalog.js';
import { confirmAction } from './components/dialog.js';
import { watchCovers } from './components/song-row.js';
import { $ } from './dom.js';
import { openRankingExport } from './export/ranking-sheet.js';
import { openReviewExport } from './export/review-gallery.js';
import { openClearCategory } from './features/clear-category.js';
import { openLegal } from './features/legal.js';
import { openNameDialog } from './features/name.js';
import { openReview } from './features/review.js';
import { clearPicks, getPerson, getPicks, hasSavedPerson, togglePick } from './store.js';
import { agencyView } from './views/agency.js';
import { homeView } from './views/home.js';
import { refreshUnitView, unitView } from './views/unit.js';

const screen = $('screen');
const page = { group: null, parent: null, unit: null };

function renderSummary() {
  const units = allUnits.map(unit => ({ picked: getPicks(unit).length, limit: pickLimit(unit) }));
  const picked = units.reduce((total, unit) => total + unit.picked, 0);
  const possible = units.reduce((total, unit) => total + unit.limit, 0);
  const completed = units.filter(unit => unit.limit && unit.picked >= unit.limit).length;
  $('progressText').textContent = `已选 ${picked} 首 · ${completed} 个分类完成`;
  $('bar').style.width = `${possible ? (picked / possible) * 100 : 0}%`;
  $('personText').textContent = `填表人：${getPerson()}`;
  $('subtitle').textContent = `${getPerson()}严选各组合活动单曲TOP`;
}

function currentView() {
  if (!page.group) return homeView();
  if (!page.unit) return agencyView(page.group);
  return unitView(page.group, page.parent, page.unit);
}

function render({ animate = true } = {}) {
  renderSummary();
  $('homeClearWrap').hidden = $('siteLegal').hidden = page.group !== null;
  screen.innerHTML = currentView();
  screen.classList.remove('screen');
  if (animate) {
    void screen.offsetWidth;
    screen.classList.add('screen');
  }
  watchCovers(screen);
}

function refresh() {
  if (!page.unit) return render({ animate: false });
  renderSummary();
  refreshUnitView(screen, page.unit);
}

function go(group = null, unit = null) {
  Object.assign(page, { group, parent: unit, unit });
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

const actions = {
  home: () => go(),
  back: () => go(page.group === others ? null : page.group),
  agency: id => go(agencies.find(agency => agency.id === id)),
  other: id => go(others, getUnit(id)),
  unit: id => go(page.group, getUnit(id)),
  tab: id => {
    page.unit = getUnit(id);
    render();
  },
  rank: id => {
    togglePick(id);
    refresh();
  },
  'clear-category': type => openClearCategory(type, refresh),
  'clear-unit': id => {
    const unit = getUnit(id);
    confirmAction(`是否清除已选择的${unit.name}歌曲`, () => {
      clearPicks([unit]);
      refresh();
    });
  },
};

function clearAll() {
  clearPicks(allUnits);
  refresh();
}

screen.addEventListener('click', event => {
  const review = event.target.closest('.review-btn');
  if (review) return openReview(review);
  const button = event.target.closest('[data-action]');
  if (button) actions[button.dataset.action](button.dataset.key);
});
// 点歌名时不抢焦点，避免页面跳动。
screen.addEventListener('mousedown', event => {
  if (event.target.closest('.name') && event.button === 0) event.preventDefault();
});
// 图片的 error 事件不冒泡，要在捕获阶段监听。
screen.addEventListener(
  'error',
  event => {
    const image = event.target;
    if (image.dataset.fallback) return image.replaceWith(image.dataset.fallback);
    const note = document.createElement('span');
    note.className = 'note';
    note.textContent = '♫';
    image.replaceWith(note);
  },
  true,
);

$('homeBtn').onclick = () => go();
$('clearAllBtn').onclick = () => confirmAction('是否清除目前已选择的全部歌曲', clearAll);
$('resetRank').onclick = () => {
  if (confirm('清空所有组合的排名？')) clearAll();
};
$('nameBtn').onclick = () => openNameDialog(renderSummary);
$('exportBtn').onclick = openRankingExport;
$('reviewExport').onclick = openReviewExport;
$('legalBtn').onclick = openLegal;

render();
if (!hasSavedPerson()) openNameDialog(renderSummary);
