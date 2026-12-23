/**
 * Test Extractor
 *
 * Description: Lists the tests in a Blackboard LMS Ultra course and, for the ones you select,
 *   downloads the question-level results as a CSV file and Blackboard's question analysis as a
 *   JSON file. The results are still offered when the question analysis isn't available. The
 *   files contain student names, answers and scores.
 * Usage: Open any page inside an Ultra course (URL contains /ultra/courses/_123_1), activate the
 *   bookmarklet, select tests and click Extract selected.
 * APIs/Pages (non-public endpoints, which could change in a future release):
 *             GET  /learn/api/v1/courses/{id}
 *             GET  /learn/api/v1/courses/{id}/gradebook/columns
 *             GET  /learn/api/v1/courses/{id}/contents/{contentId} (assessment ID)
 *             GET  /learn/api/v1/courses/{id}/gradebook/columns/{columnId}/results/export
 *             GET  /learn/api/v1/utilities/xsrfToken (required for the POST)
 *             POST /learn/api/v1/courses/{id}/questionAnalysis/assessments/{assessmentId} (runs the
 *                  analysis; changes no grades or attempts), then GET until it is complete
 * Author: Jeff Kelley / Blackboard Solutions Engineering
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
      `${p} .cmp-card{border:1px solid var(--bbp-divider);background:var(--bbp-bg);border-radius:4px;padding:8px 12px;margin:8px 0}`,
      `${p} .cmp-muted{color:var(--bbp-muted);font-size:12px}`,
      `${p} .cmp-mono{font-family:ui-monospace,Consolas,monospace;font-size:11px}`,
      // Ultra hides native checkboxes and radios (opacity 0)
      `${p} input[type=checkbox],${p} input[type=radio]{opacity:1;position:static;width:16px;height:16px;margin:0 4px 0 0;vertical-align:middle}`,
      `${p} label{font:inherit;color:inherit;margin:0;display:inline}`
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

  const getXsrfToken = async () => {
    const r = await fetch(`${location.origin}/learn/api/v1/utilities/xsrfToken`, { credentials: 'same-origin' });
    if (!r.ok) throw httpError(r.status);
    const { xsrfToken } = await r.json();
    if (!xsrfToken) throw new Error('No XSRF token returned');
    return xsrfToken;
  };

  const apiWrite = async (method, path, token, body) => {
    const headers = { 'X-Blackboard-XSRF': token };
    if (body) headers['Content-Type'] = 'application/json';
    const r = await fetch(location.origin + path, { method, credentials: 'same-origin', headers, body: body ? JSON.stringify(body) : undefined });
    let data = null;
    try { data = await r.json(); } catch (e) { /* no response body */ }
    return { ok: r.ok, status: r.status, data };
  };

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function httpError(status) {
    const text = { 401: 'your session has ended, sign in again', 403: 'your account does not have access' }[status] || `HTTP ${status}`;
    return Object.assign(new Error(text), { status });
  }

  // ── Page guard ────────────────────────────────────────────────────────────
  const courseMatch = location.pathname.match(/\/ultra\/courses\/(_\d+_\d+)/);
  if (!courseMatch) {
    alert('⚠ Please open a Blackboard LMS Ultra course first (the URL should contain /ultra/courses/_123_1).');
    return;
  }
  const coursePk = courseMatch[1];
  const api = `/learn/api/v1/courses/${coursePk}`;

  async function getJson(path) {
    const r = await fetch(location.origin + path, { credentials: 'same-origin' });
    if (!r.ok) throw httpError(r.status);
    return r.json();
  }

  // ── File formats ──────────────────────────────────────────────────────────
  // Read a delimited file character by character, so tabs, line breaks and doubled quotes inside
  // a quoted answer stay part of that answer. Returns an array of rows, header first.
  function parseDelimited(text, delimiter) {
    const out = [];
    let row = [];
    let field = '';
    let quoted = false;
    const endField = () => { row.push(field); field = ''; };
    const endRow = () => { endField(); if (row.length > 1 || row[0]) out.push(row); row = []; };
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') field += c;
        else if (text[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else if (c === '"' && !field) quoted = true;
      else if (c === delimiter) endField();
      else if (c === '\n') endRow();
      else if (c !== '\r') field += c;
    }
    if (field || row.length) endRow();
    return out;
  }

  // Answers are student input. A leading apostrophe stops a spreadsheet from running one that
  // starts like a formula; plain numbers such as -1 are left alone.
  const csvCell = v => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?\d*\.?\d+$/.test(s)) s = `'${s}`;
    return /[",\n\r\t]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // The byte order mark makes Excel read the file as UTF-8
  const toCsv = rows => String.fromCharCode(0xFEFF) + rows.map(r => r.map(csvCell).join(',')).join('\r\n');

  const safeName = s => String(s).replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 40).replace(/^_+|_+$/g, '') || 'untitled';

  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ── State ─────────────────────────────────────────────────────────────────
  let courseId = coursePk;
  let courseName = coursePk;
  let tests = [];
  let busy = false;
  let stopRequested = false;

  // ── Panel ─────────────────────────────────────────────────────────────────
  // Start fresh on a second run. Removing the old panel also stops a run still in progress there.
  document.getElementById('btxPanel')?.remove();
  const panel = ensurePanel(document, { title: 'Test Extractor', id: 'btxPanel' });
  panel.style.width = 'min(680px,94vw)';
  panel.style.left = (window.innerWidth - panel.offsetWidth) / 2 + 'px';
  const top = panel.querySelector('#pageContextTop');
  const btnRow = panel.querySelector('#buttonRowPrimary');
  const summary = panel.querySelector('#summary');
  summary.setAttribute('role', 'status');
  top.textContent = coursePk;

  const list = document.createElement('div');
  summary.after(list);
  const privacy = document.createElement('div');
  privacy.className = 'cmp-muted';
  privacy.style.marginTop = '12px';
  privacy.textContent = 'The files contain student names, answers and scores. Store and share them according to your institution\'s policy.';
  list.after(privacy);

  const extractBtn = addBtn(document, btnRow, 'Extract selected (0)', extract, 'btxExtract');
  const stopBtn = addBtn(document, btnRow, 'Stop', () => { stopRequested = true; stopBtn.disabled = true; }, 'btxStop');
  const allCsvBtn = addBtn(document, btnRow, 'Download all CSV', () => downloadAll('csv'), 'btxAllCsv');
  const allJsonBtn = addBtn(document, btnRow, 'Download all JSON', () => downloadAll('json'), 'btxAllJson');
  [stopBtn, allCsvBtn, allJsonBtn].forEach(b => b.classList.add('cmp-btn-outline'));

  const say = (text, color) => {
    summary.textContent = text;
    summary.style.color = color ? `var(--bbp-${color})` : '';
  };
  const halted = () => stopRequested || !panel.isConnected;
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  function render() {
    const n = tests.filter(t => t.checked).length;
    extractBtn.textContent = `Extract selected (${n})`;
    extractBtn.disabled = busy || !n;
    extractBtn.hidden = !tests.length;
    stopBtn.hidden = !busy;
    [[allCsvBtn, 'csv'], [allJsonBtn, 'json']].forEach(([btn, kind]) => {
      const files = tests.filter(t => t[kind]).length;
      btn.hidden = !files;
      btn.disabled = busy;
      btn.textContent = `Download all ${kind.toUpperCase()} (${files})`;
    });
    const off = busy ? ' disabled' : '';
    list.innerHTML = !tests.length ? '' : `<div style="margin:12px 0 4px"><label><input type="checkbox" data-all="1"${n === tests.length ? ' checked' : ''}${off}>Select all</label></div>`
      + tests.map((t, i) => `<div class="cmp-card" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="btxT${i}" data-test="${i}"${t.checked ? ' checked' : ''}${off} style="margin-top:2px;flex-shrink:0"><div style="flex:1;min-width:0;word-break:break-word"><label for="btxT${i}"><b>${esc(t.name)}</b></label> <span class="cmp-muted cmp-mono">${esc(t.id)}</span><div class="cmp-muted">${esc(t.meta)}</div>${t.note ? `<div style="font-size:13px;margin-top:4px;color:var(--bbp-${t.color || 'text'})">${esc(t.note)}</div>` : ''}${t.csv || t.json ? `<div style="display:flex;gap:8px;margin-top:6px">${t.csv ? `<button class="cmp-btn cmp-btn-outline cmp-btn-sm" data-get="csv" data-i="${i}">Results (CSV)</button>` : ''}${t.json ? `<button class="cmp-btn cmp-btn-outline cmp-btn-sm" data-get="json" data-i="${i}">Analysis (JSON)</button>` : ''}</div>` : ''}</div></div>`).join('');
  }

  list.onchange = e => {
    const d = e.target.dataset;
    if (d.all) tests.forEach(t => { t.checked = e.target.checked; });
    else if (d.test) tests[d.test].checked = e.target.checked;
    render();
    // render() rebuilds the list, so put keyboard focus back on the same checkbox
    list.querySelector(d.all ? '[data-all]' : `[data-test="${d.test}"]`)?.focus();
  };
  list.onclick = e => {
    const b = e.target.closest('button[data-get]');
    if (b) save(tests[b.dataset.i], b.dataset.get);
  };

  function save(t, kind) {
    if (kind === 'csv') download(`${t.file}_results.csv`, t.csv, 'text/csv;charset=utf-8');
    else download(`${t.file}_analysis.json`, t.json, 'application/json');
  }

  // Browsers drop downloads that start at the same moment, so space them out
  async function downloadAll(kind) {
    for (const t of tests.filter(x => x[kind])) {
      save(t, kind);
      await sleep(300);
    }
  }

  // ── Find the tests ────────────────────────────────────────────────────────
  // The non-public v1 endpoint is used because the public one leaves out scoreProviderHandle and
  // assessmentSubtype. Tests and assignments share a handle; only assignments have a subtype.
  async function getColumns() {
    const size = 200;
    const byId = new Map();
    for (let offset = 0; ; offset += size) {
      const page = (await getJson(`${api}/gradebook/columns?limit=${size}&offset=${offset}&includeHidden=false`)).results || [];
      const before = byId.size;
      page.forEach(c => byId.set(c.id, c));
      // Stop at a short page, or if a page brings nothing new
      if (page.length < size || byId.size === before) return [...byId.values()];
    }
  }

  async function loadTests() {
    const [course, columns] = await Promise.all([getJson(api), getColumns()]);
    courseId = course.courseId || coursePk;
    courseName = course.name || course.displayName || courseId;
    top.innerHTML = `<b>${esc(courseName)}</b> <span class="cmp-muted cmp-mono">${esc(coursePk)}</span>`;
    const found = columns
      .filter(c => !c.deleted && c.scoreProviderHandle === 'resource/x-bb-assessment' && c.contentId && !c.assessmentSubtype)
      .map(c => {
        const name = c.columnName || c.name || c.id;
        return {
          id: c.id,
          contentId: c.contentId,
          name,
          meta: `${c.possible != null ? plural(c.possible, 'point') : 'No points'}, ${c.dueDate ? `due ${new Date(c.dueDate).toLocaleDateString()}` : 'no due date'}`,
          file: `${safeName(courseName)}_${safeName(name)}`,
          checked: false, note: '', color: '', csv: '', json: ''
        };
      });
    // Tests that would share a file name get their column ID added
    const count = {};
    found.forEach(t => { const k = t.file.toLowerCase(); count[k] = (count[k] || 0) + 1; });
    found.forEach(t => { if (count[t.file.toLowerCase()] > 1) t.file += t.id; });
    tests = found;
  }

  // ── Results export ────────────────────────────────────────────────────────
  // The export is a tab-delimited UTF-16 file. Every row is passed through, including the
  // "Additional Content" rows, with the course and test name added in front.
  async function getResults(t) {
    const r = await fetch(`${location.origin}${api}/gradebook/columns/${t.id}/results/export?delimiter=TAB&resultFormat=QUESTION_AND_USER&attempts=ALL`, { credentials: 'same-origin' });
    if (!r.ok) throw httpError(r.status);
    const encoding = /utf-16/i.test(r.headers.get('content-type') || '') ? 'utf-16le' : 'utf-8';
    const text = new TextDecoder(encoding).decode(await r.arrayBuffer());
    const [header, ...rows] = parseDelimited(text, '\t');
    if (!header || header.length < 2) throw new Error('the export was not in the expected format');
    return {
      count: rows.length,
      csv: toCsv([['course_id', 'course_name', 'test_name', ...header], ...rows.map(row => [courseId, courseName, t.name, ...row])])
    };
  }

  // ── Question analysis ─────────────────────────────────────────────────────
  // Blackboard computes this in the background: start it, then check until it is complete
  // (usually 2 to 10 seconds; gives up after 40 checks, about a minute).
  async function getAnalysis(t) {
    const content = await getJson(`${api}/contents/${t.contentId}`);
    const assessmentId = content.contentDetail?.['resource/x-bb-asmt-test-link']?.test?.assessment?.id;
    if (!assessmentId) throw new Error('the assessment ID was not found');
    const path = `${api}/questionAnalysis/assessments/${assessmentId}`;
    const started = await apiWrite('POST', path, await getXsrfToken(), {});
    if (started.status === 400) throw new Error('Blackboard could not run it, usually because no attempt is finished');
    if (!started.ok) throw httpError(started.status);
    for (let i = 0; i < 40; i++) {
      await sleep(1500);
      if (halted()) throw new Error('stopped');
      const d = await getJson(path);
      const state = d.analysisReportDetails?.state;
      if (state === 'Complete') return formatAnalysis(t, assessmentId, d);
      if (state && state !== 'InProgress') throw new Error(`Blackboard reported "${state}"`);
    }
    throw new Error('it took longer than a minute, try again later');
  }

  // Blackboard uses -99 for "cannot be calculated" (for example, when everyone gave the same
  // answer). Write null instead, so it can't be averaged in as a real value.
  const stat = v => (Number(v) === -99 ? null : v);

  function formatAnalysis(t, assessmentId, d) {
    const s = d.summaryStatsDetails || {};
    const questions = (d.questionDetailsList || []).map(q => {
      const qs = q.questionStatsDetails || {};
      return {
        question_id: q.questionId,
        question_title: qs.questionTitle || qs.questionDesc || '',
        question_type: qs.questionType,
        submissions: qs.submissions,
        avg_score: qs.avgScore,
        difficulty: stat(qs.difficulty),
        discrimination: stat(qs.discrimination),
        std_dev: stat(qs.stdDev),
        std_err: stat(qs.stdErr),
        not_answered: qs.notAnswered,
        from_random_block: qs.fromRandomBlock,
        from_question_set: qs.fromQuestionSet,
        question_modified: qs.questionModified,
        not_all_graded: qs.notAllGraded,
        quartile_distributions: q.patternOneList || []
      };
    });
    return {
      count: questions.length,
      json: JSON.stringify({
        course_id: courseId,
        course_pk: coursePk,
        course_name: courseName,
        test_name: t.name,
        assessment_id: assessmentId,
        analysis_id: d.analysisReportDetails?.analysisId || '',
        extracted_at: new Date().toISOString(),
        summary: {
          submitted: s.submitted,
          possible_attempts: s.possibleAttempts,
          possible_points: s.possiblePoints,
          unique_questions: s.uniqueQuestionCount,
          avg_score: s.avgScore,
          avg_duration_secs: s.avgDurationSecs,
          attempt_setting: s.attempt,
          difficulty: { high: s.difficultyHigh, medium: s.difficultyMedium, low: s.difficultyLow },
          discrimination: { good: s.discriminationGood, fair: s.discriminationFair, poor: s.discriminationPoor }
        },
        questions
      }, null, 2)
    };
  }

  // ── Extract ───────────────────────────────────────────────────────────────
  // One test at a time. The results and the analysis are fetched together but succeed or fail
  // separately, so a test without an analysis still gives its results.
  async function extract() {
    const selected = tests.filter(t => t.checked);
    if (busy || !selected.length) return;
    busy = true;
    stopRequested = false;
    stopBtn.disabled = false;
    selected.forEach(t => { Object.assign(t, { note: 'Waiting', color: 'muted', csv: '', json: '' }); });
    let tried = 0;
    let withFiles = 0;
    let ended = '';
    for (const t of selected) {
      if (halted()) { ended = 'Stopped. '; break; }
      tried++;
      t.note = 'Extracting…';
      say(`Extracting ${tried} of ${selected.length}…`);
      render();
      const [results, analysis] = await Promise.allSettled([getResults(t), getAnalysis(t)]);
      const notes = [];
      if (results.status === 'fulfilled') {
        if (results.value.count) t.csv = results.value.csv;
        notes.push(results.value.count ? plural(results.value.count, 'result row') : 'No attempts to export');
      } else {
        console.error('Test Extractor: results export failed', t.name, results.reason);
        notes.push(`Results failed: ${results.reason.message}`);
      }
      if (analysis.status === 'fulfilled') {
        t.json = analysis.value.json;
        notes.push(`analysis of ${plural(analysis.value.count, 'question')}`);
      } else if (t.csv || results.status === 'rejected') {
        console.error('Test Extractor: question analysis failed', t.name, analysis.reason);
        notes.push(`no question analysis: ${analysis.reason.message}`);
      }
      t.note = `${notes.join('; ')}.`;
      t.color = results.status === 'rejected' ? 'error' : t.csv && t.json ? 'success' : 'text';
      if (t.csv || t.json) withFiles++;
      if ([results, analysis].some(x => x.reason?.status === 401)) { ended = 'Your session has ended. Sign in again. '; break; }
    }
    if (halted() && !ended) ended = 'Stopped. ';
    selected.forEach(t => { if (t.note === 'Waiting') Object.assign(t, { note: '', color: '' }); });
    busy = false;
    render();
    say(`${ended}${withFiles} of ${plural(selected.length, 'test')} ready to download.`, ended || !withFiles ? 'error' : 'success');
  }

  // ── Start ─────────────────────────────────────────────────────────────────
  render();
  say('Looking for tests…');
  try {
    await loadTests();
    render();
    say(tests.length ? `${plural(tests.length, 'test')} found. Select the ones to extract.` : 'No tests found in this course.');
  } catch (e) {
    console.error('Test Extractor: could not read the gradebook', e);
    say(`Could not read the gradebook: ${e.message}.`, 'error');
  }
})();
