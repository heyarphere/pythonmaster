[Live website — PyPath](https://pypath-9ue.pages.dev/)

# PyPath

Learn Python backend development through 74 lessons across eight phases. Practice Python and SQL in the browser, build guided projects and track study time.

## Repository map

- [Frontend](frontend/README.md) — browser source, curriculum, static site generators and tests
- [Backend](backend/README.md) — Supabase schema, permissions, assessment migrations and SQL tests
- [docs](docs/) — audits and change history
- [Contributor guide](AGENTS.md) — workflow, build order and release checks

## Quick start

With Python and Node.js installed, run these commands from the repository root.

```sh
npm run preview
python -m http.server 8791 --bind 127.0.0.1 --directory .preview
```

Open [the local preview](http://127.0.0.1:8791/). Cloudflare Pages builds production from GitHub.

## Technology hubs

[Browse six technologies](https://pypath-9ue.pages.dev/technologies/). To review external destinations manually, run `python frontend/scripts/verify_external_links.py` with network access and open `provider-review.html`. The [frontend guide](frontend/README.md#technology-hubs) covers review and approval. Builds work offline.
