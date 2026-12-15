/*
 * DevKnife cron tools: parse a standard 5-field crontab line, say what it
 * means in plain English, French or Arabic, and list the next run times.
 *
 *   ┌ minute (0-59)  ┌ hour (0-23)  ┌ day of month (1-31)  ┌ month (1-12 or JAN-DEC)  ┌ day of week (0-7 or SUN-SAT)
 *   *                *              *                      *                          *
 *
 * Like Vixie cron, when both day of month and day of week are restricted,
 * a day matches if EITHER matches.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.DK = root.DK || {}).cron = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FIELDS = [
    { name: 'minute', min: 0, max: 59 },
    { name: 'hour', min: 0, max: 23 },
    { name: 'dom', min: 1, max: 31 },
    { name: 'month', min: 1, max: 12, names: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], base: 1 },
    { name: 'dow', min: 0, max: 7, names: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], base: 0 },
  ];

  const MACROS = {
    '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0',
    '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *',
  };

  function CronError(code, params) { this.code = code; this.params = params || {}; }

  function num(tok, f) {
    const up = tok.toUpperCase();
    if (f.names) {
      const idx = f.names.indexOf(up);
      if (idx >= 0) return idx + f.base;
    }
    if (!/^\d+$/.test(tok)) throw new CronError('bad_value', { field: f.name, token: tok });
    const n = Number(tok);
    if (n < f.min || n > f.max) throw new CronError('range', { field: f.name, value: n, min: f.min, max: f.max });
    return n;
  }

  // -> { star, parts: [{kind:'value'|'range'|'step', ...}], values: Set }
  function parseField(text, f) {
    if (/[LW#]/i.test(text.replace(/[A-Z]{3}/gi, function (m) { return f.names && f.names.indexOf(m.toUpperCase()) >= 0 ? 'x' : m; }))) {
      throw new CronError('unsupported', { field: f.name, token: text });
    }
    const values = new Set();
    const parts = [];
    let star = false;
    text.split(',').forEach(function (piece) {
      if (piece === '') throw new CronError('bad_value', { field: f.name, token: text });
      const m = /^([^/]+)(?:\/(.+))?$/.exec(piece);
      if (!m) throw new CronError('bad_value', { field: f.name, token: piece });
      const base = m[1];
      let step = null;
      if (m[2] !== undefined) {
        if (!/^\d+$/.test(m[2]) || Number(m[2]) === 0) throw new CronError('bad_step', { field: f.name, token: piece });
        step = Number(m[2]);
      }
      let from, to, kind;
      if (base === '*' || base === '?') {
        from = f.min; to = f.name === 'dow' ? 6 : f.max;
        if (step === null) { star = true; kind = 'star'; } else kind = 'step';
      } else if (base.indexOf('-') > 0) {
        const ab = base.split('-');
        if (ab.length !== 2) throw new CronError('bad_value', { field: f.name, token: piece });
        from = num(ab[0], f); to = num(ab[1], f);
        if (from > to) throw new CronError('reversed', { field: f.name, token: piece });
        kind = step === null ? 'range' : 'step';
      } else {
        from = num(base, f);
        if (step === null) { to = from; kind = 'value'; }
        else { to = f.name === 'dow' ? 6 : f.max; kind = 'step'; }
      }
      for (let v = from; v <= to; v += step || 1) values.add(f.name === 'dow' && v === 7 ? 0 : v);
      parts.push({ kind: kind, from: from, to: to, step: step, open: base === '*' || base === '?', startOnly: kind === 'step' && base !== '*' && base.indexOf('-') < 0 });
    });
    return { star: star && parts.length === 1, parts: parts, values: values, text: text };
  }

  function parse(expr) {
    let s = String(expr == null ? '' : expr).trim().replace(/\s+/g, ' ');
    if (!s) return { ok: false, code: 'empty', params: {} };
    const lower = s.toLowerCase();
    if (lower === '@reboot') return { ok: false, code: 'reboot', params: {} };
    if (lower[0] === '@') {
      if (!MACROS[lower]) return { ok: false, code: 'macro', params: { token: s } };
      s = MACROS[lower];
    }
    const tokens = s.split(' ');
    if (tokens.length !== 5) return { ok: false, code: 'fields', params: { n: tokens.length } };
    try {
      const fields = {};
      FIELDS.forEach(function (f, idx) { fields[f.name] = parseField(tokens[idx], f); });
      return { ok: true, fields: fields, expr: s };
    } catch (e) {
      if (!(e instanceof CronError)) throw e;
      return { ok: false, code: e.code, params: e.params };
    }
  }

  function dayMatches(c, d, utc) {
    const dom = utc ? d.getUTCDate() : d.getDate();
    const dow = utc ? d.getUTCDay() : d.getDay();
    const f = c.fields;
    const domOk = f.dom.values.has(dom);
    const dowOk = f.dow.values.has(dow);
    if (f.dom.star && f.dow.star) return true;
    if (f.dom.star) return dowOk;
    if (f.dow.star) return domOk;
    return domOk || dowOk;
  }

  // Next `count` run times strictly after `from` (ms). Local time unless opts.utc.
  function next(c, from, count, opts) {
    if (!c || !c.ok) return [];
    const utc = !!(opts && opts.utc);
    const G = utc
      ? { Y: 'getUTCFullYear', M: 'getUTCMonth', D: 'getUTCDate', h: 'getUTCHours', m: 'getUTCMinutes' }
      : { Y: 'getFullYear', M: 'getMonth', D: 'getDate', h: 'getHours', m: 'getMinutes' };
    const make = utc
      ? function (y, mo, d, h, mi) { return new Date(Date.UTC(y, mo, d, h, mi)); }
      : function (y, mo, d, h, mi) { return new Date(y, mo, d, h, mi); };
    const f = c.fields;
    const out = [];
    let d = new Date(Math.floor(from / 60000) * 60000 + 60000);
    let guard = 0;
    while (out.length < (count || 5) && guard++ < 200000) {
      if (!f.month.values.has(d[G.M]() + 1)) { d = make(d[G.Y](), d[G.M]() + 1, 1, 0, 0); continue; }
      if (!dayMatches(c, d, utc)) { d = make(d[G.Y](), d[G.M](), d[G.D]() + 1, 0, 0); continue; }
      if (!f.hour.values.has(d[G.h]())) { d = make(d[G.Y](), d[G.M](), d[G.D](), d[G.h]() + 1, 0); continue; }
      if (!f.minute.values.has(d[G.m]())) { d = new Date(d.getTime() + 60000); continue; }
      out.push(d.getTime());
      d = new Date(d.getTime() + 60000);
    }
    return out;
  }

  // ---------- plain-language description ----------

  const TEXT = {
    en: {
      everyMinute: 'Every minute',
      everyN: function (n, unit) { return 'every ' + n + ' ' + unit + 's'; },
      units: { minute: 'minute', hour: 'hour', dom: 'day', month: 'month', dow: 'day' },
      atTimes: function (l) { return 'At ' + l; },
      atMinutes: function (l, one) { return 'At minute ' + l + (one ? ' of every hour' : ''); },
      minutesRange: function (a, b) { return 'Every minute from ' + a + ' through ' + b + ' past the hour'; },
      duringHours: function (l) { return 'during hour ' + l; },
      between: function (a, b) { return 'between ' + a + ' and ' + b; },
      onDays: function (l) { return 'on day ' + l + ' of the month'; },
      daysRange: function (a, b) { return 'on days ' + a + ' through ' + b + ' of the month'; },
      onWeekdays: function (l) { return 'on ' + l; },
      weekdaysRange: function (a, b) { return a + ' through ' + b; },
      monthsRange: function (a, b) { return a + ' through ' + b; },
      inMonths: function (l) { return 'in ' + l; },
      startingAt: function (a) { return 'starting at ' + a; },
      or: ' or ',
      sep: ', ',
    },
    fr: {
      everyMinute: 'Chaque minute',
      everyN: function (n, unit) {
        if (unit === 'mois') return 'tous les ' + n + ' mois';
        return (unit === 'jour' ? 'tous les ' : 'toutes les ') + n + ' ' + unit + 's';
      },
      units: { minute: 'minute', hour: 'heure', dom: 'jour', month: 'mois', dow: 'jour' },
      atTimes: function (l) { return 'À ' + l; },
      atMinutes: function (l, one) { return 'À la minute ' + l + (one ? ' de chaque heure' : ''); },
      minutesRange: function (a, b) { return 'Chaque minute de ' + a + ' à ' + b + ' de chaque heure'; },
      duringHours: function (l) { return "pendant l'heure " + l; },
      between: function (a, b) { return 'entre ' + a + ' et ' + b; },
      onDays: function (l) { return 'le ' + l + ' du mois'; },
      daysRange: function (a, b) { return 'du ' + a + ' au ' + b + ' du mois'; },
      onWeekdays: function (l) { return 'le ' + l; },
      weekdaysRange: function (a, b) { return 'du ' + a + ' au ' + b; },
      monthsRange: function (a, b) { return 'de ' + a + ' à ' + b; },
      inMonths: function (l) { return 'en ' + l; },
      startingAt: function (a) { return 'à partir de ' + a; },
      or: ' ou ',
      sep: ', ',
    },
    ar: {
      everyMinute: 'كل دقيقة',
      everyN: function (n, unit) {
        // Arabic counts: 2 takes the dual, 3 to 10 the plural, 11 and up the singular.
        const forms = { 'دقيقة': ['دقيقتين', 'دقائق'], 'ساعة': ['ساعتين', 'ساعات'], 'يوم': ['يومين', 'أيام'], 'شهر': ['شهرين', 'أشهر'] }[unit];
        if (n === 2) return 'كل ' + forms[0];
        return 'كل ' + n + ' ' + (n >= 3 && n <= 10 ? forms[1] : unit);
      },
      units: { minute: 'دقيقة', hour: 'ساعة', dom: 'يوم', month: 'شهر', dow: 'يوم' },
      atTimes: function (l) { return 'في الساعة ' + l; },
      atMinutes: function (l, one) { return 'عند الدقيقة ' + l + (one ? ' من كل ساعة' : ''); },
      minutesRange: function (a, b) { return 'كل دقيقة من ' + a + ' إلى ' + b + ' من كل ساعة'; },
      duringHours: function (l) { return 'خلال الساعة ' + l; },
      between: function (a, b) { return 'بين ' + a + ' و' + b; },
      onDays: function (l) { return 'في اليوم ' + l + ' من الشهر'; },
      daysRange: function (a, b) { return 'من اليوم ' + a + ' إلى ' + b + ' من الشهر'; },
      onWeekdays: function (l) { return 'يوم ' + l; },
      weekdaysRange: function (a, b) { return 'من ' + a + ' إلى ' + b; },
      monthsRange: function (a, b) { return 'من ' + a + ' إلى ' + b; },
      inMonths: function (l) { return 'في ' + l; },
      startingAt: function (a) { return 'بدءًا من ' + a; },
      or: ' أو ',
      sep: '، ',
    },
  };

  function listJoin(items, lang) {
    try { return new Intl.ListFormat(lang, { type: 'conjunction' }).format(items); }
    catch (e) { return items.join(', '); }
  }

  function weekdayName(i, lang) {
    // 4 Jan 1970 was a Sunday
    return new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(1970, 0, 4 + (i % 7))));
  }
  function monthName(i, lang) {
    return new Intl.DateTimeFormat(lang, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, i - 1, 1)));
  }
  function hhmm(h, m) { return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }

  function sorted(set) { return Array.from(set).sort(function (a, b) { return a - b; }); }

  // A field is "simple" when it is only plain values (no ranges or steps).
  function onlyValues(field) { return field.parts.every(function (p) { return p.kind === 'value'; }); }
  function single(field, kind) { return field.parts.length === 1 && field.parts[0].kind === kind; }

  function describe(c, lang) {
    if (!c || !c.ok) return '';
    const L = TEXT[lang] || TEXT.en;
    const f = c.fields;
    const out = [];
    const minutes = sorted(f.minute.values), hours = sorted(f.hour.values);

    // Time of day
    if (onlyValues(f.minute) && onlyValues(f.hour) && minutes.length * hours.length <= 6) {
      const times = [];
      hours.forEach(function (h) { minutes.forEach(function (m) { times.push(hhmm(h, m)); }); });
      out.push(L.atTimes(listJoin(times, lang)));
    } else {
      if (f.minute.star) out.push(L.everyMinute);
      else if (single(f.minute, 'step') && f.minute.parts[0].open) out.push(cap(L.everyN(f.minute.parts[0].step, L.units.minute)));
      else if (single(f.minute, 'range')) out.push(L.minutesRange(f.minute.parts[0].from, f.minute.parts[0].to));
      else out.push(L.atMinutes(listJoin(minutes.map(String), lang), f.hour.star));

      if (!f.hour.star) {
        const p = f.hour.parts[0];
        if (single(f.hour, 'range')) out.push(L.between(hhmm(p.from, 0), hhmm(p.to, 59)));
        else if (single(f.hour, 'step') && p.open) out.push(L.everyN(p.step, L.units.hour));
        else if (single(f.hour, 'step') && !p.startOnly) out.push(L.everyN(p.step, L.units.hour) + ' ' + L.between(hhmm(p.from, 0), hhmm(p.to, 59)));
        else out.push(L.duringHours(listJoin(hours.map(String), lang)));
      }
    }

    // Days
    const dayBits = [];
    if (!f.dom.star) {
      const p = f.dom.parts[0];
      if (single(f.dom, 'range')) dayBits.push(L.daysRange(p.from, p.to));
      else if (single(f.dom, 'step') && p.open) dayBits.push(L.everyN(p.step, L.units.dom));
      else dayBits.push(L.onDays(listJoin(sorted(f.dom.values).map(String), lang)));
    }
    if (!f.dow.star) {
      const p = f.dow.parts[0];
      if (single(f.dow, 'range') && p.to <= 7) dayBits.push(L.weekdaysRange(weekdayName(p.from, lang), weekdayName(p.to, lang)));
      else dayBits.push(L.onWeekdays(listJoin(sorted(f.dow.values).map(function (d) { return weekdayName(d, lang); }), lang)));
    }
    if (dayBits.length) out.push(dayBits.join(L.or));

    if (!f.month.star) {
      const p = f.month.parts[0];
      if (single(f.month, 'range')) out.push(L.monthsRange(monthName(p.from, lang), monthName(p.to, lang)));
      else if (single(f.month, 'step') && p.open) out.push(L.everyN(p.step, L.units.month));
      else out.push(L.inMonths(listJoin(sorted(f.month.values).map(function (m) { return monthName(m, lang); }), lang)));
    }
    return out.join(L.sep);
  }

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  const EXAMPLES = [
    '*/5 * * * *', '0 * * * *', '0 9 * * 1-5', '30 2 * * 0', '0 0 1 * *', '0 */6 * * *', '15 9,17 * * *', '0 0 1 1 *',
  ];

  return { parse: parse, next: next, describe: describe, FIELDS: FIELDS, MACROS: MACROS, EXAMPLES: EXAMPLES };
});
