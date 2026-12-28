import fine from './units/fine.js';
import trickstar from './units/trickstar.js';
import ryuseitai from './units/ryuseitai.js';
import alkaloid from './units/alkaloid.js';
import eden from './units/eden.js';
import valkyrie from './units/valkyrie.js';
import unit2wink from './units/2wink.js';
import crazyB from './units/crazy-b.js';
import undead from './units/undead.js';
import rabits from './units/rabits.js';
import akatsuki from './units/akatsuki.js';
import mellowDearUs from './units/mellow-dear-us.js';
import knights from './units/knights.js';
import switchUnit from './units/switch.js';
import mam from './units/mam.js';
import specialForPrincess from './units/special-for-princess.js';
import doubleFace from './units/double-face.js';
import jinAkiomi from './units/jin-akiomi.js';
import shuffle from './units/shuffle.js';
import worldTour from './units/world-tour.js';
import aprilFools from './units/april-fools.js';
import joint from './units/joint.js';
import special from './units/special.js';

// 事务所。数组顺序就是页面和导出图里的顺序。
export const agencies = [
  {
    id: 'star',
    name: 'STARMAKER PRODUCTION',
    short: 'STAR PRO',
    color: '#c9ab68',
    logo: 'assets/logos/agency-star.webp',
    units: [fine, trickstar, ryuseitai, alkaloid],
  },
  {
    id: 'cos',
    name: 'COSMIC PRODUCTION',
    short: 'COS PRO',
    color: '#8294b5',
    logo: 'assets/logos/agency-cos.webp',
    units: [eden, valkyrie, unit2wink, crazyB],
  },
  {
    id: 'rhythm',
    name: 'Rhythm Link',
    short: 'Rhyth Lin',
    color: '#b58b9d',
    logo: 'assets/logos/agency-rhythm.webp',
    units: [undead, rabits, akatsuki, mellowDearUs],
  },
  {
    id: 'new',
    name: 'NEW DIMENSION',
    short: 'NEW DI',
    color: '#8da99b',
    logo: 'assets/logos/agency-new.webp',
    units: [knights, switchUnit, mam, specialForPrincess, doubleFace],
  },
];

// 不属于事务所的组合和活动。
export const others = {
  id: 'other',
  name: '其他组合或活动',
  short: '其他组合或活动',
  color: '#a297b5',
  units: [jinAkiomi, shuffle, worldTour, aprilFools, joint, special],
};
