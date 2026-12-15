'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../lib/hash.js');

test('MD5 matches the RFC 1321 test suite', () => {
  assert.equal(H.md5(''), 'd41d8cd98f00b204e9800998ecf8427e');
  assert.equal(H.md5('abc'), '900150983cd24fb0d6963f7d28e17f72');
  assert.equal(H.md5('message digest'), 'f96b697d7cb7938d525a2f31aaf161d0');
  assert.equal(H.md5('12345678901234567890123456789012345678901234567890123456789012345678901234567890'), '57edf4a22be3c955ac49da2e2107b67a');
  assert.equal(H.md5('café'), require('crypto').createHash('md5').update('café').digest('hex'));
});

test('CRC-32 and the SHA family', async () => {
  assert.equal(H.crc32('The quick brown fox jumps over the lazy dog'), '414fa339');
  assert.equal(await H.sha('SHA-256', 'abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(await H.sha('SHA-1', 'abc'), 'a9993e364706816aba3e25717850c26c9cd0d89d');
  assert.equal(await H.hmac('SHA-256', 'key', 'The quick brown fox jumps over the lazy dog'), 'f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8');
  const all = await H.all('x');
  assert.deepEqual(Object.keys(all), ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512', 'CRC-32']);
});

test('UUID v4 and v7 have the right shape, v7 sorts by time', () => {
  const v4 = H.uuidv4();
  assert.match(v4, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const a = H.uuidv7(1700000000000), b = H.uuidv7(1700000000001);
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.ok(a < b);
  assert.equal(H.inspectUuid(a).ms, 1700000000000);
  assert.equal(new Set(Array.from({ length: 1000 }, H.uuidv4)).size, 1000);
});

test('inspects UUIDs of several versions', () => {
  const v1 = H.inspectUuid('{C232AB00-9414-11EC-B3C8-9E6BDECED846}'); // RFC 9562 example
  assert.equal(v1.version, 1);
  assert.equal(new Date(v1.ms).toISOString(), '2022-02-22T19:22:22.000Z');
  assert.equal(v1.variant, 'rfc');
  assert.equal(H.inspectUuid('00000000-0000-0000-0000-000000000000').special, 'nil');
  assert.equal(H.inspectUuid('nope').code, 'uuid_invalid');
});

test('passwords use only the chosen characters', () => {
  const p = H.password(64, { digits: true });
  assert.match(p, /^\d{64}$/);
  const q = H.password(40, { lower: true, upper: true, noAmbiguous: true });
  assert.equal(q.length, 40);
  assert.doesNotMatch(q, /[O0Il1]/);
  assert.equal(H.entropyBits(16, { lower: true, upper: true, digits: true }), 95);
  assert.match(H.hexToken(16), /^[0-9a-f]{32}$/);
});
