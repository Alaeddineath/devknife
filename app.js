/*
 * DevKnife app shell: routing, the home screen with smart paste, the
 * command palette (Ctrl/Cmd+K), theme and language.
 */
(function (root) {
  'use strict';
  const DK = root.DK;
  const U = DK.ui;
  const esc = U.esc, $ = U.$, $$ = U.$$;
  const t = function (k, p) { return DK.i18n.t(k, p); };

  // smart-paste result id -> [tool id, mode]
  const ROUTE_FOR = {
    jwt: ['jwt'], json: ['json'], uuid: ['generate'], time: ['time'], cron: ['cron'], color: ['color'], numbase: ['numbase'],
    regex: ['regex'], url: ['encode', 'url'], html: ['encode', 'html'], base64: ['encode', 'base64'], hex: ['encode', 'hex'],
    diff: ['diff'], case: ['case'],
  };

  let cleanup = null;
  let pending = null; // { prefill, mode } handed to the next tool render

  function toolById(id) { return DK.tools.find(function (x) { return x.id === id; }); }

  // ---------- theme and language ----------
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    $('#themeBtn').innerHTML = U.icon(theme === 'dark' ? 'sun' : 'moon');
    $('#themeBtn').setAttribute('aria-label', t(theme === 'dark' ? 'light_mode' : 'dark_mode'));
    $('#themeBtn').title = t(theme === 'dark' ? 'light_mode' : 'dark_mode');
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0d0f14' : '#f6f7fb');
  }

  function currentTheme() {
    return document.documentElement.dataset.theme || 'light';
  }

  function applyLang(code) {
    DK.i18n.setLang(code);
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    U.store.setSetting('lang', code);
    renderChrome();
    route();
  }

  // ---------- sidebar, top bar ----------
  function renderChrome() {
    $('#searchBtn').innerHTML = U.icon('search') + '<span>' + esc(t('search_tools')) + '</span><kbd>' + (isMac() ? '⌘' : 'Ctrl') + ' K</kbd>';
    $('#langSel').innerHTML = DK.i18n.LANGS.map(function (l) {
      return '<option value="' + l.code + '"' + (l.code === DK.i18n.lang() ? ' selected' : '') + '>' + esc(l.name) + '</option>';
    }).join('');
    $('#langSel').setAttribute('aria-label', t('language'));
    $('#nav').innerHTML = '<a href="#/" class="nav-item" data-id="">' + U.icon('home') + '<span>' + esc(t('home')) + '</span></a>' +
      DK.GROUPS.map(function (g) {
        const items = DK.tools.filter(function (x) { return x.group === g; });
        return '<div class="nav-group">' + esc(t('group_' + g)) + '</div>' + items.map(function (x) {
          return '<a href="#/' + x.id + '" class="nav-item" data-id="' + x.id + '">' + U.icon(x.id) + '<span>' + esc(t('tool_' + x.id)) + '</span></a>';
        }).join('');
      }).join('');
    $('#privacy').innerHTML = U.icon('shield') + '<span>' + esc(t('privacy_short')) + '</span>';
    applyTheme(currentTheme());
  }

  function isMac() { return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent); }

  // ---------- home ----------
  function renderHome(el) {
    el.innerHTML =
      '<section class="hero">' +
        '<h1>' + esc(t('hero_title')) + '</h1>' +
        '<p class="lead">' + esc(t('hero_sub')) + '</p>' +
        '<div class="paste">' +
          '<textarea id="smart" class="code" spellcheck="false" rows="3" placeholder="' + esc(t('smart_placeholder')) + '"></textarea>' +
          '<div id="smartOut" class="smart-out"></div>' +
        '</div>' +
      '</section>' +
      DK.GROUPS.map(function (g) {
        return '<h2 class="group-title">' + esc(t('group_' + g)) + '</h2><div class="tool-grid">' + DK.tools.filter(function (x) { return x.group === g; }).map(function (x) {
          return '<a class="tool-card" href="#/' + x.id + '"><div class="tool-icon">' + U.icon(x.id) + '</div><div><b>' + esc(t('tool_' + x.id)) + '</b><p>' + esc(t('tool_' + x.id + '_desc')) + '</p></div></a>';
        }).join('') + '</div>';
      }).join('') +
      '<footer class="foot">' + U.icon('shield') + '<span>' + esc(t('privacy_long')) + '</span>' +
        '<button type="button" class="btn ghost sm" id="forget">' + esc(t('forget_inputs')) + '</button></footer>';

    const box = $('#smart', el), out = $('#smartOut', el);
    function suggest() {
      const ids = DK.detect.detect(box.value);
      if (!ids.length) { out.innerHTML = '<span class="muted small">' + esc(t('smart_hint')) + '</span>'; return; }
      out.innerHTML = '<span class="muted small">' + esc(t('looks_like')) + '</span>' + ids.slice(0, 4).map(function (id, i) {
        return '<button type="button" class="chip' + (i === 0 ? ' primary' : '') + '" data-d="' + id + '">' + U.icon(ROUTE_FOR[id][0]) + esc(t('detect_' + id)) + U.icon('arrow', 'arr') + '</button>';
      }).join('') + (ids.length ? '<span class="muted small kbd-hint">' + esc(t('enter_to_open')) + '</span>' : '');
    }
    function open(id) {
      const r = ROUTE_FOR[id];
      pending = { prefill: box.value, mode: r[1] === 'url' && /^[a-z][a-z0-9+.-]*:\/\//i.test(box.value.trim()) ? 'inspect' : r[1] };
      location.hash = '#/' + r[0];
    }
    box.addEventListener('input', U.debounce(suggest, 80));
    box.addEventListener('paste', function () { setTimeout(suggest, 0); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        const ids = DK.detect.detect(box.value);
        if (ids.length) { e.preventDefault(); open(ids[0]); }
      }
    });
    out.addEventListener('click', function (e) { const b = e.target.closest('[data-d]'); if (b) open(b.dataset.d); });
    $('#forget', el).onclick = function () { U.store.clearTools(); U.toast(t('forgotten')); };
    suggest();
    if (matchMedia('(pointer: fine)').matches) box.focus();
  }

  // ---------- routing ----------
  function route() {
    if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
    const id = (location.hash.replace(/^#\/?/, '') || '').split('?')[0];
    const main = $('#app');
    const tool = toolById(id);
    $$('.nav-item').forEach(function (a) { a.classList.toggle('active', a.dataset.id === (tool ? id : '')); });
    main.classList.remove('enter');
    void main.offsetWidth; // restart the entrance animation
    main.classList.add('enter');
    if (!tool) {
      document.title = 'DevKnife';
      renderHome(main);
    } else {
      document.title = t('tool_' + id) + ' · DevKnife';
      const ctx = pending || {};
      pending = null;
      cleanup = tool.render(main, ctx) || null;
      const first = $('textarea, input:not([type=checkbox]):not([type=range]):not([type=color])', main);
      if (first && matchMedia('(pointer: fine)').matches) first.focus({ preventScroll: true });
    }
    main.scrollTop = 0;
    root.scrollTo && root.scrollTo(0, 0);
    document.body.classList.remove('nav-open');
  }

  // ---------- command palette ----------
  function openPalette() {
    const dlg = $('#palette');
    const inp = $('#palIn');
    let sel = 0;
    function items() {
      const q = inp.value.trim().toLowerCase();
      const all = [{ id: '', name: t('home'), desc: '' }].concat(DK.tools.map(function (x) {
        return { id: x.id, name: t('tool_' + x.id), desc: t('tool_' + x.id + '_desc'), keys: t('tool_' + x.id + '_keys') };
      }));
      if (!q) return all;
      return all.filter(function (x) { return (x.name + ' ' + x.desc + ' ' + (x.keys || '') + ' ' + x.id).toLowerCase().indexOf(q) >= 0; });
    }
    function draw() {
      const list = items();
      sel = Math.min(sel, Math.max(0, list.length - 1));
      $('#palList').innerHTML = list.map(function (x, i) {
        return '<li role="option" aria-selected="' + (i === sel) + '" data-id="' + x.id + '">' + U.icon(x.id || 'home') + '<b>' + esc(x.name) + '</b><span class="muted small">' + esc(x.desc) + '</span></li>';
      }).join('') || '<li class="muted">' + esc(t('nothing_found')) + '</li>';
      const cur = $('#palList [aria-selected="true"]');
      if (cur) cur.scrollIntoView({ block: 'nearest' });
    }
    function go(id) { close(); location.hash = '#/' + id; if (id === '' ) route(); }
    function close() { dlg.classList.remove('open'); setTimeout(function () { dlg.hidden = true; }, 150); document.removeEventListener('keydown', keys, true); }
    function keys(e) {
      const list = items();
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, list.length); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + list.length) % Math.max(1, list.length); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (list[sel]) go(list[sel].id); }
    }
    inp.value = '';
    inp.placeholder = t('search_tools');
    dlg.hidden = false;
    requestAnimationFrame(function () { dlg.classList.add('open'); });
    draw();
    inp.focus();
    inp.oninput = function () { sel = 0; draw(); };
    $('#palList').onclick = function (e) { const li = e.target.closest('li[data-id]'); if (li) go(li.dataset.id); };
    dlg.onclick = function (e) { if (e.target === dlg) close(); };
    document.addEventListener('keydown', keys, true);
  }

  // ---------- boot ----------
  function boot() {
    const s = U.store.settings();
    const navLang = (navigator.language || 'en').slice(0, 2);
    const code = s.lang || (['fr', 'ar'].indexOf(navLang) >= 0 ? navLang : 'en');
    DK.i18n.setLang(code);
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    renderChrome();

    $('#themeBtn').onclick = function () {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.add('theming');
      applyTheme(next);
      U.store.setSetting('theme', next);
      setTimeout(function () { document.documentElement.classList.remove('theming'); }, 350);
    };
    $('#langSel').onchange = function () { applyLang(this.value); };
    $('#searchBtn').onclick = openPalette;
    $('#menuBtn').onclick = function () { document.body.classList.toggle('nav-open'); };
    $('#scrim').onclick = function () { document.body.classList.remove('nav-open'); };

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if ($('#palette').hidden) openPalette(); }
      else if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $('#palette').hidden) { e.preventDefault(); openPalette(); }
    });

    root.addEventListener('hashchange', route);
    route();

    // Offline support when served over http(s); file:// keeps working without it.
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline cache is a bonus */ });
    }
  }

  DK.app = { route: route, ROUTE_FOR: ROUTE_FOR, openPalette: openPalette };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof self !== 'undefined' ? self : this);
