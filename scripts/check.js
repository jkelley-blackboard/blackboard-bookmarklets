/**
 * Checks every published bookmarklet.
 *
 *   npm test                       check all tools; exits 1 if anything is wrong
 *   npm run build                  rebuild any minified file that doesn't match its source, then check
 *   npm run build -- <folder>      rebuild only the named tool folders, then check
 *
 * Checks: docs/bookmarklets.json entries are complete, every tool folder is listed and has a README,
 * and every minified file is one line, starts with javascript:, has no %XX sequences (browsers decode
 * those in a bookmark), parses, and matches a fresh build of its source.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { minify } = require('terser');

const ROOT = path.resolve(__dirname, '..');
const CATEGORIES = ['Role Managers', 'Enhanced Display', 'Extractors', 'Gradebook Tools', 'Other Tools'];
const TOOLS_DIR = 'bookmarklets';
const MIN_SUFFIX = /(\.min\.(bk|bm)|_min)\.js$/;

const args = process.argv.slice(2);
const write = args.includes('--write');
const only = args.filter(a => !a.startsWith('--')).map(a => path.basename(a));

const problems = [];
const fail = (where, message) => problems.push(`${where}: ${message}`);
const full = p => path.join(ROOT, p);
// Line endings differ between Windows and GitHub, so they are ignored on both sides
const read = p => fs.readFileSync(full(p), 'utf8').replace(/\r\n/g, '\n');

function checkEntry(entry) {
  const where = entry.label || entry.path || 'unnamed entry';
  if (!/^Bb /.test(entry.label || '')) fail(where, 'label must start with "Bb "');
  if (!entry.description) fail(where, 'description is missing');
  else if (/\.$/.test(entry.description)) fail(where, 'description must not end with a period');
  if (!CATEGORIES.includes(entry.category)) fail(where, `unknown category "${entry.category}"`);
  if (!new RegExp(`^${TOOLS_DIR}/[^/]+/[^/]+$`).test(entry.path || '')) fail(where, `path must be ${TOOLS_DIR}/<folder>/<file>`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.lastUpdated || '')) fail(where, 'lastUpdated must be YYYY-MM-DD');
}

async function checkFile(minPath) {
  if (!MIN_SUFFIX.test(minPath)) return fail(minPath, 'unexpected file name for a minified bookmarklet');
  const srcPath = minPath.replace(MIN_SUFFIX, '.js');
  if (!fs.existsSync(full(srcPath))) return fail(minPath, `source file ${srcPath} not found`);

  const built = 'javascript:' + (await minify(read(srcPath), { compress: true, mangle: true })).code;
  const folder = minPath.split('/')[1];
  const exists = fs.existsSync(full(minPath));
  if (write && (!only.length || only.includes(folder)) && (!exists || read(minPath).trimEnd() !== built)) {
    fs.writeFileSync(full(minPath), built);
    console.log(`Rebuilt ${minPath}`);
  }
  if (!fs.existsSync(full(minPath))) return fail(minPath, 'file not found');

  const code = read(minPath).trimEnd();
  if (!code.startsWith('javascript:')) fail(minPath, 'must start with javascript:');
  if (code.includes('\n')) fail(minPath, 'must be a single line');
  const encoded = code.match(/%[0-9A-Fa-f]{2}/);
  if (encoded) fail(minPath, `contains "${encoded[0]}", which a browser decodes when the bookmark runs`);
  try {
    new vm.Script(code.replace(/^javascript:/, ''));
  } catch (err) {
    fail(minPath, err.message);
  }
  if (code !== built) fail(minPath, 'does not match its source; run "npm run build"');
}

(async () => {
  const entries = JSON.parse(read('docs/bookmarklets.json'));
  entries.forEach(checkEntry);

  const listed = new Set(entries.map(e => String(e.path).split('/')[1]));
  const folders = fs.readdirSync(full(TOOLS_DIR), { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);
  folders.forEach(f => {
    if (!listed.has(f)) fail(f, 'not listed in docs/bookmarklets.json');
    if (!fs.existsSync(full(`${TOOLS_DIR}/${f}/README.md`))) fail(f, 'README.md is missing');
  });
  only.filter(f => !folders.includes(f)).forEach(f => fail(f, 'no such tool folder'));

  for (const entry of entries) {
    try {
      await checkFile(String(entry.path));
    } catch (err) {
      fail(entry.path, err.message);
    }
  }

  if (problems.length) {
    console.error(`${problems.length} problem(s) found:\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`All ${entries.length} bookmarklets passed.`);
})();
