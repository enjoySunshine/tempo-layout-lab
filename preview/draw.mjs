import { register } from 'node:module';
import fs from 'node:fs';

register(new URL('./load-source.mjs', import.meta.url));
const { openSync } = await import('../src/node.js');

// Draw the sans-serif "A" from OpenSans to an SVG the browser can open.
const sans = openSync(
  new URL('../test/data/OpenSans/OpenSans-Regular.ttf', import.meta.url),
);
const glyph = sans.glyphForCodePoint(0x41);
const d = glyph.path.toSVG();
const box = glyph.path.boundingBox ?? glyph.path.bbox;
const w = Math.max(1, Math.ceil(box.maxX - box.minX));
const h = Math.max(1, Math.ceil(box.maxY - box.minY));
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.minX} ${-box.maxY} ${w} ${h}" width="480" height="480">
  <rect x="${box.minX}" y="${-box.maxY}" width="${w}" height="${h}" fill="#111"/>
  <path d="${d}" transform="scale(1,-1)" fill="#f4f1ea"/>
</svg>
`;
fs.writeFileSync(new URL('./out.svg', import.meta.url), svg);
console.log('wrote preview/out.svg', w, h);

// Lay out the 2000-character paragraph with Noto Sans CJK KR and report the
// numbers alongside the short strings that pin the shaping down.
const cjk = openSync(
  new URL(
    '../test/data/NotoSansCJK/NotoSansCJKkr-Regular.otf',
    import.meta.url,
  ),
);
const line = '字体预览要把这一段正文完整排开，标点和汉字都留在原来的位置。';
let para = '';
while (para.length < 2000) para += line;
para = para.slice(0, 2000);

// Open the table with a single glyph first, then time the whole paragraph.
cjk.layout('字');
const runs = [];
let run;
for (let i = 0; i < 5; i++) {
  const start = performance.now();
  run = cjk.layout(para);
  runs.push(Math.round(performance.now() - start));
}

const fi = cjk.layout('fi');
const to = cjk.layout('To');
const T = cjk.layout('T');
const o = cjk.layout('o');

console.log('paragraph ms', runs.join(', '));
console.log('paragraph glyphs', run.glyphs.length);
console.log('paragraph advance', run.advanceWidth);
console.log('fi', fi.glyphs.length, fi.advanceWidth);
console.log(
  'To',
  to.positions.map((p) => p.xAdvance).join(' + '),
  '=',
  to.advanceWidth,
);
console.log(
  'T + o',
  T.advanceWidth,
  '+',
  o.advanceWidth,
  '=',
  T.advanceWidth + o.advanceWidth,
);
