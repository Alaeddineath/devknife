'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../lib/encode.js');

test('base64 round-trips UTF-8, standard and URL-safe', () => {
  assert.equal(E.base64Encode('café ☕'), 'Y2Fmw6kg4piV');
  assert.equal(E.base64Decode('Y2Fmw6kg4piV').text, 'café ☕');
  assert.equal(E.base64Encode('??>'), 'Pz8+');
  assert.equal(E.base64Encode('??>', { url: true }), 'Pz8-');
  assert.equal(E.base64Decode('Pz8-').text, '??>');
  assert.equal(E.base64Decode('aGk').text, 'hi'); // missing padding
  assert.equal(E.base64Decode('aG\nk=').text, 'hi');
  assert.equal(E.base64Decode('data:text/plain;base64,aGk=').text, 'hi');
});

test('base64 errors and binary content', () => {
  assert.equal(E.base64Decode('a$b').code, 'b64_chars');
  assert.equal(E.base64Decode('abcde').code, 'b64_length');
  const bin = E.base64Decode('/w==');
  assert.equal(bin.utf8, false);
  assert.equal(bin.hex, 'ff');
});

test('URL encoding: component, full URL and form style', () => {
  assert.equal(E.urlEncode('a b&c=d/é'), 'a%20b%26c%3Dd%2F%C3%A9');
  assert.equal(E.urlEncode('https://x.dz/a b?q=1', { full: true }), 'https://x.dz/a%20b?q=1');
  assert.equal(E.urlEncode('a b', { plusSpaces: true }), 'a+b');
  assert.equal(E.urlDecode('a+b%26c').text, 'a b&c');
  const bad = E.urlDecode('ok%20then%E0%A4%A');
  assert.equal(bad.ok, false);
  assert.equal(bad.text, 'ok then%E0%A4%A');
});

test('HTML entities', () => {
  assert.equal(E.htmlEncode('<a href="x">Tom & Jerry\'s</a>'), '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
  assert.equal(E.htmlEncode('é☕', { nonAscii: true }), '&#233;&#9749;');
  assert.equal(E.htmlDecode('&lt;b&gt; &amp;amp; &#x2615; &#233; &eacute; &bogus;'), '<b> &amp; ☕ é é &bogus;');
});

test('hex encode and decode', () => {
  assert.equal(E.hexEncode('hi!'), '686921');
  assert.equal(E.hexDecode('68:69 21').text, 'hi!');
  assert.equal(E.hexDecode('0x68 0x69').text, 'hi');
  assert.equal(E.hexDecode('abc').code, 'hex_length');
  assert.equal(E.hexDecode('zz').code, 'hex_chars');
});

test('URL inspector splits a URL and its query', () => {
  const u = E.inspectUrl('https://user:secret@api.example.com:8443/v1/search%20me?q=caf%C3%A9&tag=a&tag=b#top');
  assert.equal(u.host, 'api.example.com');
  assert.equal(u.port, '8443');
  assert.equal(u.path, '/v1/search me');
  assert.equal(u.password, '••••');
  assert.deepEqual(u.params, [['q', 'café'], ['tag', 'a'], ['tag', 'b']]);
  assert.equal(u.hash, 'top');
  assert.equal(E.inspectUrl('not a url').code, 'url_invalid');
});
