/*
 * DevKnife encoders: Base64 (standard and URL-safe), URL encoding,
 * HTML entities, hex, and a URL inspector. Everything is UTF-8 aware, so
 * "café ☕" round-trips the way it does on a server.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.DK = root.DK || {}).encode = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const enc = new TextEncoder();

  function utf8Bytes(str) { return enc.encode(String(str)); }

  function bytesToBinary(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return s;
  }

  function decodeUtf8(bytes) {
    try { return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) }; }
    catch (e) { return { ok: false, text: new TextDecoder('utf-8').decode(bytes) }; }
  }

  function toHex(bytes, sep) {
    return Array.prototype.map.call(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join(sep || '');
  }

  function base64Encode(str, opts) {
    let out = btoa(bytesToBinary(utf8Bytes(str)));
    if (opts && opts.url) out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return out;
  }

  // Accepts standard or URL-safe Base64, with or without padding and line breaks.
  function base64ToBytes(input) {
    let s = String(input).replace(/\s+/g, '');
    if (!s) return { ok: true, bytes: new Uint8Array(0) };
    if (/^data:[^,]*;base64,/i.test(s)) s = s.slice(s.indexOf(',') + 1);
    if (!/^[A-Za-z0-9+/\-_]*={0,2}$/.test(s)) return { ok: false, code: 'b64_chars' };
    s = s.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
    if (s.length % 4 === 1) return { ok: false, code: 'b64_length' };
    while (s.length % 4) s += '=';
    let bin;
    try { bin = atob(s); } catch (e) { return { ok: false, code: 'b64_chars' }; }
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { ok: true, bytes: bytes };
  }

  function base64Decode(input) {
    const r = base64ToBytes(input);
    if (!r.ok) return r;
    const d = decodeUtf8(r.bytes);
    return { ok: true, text: d.text, utf8: d.ok, bytes: r.bytes, hex: toHex(r.bytes, ' ') };
  }

  function urlEncode(str, opts) {
    const full = opts && opts.full;
    const s = full ? encodeURI(String(str)) : encodeURIComponent(String(str));
    return opts && opts.plusSpaces ? s.replace(/%20/g, '+') : s;
  }

  function urlDecode(str, opts) {
    let s = String(str);
    if (!opts || opts.plusSpaces !== false) s = s.replace(/\+/g, ' ');
    try { return { ok: true, text: decodeURIComponent(s) }; }
    catch (e) {
      // Decode what we can, leave broken sequences as they are.
      const text = s.replace(/(%[0-9A-Fa-f]{2})+/g, function (seq) {
        try { return decodeURIComponent(seq); } catch (e2) { return seq; }
      });
      return { ok: false, code: 'url_malformed', text: text };
    }
  }

  const NAMED = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', reg: '®', trade: '™',
    hellip: '…', mdash: '—', ndash: '–', laquo: '«', raquo: '»', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
    euro: '€', pound: '£', yen: '¥', cent: '¢', deg: '°', plusmn: '±', times: '×', divide: '÷', middot: '·',
    bull: '•', para: '¶', sect: '§', larr: '←', rarr: '→', uarr: '↑', darr: '↓', harr: '↔', check: '✓',
    eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', ucirc: 'û',
    icirc: 'î', iuml: 'ï', euml: 'ë', uuml: 'ü', ouml: 'ö', auml: 'ä', szlig: 'ß', ntilde: 'ñ',
  };

  function htmlEncode(str, opts) {
    const all = opts && opts.nonAscii;
    let out = String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
    if (all) {
      out = Array.from(out).map(function (ch) {
        const cp = ch.codePointAt(0);
        return cp > 126 ? '&#' + cp + ';' : ch;
      }).join('');
    }
    return out;
  }

  function htmlDecode(str) {
    return String(str).replace(/&(#[xX][0-9a-fA-F]+|#\d+|[A-Za-z][A-Za-z0-9]*);/g, function (whole, body) {
      if (body[0] === '#') {
        const cp = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
        if (cp >= 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff)) return String.fromCodePoint(cp);
        return whole;
      }
      return Object.prototype.hasOwnProperty.call(NAMED, body) ? NAMED[body] : whole;
    });
  }

  function hexEncode(str, sep) { return toHex(utf8Bytes(str), sep); }

  function hexDecode(input) {
    const s = String(input).replace(/0x/gi, '').replace(/[\s:,-]+/g, '');
    if (!/^[0-9a-fA-F]*$/.test(s)) return { ok: false, code: 'hex_chars' };
    if (s.length % 2) return { ok: false, code: 'hex_length' };
    const bytes = new Uint8Array(s.length / 2);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(s.substr(i * 2, 2), 16);
    const d = decodeUtf8(bytes);
    return { ok: true, text: d.text, utf8: d.ok, bytes: bytes };
  }

  function inspectUrl(input) {
    let u;
    try { u = new URL(String(input).trim()); } catch (e) { return { ok: false, code: 'url_invalid' }; }
    const params = [];
    u.searchParams.forEach(function (value, key) { params.push([key, value]); });
    return {
      ok: true,
      protocol: u.protocol.replace(/:$/, ''),
      username: decodeSafe(u.username),
      password: u.password ? '••••' : '',
      host: u.hostname,
      port: u.port,
      path: decodeSafe(u.pathname),
      query: u.search,
      params: params,
      hash: decodeSafe(u.hash.replace(/^#/, '')),
      origin: u.origin,
    };
  }

  function decodeSafe(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }

  function byteLength(str) { return utf8Bytes(str).length; }

  return {
    utf8Bytes: utf8Bytes,
    toHex: toHex,
    base64Encode: base64Encode,
    base64Decode: base64Decode,
    base64ToBytes: base64ToBytes,
    urlEncode: urlEncode,
    urlDecode: urlDecode,
    htmlEncode: htmlEncode,
    htmlDecode: htmlDecode,
    hexEncode: hexEncode,
    hexDecode: hexDecode,
    inspectUrl: inspectUrl,
    byteLength: byteLength,
  };
});
