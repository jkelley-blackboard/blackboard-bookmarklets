# User UUID Export Bookmarklet

This bookmarklet looks up the Blackboard LMS UUID for each username in a file you choose, and downloads the results as a text file. It only reads data.

---

## Features

- Reads usernames from a `.txt` or `.csv` file, one per line or separated by commas
- Downloads usernames with their UUIDs, or the UUIDs alone
- Lists the usernames it couldn't find when it finishes
- Works from any Blackboard LMS page

---

## Installation

1. Open the [bookmarklets page](https://jkelley-blackboard.github.io/blackboard-bookmarklets).
2. Find **Bb User UUID Export** under **Extractors**.
3. Drag its green button to your browser's bookmarks bar, or use **Copy code** and paste it as a new bookmark's URL.

---

## Usage

1. Create a file of usernames, without a header row. Put one on each line, or separate them with commas:

   ```
   jsmith
   jsmith_instructor
   ```

2. Sign in to Blackboard LMS as an administrator.
3. Click the **Bb User UUID Export** bookmark, and choose your file.
4. Enter `1` or `2` to choose the output format:

   | Choice | Each line contains | Example |
   |---|---|---|
   | 1 | Username and UUID, separated by a pipe | `jsmith\|00000000000000000000000000000001` |
   | 2 | UUID only | `00000000000000000000000000000001` |

5. Wait for the message that says how many usernames were found. The results download as `bb-uuid-lookup.txt`.

### Notes & Troubleshooting

- "Not found" includes any request that failed. If every username is listed, check that you're signed in and that your role can view users.
- Usernames that weren't found are left out of the file. With format 2, the lines may then not line up with your original list.
- The tool looks up one user at a time with a short pause between requests, so a long list takes a while. Stay on the page until it finishes.

---

## File Structure

```
uuid_lookup/
├── uuid_lookup_bookmarklet.js       # Readable source
├── uuid_lookup_bookmarklet_min.js   # Minified bookmarklet
├── test.csv                         # Sample input, one username per line
├── test2.csv                        # Sample input, separated by commas
└── README.md                        # This file
```

---

## Development / Implementation Notes

- Each lookup calls `GET /learn/api/public/v1/users/userName:{username}?fields=uuid`, using your current session.
- The pause between requests is 80 ms. Increase it in the source if your system limits requests.

---

## Security & Disclaimer

This bookmarklet is **experimental** and provided **as-is**, without warranty or official support. Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not be compatible with older or heavily customized Blackboard installations.

If you plan to share this tool with other administrators or instructors, consider reviewing your institution's policy for deploying custom scripts and tools.

---
