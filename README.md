# PyPath · Python Backend Developer Hub

[GitHub Pages mirror](https://heyarphere.github.io/pythonmaster/) · [Open the Python editor](https://heyarphere.github.io/pythonmaster/?editor=1) · [Explore resources](https://heyarphere.github.io/pythonmaster/#resources) · [Try the HTTP lab](https://heyarphere.github.io/pythonmaster/#lab)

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
2. Enable Email and Confirm email, then follow the dual-host allow-list below.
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

Use config.js for the project URL and browser publishable key only. Never commit OAuth secrets or service credentials. Enable Email and Confirm email in Supabase Auth. Follow the dual-host URL settings below. Keep the confirmation URL in the email templates. Configure SMTP, provider rate limits and email OTP expiry (at least 300 seconds) in Supabase. The one-minute UI cooldown does not set token expiry. Use the latest unused link. PKCE exchanges require the requesting browser. Test with a disposable account before rollout.

## Course maintenance and testing

Use the repository root for GitHub Pages. Run `npm run build` with Node and Python 3.10+ to refresh public GitHub API snapshots, render `course.json`, and rebuild the catalogs, reading guides and sitemap. No API token is used. GitHub rate limits or missing stats show as unavailable. Use `python scripts/course.py` followed by `python scripts/catalog.py` for an offline rebuild from saved stats. Run `npm run check:links` before committing. The alternative Sites worker uses `npm run build:worker`. Keep `learn-*.html` redirects for existing bookmarks. Canonical course pages are in `lessons/`. Edit scripts/repos.txt, scripts/projects.txt, library.json and planner-library.json to update the public catalogs. Keep lesson UUIDs stable. Supabase records with matching IDs override bundled values. Admin-only additions have ?lesson=UUID routes until added to the snapshot. Remove retired content from both the snapshot and database, and remove the retired generated page. curriculum.json remains the compatibility map for 48 legacy planner topics. No planner data migration is required.

Run `python -m http.server 8791 --bind 127.0.0.1`. In a second terminal, with Chrome and the Python playwright package installed, run `python scripts/test_pages.py` and `python scripts/test_auth.py`. The second suite mocks Supabase. Use `node scripts/check-student.mjs` for the planner adapter. See AUDIT.md for manual release checks.

Use Ctrl/Cmd+K to find topics, resources and tools. Guest course progress and the guest planner have separate local stores. Course bookmarks, review dates, streaks and lesson notes stay on the current browser under the workspace ID. Use the signed-in planner for synchronized notes. Anyone with access to the browser profile could read local data. Keep private details out of snippets and local notes. Editor buffers survive lesson switches within the current document only.

Run `supabase/assessed-awards.sql` once after `public-profile.sql`. Only server-graded passes count toward course completion. Prior awards remain labelled legacy self-reported. Reading marks and planner checklists never count. All 74 lessons have five questions and a dedicated exercise. Existing passes and verification IDs remain valid. For a new deployment apply supabase/batch1.sql after assessed-awards.sql and restore the private pypath_private.batch1 table through a trusted database connection. Next, apply `supabase/batch2.sql` with the private JSON array of [UUID, keys, inputs, outputs] rows supplied through the transaction-local `pypath.batch2_seed` setting. Apply `supabase/batch3.sql` next using the same format with a separate `pypath.batch3_seed` setting in that migration transaction. Supply the 12 Batch 4 rows using `pypath.batch4_seed` in the transaction that runs `supabase/batch4.sql`. Finally apply `supabase/upgrade20.sql` with the 20 earlier lesson rubrics in `pypath.upgrade20_seed` using the same transaction pattern. The public repository intentionally omits private fixtures. Each UUID needs keys (five zero-based indices), inputs (sample followed by hidden cases) and outputs (expected results in order). Keep course.json assessment questions, examples and private rubrics aligned. Each batch uses the versioned snapshot for graded content. Missing rubrics fail closed. Neither route proves authorship or identity. Claim an award first, then use Publish profile to share the name, UUID and issue date. Disable sharing revokes public display. Existing name-and-ID verification remains available. Offline reading begins after service worker installation; account, diagram and execution services require connectivity. Bump the service worker cache version when changing the shell list.

## Deploying to Cloudflare Pages

Production target **https://pypath-9ue.pages.dev/**. The links above stay on GitHub during migration. The default checkout remains a working GitHub Pages site. The static Pages build is independent of the older worker edition.

1. In Cloudflare Workers & Pages choose **Create application → Pages → Connect to Git**. Authorize GitHub access to `heyarphere/pythonmaster`, select it and use branch `main`. Request project name `pypath`. Check the assigned pages.dev hostname before changing auth. No custom domain is needed.
2. Set framework preset **None**, leave root directory at the repository root, set build command `python scripts/pages.py && node scripts/check-links.mjs dist` and output directory `dist`. Use Python 3.10+ and Node 20+. No package installation, private seed files, Supabase secrets or worker bindings are needed.
3. Set these environment variables for both production and trusted preview builds. Set SITE_ORIGIN explicitly for this assigned domain. Build defaults live in `hosting.json`. A bare `python scripts/pages.py` uses the GitHub target. Run builds from the repo root. The command replaces the generated dist directory.

| Variable | Cloudflare production and preview | GitHub mirror |
|---|---|---|
| SITE_TARGET | cloudflare | github (default) |
| SITE_ORIGIN | https://pypath-9ue.pages.dev | https://heyarphere.github.io |
| SITE_BASE | / | /pythonmaster/ |

4. Save and deploy. Keep the production origin for preview SEO. The login callback follows the actual browser host. Restrict preview access and only authorize specific trusted previews. Do not give untrusted forks production auth access. If the assigned domain differs, update SITE_ORIGIN and both providers before testing.
5. Check the deployment URL, sitemap, robots, one legacy UUID and an unknown URL. Run `curl -I https://pypath-9ue.pages.dev/` and repeat for `sw.js`. Expect no-cache, CSP, nosniff, frame denial, referrer and permissions policies. Only content-addressed files under assets/versioned receive immutable caching. Query versions such as ?v=upgrade20 do not make filenames immutable.
6. Roll back via the project's **Deployments** list by selecting a previous successful production deployment and choosing rollback. Revert the faulty commit before the next automatic build. During rollback keep both callback origins enabled.

### Authentication on both hosts

- Supabase Authentication → URL Configuration. Keep **Site URL** at `https://heyarphere.github.io/pythonmaster/` during validation. At cutover set it to `https://pypath-9ue.pages.dev/`. Add these exact **Redirect URLs** before testing and keep existing unexpired email link destinations.
  - `https://pypath-9ue.pages.dev/`
  - `https://heyarphere.github.io/pythonmaster/index.html`
  - `https://heyarphere.github.io/pythonmaster/`
  - For local development only, `http://127.0.0.1:8791/index.html`. For any trusted Cloudflare preview, add its exact HTTPS origin with a trailing slash. Avoid wildcard hosts.
- Keep Supabase email confirmation and reset templates using the generated confirmation URL. Keep Email and Google enabled. Configure the Google web client ID and secret only in Supabase's Google provider. Do not put secrets in Pages.
- Google Cloud → Google Auth Platform → Clients → web client. Authorized JavaScript origins are `https://pypath-9ue.pages.dev` and `https://heyarphere.github.io` (no paths), plus `http://127.0.0.1:8791` only if needed. Add the exact origin of each approved preview if required. The authorized redirect URI is **`https://aanxveworwcbwbcmkrnx.supabase.co/auth/v1/callback`**. Supabase exchanges Google's code and returns to the app. If the consent screen is in testing, add the test users. Check any provider or SMTP restrictions separately.
- The site CSP derives the Supabase host from config.js. No new database, CORS proxy or service role is required. Guest storage, sessions and offline caches belong to each origin. Sign in again on the new site and confirm sync before retiring the old one.

### Mirror and release checks

Leave GitHub Pages publishing main from the repository root. Cloudflare builds in dist without rewriting that checkout. After cutover you can instead publish a separate GitHub Pages branch containing a redirect page and a matching 404.html. Map the old prefix to the new root, preserve the remaining path, query and fragment, and use a fixed trusted destination. Keep the old auth callback alive until outstanding links expire. Retire the old service worker at its original URL before replacing the mirror.

Run `python scripts/test_deploy.py` with Playwright and Chrome. For the additional CSP check set PYODIDE_DIR, CODEMIRROR_DIR and SUPABASE_JS_DIR to the unpacked npm package directories for pyodide@0.27.7, codemirror@5.65.16 and @supabase/supabase-js@2.49.4 respectively. It serves those packages locally at their CDN URLs with mock REST responses. The two-release simulation runs even without these packages.

## Manual launch checklist

Use a test learner and two independent browser profiles on the deployed Pages URL.

- [ ] Sign up, follow the email confirmation, sign in, reload and sign out. Confirm that a second account cannot see the first learner’s data.
- [ ] Request a password reset, open the newest link in the requesting browser, set matching passwords of at least eight characters and sign in again. A reused or expired link must offer recovery without a usable password form.
- [ ] Save a note, flashcard and project milestone on device A. Reopen the same account on B, confirm all three, then change a different field on each device and check convergence after reconnecting.
- [ ] Confirm reading alone does not unlock a certificate. With a completed test account, claim an award, verify its ID and exact name in a second browser, then check a wrong name is rejected. Check that older self-reported awards show their legacy label.
- [ ] In Supabase **Authentication → Sign In / Providers → Email**, enable **Prevent use of leaked passwords** and save on an eligible plan. [Supabase password security](https://supabase.com/docs/guides/auth/password-security) requires Pro or above. This switch is independent of the minimum length.

## Compact learning events

Apply `supabase/compact.sql` once after `supabase/learning-events.sql` on a disposable database first. Run `psql -v ON_ERROR_STOP=1 -f scripts/test_compact.sql` with fixture privileges. It rolls back the test account. Review a backup and the dry-run count before using a live database.

From a signed-in client, call `await db.rpc('compact_learning_events')` and check both data and error. The default and explicit null are previews. Only `await db.rpc('compact_learning_events', {dry_run:false})` moves rows. Repeat the preview to confirm zero candidates if no new writes arrived. Do not schedule this automatically.

The function takes the caller from auth.uid(). Per item it keeps the greatest (stamp, id), including null values, matching sync.js. It serializes compactions per owner. Concurrent appends wait for a future pass to be considered. Older rows move in one statement to learning_events_archive, readable only by the owner through RLS. Exact retries can be compacted again. A conflicting archived UUID aborts the transaction. Archiving reduces sync traffic, not database storage. Account deletion cascades to both tables.

To restore one owner, pause compaction and run the following as a database administrator in psql with the owner UUID supplied via `-v owner=...`. Existing IDs are left intact. Keep the archive until you verify the restored values.

```sql
insert into public.learning_events(user_id,id,item,value,stamp)
select user_id,id,item,value,stamp from public.learning_events_archive
where user_id=:'owner'::uuid on conflict(user_id,id) do nothing;
```

## Editing the reference library

Edit `scripts/reference.txt` and run `python scripts/catalog.py`. The interview bank also pulls the eight original prompts from PyPath.html. Keep English keys identical across `i18n/en.json` and `i18n/hinglish.json`. The site's shared theme script uses English when a translation is missing and saves a separate choice per account and guest in browser storage.

## Repository study guides

Edit `scripts/learning.json` for the guided collection. Use a lesson slug, a one-based project number and a zero-based category from `scripts/repo_hub.py`. Keep published names stable because guide URLs and save keys derive from them.

Run `python scripts/stats.py --learning` separately from the library refresh. It checks public GitHub metadata, archive status, license and the study file. If GitHub cannot classify the license, read it and pin the reviewed file, label and SHA-256 in the review field. Failures leave the previous snapshot intact. Review changed paths, license text and last-push dates before publishing. Builds read the committed snapshots without GitHub credentials.

Run `python scripts/course.py`, then `python scripts/catalog.py` and `npm run check:links`. Test saving a guide, filtering Saved only, reloading, and looking up a full owner/repo name. Signed-in saves use the existing learning_events channel. Guests save on the current device.

## Coding challenges

Open Study tools → Coding challenges or use the Practice Bank link. Choose Python or Backend to implement `solve(data)`. Choose SQL to submit a single SQLite SELECT or WITH query against five datasets. Run example checks the first public case. Submit solution runs the full public set in a new Python worker. Only completed test reports count as submissions. Examples, timeouts, stops and Python initialization or syntax failures do not affect acceptance. Drafts and statistics are specific to this browser and origin.

Edit tasks in `resources/arena.js` and the page template in `scripts/arena.inc`, then rebuild with the course and catalog scripts. Keep problem IDs stable. With Playwright, Chrome and PYODIDE_DIR pointing to the unpacked Pyodide 0.27.7 package, set SQLJS_DIR to the sql.js 1.13.0 dist folder and run `python scripts/test_arena.py`. It starts a local server and exercises the actual worker at 360px. These practice checks cannot issue awards.

### Problem directory

The directory has 20 problems each for Python, SQL and Backend. Search within a subject, filter by difficulty and progress, or save a problem locally. The problem numbers are display labels. Preserve stable string IDs for drafts and progress. The 18 earlier problems live in resources/arena.js and resources/problems.js. Edit scripts/bank.py for the additional 42, then run scripts/course.py and scripts/catalog.py in order. Generated resources/bank.js contains public cases. Keep credentials, private assessments and student code out of the generator. Set ARENA_TRACK to Python, SQL or Backend to run one subject in scripts/test_arena.py.
