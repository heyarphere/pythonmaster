# PyPath contributor guide

PyPath is a static Python backend learning site on Cloudflare Pages with Supabase Auth and PostgreSQL. GitHub is the source host. Read README.md, docs/CHANGES.md, docs/LESSON_AUDIT.md and docs/HOSTING_AUDIT.md first. Earlier audit paths refer to the layout at the time of the report.

## Working rules

- Start a feature branch from current main, make a focused commit per task and open a PR. Never push main. Merging deploys production.
- Update docs/CHANGES.md with Fixed, Already OK and Still open. Update docs/LESSON_AUDIT.md if lesson coverage changes. The browser example test parses its historical table.
- Keep primary lessons on-site in the same tab. Put external links in optional learning boxes with a new tab and noopener noreferrer. Respect reduced motion. Avoid heavy frameworks.
- Never commit secrets, service credentials, private grading fixtures or hidden expected outputs. Only use publishable Supabase credentials in browser source. Never change dashboards or run production migrations during routine development.

## Source and generation

- See frontend/README.md for templates, data and tests. Edit frontend/src, frontend/content and frontend/templates. Do not edit or commit .preview or dist.
- scripts/pages.py invokes frontend/scripts/pages.py. Stage browser files and content, run course.py with roadmap.py, then catalog.py with repo_hub.py, bank.py and practice.py. Refresh stats.py and learning_stats.py snapshots only on a deliberate content update.
- Keep hosting.json at the root. Cloudflare runs `python scripts/pages.py && node scripts/check-links.mjs dist` from the root and publishes dist. Preserve the root mount, clean paths, 148 UUID aliases and service worker fingerprint logic.
- The current curriculum has 74 full lessons across eight phases and no remaining outlines. Keep IDs, slugs, question order, assessment versions and project identities stable. Match the five questions, exercise, sample and three hints with private rubrics. See backend/README.md for assessed-awards.sql, batch1.sql through batch4.sql and upgrade20.sql. Preserve legacy awards.

## Verification

Run from the repository root. Start with `npm run check:links` to generate .preview and check links. Run `node scripts/check-student.mjs`. Serve only .preview on loopback port 8791 as described in frontend/README.md. Run Python with each file in frontend/tests/ (test_auth.py, test_pages.py, test_deploy.py, test_batch_examples.py and test_arena.py). Use TEST_TARGET=cloudflare. PYODIDE_DIR points to unpacked pyodide@0.27.7. See frontend/README.md for additional runtime directories.

Run the four backend/tests SQL scripts only on disposable databases with the appropriate starting states described in backend/README.md. Report skipped tests. For repository-only changes compare clean build paths and hashes against the baseline before asking for merge.
