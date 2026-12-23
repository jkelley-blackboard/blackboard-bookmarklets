/**
 * Bulk Unenroll
 *
 * Description: Finds a user, lists every course enrollment grouped by term, and disables or
 *   deletes the ones the administrator selects. Disable is the default: it keeps grades and can
 *   be undone from the panel. Delete is permanent and needs a typed confirmation. Each row shows
 *   its result, and the changes can be downloaded as a CSV file. Based on an idea by Nate Lison,
 *   shared with the Blackboard community.
 * Usage: Sign in to Blackboard LMS as an administrator, open any page, activate the bookmarklet
 *   and search for a user by username or last name.
 * APIs/Pages: GET    /learn/api/public/v1/users?userName= and ?name.family= (user search)
 *             GET    /learn/api/public/v1/users/{userId}/courses?expand=course (enrollments)
 *             GET    /learn/api/public/v1/terms, /learn/api/public/v1/dataSources (labels)
 *             GET    /learn/api/v1/utilities/xsrfToken (non-public; token required for writes)
 *             PATCH  /learn/api/public/v1/courses/{courseId}/users/{userId} (disable, undo)
 *             DELETE /learn/api/public/v1/courses/{courseId}/users/{userId} (delete)
 * Author: Jeff Kelley / Blackboard Solutions Engineering, from an idea by Nate Lison
 */
(async function () {
  'use strict';

  // ── Helpers ───────────────────────────────────────────────────────────────
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Ultra publishes its MUI theme as --palette-* custom properties on the top page's :root.
  // Read the resolved values from there and fall back to Ultra's default theme when a token
  // is missing.
  const getUltraTheme = doc => {
    let cs = null;
    try { cs = window.top.getComputedStyle(window.top.document.documentElement); } catch (e) { /* cross-origin top */ }
    cs = cs || doc.defaultView.getComputedStyle(doc.documentElement);
    const tok = (name, fallback) => {
      const v = cs.getPropertyValue(`--${name}`).trim();
      return v && !/[;{}<>]/.test(v) ? v : fallback;
    };
    return {
      text: tok('palette-text-primary', '#262626'),
      muted: tok('palette-text-secondary', '#666666'),
      bg: tok('palette-background-default', '#ffffff'),
      paper: tok('palette-background-paper', '#f8f8f8'),
      divider: tok('palette-divider', 'rgba(0,0,0,.12)'),
      primary: tok('palette-primary-main', '#262626'),
      primaryHover: tok('palette-primary-light', '#404040'),
      onPrimary: tok('palette-primary-contrastText', '#ffffff'),
      link: tok('palette-link-active', '#2073a1'),
      linkHover: tok('palette-link-hover', '#004270'),
      focus: tok('palette-focus-main', '#006dc7'),
      success: tok('palette-success-main', '#007d2c'),
      warning: tok('palette-warning-dark', 'rgb(142,125,0)'),
      error: tok('palette-error-main', '#c23e37'),
      shadow: tok('shadows-8', '0 5px 5px -3px rgba(0,0,0,.2),0 8px 10px 1px rgba(0,0,0,.14),0 3px 14px 2px rgba(0,0,0,.12)')
    };
  };

  const ensurePanel = (doc, options = {}) => {
    const panelId = options.id || 'cmpPanel';
    let panel = doc.getElementById(panelId);
    if (panel) {
      const top = panel.querySelector('#pageContextTop');
      const summary = panel.querySelector('#summary');
      if (top) top.innerHTML = '';
      if (summary) summary.textContent = '';
      return panel;
    }
    panel = doc.createElement('div');
    panel.id = panelId;
    // Theme tokens become --bbp-* properties on the panel, so tool markup can use var(--bbp-muted) etc.
    const vars = Object.entries(getUltraTheme(doc)).map(([k, v]) => `--bbp-${k}:${v}`).join(';');
    panel.style.cssText = `${vars};position:fixed;top:20px;left:20px;z-index:2147483647;background:var(--bbp-bg);color:var(--bbp-text);border:1px solid var(--bbp-divider);border-radius:8px;padding:16px;min-width:380px;max-width:min(960px,94vw);max-height:72vh;overflow:auto;box-shadow:var(--bbp-shadow);font:14px/1.43 'Open Sans',sans-serif;text-align:left`;
    const title = options.title || 'Bookmarklet Panel';
    panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px"><span style="font-weight:600;font-size:16px">${esc(title)}</span><button id="${panelId}-close" class="cmp-close" aria-label="Close">✕</button></div><div id="pageContextTop" style="border:1px solid var(--bbp-divider);background:var(--bbp-paper);padding:8px 12px;border-radius:4px;margin:8px 0;max-height:120px;overflow:auto;font-size:13px"></div><div id="buttonRowPrimary" style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"></div><div id="summary" style="margin-top:8px;font-weight:600"></div>`;
    const p = `#${panelId}`;
    const style = doc.createElement('style');
    style.textContent = [
      `${p},${p} *{box-sizing:border-box}`,
      `${p} button{font:inherit}`,
      `${p} button.cmp-btn{margin:0;padding:6px 12px;font-weight:600;line-height:1.43;border-radius:4px;border:1px solid var(--bbp-primary);background:var(--bbp-primary);color:var(--bbp-onPrimary);cursor:pointer}`,
      `${p} button.cmp-btn:hover:not(:disabled){background:var(--bbp-primaryHover)}`,
      `${p} button.cmp-btn-outline{background:transparent;color:var(--bbp-primary)}`,
      `${p} button.cmp-btn-outline:hover:not(:disabled){background:var(--bbp-paper)}`,
      `${p} button.cmp-btn-sm{padding:2px 8px;font-size:12px}`,
      `${p} button:disabled{opacity:.5;cursor:default}`,
      `${p} :focus-visible{outline:2px solid var(--bbp-focus);outline-offset:2px}`,
      `${p} .cmp-close{background:none;border:0;border-radius:4px;padding:4px 8px;font-size:16px;line-height:1;color:var(--bbp-muted);cursor:pointer}`,
      `${p} .cmp-close:hover{background:var(--bbp-paper);color:var(--bbp-text)}`,
      `${p} a.cmp-link{color:var(--bbp-link);font-weight:600;text-decoration:underline;margin-right:12px}`,
      `${p} a.cmp-link:hover{color:var(--bbp-linkHover)}`,
      `${p} .cmp-card{border:1px solid var(--bbp-divider);background:var(--bbp-bg);border-radius:4px;padding:8px 12px;margin:8px 0}`,
      `${p} .cmp-muted{color:var(--bbp-muted);font-size:12px}`,
      `${p} .cmp-mono{font-family:ui-monospace,Consolas,monospace;font-size:11px}`,
      `${p} .cmp-srcline{white-space:pre-wrap;word-break:break-word}`
    ].join('');
    panel.appendChild(style);
    doc.body.appendChild(panel);
    panel.querySelector(`#${panelId}-close`).onclick = () => panel.remove();
    panel.style.left = (doc.defaultView.innerWidth - panel.offsetWidth) / 2 + 'px';
    return panel;
  };

  const addBtn = (doc, wrap, label, fn, id) => {
    const btn = doc.createElement('button');
    btn.textContent = label;
    if (id) btn.id = id;
    btn.className = 'cmp-btn';
    btn.onclick = fn;
    wrap.appendChild(btn);
    return btn;
  };

  // A leading apostrophe stops a spreadsheet from running a value that starts like a formula
  const csvCell = v => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?\d*\.?\d+$/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };

  // ── API ───────────────────────────────────────────────────────────────────
  const origin = location.origin;
  const PUBLIC = '/learn/api/public/v1';

  async function getJson(path) {
    const r = await fetch(origin + path, { credentials: 'same-origin' });
    if (!r.ok) {
      const err = new Error(`HTTP ${r.status} for ${path.split('?')[0]}`);
      err.status = r.status;
      throw err;
    }
    return r.json();
  }

  async function getAllPages(path) {
    const out = [];
    let next = path;
    while (next) {
      const d = await getJson(next);
      out.push(...(d.results || []));
      next = d.paging?.nextPage || null;
    }
    return out;
  }

  // Reads work with the session cookie alone. Writes are refused with a 403 ("not associated
  // with a valid session") unless they carry the session's XSRF token in this header.
  async function getXsrfToken() {
    const token = (await getJson('/learn/api/v1/utilities/xsrfToken')).xsrfToken;
    if (!token) throw new Error('No XSRF token returned');
    return token;
  }

  async function writeMembership(method, row, token, available) {
    const headers = { 'X-Blackboard-XSRF': token };
    if (available) headers['Content-Type'] = 'application/json';
    const r = await fetch(`${origin}${PUBLIC}/courses/${row.coursePk}/users/${user.id}`, {
      method,
      credentials: 'same-origin',
      headers,
      body: available ? JSON.stringify({ availability: { available } }) : undefined
    });
    let data = null;
    try { data = await r.json(); } catch (e) { /* DELETE returns no body */ }
    return { ok: r.ok, status: r.status, data };
  }

  // ── Page guard ────────────────────────────────────────────────────────────
  // Works from any page, but needs a signed-in Blackboard LMS session.
  try {
    await getJson(`${PUBLIC}/users/me?fields=id`);
  } catch (e) {
    console.error('Bulk Unenroll: session check failed', e);
    alert('⚠ Please sign in to Blackboard LMS as an administrator first, then run this bookmarklet again.');
    return;
  }

  // ── State ─────────────────────────────────────────────────────────────────
  let user = null;       // selected user
  let rows = [];         // that user's enrollments
  let pending = null;    // rows awaiting the typed delete confirmation
  let undoable = [];     // rows changed by the last disable run, with their earlier availability
  let busy = false;
  let stopRequested = false;
  const changes = [];    // every attempted change, for the CSV
  const labels = {};     // term and data source names, loaded once

  // ── Panel ─────────────────────────────────────────────────────────────────
  // Start fresh on a second run. Removing the old panel also stops a run still in progress there.
  document.getElementById('bunPanel')?.remove();
  const panel = ensurePanel(document, { title: 'Bulk Unenroll', id: 'bunPanel' });
  panel.style.width = 'min(920px,94vw)';
  panel.style.left = (window.innerWidth - panel.offsetWidth) / 2 + 'px';
  const top = panel.querySelector('#pageContextTop');
  const btnRow = panel.querySelector('#buttonRowPrimary');
  const summary = panel.querySelector('#summary');
  summary.setAttribute('role', 'status');

  // Ultra hides native checkboxes and radios (opacity 0), strips the menu arrow and stretches
  // text boxes to full width, so restore the native controls inside the panel.
  const css = document.createElement('style');
  css.textContent = [
    '#bunPanel input[type=text],#bunPanel select{font:inherit;color:inherit;width:auto;height:auto;margin:0;padding:6px 8px;border:1px solid var(--bbp-muted);border-radius:4px;background:var(--bbp-bg)}',
    '#bunPanel select{appearance:auto;display:inline-block;max-width:260px}',
    '#bunPanel input[type=checkbox],#bunPanel input[type=radio]{opacity:1;position:static;width:16px;height:16px;margin:0 4px 0 0;vertical-align:middle}',
    '#bunPanel label{font:inherit;color:inherit;margin:0;display:inline}',
    '#bunPanel .bun-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}',
    '#bunPanel table{width:100%;border-collapse:collapse;font-size:13px;margin:8px 0}',
    '#bunPanel th,#bunPanel td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--bbp-divider);vertical-align:top;word-break:break-word}',
    '#bunPanel .bun-term td{background:var(--bbp-paper);font-weight:600}',
    '#bunPanel button.bun-danger{background:var(--bbp-error);border-color:var(--bbp-error);color:#fff}',
    '#bunPanel button.bun-danger:hover:not(:disabled){background:var(--bbp-error);opacity:.85}'
  ].join('');
  panel.appendChild(css);

  // The data-* attributes ask password managers to leave the search box alone
  top.style.maxHeight = '220px';
  top.innerHTML = '<form id="bunSearch" class="bun-bar" style="margin:0"><label for="bunQuery"><b>User</b></label><input type="text" id="bunQuery" autocomplete="off" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other" placeholder="Username or last name" style="flex:1;min-width:200px"><button type="submit" class="cmp-btn" id="bunFind">Find</button></form><div id="bunUsers"></div>';

  const body = document.createElement('div');
  body.innerHTML = '<div id="bunTools" hidden><div class="bun-bar"><input type="text" id="bunFilter" aria-label="Filter enrollments" placeholder="Filter by course, term or data source" style="flex:1;min-width:200px"><select id="bunRole" aria-label="Filter by role"></select></div><div class="bun-bar"><label><input type="radio" name="bunMode" value="disable" checked>Disable</label><label style="color:var(--bbp-error)"><input type="radio" name="bunMode" value="delete">Delete</label><span class="cmp-muted" id="bunHint" style="flex:1"></span></div></div><div id="bunConfirm"></div>';
  btnRow.before(body);
  // Standing warning, in view before the first search: this tool writes to the live system
  const warning = document.createElement('div');
  warning.className = 'cmp-card';
  warning.style.cssText = 'display:flex;gap:10px;align-items:flex-start;border-color:var(--bbp-error);border-left-width:4px';
  warning.innerHTML = '<span aria-hidden="true" style="font-size:20px;line-height:1.2;color:var(--bbp-error)">⚠</span><div><b style="color:var(--bbp-error)">This tool changes live data.</b> Changes apply immediately. <b>Delete</b> permanently removes the enrollment with its grades and attempts, and it cannot be undone.</div>';
  top.before(warning);
  // The list goes below the buttons and status, so they stay in view above a long list
  const results = document.createElement('div');
  results.innerHTML = '<div id="bunList"></div><div class="cmp-muted" style="margin-top:12px">Based on an idea by Nate Lison, shared with the Blackboard community.</div>';
  summary.after(results);
  const $ = id => panel.querySelector(`#${id}`);

  const applyBtn = addBtn(document, btnRow, 'Disable selected (0)', onApply, 'bunApply');
  const stopBtn = addBtn(document, btnRow, 'Stop', () => { stopRequested = true; }, 'bunStop');
  const undoBtn = addBtn(document, btnRow, 'Undo disable', onUndo, 'bunUndo');
  const csvBtn = addBtn(document, btnRow, 'Download changes (CSV)', downloadCsv, 'bunCsv');
  [stopBtn, undoBtn, csvBtn].forEach(b => b.classList.add('cmp-btn-outline'));

  const say = (text, color) => {
    summary.textContent = text;
    summary.style.color = color ? `var(--bbp-${color})` : '';
  };
  const mode = () => panel.querySelector('input[name="bunMode"]:checked').value;

  // ── Selection rules ───────────────────────────────────────────────────────
  // Only rows the administrator can see are ever changed: filtering a row out also unticks it.
  const canSelect = r => !r.gone && !(mode() === 'disable' && r.available === 'Disabled');
  const matches = r => {
    const q = $('bunFilter').value.trim().toLowerCase();
    const role = $('bunRole').value;
    return (!role || r.role === role)
      && (!q || [r.courseId, r.name, r.term, r.dataSource].some(v => v.toLowerCase().includes(q)));
  };
  const visibleRows = () => rows.filter(matches);
  const selectedRows = () => visibleRows().filter(r => r.checked && canSelect(r));

  // ── Rendering ─────────────────────────────────────────────────────────────
  function updateButtons() {
    const n = selectedRows().length;
    const del = mode() === 'delete';
    applyBtn.hidden = !user;
    applyBtn.textContent = del ? `⚠ Delete selected (${n})…` : `Disable selected (${n})`;
    applyBtn.classList.toggle('bun-danger', del);
    applyBtn.disabled = busy || !n || !!pending;
    stopBtn.hidden = !busy;
    undoBtn.hidden = !undoable.length;
    undoBtn.disabled = busy || !!pending;
    csvBtn.hidden = !changes.length;
    csvBtn.disabled = busy;
    panel.querySelectorAll('input,select,#bunFind,#bunUsers button').forEach(el => {
      if (!el.closest('#bunConfirm') && !el.closest('#bunList')) el.disabled = busy;
    });
    $('bunHint').textContent = del
      ? '⚠ Permanently removes the enrollment, including grades and attempts. This cannot be undone.'
      : 'Makes the course unavailable to this user. Grades are kept, and you can undo it.';
  }

  function render() {
    rows.forEach(r => { if (!matches(r) || !canSelect(r)) r.checked = false; });
    const shown = visibleRows();
    const terms = [...new Set(shown.map(r => r.term))].sort((a, b) => (a === 'No term') - (b === 'No term') || a.localeCompare(b));
    const box = (attrs, list, label) => {
      const able = list.filter(canSelect);
      return `<input type="checkbox" ${attrs} aria-label="${esc(label)}"${able.length && able.every(r => r.checked) ? ' checked' : ''}${busy || !able.length ? ' disabled' : ''}>`;
    };
    if (!user) $('bunList').innerHTML = '';
    else if (!shown.length) $('bunList').innerHTML = `<div class="cmp-card">${rows.length ? 'No enrollments match the filter.' : 'This user has no enrollments.'}</div>`;
    else {
      $('bunList').innerHTML = `<table><thead><tr><th>${box('data-all="1"', shown, 'Select all shown')}</th><th>Course</th><th>Role</th><th>Data source</th><th>Available</th><th>Result</th></tr></thead><tbody>`
        + terms.map((t, i) => {
          const inTerm = shown.filter(r => r.term === t);
          return `<tr class="bun-term"><td>${box(`data-term="${i}"`, inTerm, `Select all in ${t}`)}</td><td colspan="5">${esc(t)} (${inTerm.length})</td></tr>`
            + inTerm.map(r => `<tr><td>${box(`data-row="${rows.indexOf(r)}"`, [r], `Select ${r.courseId}`)}</td><td><b>${esc(r.courseId)}</b>${r.organization ? ' <span class="cmp-muted">(organization)</span>' : ''}${r.child ? ' <span class="cmp-muted">(enrolled through a merged child course)</span>' : ''}<br>${esc(r.name)}</td><td>${esc(r.role)}</td><td>${esc(r.dataSource)}</td><td>${r.gone ? 'Removed' : esc(r.available)}</td><td style="color:var(--bbp-${r.failed ? 'error' : 'success'})">${esc(r.result)}</td></tr>`).join('');
        }).join('') + '</tbody></table>';
      $('bunList')._terms = terms;
    }
    updateButtons();
  }

  function closeConfirm() {
    pending = null;
    $('bunConfirm').innerHTML = '';
  }

  // ── Find a user ───────────────────────────────────────────────────────────
  const userLabel = u => `${[u.name?.given, u.name?.family].filter(Boolean).join(' ')} (${u.userName})`;

  async function findUsers(query) {
    const q = encodeURIComponent(query);
    const fields = 'fields=id,userName,name.given,name.family,institutionRoleIds,availability.available';
    const found = await Promise.all(['userName', 'name.family'].map(f => getJson(`${PUBLIC}/users?${f}=${q}&limit=25&${fields}`)));
    const byId = new Map(found.flatMap(d => d.results || []).map(u => [u.id, u]));
    return { list: [...byId.values()], more: found.some(d => d.paging?.nextPage) };
  }

  $('bunSearch').onsubmit = async e => {
    e.preventDefault();
    const query = $('bunQuery').value.trim();
    if (!query || busy) return;
    busy = true;
    user = null;
    rows = [];
    undoable = [];
    closeConfirm();
    $('bunTools').hidden = true;
    $('bunUsers').innerHTML = '';
    render();
    say('Searching…');
    try {
      const { list, more } = await findUsers(query);
      const wrap = $('bunUsers');
      list.forEach(u => {
        const line = document.createElement('div');
        line.className = 'bun-bar';
        line.innerHTML = `<span style="flex:1">${esc(userLabel(u))} <span class="cmp-muted">${esc((u.institutionRoleIds || []).join(', '))}</span></span>`;
        addBtn(document, line, 'Select', () => loadUser(u)).classList.add('cmp-btn-outline', 'cmp-btn-sm');
        wrap.appendChild(line);
      });
      say(list.length ? `${list.length} ${list.length === 1 ? 'user' : 'users'} found.${more ? ' There are more matches: search for something more specific.' : ''}` : 'No users found. Try a full username or last name.');
    } catch (err) {
      console.error('Bulk Unenroll: user search failed', err);
      say(`User search failed (${err.message}).`, 'error');
    }
    busy = false;
    updateButtons();
  };

  // ── Load enrollments ──────────────────────────────────────────────────────
  // Term and data source names are labels only, so a failed lookup falls back to the ID.
  async function loadLabels() {
    const load = async (key, path, name) => {
      if (labels[key]) return;
      try {
        labels[key] = new Map((await getAllPages(path)).map(x => [x.id, name(x)]));
      } catch (err) {
        console.error(`Bulk Unenroll: ${key} lookup failed`, err);
      }
    };
    await Promise.all([
      load('terms', `${PUBLIC}/terms?limit=100&fields=id,name`, t => t.name),
      load('dataSources', `${PUBLIC}/dataSources?limit=100&fields=id,externalId`, d => d.externalId)
    ]);
  }

  async function loadUser(u) {
    if (busy) return;
    busy = true;
    updateButtons();
    say(`Loading enrollments for ${userLabel(u)}…`);
    try {
      const [list] = await Promise.all([
        getAllPages(`${PUBLIC}/users/${u.id}/courses?expand=course&limit=100`),
        loadLabels()
      ]);
      user = u;
      rows = list.map(m => {
        const c = m.course || {};
        return {
          coursePk: m.courseId,
          courseId: c.courseId || m.courseId,
          name: c.name || '',
          organization: !!c.organization,
          child: !!m.childCourseId,
          term: c.termId ? labels.terms?.get(c.termId) || c.termId : 'No term',
          role: m.courseRoleId || '',
          dataSource: labels.dataSources?.get(m.dataSourceId) || m.dataSourceId || '',
          available: m.availability?.available || '',
          checked: false, gone: false, failed: false, result: ''
        };
      }).sort((a, b) => a.courseId.localeCompare(b.courseId));
      const roles = [...new Set(rows.map(r => r.role))].sort();
      $('bunRole').innerHTML = '<option value="">All roles</option>' + roles.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('');
      $('bunFilter').value = '';
      panel.querySelector('input[name="bunMode"][value="disable"]').checked = true;
      $('bunUsers').innerHTML = `<div style="margin-top:8px"><b>${esc(userLabel(u))}</b> <span class="cmp-muted cmp-mono">${esc(u.id)}</span></div>`;
      $('bunTools').hidden = false;
      say(`${rows.length} ${rows.length === 1 ? 'enrollment' : 'enrollments'}. Nothing is changed until you select courses and apply.`);
    } catch (err) {
      console.error('Bulk Unenroll: loading enrollments failed', err);
      say(`Could not load enrollments (${err.message}).`, 'error');
    }
    busy = false;
    render();
  }

  // ── Selection events ──────────────────────────────────────────────────────
  $('bunList').onchange = e => {
    const d = e.target.dataset;
    const shown = visibleRows();
    let targets = [];
    if (d.all) targets = shown;
    else if (d.term) targets = shown.filter(r => r.term === $('bunList')._terms[d.term]);
    else if (d.row) targets = [rows[d.row]];
    targets.filter(canSelect).forEach(r => { r.checked = e.target.checked; });
    closeConfirm();
    render();
    // render() rebuilds the table, so put keyboard focus back on the same checkbox
    const key = ['all', 'term', 'row'].find(k => d[k]);
    if (key) $('bunList').querySelector(`[data-${key}="${d[key]}"]`)?.focus();
  };
  const refilter = () => { closeConfirm(); render(); };
  $('bunFilter').oninput = refilter;
  $('bunRole').onchange = refilter;
  // Courses ticked for one action never carry over to the other, so a selection made for
  // Disable (or left over from a stopped run) can't end up being deleted.
  panel.querySelectorAll('input[name="bunMode"]').forEach(el => {
    el.onchange = () => {
      rows.forEach(r => { r.checked = false; });
      refilter();
    };
  });

  // ── Apply changes ─────────────────────────────────────────────────────────
  // One request at a time, so a run can be stopped and each result is shown as it happens.
  // Closing the panel stops the run too.
  async function run(action, targets, step) {
    busy = true;
    stopRequested = false;
    targets.forEach(r => { r.result = 'Waiting'; r.failed = false; });
    render();
    let done = 0;
    let failed = 0;
    let halted = '';
    try {
      const token = await getXsrfToken();
      for (const r of targets) {
        if (stopRequested || !panel.isConnected) { halted = 'Stopped.'; break; }
        say(`${action}: ${done + failed + 1} of ${targets.length}…`);
        const before = r.available;
        let res;
        try { res = await step(r, token); } catch (err) { res = { ok: false, status: 0, data: { message: err.message } }; }
        r.failed = !res.ok;
        const message = res.ok ? '' : res.data?.message || 'Request failed';
        r.result = res.ok ? 'Done' : `Failed (${res.status}): ${message}`;
        if (res.ok) done++; else failed++;
        r.checked = false;
        changes.push({ time: new Date().toISOString(), action, user, row: r, before, after: r.gone ? 'Removed' : r.available, status: res.status, message });
        if (res.status === 401) { halted = 'Your session has ended. Sign in again.'; break; }
        render();
      }
    } catch (err) {
      console.error('Bulk Unenroll: run failed', err);
      halted = `Could not start (${err.message}).`;
    }
    targets.forEach(r => { if (r.result === 'Waiting') r.result = ''; });
    busy = false;
    render();
    say(`${halted ? halted + ' ' : ''}${action}: ${done} done, ${failed} failed${halted ? `, ${targets.length - done - failed} not attempted` : ''}.`, failed || halted ? 'error' : 'success');
  }

  const setAvailable = async (r, token, value) => {
    const res = await writeMembership('PATCH', r, token, value);
    if (res.ok) r.available = res.data?.availability?.available || value;
    return res;
  };

  async function onApply() {
    const targets = selectedRows();
    if (!targets.length || busy || pending) return;
    if (mode() === 'delete') { askDelete(targets); return; }
    undoable = [];
    await run('Disable', targets, async (r, token) => {
      const before = r.available;
      const res = await setAvailable(r, token, 'Disabled');
      if (res.ok) undoable.push({ row: r, before });
      return res;
    });
    updateButtons();
  }

  async function onUndo() {
    if (busy || pending || !undoable.length) return;
    const earlier = new Map(undoable.filter(x => !x.row.gone).map(x => [x.row, x.before]));
    await run('Undo disable', [...earlier.keys()], async (r, token) => {
      const res = await setAvailable(r, token, earlier.get(r));
      if (res.ok) undoable = undoable.filter(x => x.row !== r);
      return res;
    });
    updateButtons();
  }

  // ── Delete confirmation ───────────────────────────────────────────────────
  // The list is fixed when the confirmation opens; changing the selection closes it.
  function askDelete(targets) {
    pending = targets;
    const box = $('bunConfirm');
    box.innerHTML = `<div class="cmp-card" style="border-color:var(--bbp-error)"><div style="color:var(--bbp-error);font-weight:600">⚠ Permanently delete ${targets.length} ${targets.length === 1 ? 'enrollment' : 'enrollments'} for ${esc(userLabel(user))}?</div><div style="margin:4px 0">This removes the user's grades and attempts in these courses and cannot be undone. To keep them, use Disable instead.</div><div class="cmp-srcline" style="max-height:120px;overflow:auto;margin:8px 0">${targets.map(r => `${esc(r.courseId)} <span class="cmp-muted">${esc(r.role)}</span>`).join('<br>')}</div><div class="bun-bar"><label for="bunType">Type DELETE to confirm</label><input type="text" id="bunType" autocomplete="off"></div></div>`;
    const bar = box.querySelector('.bun-bar');
    const go = addBtn(document, bar, 'Delete permanently', async () => {
      const list = pending;
      if (!list || busy || $('bunType').value.trim() !== 'DELETE') return;
      closeConfirm();
      await run('Delete', list, async (r, token) => {
        const res = await writeMembership('DELETE', r, token);
        if (res.ok) r.gone = true;
        return res;
      });
      undoable = undoable.filter(x => !x.row.gone);
      updateButtons();
    }, 'bunGo');
    go.classList.add('bun-danger');
    go.disabled = true;
    addBtn(document, bar, 'Cancel', () => { closeConfirm(); updateButtons(); }).classList.add('cmp-btn-outline');
    $('bunType').oninput = e => { go.disabled = e.target.value.trim() !== 'DELETE'; };
    updateButtons();
    $('bunType').focus();
    box.scrollIntoView({ block: 'nearest' });
  }

  // ── CSV ───────────────────────────────────────────────────────────────────
  function downloadCsv() {
    const head = ['Time', 'Site', 'Action', 'Username', 'User ID', 'Course ID', 'Course primary key', 'Course name', 'Term', 'Role', 'Data source', 'Available before', 'Available after', 'HTTP status', 'Message'];
    const lines = changes.map(c => [c.time, location.host, c.action, c.user.userName, c.user.id, c.row.courseId, c.row.coursePk, c.row.name, c.row.term, c.row.role, c.row.dataSource, c.before, c.after, c.status, c.message]);
    // The byte order mark makes Excel read the file as UTF-8
    const text = String.fromCharCode(0xFEFF) + [head, ...lines].map(l => l.map(csvCell).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = `bulk_unenroll_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  render();
  say('Search for a user to see their enrollments.');
  $('bunQuery').focus();
})();
