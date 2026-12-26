/* Run with: node test.js */
const assert = require('assert');
const U = require('./core.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (err) { console.error('FAIL ' + name); console.error('     ' + err.message); process.exitCode = 1; }
}

const WIDE = U.parseCsv('region,January,February\nNorth,1240,1310\nSouth,987,1105');

test('each value column becomes a row', () => {
  const out = U.unpivot(WIDE, { ids: [0] });
  assert.strictEqual(out.melted, 4);
});

test('the header is the ids plus the two new columns', () => {
  const out = U.unpivot(WIDE, { ids: [0] });
  assert.deepStrictEqual(out.rows[0], ['region', 'field', 'value']);
});

test('the key column holds the old header names', () => {
  const out = U.unpivot(WIDE, { ids: [0] });
  assert.strictEqual(out.rows[1][1], 'January');
  assert.strictEqual(out.rows[2][1], 'February');
});

test('the id is repeated on every row', () => {
  const out = U.unpivot(WIDE, { ids: [0] });
  assert.strictEqual(out.rows[1][0], 'North');
  assert.strictEqual(out.rows[2][0], 'North');
});

test('the order runs row by row', () => {
  const out = U.unpivot(WIDE, { ids: [0] });
  assert.deepStrictEqual(out.rows[3], ['South', 'January', '987']);
});

test('two id columns are both carried', () => {
  const rows = U.parseCsv('region,code,January\nNorth,N1,1240');
  const out = U.unpivot(rows, { ids: [0, 1] });
  assert.deepStrictEqual(out.rows[0], ['region', 'code', 'field', 'value']);
  assert.deepStrictEqual(out.rows[1], ['North', 'N1', 'January', '1240']);
});

test('a blank value is skipped and counted', () => {
  const rows = U.parseCsv('region,January,February\nNorth,1240,');
  const out = U.unpivot(rows, { ids: [0] });
  assert.strictEqual(out.melted, 1);
  assert.strictEqual(out.skippedBlank, 1);
});

test('blank values can be kept', () => {
  const rows = U.parseCsv('region,January,February\nNorth,1240,');
  const out = U.unpivot(rows, { ids: [0], skipBlank: false });
  assert.strictEqual(out.melted, 2);
});

test('with no id chosen every column is melted', () => {
  const rows = U.parseCsv('a,b\n1,2');
  const out = U.unpivot(rows, {});
  assert.strictEqual(out.melted, 2);
  assert.deepStrictEqual(out.rows[0], ['field', 'value']);
});

test('the new columns can be named', () => {
  const out = U.unpivot(WIDE, { ids: [0], keyName: 'month', valueName: 'orders' });
  assert.deepStrictEqual(out.rows[0], ['region', 'month', 'orders']);
});

test('a column named as both id and value is treated as an id', () => {
  const out = U.unpivot(WIDE, { ids: [0], values: [0, 1] });
  assert.deepStrictEqual(out.values, ['January']);
});

test('no column left to melt is refused with a reason', () => {
  const rows = U.parseCsv('a\n1');
  assert.match(U.unpivot(rows, { ids: [0] }).reason, /no column left/);
});

test('an empty file is refused with a reason', () => {
  assert.match(U.unpivot([], {}).reason, /empty/);
});

test('the rows read are counted', () => {
  assert.strictEqual(U.unpivot(WIDE, { ids: [0] }).total, 2);
});

test('a value holding a comma is quoted on the way out', () => {
  const rows = U.parseCsv('region,note\nNorth,"a, b"');
  const out = U.unpivot(rows, { ids: [0] });
  assert.ok(U.toCsv(out.rows).indexOf('"a, b"') > -1);
});

test('numbers are left as they were written', () => {
  const rows = U.parseCsv('region,January\nNorth,0123');
  const out = U.unpivot(rows, { ids: [0] });
  assert.strictEqual(out.rows[1][2], '0123');
});

test('accents and other scripts survive', () => {
  const rows = U.parseCsv('region,يناير\nعمّان,12');
  const out = U.unpivot(rows, { ids: [0] });
  assert.deepStrictEqual(out.rows[1], ['عمّان', 'يناير', '12']);
});

test('a wide table with three value columns gives three rows', () => {
  const rows = U.parseCsv('id,a,b,c\n1,10,20,30');
  assert.strictEqual(U.unpivot(rows, { ids: [0] }).melted, 3);
});

test('the input is not modified', () => {
  const before = JSON.stringify(WIDE);
  U.unpivot(WIDE, { ids: [0] });
  assert.strictEqual(JSON.stringify(WIDE), before);
});

test('a semicolon file is read as columns', () => {
  assert.deepStrictEqual(U.parseCsv('a;b\n1;2')[1], ['1', '2']);
});

test('only the chosen value columns are melted', () => {
  const rows = U.parseCsv('id,a,b,c\n1,10,20,30');
  const out = U.unpivot(rows, { ids: [0], values: [2] });
  assert.strictEqual(out.melted, 1);
  assert.strictEqual(out.rows[1][1], 'b');
});

test('reads a UTF-16 file the way Excel writes one for Arabic', () => {
  const text = '\u0627\u0644\u0627\u0633\u0645';
  const bytes = new Uint8Array(2 + text.length * 2);
  bytes[0] = 0xFF; bytes[1] = 0xFE;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[2 + i * 2] = code & 0xFF;
    bytes[3 + i * 2] = code >> 8;
  }
  const out = U.decodeBytes(bytes);
  assert.strictEqual(out.encoding, 'utf-16le');
  assert.strictEqual(out.text, text);
});

test('still guesses Windows-1256 for a page of Arabic bytes', () => {
  const out = U.decodeBytes(new Uint8Array([0xE3, 0xCD, 0xE3, 0xCF]));
  assert.strictEqual(out.encoding, 'windows-1256');
  assert.strictEqual(out.text, '\u0645\u062D\u0645\u062F');
});

console.log('\n' + passed + ' checks passed');
if (passed !== 23) { console.error('expected 23 checks, ran ' + passed); process.exitCode = 1; }
