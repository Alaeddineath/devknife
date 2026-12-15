'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../lib/time.js');

test('guesses the unit of a Unix timestamp from its length', () => {
  assert.deepEqual(T.parse('1700000000'), { ok: true, ms: 1700000000000, unit: 's' });
  assert.deepEqual(T.parse('1700000000123'), { ok: true, ms: 1700000000123, unit: 'ms' });
  assert.deepEqual(T.parse('1700000000123456'), { ok: true, ms: 1700000000123.456, unit: 'us' });
  assert.deepEqual(T.parse('1700000000123456789'), { ok: true, ms: 1700000000123, unit: 'ns' });
  assert.equal(T.parse('1700000000.5').ms, 1700000000500);
  assert.equal(T.parse('-86400').ms, -86400000);
});

test('reads ISO, log-style and RFC dates', () => {
  assert.equal(T.parse('2026-12-15T10:00:00Z').ms, Date.UTC(2026, 11, 15, 10));
  assert.equal(T.parse('2026-12-15T10:00:00.123456+01:00').ms, Date.UTC(2026, 11, 15, 9, 0, 0, 123));
  assert.equal(T.parse('2026-12-15 10:00:00Z').ms, Date.UTC(2026, 11, 15, 10));
  assert.equal(T.parse('Tue, 15 Dec 2026 10:00:00 GMT').ms, Date.UTC(2026, 11, 15, 10));
  assert.equal(T.parse('now', 42).ms, 42);
  assert.equal(T.parse('soon').code, 'unknown');
  assert.equal(T.parse('').code, 'empty');
});

test('shows a moment in other time zones', () => {
  const ms = Date.UTC(2026, 6, 1, 12, 30, 0);
  assert.deepEqual(T.inZone(ms, 'UTC'), { text: '2026-07-01 12:30:00', offset: '+00:00', iso: '2026-07-01T12:30:00Z' });
  assert.equal(T.inZone(ms, 'Africa/Algiers').text, '2026-07-01 13:30:00');
  assert.equal(T.inZone(ms, 'America/New_York').offset, '-04:00');
  assert.equal(T.inZone(Date.UTC(2026, 0, 1, 12), 'America/New_York').offset, '-05:00');
  assert.equal(T.inZone(ms, 'Asia/Kolkata').offset, '+05:30');
  assert.equal(T.isValidZone('Europe/Paris'), true);
  assert.equal(T.isValidZone('Mars/Olympus'), false);
});

test('formats, week numbers and relative time', () => {
  const ms = Date.UTC(2026, 11, 15, 10, 0, 0);
  const f = T.formats(ms, ms + 3 * 3600e3, 'en');
  assert.equal(f.unixS, '1797328800');
  assert.equal(f.iso, '2026-12-15T10:00:00.000Z');
  assert.equal(f.rfc2822, 'Tue, 15 Dec 2026 10:00:00 GMT');
  assert.equal(f.relative, '3 hours ago');
  assert.equal(f.dayOfYear, 349);
  assert.equal(f.week, '2026-W51');
  assert.equal(T.isoWeek(Date.UTC(2027, 0, 1)).week, 53); // 1 Jan 2027 is a Friday, so it still belongs to 2026-W53
  assert.equal(T.relative(ms + 864e5, ms, 'en'), 'tomorrow');
  assert.equal(T.relative(ms + 864e5, ms, 'fr'), 'demain');
  assert.equal(T.duration(93784000), '1d 2h 3m 4s');
  assert.equal(T.duration(0), '0s');
});
