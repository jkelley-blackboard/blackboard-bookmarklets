# Role Download Bookmarklet

This bookmarklet exports the privileges of a Blackboard LMS system role or course role. Download a JSON file to compare roles later with [Role Compare](../role_compare/), or a CSV file that you can import into Blackboard LMS to copy the role. It only reads data.

---

## Features

- Exports system roles and course roles from the Manage Privileges page
- Downloads JSON with each privilege's status and entitlement ID
- Downloads CSV in the format of Blackboard's own privilege import and export
- Records the role, site, Blackboard LMS version and time in the JSON file

---

## Installation

1. Open the [bookmarklets page](https://jkelley-blackboard.github.io/blackboard-bookmarklets).
2. Find **Bb Role Download** under **Role Managers**.
3. Drag its green button to your browser's bookmarks bar, or use **Copy code** and paste it as a new bookmark's URL.

---

## Usage

1. In Blackboard LMS, open the **Manage Privileges** page for a system role or course role.
2. Click **Show All**, so every privilege is on the page.
3. Click the **Bb Role Download** bookmark.
4. Click the button for the file you need:

   | Button | File name | Use it to |
   |---|---|---|
   | **Download JSON** | `bb_<type>_priv_<role>.json` | Compare with Role Compare or Role Utility, or keep a full record |
   | **Download CSV (Blackboard Import Format)** | `<role>_privileges.csv` | Import into Blackboard LMS, or compare with Role Compare or Role Utility |

To reload the Manage Privileges page and close the panel, click **Refresh Frame**.

### JSON format

```json
{
  "source": {
    "roleType": "System",
    "bbDeployment": "university.blackboard.com",
    "role": "Administrator",
    "timestamp": "2025-09-21T18:25:40.512Z",
    "bbVersion": "3900.91.0-rel.21+f6adf77"
  },
  "privileges": {
    "Manage Courses": {
      "status": "permitted",
      "entitlement": "course.manage"
    },
    "View Grades": {
      "status": "inherited",
      "entitlement": "grades.view"
    }
  }
}
```

### CSV format

The file matches the [import and export feature](https://help.anthology.com/blackboard/administrator/en/whats-new/2025-archived-release-notes/december-2025-release-notes--4000-4-.html#import-and-export-privileges-for-system-and-course-roles) that Blackboard added to the Manage Privileges page in December 2025:

```
"Privileges","Permitted","Entitlement ID"
"Manage Courses","true","course.manage"
"View Grades","false","grades.view"
```

### Notes & Troubleshooting

- The CSV format has no "inherited" status, so inherited privileges are written as `false`. Review them before you import the file.
- When several privileges share a name, the JSON file adds the entitlement ID to the name of the second and later ones, for example `View Grades [grades.view]`. Versions saved before December 23, 2026 kept only one of them, so replace your bookmark and download the role again if you need a full record.
- "Click Show All before downloading" means the list is split across pages. Click **Show All**, then run the bookmarklet again.
- "Go to Admin > Users to manage role privileges" or "Go to the manage privileges of a course or system role" means you're on another page.

---

## File Structure

```
role_download/
├── blackboard_role_download_bookmarklet.js          # Readable source
├── blackboard_role_download_bookmarklet.min.bm.js   # Minified bookmarklet
└── README.md                                        # This file
```

---

## Development / Implementation Notes

- The tool runs in the `bb-base-admin-iframe` frame, on `/webapps/blackboard/execute/managePrivileges` with `type=System` or `type=Course`.
- A privilege's status comes from the icon in its row, and its entitlement ID from the row's checkbox.
- The JSON file lists privileges by name, so bookmarks of older Role Compare versions can still read it.

---

## Security & Disclaimer

This bookmarklet is **experimental** and provided **as-is**, without warranty or official support. Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not be compatible with older or heavily customized Blackboard installations.

If you plan to share this tool with other administrators or instructors, consider reviewing your institution's policy for deploying custom scripts and tools.

---
