import { agencies, others } from '../data/index.js';

export { agencies, others };

export const groups = [...agencies, others];

// Eden 这类组合自己有歌，下面还挂着小队；其他组合只返回自己。
export const withSubunits = unit => [unit, ...(unit.subunits ?? [])];

export const allUnits = groups.flatMap(group => group.units.flatMap(withSubunits));

// 首页上的那一级：小队返回它所属的组合，其他返回自己。
export const getParent = unit => allUnits.find(parent => parent.subunits?.includes(unit)) ?? unit;

const unitsById = new Map(allUnits.map(unit => [unit.id, unit]));
const songsById = new Map();
for (const unit of allUnits) {
  for (const song of unit.songs) {
    // name 是页面和导出图上显示的歌名。没有中文名时用原名，下面不再重复写一遍。
    const name = song.title ?? song.original;
    const subtitle = song.title ? song.original : '';
    songsById.set(song.id, { ...song, unit, name, subtitle });
  }
}

// 没有日期的排最前，其余从新到旧。
const byNewest = (a, b) =>
  Number(!b.date) - Number(!a.date) ||
  b.date.localeCompare(a.date) ||
  a.name.localeCompare(b.name, 'zh-CN');

const sortedSongs = new Map(
  allUnits.map(unit => [unit.id, unit.songs.map(song => songsById.get(song.id)).sort(byNewest)]),
);

export const getUnit = id => unitsById.get(id);
export const getSong = id => songsById.get(id);
export const getSongs = unit => sortedSongs.get(unit.id);
export const pickLimit = unit => Math.min(unit.pickLimit, unit.songs.length);
