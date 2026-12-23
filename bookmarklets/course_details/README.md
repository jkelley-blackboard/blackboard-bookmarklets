# Course Details Bookmarklet

This bookmarklet adds a 🛈 icon next to each course on the **Admin > Courses > Courses** page in Blackboard LMS. Hover over an icon to see details the list doesn't show, such as the course's UUID, Ultra status and term, or click it to copy them. It only reads data.

---

## Features

- Adds a 🛈 icon beside each Course ID on the page
- Loads a course's details when you hover over its icon
- Copies the details to the clipboard when you click the icon
- Remembers the details it has loaded, so hovering again doesn't repeat the request
- Removes the icons with a **Clear Icons** button

Each icon shows:

| Group | Details |
|---|---|
| Identifiers | Course ID, external ID, primary key, UUID |
| Description | Name, description, organization or course |
| Settings | Ultra status, term ID, availability and duration, enrollment type, guests, observers, closed when complete, forced locale |
| Dates and link | Created, modified, external access URL |

---

## Installation

1. Open the [bookmarklets page](https://jkelley-blackboard.github.io/blackboard-bookmarklets).
2. Find **Bb Course Details** under **Enhanced Display**.
3. Drag its green button to your browser's bookmarks bar, or use **Copy code** and paste it as a new bookmark's URL.

---

## Usage

1. Sign in to Blackboard LMS as an administrator.
2. Go to **Admin > Courses > Courses** and search for the courses you want.
3. Click the **Bb Course Details** bookmark. A 🛈 icon appears next to each Course ID.
4. Hover over an icon to load that course's details.
5. To copy the details, click the icon. It changes to ✅ for a moment.
6. To remove the icons, click **Clear Icons** at the top right.

### Notes & Troubleshooting

- The icons are added only to the courses on the current page. After you move to another page of results, run the bookmarklet again.
- "iframe not found" or "only works on /webapps/blackboard/execute/courseManager" means you're on another page. Go to **Admin > Courses > Courses**.
- "No course links found" means the list is empty. Search for a course first.
- "Error fetching course info" means the request failed. Check that you're still signed in and that your role can view the course.

---

## File Structure

```
course_details/
├── course_details_bookmarklet.js          # Readable source
├── course_details_bookmarklet.min.bk.js   # Minified bookmarklet
└── README.md                              # This file
```

---

## Development / Implementation Notes

- The tool runs in the `bb-base-admin-iframe` frame.
- Details come from `GET /learn/api/public/v3/courses/courseId:{courseId}`, using your current session.

---

## Security & Disclaimer

This bookmarklet is **experimental** and provided **as-is**, without warranty or official support. Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not be compatible with older or heavily customized Blackboard installations.

If you plan to share this tool with other administrators or instructors, consider reviewing your institution's policy for deploying custom scripts and tools.

---
