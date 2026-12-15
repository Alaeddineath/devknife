'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../lib/diff.js');

function apply(a, b, ops) {
  // replaying the edit script on a must produce b
  const out = [];
  ops.forEach((o) => { if (o.op === 'eq') out.push(a[o.a]); if (o.op === 'add') out.push(b[o.b]); });
  return out;
}

test('myers produces a minimal, valid edit script', () => {
  const a = 'ABCABBA'.split(''), b = 'CBABAC'.split('');
  const ops = D.myers(a, b);
  assert.deepEqual(apply(a, b, ops), b);
  assert.equal(ops.filter((o) => o.op !== 'eq').length, 5); // known shortest edit for this classic example
});

test('random inputs always replay correctly', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let t = 0; t < 200; t++) {
    const a = Array.from({ length: Math.floor(rnd() * 30) }, () => 'abcd'[Math.floor(rnd() * 4)]);
    const b = Array.from({ length: Math.floor(rnd() * 30) }, () => 'abcd'[Math.floor(rnd() * 4)]);
    const ops = D.myers(a, b);
    assert.deepEqual(apply(a, b, ops), b);
    assert.equal(ops.filter((o) => o.op !== 'add').length, a.length);
  }
});

test('diffLines pairs changed lines and highlights words', () => {
  const r = D.diffLines('one\ntwo apples\nthree\n', 'one\ntwo pears\nthree\nfour\n');
  assert.equal(r.added, 2);
  assert.equal(r.removed, 1);
  assert.deepEqual(r.rows.map((x) => x.type), ['eq', 'chg', 'eq', 'add']);
  const chg = r.rows[1];
  assert.deepEqual(chg.left.parts, [{ t: 'eq', text: 'two ' }, { t: 'chg', text: 'apples' }]);
  assert.deepEqual(chg.right.parts, [{ t: 'eq', text: 'two ' }, { t: 'chg', text: 'pears' }]);
  assert.equal(r.rows[3].right.n, 4);
});

test('ignore whitespace and case options', () => {
  assert.equal(D.diffLines('a  b\nC', 'a b \nc').same, false);
  assert.equal(D.diffLines('a  b\nC', 'a b \nc', { ignoreWhitespace: true, ignoreCase: true }).same, true);
  assert.equal(D.diffLines('x\r\ny', 'x\ny\n').same, true);
});

test('unified patch output', () => {
  const a = Array.from({ length: 10 }, (_, i) => 'line ' + (i + 1)).join('\n');
  const b = a.replace('line 5', 'LINE 5').replace('line 10', 'line 10\nline 11');
  const p = D.unified(D.diffLines(a, b), { nameA: 'old.txt', nameB: 'new.txt' });
  assert.equal(p, [
    '--- old.txt', '+++ new.txt',
    '@@ -2,9 +2,10 @@',
    ' line 2', ' line 3', ' line 4', '-line 5', '+LINE 5', ' line 6', ' line 7', ' line 8', ' line 9', ' line 10', '+line 11', '',
  ].join('\n'));
  const p2 = D.unified(D.diffLines('', 'new'));
  assert.match(p2, /@@ -0,0 \+1 @@\n\+new/);
});
