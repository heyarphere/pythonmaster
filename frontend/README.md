# PyPath frontend

Run commands from the repository root. Python 3.11+ and Node.js 22+ are recommended. The static build uses the standard libraries and the checked-in repository snapshots.

## Where to edit

| Path under frontend/ | Purpose |
| --- | --- |
| src/index.html, src/app.js, src/style.css | Course homepage, navigation and interactions |
| src/PyPath.html, src/dashboard.*, src/workspace-theme.css | Planner and dashboard |
| src/admin.html, src/profile.html and corresponding JavaScript | Admin and profile interfaces |
| src/lessons/login.html, src/site.* | Standalone sample lesson |
| src/reader.js, src/labs.js, src/*-worker.js | Lesson reader and browser runtimes |
| src/assets, src/i18n | Images and translations |
| content/course.json, content/curriculum.json | Course records and separate planner curriculum |
| content/library.json, content/planner-library.json | Resource catalogs |
| content/projects/projects.txt | Project rows, milestones and reference repositories |
| content/repositories | Source-reading and learning repo lists, reviewed snapshots |
| content/references/reference.txt | Reference pages |
| templates, scripts, tests | Page fragments, response headers, generators and regression checks |

Edit templates and data. The build fills the marked phases, resources and planner catalog regions. Keep both delimiters of each region. Project names feed generated identifiers, so preserve existing names and ordering. Edit challenge definitions in src/resources/problems.js and the challenge UI in src/resources/arena.js and templates/arena.inc. Edit drill generators in scripts/bank.py and scripts/practice.py.

## Add a lesson

1. In content/course.json, copy the structure of a lesson in the intended phase. Assign a fresh UUID and unused slug, use its phase ID as parent_id and set position. Keep existing IDs and slugs stable.
2. Supply an objective, explanation, runnable starter, example, mistakes, diagram, Hinglish summary and related on-site links. Reserve external links for optional reading.
3. Include five questions with explanations, a distinct exercise, one public sample and three hints. Preserve assessment version and option ordering for existing records. Never put private test cases here.
4. Coordinate grading support before publishing. Update docs/LESSON_AUDIT.md and review count assertions in tests/check-links.mjs, test_pages.py and test_batch_examples.py. Check the new slug, navigation, search, sitemap and both UUID aliases.
5. Rebuild and run the checks below. Never hand-edit generated pages.

## Build and preview

```sh
npm run preview
python -m http.server 8791 --bind 127.0.0.1 --directory .preview
```

The preview uses file URLs and static legacy stubs. Keep the server running for the page and example suites. Rebuild after editing. Do not serve the repository root.

The build copies browser inputs into temporary staging, runs course.py (including roadmap.py), then catalog.py (including guides, projects, practice and the final sitemap). Only the production build applies clean URLs, extracts planner.js, generates redirect and header files, versions the image and fingerprints sw.js. Both output directories are disposable.

Refresh metadata deliberately with `python frontend/scripts/stats.py` and `python frontend/scripts/stats.py --learning`. These contact GitHub. Review snapshot changes before committing. Regular builds do not fetch stats.

## Browser configuration

src/config.js may contain the Supabase project URL and publishable key only as connection credentials. Keep the public URL helpers. The module location determines the current origin and root. Production uses clean URLs and local builds retain index.html. Confirmation, confirmation resend, password recovery and Google sign-in return to the current site root. Use only approved origins for live sign-in. Keep recovery in the requesting browser profile. Never share a full callback URL.

## Checks

Install Playwright and Chrome for browser tests. Run the following from the root with the preview available.

```sh
npm run check:links
node scripts/check-student.mjs
python frontend/tests/test_auth.py
python frontend/tests/test_pages.py
python frontend/tests/test_deploy.py
python frontend/tests/test_batch_examples.py
python frontend/tests/test_arena.py
```

The link check refreshes .preview. Authentication uses a mock SDK. The deploy test serves two local releases and supports TEST_TARGET=cloudflare only. For its CSP runtime checks set CODEMIRROR_DIR, PYODIDE_DIR and SUPABASE_JS_DIR to unpacked package roots. For offline examples set PYODIDE_DIR to pyodide@0.27.7. The arena also needs SQLJS_DIR containing sql-wasm.js and sql-wasm.wasm. Use absolute paths.

## Cloudflare Pages

Use preset None, repository root, output directory `dist` and this exact command.

```sh
python scripts/pages.py && node scripts/check-links.mjs dist
```

Keep hosting.json at the root. SITE_ORIGIN can override the HTTPS production origin, SITE_BASE must resolve to / and SITE_TARGET defaults to cloudflare. Review the branch preview before merging. Check mobile layout, clean lesson links, response headers and offline reload. To roll back, restore a known-good Cloudflare deployment and revert the corresponding source change via PR.

## Technology hubs

After course generation, catalog.py calls technologies.py before the final sitemap. Edit content/technologies/<slug>.json to select course phase positions or supply original topics as stage objects with a stage name and a steps array of title and goal pairs. Leave topics and phases empty for starter-only subjects. Empty options are hidden. Practice routes use project and repo slugs. Use the normal preview build, then run `python frontend/tests/test_technologies.py` with Chrome and Playwright.

Use content/providers.json for reviewed HTTPS destinations. Reuse provider IDs across tracks. Only add official domains to the explicit allowlist in scripts/verify_external_links.py after review. From the repository root, run `python frontend/scripts/verify_external_links.py` manually. It makes GET requests, limits redirects to five, validates every hop, and writes an ignored provider-review.html outside the build. Open the original and final links. Review even successful responses for incorrect landing pages, ownership, tracking, identity, level, cost and delivery. Recheck after 90 days. Omit unverifiable new entries and flag existing failures for review. Only change checked dates after human verification. HTTP success alone never approves a destination.

## Python workspace

Edit content/python-path.txt for the eight stages. Header rows contain the level, stage, project, interview prompt and explanation. Other rows reference a course slug or contain an inline lesson with a title, explanation, Python example and task. Keep review identifiers stable. The catalog reuses the same markup on the homepage and Python hub.

The coding collections in content/python-practice.json use subject areas from w3resource Python Basic I and II. Problem statements, worked examples and public cases are written for PyPath. The build removes the public exercise reference implementations from the browser bundle. Test them with test_arena.py. The existing Python practice bank uses 40 patterns with 100 numerical variations each. Its contexts in resources/practice.js follow the order in scripts/practice.py.

Review marks, challenge drafts and progress remain device-local. These exercises cannot issue awards. The optional tutor uses a ready browser LanguageModel only when asked. It has no server fallback and never sends drafts to a provider. Without support it returns a written hint.

## SQL workspace

Edit content/sql-path.txt using the same stage format as the Python workspace. The lesson editor starts each run in a fresh SQLite database with books(id, title) containing Python and FastAPI. The ten existing database lessons remain available under the SQL hub. Review marks use a separate local namespace.

Edit content/sql-practice.json for the public members and receipts schema, fixtures and read-only report tasks. scripts/sql_path.py computes example results offline with SQLite. Keep IDs unique and order rows deterministically. The browser tests run the SQL editor and submissions in sql.js against the provided fixtures. Public practice answers do not grant certificate credit.

## Backend and tutor

Backend uses the eight existing course phases and projects. Edit content/technologies/backend.json for interview prompts and references, and content/backend-practice.json for the two new collections of browser exercises. They run with Python in a worker. Reference solutions stay in the checkout.

src/tutor.js opens a shared, keyboard-accessible dialog. Device AI uses a ready on-device model. Ask Cloud AI explicitly sends the question, current topic and an optional, previewable learning excerpt (off by default per question) to the same-origin Pages Function. It requires a signed-in student and a configured Workers AI binding. The dialog discloses both providers and labels the responding provider. See the backend guide for restricted Gemini availability. The study-hint action searches public course content locally. No account, draft, note or stored conversation is sent to an AI provider. For manual testing, compare Ask AI on a supported browser with a ready English model and a browser without one. Verify the fallback is clearly labeled and Escape returns to the exercise.
