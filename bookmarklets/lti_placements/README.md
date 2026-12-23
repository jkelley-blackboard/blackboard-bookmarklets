# LTI Placements Export Bookmarklet

This bookmarklet lists every LTI placement registered on a Blackboard LMS system, grouped by domain. You can search and filter the list, open a placement's edit page, and export what you see as a CSV file. It only reads data.

---

## Features

- Lists all placements, however many there are, grouped by registered domain
- Shows each placement's icon, name, description, launch URL, type, availability, and student and grading flags
- Links each placement to its edit page in the admin console
- Marks each domain and placement as LTI 1.3 or LTI 1.1
- Filters by text, type, status and LTI version
- Exports the filtered list as a CSV file

---

## Installation

1. Open the [bookmarklets page](https://jkelley-blackboard.github.io/blackboard-bookmarklets).
2. Find **Bb LTI Placements Export** under **Extractors**.
3. Drag its green button to your browser's bookmarks bar, or use **Copy code** and paste it as a new bookmark's URL.

---

## Usage

Your role needs access to **System Admin > Integrations > LTI Tool Providers**.

1. Sign in to Blackboard LMS as an administrator. Any page works.
2. Click the **Bb LTI Placements Export** bookmark.
3. Narrow the list with the filters:

   | Filter | What it does |
   |---|---|
   | Search | Matches the placement name, description, URL and domain name |
   | Type | Shows one placement type, from the types on your system |
   | Status | Shows available or unavailable placements |
   | LTI version | Shows LTI 1.3 or LTI 1.1 |

4. To edit a placement, click its name.
5. To export the filtered list, click **⬇ CSV**.
6. To close the panel, press **Escape** or click the bookmark again.

The CSV file has these columns: `Domain, Primary Domain, LTI Version, Name, Type, Available, Allow Students, Allow Grading, URL, Description, Edit Link, Icon URL`.

### Notes & Troubleshooting

- The LTI version is worked out from the domain, because the REST API doesn't return it. A domain with a client ID, JWKS URL or public key counts as 1.3, and everything else as 1.1.
- In the CSV file, a value that a spreadsheet could run as a formula starts with an apostrophe.

---

## File Structure

```
lti_placements/
├── lti_placements_bookmarklet.js          # Readable source
├── lti_placements_bookmarklet.min.bk.js   # Minified bookmarklet
└── README.md                              # This file
```

---

## Development / Implementation Notes

Both requests use your current session, and the tool follows every page of results.

| Endpoint | Used for |
|---|---|
| `GET /learn/api/public/v1/lti/placements` | All registered placements |
| `GET /learn/api/public/v1/lti/domains` | Domain names and details for the group headers |

---

## Security & Disclaimer

This bookmarklet is **experimental** and provided **as-is**, without warranty or official support. Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not be compatible with older or heavily customized Blackboard installations.

If you plan to share this tool with other administrators or instructors, consider reviewing your institution's policy for deploying custom scripts and tools.

---
