import { splitText } from '../text.js';

const TIMEOUT = 20000;
const ATTEMPTS = 3;

function loadOnce(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = setTimeout(() => {
      image.src = '';
      reject(new Error('timeout'));
    }, TIMEOUT);
    image.onload = () => {
      clearTimeout(timer);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timer);
      reject(new Error('error'));
    };
    image.src = url;
  });
}

async function loadImage(url) {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      return await loadOnce(url);
    } catch {
      if (attempt < ATTEMPTS) await new Promise(resolve => setTimeout(resolve, attempt * 500));
    }
  }
  return null;
}

// 返回 { images: Map<url, Image>, missing: 没加载出来的数量 }
export async function loadImages(urls) {
  const unique = [...new Set(urls.filter(Boolean))];
  const loaded = await Promise.all(unique.map(async url => [url, await loadImage(url)]));
  return {
    images: new Map(loaded.filter(([, image]) => image)),
    missing: loaded.filter(([, image]) => !image).length,
  };
}

const rootStyle = getComputedStyle(document.documentElement);

// 读取 css/colors.css 里的颜色，例如 color('sand-12')。
export const color = name => rootStyle.getPropertyValue(`--${name}`).trim();

// 没有 logo 的组合名用代表色，混入深色保证看得清。
export function unitTextColor(unit) {
  const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const dark = channels(color('sand-12'));
  return `rgb(${channels(unit.color).map((value, i) => Math.round(value * 0.6 + dark[i] * 0.4))})`;
}

export function createCanvas(width, height, scale) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = color('gold-2');
  ctx.fillRect(0, 0, width, height);
  return { canvas, ctx };
}

// iOS 16 以前没有 roundRect。
export function roundedPath(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  if (ctx.roundRect) return ctx.roundRect(x, y, width, height, radius);
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function fillRounded(ctx, x, y, width, height, radius, fill) {
  roundedPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

export async function toJpeg(canvas, quality) {
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) throw new Error('图片生成失败');
  return blob;
}

const notAtStart = /^[，。！？、；：）》」】”’…⋯,.!?;:)♥♡♪ーぁぃぅぇぉっゃゅょァィゥェォッャュョ]/u;
const notAtEnd = /^[（《「【“‘(]/u;
const inWord = /^[\p{Script=Latin}\p{N}'’-]$/u;

// 从 end 往前找一个合适的换行位置：标点不放行首，前引号不放行尾，英文单词不拆开。找不到就在 end 换行。
function breakPoint(chars, start, end) {
  for (let i = end; i > start; i--) {
    if (notAtStart.test(chars[i]) || notAtEnd.test(chars[i - 1])) continue;
    if (inWord.test(chars[i]) && inWord.test(chars[i - 1])) continue;
    return i;
  }
  return end;
}

// 用 ctx 当前的字体，把文字拆成不超过 width 的几行。
export function wrap(ctx, text, width) {
  const lines = [];
  for (const paragraph of text.split(/\r\n?|\n/)) {
    const chars = splitText(paragraph);
    if (!chars.length) lines.push('');
    for (let start = 0; start < chars.length; ) {
      let end = start + 1;
      while (end < chars.length && ctx.measureText(chars.slice(start, end + 1).join('')).width <= width) end++;
      // 行尾的空格不算进宽度，也不带到下一行。
      if (end < chars.length && chars[end] !== ' ') end = breakPoint(chars, start, end);
      lines.push(chars.slice(start, end).join('').trimEnd());
      start = end;
      while (chars[start] === ' ') start++;
    }
  }
  return lines;
}
