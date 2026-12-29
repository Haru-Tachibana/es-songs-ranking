import { allUnits, getSong, groups, others, withSubunits } from '../catalog.js';
import { bodyFont, loadFonts, titleFont } from '../fonts.js';
import { getReview, getReviewOrder } from '../store.js';
import { color, createCanvas, fillRounded, loadImages, roundedPath, toJpeg, unitTextColor, wrap } from './canvas.js';

export const REVIEW_TITLE = '个人向es乐评';

const COLUMNS = 3;
const ROWS_PER_PAGE = 4;
const WIDTH = 1800;
const MARGIN = 36;
const FIRST_COLUMN = 249;
const COLUMN_STEP = 505;
const COVER = 102;
const TEXT_OFFSET = 119;
const TEXT_WIDTH = 357;
const LINE = 30;
const TITLE_LINE = 33;
const TITLE_GAP = 6; // 歌名和评语之间
const PADDING = 28;

const DARK = color('sand-12');
const SOFT = color('sand-11');
const WOOD = color('gold-11');
const songFont = size => bodyFont(size, 700);

function chunk(list, size) {
  const chunks = [];
  for (let i = 0; i < list.length; i += size) chunks.push(list.slice(i, i + size));
  return chunks;
}

const reviewedSongs = () => getReviewOrder().map(getSong).filter(Boolean);

// 写过评语的组合，顺序和页面上一样。
export function reviewedUnits() {
  const units = new Set(reviewedSongs().map(song => song.unit));
  return allUnits.filter(unit => units.has(unit));
}

// 每行最多三首同组合的歌，每页四行。hidden 里的组合不放进去。
export function reviewPages(hidden) {
  const songs = reviewedSongs().filter(song => !hidden.has(song.unit.id));
  const rows = groups.flatMap(group =>
    group.units.flatMap(withSubunits).flatMap(unit =>
      chunk(songs.filter(song => song.unit === unit), COLUMNS).map(entries => ({
        group,
        unit,
        entries: entries.map(song => ({ song, review: getReview(song.id) })),
      })),
    ),
  );
  return chunk(rows, ROWS_PER_PAGE);
}

// 连着的空行只留一行，免得把图拉得很长。
const tidy = review => review.trim().replace(/\n\s*\n/g, '\n\n');

function measure(rows) {
  const ctx = document.createElement('canvas').getContext('2d');
  const sections = [];
  const bands = [];
  let y = 112;
  rows.forEach(({ group, unit, entries }, index) => {
    if (sections.at(-1)?.group !== group) {
      sections.push({ group, y });
      y += 63;
    }
    if (bands.at(-1)?.unit !== unit) bands.push({ unit, y, rows: [] });
    const band = bands.at(-1);
    const items = entries.map(({ song, review }) => {
      ctx.font = songFont(25);
      const title = wrap(ctx, song.name, TEXT_WIDTH);
      ctx.font = bodyFont(20);
      const body = wrap(ctx, tidy(review), TEXT_WIDTH);
      return { song, title, body, height: TITLE_LINE * title.length + TITLE_GAP + LINE * body.length };
    });
    const height = Math.max(COVER, ...items.map(item => item.height)) + 2 * PADDING;
    band.rows.push({ y, height, items });
    y += height;
    band.height = y - band.y;
    if (rows[index + 1]?.unit !== unit) y += 14;
  });
  return { sections, bands, height: y + 22 };
}

function painter(ctx) {
  return {
    label(text, x, y, size, fill, { align = 'left', font = bodyFont, max = 1730 } = {}) {
      ctx.font = font(size);
      ctx.fillStyle = fill;
      ctx.textAlign = align;
      ctx.fillText(text, x, y, max);
    },
    line(x1, y1, x2, y2, stroke = color('gold-5')) {
      ctx.beginPath();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    },
  };
}

function drawSection(ctx, { label, line }, { group, y }) {
  const isOther = group === others;
  const title = isOther ? group.name : '事务所';
  label(title, 49, y + 30, 26, DARK, { font: titleFont });
  let end = 49 + ctx.measureText(title).width;
  if (!isOther) {
    label(group.name, end + 22, y + 31, 21, WOOD, { font: titleFont });
    end += 22 + ctx.measureText(group.name).width;
  }
  line(end + 22, y + 31, WIDTH - 43, y + 31, color('gold-6'));
}

function drawUnitName(ctx, { label }, unit, logo, cy) {
  const middle = (MARGIN + FIRST_COLUMN - 22) / 2;
  if (logo) {
    const maxWidth = unit.exportLogoWidth?.review ?? 158;
    const scale = Math.min(maxWidth / logo.naturalWidth, 86 / logo.naturalHeight);
    const width = scale * logo.naturalWidth;
    const height = scale * logo.naturalHeight;
    ctx.drawImage(logo, middle - width / 2, cy - height / 2, width, height);
  } else if (unit.serifName) {
    ctx.font = '600 28px Georgia,"Times New Roman",serif';
    ctx.fillStyle = unitTextColor(unit);
    ctx.textAlign = 'center';
    ctx.fillText(unit.name, middle, cy, 174);
  } else {
    label(unit.name, middle, cy, 28, unitTextColor(unit), { align: 'center', font: titleFont, max: 174 });
  }
}

function drawItem(ctx, { label }, { title, body, height }, row, x, cover) {
  const textX = x + TEXT_OFFSET;
  const coverY = row.y + PADDING;
  // 歌名和评语是一个整体：比封面矮时和封面居中对齐，更高时从封面上边开始往下排。
  const textY = coverY + Math.max(0, (COVER - height) / 2);
  if (cover) {
    ctx.save();
    roundedPath(ctx, x, coverY, COVER, COVER, 12);
    ctx.clip();
    ctx.drawImage(cover, x, coverY, COVER, COVER);
    ctx.restore();
  } else {
    fillRounded(ctx, x, coverY, COVER, COVER, 12, color('gold-4'));
    label('♫', x + COVER / 2, coverY + COVER / 2, 30, WOOD, { align: 'center' });
  }
  title.forEach((text, i) =>
    label(text, textX, textY + TITLE_LINE * (i + 0.5), 25, DARK, { font: songFont, max: TEXT_WIDTH }),
  );
  const bodyY = textY + TITLE_LINE * title.length + TITLE_GAP;
  body.forEach((text, i) => label(text, textX, bodyY + LINE * (i + 0.5), 20, SOFT, { max: TEXT_WIDTH }));
}

export async function drawReviewPage(rows, author) {
  // 换行位置按字宽计算，要等字体下载好才能量。
  const titleText = rows.flatMap(({ group, unit }) => [group.name, unit.name]);
  const bodyText = rows.flatMap(({ entries }) => entries.flatMap(({ song, review }) => [song.name, review]));
  await loadFonts(`${REVIEW_TITLE}事务所${titleText.join('')}`, `填表人：${author}♫乐${bodyText.join('')}`);
  const { sections, bands, height } = measure(rows);
  const { images, missing } = await loadImages([
    ...bands.map(band => band.unit.logo),
    ...rows.flatMap(row => row.entries.map(entry => entry.song.cover)),
  ]);
  const scale = Math.min(2, Math.sqrt(14000000 / (WIDTH * height)), 8190 / height);
  const { canvas, ctx } = createCanvas(WIDTH, height, scale);
  const paint = painter(ctx);
  ctx.textBaseline = 'middle';

  paint.label(REVIEW_TITLE, WIDTH / 2, 65, 46, DARK, { align: 'center', font: titleFont, max: 900 });
  paint.label(`填表人：${author}`, WIDTH - 53, 85, 22, color('sand-11'), { align: 'right', max: 370 });
  for (const section of sections) drawSection(ctx, paint, section);
  for (const band of bands) {
    fillRounded(ctx, MARGIN, band.y, WIDTH - 2 * MARGIN, band.height, 20, color('sand-1'));
    drawUnitName(ctx, paint, band.unit, images.get(band.unit.logo), band.y + band.height / 2);
    paint.line(FIRST_COLUMN - 22, band.y + 23, FIRST_COLUMN - 22, band.y + band.height - 23);
    for (const row of band.rows) {
      if (row.y !== band.y) paint.line(FIRST_COLUMN, row.y, WIDTH - 60, row.y);
      row.items.forEach((item, i) => {
        const x = FIRST_COLUMN + i * COLUMN_STEP;
        if (i) paint.line(x - 15, row.y + 28, x - 15, row.y + row.height - 28);
        drawItem(ctx, paint, item, row, x, images.get(item.song.cover));
      });
    }
  }
  try {
    return { blob: await toJpeg(canvas, 0.97), missing };
  } finally {
    canvas.width = canvas.height = 1; // 立刻释放内存，手机上连续生成多页时需要
  }
}
