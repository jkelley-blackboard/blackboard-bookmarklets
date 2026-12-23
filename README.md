# Blackboard Bookmarklets

A collection of **experimental bookmarklets** for Blackboard LMS administrators and support teams.
These lightweight tools run directly in your browser on the relevant Blackboard page, with nothing to install and no browser extension. Each tool works within your own Blackboard permissions, and most need an administrator account.

> ⚠ **Experimental.** These bookmarklets are provided as-is, without warranty or official support from Blackboard. Use at your own risk, and verify behavior in a test environment before using in production. They may break after Blackboard SaaS updates.

---

## 🌐 Live Tool Page

The best place to browse, install, and learn about individual bookmarklets is the **live docs page**:

### **[➡ blackboard-bookmarklets launcher](https://jkelley-blackboard.github.io/blackboard-bookmarklets/)**

From there you can drag any bookmarklet directly to your browser's bookmarks bar, or copy the code to create a bookmark manually.

---

## 📖 What Is a Bookmarklet?

A **bookmarklet** is a small JavaScript program stored as a browser bookmark. When clicked, it executes in the context of whatever page you're currently viewing — in this case, a Blackboard LMS page.

**Why use bookmarklets?**
- No installation or deployment required
- No browser extensions needed
- Easy to share across a team
- Work alongside Blackboard without modifying it

---

## 🗂 Project Structure

Each bookmarklet has its own folder in [`bookmarklets/`](bookmarklets/) and follows a consistent pattern:

```
bookmarklets/
└── bookmarklet-name/
    ├── bookmarklet-name.js          # Readable source
    ├── bookmarklet-name.min.bk.js   # Minified bookmarklet (what the page loads)
    └── README.md                    # Usage instructions for this tool
docs/                                # The live docs page
scripts/                             # Build and check script
```

The live docs page is driven by **`docs/bookmarklets.json`** — a simple registry that maps each tool to its category, label, description, and minified file path. The page fetches and renders this automatically, so the tool listing always stays current.

---

## 🤝 Contributing

Contributions are welcome — new bookmarklets, bug fixes, or improvements to existing tools.

### Adding a new bookmarklet

1. Fork the repository and create a new branch.
2. In `bookmarklets/`, create a folder for your tool following the structure above.
3. Write your bookmarklet as readable source. You create the minified version in step 6.
4. Add a `README.md` in the folder describing what the tool does, which Blackboard page to run it on, and any known limitations.
5. Add an entry to **`docs/bookmarklets.json`**:

```json
{
  "label": "Bb Your Tool Name",
  "description": "One sentence describing what it does",
  "path": "bookmarklets/your-folder/your-tool.min.bk.js",
  "category": "Existing or New Category",
  "lastUpdated": "YYYY-MM-DD"
}
```

   If the tool changes or deletes data, or sets up a deletion, also add a `"warning"` that says what is lost and whether it can be undone. It appears on the tool's card with a ⚠ icon.

6. Run `npm ci` once, then `npm run build` to create the minified file and `npm test` to check it. GitHub runs the same check on every push and pull request.
7. Submit a pull request with a description of the change.

### Bug fixes & improvements

If a bookmarklet breaks after a Blackboard update, please open an issue or submit a fix directly. Include the Blackboard version (if known) and a description of the failure.

### Guidelines

- Keep tools focused on a single task
- Avoid storing or transmitting user data externally
- Follow your institution's IT policies before deploying to a shared team

---

## 📜 License

This software is provided as-is, without warranty or support of any kind. Blackboard retains all rights. See [LICENSE](LICENSE) for details.

---

**Created by** [Jeff Kelley](https://github.com/jkelley-blackboard) · Solutions Engineer, Blackboard
