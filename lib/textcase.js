/*
 * DevKnife text case tools: turn "user profile URL" or "userProfileURL"
 * into camelCase, snake_case, kebab-case and friends, make URL slugs, and
 * count what is in a piece of text.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.DK = root.DK || {}).textcase = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Split identifiers and phrases into lowercase-able words.
  function words(text) {
    return String(text || '')
      .replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2')        // fooBar -> foo Bar
      .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2')      // URLValue -> URL Value
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean);
  }

  const cap = function (w) { return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); };
  const low = function (w) { return w.toLowerCase(); };

  const CASES = {
    camel: function (ws) { return ws.map(function (w, i) { return i ? cap(w) : low(w); }).join(''); },
    pascal: function (ws) { return ws.map(cap).join(''); },
    snake: function (ws) { return ws.map(low).join('_'); },
    constant: function (ws) { return ws.map(function (w) { return w.toUpperCase(); }).join('_'); },
    kebab: function (ws) { return ws.map(low).join('-'); },
    train: function (ws) { return ws.map(cap).join('-'); },
    dot: function (ws) { return ws.map(low).join('.'); },
    path: function (ws) { return ws.map(low).join('/'); },
    title: function (ws) { return ws.map(cap).join(' '); },
    sentence: function (ws) { return ws.map(function (w, i) { return i ? low(w) : cap(w); }).join(' '); },
    lower: function (ws) { return ws.map(low).join(' '); },
    upper: function (ws) { return ws.map(function (w) { return w.toUpperCase(); }).join(' '); },
  };

  function convert(text, kind) { return CASES[kind](words(text)); }

  function all(text) {
    const ws = words(text);
    const out = {};
    Object.keys(CASES).forEach(function (k) { out[k] = CASES[k](ws); });
    out.slug = slugify(text);
    return out;
  }

  function slugify(text) {
    return String(text || '')
      .normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ø/g, 'o')
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '');
  }

  function count(text) {
    const s = String(text || '');
    return {
      chars: Array.from(s).length,
      bytes: new TextEncoder().encode(s).length,
      words: (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’_-]*/gu) || []).length,
      lines: s === '' ? 0 : s.split(/\r\n|\r|\n/).length,
      spaces: (s.match(/\s/g) || []).length,
    };
  }

  function transformLines(text, op) {
    const lines = String(text || '').split(/\r\n|\r|\n/);
    switch (op) {
      case 'sort': return lines.slice().sort(function (a, b) { return a.localeCompare(b); }).join('\n');
      case 'reverse': return lines.slice().reverse().join('\n');
      case 'unique': return lines.filter(function (l, i) { return lines.indexOf(l) === i; }).join('\n');
      case 'trim': return lines.map(function (l) { return l.trim(); }).join('\n');
      case 'noblank': return lines.filter(function (l) { return l.trim() !== ''; }).join('\n');
      default: return text;
    }
  }

  return { words: words, convert: convert, all: all, slugify: slugify, count: count, transformLines: transformLines, CASES: Object.keys(CASES) };
});
