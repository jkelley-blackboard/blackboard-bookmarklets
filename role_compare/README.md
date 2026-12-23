# Role Compare Bookmarklet

This bookmarklet compares the privileges of the Blackboard LMS role you have open with a file you downloaded earlier, and marks the differences. Use it to check a role after an upgrade, or against the same role on another system. It only reads data.

⚠ **Clear the filters before you select rows.** Blackboard's **Select All** checkbox also selects the rows that a filter hides, so a bulk change could affect privileges you can't see.

---

## Features

- Compares system roles and course roles on the Manage Privileges page
- Accepts a JSON file from [Role Download](../role_download/), or a CSV file in Blackboard's own privilege export format
- Marks each mismatch with a ⚠ icon that explains the difference
- Filters the page to show only mismatches
- Lists privileges that are only in the file or only on the page
- Shows where the file came from, such as its role, site and version

---

## Installation

1. Open the [bookmarklets page](https://jkelley-blackboard.github.io/blackboard-bookmarklets).
2. Find **Bb Role Compare** under **Role Managers**.
3. Drag its green button to your browser's bookmarks bar, or use **Copy code** and paste it as a new bookmark's URL.

---

## Usage

1. Get a file to compare with: use [Role Download](../role_download/), or the **Export** button on Blackboard's Manage Privileges page.
2. In Blackboard LMS, open the **Manage Privileges** page for the role you want to check.
3. Click **Show All**, so every privilege is on the page.
4. Click the **Bb Role Compare** bookmark.
5. Click **Upload JSON / CSV** and choose the file.
6. Check in the panel that the file's role type matches the page. The tool doesn't check this for you.
7. Hover over a ⚠ icon to see the difference:

   | Message | Meaning |
   |---|---|
   | Source is Permitted | Permitted in the file, restricted on the page |
   | Source is Restricted | Restricted in the file, permitted on the page |
   | Mismatch | Any other difference |

8. To narrow the list, use the filter buttons:

   | Filter | Shows |
   |---|---|
   | **Mismatch** | All differences |
   | **Permit** | Permitted in the file, restricted on the page |
   | **Restrict** | Restricted in the file, permitted on the page |
   | **Show All** | Every privilege, with no filter |

### Notes & Troubleshooting

- Privileges are matched by name, so both sides must be in the same language.
- An inherited privilege on the page counts as permitted. In a JSON file, an inherited privilege can be marked "Mismatch" even when the role hasn't changed.
- The CSV format has no "inherited" status. A privilege marked `false` counts as restricted, even if it was inherited.
- JSON files from [Role Utility](../role_privliges_utility/) use a different layout and don't work here. Use a CSV file, or compare in Role Utility.
- "Show All is required" means the list is split across pages. Click **Show All** on the page, then run the bookmarklet again.
- "Go to the manage privileges page" means you're on another page.

---

## File Structure

```
role_compare/
├── blackboard_role_compare_bookmarklet.js          # Readable source
├── blackboard_role_compare_bookmarklet.min.bm.js   # Minified bookmarklet
└── README.md                                       # This file
```

---

## Development / Implementation Notes

- The tool runs in the `bb-base-admin-iframe` frame, on `/webapps/blackboard/execute/managePrivileges` with `type=System` or `type=Course`.
- The file type is detected from its extension.

Ideas for later versions:

- Keep **Select All** in step with the filters, as Role Utility does.
- Warn when the file's `roleType` doesn't match the page's `type`.
- Match on the entitlement ID instead of the privilege name, so the language doesn't matter.

---

## Security & Disclaimer

This bookmarklet is **experimental** and provided **as-is**, without warranty or official support. Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not be compatible with older or heavily customized Blackboard installations.

If you plan to share this tool with other administrators or instructors, consider reviewing your institution's policy for deploying custom scripts and tools.

---
