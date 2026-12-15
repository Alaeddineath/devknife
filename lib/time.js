/*
 * DevKnife time tools: read almost any timestamp people paste (Unix seconds,
 * milliseconds, microseconds, nanoseconds, ISO 8601, RFC 2822, "now") and
 * show it in every format you might need, in any time zone.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.DK = root.DK || {}).time = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const pad = function (n, w) { return String(n).padStart(w || 2, '0'); };

  // -> { ok, ms, unit } where unit is 's', 'ms', 'us', 'ns' or 'date'
  function parse(input, now) {
    const s = String(input == null ? '' : input).trim();
    if (!s) return { ok: false, code: 'empty' };
    if (/^now$/i.test(s)) return { ok: true, ms: now == null ? Date.now() : now, unit: 'now' };
    if (/^-?\d+(\.\d+)?$/.test(s)) {
      const digits = s.replace(/^-/, '').split('.')[0].length;
      const n = Number(s);
      let unit, ms;
      if (digits <= 11) { unit = 's'; ms = n * 1000; }
      else if (digits <= 14) { unit = 'ms'; ms = n; }
      else if (digits <= 17) { unit = 'us'; ms = n / 1000; }
      else { unit = 'ns'; ms = Number(BigInt(s.split('.')[0]) / 1000000n); }
      if (!isFinite(ms) || Math.abs(ms) > 8.64e15) return { ok: false, code: 'range' };
      return { ok: true, ms: Math.round(ms * 1000) / 1000, unit: unit };
    }
    let t = s;
    // "2026-12-15 10:00" (space instead of T) is common in logs and SQL.
    if (/^\d{4}-\d{2}-\d{2}[ ]\d{1,2}:\d{2}/.test(t)) t = t.replace(' ', 'T');
    // "2026-12-15T10:00:00.123456Z": Date only understands milliseconds.
    t = t.replace(/(\.\d{3})\d+/, '$1');
    const ms = Date.parse(t);
    if (isNaN(ms)) return { ok: false, code: 'unknown' };
    return { ok: true, ms: ms, unit: 'date' };
  }

  function offsetString(minutes) {
    const sign = minutes >= 0 ? '+' : '-';
    const m = Math.abs(minutes);
    return sign + pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  }

  // Wall-clock parts of `ms` in `timeZone` (IANA name, or undefined for local).
  function zoned(ms, timeZone) {
    const d = new Date(ms);
    if (!timeZone) {
      return {
        y: d.getFullYear(), mo: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), mi: d.getMinutes(), s: d.getSeconds(),
        offset: -d.getTimezoneOffset(),
      };
    }
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    const p = {};
    fmt.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    const y = Number(p.year), mo = Number(p.month), day = Number(p.day), h = Number(p.hour) % 24, mi = Number(p.minute), s = Number(p.second);
    const asUtc = Date.UTC(y, mo - 1, day, h, mi, s);
    const offset = Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60000);
    return { y: y, mo: mo, d: day, h: h, mi: mi, s: s, offset: offset };
  }

  function wall(z, ms) {
    const frac = ((ms % 1000) + 1000) % 1000;
    return z.y + '-' + pad(z.mo) + '-' + pad(z.d) + ' ' + pad(z.h) + ':' + pad(z.mi) + ':' + pad(z.s) +
      (frac ? '.' + pad(Math.floor(frac), 3) : '');
  }

  function inZone(ms, timeZone) {
    const z = zoned(ms, timeZone);
    return { text: wall(z, ms), offset: offsetString(z.offset), iso: wall(z, ms).replace(' ', 'T') + (z.offset === 0 && timeZone === 'UTC' ? 'Z' : offsetString(z.offset)) };
  }

  function isValidZone(tz) {
    try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; }
  }

  function dayOfYear(ms) {
    const d = new Date(ms);
    return Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1;
  }

  // ISO 8601 week number (UTC): weeks start Monday, week 1 holds the first Thursday.
  function isoWeek(ms) {
    const d = new Date(ms);
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
    return { year: t.getUTCFullYear(), week: Math.ceil(((t - yearStart) / 864e5 + 1) / 7) };
  }

  const UNITS = [
    ['year', 365.25 * 864e5], ['month', 30.44 * 864e5], ['week', 7 * 864e5], ['day', 864e5],
    ['hour', 36e5], ['minute', 6e4], ['second', 1e3],
  ];

  function relative(ms, now, locale) {
    const diff = ms - now;
    const abs = Math.abs(diff);
    let unit = 'second', value = Math.round(diff / 1000);
    for (let i = 0; i < UNITS.length; i++) {
      if (abs >= UNITS[i][1] || UNITS[i][0] === 'second') {
        unit = UNITS[i][0];
        value = Math.round(diff / UNITS[i][1]);
        break;
      }
    }
    try {
      return new Intl.RelativeTimeFormat(locale || 'en', { numeric: 'auto' }).format(value, unit);
    } catch (e) {
      return value + ' ' + unit + (Math.abs(value) === 1 ? '' : 's');
    }
  }

  function formats(ms, now, locale) {
    const d = new Date(ms);
    const local = inZone(ms);
    const wk = isoWeek(ms);
    return {
      unixS: String(Math.floor(ms / 1000)),
      unixMs: String(Math.floor(ms)),
      iso: d.toISOString(),
      isoLocal: local.iso,
      local: local.text + ' (' + local.offset + ')',
      rfc2822: d.toUTCString(),
      relative: relative(ms, now, locale),
      dayOfYear: dayOfYear(ms),
      week: wk.year + '-W' + pad(wk.week),
    };
  }

  function localZone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; }
  }

  // Human duration between two instants: "3d 4h 12m 5s".
  function duration(ms) {
    let s = Math.floor(Math.abs(ms) / 1000);
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    const parts = [];
    if (d) parts.push(d + 'd');
    if (h) parts.push(h + 'h');
    if (m) parts.push(m + 'm');
    if (s || !parts.length) parts.push(s + 's');
    return (ms < 0 ? '-' : '') + parts.join(' ');
  }

  return {
    parse: parse,
    inZone: inZone,
    isValidZone: isValidZone,
    dayOfYear: dayOfYear,
    isoWeek: isoWeek,
    relative: relative,
    formats: formats,
    localZone: localZone,
    offsetString: offsetString,
    duration: duration,
  };
});
