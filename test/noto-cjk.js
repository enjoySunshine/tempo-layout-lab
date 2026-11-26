import * as fontkit from 'fontkit';
import assert from 'assert';

// Noto Sans CJK KR Regular, as used by the paragraph-layout benchmark.
// Line height and the paragraph below are the ones the timings were measured
// against: the same line repeated until it is exactly 2000 characters.
const font = fontkit.openSync(
  new URL('data/NotoSansCJK/NotoSansCJKkr-Regular.otf', import.meta.url),
);

const LINE = '字体预览要把这一段正文完整排开，标点和汉字都留在原来的位置。';
let paragraph = '';
while (paragraph.length < 2000) {
  paragraph += LINE;
}
paragraph = paragraph.slice(0, 2000);

// Open the layout tables with one glyph, as the benchmark does, before the
// timed runs. Timings below are therefore warm-table timings.
font.layout('字');

describe('Noto Sans CJK KR layout', function () {
  describe('short strings', function () {
    it('should form the fi ligature as one glyph of advance 620', function () {
      let run = font.layout('fi');
      assert.equal(run.glyphs.length, 1);
      assert.equal(run.advanceWidth, 620);
    });

    it('should lay out office as four glyphs totalling 2563', function () {
      let run = font.layout('office');
      assert.deepEqual(
        run.positions.map((p) => p.xAdvance),
        [606, 918, 485, 554],
      );
      assert.equal(run.advanceWidth, 2563);
    });

    it('should kern To but not T and o separately', function () {
      let run = font.layout('To');
      assert.deepEqual(
        run.positions.map((p) => p.xAdvance),
        [525, 606],
      );
      assert.equal(run.advanceWidth, 1131);

      let T = font.layout('T').advanceWidth;
      let o = font.layout('o').advanceWidth;
      assert.equal(T, 599);
      assert.equal(o, 606);
      assert.equal(T + o, 1205);
      assert.notEqual(run.advanceWidth, T + o);
    });

    it('should kern AV', function () {
      let run = font.layout('AV');
      assert.deepEqual(
        run.positions.map((p) => p.xAdvance),
        [592, 575],
      );
      assert.equal(run.advanceWidth, 1167);
    });

    it('should form an em dash pair as one glyph of advance 1676', function () {
      let run = font.layout('——');
      assert.equal(run.glyphs.length, 1);
      assert.equal(run.advanceWidth, 1676);
    });

    it('should lay out the mixed line as ten glyphs totalling 6988', function () {
      let run = font.layout('第3行留 12px。');
      assert.equal(run.glyphs.length, 10);
      assert.equal(run.advanceWidth, 6988);
    });
  });

  describe('the 2000-character paragraph', function () {
    it('should lay out as 2000 glyphs of advance 1000 each, no offsets', function () {
      let run = font.layout(paragraph);
      assert.equal(run.glyphs.length, 2000);
      assert.equal(run.advanceWidth, 2000000);
      for (let position of run.positions) {
        assert.equal(position.xAdvance, 1000);
        assert.equal(position.yAdvance, 0);
        assert.equal(position.xOffset, 0);
        assert.equal(position.yOffset, 0);
      }
    });

    it('should use only 29 distinct glyphs', function () {
      let run = font.layout(paragraph);
      assert.equal(new Set(run.glyphs.map((glyph) => glyph.id)).size, 29);
    });

    it('should lay out in well under 500ms once the font is open', function () {
      // Five runs, each measured separately; the stable baseline was
      // 800-1200ms before the lookup gate, with a first run up to 1809ms.
      let times = [];
      for (let i = 0; i < 5; i++) {
        let start = performance.now();
        font.layout(paragraph);
        times.push(performance.now() - start);
      }

      assert.ok(
        Math.max(...times) < 500,
        `paragraph layout took ${times.map(Math.round).join(', ')}ms`,
      );
    });

    it('should draw the same outline for a glyph alone and in the paragraph', function () {
      let alone = font.glyphForCodePoint(0x5b57); // 字
      let inRun = font.layout(paragraph).glyphs[0];
      assert.equal(inRun.id, alone.id);
      assert.equal(alone.path.toSVG(), inRun.path.toSVG());
    });

    it('should give the first glyph a 381-character path starting M156 659L840 659', function () {
      let path = font.layout(paragraph).glyphs[0].path.toSVG();
      assert.equal(path.length, 381);
      assert.ok(path.startsWith('M156 659L840 659'));
    });
  });
});
