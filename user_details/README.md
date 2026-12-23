# User Details Bookmarklet

This bookmarklet adds a 🛈 icon next to each user on the **Admin > Users > Users** page in Blackboard LMS. Hover over an icon to see details the list doesn't show, such as the user's UUID, roles and last login, or click it to copy them. It only reads data.

![A user's details shown next to their name on the Users page](screencap.png)

---

## Features

- Adds a 🛈 icon beside each user on the page
- Loads a user's details when you hover over the icon
- Copies the details to the clipboard when you click the icon
- Remembers the details it has loaded, so hovering again doesn't repeat the request
- Removes the icons with a **Clear Icons** button

Each icon shows:

| Group | Details |
|---|---|
| Identifiers | Username, external ID, primary key, student ID, UUID |
| Person | Full name, other name, email, institution email |
| Roles | Institution roles, system roles |
| Dates | Created, last login |

---

## Installation

1. Open the [bookmarklets page](https://jkelley-blackboard.github.io/blackboard-bookmarklets).
2. Find **Bb User Details** under **Enhanced Display**.
3. Drag its green button to your browser's bookmarks bar, or use **Copy code** and paste it as a new bookmark's URL.

---

## Usage

1. Sign in to Blackboard LMS as an administrator.
2. Go to **Admin > Users > Users** and search for the users you want.
3. Click the **Bb User Details** bookmark. A 🛈 icon appears next to each user.
4. Hover over an icon to load that user's details.
5. To copy the details, click the icon. It changes to ✅ for a moment.
6. To remove the icons, click **Clear Icons** at the top right.

### Notes & Troubleshooting

- The details include personal information. Store and share anything you copy according to your institution's policy.
- The icons are added only to the users on the current page. After you move to another page of results, run the bookmarklet again.
- "Go to Admin > Users > Users to run this" means you're on another page.
- "Error fetching user info" means the request failed. Check that you're still signed in and that your role can view the user.

---

## File Structure

```
user_details/
├── user_details_bookmarklet.js          # Readable source
├── user_details_bookmarklet.min.bk.js   # Minified bookmarklet
├── screencap.png                        # Screenshot used in this file
└── README.md                            # This file
```

---

## Development / Implementation Notes

- The tool runs in the `bb-base-admin-iframe` frame.
- Details come from `GET /learn/api/public/v1/users/userName:{userName}`, using your current session.

---

## Security & Disclaimer

This bookmarklet is **experimental** and provided **as-is**, without warranty or official support. Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not be compatible with older or heavily customized Blackboard installations.

If you plan to share this tool with other administrators or instructors, consider reviewing your institution's policy for deploying custom scripts and tools.

---
