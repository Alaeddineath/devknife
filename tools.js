/*
 * DevKnife tool screens. Each tool is { id, icon, group, render(el, ctx) };
 * render fills `el` and may return a cleanup function (for timers).
 * ctx.prefill carries text sent from smart paste, ctx.mode an optional mode.
 */
(function (root) {
  'use strict';
  const DK = root.DK;
  const U = DK.ui;
  const esc = U.esc, $ = U.$, $$ = U.$$;
  const t = function (k, p) { return DK.i18n.t(k, p); };
  const lang = function () { return DK.i18n.lang(); };

  function seg(name, options, current) {
    return '<div class="seg" role="tablist" data-seg="' + name + '">' + options.map(function (o) {
      return '<button type="button" role="tab" data-val="' + esc(o[0]) + '" aria-selected="' + (o[0] === current) + '">' + esc(o[1]) + '</button>';
    }).join('') + '</div>';
  }

  function onSeg(el, name, fn) {
    const box = $('[data-seg="' + name + '"]', el);
    box.addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b) return;
      $$('button', box).forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
      fn(b.getAttribute('data-val'));
    });
  }

  function toggle(id, label, checked) {
    return '<label class="tgl"><input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + '><span class="tgl-ui"></span>' + esc(label) + '</label>';
  }

  function head(id) {
    return '<header class="tool-head"><div class="tool-icon">' + U.icon(id) + '</div><div><h1>' + esc(t('tool_' + id)) + '</h1><p>' + esc(t('tool_' + id + '_desc')) + '</p></div></header>';
  }

  function badge(kind, text) { return '<span class="badge ' + kind + '">' + text + '</span>'; }

  function relTime(ms) { return DK.time.relative(ms, Date.now(), lang()); }

  function localTime(ms) { return DK.time.inZone(ms).text + ' (' + DK.time.inZone(ms).offset + ')'; }

  const SAMPLE_JSON = '{"id":1024,"name":"DevKnife","tags":["json","jwt","regex"],"owner":{"login":"ada","verified":true},' +
    '"stars":12345678901234567890,"price":1.10,"released":null,"releases":[{"tag":"v1.0.0","draft":false},{"tag":"v1.1.0","notes":"faster diff"}]}';

  const tools = [];
  function tool(def) { tools.push(def); return def; }

  // =====================================================================
  // JSON
  // =====================================================================
  tool({
    id: 'json', group: 'data',
    render: function (el, ctx) {
      const saved = U.store.tool('json');
      el.innerHTML = head('json') +
        '<div class="toolbar">' +
          seg('indent', [['2', t('indent_2')], ['4', t('indent_4')], ['tab', t('indent_tab')], ['0', t('minify')]], saved.indent || '2') +
          toggle('jSort', t('sort_keys'), saved.sort) +
          toggle('jRelaxed', t('relaxed'), saved.relaxed !== false) +
          '<span class="grow"></span>' +
          '<button type="button" class="btn ghost sm" id="jSample">' + esc(t('sample')) + '</button>' +
          '<button type="button" class="btn ghost sm" id="jClear">' + U.icon('trash') + esc(t('clear')) + '</button>' +
        '</div>' +
        '<div class="split">' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('input')) + '</span><span class="muted" id="jSize"></span></div>' +
            '<textarea id="jIn" class="code" spellcheck="false" placeholder="' + esc(t('json_placeholder')) + '"></textarea>' +
            '<div class="status" id="jStatus"></div></section>' +
          '<section class="pane"><div class="pane-head">' +
            seg('view', [['out', t('formatted')], ['tree', t('tree')], ['yaml', 'YAML'], ['ts', 'TypeScript'], ['query', t('query')]], 'out') +
            '<span class="grow"></span>' + U.copyBtn('data-copy-from="#jOut"') + '</div>' +
            '<div id="jQueryBox" class="query" hidden><input id="jQuery" class="code input" spellcheck="false" placeholder="$.releases[*].tag"></div>' +
            '<pre id="jOut" class="code out" tabindex="0"></pre><div id="jTree" class="tree out" hidden></div></section>' +
        '</div>';

      const inp = $('#jIn', el), out = $('#jOut', el), tree = $('#jTree', el), status = $('#jStatus', el);
      let indent = saved.indent || '2', view = 'out', lastNode = null;
      inp.value = ctx.prefill != null ? ctx.prefill : (saved.text || '');

      function errorText(e) {
        const p = e.params || {};
        return t('json_err_' + e.code, { ch: p.ch, what: p.what, esc: p.esc });
      }

      function renderTree(node) {
        let count = 0;
        function n(key, v, depth) {
          if (++count > 4000) return '';
          const k = key === null ? '' : '<span class="tk-key">' + esc(typeof key === 'number' ? key : JSON.stringify(key)) + '</span>: ';
          if (v.t === 'obj' || v.t === 'arr') {
            const items = v.t === 'obj' ? v.e : v.v;
            const br = v.t === 'obj' ? ['{', '}'] : ['[', ']'];
            const meta = '<span class="muted">' + br[0] + ' ' + t('n_items', { n: items.length }) + ' ' + br[1] + '</span>';
            if (!items.length) return '<div class="leaf">' + k + '<span class="muted">' + br[0] + br[1] + '</span></div>';
            return '<details' + (depth < 2 ? ' open' : '') + '><summary>' + k + meta + '</summary><div class="kids">' +
              items.map(function (it, i) { return v.t === 'obj' ? n(it[0], it[1], depth + 1) : n(i, it, depth + 1); }).join('') + '</div></details>';
          }
          const val = v.t === 'str' ? '<span class="tk-str">' + esc(JSON.stringify(v.v)) + '</span>'
            : v.t === 'num' ? '<span class="tk-num">' + esc(v.raw) + '</span>'
            : '<span class="tk-lit">' + (v.t === 'null' ? 'null' : String(v.v)) + '</span>';
          return '<div class="leaf">' + k + val + '</div>';
        }
        return n(null, node, 0) + (count > 4000 ? '<p class="muted">' + esc(t('tree_truncated')) + '</p>' : '');
      }

      function show() {
        if (!lastNode) return;
        tree.hidden = view !== 'tree';
        out.hidden = view === 'tree';
        $('#jQueryBox', el).hidden = view !== 'query';
        if (view === 'tree') { tree.innerHTML = renderTree(lastNode); return; }
        let text;
        if (view === 'yaml') text = DK.json.toYAML(lastNode);
        else if (view === 'ts') text = DK.json.toTypeScript(lastNode, 'Root');
        else if (view === 'query') {
          const q = $('#jQuery', el).value.trim();
          const res = q ? DK.json.query(lastNode, q) : null;
          if (!q) text = '';
          else if (res === null) { out.textContent = t('query_invalid'); return; }
          else text = res.length === 1 ? DK.json.stringify(res[0]) : DK.json.stringify({ t: 'arr', v: res });
          out.innerHTML = U.highlightJSON(text);
          return;
        } else {
          const ind = indent === 'tab' ? '\t' : Number(indent);
          text = DK.json.stringify(lastNode, { indent: ind, sortKeys: $('#jSort', el).checked });
          out.innerHTML = U.highlightJSON(text);
          return;
        }
        out.textContent = text;
      }

      function update() {
        const text = inp.value;
        U.store.setTool('json', { text: text.length < 200000 ? text : '', indent: indent, sort: $('#jSort', el).checked, relaxed: $('#jRelaxed', el).checked });
        $('#jSize', el).textContent = text ? U.fmtBytes(DK.encode.byteLength(text)) : '';
        if (!text.trim()) { lastNode = null; out.textContent = ''; tree.innerHTML = ''; status.className = 'status'; status.innerHTML = ''; return; }
        const r = DK.json.parse(text, { relaxed: $('#jRelaxed', el).checked });
        if (!r.ok) {
          lastNode = null;
          status.className = 'status bad';
          status.innerHTML = U.icon('x') + '<span>' + esc(t('line_col', { line: r.error.line, col: r.error.col })) + ': ' + esc(errorText(r.error)) +
            '</span><button type="button" class="btn ghost sm" id="jGo">' + esc(t('show_me')) + '</button>';
          $('#jGo', el).onclick = function () { U.selectRange(inp, r.error.pos, r.error.pos + 1); };
          return;
        }
        lastNode = r.value;
        const st = DK.json.stats(r.value);
        const strict = DK.json.parse(text).ok;
        status.className = 'status good';
        status.innerHTML = U.icon('check') + '<span>' + esc(strict ? t('json_valid') : t('json_repaired')) + ' · ' +
          esc(t('json_stats', { keys: st.keys, values: st.values, depth: st.depth })) + '</span>' +
          r.warnings.map(function (w) { return badge('warn', esc(t('dup_key', { key: w.key, line: w.line }))); }).join('');
        show();
      }

      inp.addEventListener('input', U.debounce(update, 120));
      $('#jSort', el).addEventListener('change', update);
      $('#jRelaxed', el).addEventListener('change', update);
      $('#jQuery', el).addEventListener('input', U.debounce(show, 120));
      onSeg(el, 'indent', function (v) { indent = v; if (view !== 'out') { view = 'out'; $$('[data-seg="view"] button', el).forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.val === 'out')); }); } update(); });
      onSeg(el, 'view', function (v) { view = v; show(); if (v === 'query') $('#jQuery', el).focus(); });
      $('#jSample', el).onclick = function () { inp.value = SAMPLE_JSON; update(); };
      $('#jClear', el).onclick = function () { inp.value = ''; update(); inp.focus(); };
      update();
    },
  });

  // =====================================================================
  // Diff
  // =====================================================================
  tool({
    id: 'diff', group: 'data',
    render: function (el, ctx) {
      const saved = U.store.tool('diff');
      el.innerHTML = head('diff') +
        '<div class="toolbar">' + seg('dview', [['split', t('side_by_side')], ['patch', t('patch')]], 'split') +
          toggle('dWs', t('ignore_ws'), saved.ws) + toggle('dCase', t('ignore_case'), saved.cs) + toggle('dJson', t('as_json'), saved.js) +
          '<span class="grow"></span><button type="button" class="btn ghost sm" id="dSwap">' + U.icon('swap') + esc(t('swap')) + '</button></div>' +
        '<div class="split">' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('original')) + '</span></div><textarea id="dA" class="code short" spellcheck="false"></textarea></section>' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('changed')) + '</span></div><textarea id="dB" class="code short" spellcheck="false"></textarea></section>' +
        '</div>' +
        '<section class="pane"><div class="pane-head"><span id="dSum"></span><span class="grow"></span>' + U.copyBtn('id="dCopy"', t('copy_patch')) + '</div><div id="dOut" class="diff out"></div></section>';

      const A = $('#dA', el), B = $('#dB', el), outEl = $('#dOut', el);
      A.value = ctx.prefill != null ? ctx.prefill : (saved.a || '');
      B.value = saved.b || '';
      let mode = 'split', patch = '';

      function normalise(text) {
        if (!$('#dJson', el).checked || !text.trim()) return text;
        const r = DK.json.parse(text, { relaxed: true });
        return r.ok ? DK.json.stringify(r.value, { indent: 2, sortKeys: true }) : text;
      }

      function parts(p) {
        return p.map(function (x) { return x.t === 'chg' ? '<mark>' + esc(x.text) + '</mark>' : esc(x.text); }).join('');
      }

      function update() {
        U.store.setTool('diff', { a: A.value.length < 100000 ? A.value : '', b: B.value.length < 100000 ? B.value : '', ws: $('#dWs', el).checked, cs: $('#dCase', el).checked, js: $('#dJson', el).checked });
        const a = normalise(A.value), b = normalise(B.value);
        const r = DK.diff.diffLines(a, b, { ignoreWhitespace: $('#dWs', el).checked, ignoreCase: $('#dCase', el).checked });
        patch = DK.diff.unified(r, { nameA: t('original'), nameB: t('changed') });
        $('#dCopy', el).setAttribute('data-copy', patch);
        if (!a && !b) { $('#dSum', el).textContent = t('diff_empty'); outEl.innerHTML = ''; return; }
        $('#dSum', el).innerHTML = r.same ? badge('good', esc(t('identical'))) :
          badge('add', '+' + r.added) + ' ' + badge('del', '−' + r.removed) + ' <span class="muted">' + esc(t('lines_changed')) + '</span>';
        if (mode === 'patch') {
          outEl.innerHTML = '<pre class="code patch">' + patch.split('\n').map(function (l) {
            const c = l[0] === '+' && l.slice(0, 3) !== '+++' ? 'p-add' : l[0] === '-' && l.slice(0, 3) !== '---' ? 'p-del' : l.slice(0, 2) === '@@' ? 'p-hunk' : '';
            return '<span class="' + c + '">' + esc(l) + '</span>';
          }).join('\n') + '</pre>';
          return;
        }
        const rows = r.rows.slice(0, 5000);
        outEl.innerHTML = '<table class="difft" dir="ltr"><tbody>' + rows.map(function (row) {
          const L = row.left, R = row.right;
          const lc = row.type === 'del' || row.type === 'chg' ? 'del' : row.type === 'add' ? 'none' : '';
          const rc = row.type === 'add' || row.type === 'chg' ? 'add' : row.type === 'del' ? 'none' : '';
          return '<tr><td class="ln">' + (L ? L.n : '') + '</td><td class="cell ' + lc + '">' + (L ? (L.parts ? parts(L.parts) : esc(L.text)) : '') + '</td>' +
            '<td class="ln">' + (R ? R.n : '') + '</td><td class="cell ' + rc + '">' + (R ? (R.parts ? parts(R.parts) : esc(R.text)) : '') + '</td></tr>';
        }).join('') + '</tbody></table>';
      }

      const later = U.debounce(update, 200);
      A.addEventListener('input', later);
      B.addEventListener('input', later);
      ['#dWs', '#dCase', '#dJson'].forEach(function (s) { $(s, el).addEventListener('change', update); });
      onSeg(el, 'dview', function (v) { mode = v; update(); });
      $('#dSwap', el).onclick = function () { const x = A.value; A.value = B.value; B.value = x; update(); };
      update();
    },
  });

  // =====================================================================
  // JWT
  // =====================================================================
  const CLAIMS = ['iss', 'sub', 'aud', 'exp', 'nbf', 'iat', 'jti', 'scope', 'azp', 'name', 'email', 'auth_time', 'nonce', 'roles'];

  tool({
    id: 'jwt', group: 'web',
    render: function (el, ctx) {
      const saved = U.store.tool('jwt');
      el.innerHTML = head('jwt') +
        '<div class="toolbar">' + seg('jmode', [['decode', t('decode')], ['create', t('create')]], 'decode') + '</div>' +
        '<div id="jwtDecode">' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('token')) + '</span><span class="grow"></span><span id="jwtBadge"></span></div>' +
          '<textarea id="jwtIn" class="code short" spellcheck="false" placeholder="eyJhbGciOi…"></textarea><div class="jwt-color code" id="jwtColor" dir="ltr"></div></section>' +
          '<div id="jwtErr" class="status bad" hidden></div>' +
          '<div class="split" id="jwtParts">' +
            '<section class="pane"><div class="pane-head"><span class="dot hdr"></span><span>' + esc(t('header')) + '</span><span class="grow"></span>' + U.copyBtn('data-copy-from="#jwtHead"') + '</div><pre id="jwtHead" class="code out small"></pre></section>' +
            '<section class="pane"><div class="pane-head"><span class="dot pay"></span><span>' + esc(t('payload')) + '</span><span class="grow"></span>' + U.copyBtn('data-copy-from="#jwtPay"') + '</div><pre id="jwtPay" class="code out small"></pre></section>' +
          '</div>' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('claims')) + '</span></div><table class="kv" id="jwtClaims"></table></section>' +
          '<section class="pane"><div class="pane-head"><span class="dot sig"></span><span>' + esc(t('verify_sig')) + '</span></div>' +
            '<div class="row"><input id="jwtSecret" class="input code" type="password" autocomplete="off" placeholder="' + esc(t('secret')) + '">' +
            toggle('jwtB64', t('secret_b64'), false) + '<span id="jwtVerify"></span></div>' +
            '<p class="muted small">' + esc(t('jwt_secret_note')) + '</p></section>' +
        '</div>' +
        '<div id="jwtCreate" hidden>' +
          '<div class="split">' +
            '<section class="pane"><div class="pane-head"><span>' + esc(t('payload')) + '</span><span class="grow"></span>' +
              '<select id="jcAlg" class="select">' + DK.jwt.HMAC_ALGS.map(function (a) { return '<option>' + a + '</option>'; }).join('') + '</select></div>' +
              '<textarea id="jcPay" class="code" spellcheck="false"></textarea>' +
              '<div class="row"><input id="jcSecret" class="input code" type="password" autocomplete="off" placeholder="' + esc(t('secret')) + '">' +
              '<button type="button" class="btn ghost sm" id="jcExp">' + esc(t('add_exp')) + '</button></div></section>' +
            '<section class="pane"><div class="pane-head"><span>' + esc(t('signed_token')) + '</span><span class="grow"></span>' + U.copyBtn('data-copy-from="#jcOut"') + '</div>' +
              '<pre id="jcOut" class="code out wrap"></pre><div id="jcErr" class="status bad" hidden></div></section>' +
          '</div>' +
        '</div>';

      const inp = $('#jwtIn', el);
      inp.value = ctx.prefill != null ? ctx.prefill : (saved.token || '');
      let current = null;

      function claimValue(k, v) {
        if (['exp', 'nbf', 'iat', 'auth_time'].indexOf(k) >= 0 && typeof v === 'number') {
          return '<code>' + v + '</code> <span class="muted">' + esc(localTime(v * 1000)) + ' · ' + esc(relTime(v * 1000)) + '</span>';
        }
        return '<code>' + esc(typeof v === 'string' ? v : JSON.stringify(v)) + '</code>';
      }

      function verify() {
        const box = $('#jwtVerify', el);
        const secret = $('#jwtSecret', el).value;
        if (!current || !secret) { box.innerHTML = ''; return; }
        DK.jwt.verify(current, secret, { secretIsBase64: $('#jwtB64', el).checked }).then(function (ok) {
          box.innerHTML = ok ? badge('good', U.icon('check') + esc(t('sig_valid'))) : badge('bad', U.icon('x') + esc(t('sig_invalid')));
        }, function (e) {
          box.innerHTML = badge('warn', esc(t(e.message === 'unsupported_alg' ? 'sig_unsupported' : 'sig_error', { alg: current.alg })));
        });
      }

      function update() {
        U.store.setTool('jwt', { token: inp.value });
        const raw = inp.value.trim();
        const err = $('#jwtErr', el);
        const color = $('#jwtColor', el);
        if (!raw) { err.hidden = true; $('#jwtParts', el).style.opacity = '.35'; color.innerHTML = ''; $('#jwtBadge', el).innerHTML = ''; return; }
        const d = DK.jwt.decode(raw);
        current = d.ok ? d : null;
        const segs = raw.replace(/^Bearer\s+/i, '').split('.');
        color.innerHTML = segs.map(function (s, i) { return '<span class="s' + Math.min(i, 2) + '">' + esc(s) + '</span>'; }).join('<span class="muted">.</span>');
        if (!d.ok) {
          err.hidden = false;
          err.innerHTML = U.icon('x') + '<span>' + esc(t('jwt_err_' + d.code, d.params || {})) + '</span>';
          $('#jwtParts', el).style.opacity = '.35';
          $('#jwtBadge', el).innerHTML = '';
          return;
        }
        err.hidden = true;
        $('#jwtParts', el).style.opacity = '1';
        $('#jwtHead', el).innerHTML = U.highlightJSON(JSON.stringify(d.header, null, 2));
        $('#jwtPay', el).innerHTML = U.highlightJSON(JSON.stringify(d.payload, null, 2));
        const st = DK.jwt.status(d.payload, Date.now());
        $('#jwtBadge', el).innerHTML = st.state === 'expired' ? badge('bad', esc(t('jwt_expired', { when: relTime(st.at) })))
          : st.state === 'valid' ? badge('good', esc(t('jwt_valid_until', { when: relTime(st.at) })))
          : st.state === 'not_yet' ? badge('warn', esc(t('jwt_not_yet', { when: relTime(st.at) })))
          : badge('neutral', esc(t('jwt_no_exp')));
        const p = d.payload && typeof d.payload === 'object' ? d.payload : {};
        const keys = Object.keys(p);
        $('#jwtClaims', el).innerHTML = keys.length ? keys.map(function (k) {
          const known = CLAIMS.indexOf(k) >= 0;
          return '<tr><th><code>' + esc(k) + '</code>' + (known ? '<span class="muted small">' + esc(t('claim_' + k)) + '</span>' : '') + '</th><td>' + claimValue(k, p[k]) + '</td></tr>';
        }).join('') : '<tr><td class="muted">' + esc(t('no_claims')) + '</td></tr>';
        verify();
      }

      inp.addEventListener('input', U.debounce(update, 100));
      $('#jwtSecret', el).addEventListener('input', U.debounce(verify, 150));
      $('#jwtB64', el).addEventListener('change', verify);

      // create mode
      const pay = $('#jcPay', el);
      pay.value = JSON.stringify({ sub: '1234567890', name: 'Ada Lovelace', iat: Math.floor(Date.now() / 1000) }, null, 2);
      function sign() {
        const errBox = $('#jcErr', el), outBox = $('#jcOut', el);
        const secret = $('#jcSecret', el).value;
        const r = DK.json.parse(pay.value, { relaxed: true });
        if (!r.ok) { errBox.hidden = false; errBox.textContent = t('line_col', { line: r.error.line, col: r.error.col }) + ': ' + t('json_err_' + r.error.code, r.error.params); outBox.textContent = ''; return; }
        if (!secret) { errBox.hidden = false; errBox.textContent = t('need_secret'); outBox.textContent = ''; return; }
        errBox.hidden = true;
        DK.jwt.sign({ alg: $('#jcAlg', el).value }, DK.json.toJS(r.value), secret).then(function (tok) {
          outBox.innerHTML = tok.split('.').map(function (s, i) { return '<span class="s' + i + '">' + esc(s) + '</span>'; }).join('.');
        });
      }
      const signLater = U.debounce(sign, 150);
      pay.addEventListener('input', signLater);
      $('#jcSecret', el).addEventListener('input', signLater);
      $('#jcAlg', el).addEventListener('change', sign);
      $('#jcExp', el).onclick = function () {
        const r = DK.json.parse(pay.value, { relaxed: true });
        const obj = r.ok ? DK.json.toJS(r.value) : {};
        obj.exp = Math.floor(Date.now() / 1000) + 3600;
        pay.value = JSON.stringify(obj, null, 2);
        sign();
      };
      onSeg(el, 'jmode', function (v) { $('#jwtDecode', el).hidden = v !== 'decode'; $('#jwtCreate', el).hidden = v !== 'create'; if (v === 'create') sign(); });
      update();
    },
  });

  // =====================================================================
  // Regex
  // =====================================================================
  let worker = null, workerUrl = null;
  function runRegex(pattern, flags, text, done) {
    const fallback = function () { done(DK.regex.run(pattern, flags, text, 1000)); };
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined') return fallback();
    try {
      if (!worker) {
        workerUrl = workerUrl || URL.createObjectURL(new Blob([DK.regex.WORKER_SOURCE], { type: 'text/javascript' }));
        worker = new Worker(workerUrl);
      }
    } catch (e) { return fallback(); }
    const w = worker;
    const timer = setTimeout(function () {
      w.terminate();
      if (worker === w) worker = null;
      done({ ok: false, timeout: true });
    }, 1500);
    w.onmessage = function (e) { clearTimeout(timer); done(e.data); };
    w.onerror = function () { clearTimeout(timer); if (worker === w) { w.terminate(); worker = null; } fallback(); };
    w.postMessage({ pattern: pattern, flags: flags, text: text, limit: 1000 });
  }

  tool({
    id: 'regex', group: 'text',
    render: function (el, ctx) {
      const saved = U.store.tool('regex');
      el.innerHTML = head('regex') +
        '<section class="pane"><div class="regex-line" dir="ltr"><span class="slash">/</span><input id="rPat" class="input code bare" spellcheck="false" placeholder="(?<word>\\w+)@(\\w+)\\.com"><span class="slash">/</span>' +
          '<div class="flags" id="rFlags">' + DK.regex.FLAGS.map(function (f) {
            return '<button type="button" class="flag" data-flag="' + f + '" title="' + esc(t('flag_' + f)) + '">' + f + '</button>';
          }).join('') + '</div></div><div id="rErr" class="status bad" hidden></div>' +
          '<div class="row"><select id="rLib" class="select"><option value="">' + esc(t('pattern_library')) + '</option>' +
            DK.regex.LIBRARY.map(function (p) { return '<option value="' + p.id + '">' + esc(t('lib_' + p.id)) + '</option>'; }).join('') + '</select>' +
          '<span class="grow"></span><span id="rCount"></span></div></section>' +
        '<div class="split">' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('test_text')) + '</span></div><textarea id="rText" class="code" spellcheck="false"></textarea></section>' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('matches')) + '</span></div><div id="rHi" class="code out hi" dir="ltr"></div></section>' +
        '</div>' +
        '<div class="split">' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('match_list')) + '</span></div><div id="rList" class="out list"></div></section>' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('replace')) + '</span><span class="grow"></span>' + U.copyBtn('data-copy-from="#rRepOut"') + '</div>' +
            '<input id="rRep" class="input code" spellcheck="false" placeholder="$2: $<word>"><pre id="rRepOut" class="code out small"></pre></section>' +
        '</div>' +
        '<details class="cheat"><summary>' + esc(t('cheatsheet')) + '</summary><div class="cheat-grid" dir="ltr">' +
          [['.', 'cs_any'], ['\\d \\w \\s', 'cs_classes'], ['\\D \\W \\S', 'cs_negated'], ['[abc] [^abc] [a-z]', 'cs_set'], ['^ $ \\b', 'cs_anchors'],
            ['* + ? {2,5}', 'cs_quant'], ['*? +?', 'cs_lazy'], ['(…) (?:…)', 'cs_groups'], ['(?<name>…)', 'cs_named'], ['\\1 \\k<name>', 'cs_backref'],
            ['(?=…) (?!…)', 'cs_look'], ['(?<=…) (?<!…)', 'cs_lookbehind'], ['a|b', 'cs_alt'], ['$1 $<name> $&', 'cs_replace']].map(function (r) {
            return '<code>' + esc(r[0]) + '</code><span dir="auto">' + esc(t(r[1])) + '</span>';
          }).join('') + '</div></details>';

      const pat = $('#rPat', el), text = $('#rText', el), rep = $('#rRep', el);
      let flags = saved.flags != null ? saved.flags : 'g';
      pat.value = saved.pattern || '';
      text.value = saved.text || t('regex_sample');
      rep.value = saved.rep || '';
      if (ctx.prefill != null) {
        const lit = DK.regex.splitLiteral(ctx.prefill.trim());
        if (lit) { pat.value = lit.pattern; flags = lit.flags; } else pat.value = ctx.prefill.trim();
      }

      function paintFlags() { $$('.flag', el).forEach(function (b) { b.classList.toggle('on', flags.indexOf(b.dataset.flag) >= 0); }); }

      let seq = 0;
      function update() {
        paintFlags();
        U.store.setTool('regex', { pattern: pat.value, flags: flags, text: text.value.length < 50000 ? text.value : '', rep: rep.value });
        const err = $('#rErr', el);
        if (!pat.value) {
          err.hidden = true;
          $('#rHi', el).textContent = text.value;
          $('#rList', el).innerHTML = '<p class="muted">' + esc(t('regex_empty')) + '</p>';
          $('#rCount', el).innerHTML = ''; $('#rRepOut', el).textContent = '';
          return;
        }
        const c = DK.regex.compile(pat.value, flags);
        if (!c.ok) { err.hidden = false; err.innerHTML = U.icon('x') + '<span>' + esc(c.message) + '</span>'; return; }
        err.hidden = true;
        const my = ++seq;
        runRegex(pat.value, flags, text.value, function (r) {
          if (my !== seq) return;
          if (r.timeout) { err.hidden = false; err.innerHTML = U.icon('x') + '<span>' + esc(t('regex_timeout')) + '</span>'; return; }
          if (!r.ok) { err.hidden = false; err.innerHTML = U.icon('x') + '<span>' + esc(r.message) + '</span>'; return; }
          const segs = DK.regex.segments(text.value, r.matches);
          $('#rHi', el).innerHTML = segs.map(function (s) {
            return s.match < 0 ? esc(s.text) : '<mark class="m' + (s.match % 2) + '" title="#' + (s.match + 1) + '">' + esc(s.text) + '</mark>';
          }).join('') || '<span class="muted">' + esc(t('no_text')) + '</span>';
          $('#rCount', el).innerHTML = r.matches.length ? badge('good', esc(t('n_matches', { n: r.matches.length + (r.truncated ? '+' : '') }))) : badge('neutral', esc(t('no_matches')));
          $('#rList', el).innerHTML = r.matches.length ? '<table class="kv" dir="ltr">' + r.matches.slice(0, 200).map(function (m, i) {
            const groups = m.groups.map(function (g, gi) {
              const name = m.named ? Object.keys(m.named).find(function (n) { return m.named[n] === g; }) : null;
              return '<span class="grp"><b>' + esc(name || '$' + (gi + 1)) + '</b> ' + (g === undefined ? '<i class="muted">undefined</i>' : esc(g)) + '</span>';
            }).join('');
            return '<tr><th>#' + (i + 1) + ' <span class="muted small">@' + m.index + '</span></th><td><code>' + (esc(m.text) || '<i class="muted">' + esc(t('empty_match')) + '</i>') + '</code>' + groups + '</td></tr>';
          }).join('') + '</table>' : '<p class="muted">' + esc(t('no_matches')) + '</p>';
          if (rep.value) {
            const rr = DK.regex.replace(pat.value, flags, text.value, rep.value);
            $('#rRepOut', el).textContent = rr.ok ? rr.text : rr.message;
          } else $('#rRepOut', el).textContent = '';
        });
      }

      const later = U.debounce(update, 150);
      [pat, text, rep].forEach(function (x) { x.addEventListener('input', later); });
      $('#rFlags', el).addEventListener('click', function (e) {
        const b = e.target.closest('.flag');
        if (!b) return;
        const f = b.dataset.flag;
        flags = flags.indexOf(f) >= 0 ? flags.replace(f, '') : flags + f;
        if (f === 'u' && flags.indexOf('v') >= 0) flags = flags.replace('v', '');
        update();
      });
      $('#rLib', el).addEventListener('change', function () {
        const p = DK.regex.LIBRARY.find(function (x) { return x.id === this.value; }, this);
        if (p) { pat.value = p.pattern; flags = p.flags; update(); }
        this.value = '';
      });
      update();
    },
  });

  // =====================================================================
  // Encode / decode
  // =====================================================================
  const CODECS = {
    base64: {
      enc: function (s, o) { return { ok: true, text: DK.encode.base64Encode(s, { url: o.urlsafe }) }; },
      dec: function (s) {
        const r = DK.encode.base64Decode(s);
        if (!r.ok) return r;
        return r.utf8 ? { ok: true, text: r.text } : { ok: true, text: r.text, note: t('binary_note', { n: r.bytes.length, hex: r.hex.slice(0, 96) + (r.hex.length > 96 ? '…' : '') }) };
      },
    },
    url: {
      enc: function (s, o) { return { ok: true, text: DK.encode.urlEncode(s, { full: o.full, plusSpaces: o.plus }) }; },
      dec: function (s, o) { const r = DK.encode.urlDecode(s, { plusSpaces: o.plus }); return r.ok ? r : { ok: true, text: r.text, note: t('url_partial') }; },
    },
    html: {
      enc: function (s, o) { return { ok: true, text: DK.encode.htmlEncode(s, { nonAscii: o.nonAscii }) }; },
      dec: function (s) { return { ok: true, text: DK.encode.htmlDecode(s) }; },
    },
    hex: {
      enc: function (s, o) { return { ok: true, text: DK.encode.hexEncode(s, o.spaced ? ' ' : '') }; },
      dec: function (s) { return DK.encode.hexDecode(s); },
    },
  };

  tool({
    id: 'encode', group: 'web',
    render: function (el, ctx) {
      const saved = U.store.tool('encode');
      let mode = ctx.mode || saved.mode || 'base64';
      el.innerHTML = head('encode') +
        '<div class="toolbar">' + seg('emode', [['base64', 'Base64'], ['url', t('url_encoding')], ['html', t('html_entities')], ['hex', 'Hex'], ['inspect', t('url_inspector')]], mode) +
          '<span class="grow"></span><span id="eOpts"></span></div>' +
        '<div id="eCodec" class="split">' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('plain_text')) + '</span><span class="grow"></span><span class="muted small" id="eCount"></span>' + U.copyBtn('data-copy-from="#ePlain"') + '</div>' +
            '<textarea id="ePlain" class="code" spellcheck="false" placeholder="' + esc(t('type_or_paste')) + '"></textarea></section>' +
          '<section class="pane"><div class="pane-head"><span id="eEncLabel">' + esc(t('encoded')) + '</span><span class="grow"></span>' + U.copyBtn('data-copy-from="#eEnc"') + '</div>' +
            '<textarea id="eEnc" class="code" spellcheck="false" dir="ltr"></textarea><div id="eNote" class="status" hidden></div></section>' +
        '</div>' +
        '<div id="eInspect" hidden><section class="pane"><input id="eUrl" class="input code" spellcheck="false" dir="ltr" placeholder="https://api.example.com/v1/search?q=caf%C3%A9&page=2#results"></section>' +
          '<div id="eUrlOut"></div></div>';

      const plain = $('#ePlain', el), encd = $('#eEnc', el), note = $('#eNote', el);
      const opts = Object.assign({ urlsafe: false, full: false, plus: false, nonAscii: false, spaced: false }, saved.opts || {});

      function optsHtml() {
        if (mode === 'base64') return toggle('oUrlsafe', t('urlsafe'), opts.urlsafe);
        if (mode === 'url') return toggle('oFull', t('full_url'), opts.full) + toggle('oPlus', t('plus_spaces'), opts.plus);
        if (mode === 'html') return toggle('oNonAscii', t('non_ascii'), opts.nonAscii);
        if (mode === 'hex') return toggle('oSpaced', t('spaced'), opts.spaced);
        return '';
      }

      function persist() { U.store.setTool('encode', { mode: mode, opts: opts, plain: plain.value.length < 50000 ? plain.value : '', url: $('#eUrl', el).value }); }

      function count() { $('#eCount', el).textContent = plain.value ? U.fmtBytes(DK.encode.byteLength(plain.value)) : ''; }

      function fromPlain() {
        count();
        if (mode === 'inspect') return;
        const r = CODECS[mode].enc(plain.value, opts);
        encd.value = r.text;
        note.hidden = true;
        persist();
      }
      function fromEncoded() {
        if (mode === 'inspect') return;
        const r = CODECS[mode].dec(encd.value, opts);
        if (!r.ok) { note.hidden = false; note.className = 'status bad'; note.innerHTML = U.icon('x') + '<span>' + esc(t('enc_err_' + r.code)) + '</span>'; return; }
        plain.value = r.text;
        count();
        if (r.note) { note.hidden = false; note.className = 'status warn'; note.textContent = r.note; } else note.hidden = true;
        persist();
      }

      function inspect() {
        persist();
        const v = $('#eUrl', el).value.trim();
        const box = $('#eUrlOut', el);
        if (!v) { box.innerHTML = ''; return; }
        const u = DK.encode.inspectUrl(v);
        if (!u.ok) { box.innerHTML = '<div class="status bad">' + U.icon('x') + '<span>' + esc(t('enc_err_url_invalid')) + '</span></div>'; return; }
        const row = function (k, val) { return val ? '<tr><th>' + esc(t(k)) + '</th><td><code>' + esc(val) + '</code>' + U.copyBtn('data-copy="' + esc(val) + '"', ' ') + '</td></tr>' : ''; };
        box.innerHTML = '<div class="split"><section class="pane"><div class="pane-head"><span>' + esc(t('parts')) + '</span></div><table class="kv" dir="ltr">' +
          row('u_protocol', u.protocol) + row('u_user', u.username) + row('u_password', u.password) + row('u_host', u.host) + row('u_port', u.port) +
          row('u_path', u.path) + row('u_hash', u.hash) + row('u_origin', u.origin) + '</table></section>' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('query_params', { n: u.params.length })) + '</span></div>' +
          (u.params.length ? '<table class="kv" dir="ltr">' + u.params.map(function (p) { return '<tr><th><code>' + esc(p[0]) + '</code></th><td><code>' + esc(p[1]) + '</code></td></tr>'; }).join('') + '</table>' : '<p class="muted">' + esc(t('no_params')) + '</p>') +
          '</section></div>';
      }

      function setMode(m) {
        mode = m;
        $('#eOpts', el).innerHTML = optsHtml();
        $('#eCodec', el).hidden = m === 'inspect';
        $('#eInspect', el).hidden = m !== 'inspect';
        $('#eEncLabel', el).textContent = m === 'base64' ? 'Base64' : m === 'url' ? t('url_encoded') : m === 'html' ? 'HTML' : m === 'hex' ? 'Hex' : t('encoded');
        $$('#eOpts input', el).forEach(function (cb) {
          cb.addEventListener('change', function () {
            const key = { oUrlsafe: 'urlsafe', oFull: 'full', oPlus: 'plus', oNonAscii: 'nonAscii', oSpaced: 'spaced' }[cb.id];
            opts[key] = cb.checked;
            fromPlain();
          });
        });
        if (m === 'inspect') inspect(); else fromPlain();
      }

      plain.value = saved.plain || '';
      $('#eUrl', el).value = saved.url || '';
      plain.addEventListener('input', fromPlain);
      encd.addEventListener('input', U.debounce(fromEncoded, 80));
      $('#eUrl', el).addEventListener('input', U.debounce(inspect, 120));
      onSeg(el, 'emode', setMode);
      setMode(mode);
      if (ctx.prefill != null) {
        if (mode === 'inspect') { $('#eUrl', el).value = ctx.prefill.trim(); inspect(); }
        else { encd.value = ctx.prefill.trim(); fromEncoded(); }
      }
    },
  });

  // =====================================================================
  // Timestamps
  // =====================================================================
  const DEFAULT_ZONES = ['UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo'];

  tool({
    id: 'time', group: 'time',
    render: function (el, ctx) {
      const saved = U.store.tool('time');
      const zones = saved.zones || DEFAULT_ZONES.slice();
      el.innerHTML = head('time') +
        '<div class="clock" id="tClock"><div><span class="muted small">' + esc(t('now_unix')) + '</span><b id="tNowS" dir="ltr"></b></div>' +
          '<div><span class="muted small">' + esc(t('now_ms')) + '</span><b id="tNowMs" dir="ltr"></b></div>' +
          '<div><span class="muted small">' + esc(t('local_zone')) + '</span><b>' + esc(DK.time.localZone()) + '</b></div></div>' +
        '<section class="pane"><div class="row"><input id="tIn" class="input code big" spellcheck="false" dir="ltr" placeholder="1700000000 · 2026-12-15T10:00:00Z · now">' +
          '<button type="button" class="btn" id="tNow">' + esc(t('now')) + '</button></div><div id="tRead" class="muted small"></div></section>' +
        '<div id="tOut" class="grid-cards"></div>' +
        '<section class="pane"><div class="pane-head"><span>' + esc(t('time_zones')) + '</span><span class="grow"></span>' +
          '<input id="tZoneIn" class="input sm" list="tZoneList" dir="ltr" placeholder="' + esc(t('add_zone')) + '"><datalist id="tZoneList"></datalist></div>' +
          '<table class="kv" id="tZones" dir="ltr"></table></section>';

      const inp = $('#tIn', el);
      inp.value = ctx.prefill != null ? ctx.prefill.trim() : (saved.input || 'now');
      try {
        if (Intl.supportedValuesOf) $('#tZoneList', el).innerHTML = Intl.supportedValuesOf('timeZone').map(function (z) { return '<option value="' + esc(z) + '">'; }).join('');
      } catch (e) { /* older browsers: free typing still works */ }

      function tick() {
        const n = Date.now();
        $('#tNowS', el).textContent = Math.floor(n / 1000);
        $('#tNowMs', el).textContent = n;
      }

      function card(label, value) {
        return '<div class="card mini"><span class="muted small">' + esc(label) + '</span><code dir="ltr">' + esc(value) + '</code>' + U.copyBtn('data-copy="' + esc(value) + '"', ' ') + '</div>';
      }

      function update() {
        U.store.setTool('time', { input: inp.value, zones: zones });
        const r = DK.time.parse(inp.value, Date.now());
        const out = $('#tOut', el);
        if (!r.ok) {
          $('#tRead', el).textContent = inp.value.trim() ? t('time_err_' + r.code) : '';
          out.innerHTML = ''; $('#tZones', el).innerHTML = '';
          return;
        }
        $('#tRead', el).textContent = t('read_as_' + r.unit);
        const f = DK.time.formats(r.ms, Date.now(), lang());
        out.innerHTML = card(t('unix_s'), f.unixS) + card(t('unix_ms'), f.unixMs) + card('ISO 8601 (UTC)', f.iso) + card(t('iso_local'), f.isoLocal) +
          card(t('local_time'), f.local) + card('RFC 2822', f.rfc2822) + card(t('relative'), f.relative) +
          card(t('day_week'), t('day_n', { n: f.dayOfYear }) + ' · ' + f.week);
        $('#tZones', el).innerHTML = zones.map(function (z, i) {
          const v = DK.time.inZone(r.ms, z);
          return '<tr><th>' + esc(z) + '</th><td><code>' + esc(v.text) + '</code> <span class="muted">' + esc(v.offset) + '</span></td>' +
            '<td><button type="button" class="btn ghost sm icon" data-rm="' + i + '" aria-label="' + esc(t('remove')) + '">' + U.icon('x') + '</button></td></tr>';
        }).join('');
      }

      $('#tZones', el).addEventListener('click', function (e) {
        const b = e.target.closest('[data-rm]');
        if (!b) return;
        zones.splice(Number(b.dataset.rm), 1);
        update();
      });
      $('#tZoneIn', el).addEventListener('change', function () {
        const z = this.value.trim();
        if (z && DK.time.isValidZone(z) && zones.indexOf(z) < 0) { zones.push(z); update(); this.value = ''; }
        else if (z) U.toast(t('bad_zone'));
      });
      inp.addEventListener('input', U.debounce(update, 120));
      $('#tNow', el).onclick = function () { inp.value = String(Date.now()); update(); };
      tick(); update();
      const timer = setInterval(function () { tick(); if (/^now$/i.test(inp.value.trim())) update(); }, 1000);
      return function () { clearInterval(timer); };
    },
  });

  // =====================================================================
  // Cron
  // =====================================================================
  tool({
    id: 'cron', group: 'time',
    render: function (el, ctx) {
      const saved = U.store.tool('cron');
      el.innerHTML = head('cron') +
        '<section class="pane"><input id="cIn" class="input code big center" spellcheck="false" dir="ltr" placeholder="*/15 9-17 * * 1-5">' +
          '<div class="cron-labels" dir="ltr">' + ['minute', 'hour', 'dom', 'month', 'dow'].map(function (f) { return '<span>' + esc(t('f_' + f)) + '</span>'; }).join('') + '</div>' +
          '<div class="chips" dir="ltr">' + DK.cron.EXAMPLES.concat(['@daily', '@hourly']).map(function (x) { return '<button type="button" class="chip" data-ex="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div></section>' +
        '<div class="say" id="cSay"></div>' +
        '<div class="split">' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('next_runs')) + '</span><span class="grow"></span>' + toggle('cUtc', 'UTC', saved.utc) + '</div><ol id="cNext" class="runs" dir="ltr"></ol></section>' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('fields')) + '</span></div><table class="kv" id="cFields"></table></section>' +
        '</div>';
      const inp = $('#cIn', el);
      inp.value = ctx.prefill != null ? ctx.prefill.trim() : (saved.expr || '*/15 9-17 * * 1-5');

      function update() {
        U.store.setTool('cron', { expr: inp.value, utc: $('#cUtc', el).checked });
        const c = DK.cron.parse(inp.value);
        const say = $('#cSay', el);
        if (!c.ok) {
          say.className = 'say bad';
          const p = c.params || {};
          say.textContent = t('cron_err_' + c.code, { n: p.n, field: p.field ? t('f_' + p.field) : '', token: p.token, value: p.value, min: p.min, max: p.max });
          $('#cNext', el).innerHTML = ''; $('#cFields', el).innerHTML = '';
          return;
        }
        say.className = 'say';
        say.textContent = DK.cron.describe(c, lang()) + '.';
        const utc = $('#cUtc', el).checked;
        $('#cNext', el).innerHTML = DK.cron.next(c, Date.now(), 8, { utc: utc }).map(function (ms) {
          const v = utc ? DK.time.inZone(ms, 'UTC') : DK.time.inZone(ms);
          const wd = new Intl.DateTimeFormat(lang(), { weekday: 'short', timeZone: utc ? 'UTC' : undefined }).format(new Date(ms));
          return '<li><code>' + esc(v.text.slice(0, 16)) + '</code> <span class="muted">' + esc(wd) + ' · ' + esc(relTime(ms)) + '</span></li>';
        }).join('') || '<li class="muted">' + esc(t('never_runs')) + '</li>';
        $('#cFields', el).innerHTML = ['minute', 'hour', 'dom', 'month', 'dow'].map(function (f) {
          const fld = c.fields[f];
          const vals = Array.from(fld.values).sort(function (a, b) { return a - b; });
          return '<tr><th>' + esc(t('f_' + f)) + ' <code class="muted">' + esc(fld.text) + '</code></th><td dir="ltr"><code>' + (fld.star ? '*' : esc(vals.join(', '))) + '</code></td></tr>';
        }).join('');
      }
      inp.addEventListener('input', U.debounce(update, 100));
      $('#cUtc', el).addEventListener('change', update);
      $$('[data-ex]', el).forEach(function (b) { b.onclick = function () { inp.value = b.dataset.ex; update(); }; });
      update();
    },
  });

  // =====================================================================
  // Hashes
  // =====================================================================
  tool({
    id: 'hash', group: 'gen',
    render: function (el, ctx) {
      const saved = U.store.tool('hash');
      el.innerHTML = head('hash') +
        '<div class="split">' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('input')) + '</span><span class="grow"></span><span class="muted small" id="hSize"></span></div>' +
            '<textarea id="hIn" class="code" spellcheck="false" placeholder="' + esc(t('type_or_paste')) + '"></textarea>' +
            '<div class="row"><input id="hKey" class="input code" type="password" autocomplete="off" placeholder="' + esc(t('hmac_key')) + '">' + toggle('hUpper', t('uppercase'), saved.upper) + '</div></section>' +
          '<section class="pane"><div class="pane-head"><span id="hTitle">' + esc(t('digests')) + '</span></div><table class="kv hashes" id="hOut" dir="ltr"></table>' +
            '<input id="hCmp" class="input code" spellcheck="false" dir="ltr" placeholder="' + esc(t('compare_hash')) + '"><div id="hCmpRes" class="small"></div></section>' +
        '</div>';
      const inp = $('#hIn', el);
      inp.value = ctx.prefill != null ? ctx.prefill : (saved.text || '');
      let seq = 0;
      function update() {
        U.store.setTool('hash', { text: inp.value.length < 50000 ? inp.value : '', upper: $('#hUpper', el).checked });
        $('#hSize', el).textContent = U.fmtBytes(DK.encode.byteLength(inp.value));
        const key = $('#hKey', el).value;
        const my = ++seq;
        const job = key
          ? Promise.all(DK.hash.SHA.map(function (a) { return DK.hash.hmac(a, key, inp.value); })).then(function (list) {
              const o = {};
              DK.hash.SHA.forEach(function (a, i) { o['HMAC-' + a] = list[i]; });
              return o;
            })
          : DK.hash.all(inp.value);
        $('#hTitle', el).textContent = key ? 'HMAC' : t('digests');
        job.then(function (res) {
          if (my !== seq) return;
          const up = $('#hUpper', el).checked;
          const cmp = $('#hCmp', el).value.trim().toLowerCase().replace(/\s+/g, '');
          let hit = null;
          $('#hOut', el).innerHTML = Object.keys(res).map(function (k) {
            const v = up ? res[k].toUpperCase() : res[k];
            const match = cmp && res[k] === cmp;
            if (match) hit = k;
            return '<tr class="' + (match ? 'hit' : '') + '"><th>' + esc(k) + '</th><td><code>' + esc(v) + '</code></td><td>' + U.copyBtn('data-copy="' + esc(v) + '"', ' ') + '</td></tr>';
          }).join('');
          $('#hCmpRes', el).innerHTML = !cmp ? '' : hit ? badge('good', U.icon('check') + esc(t('hash_match', { algo: hit }))) : badge('bad', U.icon('x') + esc(t('hash_nomatch')));
        });
      }
      const later = U.debounce(update, 120);
      inp.addEventListener('input', later);
      $('#hKey', el).addEventListener('input', later);
      $('#hCmp', el).addEventListener('input', later);
      $('#hUpper', el).addEventListener('change', update);
      update();
    },
  });

  // =====================================================================
  // Generators: UUIDs, passwords, tokens
  // =====================================================================
  tool({
    id: 'generate', group: 'gen',
    render: function (el, ctx) {
      const saved = U.store.tool('generate');
      const pw = Object.assign({ len: 20, lower: true, upper: true, digits: true, symbols: true, noAmbiguous: false }, saved.pw || {});
      el.innerHTML = head('generate') +
        '<div class="split">' +
          '<section class="pane"><div class="pane-head"><span>UUID</span><span class="grow"></span>' + seg('uver', [['v4', 'v4'], ['v7', 'v7']], saved.ver || 'v4') + '</div>' +
            '<div class="row"><label class="small">' + esc(t('how_many')) + ' <input id="gCount" type="number" min="1" max="500" value="' + (saved.count || 5) + '" class="input sm num"></label>' +
              toggle('gUpper', t('uppercase'), saved.upper) + toggle('gNoDash', t('no_hyphens'), saved.nodash) +
              '<span class="grow"></span><button type="button" class="btn" id="gNew">' + U.icon('refresh') + esc(t('generate')) + '</button></div>' +
            '<pre id="gOut" class="code out small" dir="ltr"></pre>' +
            '<div class="row">' + U.copyBtn('data-copy-from="#gOut"', t('copy_all')) + '</div>' +
            '<p class="muted small">' + esc(t('uuid_versions')) + '</p></section>' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('password')) + '</span><span class="grow"></span><span id="pStrength"></span></div>' +
            '<div class="pw" dir="ltr"><code id="pOut"></code><button type="button" class="btn ghost sm icon" id="pNew" aria-label="' + esc(t('generate')) + '">' + U.icon('refresh') + '</button>' + U.copyBtn('data-copy-from="#pOut"', ' ') + '</div>' +
            '<label class="range"><span>' + esc(t('length')) + ' <b id="pLenV">' + pw.len + '</b></span><input type="range" id="pLen" min="6" max="128" value="' + pw.len + '"></label>' +
            '<div class="row wrap">' + toggle('pLower', 'a-z', pw.lower) + toggle('pUpper', 'A-Z', pw.upper) + toggle('pDigits', '0-9', pw.digits) + toggle('pSymbols', '!@#$', pw.symbols) + toggle('pAmb', t('no_ambiguous'), pw.noAmbiguous) + '</div>' +
            '<div class="pane-head"><span>' + esc(t('hex_token')) + '</span></div><div class="pw" dir="ltr"><code id="tokOut"></code>' + U.copyBtn('data-copy-from="#tokOut"', ' ') + '</div></section>' +
        '</div>' +
        '<section class="pane"><div class="pane-head"><span>' + esc(t('uuid_inspector')) + '</span></div><input id="gInspect" class="input code" spellcheck="false" dir="ltr" placeholder="018f3c2e-7b1a-7c3d-9e4f-1a2b3c4d5e6f"><div id="gInfo"></div></section>';

      let ver = saved.ver || 'v4';
      function gen() {
        const n = Math.max(1, Math.min(500, Number($('#gCount', el).value) || 1));
        const up = $('#gUpper', el).checked, nd = $('#gNoDash', el).checked;
        const list = [];
        for (let i = 0; i < n; i++) {
          let u = ver === 'v7' ? DK.hash.uuidv7() : DK.hash.uuidv4();
          if (nd) u = u.replace(/-/g, '');
          list.push(up ? u.toUpperCase() : u);
        }
        $('#gOut', el).textContent = list.join('\n');
        U.store.setTool('generate', Object.assign(U.store.tool('generate'), { ver: ver, count: n, upper: up, nodash: nd }));
      }
      function genPw() {
        pw.len = Number($('#pLen', el).value);
        pw.lower = $('#pLower', el).checked; pw.upper = $('#pUpper', el).checked; pw.digits = $('#pDigits', el).checked; pw.symbols = $('#pSymbols', el).checked; pw.noAmbiguous = $('#pAmb', el).checked;
        if (!pw.lower && !pw.upper && !pw.digits && !pw.symbols) { pw.lower = true; $('#pLower', el).checked = true; }
        $('#pLenV', el).textContent = pw.len;
        $('#pOut', el).textContent = DK.hash.password(pw.len, pw);
        const bits = DK.hash.entropyBits(pw.len, pw);
        const level = bits < 50 ? ['bad', 'weak'] : bits < 80 ? ['warn', 'fair'] : bits < 120 ? ['good', 'strong'] : ['good', 'very_strong'];
        $('#pStrength', el).innerHTML = badge(level[0], esc(t('strength_' + level[1])) + ' · ' + bits + ' bits');
        $('#tokOut', el).textContent = DK.hash.hexToken(32);
        U.store.setTool('generate', Object.assign(U.store.tool('generate'), { pw: pw }));
      }
      function inspect() {
        const v = $('#gInspect', el).value.trim();
        const box = $('#gInfo', el);
        if (!v) { box.innerHTML = ''; return; }
        const r = DK.hash.inspectUuid(v);
        if (!r.ok) { box.innerHTML = '<div class="status bad">' + U.icon('x') + '<span>' + esc(t('uuid_invalid')) + '</span></div>'; return; }
        const rows = [[t('canonical'), r.uuid], [t('version'), r.special ? t('uuid_' + r.special) : 'v' + r.version]];
        if (r.variant) rows.push([t('variant'), t('variant_' + r.variant)]);
        if (r.ms != null) rows.push([t('created'), DK.time.inZone(r.ms, 'UTC').text + ' UTC · ' + relTime(r.ms)]);
        if (r.node) rows.push([t('node'), r.node]);
        box.innerHTML = '<table class="kv">' + rows.map(function (x) { return '<tr><th>' + esc(x[0]) + '</th><td><code dir="ltr">' + esc(x[1]) + '</code></td></tr>'; }).join('') + '</table>';
      }
      onSeg(el, 'uver', function (v) { ver = v; gen(); });
      $('#gNew', el).onclick = gen;
      ['#gCount', '#gUpper', '#gNoDash'].forEach(function (s) { $(s, el).addEventListener('change', gen); });
      $('#pNew', el).onclick = genPw;
      $('#pLen', el).addEventListener('input', genPw);
      ['#pLower', '#pUpper', '#pDigits', '#pSymbols', '#pAmb'].forEach(function (s) { $(s, el).addEventListener('change', genPw); });
      $('#gInspect', el).addEventListener('input', U.debounce(inspect, 100));
      if (ctx.prefill != null) $('#gInspect', el).value = ctx.prefill.trim();
      gen(); genPw(); inspect();
    },
  });

  // =====================================================================
  // Colours
  // =====================================================================
  tool({
    id: 'color', group: 'design',
    render: function (el, ctx) {
      const saved = U.store.tool('color');
      el.innerHTML = head('color') +
        '<div class="split">' +
          '<section class="pane"><div class="row"><input type="color" id="kPick" class="picker" aria-label="' + esc(t('pick_color')) + '"><input id="kIn" class="input code big" spellcheck="false" dir="ltr" placeholder="#4338ca · rgb(67 56 202) · rebeccapurple"></div>' +
            '<div class="swatch" id="kSwatch"><span id="kSwatchText"></span></div><table class="kv" id="kFormats" dir="ltr"></table></section>' +
          '<section class="pane"><div class="pane-head"><span>' + esc(t('contrast')) + '</span><span class="grow"></span><span id="kRatio"></span></div>' +
            '<div class="row"><label class="small">' + esc(t('text_color')) + ' <input id="kFg" class="input code sm" dir="ltr"></label><label class="small">' + esc(t('background')) + ' <input id="kBg" class="input code sm" dir="ltr"></label>' +
              '<button type="button" class="btn ghost sm icon" id="kSwap" aria-label="' + esc(t('swap')) + '">' + U.icon('swap') + '</button></div>' +
            '<div class="preview" id="kPreview"><b>' + esc(t('contrast_big')) + '</b><span>' + esc(t('contrast_small')) + '</span></div><div id="kWcag" class="row wrap"></div></section>' +
        '</div>' +
        '<section class="pane"><div class="pane-head"><span>' + esc(t('scale')) + '</span><span class="muted small">' + esc(t('click_copy')) + '</span></div><div class="scale" id="kScale"></div></section>';

      const inp = $('#kIn', el);
      inp.value = ctx.prefill != null ? ctx.prefill.trim() : (saved.color || '#4338ca');
      $('#kFg', el).value = saved.fg || '#ffffff';
      $('#kBg', el).value = saved.bg || inp.value;

      function contrast() {
        const fg = DK.color.parse($('#kFg', el).value), bg = DK.color.parse($('#kBg', el).value);
        const pv = $('#kPreview', el);
        if (!fg || !bg) { $('#kRatio', el).innerHTML = badge('warn', esc(t('bad_color'))); return; }
        pv.style.color = DK.color.toHex(fg);
        pv.style.background = DK.color.toHex(bg);
        const c = DK.color.contrast(fg, bg);
        $('#kRatio', el).innerHTML = badge(c.aa ? 'good' : c.aaLarge ? 'warn' : 'bad', c.ratio.toFixed(2) + ' : 1');
        const b = function (ok, label) { return badge(ok ? 'good' : 'bad', (ok ? U.icon('check') : U.icon('x')) + esc(label)); };
        $('#kWcag', el).innerHTML = b(c.aa, 'AA') + b(c.aaLarge, 'AA ' + t('large')) + b(c.aaa, 'AAA') + b(c.aaaLarge, 'AAA ' + t('large'));
        U.store.setTool('color', { color: inp.value, fg: $('#kFg', el).value, bg: $('#kBg', el).value });
      }

      function update(fromPicker) {
        const c = DK.color.parse(inp.value);
        if (!c) { $('#kFormats', el).innerHTML = '<tr><td class="muted">' + esc(t('bad_color')) + '</td></tr>'; return; }
        const hex = DK.color.toHex(c);
        if (!fromPicker) $('#kPick', el).value = hex.slice(0, 7);
        const sw = $('#kSwatch', el);
        sw.style.background = hex;
        sw.style.color = DK.color.bestText(c);
        $('#kSwatchText', el).textContent = (c.name ? c.name + ' · ' : '') + hex;
        const rows = [['HEX', hex], ['RGB', DK.color.toRgb(c)], ['HSL', DK.color.toHsl(c)], ['OKLCH', DK.color.toOklch(c)]];
        $('#kFormats', el).innerHTML = rows.map(function (r) { return '<tr><th>' + r[0] + '</th><td><code>' + esc(r[1]) + '</code></td><td>' + U.copyBtn('data-copy="' + esc(r[1]) + '"', ' ') + '</td></tr>'; }).join('');
        $('#kScale', el).innerHTML = DK.color.scale(c).map(function (s) {
          const col = DK.color.parse(s.hex);
          return '<button type="button" class="sw" data-copy="' + s.hex + '" style="background:' + s.hex + ';color:' + DK.color.bestText(col) + '"><b>' + s.step + '</b><span>' + s.hex + '</span></button>';
        }).join('');
        $('#kBg', el).value = hex;
        contrast();
      }

      inp.addEventListener('input', U.debounce(function () { update(false); }, 80));
      $('#kPick', el).addEventListener('input', function () { inp.value = this.value; update(true); });
      $('#kFg', el).addEventListener('input', U.debounce(contrast, 80));
      $('#kBg', el).addEventListener('input', U.debounce(contrast, 80));
      $('#kSwap', el).onclick = function () { const a = $('#kFg', el).value; $('#kFg', el).value = $('#kBg', el).value; $('#kBg', el).value = a; contrast(); };
      update(false);
      $('#kBg', el).value = saved.bg || $('#kBg', el).value;
      contrast();
    },
  });

  // =====================================================================
  // Number bases
  // =====================================================================
  tool({
    id: 'numbase', group: 'text',
    render: function (el, ctx) {
      const saved = U.store.tool('numbase');
      el.innerHTML = head('numbase') +
        '<section class="pane"><div class="row"><input id="nIn" class="input code big" spellcheck="false" dir="ltr" placeholder="255 · 0xff · 0b1111_1111 · 0o377">' +
          seg('nbase', [['auto', t('auto')], ['2', 'BIN'], ['8', 'OCT'], ['10', 'DEC'], ['16', 'HEX']], saved.base || 'auto') + '</div><div id="nErr" class="status bad" hidden></div></section>' +
        '<div id="nOut" class="grid-cards"></div>' +
        '<section class="pane" id="nTwosBox"><div class="pane-head"><span>' + esc(t('twos')) + '</span></div><table class="kv" id="nTwos" dir="ltr"></table></section>';
      const inp = $('#nIn', el);
      let base = saved.base || 'auto';
      inp.value = ctx.prefill != null ? ctx.prefill.trim() : (saved.value || '255');
      function card(label, value, prefix) {
        return '<div class="card mini"><span class="muted small">' + esc(label) + '</span><code dir="ltr">' + esc((prefix || '') + value) + '</code>' + U.copyBtn('data-copy="' + esc(value) + '"', ' ') + '</div>';
      }
      function update() {
        U.store.setTool('numbase', { value: inp.value, base: base });
        const r = DK.numbase.parse(inp.value, base === 'auto' ? undefined : Number(base));
        const err = $('#nErr', el);
        if (!r.ok) {
          err.hidden = !inp.value.trim();
          err.innerHTML = U.icon('x') + '<span>' + esc(t('num_err_' + r.code, r.params || {})) + '</span>';
          $('#nOut', el).innerHTML = ''; $('#nTwos', el).innerHTML = '';
          return;
        }
        err.hidden = true;
        const c = DK.numbase.convert(r.value);
        $('#nOut', el).innerHTML = card(t('decimal'), c.dec) + card(t('hexadecimal'), c.hex, '0x') + card(t('octal'), c.oct, '0o') +
          card(t('binary'), c.binGrouped) + card(t('bit_length'), String(c.bits)) + (c.char && c.char.trim() ? card(t('character'), c.char) : '');
        $('#nTwos', el).innerHTML = [8, 16, 32, 64].map(function (b) {
          return '<tr><th>' + b + '-bit</th><td><code>' + (c.twos[b] ? '0x' + esc(c.twos[b]) : '<span class="muted">' + esc(t('does_not_fit')) + '</span>') + '</code></td></tr>';
        }).join('');
      }
      inp.addEventListener('input', U.debounce(update, 80));
      onSeg(el, 'nbase', function (v) { base = v; update(); });
      update();
    },
  });

  // =====================================================================
  // Text case
  // =====================================================================
  tool({
    id: 'case', group: 'text',
    render: function (el, ctx) {
      const saved = U.store.tool('case');
      el.innerHTML = head('case') +
        '<section class="pane"><textarea id="xIn" class="code short" spellcheck="false" placeholder="user profile URL · getUserID · MAX_RETRY_COUNT"></textarea>' +
          '<div class="row wrap"><span id="xCount" class="muted small"></span><span class="grow"></span>' +
          ['sort', 'unique', 'reverse', 'trim', 'noblank'].map(function (op) { return '<button type="button" class="btn ghost sm" data-op="' + op + '">' + esc(t('op_' + op)) + '</button>'; }).join('') +
          '</div></section>' +
        '<div id="xOut" class="grid-cards" dir="ltr"></div>';
      const inp = $('#xIn', el);
      inp.value = ctx.prefill != null ? ctx.prefill : (saved.text || 'user profile URL');
      const LABELS = { camel: 'camelCase', pascal: 'PascalCase', snake: 'snake_case', constant: 'CONSTANT_CASE', kebab: 'kebab-case', train: 'Train-Case', dot: 'dot.case', path: 'path/case', title: 'Title Case', sentence: 'Sentence case', lower: 'lower case', upper: 'UPPER CASE', slug: 'slug' };
      function update() {
        U.store.setTool('case', { text: inp.value.length < 20000 ? inp.value : '' });
        const c = DK.textcase.count(inp.value);
        $('#xCount', el).textContent = t('text_counts', c);
        const single = inp.value.split('\n')[0];
        const all = DK.textcase.all(single);
        $('#xOut', el).innerHTML = Object.keys(LABELS).map(function (k) {
          return '<div class="card mini"><span class="muted small">' + LABELS[k] + '</span><code>' + esc(all[k]) + '</code>' + U.copyBtn('data-copy="' + esc(all[k]) + '"', ' ') + '</div>';
        }).join('');
      }
      inp.addEventListener('input', U.debounce(update, 60));
      $$('[data-op]', el).forEach(function (b) { b.onclick = function () { inp.value = DK.textcase.transformLines(inp.value, b.dataset.op); update(); }; });
      update();
    },
  });

  DK.tools = tools;
  DK.GROUPS = ['data', 'web', 'time', 'gen', 'text', 'design'];
})(typeof self !== 'undefined' ? self : this);
