# Release review · after changes

Before findings below reference **2225d4f**. After references use the updated source. Works means the stated check passed or the specified implementation is present. A mocked check does not establish live provider behavior.

| Area | Before → after | Evidence and remaining limits |
|---|---|---|
| Email and Google login | Works → Works in source | config.js:1–4, supabase-client.js:1–14, app.js:448–523. Public configuration only. Synthetic signup, login, required name, eye and logout path tested. Google and actual email delivery were not exercised in this audit. |
| Recovery | Broken → Works in simulation | app.js:528–809, scripts/test_auth.py:1–end. Verified prefill, 429, success, non-recovery exchanges, invalid link, password mismatch, PKCE and hash update. Server expiry, verification settings, SMTP, real replay, Google and cross-device recovery need a disposable account. A one-minute UI cooldown is not a security control. |
| Navigation and content | Missing → Works | app.js:26,1071–1172, reader.js:1–16, scripts/course.py:1–end. 74 individual generated pages, zero missing bundled pages. 74 live DB lesson titles are distinct, no orphan lessons or null starter/question/answer. Prev/next stays inside phase. Ctrl/Cmd+K also finds tools. Drafts persist between lessons until reload or account change. |
| Links | Broken → Works for static targets | scripts/test_pages.py:1–39 checked IDs and literal local anchors across 79 HTML files. index.html:159, lessons/login.html:29, hub.js:3–10 and PyPath.html:579,624,643 protect external tabs. Availability of every third-party URL, dynamic admin links and all button permutations not tested. Guest planner is distinct from synced planner. |
| Editor and grading | Missing → Works in source | app.js:872–1025 shares a single lazy editor implementation, distinct buffers, keyboard exit, worker limits, skeleton and eight phase exercises in challenges.js. labs.js:1–end and sql-worker.js:1–end provide mock API and SQLite. Mock GET and plain editor tested. Blocked CDN prevented actual WASM, syntax highlighting and Mermaid tests. |
| Progress | Missing guest marks → Works | app.js:206–252,378–416,1026–1070. Guest mark persisted as 10 XP. Notes rendered as text. Bookmark, card, resume and offline reload passed. Streaks, notes and spaced review are device-local. Synced planner retains 48 original topics and eight four-step projects plus eight interview prompts (PyPath.html:619–646). Account checklist uses all published lessons. |
| Certificate | Works → Works with optional profile | supabase/awards.sql:1–28, supabase/public-profile.sql:1–end, profile.js:1–end, app.js:1202–end. Applied sharing migration. Verified anonymous publish denied, anonymous lookup allowed, unknown ID null and zero shared at test time. Preview cannot print from its control. Issuance and public sharing with a real graduate untested. |
| Reference content | Missing → Works in source | index.html:51–54, guide.js:1–end, course.json. Four reference groups and six step diagrams. Hinglish summaries provided for every snapshot lesson, not full translations. |
| Mobile, SEO and accessibility | Broken → Works in targeted checks | style.css final mobile and focus rules, workspace-theme.css final rules, scripts/test_pages.py:40–end. 360px reduced-motion Chrome, 10 planner routes, persistence of light theme, search Escape, valid internal URLs and sitemap. No full WCAG, screen-reader, live Lighthouse or composited contrast certification. robots.txt in the project directory cannot set host-wide crawling rules. Admin and profile use noindex. |
| Offline | Missing → Works | sw.js:1–end, manifest.webmanifest. Offline reader reload and all 74 catalog rows verified after installation. No Supabase responses cached by this worker. Network still required for authentication, live data and CDN runtimes. |

## Published smoke test · 7afaf1a

Works — GitHub Pages served the upgraded index.html and the generated Variables and data types route. In the existing authenticated browser session, the editor ran the starter and returned 22, a diagram rendered, the SQLite query returned title / Python, and the live API check returned HTTP 200 OK with ready status. The admin link appeared for the owner. No errors in the sampled console. This supersedes the local CDN limitation for these smoke checks only. The bare directory URL still showed an older build during the check. Use the explicit index.html URL while caches refresh.

## Local verification

Used python -m http.server on loopback with Chrome and Playwright. Browser requests for Google Fonts and jsDelivr returned ERR_NETWORK_ACCESS_DENIED. Regression tests explicitly block third parties and run a separate synthetic Auth suite. No uncaught page errors in final tested paths. No login credentials, inboxes, real submissions or existing student records used. node scripts/check-student.mjs and node scripts/check.mjs passed. The second suite covers the separate worker edition. All tracked JavaScript passed node --check.

- index.html — 19,498 source bytes
- app.js — 55,787 source bytes
- course.json — 90,041 source bytes
- style.css — 36,518 source bytes
- reader.js — 645 source bytes
- guide.js — 4,106 source bytes
- labs.js — 1,439 source bytes
- challenges.js — 1,093 source bytes
- PyPath.html — 101,262 source bytes

Splitting JSON improves maintenance and crawling but still downloads all lessons. New tools add bytes. CodeMirror is now lazy. These are uncompressed file sizes, not a speed score.

## Open work

- Missing live QA for email expiry and confirmation, Google callbacks, a two-device account, admin writes, award issuance, externally hosted URLs, WASM engines and mobile Safari. No paid integration was required for implemented features.
- Broken editorial deletion semantics for bundled fallback content persist. Removing a seed row only from the database can restore it locally. Retire entries in both stores and regenerate. Snapshot pages need regeneration for edited metadata.
- Missing full 74-topic integration in the old 48-topic planner. Guest marks and planner marks stay separate. Additional sync for lesson notes, streaks and flashcards would need account storage and conflict handling.
- Missing deeper project solutions, more interview questions and unique coding tests for each lesson. Challenges are phase-level. The reference and common-error views are on the main page.
- Server issuance verifies recorded completion, not independent skill or identity. For proctored credentials use trusted assessment infrastructure. Avoid pasting untrusted code into same-origin Python workers.
- Manually check keyboard traversal with real CodeMirror, both themes over the changing backdrop, third-party link health and actual performance on slow phones.

## Short release checklist

1. Sign up using a test inbox, confirm, log out, sign in with email and Google. Test one fresh reset link, mismatch, success and replay.
2. Open a lesson by search, edit code, go next and back, run and grade. Run SQL and a simulated POST/GET. Check Mermaid and keyboard exit.
3. Check quiz completion and signed-in planner notes on two devices. Reload a guest page offline and compare account isolation.
4. Check a test graduate's award, verify ID and name, publish then revoke the profile. Ensure another user cannot edit the course.
5. Test a 360px phone and desktop keyboard with both themes and reduced motion.

---

# PyPath audit · 2225d4f · 18 December 2026

Works means wired in source unless a runtime check is named. Broken includes partial behavior. Missing means absent in this checkout. Line numbers in this section refer to the baseline. Static review and programmatic inventories cover tracked files, not a manual click of every state.

## Authentication and trust

- Works — supabase-client.js:3–14 uses a public publishable key, persisted refreshable Supabase session and dynamic SDK. No service key or client password store identified. Password processing belongs to Supabase. Session tokens are accessible to same-origin JS. Keep untrusted scripts off this origin.
- Works — index.html:62–99 and app.js:2236–2302 wire Google, native email validation, required trimmed signup name, eight-character signup minimum, eye toggle, login and confirmation notice. Email verification enforcement, actual password hashing and delivery cannot be proven from frontend source.
- Broken — app.js:2303–06 logout calls local sign-out but lacks thrown-error handling. app.js:2294 surfaces raw provider errors.
- Works — app.js:2324–2399 sign-in-only forgot link, prefill, request, 429 handling and reveal controls. Missing local resend cooldown across requests. Rate limits and link lifetime are server settings, not timers in JS.
- Broken — app.js:2476–2570 can classify an untyped access token or unrelated PKCE exchange as recovery. Explicit expired links have error handling. app.js:2440–2468 compares passwords and revalidates user before update. Email receipt, actual expiry, replay, authenticated sign-in and password change untested.
- Works — admin.js:61–109 checks access, supabase/google-profile.sql:1–13 tracks logins. Read-only DB inspection found RLS enabled for profiles, lessons, resources, user_progress, study_fields and pypath_awards. This does not prove each policy.
- Works with residual risk — app.js:2152–2168 uses textContent. hub.js:24–27 injects Mermaid SVG with strict mode. PyPath.html:360,456,528–529,807–829 uses escaped strings, templates and backup validation. No confirmed HTML injection in inspected inputs. python-worker.js:3–21 executes user code with worker-origin privileges. A worker is not a hostile-code security boundary.

## Learning and navigation

- Works — app.js:2014–2050,2101–2145 merges by UUID, filters phases and 22 bundled resources. Live counts from Supabase were 74 lessons and 20 resources. Broken for deletion because fallback IDs can reappear. Search only covers titles/phase metadata in roadmap.
- Missing — app.js:2132–2155 opens dialogs without route, resume, breadcrumbs or adjacent navigation. Switching lessons replaces edits. lessons/login.html:10 is an independent sample. All 74 missing pages are listed below.
- Works — app.js:2172–2212,2717–2735 supports manual completion and correct quiz upserts for published authenticated lessons. Guests cannot save here. Answers are public practice material. Missing exercise grading. A focus refresh rebuilds cards and can discard focus.
- Works — app.js:2577–2611 health RPC and simulated trace. app.js:2631–2716 shares one factory with two buffers and two launchers. Worker created only on Run, 60 second timeout, 30k output cap. Missing explicit limits and loading skeleton.
- Works — PyPath.html:385–425,494,522 local guest storage and HTTPS student mode. student-cloud.js:48–89 maps 48 original topics via curriculum.json to shared UUIDs and syncs fields. Missing 26 expanded topics in legacy planner. scripts/check-student.mjs passed simulated concurrent saves, account isolation and removal. Guest and student stores are separate.
- Works — app.js:2051–2095 calculates 10 XP per check, previews, prints and calls server claim/verify. supabase/awards.sql:9–28 requires at least 74 and all DB lessons, UUID plus holder to verify. Confirmed verify function exists. Self-checked completion is not proof of exam performance. Missing public profile.
- Works — PyPath.html:355–358,691–829 dispatches dashboard, roadmap, daily/weekly tasks, time, projects, notes, practice, tests, resources, interview, readiness, settings and backup actions. Admin CRUD wired at admin.js:110–175 and hub.js:65–105. No production mutations tested.
- Broken — index.html:157 and lessons/login.html:29 leave site in same tab. hub.js:3–10 and PyPath.html:579,624,643 use separate tabs. Home, planner, login, editor and admin document changes lose transient form state. No external availability guarantee.

## Quality

- Works — local python -m http.server 8791, headless Chrome 360×800, external requests deliberately blocked. All four entry documents measured 360px scroll width. Opened first lesson (344px dialog), escaped, counted 74 buttons. No uncaught JS exceptions in that smoke test. CDN failure prevents cloud login, enhanced editor, Python and rendered diagrams. No Lighthouse score or live network timing claimed.
- Broken — index.html:18–24 synchronous theme bootstrap, blocking editor CSS, four eager deferred editor scripts and style.css:1 font import. Local source sizes below exclude compression and CDN cost. Pyodide and Mermaid already lazy.
- Works — index.html:25,101,122,128,146 native skip link and modal focus containment. Broken — app.js:2665–2680 traps Tab for indentation, Escape closes, no documented keyboard exit to next control. Missing lesson and admin dialog labels. style.css:57,361 and workspace-theme.css:117 reduce motion. Contrast figures below cover base tokens only, not translucent composites.
- Missing — sitemap, robots and secondary-page OG. index.html:3–18 has social tags. Four unique page titles and 82 distinct curriculum titles. site.js:1–55 contains trace/filter branches unused by sample. scripts/build.mjs:1–6 packages separate worker/index.js, not GitHub Pages. Keep alternative build separate. No proof of unused binary assets.

## Missing dedicated pages (74)
- Missing — app.js:25 Identity and permissions
- Missing — app.js:48 Alembic schema migrations
- Missing — app.js:71 Password verification
- Missing — app.js:94 Caching and invalidation
- Missing — app.js:117 Nginx reverse proxy
- Missing — app.js:159 Files and JSON
- Missing — app.js:182 Routers and dependencies
- Missing — app.js:224 Complexity and data structures
- Missing — app.js:247 Bcrypt password hashing
- Missing — app.js:270 REST and CRUD operations
- Missing — app.js:293 WebSockets
- Missing — app.js:316 Rate limiting
- Missing — app.js:339 Your first FastAPI route
- Missing — app.js:362 Django views and URLs
- Missing — app.js:404 AWS and Render deployment
- Missing — app.js:427 System design walkthrough
- Missing — app.js:450 Anatomy of an HTTP request
- Missing — app.js:473 SQL queries and updates
- Missing — app.js:496 Status codes and errors
- Missing — app.js:519 Celery and RabbitMQ
- Missing — app.js:542 URLs, DNS and HTTPS
- Missing — app.js:565 Flask routing
- Missing — app.js:588 Load balancing
- Missing — app.js:611 Conditions and comparisons
- Missing — app.js:634 OpenAPI and API contracts
- Missing — app.js:657 Unit tests with pytest
- Missing — app.js:699 Pagination and filtering
- Missing — app.js:722 REST vs GraphQL
- Missing — app.js:745 Continuous integration
- Missing — app.js:768 SQLAlchemy and migrations
- Missing — app.js:791 Reliability and scaling
- Missing — app.js:814 Classes and type hints
- Missing — app.js:837 Sessions and tokens
- Missing — app.js:860 Middleware
- Missing — app.js:883 JWT claims and expiry
- Missing — app.js:925 Clients, servers and databases
- Missing — app.js:948 Response models and errors
- Missing — app.js:971 Request models and validation
- Missing — app.js:994 OAuth2 scopes
- Missing — app.js:1017 Redis caching
- Missing — app.js:1040 Configuration and secrets
- Missing — app.js:1063 SQL injection and XSS prevention
- Missing — app.js:1086 Asyncio event loop
- Missing — app.js:1128 Fixtures and dependency overrides
- Missing — app.js:1151 Variables and data types
- Missing — app.js:1174 Loops and iteration
- Missing — app.js:1197 PostgreSQL and MySQL
- Missing — app.js:1220 Hosting an API
- Missing — app.js:1243 Queues and background jobs
- Missing — app.js:1266 Logs and monitoring
- Missing — app.js:1289 Monolith vs microservices
- Missing — app.js:1312 Docker Compose
- Missing — app.js:1335 Errors and debugging
- Missing — app.js:1358 Functions and scope
- Missing — app.js:1381 GitHub and pull requests
- Missing — app.js:1404 Containers and images
- Missing — app.js:1427 Clean code and type hints
- Missing — app.js:1450 Decorators
- Missing — app.js:1473 Generators and yield
- Missing — app.js:1496 Transactions
- Missing — app.js:1519 Indexes and query plans
- Missing — app.js:1561 Async Python
- Missing — app.js:1584 Linux basics
- Missing — app.js:1626 CORS and origins
- Missing — app.js:1649 API integration tests
- Missing — app.js:1672 Virtual environments and pip
- Missing — app.js:1695 GitHub Actions CI/CD
- Missing — app.js:1718 Git commits and branches
- Missing — app.js:1741 Lists, dictionaries and sets
- Missing — app.js:1764 Path and query parameters
- Missing — app.js:1787 Tables and keys
- Missing — app.js:1810 Modules and packages
- Missing — app.js:1833 Backups and rollback
- Missing — app.js:1856 Joins and aggregates

## Control and link inventory

Works = target or handler present, including native submit/reset. Dynamic buttons grouped by factory. External entries indicate destination only.

### .gitignore (20 bytes)


### .openai/hosting.json (81 bytes)


### PyPath.html (101478 bytes)

- 2 External — http://www.w3.org/2000/svg
- 136 External — http://www.w3.org/2000/svg
- 184 Works — `<button class="shade" data-act="menu" aria-label="Close navigation">`
- 185 Works — `<a class="brand" href="#dashboard">`
- 186 Works — `<a id="public-home" class="public-home" href="./" hidden>`
- 187 Works — `<button type="button" class="icon" data-act="settings" aria-label="Study settings">`
- 188 Works — `<a href="index.html#roadmap">`
- 188 Works — `<a href="index.html?editor=1" target="_blank" rel="noopener">`
- 188 Works — `<button data-theme-switch class="workspace-switch" aria-label="Switch theme" type="button">`
- 193 External — https://cs50.harvard.edu/python/
- 194 External — https://docs.python.org/3/tutorial/
- 195 External — https://exercism.org/tracks/python
- 196 External — https://docs.github.com/en/get-started/using-github/hello-world
- 197 External — https://git-scm.com/book/en/v2
- 198 External — https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/First_steps/Introduction
- 199 External — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview
- 200 External — https://fastapi.tiangolo.com/tutorial/
- 201 External — https://www.postgresql.org/docs/current/tutorial.html
- 202 External — https://docs.sqlalchemy.org/en/20/tutorial/
- 203 External — https://docs.pytest.org/en/stable/getting-started.html
- 204 External — https://fastapi.tiangolo.com/tutorial/testing/
- 205 External — https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/
- 206 External — https://docs.docker.com/learn/
- 207 External — https://fastapi.tiangolo.com/deployment/
- 208 External — https://docs.github.com/en/actions
- 209 External — https://render.com/docs/deploy-fastapi
- 210 External — https://docs.python.org/3/library/asyncio.html
- 211 External — https://roadmap.sh/backend/projects
- 212 External — https://roadmap.sh/backend
- 239 External — https://example.org/tasks?done=true
- 361 Works — `<button type="button" class="${cl}" data-act="${cmd}">`
- 362 Works — `<button type="button" class="icon" data-act="${cmd}" aria-label="${esc(label)}" title="${esc(label)}">`
- 420 Works — `<a href="?student=1">`
- 420 Works — `<a href="?guest=1">`
- 528 Works — `<a href="#${id}" ${page===id?'aria-current="page"':''}>`
- 529 Works — `<a class="light signInLink" href="?student=1">`
- 546 Works — `<button class="card stat" data-act="${cmd}">`
- 564 Works — `<button type="button" class="range" data-act="chart:0">`
- 566 Works — `<button type="button" data-act="day:${d}" title="${fmt(d)} · ${passed[i]} min logged, ${goals[i]} min goal" class="bar ${d===`
- 571 Works — `<button type="button" class="phaseRow" data-act="${preview?'phase':'expand'}:${i}" ${preview?'':`aria-expanded="${phaseOpen==`
- 579 Works — `<a class="link" href="${R[k][3]}" target="_blank" rel="noopener">`
- 586 Works — `<button class="${day===d?'chosen':''}" data-act="day:${d}">`
- 596 Works — `<button class="primary" type="submit">`
- 624 Works — `<a class="link" target="_blank" rel="noopener" href="${esc(S.links[i])}">`
- 624 External — https://github.com/
- 627 Works — `<button class="card pad noteTile" data-act="note:${n.id}">`
- 643 Works — `<a class="card pad resource" href="${url}" target="_blank" rel="noopener">`
- 678 Works — `<a class="light" href="?student=1">`

### README.md (9501 bytes)


### admin.html (4277 bytes)

- 4 Works — `<a class="brand" href="./">`
- 4 Works — `<a href="./?editor=1">`
- 4 Works — `<a href="./">`
- 4 Works — `<button class="theme" data-theme-switch aria-label="Change theme">`
- 6 Works — `<a id="sign-link" class="secondary" href="index.html?next=admin#account" hidden>`
- 7 Works — `<button type="button" class="secondary" id="refresh">`
- 9 Works — `<button class="secondary" id="new-phase" type="button">`
- 9 Works — `<button class="primary" id="new-lesson" type="button">`
- 14 External — https://.
- 15 Works — `<button class="primary">`
- 15 Works — `<button type="reset" class="secondary">`
- 17 Works — `<button type="button" class="secondary" id="cancel">`
- 35 Works — `<button class="primary" type="submit">`

### admin.js (10368 bytes)


### app.js (126912 bytes)

- 37 External — https://cheatsheetseries.owasp.org/
- 38 External — https://www.youtube.com/results?search_query=Identity%20and%20permissions%20Python%20backend%20tutorial
- 60 External — https://alembic.sqlalchemy.org/en/latest/
- 61 External — https://www.youtube.com/results?search_query=Alembic%20schema%20migrations%20Python%20backend%20tutorial
- 83 External — https://cheatsheetseries.owasp.org/
- 84 External — https://www.youtube.com/results?search_query=Password%20verification%20Python%20backend%20tutorial
- 106 External — https://www.postgresql.org/docs/current/tutorial.html
- 107 External — https://www.youtube.com/results?search_query=Caching%20and%20invalidation%20Python%20backend%20tutorial
- 129 External — https://nginx.org/en/docs/
- 130 External — https://www.youtube.com/results?search_query=Nginx%20reverse%20proxy%20Python%20backend%20tutorial
- 171 External — https://docs.python.org/3/tutorial/
- 172 External — https://www.youtube.com/results?search_query=Files%20and%20JSON%20Python%20backend%20tutorial
- 194 External — https://fastapi.tiangolo.com/tutorial/
- 195 External — https://www.youtube.com/results?search_query=Routers%20and%20dependencies%20Python%20backend%20tutorial
- 236 External — https://docs.pytest.org/en/stable/
- 237 External — https://www.youtube.com/results?search_query=Complexity%20and%20data%20structures%20Python%20backend%20tutorial
- 259 External — https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- 260 External — https://www.youtube.com/results?search_query=Bcrypt%20password%20hashing%20Python%20backend%20tutorial
- 282 External — https://developer.mozilla.org/en-US/docs/Web/HTTP
- 283 External — https://www.youtube.com/results?search_query=REST%20and%20CRUD%20operations%20Python%20backend%20tutorial
- 305 External — https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API
- 306 External — https://www.youtube.com/results?search_query=WebSockets%20Python%20backend%20tutorial
- 328 External — https://cheatsheetseries.owasp.org/
- 329 External — https://www.youtube.com/results?search_query=Rate%20limiting%20Python%20backend%20tutorial
- 351 External — https://fastapi.tiangolo.com/tutorial/
- 352 External — https://www.youtube.com/results?search_query=Your%20first%20FastAPI%20route%20Python%20backend%20tutorial
- 374 External — https://docs.djangoproject.com/en/stable/
- 375 External — https://www.youtube.com/results?search_query=Django%20views%20and%20URLs%20Python%20backend%20tutorial
- 416 External — https://render.com/docs/
- 417 External — https://www.youtube.com/results?search_query=AWS%20and%20Render%20deployment%20Python%20backend%20tutorial
- 439 External — https://docs.pytest.org/en/stable/
- 440 External — https://www.youtube.com/results?search_query=System%20design%20walkthrough%20Python%20backend%20tutorial
- 462 External — https://developer.mozilla.org/en-US/docs/Web/HTTP
- 463 External — https://www.youtube.com/results?search_query=Anatomy%20of%20an%20HTTP%20request%20Python%20backend%20tutorial
- 485 External — https://www.postgresql.org/docs/current/tutorial.html
- 486 External — https://www.youtube.com/results?search_query=SQL%20queries%20and%20updates%20Python%20backend%20tutorial
- 508 External — https://developer.mozilla.org/en-US/docs/Web/HTTP
- 509 External — https://www.youtube.com/results?search_query=Status%20codes%20and%20errors%20Python%20backend%20tutorial
- 531 External — https://docs.celeryq.dev/en/stable/
- 532 External — https://www.youtube.com/results?search_query=Celery%20and%20RabbitMQ%20Python%20backend%20tutorial
- 551 External — https://example.com/books
- 554 External — https://developer.mozilla.org/en-US/docs/Web/HTTP
- 555 External — https://www.youtube.com/results?search_query=URLs%2C%20DNS%20and%20HTTPS%20Python%20backend%20tutorial
- 577 External — https://flask.palletsprojects.com/
- 578 External — https://www.youtube.com/results?search_query=Flask%20routing%20Python%20backend%20tutorial
- 600 External — https://docs.pytest.org/en/stable/
- 601 External — https://www.youtube.com/results?search_query=Load%20balancing%20Python%20backend%20tutorial
- 623 External — https://docs.python.org/3/tutorial/
- 624 External — https://www.youtube.com/results?search_query=Conditions%20and%20comparisons%20Python%20backend%20tutorial
- 646 External — https://fastapi.tiangolo.com/tutorial/
- 647 External — https://www.youtube.com/results?search_query=OpenAPI%20and%20API%20contracts%20Python%20backend%20tutorial
- 669 External — https://docs.pytest.org/en/stable/
- 670 External — https://www.youtube.com/results?search_query=Unit%20tests%20with%20pytest%20Python%20backend%20tutorial
- 711 External — https://developer.mozilla.org/en-US/docs/Web/HTTP
- 712 External — https://www.youtube.com/results?search_query=Pagination%20and%20filtering%20Python%20backend%20tutorial
- 734 External — https://graphql.org/learn/
- 735 External — https://www.youtube.com/results?search_query=REST%20vs%20GraphQL%20Python%20backend%20tutorial
- 757 External — https://docs.docker.com/get-started/
- 758 External — https://www.youtube.com/results?search_query=Continuous%20integration%20Python%20backend%20tutorial
- 780 External — https://docs.sqlalchemy.org/
- 781 External — https://www.youtube.com/results?search_query=SQLAlchemy%20and%20migrations%20Python%20backend%20tutorial
- 803 External — https://docs.pytest.org/en/stable/
- 804 External — https://www.youtube.com/results?search_query=Reliability%20and%20scaling%20Python%20backend%20tutorial
- 826 External — https://docs.python.org/3/tutorial/
- 827 External — https://www.youtube.com/results?search_query=Classes%20and%20type%20hints%20Python%20backend%20tutorial
- 849 External — https://cheatsheetseries.owasp.org/
- 850 External — https://www.youtube.com/results?search_query=Sessions%20and%20tokens%20Python%20backend%20tutorial
- 872 External — https://fastapi.tiangolo.com/tutorial/
- 873 External — https://www.youtube.com/results?search_query=Middleware%20Python%20backend%20tutorial
- 895 External — https://jwt.io/introduction
- 896 External — https://www.youtube.com/results?search_query=JWT%20claims%20and%20expiry%20Python%20backend%20tutorial
- 937 External — https://developer.mozilla.org/en-US/docs/Web/HTTP
- 938 External — https://www.youtube.com/results?search_query=Clients%2C%20servers%20and%20databases%20Python%20backend%20tutorial
- 960 External — https://fastapi.tiangolo.com/tutorial/
- 961 External — https://www.youtube.com/results?search_query=Response%20models%20and%20errors%20Python%20backend%20tutorial
- 983 External — https://fastapi.tiangolo.com/tutorial/
- 984 External — https://www.youtube.com/results?search_query=Request%20models%20and%20validation%20Python%20backend%20tutorial
- 1006 External — https://oauth.net/2/
- 1007 External — https://www.youtube.com/results?search_query=OAuth2%20scopes%20Python%20backend%20tutorial
- 1029 External — https://redis.io/docs/latest/
- 1030 External — https://www.youtube.com/results?search_query=Redis%20caching%20Python%20backend%20tutorial
- 1052 External — https://docs.docker.com/get-started/
- 1053 External — https://www.youtube.com/results?search_query=Configuration%20and%20secrets%20Python%20backend%20tutorial
- 1075 External — https://cheatsheetseries.owasp.org/
- 1076 External — https://www.youtube.com/results?search_query=SQL%20injection%20and%20XSS%20prevention%20Python%20backend%20tutorial
- 1098 External — https://docs.python.org/3/library/asyncio.html
- 1099 External — https://www.youtube.com/results?search_query=Asyncio%20event%20loop%20Python%20backend%20tutorial
- 1140 External — https://docs.pytest.org/en/stable/
- 1141 External — https://www.youtube.com/results?search_query=Fixtures%20and%20dependency%20overrides%20Python%20backend%20tutorial
- 1163 External — https://docs.python.org/3/tutorial/
- 1164 External — https://www.youtube.com/results?search_query=Variables%20and%20data%20types%20Python%20backend%20tutorial
- 1186 External — https://docs.python.org/3/tutorial/
- 1187 External — https://www.youtube.com/results?search_query=Loops%20and%20iteration%20Python%20backend%20tutorial
- 1209 External — https://www.postgresql.org/docs/current/tutorial.html
- 1210 External — https://www.youtube.com/results?search_query=PostgreSQL%20and%20MySQL%20Python%20backend%20tutorial
- 1232 External — https://docs.docker.com/get-started/
- 1233 External — https://www.youtube.com/results?search_query=Hosting%20an%20API%20Python%20backend%20tutorial
- 1255 External — https://docs.python.org/3/library/asyncio.html
- 1256 External — https://www.youtube.com/results?search_query=Queues%20and%20background%20jobs%20Python%20backend%20tutorial
- 1278 External — https://docs.pytest.org/en/stable/
- 1279 External — https://www.youtube.com/results?search_query=Logs%20and%20monitoring%20Python%20backend%20tutorial
- 1301 External — https://docs.pytest.org/en/stable/
- 1302 External — https://www.youtube.com/results?search_query=Monolith%20vs%20microservices%20Python%20backend%20tutorial
- 1324 External — https://docs.docker.com/get-started/
- 1325 External — https://www.youtube.com/results?search_query=Docker%20Compose%20Python%20backend%20tutorial
- 1347 External — https://docs.python.org/3/tutorial/
- 1348 External — https://www.youtube.com/results?search_query=Errors%20and%20debugging%20Python%20backend%20tutorial
- 1370 External — https://docs.python.org/3/tutorial/
- 1371 External — https://www.youtube.com/results?search_query=Functions%20and%20scope%20Python%20backend%20tutorial
- 1393 External — https://docs.github.com/
- 1394 External — https://www.youtube.com/results?search_query=GitHub%20and%20pull%20requests%20Python%20backend%20tutorial
- 1416 External — https://docs.docker.com/get-started/
- 1417 External — https://www.youtube.com/results?search_query=Containers%20and%20images%20Python%20backend%20tutorial
- 1439 External — https://docs.python.org/3/tutorial/
- 1440 External — https://www.youtube.com/results?search_query=Clean%20code%20and%20type%20hints%20Python%20backend%20tutorial
- 1462 External — https://docs.python.org/3/tutorial/
- 1463 External — https://www.youtube.com/results?search_query=Decorators%20Python%20backend%20tutorial
- 1485 External — https://docs.python.org/3/tutorial/
- 1486 External — https://www.youtube.com/results?search_query=Generators%20and%20yield%20Python%20backend%20tutorial
- 1508 External — https://www.postgresql.org/docs/current/tutorial.html
- 1509 External — https://www.youtube.com/results?search_query=Transactions%20Python%20backend%20tutorial
- 1531 External — https://www.postgresql.org/docs/current/tutorial.html
- 1532 External — https://www.youtube.com/results?search_query=Indexes%20and%20query%20plans%20Python%20backend%20tutorial
- 1573 External — https://docs.python.org/3/library/asyncio.html
- 1574 External — https://www.youtube.com/results?search_query=Async%20Python%20Python%20backend%20tutorial
- 1596 External — https://linuxjourney.com/
- 1597 External — https://www.youtube.com/results?search_query=Linux%20basics%20Python%20backend%20tutorial
- 1635 External — https://learn.example
- 1638 External — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS
- 1639 External — https://www.youtube.com/results?search_query=CORS%20and%20origins%20Python%20backend%20tutorial
- 1661 External — https://docs.pytest.org/en/stable/
- 1662 External — https://www.youtube.com/results?search_query=API%20integration%20tests%20Python%20backend%20tutorial
- 1684 External — https://docs.python.org/3/tutorial/
- 1685 External — https://www.youtube.com/results?search_query=Virtual%20environments%20and%20pip%20Python%20backend%20tutorial
- 1707 External — https://docs.github.com/
- 1708 External — https://www.youtube.com/results?search_query=GitHub%20Actions%20CI%2FCD%20Python%20backend%20tutorial
- 1730 External — https://docs.github.com/
- 1731 External — https://www.youtube.com/results?search_query=Git%20commits%20and%20branches%20Python%20backend%20tutorial
- 1753 External — https://docs.python.org/3/tutorial/
- 1754 External — https://www.youtube.com/results?search_query=Lists%2C%20dictionaries%20and%20sets%20Python%20backend%20tutorial
- 1776 External — https://fastapi.tiangolo.com/tutorial/
- 1777 External — https://www.youtube.com/results?search_query=Path%20and%20query%20parameters%20Python%20backend%20tutorial
- 1799 External — https://www.postgresql.org/docs/current/tutorial.html
- 1800 External — https://www.youtube.com/results?search_query=Tables%20and%20keys%20Python%20backend%20tutorial
- 1822 External — https://docs.python.org/3/tutorial/
- 1823 External — https://www.youtube.com/results?search_query=Modules%20and%20packages%20Python%20backend%20tutorial
- 1845 External — https://docs.docker.com/get-started/
- 1846 External — https://www.youtube.com/results?search_query=Backups%20and%20rollback%20Python%20backend%20tutorial
- 1868 External — https://www.postgresql.org/docs/current/tutorial.html
- 1869 External — https://www.youtube.com/results?search_query=Joins%20and%20aggregates%20Python%20backend%20tutorial
- 1884 External — https://www.youtube.com/@coreyms
- 1890 External — https://www.youtube.com/@ArjanCodes
- 1896 External — https://www.youtube.com/watch?v=0sOvCWFmrtA
- 1902 External — https://www.youtube.com/@TechWithTim
- 1908 External — https://www.youtube.com/@Telusko
- 1914 External — https://www.youtube.com/@CodeWithHarry
- 1920 External — https://www.youtube.com/@hnasr
- 1926 External — https://www.youtube.com/results?search_query=Sebastian+Ramirez+FastAPI+PyCon
- 1932 External — https://docs.python.org/3/
- 1938 External — https://fastapi.tiangolo.com/tutorial/
- 1944 External — https://docs.djangoproject.com/en/stable/
- 1950 External — https://www.postgresql.org/docs/current/
- 1956 External — https://docs.docker.com/
- 1962 External — https://realpython.com/
- 1968 External — https://pythoninstitute.org/pcep
- 1974 External — https://pythoninstitute.org/pcap
- 1980 External — https://pythoninstitute.org/pcpp1
- 1986 External — https://aws.amazon.com/certification/certified-developer-associate/
- 1992 External — https://training.linuxfoundation.org/certification/linux-foundation-certified-sysadmin-lfcs/
- 1998 External — https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/
- 2004 External — https://redis.io/docs/latest/
- 2010 External — https://docs.sqlalchemy.org/en/20/tutorial/
- 2253 External — https://heyarphere.github.io/pythonmaster/index.html
- 2311 External — https://heyarphere.github.io/pythonmaster/index.html

### assets/server-studio.jpg (123324 bytes)


### curriculum.json (35582 bytes)


### dashboard.css (3651 bytes)


### drizzle/0000_study.sql (107 bytes)


### hub.js (4635 bytes)

- 22 External — https://cdn.jsdelivr.net/npm/mermaid@11.12.2/dist/mermaid.esm.min.mjs

### index.html (16642 bytes)

- 4 External — https://heyarphere.github.io/pythonmaster/
- 8 External — https://heyarphere.github.io/pythonmaster/
- 14 External — https://heyarphere.github.io/pythonmaster/assets/server-studio.jpg
- 15 External — https://heyarphere.github.io/pythonmaster/assets/server-studio.jpg
- 19 External — https://fonts.gstatic.com
- 19 External — https://fonts.googleapis.com
- 21 External — https://cdn.jsdelivr.net/npm/codemirror@5.65.16/lib/codemirror.css
- 22 External — https://cdn.jsdelivr.net/npm/codemirror@5.65.16/lib/codemirror.js
- 23 External — https://cdn.jsdelivr.net/npm/codemirror@5.65.16/mode/python/python.js
- 23 External — https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/edit/closebrackets.js
- 24 External — https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/selection/active-line.js
- 25 Works — `<a class="skip" href="#main">`
- 26 Works — `<a class="brand" href="./" aria-label="PyPath home">`
- 27 Works — `<a href="#roadmap">`
- 27 Works — `<a href="#resources">`
- 27 Works — `<a href="#lab">`
- 27 Works — `<a href="PyPath.html?student=1">`
- 27 Works — `<button class="studio-launch" type="button" data-studio aria-haspopup="dialog">`
- 28 Works — `<button class="theme" data-theme-switch aria-label="Change theme">`
- 28 Works — `<a class="small-action" id="account-link" href="#account">`
- 32 Works — `<a class="primary" href="#roadmap">`
- 32 Works — `<button class="studio-launch" type="button" data-studio aria-haspopup="dialog">`
- 32 Works — `<a class="secondary" href="lessons/login.html">`
- 42 Works — `<button class="run" type="button" id="run">`
- 47 Works — `<button data-level="All" aria-pressed="true">`
- 47 Works — `<button data-level="Beginner" aria-pressed="false">`
- 47 Works — `<button data-level="Intermediate" aria-pressed="false">`
- 47 Works — `<button data-level="Advanced" aria-pressed="false">`
- 51 Works — `<a class="inline" href="lessons/login.html">`
- 52 Works — `<button class="secondary" type="button" id="trace-next">`
- 59 Works — `<button type="button" id="claim" class="secondary">`
- 60 Works — `<button class="secondary">`
- 61 Works — `<a class="inline" href="PyPath.html?guest=1">`
- 64 Works — `<button type="button" data-mode="login" aria-pressed="true">`
- 64 Works — `<button type="button" data-mode="signup" aria-pressed="false">`
- 65 Works — `<button type="button" class="secondary" id="google-login">`
- 78 Works — `<button id="password-toggle" type="button" aria-controls="account-password" aria-label="Reveal password">`
- 85 Works — `<button id="forgot-password" type="button" class="auth-link">`
- 87 Works — `<button class="primary" id="auth-submit" type="submit">`
- 93 Works — `<button id="send-reset" class="primary" type="submit">`
- 96 Works — `<button type="button" class="auth-link" id="back-login">`
- 98 Works — `<a href="#roadmap" class="primary">`
- 98 Works — `<button class="secondary" type="button" id="logout">`
- 98 Works — `<a class="inline" href="PyPath.html?student=1">`
- 98 Works — `<a id="admin-link" class="inline" href="admin.html" hidden>`
- 107 Works — `<button type="button" class="recovery-eye" aria-controls="new-password" aria-label="Reveal new password">`
- 113 Works — `<button type="button" class="recovery-eye" aria-controls="confirm-password" aria-label="Reveal confirm new password">`
- 117 Works — `<button class="primary" id="update-password" type="submit">`
- 120 Works — `<button type="button" class="auth-link" id="cancel-recovery">`
- 122 Works — `<button type="button" class="theme" data-theme-switch aria-label="Switch theme">`
- 122 Works — `<button class="secondary" id="lesson-close" aria-label="Close lesson">`
- 123 Works — `<button class="primary" id="mark" type="button">`
- 123 Works — `<button class="secondary" id="reset-code">`
- 125 Works — `<button class="primary" id="execute">`
- 125 Works — `<button class="secondary" id="clear-output">`
- 131 Works — `<button class="primary" id="studio-run" type="button">`
- 132 Works — `<button id="studio-copy">`
- 132 Works — `<button id="studio-reset">`
- 133 Works — `<button id="studio-clear">`
- 134 Works — `<button class="theme" data-theme-switch aria-label="Switch theme">`
- 135 Works — `<button id="studio-close">`
- 145 Works — `<button class="secondary" id="to-top" hidden>`
- 155 Works — `<button class="primary" id="print-award">`
- 155 Works — `<button class="secondary" id="dismiss-award">`
- 157 Works — `<a class="brand" href="./">`
- 157 Broken — `<a href="https://github.com/heyarphere/pythonmaster">`
- 157 External — https://github.com/heyarphere/pythonmaster

### lessons/login.html (4488 bytes)

- 7 Works — `<a class="skip" href="#main">`
- 8 Works — `<a class="brand" href="../" aria-label="PyPath home">`
- 8 Works — `<a href="../#roadmap">`
- 8 Works — `<button class="workspace-switch" type="button" data-theme-switch aria-label="Switch theme">`
- 8 Works — `<a class="nav-login" href="../index.html#account">`
- 10 Works — `<a class="back" href="../">`
- 26 Works — `<button class="button primary" type="submit" hidden id="check-answer">`
- 29 Broken — `<a href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies">`
- 29 Broken — `<a href="https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html">`
- 29 External — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies
- 29 External — https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- 30 Works — `<a class="button primary" href="../index.html#roadmap">`
- 30 Works — `<a class="text-link" href="../index.html#account">`
- 32 Works — `<a class="brand" href="../">`
- 32 Works — `<a href="../#roadmap">`
- 32 Works — `<a href="../PyPath.html">`

### package.json (223 bytes)


### python-worker.js (805 bytes)

- 2 External — https://cdn.jsdelivr.net/pyodide/v0.27.7/full/

### scripts/build.mjs (299 bytes)


### scripts/build.sh (378 bytes)


### scripts/check-student.mjs (2083 bytes)


### scripts/check.mjs (8060 bytes)


### scripts/preview.mjs (1066 bytes)


### scripts/validate-artifact.mjs (978 bytes)


### site.css (11956 bytes)


### site.js (2648 bytes)


### student-cloud.js (3804 bytes)


### style.css (33958 bytes)

- 1 External — https://fonts.googleapis.com/css2?family=Inter:wght@400

### supabase-client.js (1328 bytes)

- 3 External — https://aanxveworwcbwbcmkrnx.supabase.co
- 10 External — https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm

### supabase/awards.sql (1854 bytes)


### supabase/google-profile.sql (735 bytes)


### supabase/hub.sql (56955 bytes)


### supabase/quizzes.sql (14843 bytes)


### supabase/schema.sql (47157 bytes)


### supabase/upgrade-planner.sql (3835 bytes)


### theme.js (1088 bytes)


### worker/index.js (107776 bytes)


### workspace-theme.css (8718 bytes)

- 2 External — https://fonts.googleapis.com/css2?family=Inter:wght@400

style.css:4–11 text over #090D16 18.10:1

style.css:4–11 muted over #090D16 9.86:1

style.css:4–11 text over #f8fafc 17.06:1

style.css:4–11 muted over #f8fafc 7.24:1
