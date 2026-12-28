const TIMEOUT = 15000;

// 不常用的字单独放一个文件，不拖慢首屏。
const extra = document.createElement('link');
const extraReady = new Promise(resolve => {
  extra.onload = extra.onerror = resolve;
});
extra.rel = 'stylesheet';
extra.href = new URL('../css/fonts-extra.css', import.meta.url).href;
document.head.append(extra);

const rootStyle = getComputedStyle(document.documentElement);
const family = name => rootStyle.getPropertyValue(`--font-${name}`).trim();

export const bodyFont = (size, weight = 400) => `${weight} ${size}px ${family('body')}`;
export const titleFont = size => `400 ${size}px ${family('title')}`;

// 画布不会等字体，画之前要先把用到的字下载好。下载失败或太慢时用系统字体画。
export async function loadFonts(titleText, bodyText) {
  const load = async () => {
    await extraReady;
    await Promise.allSettled([
      document.fonts.load(titleFont(20), titleText),
      document.fonts.load(bodyFont(20), bodyText),
      document.fonts.load(bodyFont(20, 700), bodyText),
    ]);
  };
  await Promise.race([load(), new Promise(resolve => setTimeout(resolve, TIMEOUT))]);
}
