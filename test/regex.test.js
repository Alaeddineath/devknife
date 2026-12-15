'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../lib/regex.js');

test('finds all matches with groups and named groups', () => {
  const r = R.run('(?<y>\\d{4})-(\\d{2})', 'g', 'from 2026-12 to 2027-01');
  assert.equal(r.matches.length, 2);
  assert.deepEqual(r.matches[0], { index: 5, end: 12, text: '2026-12', groups: ['2026', '12'], named: { y: '2026' } });
});

test('empty matches do not loop forever', () => {
  const r = R.run('x*', 'g', 'axb');
  assert.deepEqual(r.matches.map((m) => [m.index, m.text]), [[0, ''], [1, 'x'], [2, ''], [3, '']]);
  const u = R.run('', 'gu', '😀a');
  assert.deepEqual(u.matches.map((m) => m.index), [0, 2, 3]);
});

test('non-global finds one, limit truncates, bad patterns explain themselves', () => {
  assert.equal(R.run('a', '', 'aaa').matches.length, 1);
  const t = R.run('a', 'g', 'a'.repeat(50), 10);
  assert.equal(t.truncated, true);
  assert.equal(t.matches.length, 10);
  const bad = R.run('(', 'g', 'x');
  assert.equal(bad.ok, false);
  assert.match(bad.message, /group|\(/i);
});

test('replace preview, literals and highlight segments', () => {
  assert.equal(R.replace('(\\w+)@(\\w+)', 'g', 'ada@home bob@work', '$2:$1').text, 'home:ada work:bob');
  assert.deepEqual(R.splitLiteral('/ab+c/gi'), { pattern: 'ab+c', flags: 'gi' });
  assert.equal(R.splitLiteral('ab+c'), null);
  const text = 'cat hat';
  const segs = R.segments(text, R.run('.at', 'g', text).matches);
  assert.deepEqual(segs, [{ text: 'cat', match: 0 }, { text: ' ', match: -1 }, { text: 'hat', match: 1 }]);
});

test('library patterns compile and the worker source runs', () => {
  R.LIBRARY.forEach((p) => assert.ok(R.compile(p.pattern, p.flags).ok, p.id));
  const posted = [];
  const self = { postMessage: (m) => posted.push(m) };
  new Function('self', R.WORKER_SOURCE)(self);
  self.onmessage({ data: { pattern: 'b+', flags: 'g', text: 'abbcb', limit: 100 } });
  assert.deepEqual(posted[0].matches.map((m) => m.text), ['bb', 'b']);
});
