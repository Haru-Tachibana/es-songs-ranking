// 检查 data/ 里的歌曲和组合有没有写错。用法：npm run check
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const inRoot = path => fileURLToPath(new URL(path, root));
const errors = [];
const { agencies, others } = await import('../data/index.js');
const { legacySongs } = await import('../data/legacy-ids.js');

// macOS 不区分大小写，GitHub Pages 区分，所以要逐级比对真实文件名。
const listings = new Map();
function fileExists(path) {
  let folder = '';
  return path.split('/').every(part => {
    if (!listings.has(folder)) listings.set(folder, existsSync(inRoot(folder || '.')) ? readdirSync(inRoot(folder || '.')) : []);
    const found = listings.get(folder).includes(part);
    folder += `${part}/`;
    return found;
  });
}

function checkImage(path, where) {
  if (!path) errors.push(`${where}：没有填图片路径`);
  else if (!fileExists(path)) errors.push(`${where}：找不到图片 ${path}（注意大小写）`);
}

function isDate(text) {
  if (text === '') return true;
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(text);
  if (!match) return false;
  const [, year, month, day = '01'] = match;
  const date = new Date(`${year}-${month}-${day}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(`${year}-${month}-${day}`);
}

for (const agency of agencies) checkImage(agency.logo, agency.name);

const colors = [...readFileSync(inRoot('css/colors.css'), 'utf8').matchAll(/\[data-color='(\w+)'\]/g)].map(match => match[1]);
const units = [...agencies, others].flatMap(group => group.units).flatMap(unit => [unit, ...(unit.subunits ?? [])]);
const unitIds = new Set();
const songIds = new Map();

for (const unit of units) {
  if (!/^[a-z0-9-]+$/.test(unit.id ?? '')) errors.push(`${unit.name}：组合 id 只能用小写字母、数字和短横线`);
  if (unitIds.has(unit.id)) errors.push(`${unit.name}：组合 id「${unit.id}」重复了`);
  unitIds.add(unit.id);
  if (!unit.name) errors.push(`${unit.id}：没有填 name`);
  if (!colors.includes(unit.color)) errors.push(`${unit.name}：color 要从这些里面选：${colors.join('、')}`);
  if (!(Number.isInteger(unit.pickLimit) && unit.pickLimit > 0)) errors.push(`${unit.name}：pickLimit 要填大于 0 的整数`);
  if (unit.logo) checkImage(unit.logo, `${unit.name} 的 logo`);

  for (const song of unit.songs) {
    const where = `${unit.name}「${song.title ?? song.id}」`;
    if (!/^s\d{4,}$/.test(song.id ?? '')) errors.push(`${where}：id 要写成 s 加四位数字`);
    if (songIds.has(song.id)) errors.push(`${where}：id ${song.id} 已经给了${songIds.get(song.id)}`);
    songIds.set(song.id, where);
    if (!song.title) errors.push(`${where}：没有填 title`);
    if (!song.original) errors.push(`${where}：没有填 original`);
    if (typeof song.date !== 'string' || !isDate(song.date)) errors.push(`${where}：date 要写成 2026-01-31；日期不确定可以写 2026-01 或 ''`);
    checkImage(song.cover, where);
  }
}

for (const file of readdirSync(inRoot('data/units'))) {
  const id = file.replace(/\.js$/, '');
  if (!unitIds.has(id)) errors.push(`data/units/${file}：没有在 data/index.js 里登记，或者文件名和组合 id 不一致`);
}
// 旧编号也算进来，删掉的老歌编号不会再被分配。
const numbers = [...songIds.keys(), ...Object.values(legacySongs)].map(id => Number(String(id).slice(1))).filter(Number.isInteger);
const next = `s${String(Math.max(...numbers) + 1).padStart(4, '0')}`;

if (errors.length) {
  console.error(`有 ${errors.length} 处要改：\n${errors.map(error => `  - ${error}`).join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`没有问题：${units.length} 个组合或分类，${songIds.size} 首歌。`);
}
console.log(`下一个可用的歌曲 id：${next}`);
