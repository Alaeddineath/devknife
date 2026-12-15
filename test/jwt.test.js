'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const J = require('../lib/jwt.js');

// The well-known example token from jwt.io (secret: "your-256-bit-secret").
const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

test('decodes header and payload', () => {
  const d = J.decode('Bearer ' + TOKEN);
  assert.ok(d.ok);
  assert.equal(d.alg, 'HS256');
  assert.equal(d.payload.name, 'John Doe');
  assert.deepEqual(J.timeClaims(d.payload), [{ claim: 'iat', ms: 1516239022000 }]);
});

test('explains decode errors', () => {
  assert.equal(J.decode('').code, 'empty');
  assert.equal(J.decode('a.b').code, 'segments');
  assert.equal(J.decode('a.b.c.d.e').code, 'jwe');
  assert.equal(J.decode('%%%.e30.x').code, 'header_b64');
  assert.equal(J.decode('bm90IGpzb24.e30.x').code, 'header_json');
});

test('expiry status', () => {
  const now = 1700000000000;
  assert.equal(J.status({ exp: 1690000000 }, now).state, 'expired');
  assert.equal(J.status({ exp: 1710000000 }, now).state, 'valid');
  assert.equal(J.status({ nbf: 1710000000, exp: 1720000000 }, now).state, 'not_yet');
  assert.equal(J.status({}, now).state, 'no_exp');
});

test('verifies an HS256 signature with WebCrypto', async () => {
  assert.equal(await J.verify(TOKEN, 'your-256-bit-secret'), true);
  assert.equal(await J.verify(TOKEN, 'wrong'), false);
  await assert.rejects(J.verify('eyJhbGciOiJSUzI1NiJ9.e30.x', 's'), /unsupported_alg/);
});

test('signs new tokens that verify, for every HMAC size', async () => {
  for (const alg of J.HMAC_ALGS) {
    const t = await J.sign({ alg }, { sub: 'ada', exp: 2000000000 }, 'shh');
    const d = J.decode(t);
    assert.equal(d.header.alg, alg);
    assert.equal(d.payload.sub, 'ada');
    assert.equal(await J.verify(t, 'shh'), true);
  }
  const b64 = await J.sign({}, { a: 1 }, 'c2Vj', { secretIsBase64: true });
  assert.equal(await J.verify(b64, 'sec'), true);
});
