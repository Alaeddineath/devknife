/*
 * DevKnife UI helpers shared by every tool: escaping, small DOM helpers,
 * copy to clipboard, toasts, saved state and JSON syntax colouring.
 */
(function (root) {
  'use strict';
  const DK = root.DK;
  const KEY = 'devknife.v1';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function debounce(fn, ms) {
    let t;
    return function () {
      const args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  }

  // ---------- saved state (settings and the last input of each tool) ----------
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage full or blocked: the app still works */ }
  }
  const store = {
    settings: function () { return load().settings || {}; },
    setSetting: function (k, v) { const d = load(); d.settings = d.settings || {}; d.settings[k] = v; save(d); },
    tool: function (id) { const d = load(); return (d.tools && d.tools[id]) || {}; },
    setTool: function (id, value) { const d = load(); d.tools = d.tools || {}; d.tools[id] = value; save(d); },
    clearTools: function () { const d = load(); delete d.tools; save(d); },
  };

  // ---------- clipboard and toasts ----------
  function toast(text) {
    let box = $('#toasts');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    box.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(function () { el.classList.remove('show'); setTimeout(function () { el.remove(); }, 300); }, 1600);
  }

  function copy(text) {
    const done = function () { toast(DK.i18n.t('copied')); };
    if (navigator.clipboard && root.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* nothing more we can do */ }
    ta.remove();
  }

  // Any element with data-copy="text" or data-copy-from="#id" copies on click.
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-copy],[data-copy-from]');
    if (!btn) return;
    if (btn.hasAttribute('data-copy')) return copy(btn.getAttribute('data-copy'));
    const src = $(btn.getAttribute('data-copy-from'));
    if (src) copy('value' in src && src.tagName !== 'DIV' && src.tagName !== 'PRE' ? src.value : src.textContent);
  });

  function copyBtn(attr, label) {
    return '<button type="button" class="btn ghost sm copy" ' + attr + ' title="' + esc(DK.i18n.t('copy')) + '">' +
      icon('copy') + '<span>' + esc(label || DK.i18n.t('copy')) + '</span></button>';
  }

  // ---------- JSON colouring ----------
  function highlightJSON(text) {
    if (text.length > 400000) return esc(text);
    return esc(text).replace(/(&quot;(?:[^&\\]|\\.|&(?!quot;))*?&quot;)(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
      function (m, str, colon, lit, n) {
        if (str) return '<span class="' + (colon ? 'tk-key' : 'tk-str') + '">' + str + '</span>' + (colon || '');
        if (lit) return '<span class="tk-lit">' + lit + '</span>';
        return '<span class="tk-num">' + n + '</span>';
      });
  }

  // ---------- icons (24px stroke icons) ----------
  const ICONS = {
    json: '<path d="M8 4H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1M16 4h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1"/>',
    diff: '<path d="M6 3v12M18 9v12M3 6h6M15 18h6M15 6l3-3 3 3M3 18l3 3 3-3"/>',
    jwt: '<rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V8a5 5 0 0 1 10 0v3"/><circle cx="12" cy="16" r="1.2"/>',
    regex: '<path d="M17 3v10M12.7 5.5l8.6 5M12.7 10.5l8.6-5"/><rect x="3" y="15" width="6" height="6" rx="1"/>',
    encode: '<path d="M9 7 4 12l5 5M15 7l5 5-5 5"/>',
    time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    cron: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
    hash: '<path d="M5 9h14M4 15h14M10 3 8 21M16 3l-2 18"/>',
    generate: '<path d="M12 3l2.2 5.4L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.8-.6z"/>',
    color: '<circle cx="13.5" cy="6.5" r="1.4"/><circle cx="17.5" cy="10.5" r="1.4"/><circle cx="8.5" cy="7.5" r="1.4"/><circle cx="6.5" cy="12.5" r="1.4"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A5.6 5.6 0 0 0 22 10c0-4.4-4.5-8-10-8z"/>',
    case: '<path d="M3 18 7.5 6 12 18M4.7 14h5.6M15 10.5a3 3 0 0 1 3-1.5c1.7 0 3 1 3 3V18M21 14.5c-1 0-6-.4-6 2 0 1 .8 1.6 2 1.6 2.5 0 4-1.6 4-3.6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    swap: '<path d="M7 16V4M3 8l4-4 4 4M17 8v12M21 16l-4 4-4-4"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8M21 3v5h-5"/>',
    check: '<path d="m5 12 5 5L20 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    home: '<path d="M3 11 12 3l9 8M5 10v10h14V10"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    numbase: '<path d="M4 7h3v10M4 17h6M14 7h3a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2"/>',
  };

  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
  }

  // Select a [start, end) range in a textarea and scroll it into view.
  function selectRange(ta, start, end) {
    ta.focus();
    ta.setSelectionRange(start, end);
    const before = ta.value.slice(0, start).split('\n').length - 1;
    const lineHeight = parseFloat(getComputedStyle(ta).lineHeight) || 20;
    ta.scrollTop = Math.max(0, before * lineHeight - ta.clientHeight / 3);
  }

  function fmtBytes(n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }

  DK.ui = { esc: esc, $: $, $$: $$, debounce: debounce, store: store, toast: toast, copy: copy, copyBtn: copyBtn, highlightJSON: highlightJSON, icon: icon, selectRange: selectRange, fmtBytes: fmtBytes };
})(typeof self !== 'undefined' ? self : this);
