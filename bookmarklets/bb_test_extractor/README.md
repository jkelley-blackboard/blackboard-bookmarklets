# Test Extractor

Lists the tests in a Blackboard LMS Ultra course and downloads two files for each one you select: the question-level results as a CSV file, and Blackboard's question analysis as a JSON file. It is useful for reviewing how questions performed, or for taking test data into a spreadsheet or another tool.

This is a bulk version of two built-in Blackboard features, [Download assessment results](https://help.anthology.com/blackboard/instructor/en/assessments/questions/question-analysis.html#download-assessment-results) and [Question Analysis](https://help.anthology.com/blackboard/instructor/en/assessments/questions/question-analysis.html), which work on one test at a time.

> **These files contain student data.** The results include student names, usernames, answers and scores. Store and share them according to your institution's policy.

---

## Features

- Finds every test in the course gradebook and leaves out assignments and manual columns
- Extracts one test, several or all of them in one run, with a **Stop** button
- **Results (CSV):** one row per student and question, with the answer, scores and grading status
- **Analysis (JSON):** difficulty, discrimination and other statistics for the test and each question
- Still gives you the results when Blackboard can't produce the question analysis
- Adds the column ID to the file name when two tests would otherwise share one
- Protects spreadsheets from answers that look like formulas

---

## Installation

1. Open the live docs page: https://jkelley-blackboard.github.io/blackboard-bookmarklets
2. Find **Bb Test Extractor** under **Extractors**.
3. Drag it to your bookmarks bar (or copy the code into a new bookmark's URL field).

---

## Usage

1. Sign in to Blackboard LMS with an account that can view the course's gradebook.
2. Open the Ultra course.
3. Click the bookmarklet. The panel lists the course's tests.
4. Select the tests you want and click **Extract selected**.
5. When a test is ready, click **Results (CSV)** or **Analysis (JSON)** under its name, or click **Download all CSV** or **Download all JSON** to get that file for every test that's ready.

### Results file (CSV)

| Column | Description |
|---|---|
| `course_id` | Course ID, as shown in Blackboard |
| `course_name` | Course name |
| `test_name` | Test name |
| `Username`, `Last Name`, `First Name`, `Full Name` | The student |
| `Question ID` | Question number within the test |
| `Question` | Question text |
| `Answer` | The student's answer |
| `Possible Points` | Points available for the question |
| `Auto Score` | Automatically graded score |
| `Manual Score` | Manually assigned score |
| `Grading Status` | For example `Posted` or `Needs Grading` |

Everything after the first three columns comes straight from Blackboard's own export. Rows without a `Question ID` are "Additional Content" blocks in the test.

### Analysis file (JSON)

- **Course and test:** `course_id` and `course_name` (the same values as in the results file), `course_pk` (Blackboard's internal course ID, such as `_123_1`) and `test_name`
- **Summary:** submissions, average score, average duration, and how many questions fall into each difficulty and discrimination band
- **Questions:** type, average score, difficulty, discrimination, standard deviation, standard error and quartile distributions

A statistic of `null` means Blackboard couldn't calculate it, for example because every student gave the same answer.

### Related Blackboard help

The bookmarklet collects the same information you can get in Blackboard one test at a time:

- [Download assessment results](https://help.anthology.com/blackboard/instructor/en/assessments/questions/question-analysis.html#download-assessment-results): the download options and what the results file includes. The bookmarklet uses the "by question and student" format with all attempts.
- [Download Grades from Gradebook](https://help.anthology.com/blackboard/instructor/en/grading/work-offline-with-grade-data/download-grades-from-gradebook.html): see "Download results for a single item" for the results file.
- [Question Analysis](https://help.anthology.com/blackboard/instructor/en/assessments/questions/question-analysis.html): how to run a report and what the statistics mean.

### Notes & Troubleshooting

- **"No attempts to export":** no student has started the test.
- **"No question analysis":** Blackboard usually needs at least one finished attempt. The results file is still available.
- **"It took longer than a minute":** large tests can take a while. Wait a few minutes and extract the test again.
- **Unfinished attempts are included** in the results file.
- **An apostrophe before an answer:** an answer that starts with `=`, `+`, `-` or `@` gets a leading `'`, so a spreadsheet doesn't run it as a formula. Plain numbers are left alone.
- **Only one file downloads:** your browser may ask for permission to download several files. Allow it for your Blackboard site.
- **"Could not read the gradebook":** your account needs access to the course's gradebook.
- **No tests found:** the bookmarklet lists tests that have a gradebook column. It works in Ultra courses only.

---

## File Structure

```
bb_test_extractor/
├── bb_test_extractor_bookmarklet.js          # Readable annotated source
├── bb_test_extractor_bookmarklet.min.bk.js   # Minified bookmarklet
└── README.md                                 # This file
```

---

## Development / Implementation Notes

- **Non-public endpoints.** The tool relies on `/learn/api/v1/` endpoints that could change in a future release:
  - `GET /courses/{id}/gradebook/columns` lists the columns, 200 at a time
  - `GET /courses/{id}/contents/{contentId}` gives the assessment ID
  - `GET /courses/{id}/gradebook/columns/{columnId}/results/export` returns the results
  - `POST`, then `GET`, `/courses/{id}/questionAnalysis/assessments/{assessmentId}` runs and reads the analysis
- **Finding tests:** tests and assignments share the handle `resource/x-bb-assessment`. Only assignments have an `assessmentSubtype`. The public gradebook endpoint leaves both fields out.
- **The one POST** asks Blackboard to run its question analysis, as opening the analysis in the course does. It changes no grades or attempts. It needs the session's XSRF token; see section 7 of [SHARED_FUNCTIONS.md](../../SHARED_FUNCTIONS.md).
- **Export format:** tab-delimited UTF-16 with quoted fields. The parser keeps tabs, line breaks and doubled quotes inside an answer. The CSV is written as UTF-8 with a byte order mark, so Excel reads accented characters correctly.
- **Statistics of -99** are Blackboard's marker for "cannot be calculated" and are written as `null`.
- Uses the shared `esc()`, `getUltraTheme()`, `ensurePanel()`, `addBtn()`, `getXsrfToken()` and `apiWrite()` helpers from [SHARED_FUNCTIONS.md](../../SHARED_FUNCTIONS.md).

---

## Security & Disclaimer

> This bookmarklet is **experimental** and provided **as-is**, without warranty or official support.
> Use at your own risk. It is intended for **Blackboard LMS** (SaaS/Ultra) environments and may not
> be compatible with older or heavily customized Blackboard installations.
>
> If you plan to share this tool with other administrators or instructors, consider reviewing your
> institution's policy for deploying custom scripts and tools.

---
