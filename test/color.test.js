'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../lib/color.js');

test('reads hex, rgb, hsl and names', () => {
  assert.deepEqual(C.parse('#4338ca'), { r: 67, g: 56, b: 202, a: 1 });
  assert.deepEqual(C.parse('#fff'), { r: 255, g: 255, b: 255, a: 1 });
  assert.equal(C.parse('#ff000080').a, 0.502);
  assert.deepEqual(C.parse('rgb(10, 20, 30)'), { r: 10, g: 20, b: 30, a: 1 });
  assert.deepEqual(C.parse('rgb(100% 0% 0% / 50%)'), { r: 255, g: 0, b: 0, a: 0.5 });
  assert.deepEqual(C.parse('hsl(120, 100%, 25%)'), { r: 0, g: 128, b: 0, a: 1 });
  assert.equal(C.parse('RebeccaPurple').name, 'rebeccapurple');
  assert.equal(C.parse('not a colour'), null);
});

test('converts between formats', () => {
  const c = C.parse('#e4572e');
  assert.equal(C.toHex(c), '#e4572e');
  assert.equal(C.toRgb(c), 'rgb(228, 87, 46)');
  assert.equal(C.toHsl(c), 'hsl(14, 77%, 54%)');
  assert.equal(C.toOklch(C.parse('#ffffff')), 'oklch(100% 0 0)');
  assert.equal(C.toOklch(C.parse('#ff0000')), 'oklch(62.8% 0.258 29.2)');
  assert.equal(C.toHex(C.parse('rgb(0 0 0 / 0.5)')), '#00000080');
});

test('WCAG contrast', () => {
  const r = C.contrast(C.parse('#000'), C.parse('#fff'));
  assert.equal(r.ratio, 21);
  assert.equal(r.aaa, true);
  const g = C.contrast(C.parse('#777'), C.parse('#fff'));
  assert.equal(g.ratio, 4.47);
  assert.equal(g.aa, false);
  assert.equal(g.aaLarge, true);
  assert.equal(C.bestText(C.parse('#ffd700')), '#111111');
  assert.equal(C.bestText(C.parse('#1e3a8a')), '#ffffff');
});

test('tint and shade scale keeps 500 as the colour itself', () => {
  const s = C.scale(C.parse('#4338ca'));
  assert.equal(s.length, 10);
  assert.equal(s.find((x) => x.step === 500).hex, '#4338ca');
  assert.ok(C.luminance(C.parse(s[0].hex)) > C.luminance(C.parse(s[9].hex)));
});
