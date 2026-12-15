'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { detect } = require('../lib/detect.js');

test('recognises what was pasted', () => {
  assert.equal(detect('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc')[0], 'jwt');
  assert.equal(detect('{"a": [1, 2]}')[0], 'json');
  assert.equal(detect("{a: 1, // relaxed\n}")[0], 'json');
  assert.equal(detect('1700000000')[0], 'time');
  assert.equal(detect('2026-12-15T10:00:00Z')[0], 'time');
  assert.equal(detect('*/5 * * * *')[0], 'cron');
  assert.equal(detect('@daily')[0], 'cron');
  assert.equal(detect('550e8400-e29b-41d4-a716-446655440000')[0], 'uuid');
  assert.equal(detect('#4338ca')[0], 'color');
  assert.equal(detect('rgb(1,2,3)')[0], 'color');
  assert.equal(detect('0xdeadbeef')[0], 'numbase');
  assert.equal(detect('/^a+$/gi')[0], 'regex');
  assert.equal(detect('https://example.com/a?b=c')[0], 'url');
  assert.equal(detect('caf%C3%A9%20au%20lait')[0], 'url');
  assert.equal(detect('Tom &amp; Jerry')[0], 'html');
  assert.equal(detect('SGVsbG8sIHdvcmxkIQ==')[0], 'base64');
  assert.equal(detect('48656c6c6f20776f726c64')[0], 'hex');
  assert.equal(detect('getUserProfile')[0], 'case');
  assert.equal(detect('42')[0], 'numbase');
  assert.deepEqual(detect('   '), []);
});
