[Live website — PyPath](https://pypath-9ue.pages.dev/)

# PyPath

Learn Python backend development through 74 lessons across eight phases. Practice Python and SQL in the browser, build guided projects and track study time.

## Repository map

- [Frontend](frontend/README.md) — browser source, curriculum, static site generators and tests
- [Backend](backend/README.md) — Supabase schema, permissions, assessment migrations and SQL tests
- [docs](docs/) — audits and change history
- [Contributor guide](AGENTS.md) — workflow, build order and release checks
- [Operator access review](docs/OPERATOR_ACCESS.md) — account MFA, recovery and privileged roles

## Quick start

With Python and Node.js installed, run these commands from the repository root.

```sh
npm run preview
python -m http.server 8791 --bind 127.0.0.1 --directory .preview
```

Open [the local preview](http://127.0.0.1:8791/). Cloudflare Pages builds production from GitHub.

## Technology hubs

[Browse six technologies](https://pypath-9ue.pages.dev/technologies/). To review external destinations manually, run `python frontend/scripts/verify_external_links.py` with network access and open `provider-review.html`. The [frontend guide](frontend/README.md#technology-hubs) covers review and approval. Builds work offline.

## Continuous integration

**PyPath CI** checks PRs targeting main and pushes to main. Open the PR's Checks tab and expand the failing step. The five jobs cover both builds and links, student sync and mock tutor requests, authentication and navigation, simulated Cloudflare releases, lesson examples, challenges and four disposable SQL states. Require `ci-result` after a successful run. CI never deploys.

For local parity use a disposable Ubuntu 24.04 runner with Python 3.12, Node 22, npm, Google Chrome and a Python virtual environment. Install dependencies first. Only run the isolation helper on a clean runner with sudo and network namespaces available.

```bash
python -m pip install -r .github/ci/requirements.txt
npm install --prefix .github/ci --ignore-scripts --no-audit --no-fund
offline() { bash .github/ci/offline.sh "$@"; }
offline npm run check:links
offline python scripts/pages.py
offline node scripts/check-links.mjs dist
offline node scripts/check-student.mjs
offline node backend/tests/cloud-tutor.mjs
for suite in auth pages technologies deploy batch_examples arena; do
  offline serve python "frontend/tests/test_$suite.py" || break
done
for suite in compact legacy_migration upgrade20 awards; do
  offline node .github/ci/sql.mjs "$suite" || break
done
```

The helper starts each browser suite with a quiet loopback server on port 8791, local runtime directories and `TEST_TARGET=cloudflare`. SQL uses a new in-memory PGlite database with simulated auth and synthetic assessments per invocation. This tests grading behavior, not private rubric correctness. No credentials are needed. Failure logs omit raw browser output. Browser failures trigger separate guest screenshots retained for three days when capture succeeds. Raw traces and session data are excluded.
