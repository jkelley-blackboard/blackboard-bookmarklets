# Role Utility Bookmarklet

This bookmarklet combines three tools in one panel on the Blackboard LMS **Manage Privileges** page: it shows entitlement IDs, downloads a role's privileges, and compares the role with a file you downloaded earlier. It doesn't change any privileges.

---

## Features

- Shows or hides the entitlement ID next to each privilege
- Downloads the role's privileges as JSON, or as CSV in Blackboard's own import and export format
- Compares the role with a JSON or CSV file, and marks each mismatch with a ⚠ icon
- Filters the page to show only mismatches
- Limits **Select All** to the visible rows while a filter is active
- Stops a comparison if a JSON file is for a different role type than the page
- Shows the site, role type, role and Blackboard LMS version in the panel

---

## Installation

1. Open the [bookmarklets page](https://jkelley-blackboard.github.io/blackboard-bookmarklets).
2. Find **Bb Role Utility** under **Role Managers**.
3. Drag its green button to your browser's bookmarks bar, or use **Copy code** and paste it as a new bookmark's URL.

---

## Usage

1. In Blackboard LMS, open the **Manage Privileges** page for a system role or course role.
2. Click **Show All**, so every privilege is on the page.
3. Click the **Bb Role Utility** bookmark.
4. Choose what to do:

   | Button | What it does |
   |---|---|
   | **Toggle Entitlements** | Shows or hides the entitlement IDs |
   | **Download JSON** | Saves `bb_role_<type>_<role>_<timestamp>.json` |
   | **Download CSV (Blackboard Import Format)** | Saves `<role>_privileges.csv`, which you can import into Blackboard LMS |
   | **Upload JSON / CSV (Compare)** | Compares the page with a file and marks the differences |
   | **Refresh Page** | Reloads the page |

5. After a comparison, narrow the list with the filter buttons:

   | Filter | Shows |
   |---|---|
   | **Mismatch** | All differences |
   | **Permit** | Permitted in the file, restricted on the page |
   | **Restrict** | Restricted in the file, permitted on the page |
   | **Show All** | Every privilege, and returns **Select All** to normal |

The panel also lists privileges that are only in the file or only on the page.

### CSV format

The CSV file matches the [import and export feature](https://help.anthology.com/blackboard/administrator/en/whats-new/2025-archived-release-notes/december-2025-release-notes--4000-4-.html#import-and-export-privileges-for-system-and-course-roles) that Blackboard added to the Manage Privileges page in December 2025:

```
"Privileges","Permitted","Entitlement ID"
"Manage Courses","true","course.manage"
"View Grades","false","grades.view"
```

### JSON format

```json
{
  "source": {
    "roleType": "System",
    "bbDeployment": "university.blackboard.com",
    "role": "Administrator",
    "timestamp": "2025-09-28T21:39:14.123Z",
    "bbVersion": "3900.125.0-rel.36"
  },
  "privileges": {
    "course.manage": {
      "status": "permitted",
      "name": "Manage Courses"
    }
  }
}
```

A privilege's `status` is `permitted`, `restricted` or `inherited`.

### Notes & Troubleshooting

- JSON files from [Role Download](../role_download/) work here too, and [Role Compare](../role_compare/) can read the files this tool creates.
- With a JSON file, inherited counts as permitted on both sides. A change between inherited and permitted isn't marked.
- The CSV format has no "inherited" status: an inherited privilege is written as `false`. With a CSV file, inherited counts as restricted on both sides, so a change between inherited and restricted isn't marked. Use a JSON file to find those changes.
- If you saved this bookmarklet before December 23, 2026, replace your bookmark. Earlier versions could mark inherited privileges as mismatches when nothing had changed.
- "Go to the manage privileges page" means you're on another page.
- "Show All is required" means the list is split across pages. Click **Show All** on the page, then run the bookmarklet again.
- If an upload is rejected, check that the JSON file has a `privileges` object, or that the CSV file has at least one row of data.

---

## File Structure

```
role_privliges_utility/
├── role_privliges_utility.js          # Readable source
├── role_privliges_utility.min.bk.js   # Minified bookmarklet
└── README.md                          # This file
```

---

## Development / Implementation Notes

- The tool runs on `/webapps/blackboard/execute/managePrivileges` with `showAll=true`, and reads rows only from `tbody#listContainer_databody`.
- One function, `readRow(tr)`, reads the entitlement, name and status from each row. It ignores the entitlement IDs that the tool adds to the page.
- Privileges are matched by entitlement ID, which `indexByEntitlement()` reads from either JSON layout. The tool doesn't check the format of the IDs in an uploaded file.

---

## Security & Disclaimer

This bookmarklet is **experimental** and provided **as-is**, without warranty or official support. Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not be compatible with older or heavily customized Blackboard installations.

If you plan to share this tool with other administrators or instructors, consider reviewing your institution's policy for deploying custom scripts and tools.

---
