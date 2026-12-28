import { escapeHtml } from '../dom.js';

export const songName = song => `<strong${song.title ? '' : ' lang="ja"'}>${escapeHtml(song.name)}</strong>`;

export const songNames = song =>
  songName(song) + (song.subtitle && `<small lang="ja">${escapeHtml(song.subtitle)}</small>`);
