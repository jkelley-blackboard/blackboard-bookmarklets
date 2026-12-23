# Institutional Hierarchy Export Bookmarklet

This bookmarklet exports the nodes of a Blackboard LMS Institutional Hierarchy as a pipe-delimited file, a JSON file or a Word outline. Use it to document the hierarchy, move it to another system or find node IDs. It only reads data.

---

## Features

- Exports every node below the top of the hierarchy
- Offers three formats: pipe-delimited snapshot (`.txt`), JSON (`.json`) and Word outline (`.docx`)
- Puts the site's hostname and the date in the file name, so exports don't overwrite each other
- Builds the Word file in the browser, with no external libraries
- Works from any Blackboard LMS page

---

## Installation

1. Open the [bookmarklets page](https://jkelley-blackboard.github.io/blackboard-bookmarklets).
2. Find **Bb Institutional Hierarchy Export** under **Extractors**.
3. Drag its green button to your browser's bookmarks bar, or use **Copy code** and paste it as a new bookmark's URL.

---

## Usage

1. Sign in to Blackboard LMS as an administrator. Any page works.
2. Click the **Bb Institutional Hierarchy Export** bookmark.
3. Enter the number of the format you want:

   | Choice | Format | Use it to |
   |---|---|---|
   | 1 | Pipe-delimited snapshot (`.txt`) | Load the hierarchy into another system, or open it in a spreadsheet |
   | 2 | JSON (`.json`) | Process the full data in a script, or get node IDs |
   | 3 | Word outline (`.docx`) | Read, share or edit the structure |

4. Wait for the file to download. It's named `IH-nodes-export-<hostname>-<date>` with the extension for the format.

### Pipe-delimited snapshot

The file starts with this header, and has one line for each node:

```
parent_node_key|external_node_key|name|description
```

| Column | Description |
|---|---|
| `parent_node_key` | The parent node's external ID. Blank if the parent can't be read or has no external ID |
| `external_node_key` | The node's external ID |
| `name` | The node's title |
| `description` | The node's description |

### JSON

The file is a flat list of node objects, exactly as the REST API returns them.

It's the only format that includes the node ID, such as `_957_1`. Blackboard Ally departmental reports need that ID in the form `ALLY_NODE_957_1`. In a spreadsheet, this formula converts it: `="ALLY_NODE_" & MID(id,2,LEN(id)-2)`, where `id` is the cell with the node ID. For the full setup, see [Configure Blackboard departmental reports](https://help.anthology.com/ally-lms/en/administrators/ally-institution-report/institution-report-directory/configure-blackboard-departmental-reports.html).

### Word outline

Each node is a line in a multilevel numbered list, indented to match its depth in the hierarchy. A line has the name, the external ID and, if there is one, the description:

```
1.  Example University | EXU | University parent node
    a.  Academics | ACAD
        i.  College of Business | COB
            1.  Accounting | ACCT
            2.  Marketing | MRKT
        ii. College of Nursing | NURS
    b.  Assessment | ASSESS
```

Terry Patterson's [Institutional Hierarchy generator](https://blackboard.tools/ih-generator/) can read this outline and turn it back into a hierarchy.

### Notes & Troubleshooting

- If you see "GET failed", a request was refused partway. Any file that still downloads is incomplete, so don't use it. Check that you're signed in, then try again.
- "No descendants returned" means there are no nodes, or your role can't read them.
- A `|` or a line break inside a name or description isn't escaped, so it can break the columns in the `.txt` file and the outline.
- Word lists have nine levels. Deeper nodes appear at the ninth level.
- Some Blackboard LMS systems require OAuth for REST requests. There, the tool fails with a 401 or 403 error.

---

## File Structure

```
institutionalHierarchy_export/
├── institutionalHierarchy_export_bookmarklet.js          # Readable source
├── institutionalHierarchy_export_bookmarklet.min.bk.js   # Minified bookmarklet
└── README.md                                             # This file
```

---

## Development / Implementation Notes

- Nodes come from `GET /learn/api/public/v1/institutionalHierarchy/nodes/_1_1/children?recursive=true`, using your current session. To start from another node, change `START_NODE_ID` in the source.
- The tool follows `paging.nextPage` until there are no more pages, with a 50 ms pause between requests. Increase the pause if your system limits requests.
- The outline's numbering repeats every three levels: number, letter, roman numeral. The list structure matches the sample file from the Institutional Hierarchy generator, and an export was tested by loading it there and by opening it in Word.

---

## Security & Disclaimer

This bookmarklet is **experimental** and provided **as-is**, without warranty or official support. Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not be compatible with older or heavily customized Blackboard installations.

If you plan to share this tool with other administrators or instructors, consider reviewing your institution's policy for deploying custom scripts and tools.

---
