/*
 * DevKnife JWT tools: decode a token, explain its claims, check its expiry,
 * and verify or create HMAC-signed tokens (HS256, HS384, HS512) with the
 * browser's own WebCrypto. The token never leaves the page.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./encode.js'));
  else (root.DK = root.DK || {}).jwt = factory(root.DK.encode);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';

  const HS = { HS256: 'SHA-256', HS384: 'SHA-384', HS512: 'SHA-512' };
  const TIME_CLAIMS = ['exp', 'nbf', 'iat', 'auth_time', 'updated_at'];

  function part(segment, code) {
    const r = E.base64ToBytes(segment);
    if (!r.ok) return { ok: false, code: code + '_b64' };
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(r.bytes); } catch (e) { return { ok: false, code: code + '_b64' }; }
    try { return { ok: true, value: JSON.parse(text), text: text }; } catch (e) { return { ok: false, code: code + '_json' }; }
  }

  function decode(token) {
    const t = String(token || '').trim().replace(/^Bearer\s+/i, '');
    if (!t) return { ok: false, code: 'empty' };
    const segs = t.split('.');
    if (segs.length === 5) return { ok: false, code: 'jwe' };
    if (segs.length !== 3) return { ok: false, code: 'segments', params: { n: segs.length } };
    const h = part(segs[0], 'header');
    if (!h.ok) return { ok: false, code: h.code };
    const p = part(segs[1], 'payload');
    if (!p.ok) return { ok: false, code: p.code };
    if (typeof h.value !== 'object' || h.value === null || Array.isArray(h.value)) return { ok: false, code: 'header_json' };
    return {
      ok: true,
      header: h.value,
      payload: p.value,
      headerText: h.text,
      payloadText: p.text,
      signature: segs[2],
      alg: h.value.alg || 'none',
      signingInput: segs[0] + '.' + segs[1],
      raw: segs,
    };
  }

  // Status of the token at `now` (ms): 'expired', 'not_yet', 'valid' or 'no_exp'.
  function status(payload, now) {
    if (!payload || typeof payload !== 'object') return { state: 'no_exp' };
    const sec = Math.floor(now / 1000);
    if (typeof payload.nbf === 'number' && sec < payload.nbf) return { state: 'not_yet', at: payload.nbf * 1000 };
    if (typeof payload.exp === 'number') {
      return sec >= payload.exp ? { state: 'expired', at: payload.exp * 1000 } : { state: 'valid', at: payload.exp * 1000 };
    }
    return { state: 'no_exp' };
  }

  function timeClaims(payload) {
    const out = [];
    if (!payload || typeof payload !== 'object') return out;
    TIME_CLAIMS.forEach(function (k) {
      if (typeof payload[k] === 'number') out.push({ claim: k, ms: payload[k] * 1000 });
    });
    return out;
  }

  function subtle() {
    const c = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
    return c && c.subtle ? c.subtle : null;
  }

  function keyBytes(secret, secretIsBase64) {
    if (secretIsBase64) {
      const r = E.base64ToBytes(secret);
      if (!r.ok) throw new Error('secret_b64');
      return r.bytes;
    }
    return E.utf8Bytes(secret);
  }

  async function hmac(alg, secret, data, secretIsBase64) {
    const s = subtle();
    if (!s) throw new Error('no_crypto');
    const key = await s.importKey('raw', keyBytes(secret, secretIsBase64), { name: 'HMAC', hash: HS[alg] }, false, ['sign']);
    const sig = new Uint8Array(await s.sign('HMAC', key, E.utf8Bytes(data)));
    let bin = '';
    sig.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  // Resolves to true / false, or rejects with Error('unsupported_alg') for non-HMAC tokens.
  async function verify(token, secret, opts) {
    const d = typeof token === 'string' ? decode(token) : token;
    if (!d.ok) throw new Error(d.code);
    if (!HS[d.alg]) throw new Error('unsupported_alg');
    const expected = await hmac(d.alg, secret, d.signingInput, opts && opts.secretIsBase64);
    // constant-time-ish compare; it is a local tool, but no reason to be sloppy
    const got = d.signature;
    if (got.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0;
  }

  async function sign(header, payload, secret, opts) {
    const h = Object.assign({ alg: 'HS256', typ: 'JWT' }, header || {});
    if (!HS[h.alg]) throw new Error('unsupported_alg');
    const input = E.base64Encode(JSON.stringify(h), { url: true }) + '.' + E.base64Encode(JSON.stringify(payload), { url: true });
    return input + '.' + (await hmac(h.alg, secret, input, opts && opts.secretIsBase64));
  }

  return { decode: decode, status: status, timeClaims: timeClaims, verify: verify, sign: sign, HMAC_ALGS: Object.keys(HS) };
});
