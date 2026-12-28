import { getSong, groups, others, pickLimit, withSubunits } from '../catalog.js';
import { closeDialog, showDialog } from '../components/dialog.js';
import { toast } from '../components/toast.js';
import { $, download } from '../dom.js';
import { getPerson, getPicks } from '../store.js';
import { createCanvas, fillRounded, loadImages, missingText, toJpeg } from './canvas.js';

const TITLE = '个人向es歌曲喜好表';
const WIDTH = 1320;
const COLUMNS = 3;
const ROW = 104;
const COVER = 53;

function fillEllipsis(ctx, text, x, y, max) {
  let fitted = text;
  while (ctx.measureText(fitted).width > max && fitted.length > 1) fitted = Array.from(fitted).slice(0, -1).join('');
  if (fitted !== text) fitted = Array.from(fitted).slice(0, -1).join('') + '…';
  ctx.fillText(fitted, x, y);
}

function fillTitle(ctx, title, x, y, max) {
  ctx.font = '500 22px sans-serif';
  const lines = [''];
  for (const char of title) {
    const line = lines.at(-1);
    if (line && ctx.measureText(line + char).width > max) lines.push(char);
    else lines[lines.length - 1] = line + char;
  }
  if (lines.length === 1) return ctx.fillText(title, x, y + 13);
  ctx.fillText(lines[0], x, y);
  fillEllipsis(ctx, lines.slice(1).join(''), x, y + 27, max);
}

function drawUnitName(ctx, unit, logo, cy) {
  if (logo) {
    const maxWidth = unit.exportLogoWidth?.ranking ?? 210;
    const scale = Math.min(maxWidth / logo.naturalWidth, 60 / logo.naturalHeight);
    const width = logo.naturalWidth * scale;
    const height = logo.naturalHeight * scale;
    ctx.drawImage(logo, 165 - width / 2, cy - height / 2, width, height);
    return;
  }
  ctx.save();
  ctx.fillStyle = unit.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = unit.serifName ? '600 24px Georgia,"Times New Roman",serif' : '500 24px sans-serif';
  ctx.fillText(unit.name, 165, cy);
  ctx.restore();
}

function drawEmptySlot(ctx, x, y) {
  fillRounded(ctx, x, y + 30, COVER, COVER, 7, '#f3eee6');
  ctx.save();
  ctx.strokeStyle = '#ded3c3';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.roundRect(x, y + 30, COVER, COVER, 7);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#c1b5a3';
  ctx.font = '20px sans-serif';
  ctx.fillText('—', x + 65, y + 59);
}

function drawSlot(ctx, index, song, cover, x, y) {
  ctx.fillStyle = '#a28c6c';
  ctx.font = '600 15px sans-serif';
  ctx.fillText(`TOP ${index + 1}`, x, y + 24);
  if (!song) return drawEmptySlot(ctx, x, y);
  if (cover) ctx.drawImage(cover, x, y + 30, COVER, COVER);
  else {
    fillRounded(ctx, x, y + 30, COVER, COVER, 7, '#eee6da');
    ctx.fillStyle = '#a89b86';
    ctx.font = '23px sans-serif';
    ctx.fillText('♫', x + 15, y + 64);
  }
  ctx.fillStyle = '#574d40';
  fillTitle(ctx, song.title, x + 65, y + 49, 243);
}

// showEmpty 为 true 时，没选歌的组合和空名次也画出来。没有内容时返回 null。
async function drawRanking(showEmpty) {
  const slots = unit => (showEmpty ? pickLimit(unit) : getPicks(unit).length);
  const rows = unit => Math.ceil(slots(unit) / COLUMNS);
  const sections = groups
    .map(group => ({ group, units: group.units.flatMap(withSubunits).filter(slots) }))
    .filter(section => section.units.length);
  if (!sections.length) return null;

  const units = sections.flatMap(section => section.units);
  const songs = units.flatMap(getPicks).map(getSong);
  const { images, missing } = await loadImages([
    ...songs.map(song => song.cover),
    ...units.map(unit => unit.logo),
  ]);

  const hasAgencies = sections.some(({ group }) => group !== others);
  const height =
    185 + (hasAgencies ? 48 : 0) + sections.length * 58 + units.reduce((total, unit) => total + ROW * rows(unit), 0);
  const scale = Math.min(2, Math.sqrt(16000000 / (WIDTH * height)));
  const { canvas, ctx } = createCanvas(WIDTH, height, scale);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#574d40';
  ctx.font = '600 47px sans-serif';
  ctx.fillText(TITLE, WIDTH / 2, 76);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8b7d6a';
  ctx.font = '24px sans-serif';
  ctx.fillText(`填表人：${getPerson()}`, WIDTH - 58, 119);
  ctx.textAlign = 'left';

  let y = 152;
  if (hasAgencies) {
    ctx.fillStyle = '#574d40';
    ctx.font = '600 29px sans-serif';
    ctx.fillText('事务所', 50, y + 32);
    y += 48;
  }
  for (const { group, units } of sections) {
    ctx.fillStyle = group === others ? '#574d40' : '#8b7d6a';
    ctx.font = group === others ? '600 29px sans-serif' : '600 22px sans-serif';
    ctx.fillText(group.name, 50, y + 32);
    y += 58;
    for (const unit of units) {
      const boxHeight = 94 + ROW * (rows(unit) - 1);
      fillRounded(ctx, 40, y, 1240, boxHeight, 14, '#fffcf7');
      drawUnitName(ctx, unit, images.get(unit.logo), y + boxHeight / 2);
      const picks = getPicks(unit).map(getSong);
      for (let i = 0; i < slots(unit); i++) {
        const x = 295 + (i % COLUMNS) * 322;
        const top = y + ROW * Math.floor(i / COLUMNS);
        drawSlot(ctx, i, picks[i], images.get(picks[i]?.cover), x, top);
      }
      y += ROW * rows(unit);
    }
  }
  return { blob: await toJpeg(canvas, 0.98), missing };
}

function showResult({ blob, missing }) {
  showDialog(`
    <h2 id="modalTitle">喜好表已生成</h2>
    <p class="muted">${missing ? missingText(missing) : '长按图片保存（iOS），或点击下方下载。'}</p>
    <img class="previewimg" id="jpgPreview" alt="${TITLE}">
    <div class="actions">
      <button class="soft" id="closeModal">关闭</button>
      <button class="primary" id="saveJpg">保存 JPG</button>
    </div>`);
  // iOS 长按保存需要 data URL，blob URL 存不了。
  const reader = new FileReader();
  reader.onload = () => {
    if ($('jpgPreview')) $('jpgPreview').src = reader.result;
  };
  reader.readAsDataURL(blob);
  $('closeModal').onclick = closeDialog;
  $('saveJpg').onclick = () => download(blob, `${TITLE}.jpg`);
}

export function openRankingExport() {
  showDialog(`
    <h2 id="modalTitle">导出喜好表</h2>
    <p class="muted">请选择喜好表的显示方式。</p>
    <div class="category-options">
      <label class="category-option"><input type="radio" name="exportMode" value="selected" checked><span class="category-name"><strong>仅显示已选内容</strong><br><span class="muted">隐藏未选组合与空白TOP名次</span></span></label>
      <label class="category-option"><input type="radio" name="exportMode" value="full"><span class="category-name"><strong>保留全部空位</strong><br><span class="muted">显示所有组合或活动及其全部可选TOP名次</span></span></label>
    </div>
    <div class="actions">
      <button class="soft" id="closeModal">取消</button>
      <button class="primary" id="createJpg">生成 JPG</button>
    </div>`);
  $('closeModal').onclick = closeDialog;
  const create = $('createJpg');
  create.onclick = async () => {
    const showEmpty = $('dialog').querySelector('input[name="exportMode"]:checked').value === 'full';
    create.disabled = true;
    create.textContent = '生成中…';
    try {
      const result = await drawRanking(showEmpty);
      // 等图期间用户可能已经关掉弹窗。
      if (!create.isConnected) return;
      if (result) return showResult(result);
      toast('还没有选择歌曲');
    } catch (error) {
      toast(`生成失败：${error.message}`);
    }
    create.disabled = false;
    create.textContent = '生成 JPG';
  };
}
