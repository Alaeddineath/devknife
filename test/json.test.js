'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const J = require('../lib/json.js');

test('formats valid JSON with 2 spaces, tabs or minified', () => {
  const r = J.parse('{"b":1,"a":[true,null,"x"],"c":{}}');
  assert.ok(r.ok);
  assert.equal(J.stringify(r.value), '{\n  "b": 1,\n  "a": [\n    true,\n    null,\n    "x"\n  ],\n  "c": {}\n}');
  assert.equal(J.stringify(r.value, { indent: 0 }), '{"b":1,"a":[true,null,"x"],"c":{}}');
  assert.equal(J.stringify(r.value, { indent: '\t' }).split('\n')[1], '\t"b": 1,');
});

test('sorts keys when asked, deeply', () => {
  const r = J.parse('{"z":{"y":1,"x":2},"a":0}');
  assert.equal(J.stringify(r.value, { indent: 0, sortKeys: true }), '{"a":0,"z":{"x":2,"y":1}}');
});

test('keeps big and precise numbers exactly as written', () => {
  const r = J.parse('{"id":12345678901234567890,"price":1.10,"e":-2.5E+3}');
  assert.equal(J.stringify(r.value, { indent: 0 }), '{"id":12345678901234567890,"price":1.10,"e":-2.5E+3}');
});

test('reports errors with line and column', () => {
  const r = J.parse('{\n  "a": 1,\n  "b": 2,\n}');
  assert.equal(r.ok, false);
  assert.equal(r.error.code, 'trailing_comma');
  assert.equal(r.error.line, 4);
  assert.equal(r.error.col, 1);
  const r2 = J.parse('{"a" 1}');
  assert.equal(r2.error.code, 'expected');
  assert.equal(r2.error.params.what, ':');
  assert.equal(r2.error.col, 6);
  assert.equal(J.parse('[1, 2').error.code, 'unclosed');
  assert.equal(J.parse('').error.code, 'empty');
  assert.equal(J.parse('{} x').error.code, 'trailing');
  assert.equal(J.parse('"a\\qb"').error.code, 'bad_escape');
  assert.equal(J.parse('01').error.code, 'bad_number');
  assert.equal(J.parse("{'a':1}").error.code, 'expected');
});

test('relaxed mode repairs comments, trailing commas, quotes and bare keys', () => {
  const src = "// config\n{name: 'Ada', tags: ['x', 'y',], /* note */ n: +.5, big: 007,}";
  assert.equal(J.parse(src).ok, false);
  const r = J.parse(src, { relaxed: true });
  assert.ok(r.ok, JSON.stringify(r.error));
  assert.equal(J.stringify(r.value, { indent: 0 }), '{"name":"Ada","tags":["x","y"],"n":0.5,"big":7}');
});

test('warns about duplicate keys and the last one wins', () => {
  const r = J.parse('{"a":1,\n"a":2}');
  assert.equal(r.warnings.length, 1);
  assert.deepEqual([r.warnings[0].key, r.warnings[0].line], ['a', 2]);
  assert.equal(J.toJS(r.value).a, 2);
});

test('handles unicode escapes and strips a BOM', () => {
  const r = J.parse('﻿"caf\\u00e9 ☕"');
  assert.equal(r.value.v, 'café ☕');
});

test('path queries with dots, brackets and wildcards', () => {
  const r = J.parse('{"users":[{"name":"Ada","tags":["x"]},{"name":"Linus"}],"a b":{"c":1}}');
  assert.deepEqual(J.query(r.value, '$.users[1].name').map(J.toJS), ['Linus']);
  assert.deepEqual(J.query(r.value, 'users[*].name').map(J.toJS), ['Ada', 'Linus']);
  assert.deepEqual(J.query(r.value, '$["a b"].c').map(J.toJS), [1]);
  assert.deepEqual(J.query(r.value, 'users.0.tags.0').map(J.toJS), ['x']);
  assert.deepEqual(J.query(r.value, '$.nope'), []);
  assert.equal(J.query(r.value, '$.[['), null);
});

test('converts to YAML', () => {
  const r = J.parse('{"name":"Ada","on":"yes","n":1,"list":[1,{"a":"b","c":[]}],"empty":{},"multi":"a\\nb","nested":{"k":null}}');
  assert.equal(J.toYAML(r.value), [
    'name: Ada',
    '"on": "yes"', // YAML 1.1 reads on, n, yes as booleans, even as keys
    '"n": 1',
    'list:',
    '  - 1',
    '  - a: b',
    '    c: []',
    'empty: {}',
    'multi: "a\\nb"',
    'nested:',
    '  k: null',
  ].join('\n'));
});

test('generates TypeScript interfaces, merging array items', () => {
  const r = J.parse('{"id":1,"user":{"name":"Ada","email":null},"posts":[{"title":"a","likes":2},{"title":"b","draft":true}],"tags":["x",1],"data-x":[]}');
  const ts = J.toTypeScript(r.value, 'Response');
  assert.match(ts, /export interface Response \{\n  id: number;\n  user: User;\n  posts: Post\[\];\n  tags: \(string \| number\)\[\];\n  "data-x": unknown\[\];\n\}/);
  assert.match(ts, /export interface User \{\n  name: string;\n  email: null;\n\}/);
  assert.match(ts, /export interface Post \{\n  title: string;\n  likes\?: number;\n  draft\?: boolean;\n\}/);
  assert.match(J.toTypeScript(J.parse('[{"a":1}]').value, 'items'), /export type Items = Item\[\];/);
});

test('stats count keys, values and depth', () => {
  assert.deepEqual(J.stats(J.parse('{"a":[1,2],"b":{"c":true}}').value), { keys: 3, values: 6, depth: 2 });
});
