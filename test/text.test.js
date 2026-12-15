'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../lib/numbase.js');
const T = require('../lib/textcase.js');

test('number bases from prefixes or a chosen base, exact with BigInt', () => {
  assert.equal(N.parse('0xff').value, 255n);
  assert.equal(N.parse('0b1010_1010').value, 170n);
  assert.equal(N.parse('0o755').value, 493n);
  assert.equal(N.parse('ff', 16).value, 255n);
  assert.equal(N.parse('1Fh').value, 31n);
  assert.equal(N.parse('1 000 000').value, 1000000n);
  assert.equal(N.parse('12a').code, 'digits');
  assert.equal(N.parse('0x10', 2).code, 'digits');
  const big = N.convert(N.parse('340282366920938463463374607431768211455').value);
  assert.equal(big.hex, 'f'.repeat(32));
  assert.equal(big.bits, 128);
});

test('conversions, grouping and two\'s complement', () => {
  const c = N.convert(N.parse('-1').value);
  assert.equal(c.twos[8], 'ff');
  assert.equal(c.twos[32], 'ffffffff');
  const d = N.convert(N.parse('1234567').value);
  assert.equal(d.decGrouped, '1 234 567');
  assert.equal(d.binGrouped, '0001 0010 1101 0110 1000 0111');
  assert.equal(d.oct, '4553207');
  assert.equal(d.twos[8], null);
  assert.equal(N.convert(65n).char, 'A');
});

test('case conversion handles camel, acronyms and accents', () => {
  assert.deepEqual(T.words('parseHTTPResponse_v2 data'), ['parse', 'HTTP', 'Response', 'v2', 'data']);
  const all = T.all('user profile URL');
  assert.equal(all.camel, 'userProfileUrl');
  assert.equal(all.pascal, 'UserProfileUrl');
  assert.equal(all.snake, 'user_profile_url');
  assert.equal(all.constant, 'USER_PROFILE_URL');
  assert.equal(all.kebab, 'user-profile-url');
  assert.equal(all.train, 'User-Profile-Url');
  assert.equal(all.title, 'User Profile Url');
  assert.equal(all.sentence, 'User profile url');
  assert.equal(T.convert('getUserID', 'snake'), 'get_user_id');
  assert.equal(T.slugify("  Crème brûlée: l'été à Alger!  "), 'creme-brulee-lete-a-alger');
});

test('counts and line tools', () => {
  assert.deepEqual(T.count('héllo world\n☕'), { chars: 13, bytes: 16, words: 2, lines: 2, spaces: 2 });
  assert.equal(T.transformLines('b\na\nb\n', 'unique'), 'b\na\n');
  assert.equal(T.transformLines('b\na', 'sort'), 'a\nb');
  assert.equal(T.transformLines('a\n\n b ', 'noblank'), 'a\n b ');
});
