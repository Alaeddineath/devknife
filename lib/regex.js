/*
 * DevKnife regex engine helpers: compile a pattern (or a pasted /literal/flags),
 * list every match with its groups, and preview a replacement. The page runs
 * these in a Web Worker with a time limit, so a catastrophic pattern like
 * (a+)+$ cannot freeze the tab.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.DK = root.DK || {}).regex = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // "/ab+c/gi" -> { pattern: 'ab+c', flags: 'gi' }; anything else is a plain pattern.
  function splitLiteral(input) {
    const m = /^\/([\s\S]+)\/([a-z]*)$/.exec(String(input));
    return m ? { pattern: m[1], flags: m[2] } : null;
  }

  function compile(pattern, flags) {
    const f = Array.from(new Set(String(flags || '').split(''))).join('');
    try { return { ok: true, re: new RegExp(pattern, f) }; }
    catch (e) { return { ok: false, message: String(e.message).replace(/^Invalid regular expression: /, '') }; }
  }

  function run(pattern, flags, text, limit) {
    const c = compile(pattern, flags);
    if (!c.ok) return { ok: false, message: c.message };
    const re = c.re;
    const max = limit || 1000;
    const matches = [];
    const s = String(text);
    if (!re.global && !re.sticky) {
      const m = re.exec(s);
      if (m) matches.push(shape(m));
      return { ok: true, matches: matches, truncated: false };
    }
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(s)) !== null) {
      matches.push(shape(m));
      if (m[0] === '') {
        // step past an empty match, by a whole code point in unicode mode
        const cp = s.codePointAt(re.lastIndex);
        re.lastIndex += (re.unicode || re.unicodeSets) && cp > 0xffff ? 2 : 1;
      }
      if (matches.length >= max) return { ok: true, matches: matches, truncated: true };
      if (re.lastIndex > s.length) break;
    }
    return { ok: true, matches: matches, truncated: false };
  }

  function shape(m) {
    return {
      index: m.index,
      end: m.index + m[0].length,
      text: m[0],
      groups: Array.prototype.slice.call(m, 1),
      named: m.groups ? Object.assign({}, m.groups) : null,
    };
  }

  function replace(pattern, flags, text, replacement) {
    const c = compile(pattern, flags);
    if (!c.ok) return { ok: false, message: c.message };
    return { ok: true, text: String(text).replace(c.re, String(replacement)) };
  }

  // Split `text` into [{text, match: index|-1}] for highlighting.
  function segments(text, matches) {
    const out = [];
    let pos = 0;
    matches.forEach(function (m, i) {
      if (m.index > pos) out.push({ text: text.slice(pos, m.index), match: -1 });
      if (m.end > m.index && m.index >= pos) { out.push({ text: text.slice(m.index, m.end), match: i }); pos = m.end; }
    });
    if (pos < text.length) out.push({ text: text.slice(pos), match: -1 });
    return out;
  }

  // Plain description of each flag, for the UI.
  const FLAGS = ['g', 'i', 'm', 's', 'u', 'y', 'd'];

  // A few ready-made patterns developers reach for.
  const LIBRARY = [
    { id: 'email', pattern: '[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+', flags: 'g' },
    { id: 'url', pattern: 'https?:\\/\\/[^\\s/$.?#].[^\\s]*', flags: 'gi' },
    { id: 'ipv4', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b', flags: 'g' },
    { id: 'uuid', pattern: '\\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\b', flags: 'gi' },
    { id: 'date', pattern: '\\b(?<year>\\d{4})-(?<month>0[1-9]|1[0-2])-(?<day>0[1-9]|[12]\\d|3[01])\\b', flags: 'g' },
    { id: 'hex', pattern: '#(?:[0-9a-f]{3}){1,2}\\b', flags: 'gi' },
    { id: 'semver', pattern: '\\bv?(\\d+)\\.(\\d+)\\.(\\d+)(?:-([\\w.-]+))?(?:\\+([\\w.-]+))?\\b', flags: 'g' },
    { id: 'phone', pattern: '\\+?\\d{1,3}[ .-]?\\(?\\d{1,4}\\)?(?:[ .-]?\\d{2,4}){2,4}', flags: 'g' },
  ];

  // The worker source: the same run() logic, posted back as plain data.
  const WORKER_SOURCE = 'self.onmessage=function(e){var d=e.data;' +
    'try{var res=(' + run.toString().replace(/compile\(/g, '__compile(').replace(/shape\(/g, '__shape(') + ')(d.pattern,d.flags,d.text,d.limit);self.postMessage(res);}' +
    'catch(err){self.postMessage({ok:false,message:String(err&&err.message||err)});}};' +
    'function __compile' + compile.toString().replace(/^function compile/, '') + ';' +
    'function __shape' + shape.toString().replace(/^function shape/, '') + ';';

  return { splitLiteral: splitLiteral, compile: compile, run: run, replace: replace, segments: segments, FLAGS: FLAGS, LIBRARY: LIBRARY, WORKER_SOURCE: WORKER_SOURCE };
});
