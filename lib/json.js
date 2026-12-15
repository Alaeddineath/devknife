/*
 * DevKnife JSON engine.
 *
 * A small hand-written JSON parser instead of JSON.parse, for three reasons:
 *   1. errors come back with an exact line and column, the same in every browser;
 *   2. numbers keep their original text, so 12345678901234567890 or 1.10
 *      survive formatting untouched (JSON.parse would round or rewrite them);
 *   3. a "relaxed" mode accepts the JSON people actually paste: comments,
 *      trailing commas, single quotes and unquoted keys, and turns it into
 *      strict JSON.
 *
 * Parsed values are small nodes:
 *   { t: 'obj', e: [[key, node], ...] }   keys keep their order and duplicates
 *   { t: 'arr', v: [node, ...] }
 *   { t: 'str', v: 'text' }
 *   { t: 'num', raw: '1.50' }
 *   { t: 'bool', v: true }
 *   { t: 'null' }
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.DK = root.DK || {}).json = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function lineCol(text, pos) {
    let line = 1, col = 1;
    for (let i = 0; i < pos && i < text.length; i++) {
      if (text[i] === '\n') { line++; col = 1; } else col++;
    }
    return { line: line, col: col };
  }

  function ParseError(code, pos, params) {
    this.code = code; this.pos = pos; this.params = params || {};
  }

  const ID_START = /[A-Za-z_$]/;
  const ID_PART = /[A-Za-z0-9_$]/;

  function parse(text, opts) {
    const relaxed = !!(opts && opts.relaxed);
    let src = String(text == null ? '' : text);
    let offset = 0;
    if (src.charCodeAt(0) === 0xfeff) { src = src.slice(1); offset = 1; }
    let i = 0;
    const warnings = [];

    function fail(code, params, at) { throw new ParseError(code, at == null ? i : at, params); }
    function describe(ch) { return ch === undefined ? '' : ch; }

    function skip() {
      for (;;) {
        const c = src[i];
        if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { i++; continue; }
        if (c === '/' && (src[i + 1] === '/' || src[i + 1] === '*')) {
          if (!relaxed) fail('comment');
          if (src[i + 1] === '/') {
            while (i < src.length && src[i] !== '\n') i++;
          } else {
            const end = src.indexOf('*/', i + 2);
            if (end < 0) fail('unexpected_end', null, src.length);
            i = end + 2;
          }
          continue;
        }
        if (relaxed && (c === ' ' || c === '﻿')) { i++; continue; }
        return;
      }
    }

    function value() {
      skip();
      const c = src[i];
      if (c === undefined) fail('unexpected_end');
      if (c === '{') return object();
      if (c === '[') return array();
      if (c === '"' || (relaxed && c === "'")) return { t: 'str', v: string() };
      if (c === '-' || (c >= '0' && c <= '9') || (relaxed && (c === '+' || c === '.'))) return number();
      if (src.startsWith('true', i)) { i += 4; return { t: 'bool', v: true }; }
      if (src.startsWith('false', i)) { i += 5; return { t: 'bool', v: false }; }
      if (src.startsWith('null', i)) { i += 4; return { t: 'null' }; }
      if (relaxed && src.startsWith('undefined', i)) { i += 9; return { t: 'null' }; }
      fail('unexpected_char', { ch: describe(c) });
    }

    function object() {
      const start = i;
      i++; // {
      const entries = [];
      const seen = Object.create(null);
      skip();
      if (src[i] === '}') { i++; return { t: 'obj', e: entries }; }
      for (;;) {
        skip();
        let key;
        const keyPos = i;
        if (src[i] === '"' || (relaxed && src[i] === "'")) key = string();
        else if (relaxed && src[i] !== undefined && ID_START.test(src[i])) {
          const s = i;
          while (i < src.length && ID_PART.test(src[i])) i++;
          key = src.slice(s, i);
        } else if (relaxed && src[i] === '}' && entries.length) { i++; return { t: 'obj', e: entries }; }
        else if (src[i] === undefined) fail('unexpected_end');
        else fail('expected', { what: 'key', ch: describe(src[i]) });
        if (key in seen) {
          const lc = lineCol(src, keyPos);
          warnings.push({ code: 'dup_key', key: key, line: lc.line, col: lc.col });
        }
        seen[key] = true;
        skip();
        if (src[i] !== ':') src[i] === undefined ? fail('unexpected_end') : fail('expected', { what: ':', ch: describe(src[i]) });
        i++;
        entries.push([key, value()]);
        skip();
        if (src[i] === ',') {
          i++;
          skip();
          if (src[i] === '}') {
            if (!relaxed) fail('trailing_comma', null, i);
            i++;
            return { t: 'obj', e: entries };
          }
          continue;
        }
        if (src[i] === '}') { i++; return { t: 'obj', e: entries }; }
        if (src[i] === undefined) fail('unclosed', { what: '{' }, start);
        fail('expected', { what: ', }', ch: describe(src[i]) });
      }
    }

    function array() {
      const start = i;
      i++; // [
      const items = [];
      skip();
      if (src[i] === ']') { i++; return { t: 'arr', v: items }; }
      for (;;) {
        items.push(value());
        skip();
        if (src[i] === ',') {
          i++;
          skip();
          if (src[i] === ']') {
            if (!relaxed) fail('trailing_comma', null, i);
            i++;
            return { t: 'arr', v: items };
          }
          continue;
        }
        if (src[i] === ']') { i++; return { t: 'arr', v: items }; }
        if (src[i] === undefined) fail('unclosed', { what: '[' }, start);
        fail('expected', { what: ', ]', ch: describe(src[i]) });
      }
    }

    function string() {
      const quote = src[i];
      const start = i;
      i++;
      let out = '';
      for (;;) {
        const c = src[i];
        if (c === undefined) fail('unclosed', { what: quote }, start);
        if (c === quote) { i++; return out; }
        if (c === '\\') {
          const e = src[i + 1];
          const map = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
          if (e in map) { out += map[e]; i += 2; continue; }
          if (relaxed && e === "'") { out += "'"; i += 2; continue; }
          if (e === 'u') {
            const hex = src.slice(i + 2, i + 6);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail('bad_escape', { esc: '\\u' + hex });
            out += String.fromCharCode(parseInt(hex, 16));
            i += 6;
            continue;
          }
          fail('bad_escape', { esc: '\\' + describe(e) });
        }
        if (c < ' ') {
          if (!relaxed) fail('control_char');
          out += c; i++; continue;
        }
        out += c;
        i++;
      }
    }

    function number() {
      const start = i;
      let raw;
      if (relaxed) {
        const m = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i));
        if (!m) fail('bad_number');
        i += m[0].length;
        // Normalise to strict JSON: no leading +, no bare dot.
        raw = m[0].replace(/^\+/, '').replace(/^(-?)\./, '$10.').replace(/\.(?=[eE]|$)/, '');
        const n = Number(raw);
        if (!isFinite(n)) fail('bad_number', null, start);
        if (/^-?0\d/.test(raw)) raw = raw.replace(/^(-?)0+(?=\d)/, '$1');
      } else {
        const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(src.slice(i));
        if (!m) fail('bad_number');
        i += m[0].length;
        if (src[i] !== undefined && /[0-9.eE]/.test(src[i])) fail('bad_number', null, start);
        raw = m[0];
      }
      return { t: 'num', raw: raw };
    }

    try {
      skip();
      if (i >= src.length) fail('empty', null, 0);
      const node = value();
      skip();
      if (i < src.length) fail('trailing', { ch: describe(src[i]) });
      return { ok: true, value: node, warnings: warnings };
    } catch (e) {
      if (!(e instanceof ParseError)) throw e;
      const lc = lineCol(src, e.pos);
      return { ok: false, error: { code: e.code, params: e.params, pos: e.pos + offset, line: lc.line, col: lc.col } };
    }
  }

  // ---------- output ----------

  function sortedEntries(entries, sortKeys) {
    if (!sortKeys) return entries;
    return entries.slice().sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  }

  function stringify(node, opts) {
    opts = opts || {};
    const unit = opts.indent === undefined ? 2 : opts.indent;
    const pad = unit === 0 || unit === '' ? null : (typeof unit === 'number' ? ' '.repeat(unit) : unit);
    const sortKeys = !!opts.sortKeys;
    function out(n, depth) {
      switch (n.t) {
        case 'null': return 'null';
        case 'bool': return n.v ? 'true' : 'false';
        case 'num': return n.raw;
        case 'str': return JSON.stringify(n.v);
        case 'arr': {
          if (!n.v.length) return '[]';
          if (!pad) return '[' + n.v.map(function (x) { return out(x, depth + 1); }).join(',') + ']';
          const inner = pad.repeat(depth + 1);
          return '[\n' + n.v.map(function (x) { return inner + out(x, depth + 1); }).join(',\n') + '\n' + pad.repeat(depth) + ']';
        }
        case 'obj': {
          if (!n.e.length) return '{}';
          const es = sortedEntries(n.e, sortKeys);
          if (!pad) return '{' + es.map(function (kv) { return JSON.stringify(kv[0]) + ':' + out(kv[1], depth + 1); }).join(',') + '}';
          const inner = pad.repeat(depth + 1);
          return '{\n' + es.map(function (kv) { return inner + JSON.stringify(kv[0]) + ': ' + out(kv[1], depth + 1); }).join(',\n') + '\n' + pad.repeat(depth) + '}';
        }
      }
      throw new Error('unknown node');
    }
    return out(node, 0);
  }

  function toJS(n) {
    switch (n.t) {
      case 'null': return null;
      case 'bool': return n.v;
      case 'num': return Number(n.raw);
      case 'str': return n.v;
      case 'arr': return n.v.map(toJS);
      case 'obj': {
        const o = {};
        n.e.forEach(function (kv) { Object.defineProperty(o, kv[0], { value: toJS(kv[1]), enumerable: true, writable: true, configurable: true }); });
        return o;
      }
    }
  }

  function fromJS(v) {
    if (v === null || v === undefined) return { t: 'null' };
    if (typeof v === 'boolean') return { t: 'bool', v: v };
    if (typeof v === 'number') return isFinite(v) ? { t: 'num', raw: String(v) } : { t: 'null' };
    if (typeof v === 'string') return { t: 'str', v: v };
    if (Array.isArray(v)) return { t: 'arr', v: v.map(fromJS) };
    return { t: 'obj', e: Object.keys(v).map(function (k) { return [k, fromJS(v[k])]; }) };
  }

  function stats(node) {
    let keys = 0, values = 0, depth = 0;
    (function walk(n, d) {
      values++;
      if (d > depth) depth = d;
      if (n.t === 'arr') n.v.forEach(function (x) { walk(x, d + 1); });
      if (n.t === 'obj') { keys += n.e.length; n.e.forEach(function (kv) { walk(kv[1], d + 1); }); }
    })(node, 0);
    return { keys: keys, values: values, depth: depth };
  }

  // ---------- path query: $.a.b[0]["key with space"], * wildcard ----------

  function parsePath(path) {
    const p = String(path || '').trim();
    const parts = [];
    let i = 0;
    if (p[i] === '$') i++;
    while (i < p.length) {
      if (p[i] === '.') {
        i++;
        if (p[i] === '*') { parts.push('*'); i++; continue; }
        const m = /^[^.[\]]+/.exec(p.slice(i));
        if (!m) return null;
        parts.push(m[0]); i += m[0].length;
      } else if (p[i] === '[') {
        const rest = p.slice(i);
        let m;
        if ((m = /^\[\s*(\d+)\s*\]/.exec(rest))) parts.push(Number(m[1]));
        else if ((m = /^\[\s*\*\s*\]/.exec(rest))) parts.push('*');
        else if ((m = /^\[\s*"((?:[^"\\]|\\.)*)"\s*\]/.exec(rest))) parts.push(JSON.parse('"' + m[1] + '"'));
        else if ((m = /^\[\s*'((?:[^'\\]|\\.)*)'\s*\]/.exec(rest))) parts.push(m[1].replace(/\\(.)/g, '$1'));
        else return null;
        i += m[0].length;
      } else if (i === 0 || (i === 1 && p[0] === '$')) {
        const m = /^[^.[\]]+/.exec(p.slice(i));
        parts.push(m[0]); i += m[0].length;
      } else return null;
    }
    return parts;
  }

  function query(node, path) {
    const parts = parsePath(path);
    if (!parts) return null;
    let current = [node];
    parts.forEach(function (part) {
      const next = [];
      current.forEach(function (n) {
        if (part === '*') {
          if (n.t === 'arr') next.push.apply(next, n.v);
          if (n.t === 'obj') n.e.forEach(function (kv) { next.push(kv[1]); });
        } else if (n.t === 'arr') {
          const idx = typeof part === 'number' ? part : (/^\d+$/.test(part) ? Number(part) : -1);
          if (idx >= 0 && idx < n.v.length) next.push(n.v[idx]);
        } else if (n.t === 'obj') {
          for (let k = n.e.length - 1; k >= 0; k--) {
            if (n.e[k][0] === String(part)) { next.push(n.e[k][1]); break; }
          }
        }
      });
      current = next;
    });
    return current;
  }

  // ---------- YAML ----------

  const YAML_PLAIN = /^[A-Za-z_][A-Za-z0-9_ ./-]*$/;
  const YAML_RESERVED = /^(true|false|yes|no|on|off|null|y|n|~)$/i;

  function yamlString(s) {
    if (s === '' || !YAML_PLAIN.test(s) || / $/.test(s) || YAML_RESERVED.test(s) || /^[-+.]?\d/.test(s)) return JSON.stringify(s);
    return s;
  }

  function toYAML(node) {
    function block(n) { return (n.t === 'obj' && n.e.length > 0) || (n.t === 'arr' && n.v.length > 0); }
    function scalar(n) {
      switch (n.t) {
        case 'null': return 'null';
        case 'bool': return n.v ? 'true' : 'false';
        case 'num': return n.raw;
        case 'str': return yamlString(n.v);
        case 'arr': return '[]';
        case 'obj': return '{}';
      }
    }
    function emit(n, lvl) {
      const pad = '  '.repeat(lvl);
      if (n.t === 'obj') {
        return n.e.map(function (kv) {
          return pad + yamlString(kv[0]) + ':' + (block(kv[1]) ? '\n' + emit(kv[1], lvl + 1) : ' ' + scalar(kv[1]));
        }).join('\n');
      }
      return n.v.map(function (x) {
        if (!block(x)) return pad + '- ' + scalar(x);
        if (x.t === 'obj') return pad + '- ' + emit(x, lvl + 1).replace(/^\s+/, '');
        return pad + '-\n' + emit(x, lvl + 1);
      }).join('\n');
    }
    return block(node) ? emit(node, 0) : scalar(node);
  }

  // ---------- TypeScript types ----------

  function shape(n) {
    switch (n.t) {
      case 'null': return { k: 'prim', n: 'null' };
      case 'bool': return { k: 'prim', n: 'boolean' };
      case 'num': return { k: 'prim', n: 'number' };
      case 'str': return { k: 'prim', n: 'string' };
      case 'arr': {
        let of = null;
        n.v.forEach(function (x) { of = of ? merge(of, shape(x)) : shape(x); });
        return { k: 'arr', of: of };
      }
      case 'obj': {
        const fields = new Map();
        n.e.forEach(function (kv) {
          const s = shape(kv[1]);
          fields.set(kv[0], { s: fields.has(kv[0]) ? merge(fields.get(kv[0]).s, s) : s, opt: false });
        });
        return { k: 'obj', fields: fields };
      }
    }
  }

  function members(s) { return s.k === 'union' ? s.ts : [s]; }

  function merge(a, b) {
    if (a.k === 'obj' && b.k === 'obj') {
      const fields = new Map();
      a.fields.forEach(function (f, key) {
        const other = b.fields.get(key);
        fields.set(key, other ? { s: merge(f.s, other.s), opt: f.opt || other.opt } : { s: f.s, opt: true });
      });
      b.fields.forEach(function (f, key) { if (!a.fields.has(key)) fields.set(key, { s: f.s, opt: true }); });
      return { k: 'obj', fields: fields };
    }
    if (a.k === 'arr' && b.k === 'arr') {
      return { k: 'arr', of: a.of && b.of ? merge(a.of, b.of) : (a.of || b.of) };
    }
    if (a.k === 'prim' && b.k === 'prim' && a.n === b.n) return a;
    // Union: keep at most one object, one array and one of each primitive.
    const ts = members(a).slice();
    members(b).forEach(function (t) {
      const idx = ts.findIndex(function (x) { return x.k === t.k && (x.k !== 'prim' || x.n === t.n); });
      if (idx < 0) ts.push(t);
      else if (t.k !== 'prim') ts[idx] = merge(ts[idx], t);
    });
    return ts.length === 1 ? ts[0] : { k: 'union', ts: ts };
  }

  function pascal(s) {
    const words = String(s).replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean);
    let name = words.map(function (w) { return w[0].toUpperCase() + w.slice(1); }).join('');
    if (!name) name = 'Item';
    if (/^\d/.test(name)) name = 'T' + name;
    return name;
  }

  function singular(s) {
    if (/ies$/i.test(s)) return s.slice(0, -3) + 'y';
    if (/(ss|us)$/i.test(s)) return s;
    if (/s$/i.test(s)) return s.slice(0, -1);
    return s + 'Item';
  }

  function toTypeScript(node, rootName) {
    const blocks = [];
    const used = Object.create(null);
    function unique(name) {
      let n = name, k = 2;
      while (used[n]) n = name + k++;
      used[n] = true;
      return n;
    }
    function render(s, hint) {
      if (!s) return 'unknown';
      if (s.k === 'prim') return s.n;
      if (s.k === 'arr') {
        const inner = render(s.of, singular(hint));
        return (s.of && s.of.k === 'union' ? '(' + inner + ')' : inner) + '[]';
      }
      if (s.k === 'union') {
        const parts = s.ts.map(function (t) { return render(t, hint); });
        parts.sort(function (x, y) { return (x === 'null') - (y === 'null'); });
        return parts.join(' | ');
      }
      const name = unique(pascal(hint));
      const lines = [];
      const slot = blocks.length;
      blocks.push('');
      s.fields.forEach(function (f, key) {
        const k = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
        lines.push('  ' + k + (f.opt ? '?' : '') + ': ' + render(f.s, key) + ';');
      });
      blocks[slot] = 'export interface ' + name + ' {\n' + lines.join('\n') + (lines.length ? '\n' : '') + '}';
      return name;
    }
    const top = render(shape(node), rootName || 'Root');
    const s = shape(node);
    if (s.k !== 'obj') blocks.unshift('export type ' + pascal(rootName || 'Root') + ' = ' + top + ';');
    return blocks.join('\n\n') + '\n';
  }

  return {
    parse: parse,
    stringify: stringify,
    toJS: toJS,
    fromJS: fromJS,
    stats: stats,
    parsePath: parsePath,
    query: query,
    toYAML: toYAML,
    toTypeScript: toTypeScript,
    lineCol: lineCol,
  };
});
