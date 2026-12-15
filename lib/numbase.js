/*
 * DevKnife number bases: binary, octal, decimal and hex with BigInt, so a
 * 128-bit value converts exactly. Negative numbers also show their two's
 * complement at 8, 16, 32 and 64 bits.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.DK = root.DK || {}).numbase = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DIGITS = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^\d+$/, 16: /^[0-9a-f]+$/i };
  const PREFIX = { 2: '0b', 8: '0o', 16: '0x' };

  // parse('0xff') or parse('ff', 16) -> { ok, value: BigInt, base }
  function parse(input, base) {
    let s = String(input == null ? '' : input).trim().replace(/[_\s',]/g, '');
    if (!s) return { ok: false, code: 'empty' };
    let neg = false;
    if (s[0] === '-') { neg = true; s = s.slice(1); }
    else if (s[0] === '+') s = s.slice(1);
    let b = base || 10;
    const m = /^0([xbo])/i.exec(s);
    if (m) {
      const fromPrefix = { x: 16, b: 2, o: 8 }[m[1].toLowerCase()];
      if (base && base !== fromPrefix) return { ok: false, code: 'digits', params: { base: base } };
      b = fromPrefix;
      s = s.slice(2);
    } else if (!base && /^[0-9a-f]+h$/i.test(s)) { b = 16; s = s.slice(0, -1); }
    if (!s || !DIGITS[b].test(s)) return { ok: false, code: 'digits', params: { base: b } };
    let v = 0n;
    const B = BigInt(b);
    for (const ch of s.toLowerCase()) v = v * B + BigInt(parseInt(ch, 16));
    return { ok: true, value: neg ? -v : v, base: b };
  }

  function group(str, size, sep) {
    const out = [];
    for (let i = str.length; i > 0; i -= size) out.unshift(str.slice(Math.max(0, i - size), i));
    return out.join(sep);
  }

  function to(v, base) {
    return (v < 0n ? '-' : '') + (v < 0n ? -v : v).toString(base);
  }

  function twos(v, bits) {
    const B = BigInt(bits);
    const min = -(1n << (B - 1n)), max = (1n << B) - 1n;
    if (v < min || v > max) return null;
    const u = v < 0n ? (1n << B) + v : v;
    return u.toString(16).padStart(bits / 4, '0');
  }

  function convert(v) {
    const abs = v < 0n ? -v : v;
    const bin = abs.toString(2);
    const out = {
      dec: to(v, 10),
      hex: to(v, 16),
      oct: to(v, 8),
      bin: to(v, 2),
      decGrouped: (v < 0n ? '-' : '') + group(abs.toString(10), 3, ' '),
      binGrouped: (v < 0n ? '-' : '') + group(bin.padStart(Math.ceil(bin.length / 4) * 4, '0'), 4, ' '),
      bits: abs === 0n ? 0 : bin.length,
      twos: {},
    };
    [8, 16, 32, 64].forEach(function (b) { out.twos[b] = twos(v, b); });
    if (abs <= 0x10ffffn && !(abs >= 0xd800n && abs <= 0xdfffn) && v >= 0n) out.char = String.fromCodePoint(Number(v));
    return out;
  }

  return { parse: parse, convert: convert, group: group, PREFIX: PREFIX };
});
