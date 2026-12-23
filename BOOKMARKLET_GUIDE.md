# Bookmarklet Development & Distribution Guidance

**Purpose:** Supplementary practices for building, maintaining, and distributing bookmarklets in this repository, beyond what's already covered in the main [README.md](README.md) (file structure, adding a bookmarklet) and [SHARED_FUNCTIONS.md](SHARED_FUNCTIONS.md) (reusable helpers).

---

## 1. Quoting & Raw Characters

- Avoid unescaped quotes inside JS strings; escape (`\"` or `\'`) or use `&quot;` for HTML attributes.
- Watch for font-family stacks or attributes that break string delimiters (e.g. `Unexpected identifier 'Liberation'` from an unescaped quoted font name).
- Prefer raw characters (⚠, …, `\n`) over HTML entities for clarity and compactness, except where entity-escaping is required for safety (see `esc()` in SHARED_FUNCTIONS.md).

---

## 2. Minification

- Run `npm run build` to create or update minified files, and `npm test` to check them all. The build only rewrites files that don't match their source. GitHub runs `npm test` on every push to `main` and every pull request (`.github/workflows/check.yml`). A failed check doesn't stop the docs page from publishing, so run it before you push.
- Never minify by hand or with another tool, and never edit a minified file. A hand-made copy can parse and run but behave differently from its source: one tool skipped every page frame because two shortened names clashed.
- Validate every `.min.bk.js` by pasting it into DevTools Console before distribution — a passing build isn't proof it still runs.
- Bookmarklet URLs are percent-decoded before they run, so any `%` followed by two hex digits in the minified code turns into another character (`a%60` becomes a backtick, `h%24` becomes `$`). Pasting into the console won't catch this; running it from a bookmark will. Avoid the `%` operator in source (use `a - 60 * Math.floor(a / 60)`). `npm test` fails if a minified file contains one of these sequences.

---

## 3. URL Length Reality Check

- The old 2,000-character limit is outdated. Modern browsers allow tens of thousands of characters in a `javascript:` bookmarklet.
- Chrome, Edge, and Firefox handle large one-liners; iOS Safari may truncate very long URLs.
- Real blockers today: **CSP**, **iframe isolation**, or policy blocking `javascript:` — not length.

---

## 4. Error Handling Beyond the Page Guard

Every bookmarklet first checks that it's on the right page, and shows an `alert()` if it isn't. Beyond that page guard, handle:

- **JSON ingestion**: parse errors → `"JSON parse error: …"`; missing keys → `"Invalid JSON: missing required fields."`
- **Missing required page state** (e.g., pagination not set to "Show All") → tell the user what to change, not just that something failed.
- **DOM selector failures**: show a clear `alert()` and `console.error()` the details — selectors are the most likely thing to break after a Blackboard update.
- **Incomplete lists**: read every page of a REST API list with `getAll()` (section 8.1 of [SHARED_FUNCTIONS.md](SHARED_FUNCTIONS.md)). If any request fails, say so and show no results. A partial list can make good data look wrong.
- **Swallowed errors**: never leave a `catch` empty. If it's safe to carry on, for example past a frame the browser blocks, still log the error with `console.debug()`. An empty `catch` hides real bugs too.
- **Uploaded files**: treat them as untrusted. Check the structure before using it, and pass every value through `esc()` before `innerHTML`. A file can contain code that runs with the administrator's session.

---

## 5. Requests, Files and Distribution

- Start every REST API address with `location.origin`. Ultra pages set a base address on another server, so a relative address such as `/learn/api/...` goes to the wrong place.
- Write CSV files with `csvCell()` and `toCsv()` (section 8.2 of [SHARED_FUNCTIONS.md](SHARED_FUNCTIONS.md)), so a spreadsheet can't run a value as a formula.
- When one tool reads a file that another tool writes, use the same layout in both, and test the pair together.

- A saved bookmark keeps its old code. After a fix, tell people to replace it in the **What's new** list on the docs page, and in the tool's README if the old version gives wrong results.
- No external loader — avoid cross-origin fetch of the bookmarklet's own code, since CSP and org policy commonly block it. Ship the self-contained one-liner.

---

## 6. Testing Checklist

1. Navigate to the correct page and ensure required state (e.g., **Show All**).
2. Run the bookmarklet → panel appears.
3. Verify: buttons perform expected actions, data extraction works (keys, names), downloaded JSON matches schema, upload/compare logic flags mismatches correctly.
4. Filters and UI controls behave as documented.
5. Lists longer than one page are complete. If you have no course that large, set a small `limit` while testing to force several pages.
6. A failed request gives a clear message and no partial results. Block one request in DevTools to test it.
7. An uploaded file that is invalid is rejected, and HTML inside a valid one shows as text.
8. On pages with frames, the tool works inside the frame as well as outside it.
9. Compare the results with another source, such as Blackboard's own export or a count from the page.
10. Test the minified file, not only the source.

---

## 7. Troubleshooting

- **Syntax errors** → check for unescaped quotes in inline CSS or HTML strings.
- **No data extracted** → inspect the DOM; update selectors or fallback logic.
- **Bookmarklet won't run** → check for CSP or `javascript:` blocking.
- **Very long one-liner** → modern browsers allow it; if issues persist, test in DevTools Console.
