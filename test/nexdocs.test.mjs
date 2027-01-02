import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(ROOT, 'nexdocs.html'), 'utf8');

function scriptOf(doc) {
  const m = /<script>([\s\S]*)<\/script>/.exec(doc);
  assert.ok(m, 'page contains a script block');
  return m[1];
}

function loadCore() {
  const script = scriptOf(html);
  const start = script.indexOf('/*__CORE_START__*/');
  const end = script.indexOf('/*__CORE_END__*/');
  assert.ok(start !== -1 && end > start, 'core markers present');
  const ctx = {};
  vm.runInNewContext(
    script.slice(start, end) +
      '\n;globalThis.__api = { countWords, htmlToMarkdown, htmlToPlainText, standaloneHtml, decodeEntities, buildTableHtml, extractOutline, readingMinutes, buildTocHtml, SYMBOLS, goalProgress, formatDisplayDate, formatDisplayTime, countOccurrences };',
    ctx,
  );
  return ctx.__api;
}

const core = loadCore();

describe('page structure', () => {
  it('whole script parses', () => {
    assert.doesNotThrow(() => new Function(scriptOf(html)));
  });

  it('has the ribbon groups and key controls', () => {
    for (const needle of [
      'id="btnHtml"', 'id="btnMd"', 'id="btnTxt"', 'id="btnPrint"',
      'id="styleSel"', 'id="findText"', 'contenteditable',
      'File', 'Styles', 'Paragraph', 'Insert',
    ]) {
      assert.ok(html.includes(needle), `missing ${needle}`);
    }
  });

  it('prints A4 with chrome hidden and autosaves locally', () => {
    assert.match(html, /@media print/);
    assert.match(html, /size:A4/);
    assert.match(html, /nexdocs\.v1/);
    assert.match(html, /localStorage/);
  });

  it('makes no external requests (offline single file)', () => {
    assert.ok(!/src="https?:\/\//.test(html), 'no external script src');
    assert.ok(!/@import/.test(html), 'no CSS imports');
  });
});

describe('countWords', () => {
  it('counts words and handles empties', () => {
    assert.equal(core.countWords(''), 0);
    assert.equal(core.countWords('   '), 0);
    assert.equal(core.countWords('one'), 1);
    assert.equal(core.countWords('one  two\nthree\tfour'), 4);
  });
});

describe('htmlToMarkdown', () => {
  it('converts headings', () => {
    assert.equal(core.htmlToMarkdown('<h1>Title</h1><p>Body</p>'), '# Title\nBody\n');
    assert.equal(core.htmlToMarkdown('<h2>Sub</h2>'), '## Sub\n');
  });

  it('converts bold, italic, strike, underline and links', () => {
    const md = core.htmlToMarkdown(
      '<p><b>bold</b> and <i>italic</i> and <a href="https://example.com">a link</a></p>',
    );
    assert.equal(md, '**bold** and *italic* and [a link](https://example.com)\n');
    assert.match(core.htmlToMarkdown('<p><strike>old</strike> <u>under</u></p>'), /~~old~~ _under_/);
  });

  it('converts lists and rules', () => {
    const md = core.htmlToMarkdown('<ul><li>one</li><li>two</li></ul><hr><p>after</p>');
    assert.match(md, /- one\n- two/);
    assert.match(md, /---/);
    assert.match(md, /after/);
  });

  it('decodes entities and strips editor chrome markup', () => {
    const md = core.htmlToMarkdown('<p><span style="font-weight:bold">fish &amp; chips</span></p>');
    assert.equal(md, 'fish & chips\n');
  });

  it('returns just a newline for empty input (never throws)', () => {
    assert.equal(core.htmlToMarkdown(''), '\n');
    assert.equal(core.htmlToMarkdown('<p><br></p>'), '\n');
  });
});

describe('table builder and outline', () => {
  it('builds a header row plus the requested body rows', () => {
    const table = core.buildTableHtml(2, 3);
    assert.equal((table.match(/<th>/g) || []).length, 3);
    assert.equal((table.match(/<tr>/g) || []).length, 3); // header + 2 body
    assert.match(table, /Header 1/);
    assert.match(table, /Header 3/);
  });

  it('clamps absurd sizes', () => {
    const table = core.buildTableHtml(999, 999);
    assert.equal((table.match(/<th>/g) || []).length, 12);
    assert.equal((table.match(/<tr>/g) || []).length, 51);
    assert.match(core.buildTableHtml(0, 0), /Header 1/);
  });

  it('extracts headings in order with levels and clean text', () => {
    const outline = core.extractOutline('<h1>Main &amp; Title</h1><p>x</p><h2>Sub <b>now</b></h2><h3>Deep</h3>');
    // Cross-realm (vm) objects fail deepStrictEqual prototype checks; normalize via JSON.
    assert.deepEqual(JSON.parse(JSON.stringify(outline)), [
      { level: 1, text: 'Main & Title' },
      { level: 2, text: 'Sub now' },
      { level: 3, text: 'Deep' },
    ]);
    assert.deepEqual(JSON.parse(JSON.stringify(core.extractOutline('<p>none</p>'))), []);
  });

  it('page wires table insert, clear formatting, and the outline panel', () => {
    for (const needle of ['id="insTable"', 'id="fmtClear"', 'id="outlinePanel"', 'id="btnOutline"']) {
      assert.ok(html.includes(needle), `missing ${needle}`);
    }
  });
});

describe('reading time and contents builder', () => {
  it('estimates minutes at 200 wpm, ceil, zero for empty', () => {
    assert.equal(core.readingMinutes(0), 0);
    assert.equal(core.readingMinutes(1), 1);
    assert.equal(core.readingMinutes(200), 1);
    assert.equal(core.readingMinutes(201), 2);
    assert.equal(core.readingMinutes(1000), 5);
  });

  it('builds anchored TOC entries in order with escaping and indent', () => {
    const toc = core.buildTocHtml([
      { level: 1, text: 'Intro <draft>' },
      { level: 2, text: 'Setup & Go' },
      { level: 1, text: 'End' },
    ]);
    assert.match(toc, /href="#nx-h0"/);
    assert.match(toc, /href="#nx-h2"/);
    assert.ok(!toc.includes('<draft>'), 'heading text is escaped');
    assert.match(toc, /margin-left:18px/);
    assert.equal(core.buildTocHtml([]), '');
  });

  it('page wires Contents insert and the reading-time status', () => {
    for (const needle of ['id="insToc"', 'id="statusRead"', 'buildTocHtml', 'readingMinutes']) {
      assert.ok(html.includes(needle), `missing ${needle}`);
    }
  });
});

describe('symbols, spellcheck, focus mode', () => {
  it('offers a useful symbol palette without duplicates in the currency set', () => {
    assert.ok(core.SYMBOLS.length >= 25);
    for (const ch of ['₹', '€', '✓', '★', '→', '—', '≥']) assert.ok(core.SYMBOLS.includes(ch), ch);
    assert.equal(new Set(core.SYMBOLS).size, core.SYMBOLS.length);
  });

  it('page wires symbol palette, spellcheck toggle, and focus mode', () => {
    for (const needle of ['id="insSymbols"', 'id="symbolbar"', 'id="btnSpell"', 'id="btnFocus"', 'id="exitFocus"', 'focus-mode']) {
      assert.ok(html.includes(needle), `missing ${needle}`);
    }
  });
});

describe('word goal and date/time insert', () => {
  it('goalProgress reports percent, remaining, and met (goal 0 = unset)', () => {
    const gp = (w, g) => JSON.parse(JSON.stringify(core.goalProgress(w, g)));
    assert.deepEqual(gp(0, 0), { percent: 0, remaining: 0, met: false });
    assert.deepEqual(gp(250, 1000), { percent: 25, remaining: 750, met: false });
    assert.deepEqual(gp(1500, 1000), { percent: 100, remaining: 0, met: true });
    assert.deepEqual(gp(1000, 1000), { percent: 100, remaining: 0, met: true });
  });

  it('formats dates and times from a Date', () => {
    const d = new Date(2027, 0, 2, 9, 5);
    assert.equal(core.formatDisplayDate(d), '2 Jan 2027');
    assert.equal(core.formatDisplayTime(d), '09:05');
    assert.equal(core.formatDisplayTime(new Date(2027, 11, 25, 23, 59)), '23:59');
  });

  it('page wires goal input and date/time insert buttons', () => {
    for (const needle of ['id="goalInput"', 'id="insDate"', 'id="insTime"', 'goalProgress']) {
      assert.ok(html.includes(needle), `missing ${needle}`);
    }
  });
});

describe('find counting and super/subscript', () => {
  it('countOccurrences counts non-overlapping exact matches', () => {
    assert.equal(core.countOccurrences('hello world hello', 'hello'), 2);
    assert.equal(core.countOccurrences('aaaa', 'aa'), 2);
    assert.equal(core.countOccurrences('aaa', 'aa'), 1);
    assert.equal(core.countOccurrences('Hello hello', 'hello'), 1); // case-sensitive, like Replace
    assert.equal(core.countOccurrences('anything', ''), 0);
    assert.equal(core.countOccurrences('', 'x'), 0);
  });

  it('page wires superscript, subscript, and live find count', () => {
    for (const needle of ['id="fmtSup"', 'id="fmtSub"', 'countOccurrences']) {
      assert.ok(html.includes(needle), `missing ${needle}`);
    }
  });
});

describe('htmlToPlainText and standaloneHtml', () => {
  it('extracts readable text with line breaks', () => {
    assert.equal(core.htmlToPlainText('<p>Hello<br>world</p><p>Again</p>'), 'Hello\nworld\nAgain\n');
  });

  it('wraps a standalone printable document and escapes the title', () => {
    const doc = core.standaloneHtml('<script>alert(1)</script>', '<p>Hi</p>');
    assert.ok(!doc.includes('<script>alert'));
    assert.match(doc, /&lt;script&gt;/);
    assert.match(doc, /<p>Hi<\/p>/);
    assert.match(doc, /@media print/);
  });
});
