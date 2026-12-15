/*
 * DevKnife smart paste: look at whatever was pasted and guess which tool
 * fits it, best guess first. Pure pattern checks, nothing is sent anywhere.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./json.js'), require('./cron.js'), require('./encode.js'), require('./color.js'));
  } else {
    const DK = root.DK;
    DK.detect = factory(DK.json, DK.cron, DK.encode, DK.color);
  }
})(typeof self !== 'undefined' ? self : this, function (J, C, E, Col) {
  'use strict';

  const UUID = /^\{?(urn:uuid:)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\}?$/i;
  const JWT = /^(Bearer\s+)?eyJ[\w-]*\.eyJ[\w-]*\.[\w-]*$/;
  const ISO = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

  function printable(text) {
    if (!text) return false;
    let bad = 0;
    for (const ch of text) {
      const c = ch.codePointAt(0);
      if ((c < 32 && c !== 9 && c !== 10 && c !== 13) || c === 0xfffd) bad++;
    }
    return bad / text.length < 0.02;
  }

  // -> ['jwt', 'json', ...] tool ids, most likely first
  function detect(input) {
    const raw = String(input == null ? '' : input);
    const s = raw.trim();
    const out = [];
    const add = function (id) { if (out.indexOf(id) < 0) out.push(id); };
    if (!s) return out;
    const oneLine = s.indexOf('\n') < 0;

    if (oneLine && JWT.test(s)) add('jwt');
    if (/^[[{]/.test(s) && J.parse(s, { relaxed: true }).ok) add('json');
    if (oneLine && UUID.test(s)) add('uuid');
    if (oneLine && (/^-?\d{9,19}(\.\d+)?$/.test(s) || ISO.test(s))) add('time');
    if (oneLine && /^(@\w+|\S+ \S+ \S+ \S+ \S+)$/.test(s) && /^[\d*/,\-?@\sA-Za-z]+$/.test(s) && C.parse(s).ok) add('cron');
    if (oneLine && (/^#[0-9a-f]{3,8}$/i.test(s) || /^(rgb|hsl)a?\(/i.test(s)) && Col.parse(s)) add('color');
    if (oneLine && /^[-+]?0[xbo][0-9a-f_]+$/i.test(s)) add('numbase');
    if (oneLine && /^\/.+\/[dgimsuy]*$/.test(s)) add('regex');
    if (oneLine && /^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(s)) add('url');
    if (/%[0-9a-f]{2}/i.test(s) && E.urlDecode(s).ok && E.urlDecode(s).text !== s) add('url');
    if (/&(#\d+|#x[0-9a-f]+|[a-z]+);/i.test(s)) add('html');
    if (/^[A-Za-z0-9+/\-_\s]+={0,2}$/.test(s) && s.replace(/\s/g, '').length >= 8 && !/^\d+$/.test(s) && !/^[a-z]+$/i.test(s)) {
      const d = E.base64Decode(s);
      if (d.ok && d.utf8 && printable(d.text)) add('base64');
    }
    if (oneLine && /^(0x)?[0-9a-f\s:]+$/i.test(s) && s.replace(/[\s:]|0x/gi, '').length % 2 === 0 && /[a-f]/i.test(s) && s.length >= 8) {
      const d = E.hexDecode(s);
      if (d.ok && d.utf8 && printable(d.text)) add('hex');
    }
    if (oneLine && /^-?\d+$/.test(s) && out.indexOf('time') < 0) add('numbase');
    if (/\n/.test(s) && !out.length) add('diff');
    if (!out.length) add('case');
    return out;
  }

  return { detect: detect };
});
