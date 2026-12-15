'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const i18n = require('../i18n.js');

const placeholders = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');

test('French and Arabic have every English key with the same placeholders', () => {
  const en = i18n.STRINGS.en;
  for (const code of ['fr', 'ar']) {
    const other = i18n.STRINGS[code];
    for (const k of Object.keys(en)) {
      assert.ok(typeof other[k] === 'string' && other[k].length, code + ' is missing ' + k);
      assert.strictEqual(placeholders(other[k]), placeholders(en[k]), code + ' placeholders differ for ' + k);
    }
    assert.deepStrictEqual(Object.keys(other).filter((k) => !(k in en)), [], code + ' has extra keys');
  }
});

test('every literal key used in the screens exists', () => {
  const src = ['ui.js', 'tools.js', 'app.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
  const keys = new Set();
  for (const m of src.matchAll(/\bt\(\s*'([a-z0-9_]+)'\s*[,)]/g)) keys.add(m[1]);
  for (const m of src.matchAll(/'(cs_[a-z]+|u_[a-z]+|sig_[a-z]+)'/g)) keys.add(m[1]);
  const missing = [...keys].filter((k) => !(k in i18n.STRINGS.en));
  assert.deepStrictEqual(missing, []);
});

test('t fills placeholders and falls back', () => {
  i18n.setLang('fr');
  assert.strictEqual(i18n.t('n_matches', { n: 3 }), 'Correspondances : 3');
  assert.strictEqual(i18n.t('no_such_key'), 'no_such_key');
  assert.strictEqual(i18n.setLang('xx'), 'en');
  assert.strictEqual(i18n.t('day_n', { n: 7 }), 'Day 7');
});
