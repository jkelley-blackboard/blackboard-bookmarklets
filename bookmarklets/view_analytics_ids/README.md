# Analytics IDs Bookmarklet

This bookmarklet highlights the elements on a Blackboard LMS page that have an analytics ID, and copies an ID when you click it. Use it to find out what an element is called in Illuminate: the IDs match the `objectId` field in the `CDM_TLM.ultra_events` view, for example `"objectId": "ai.chat.chat.controls.send"`.

---

## Features

- Outlines every element that has a `data-analytics-id` or `analytics-id` attribute
- Shows the analytics ID when you hover over a highlighted element
- Copies the ID to the clipboard when you click the element
- Includes elements inside page frames, such as Original experience pages shown in Ultra
- Turns the hover labels off and on with a button at the top right

---

## Installation

1. Open the [bookmarklets page](https://jkelley-blackboard.github.io/blackboard-bookmarklets).
2. Find **Bb Analytics IDs** under **Enhanced Display**.
3. Drag its green button to your browser's bookmarks bar, or use **Copy code** and paste it as a new bookmark's URL.

---

## Usage

1. Open any Blackboard LMS page, and wait for it to finish loading.
2. Click the **Bb Analytics IDs** bookmark. Elements with an analytics ID get a dashed green outline.
3. Hover over an element to see its ID.
4. To copy the ID, click the element. "Copied!" appears for a moment.
5. To hide the hover labels, click **Disable Tooltips** at the top right.
6. To remove the outlines, refresh the page.

### Notes & Troubleshooting

- Clicking an element also does what it normally does, so a link still opens and a button still acts. Take care with buttons that submit or delete.
- Elements that appear after you run the bookmarklet, such as a panel you open, aren't highlighted. Refresh the page, open the panel, then run it once.
- A page with frames gets one tooltip button for each frame.
- Content from other sites, such as an LTI tool, can't be highlighted because the browser blocks access to it.
- Bookmarks saved before December 23, 2026 skip all frames. Replace them with the current version.

---

## File Structure

```
view_analytics_ids/
├── blackboard_analytics_id_hover_bookmarklet.js          # Readable source
├── blackboard_analytics_id_hover_bookmarklet.min.bm.js   # Minified bookmarklet
└── README.md                                             # This file
```

---

## Development / Implementation Notes

- `processDocument()` calls itself for each `iframe` and `frame` it can read, and ignores the ones the browser blocks.
- Copying uses `navigator.clipboard.writeText()`, which needs an HTTPS page.

---

## Security & Disclaimer

This bookmarklet is **experimental** and provided **as-is**, without warranty or official support. Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not be compatible with older or heavily customized Blackboard installations.

If you plan to share this tool with other administrators or instructors, consider reviewing your institution's policy for deploying custom scripts and tools.

---
