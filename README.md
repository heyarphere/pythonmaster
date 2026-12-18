# PyPath · Python Backend Developer Hub

[Start learning](https://heyarphere.github.io/pythonmaster/) · [Open the Python editor](https://heyarphere.github.io/pythonmaster/?editor=1) · [Explore resources](https://heyarphere.github.io/pythonmaster/#resources) · [Try the HTTP lab](https://heyarphere.github.io/pythonmaster/#lab)

Learn backend development by reading a short explanation, tracing a diagram and running Python in your browser. The roadmap has **8 phases and 74 lessons**, from your first Python data structures to designing production services.

## Try your first program

Open **Code Editor** from the navigation bar or homepage. Replace the example in `main.py` with this small model of an API response.

```python
import json

def get_lesson(lesson_id):
    lessons = {1: "Core Python", 2: "HTTP"}
    if lesson_id in lessons:
        return 200, {"title": lessons[lesson_id]}
    return 404, {"error": "Lesson not found"}

status, body = get_lesson(1)
print(status, json.dumps(body))
```

Click **Run Code** or press **Ctrl + Enter** on Windows and Linux or **⌘ + Enter** on Mac. Expect `200 {"title": "Core Python"}`. Change `1` to `99` in the call and run it again. Which branch produces the 404?

The first run downloads Pyodide. Each run starts a fresh Python worker, so include all the imports you need. **Stop** interrupts a run, **Clear Output** empties the console and **Reset** restores the starter code. Your draft survives closing the editor. Use **Copy** before reloading or leaving the page.

## Learning roadmap

| Phase | Topics | Practice goal |
| --- | --- | --- |
| 01 · Core Python | Collections, functions, classes and type hints | Model a lesson as a dictionary |
| 02 · Web fundamentals | HTTP, REST, headers and JSON | Trace a request through the HTTP lab |
| 03 · Frameworks | FastAPI, Django, Flask and validation | Design a course endpoint |
| 04 · Databases | PostgreSQL, SQLAlchemy, indexes and Redis | Choose an index for a progress query |
| 05 · Authentication | Password hashing, JWT and OAuth2 | Explain how a user signs in |
| 06 · Async Python | Asyncio, Celery and queues | Decide which work can run in the background |
| 07 · Deployment | Docker, CI/CD and cloud hosting | Plan a release pipeline |
| 08 · System design | Testing, monitoring and load balancing | Sketch a service that handles more traffic |

### Study workflow

1. Choose a topic in the [roadmap](https://heyarphere.github.io/pythonmaster/#roadmap). Read the explanation and follow the Mermaid diagram alongside the practice editor.
2. Change the starter code, predict the result and run it. Server and cloud examples simulate concepts locally. The browser does not start a public server.
3. Answer the quiz and check your progress. Use the filterable library for video lessons, documentation and certification guides.
4. Open **Study planner** to schedule practice, log minutes, keep notes and track project milestones. Finish with interview practice, the cumulative test and the job-ready checklist.

The CodeMirror editor includes syntax highlighting, line numbers, four-space indentation and matching brackets. The editor and diagrams follow the site's dark or light theme.

## Public website and Supabase accounts

Open the [course](https://heyarphere.github.io/pythonmaster/) and choose **Sign in** to create an email/password account. Use your full name, confirm the address if prompted, then sign in. Expand a phase, open a lesson and choose **Mark as read** to save reading status. Pass the quiz or graded exercise to earn 10 XP. The same account loads the saved checklist on another device. Returning to a tab refreshes its data.

The [admin panel](https://heyarphere.github.io/pythonmaster/admin.html) opens for the verified owner account. Search by name or email. The roster lists students, their email addresses, registration dates and the last successful login in the viewer's time zone. An account awaiting its first login shows “No sign-in yet”. The editor supports adding, editing, moving and deleting lessons or phases. Deleting a phase also removes its lessons and their completion records. Content comes from the database so curriculum edits appear without a GitHub deployment.

### Course and planner data

The course uses live Supabase rows. The planner retains its original 48-topic schedule and maps those topics by UUID. Keep curriculum.json as the original planner mapping. New lessons appear in the course roadmap. The admin panel also manages the searchable resource directory.

### Storage

| Feature | Where it is stored |
| --- | --- |
| Email/password identity and session | Supabase Auth |
| Student ID, name, email and last successful login | Supabase PostgreSQL, `profiles` |
| Published phases, lessons, exercises and examples | Supabase PostgreSQL, `lessons` |
| Account reading marks | Supabase PostgreSQL, `user_progress` |
| Daily planner, time logs, notes, quizzes and prior checklists | Supabase study_fields for signed-in learners, browser storage in guest mode |
| Resource and certification directory | Supabase PostgreSQL, `resources` |
| Standalone editor draft | Current browser tab until reload |
| Color preference | Browser local storage |

The course stores a completion against stable lesson and user IDs. PostgreSQL enforces student isolation and owner permissions even for direct API requests. Supabase Auth manages passwords. A trigger copies names, emails and real sign-in timestamps into the roster. Restore an exported JSON backup in Study settings to transfer earlier work.

### Reusing this source in another project

1. For a fresh Supabase project run `supabase/schema.sql`, `supabase/quizzes.sql`, `supabase/hub.sql`, `supabase/awards.sql`, `supabase/google-profile.sql` and `supabase/public-profile.sql`, then `supabase/resource-links.sql` in that order once in the SQL Editor. The connected PyPath project has already applied it. Set the owner email in the SQL before running it for a different site.
2. In Authentication, enable email/password and email confirmation. In URL Configuration, set **Site URL** to your public site and add its full `index.html` URL under **Redirect URLs**. For this deployment these URLs are `https://heyarphere.github.io/pythonmaster/` and `https://heyarphere.github.io/pythonmaster/index.html`. The site also works by opening it directly after email verification.
3. Configure your own email sender for public student confirmations in [SMTP settings](https://supabase.com/docs/guides/auth/auth-smtp). The default sender restricts recipients to the project organization's team.
4. In `config.js` enter the project URL and **publishable** key from Supabase Connect. Keep privileged keys server-side. Publish the repository root to GitHub Pages. For local development, serve the repository root over HTTP, for example `python -m http.server 8000`.
5. Create and verify the owner account using the configured email, then visit `admin.html`.

The main entry points are `index.html`, `style.css`, `app.js` and `admin.html`. Admin actions live in `admin.js`; login and database configuration are shared via `supabase-client.js`. The head script `theme.js` restores a learner's color preference before the first paint. The public course previews `course.json` while loading the database. Only database-backed lessons accept new account completions.

## ChatGPT Sites edition

When deployed with public Site access, anyone can open the sign-in page. Each learner signs in with a ChatGPT account, and PyPath saves their study plan, notes and progress under that account. The dashboard uses the authenticated account ID from Sites to select the learner's records. Sign out from Settings. To bring over work from the offline edition, export a JSON backup there and use Restore backup from Settings after signing in.

## Standalone use

Open PyPath.html in a normal Chrome or Edge window. Keep the file in the same location and use the same browser profile. Settings lets you export and restore a JSON backup. Export before clearing browser data, moving or replacing the file, or switching devices. Private browsing may discard your progress. Learning content and tracking work locally. External learning resources need an internet connection.

## ChatGPT Sites project structure

- worker/index.js contains the page, curriculum, client interactions and API handler.
- drizzle/0000_study.sql creates the per-learner storage table.
- .openai/hosting.json defines the Site identity and the DB binding.
- scripts/preview.mjs runs an isolated in-memory local demo on loopback with a test identity.
- scripts/check.mjs exercises the dashboard and API with simulated browser events and SQLite.

## ChatGPT Sites development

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

## Pages authentication

Use config.js for the project URL and browser publishable key only. Never commit OAuth secrets or service credentials. Enable Email and Confirm email in Supabase Auth. Set the site URL to https://heyarphere.github.io/pythonmaster/ and allow https://heyarphere.github.io/pythonmaster/index.html plus http://127.0.0.1:8791/index.html for local tests. Keep the confirmation URL in the email templates. Configure SMTP, provider rate limits and email OTP expiry (at least 300 seconds) in Supabase. The one-minute UI cooldown does not set token expiry. Use the latest unused link. PKCE exchanges require the requesting browser. Test with a disposable account before rollout.

## Course maintenance and testing

Use the repository root for Pages. Run `npm run build` with Node and Python 3.10+ to refresh public GitHub API snapshots, render `course.json`, and rebuild the catalogs, reading guides and sitemap. No API token is used. GitHub rate limits or missing stats show as unavailable. Use `python scripts/course.py` followed by `python scripts/catalog.py` for an offline rebuild from saved stats. Run `npm run check:links` before committing. The alternative Sites worker uses `npm run build:worker`. Keep `learn-*.html` redirects for existing bookmarks. Canonical course pages are in `lessons/`. Edit scripts/repos.txt, scripts/projects.txt, library.json and planner-library.json to update the public catalogs. Keep lesson UUIDs stable. Supabase records with matching IDs override bundled values. Admin-only additions have ?lesson=UUID routes until added to the snapshot. Remove retired content from both the snapshot and database, and remove the retired generated page. curriculum.json remains the compatibility map for 48 legacy planner topics. No planner data migration is required.

Run `python -m http.server 8791 --bind 127.0.0.1`. In a second terminal, with Chrome and the Python playwright package installed, run `python scripts/test_pages.py` and `python scripts/test_auth.py`. The second suite mocks Supabase. Use `node scripts/check-student.mjs` for the planner adapter. See AUDIT.md for manual release checks.

Use Ctrl/Cmd+K to find topics, resources and tools. Guest course progress and the guest planner have separate local stores. Course bookmarks, review dates, streaks and lesson notes stay on the current browser under the workspace ID. Use the signed-in planner for synchronized notes. Anyone with access to the browser profile could read local data. Keep private details out of snippets and local notes. Editor buffers survive lesson switches within the current document only.

Run `supabase/assessed-awards.sql` once after `public-profile.sql`. Only server-graded passes count toward course completion. Prior awards remain labelled legacy self-reported. Reading marks and planner checklists never count. All 74 lessons have five questions and a dedicated exercise. Existing passes and verification IDs remain valid. For a new deployment apply supabase/batch1.sql after assessed-awards.sql and restore the private pypath_private.batch1 table through a trusted database connection. Next, apply `supabase/batch2.sql` with the private JSON array of [UUID, keys, inputs, outputs] rows supplied through the transaction-local `pypath.batch2_seed` setting. Apply `supabase/batch3.sql` next using the same format with a separate `pypath.batch3_seed` setting in that migration transaction. Supply the 12 Batch 4 rows using `pypath.batch4_seed` in the transaction that runs `supabase/batch4.sql`. Finally apply `supabase/upgrade20.sql` with the 20 earlier lesson rubrics in `pypath.upgrade20_seed` using the same transaction pattern. The public repository intentionally omits private fixtures. Each UUID needs keys (five zero-based indices), inputs (sample followed by hidden cases) and outputs (expected results in order). Keep course.json assessment questions, examples and private rubrics aligned. Each batch uses the versioned snapshot for graded content. Missing rubrics fail closed. Neither route proves authorship or identity. Claim an award first, then use Publish profile to share the name, UUID and issue date. Disable sharing revokes public display. Existing name-and-ID verification remains available. Offline reading begins after service worker installation; account, diagram and execution services require connectivity. Bump the service worker cache version when changing the shell list.
