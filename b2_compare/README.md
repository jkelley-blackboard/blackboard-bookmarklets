# Building Blocks Compare Bookmarklet

This bookmarklet exports the list of installed Building Blocks (B2s) from the **Admin > Tools > Installed Tools** page in Blackboard LMS, and compares it with a list you exported earlier. Use it to see what changed after an upgrade, or how two systems differ. It only reads data.

---

## Features

- Exports the details of each installed tool as a JSON file
- Compares the current system with an earlier export, and lists mismatched, missing and extra tools
- Ignores a version difference when either version is the current system's Blackboard LMS version, so built-in tools don't show as changed after an upgrade
- Copies the mismatch report to the clipboard or downloads it as JSON
- Shows the hostname, Blackboard LMS version and time in the panel

---

## Installation

1. Open the [bookmarklets page](https://jkelley-blackboard.github.io/blackboard-bookmarklets).
2. Find **Bb Building Blocks Compare** under **Other Tools**.
3. Drag its green button to your browser's bookmarks bar, or use **Copy code** and paste it as a new bookmark's URL.

---

## Usage

1. In Blackboard LMS, go to **Admin > Tools > Installed Tools**.
2. Click **Show All**, so every tool is on the page.
3. Click the **Bb Building Blocks Compare** bookmark.
4. To save the current list, click **Extract JSON**.
5. To compare with an earlier export, click **Upload & Compare** and choose the JSON file.
6. To keep the results, copy or download the mismatch report.

The comparison groups tools like this:

| Result | Meaning |
|---|---|
| Missing | In the uploaded file, but not on this system |
| Extra | On this system, but not in the uploaded file |
| Mismatched | In both, with a different version, support status or availability |

### Notes & Troubleshooting

- Only compare files from people you trust.
- Bookmarks saved before December 23, 2026 could run code hidden in an uploaded file. Replace them with the current version.
- "Admin iframe not found" or "must be run on the Installed Tools page" means you're on another page. Go to **Admin > Tools > Installed Tools**.
- "Show All is required" means the list is split across pages. Click **Show All**, then run the bookmarklet again.
- Tools without a tool ID on the page are left out of the export.

---

## File Structure

```
b2_compare/
├── b2_compare_bookmarklet.js          # Readable source
├── b2_compare_bookmarklet.min.bk.js   # Minified bookmarklet
└── README.md                          # This file
```

---

## Development / Implementation Notes

- The tool runs in the `bb-base-admin-iframe` frame and reads each tool from the page's table.
- The Blackboard LMS version comes from `GET /learn/api/public/v1/system/version`.
- Everything read from an uploaded file is escaped before it's shown.

---

## Security & Disclaimer

This bookmarklet is **experimental** and provided **as-is**, without warranty or official support. Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not be compatible with older or heavily customized Blackboard installations.

If you plan to share this tool with other administrators or instructors, consider reviewing your institution's policy for deploying custom scripts and tools.

---
