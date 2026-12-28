const segmenter = globalThis.Intl?.Segmenter && new Intl.Segmenter('zh-CN', { granularity: 'grapheme' });

// 按用户看到的字拆分，一个 emoji 算一个字。
export function splitText(text) {
  if (segmenter) return Array.from(segmenter.segment(text), part => part.segment);
  return text.match(/(?:\p{Regional_Indicator}{2}|[\s\S])(?:[\p{M}\uFE0F\p{Emoji_Modifier}]|\u200D[\s\S])*/gu) ?? [];
}
