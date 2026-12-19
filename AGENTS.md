# PyPath contributor guide

PyPath teaches Python backend development at https://pypath-9ue.pages.dev/. Cloudflare Pages serves static HTML, CSS and JavaScript. Supabase handles authentication, synced study data, grading and certificates. Read CHANGES.md and LESSON_AUDIT.md before editing.

## Map and build

GitHub holds source only. Use a feature branch and PR. Merging main triggers production. Cloudflare runs `python scripts/pages.py && node scripts/check-links.mjs dist`. Keep the root mount and the origin in hosting.json. The build stages course and catalog, fingerprints the worker and emits 148 UUID aliases. Never commit dist. Update shell metadata in scripts/course.py and generated guides in scripts/catalog.py.

- `index.html`, `app.js` and `style.css` are the course shell. `reader.js` enhances static lessons. `python-worker.js` runs Pyodide. `sw.js` caches the public course. `assets/` holds site media.
- `PyPath.html` is the planner. `admin.html` and `profile.html` are the admin and public profile pages. `supabase/` holds SQL. `worker/` and `drizzle/` belong to the separate worker edition.

Run `npm run build` from the root with Node, npm and Python. It runs these generators in order. Edit sources and commit regenerated outputs together.

1. `scripts/stats.py` reads `scripts/repos.txt` and replaces `scripts/stats.json` with successful GitHub API results. To reuse cached stats, skip this step and run the next two commands.
2. `python scripts/course.py` reads `course.json`, writes `lessons/<slug>.html`, `learn-<uuid>.html` redirects and an initial `sitemap.xml`. It calls `scripts/roadmap.py`, which replaces the phases block in `index.html`.
3. `python scripts/catalog.py` uses course data, both library JSON files, repo stats and the repo/project lists in `scripts/`. It generates guides in `repos/` and `resources/`, `projects/index.html`, the home resources block, the planner catalog and the final sitemap.

## Lessons and grading

LESSON_AUDIT.md records 74 lessons across 8 phases. The first 20 were expanded earlier. Batches 1–4 expanded rows 21–74. **No outlines remain.**

Preserve UUIDs and slugs. Each batch uses the versioned `course.json` assessment, five explained questions, a unique `solve(n)` exercise, a sample and three hints. Keep question order and zero-based keys aligned with the server. The original 20 lessons also use this format. All 74 have dedicated assessments.

- `supabase/assessed-awards.sql` separates reading marks from assessed passes. Only server-recorded passes in `pypath_awards` earn certificate credit.
- `supabase/batch1.sql` wraps `pypath_grade`. A quiz needs 4/5 or the exercise must pass every case. Signed-in clients receive inputs via `pypath_inputs`. Seed `pypath_private.batch1` separately with lesson UUID, keys, ordered inputs and expected outputs. Apply `supabase/batch2.sql` next. Supply the private JSON array of [UUID, keys, inputs, outputs] rows in the transaction-local `pypath.batch2_seed` setting. Then apply `supabase/batch3.sql` with its own `pypath.batch3_seed` setting in the same format. Apply `supabase/batch4.sql` next with `pypath.batch4_seed`. It checks the final 12 IDs and routes all four batches through `pypath_private.assessments`. Then apply `supabase/upgrade20.sql` with `pypath.upgrade20_seed` for the first 20 UUIDs. Private fixtures are absent from Git. For future batches update SQL routing, private rubrics and tests together.

## Checks

Run `npm run check:links` and `node scripts/check-student.mjs`. Browser tests require Python Playwright and Chrome. Start `python -m http.server 8791 --bind 127.0.0.1` from the root and run the following in another terminal.

```sh
python scripts/test_auth.py
python scripts/test_pages.py
python scripts/test_deploy.py
python scripts/test_batch_examples.py
```

Auth uses an offline mock SDK. The only deployment test target is cloudflare. The deploy test serves two local releases itself. If the CDN is unavailable, set `PYODIDE_DIR` to the unpacked `pyodide@0.27.7` package directory for the batch example test.

Run `psql -f scripts/test_awards.sql` against a **disposable, seeded post-upgrade20 Supabase database** with fixture privileges. For a migration rehearsal run `scripts/test_upgrade20.sql` on a disposable pre-upgrade Batch 4 database with the private seed in the session. Both tests roll back their transactions.

## Rules

- Never put secrets, `service_role` keys or hidden expected outputs in client code. Use only public configuration.
- Keep the site lightweight. Avoid heavy frameworks and respect `prefers-reduced-motion`.
- Primary lesson links stay on-site in the same tab. External references belong only in Optional further learning with `target="_blank"` and `rel="noopener noreferrer"`.
- Make one commit per task. Update CHANGES.md with **Fixed**, **Already OK** and **Still open**. Update LESSON_AUDIT.md when lesson coverage changes.
