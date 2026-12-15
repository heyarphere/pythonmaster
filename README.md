# PyPath

Python backend learning dashboard for multiple learners. The app contains eight phases, 74 course lessons, exercises, project milestones, quizzes, a cumulative test, study planning, time logs, notes, interviews and a final checklist.

Visit [the PyPath website](https://heyarphere.github.io/pythonmaster/) to explore the curriculum and try a sample lesson before opening the dashboard.

## Public website and Supabase accounts

Open the [course](https://heyarphere.github.io/pythonmaster/) and choose **Student login** to create an email/password account. Use your full name, confirm the address if prompted, then sign in. Expand a phase, open a lesson and choose **Mark lesson complete**. The same account loads the saved checklist on another device. Returning to a tab refreshes its data.

The [admin panel](https://heyarphere.github.io/pythonmaster/admin.html) opens for the verified owner account. It lists students, their email addresses registration dates and the last successful login in the viewer's time zone. An account awaiting its first login shows “No sign-in yet”. The editor supports adding, editing, moving and deleting lessons or phases. Deleting a phase also removes its lessons and their completion records. Content comes from the database so curriculum edits appear without a GitHub deployment.

### Lesson workspace

Open a topic in the course roadmap. Run the starter code or edit it, then use **Run Code** or Ctrl+Enter. Each run starts a new browser worker. Stop ends that worker, Reset restores the lesson example, and Clear Output clears the console. The first run downloads Pyodide. Server and cloud examples model concepts with Python locally. CodeMirror and Mermaid load from a CDN.

The course uses live Supabase rows. The planner retains its original 48-topic schedule and maps those topics by UUID. Keep curriculum.json as the original planner mapping. New lessons appear in the course roadmap. The admin panel also manages the searchable resource directory.

### Storage

| Feature | Where it is stored |
| --- | --- |
| Email/password identity and session | Supabase Auth |
| Student ID, name, email and last successful login | Supabase PostgreSQL, `profiles` |
| Published phases, lessons, exercises and examples | Supabase PostgreSQL, `lessons` |
| Account lesson checklist | Supabase PostgreSQL, `user_progress` |
| Daily planner, time logs, notes, quizzes and prior checklists | Supabase study_fields for signed-in learners, browser storage in guest mode |
| Color preference | Browser local storage |

The course stores a completion against stable lesson and user IDs. PostgreSQL enforces student isolation and owner permissions even for direct API requests. Supabase Auth manages passwords. A trigger copies names, emails and real sign-in timestamps into the roster. Restore an exported JSON backup in Study settings to transfer earlier work.

### Reusing this source in another project

1. For a fresh Supabase project run `supabase/schema.sql`, supabase/quizzes.sql and supabase/hub.sql in that order once in the SQL Editor. The connected PyPath project has already applied it. Set the owner email in the SQL before running it for a different site.
2. In Authentication, enable email/password and email confirmation. In URL Configuration, set **Site URL** to your public site and add its full `index.html` URL under **Redirect URLs**. For this deployment these URLs are `https://heyarphere.github.io/pythonmaster/` and `https://heyarphere.github.io/pythonmaster/index.html`. The site also works by opening it directly after email verification.
3. Configure your own email sender for public student confirmations in [SMTP settings](https://supabase.com/docs/guides/auth/auth-smtp). The default sender restricts recipients to the project organization's team.
4. In `supabase-client.js` enter the project URL and **publishable** key from Supabase Connect. Keep privileged keys server-side. Publish the repository root to GitHub Pages. For local development, serve the repository root over HTTP, for example `python -m http.server 8000`.
5. Create and verify the owner account using the configured email, then visit `admin.html`.

The main entry points are `index.html`, `style.css`, `app.js` and `admin.html`. Admin actions live in `admin.js`; login and database configuration are shared via `supabase-client.js`. The head script `theme.js` restores a learner's color preference before the first paint. The public course previews `curriculum.json` while loading the database. Only database-backed lessons accept new account completions.

## ChatGPT Sites edition

When deployed with public Site access, anyone can open the sign-in page. Each learner signs in with a ChatGPT account, and PyPath saves their study plan, notes and progress under that account. The dashboard uses the authenticated account ID from Sites to select the learner's records. Sign out from Settings. To bring over work from the offline edition, export a JSON backup there and use Restore backup from Settings after signing in.

## Standalone use

Open PyPath.html in a normal Chrome or Edge window. Keep the file in the same location and use the same browser profile. Settings lets you export and restore a JSON backup. Export before clearing browser data, moving or replacing the file, or switching devices. Private browsing may discard your progress. Learning content and tracking work locally. External learning resources need an internet connection.

## Project structure

- worker/index.js contains the page, curriculum, client interactions and API handler.
- drizzle/0000_study.sql creates the per-learner storage table.
- .openai/hosting.json defines the Site identity and the DB binding.
- scripts/preview.mjs runs an isolated in-memory local demo on loopback with a test identity.
- scripts/check.mjs exercises the dashboard and API with simulated browser events and SQLite.

## Development

Use Node.js 24 or later. No package installation is necessary.

```sh
node scripts/build.mjs
node scripts/validate-artifact.mjs
node scripts/check.mjs
node scripts/check-student.mjs
node scripts/preview.mjs
```

The preview resets when its process stops. Production uses authenticated identity from Sites and stores study data in D1. Use the original Site project for publishing through Sites, with public access for the sign-in page. Sites handles sign-in and sign-out. Keep the preview server on loopback.

## Progress

Roadmap completion measures checked topics. Completing a planned activity alone leaves mastery to the learner. Study time, the daily streak and the weekly activity chart use actual time entries. Weekly targets are in minutes, starting Monday, with the calendar based on India Standard Time.
