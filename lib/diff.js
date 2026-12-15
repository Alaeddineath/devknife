/*
 * DevKnife diff engine: Myers' O((N+M)D) algorithm, the one git uses.
 *
 * diffLines(a, b, opts) compares two texts line by line and returns rows
 * ready to draw side by side, with word-level highlights inside changed
 * lines. unified() turns the same result into a patch you can paste into
 * a code review or `git apply`.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.DK = root.DK || {}).diff = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX_EDIT = 4000; // beyond this many changes, fall back to "replace all"

  // Returns ops: [{ op: 'eq'|'del'|'add', a: indexInA, b: indexInB }]
  function myers(a, b) {
    // Trim the common head and tail first: cheap and usually most of the file.
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    let endA = a.length, endB = b.length;
    while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; }

    const head = [];
    for (let i = 0; i < start; i++) head.push({ op: 'eq', a: i, b: i });
    const tail = [];
    for (let i = 0; i < a.length - endA; i++) tail.push({ op: 'eq', a: endA + i, b: endB + i });

    const A = a.slice(start, endA), B = b.slice(start, endB);
    const n = A.length, m = B.length;
    let middle;
    if (!n || !m) {
      middle = [];
      for (let i = 0; i < n; i++) middle.push({ op: 'del', a: start + i, b: start });
      for (let j = 0; j < m; j++) middle.push({ op: 'add', a: start + n, b: start + j });
      return head.concat(middle, tail);
    }

    const max = Math.min(n + m, MAX_EDIT);
    const off = max + 1;
    const v = new Int32Array(2 * max + 3);
    const trace = [];
    let found = -1;
    outer:
    for (let d = 0; d <= max; d++) {
      trace.push(v.slice(off - d - 1, off + d + 2));
      for (let k = -d; k <= d; k += 2) {
        let x = (k === -d || (k !== d && v[off + k - 1] < v[off + k + 1])) ? v[off + k + 1] : v[off + k - 1] + 1;
        let y = x - k;
        while (x < n && y < m && A[x] === B[y]) { x++; y++; }
        v[off + k] = x;
        if (x >= n && y >= m) { found = d; break outer; }
      }
    }

    if (found < 0) {
      middle = [];
      for (let i = 0; i < n; i++) middle.push({ op: 'del', a: start + i, b: start });
      for (let j = 0; j < m; j++) middle.push({ op: 'add', a: start + n, b: start + j });
      return head.concat(middle, tail);
    }

    const rev = [];
    let x = n, y = m;
    for (let d = found; d > 0; d--) {
      const t = trace[d];
      const V = function (k) { return t[k + d + 1]; };
      const k = x - y;
      const prevK = (k === -d || (k !== d && V(k - 1) < V(k + 1))) ? k + 1 : k - 1;
      const prevX = V(prevK);
      const prevY = prevX - prevK;
      while (x > prevX && y > prevY) { x--; y--; rev.push({ op: 'eq', a: start + x, b: start + y }); }
      if (prevK === k + 1) { y--; rev.push({ op: 'add', a: start + x, b: start + y }); }
      else { x--; rev.push({ op: 'del', a: start + x, b: start + y }); }
    }
    while (x > 0 && y > 0) { x--; y--; rev.push({ op: 'eq', a: start + x, b: start + y }); }
    middle = rev.reverse();
    return head.concat(middle, tail);
  }

  function splitLines(text) {
    if (text === '' || text == null) return [];
    const lines = String(text).split(/\r\n|\r|\n/);
    if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
    return lines;
  }

  function keyFor(opts) {
    return function (line) {
      let s = line;
      if (opts.ignoreWhitespace) s = s.replace(/\s+/g, ' ').trim();
      if (opts.ignoreCase) s = s.toLowerCase();
      return s;
    };
  }

  const TOKEN = /\s+|[A-Za-z0-9_À-￿]+|[^\sA-Za-z0-9_À-￿]/g;

  // Word-level diff of two lines: [[{t,text}...], [{t,text}...]] with t = 'eq' | 'chg'
  function inline(left, right) {
    const a = left.match(TOKEN) || [];
    const b = right.match(TOKEN) || [];
    const ops = myers(a, b);
    const L = [], R = [];
    function push(arr, t, text) {
      const last = arr[arr.length - 1];
      if (last && last.t === t) last.text += text; else arr.push({ t: t, text: text });
    }
    ops.forEach(function (o) {
      if (o.op === 'eq') { push(L, 'eq', a[o.a]); push(R, 'eq', b[o.b]); }
      else if (o.op === 'del') push(L, 'chg', a[o.a]);
      else push(R, 'chg', b[o.b]);
    });
    return [L, R];
  }

  /*
   * rows: [{ type: 'eq'|'del'|'add'|'chg', left: {n, text, parts}|null, right: ... }]
   * A 'chg' row pairs a removed line with an added one so they sit side by side.
   */
  function diffLines(textA, textB, opts) {
    opts = opts || {};
    const a = splitLines(textA), b = splitLines(textB);
    const key = keyFor(opts);
    const ops = myers(a.map(key), b.map(key));
    const rows = [];
    let added = 0, removed = 0;
    let i = 0;
    while (i < ops.length) {
      const o = ops[i];
      if (o.op === 'eq') {
        rows.push({ type: 'eq', left: { n: o.a + 1, text: a[o.a] }, right: { n: o.b + 1, text: b[o.b] } });
        i++;
        continue;
      }
      const dels = [], adds = [];
      while (i < ops.length && ops[i].op !== 'eq') {
        if (ops[i].op === 'del') dels.push(ops[i].a); else adds.push(ops[i].b);
        i++;
      }
      removed += dels.length; added += adds.length;
      const pairs = Math.max(dels.length, adds.length);
      for (let p = 0; p < pairs; p++) {
        const la = p < dels.length ? dels[p] : -1;
        const rb = p < adds.length ? adds[p] : -1;
        if (la >= 0 && rb >= 0) {
          const parts = inline(a[la], b[rb]);
          rows.push({ type: 'chg', left: { n: la + 1, text: a[la], parts: parts[0] }, right: { n: rb + 1, text: b[rb], parts: parts[1] } });
        } else if (la >= 0) rows.push({ type: 'del', left: { n: la + 1, text: a[la] }, right: null });
        else rows.push({ type: 'add', left: null, right: { n: rb + 1, text: b[rb] } });
      }
    }
    return { rows: rows, added: added, removed: removed, same: added === 0 && removed === 0, ops: ops, a: a, b: b };
  }

  function unified(result, opts) {
    opts = opts || {};
    const ctx = opts.context == null ? 3 : opts.context;
    const ops = result.ops, a = result.a, b = result.b;
    const lines = ['--- ' + (opts.nameA || 'a'), '+++ ' + (opts.nameB || 'b')];
    if (result.same) return lines.concat([]).join('\n') + '\n';
    // find change indexes in ops, group into hunks
    const changes = [];
    ops.forEach(function (o, idx) { if (o.op !== 'eq') changes.push(idx); });
    let h = 0;
    while (h < changes.length) {
      let from = Math.max(0, changes[h] - ctx);
      let to = changes[h];
      while (h + 1 < changes.length && changes[h + 1] - to <= 2 * ctx) { h++; to = changes[h]; }
      to = Math.min(ops.length - 1, to + ctx);
      h++;
      const slice = ops.slice(from, to + 1);
      let aStart = null, bStart = null, aLen = 0, bLen = 0;
      const body = [];
      slice.forEach(function (o) {
        if (o.op === 'eq') { if (aStart === null) aStart = o.a; if (bStart === null) bStart = o.b; aLen++; bLen++; body.push(' ' + a[o.a]); }
        else if (o.op === 'del') { if (aStart === null) aStart = o.a; if (bStart === null) bStart = o.b; aLen++; body.push('-' + a[o.a]); }
        else { if (aStart === null) aStart = o.a; if (bStart === null) bStart = o.b; bLen++; body.push('+' + b[o.b]); }
      });
      const aFrom = aLen ? aStart + 1 : aStart;
      const bFrom = bLen ? bStart + 1 : bStart;
      lines.push('@@ -' + aFrom + (aLen === 1 ? '' : ',' + aLen) + ' +' + bFrom + (bLen === 1 ? '' : ',' + bLen) + ' @@');
      lines.push.apply(lines, body);
    }
    return lines.join('\n') + '\n';
  }

  return { myers: myers, splitLines: splitLines, inline: inline, diffLines: diffLines, unified: unified };
});
