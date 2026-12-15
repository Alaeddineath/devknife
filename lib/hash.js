/*
 * DevKnife hashes and identifiers.
 *   - MD5 and CRC-32 in plain JavaScript (WebCrypto does not offer them),
 *   - SHA-1/256/384/512 and HMAC through WebCrypto,
 *   - UUID v4 (random) and v7 (time-ordered, RFC 9562), a UUID inspector,
 *   - random tokens and passwords from the browser's secure random source.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./encode.js'));
  else (root.DK = root.DK || {}).hash = factory(root.DK.encode);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';

  function cryptoObj() { return (typeof globalThis !== 'undefined' && globalThis.crypto) || null; }

  function randomBytes(n) {
    const b = new Uint8Array(n);
    cryptoObj().getRandomValues(b);
    return b;
  }

  // ---------- MD5 (RFC 1321) ----------
  const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  const K = new Int32Array(64);
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;

  function md5Bytes(bytes) {
    const len = bytes.length;
    const total = ((len + 8) >>> 6 << 6) + 64;
    const buf = new Uint8Array(total);
    buf.set(bytes);
    buf[len] = 0x80;
    const bits = len * 8;
    const view = new DataView(buf.buffer);
    view.setUint32(total - 8, bits >>> 0, true);
    view.setUint32(total - 4, Math.floor(bits / 4294967296), true);
    let a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476;
    const M = new Int32Array(16);
    for (let off = 0; off < total; off += 64) {
      for (let j = 0; j < 16; j++) M[j] = view.getInt32(off + j * 4, true);
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) & 15; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) & 15; }
        else { F = C ^ (B | ~D); g = (7 * i) & 15; }
        const tmp = D;
        D = C;
        C = B;
        const sum = (A + F + K[i] + M[g]) | 0;
        B = (B + ((sum << S[i]) | (sum >>> (32 - S[i])))) | 0;
        A = tmp;
      }
      a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
    }
    const out = new Uint8Array(16);
    const ov = new DataView(out.buffer);
    ov.setInt32(0, a0, true); ov.setInt32(4, b0, true); ov.setInt32(8, c0, true); ov.setInt32(12, d0, true);
    return E.toHex(out);
  }

  function md5(text) { return md5Bytes(E.utf8Bytes(text)); }

  // ---------- CRC-32 (the zip / PNG one) ----------
  let CRC_TABLE = null;
  function crc32(text) {
    if (!CRC_TABLE) {
      CRC_TABLE = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        CRC_TABLE[n] = c >>> 0;
      }
    }
    const bytes = E.utf8Bytes(text);
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
  }

  // ---------- SHA family and HMAC via WebCrypto ----------
  const SHA = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];

  async function sha(algo, text) {
    const buf = await cryptoObj().subtle.digest(algo, E.utf8Bytes(text));
    return E.toHex(new Uint8Array(buf));
  }

  async function hmac(algo, key, text) {
    const s = cryptoObj().subtle;
    const k = await s.importKey('raw', E.utf8Bytes(key), { name: 'HMAC', hash: algo }, false, ['sign']);
    return E.toHex(new Uint8Array(await s.sign('HMAC', k, E.utf8Bytes(text))));
  }

  async function all(text) {
    const out = { MD5: md5(text) };
    for (const a of SHA) out[a] = await sha(a, text);
    out['CRC-32'] = crc32(text);
    return out;
  }

  // ---------- UUIDs ----------
  function format(b) {
    const h = E.toHex(b);
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  function uuidv4() {
    const b = randomBytes(16);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    return format(b);
  }

  function uuidv7(now) {
    const b = randomBytes(16);
    let ms = now == null ? Date.now() : now;
    for (let i = 5; i >= 0; i--) { b[i] = ms % 256; ms = Math.floor(ms / 256); }
    b[6] = (b[6] & 0x0f) | 0x70;
    b[8] = (b[8] & 0x3f) | 0x80;
    return format(b);
  }

  const NIL = '00000000-0000-0000-0000-000000000000';
  const MAX = 'ffffffff-ffff-ffff-ffff-ffffffffffff';

  function inspectUuid(input) {
    const s = String(input).trim().replace(/^urn:uuid:/i, '').replace(/^\{|\}$/g, '').toLowerCase();
    if (!/^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/.test(s)) return { ok: false, code: 'uuid_invalid' };
    const hex = s.replace(/-/g, '');
    const canonical = format(hex.match(/../g).map(function (x) { return parseInt(x, 16); }));
    if (canonical === NIL) return { ok: true, uuid: canonical, version: 0, special: 'nil' };
    if (canonical === MAX) return { ok: true, uuid: canonical, version: 15, special: 'max' };
    const version = parseInt(hex[12], 16);
    const vbits = parseInt(hex[16], 16);
    const variant = vbits < 8 ? 'ncs' : vbits < 12 ? 'rfc' : vbits < 14 ? 'microsoft' : 'future';
    const out = { ok: true, uuid: canonical, version: version, variant: variant };
    if (version === 7) out.ms = parseInt(hex.slice(0, 12), 16);
    if (version === 1 || version === 6) {
      const ts = version === 1
        ? BigInt('0x' + hex.slice(13, 16) + hex.slice(8, 12) + hex.slice(0, 8))
        : BigInt('0x' + hex.slice(0, 12) + hex.slice(13, 16));
      // 100 ns ticks since 1582-10-15
      out.ms = Number((ts - 122192928000000000n) / 10000n);
      out.node = hex.slice(20).match(/../g).join(':');
    }
    return out;
  }

  // ---------- random tokens ----------
  const SETS = {
    lower: 'abcdefghijklmnopqrstuvwxyz',
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    digits: '0123456789',
    symbols: '!@#$%^&*()-_=+[]{};:,.?/~',
  };

  // Unbiased pick: reject bytes that would skew the modulo.
  function randomString(length, alphabet) {
    const chars = Array.from(alphabet);
    if (!chars.length || length <= 0) return '';
    const limit = 256 - (256 % chars.length);
    let out = '';
    while (out.length < length) {
      const bytes = randomBytes(length * 2);
      for (let i = 0; i < bytes.length && Array.from(out).length < length; i++) {
        if (bytes[i] < limit) out += chars[bytes[i] % chars.length];
      }
    }
    return out;
  }

  function password(length, opts) {
    opts = opts || { lower: true, upper: true, digits: true, symbols: true };
    let alphabet = Object.keys(SETS).filter(function (k) { return opts[k]; }).map(function (k) { return SETS[k]; }).join('');
    if (opts.noAmbiguous) alphabet = alphabet.replace(/[O0Il1|]/g, '');
    return randomString(length, alphabet || SETS.lower);
  }

  function entropyBits(length, opts) {
    let alphabet = Object.keys(SETS).filter(function (k) { return opts[k]; }).map(function (k) { return SETS[k]; }).join('');
    if (opts.noAmbiguous) alphabet = alphabet.replace(/[O0Il1|]/g, '');
    return alphabet.length ? Math.floor(length * Math.log2(alphabet.length)) : 0;
  }

  function hexToken(bytes) { return E.toHex(randomBytes(bytes)); }

  return {
    md5: md5, crc32: crc32, sha: sha, hmac: hmac, all: all, SHA: SHA,
    uuidv4: uuidv4, uuidv7: uuidv7, inspectUuid: inspectUuid,
    randomString: randomString, password: password, entropyBits: entropyBits, hexToken: hexToken, SETS: SETS,
  };
});
