# Bulk Unenroll

Finds a user in Blackboard LMS, lists all of their course enrollments grouped by term, and disables or deletes the ones you select. It is useful when a faculty member leaves or changes departments and has to come out of many courses at once. Disable is the default because it keeps grades and can be undone; Delete is permanent and asks for a typed confirmation.

> ⚠ **This tool changes live data and can permanently remove it.** Changes apply immediately, with your own account and privileges. **Delete** removes the enrollment together with the user's grades and attempts in that course, and it cannot be undone. Use **Disable** unless you are certain, and try the tool in a test environment first.

Based on an idea by Nate Lison, shared with the Blackboard community.

---

## Features

- Finds users by username or last name
- Lists every enrollment by term, with the course, role, data source and availability
- Filters by course, term, data source or role, with checkboxes for one course, a whole term or everything shown
- **Disable:** makes the enrollment unavailable and keeps the user's grades
- **Undo disable:** restores the last disable run to its earlier availability
- **Delete:** permanently removes the enrollment after you review the list and type `DELETE`
- Shows the result for each course as it happens, with a **Stop** button
- Downloads a CSV file of every change attempted, including the ones that failed

---

## Installation

1. Open the live docs page: https://jkelley-blackboard.github.io/blackboard-bookmarklets
2. Find **Bb Bulk Unenroll** under **Other Tools**.
3. Drag it to your bookmarks bar (or copy the code into a new bookmark's URL field).

---

## Usage

1. Sign in to Blackboard LMS as an administrator and open any page.
2. Click the bookmarklet.
3. Enter a username or last name, click **Find**, then click **Select** next to the user.
4. Narrow the list with the filter box or the role menu if you need to.
5. Tick the courses to change.
6. Leave **Disable** selected and click **Disable selected**. To remove the enrollments permanently, choose **Delete**, click **Delete selected**, check the list, type `DELETE` and click **Delete permanently**.
7. Check the **Result** column, then click **Download changes (CSV)** if you want a record.

### Notes & Troubleshooting

- **Only visible courses are changed.** Filtering a course out of the list also unticks it, and switching between Disable and Delete clears every tick.
- **Undo covers the last disable run only.** It is lost when you close the panel, run the bookmarklet again or search for another user. After that, change the enrollment's availability in the course itself.
- **Enrollments managed by a student information system** may refuse the change, or may come back the next time the integration runs. The **Data source** column helps you spot them. Correct those in the source system.
- **Merged courses:** enrollments made through a child course are marked in the list. Test one before changing many.
- **"Failed (403)":** your account doesn't have the privilege to change that enrollment.
- **"Your session has ended":** sign in again and rerun the bookmarklet. Courses already marked Done were changed.
- **An apostrophe at the start of a value in the CSV file:** the tool adds it to values that start like a formula, such as `=`, so a spreadsheet can't run them.
- **User not found:** search by username or last name only, not by first name or email.

---

## File Structure

```
bulk_unenroll/
├── bulk_unenroll_bookmarklet.js          # Readable annotated source
├── bulk_unenroll_bookmarklet.min.bk.js   # Minified bookmarklet
└── README.md                             # This file
```

---

## Development / Implementation Notes

- **Writes need an XSRF token.** The public REST API accepts the browser's session cookie for GET requests, but refuses writes with a 403 ("This request is not associated with a valid session") unless they send an `X-Blackboard-XSRF` header. The token comes from `GET /learn/api/v1/utilities/xsrfToken`, a non-public endpoint that could change in a future release. It is fetched at the start of each run and is never stored or shown.
- **User search:** `GET /learn/api/public/v1/users` with `userName` and with `name.family`, merged by user ID, up to 25 matches for each.
- **Enrollments:** `GET /learn/api/public/v1/users/{userId}/courses?expand=course`, following paging. Term and data source names come from `/terms` and `/dataSources`; if either lookup fails, the ID is shown instead.
- **Disable and undo:** `PATCH /learn/api/public/v1/courses/{courseId}/users/{userId}` with `availability.available` set to `Disabled`, or to the earlier value for undo.
- **Delete:** `DELETE` on the same path.
- **One request at a time**, so a run can be stopped. Closing the panel or rerunning the bookmarklet also stops it after the request in progress.
- **Tested** on release 4001.7.0 with a system administrator account (2026-12-23): disable, undo, delete, a failed change and the CSV contents. Not yet tested with a narrower admin role, merged courses or enrollments managed by a student information system.
- **Attribution:** the workflow (find a user, list enrollments by term, choose Disable or Delete) comes from a tool Nate Lison described to the Blackboard community. The code here was written independently.
- Uses the shared `esc()`, `getUltraTheme()`, `ensurePanel()` and `addBtn()` helpers from [SHARED_FUNCTIONS.md](../../SHARED_FUNCTIONS.md).

---

## Security & Disclaimer

> This bookmarklet is **experimental** and provided **as-is**, without warranty or official support.
> Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not
> be compatible with older or heavily customized Blackboard installations.
>
> If you plan to share this tool with other administrators or instructors, consider reviewing your
> institution's policy for deploying custom scripts and tools.

---
