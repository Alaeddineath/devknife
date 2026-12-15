'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../lib/cron.js');

const iso = (list) => list.map((ms) => new Date(ms).toISOString().slice(0, 16));

test('parses fields, names, steps, lists and macros', () => {
  const c = C.parse('*/15 9-17 * jan,jul mon-fri');
  assert.ok(c.ok);
  assert.deepEqual([...c.fields.minute.values], [0, 15, 30, 45]);
  assert.deepEqual([...c.fields.hour.values].length, 9);
  assert.deepEqual([...c.fields.month.values], [1, 7]);
  assert.deepEqual([...c.fields.dow.values], [1, 2, 3, 4, 5]);
  assert.deepEqual([...C.parse('0 0 * * 7').fields.dow.values], [0]); // 7 is Sunday too
  assert.deepEqual([...C.parse('5/20 * * * *').fields.minute.values], [5, 25, 45]);
  assert.equal(C.parse('@daily').expr, '0 0 * * *');
});

test('explains what is wrong', () => {
  assert.equal(C.parse('* * *').code, 'fields');
  assert.equal(C.parse('60 * * * *').code, 'range');
  assert.equal(C.parse('*/0 * * * *').code, 'bad_step');
  assert.equal(C.parse('5-1 * * * *').code, 'reversed');
  assert.equal(C.parse('x * * * *').code, 'bad_value');
  assert.equal(C.parse('0 0 L * *').code, 'unsupported');
  assert.equal(C.parse('@reboot').code, 'reboot');
  assert.equal(C.parse('@sometimes').code, 'macro');
});

test('next runs, including day-of-month OR day-of-week and leap days', () => {
  const from = Date.UTC(2026, 11, 18, 10, 0); // Friday 18 Dec 2026, 10:00 UTC
  assert.deepEqual(iso(C.next(C.parse('0 9 * * 1-5'), from, 2, { utc: true })), ['2026-12-21T09:00', '2026-12-22T09:00']);
  assert.deepEqual(iso(C.next(C.parse('*/20 * * * *'), from, 3, { utc: true })), ['2026-12-18T10:20', '2026-12-18T10:40', '2026-12-18T11:00']);
  // the 1st of the month OR any Saturday
  assert.deepEqual(iso(C.next(C.parse('0 0 1 * 6'), from, 3, { utc: true })), ['2026-12-19T00:00', '2026-12-26T00:00', '2027-01-01T00:00']);
  assert.deepEqual(iso(C.next(C.parse('0 0 29 2 *'), from, 2, { utc: true })), ['2028-02-29T00:00', '2032-02-29T00:00']);
  assert.deepEqual(C.next(C.parse('0 0 31 2 *'), from, 1, { utc: true }), []); // never happens
});

test('describes schedules in English, French and Arabic', () => {
  const d = (e, l) => C.describe(C.parse(e), l);
  assert.equal(d('*/5 * * * *', 'en'), 'Every 5 minutes');
  assert.equal(d('0 9 * * 1-5', 'en'), 'At 09:00, Monday through Friday');
  assert.equal(d('*/15 9-17 * * mon-fri', 'en'), 'Every 15 minutes, between 09:00 and 17:59, Monday through Friday');
  assert.equal(d('15 9,17 * * *', 'en'), 'At 09:15 and 17:15');
  assert.equal(d('0 */6 * * *', 'en'), 'At minute 0, every 6 hours');
  assert.equal(d('30 * * * *', 'en'), 'At minute 30 of every hour');
  assert.equal(d('0 0 13 * 5', 'en'), 'At 00:00, on day 13 of the month or on Friday');
  assert.equal(d('0 12 1 jan-mar *', 'en'), 'At 12:00, on day 1 of the month, January through March');
  assert.equal(d('* * * * *', 'en'), 'Every minute');
  assert.equal(d('0 9 * * 1-5', 'fr'), 'À 09:00, du lundi au vendredi');
  assert.equal(d('0 0 */2 * *', 'fr'), 'À 00:00, tous les 2 jours');
  assert.equal(d('*/2 * * * *', 'ar'), 'كل دقيقتين');
  assert.equal(d('*/5 * * * *', 'ar'), 'كل 5 دقائق');
  assert.equal(d('*/30 * * * *', 'ar'), 'كل 30 دقيقة');
});
