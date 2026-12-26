# PyPath backend

Supabase Auth owns identities. PostgreSQL stores the curriculum, personal study data and award records. The SQL here describes intended behaviour. Check the actual database separately before planning an upgrade.

## Schema and row access

| Relation | Purpose and access |
| --- | --- |
| public.profiles | Identity and login metadata maintained by auth triggers. A learner can read their row and an administrator can read the roster. |
| public.lessons, public.resources | Anonymous and authenticated users can read published content. Administrative policies gate changes. |
| public.user_progress | An authenticated owner can read, mark and unmark their own reading progress. |
| public.study_fields | Private planner records. Owner reads and versioned writes through pypath_save_plan. |
| public.learning_events | Owner-only reads and appends for study changes. |
| public.learning_events_archive | Owner reads archived history. Compaction moves older events. |
| public.pypath_awards | Server-managed passes and certificates. Use narrowly scoped functions for results and verification. |
| pypath_private | Internal administrator checks and private grading relations. Keep access restricted. |

Review grants together with row-level security (RLS). A privileged function can have more access than its caller. Test anonymous, owner, second-account and administrator cases separately.

## Installation and upgrades

All filenames below are relative to supabase/migrations/. These are ordered SQL scripts, not timestamped automatic migrations. Inspect the target schema and migration history before selecting scripts. Never replay the entire directory alphabetically.

1. For a fresh disposable project, start with schema.sql, quizzes.sql and hub.sql. The base schema includes planner storage. Use upgrade-planner.sql only for an older installation missing those definitions.
2. Apply awards.sql, google-profile.sql, public-profile.sql and resource-links.sql in order.
3. Apply learning-events.sql before compact.sql. Compaction defaults to a dry run. Inspect the result of `select public.compact_learning_events(true)` as the fixture owner. Test the write mode only in a disposable database and confirm the newest value per item remains.
4. Apply assessed-awards.sql after public-profile.sql. Apply batch1.sql and populate its private fixtures according to its header.
5. Apply batch2.sql, batch3.sql, batch4.sql and upgrade20.sql in that order. Each needs the matching private input in the same database session as its migration. Follow the per-file transaction instructions. Verify row coverage and version alignment before grading.

Never commit or log private fixtures, service credentials, passwords, signing material or database connection strings. Use restricted provisioning outside Git. Public practice examples cannot substitute for private grading data.

## RPCs and certificate trust

- pypath_is_admin and pypath_health support access and readiness checks. pypath_save_plan persists planner changes.
- pypath_inputs and pypath_grade use the versioned assessment definition. Keep lesson UUIDs, question order, zero-based option indices and exercise versions aligned. A passing quiz requires at least 80 percent (four of five) or the exercise must pass. Reading alone gives no assessed credit.
- pypath_results exposes recorded results. pypath_claim issues eligible awards. pypath_verify and pypath_basis support verification and distinguish assessed credit from legacy self-reported records. Preserve previously issued IDs and credit.
- pypath_share controls sharing and pypath_profile provides the public profile projection. Avoid widening access to the underlying tables.

## SQL regression tests

The CI awards suite uses an isolated in-memory PGlite database. Its internal fixture `tests/prior_records.sql` commits synthetic rows for subsequent comparisons. Never run this fixture manually or on a hosted database. After upgrade20, the suite installs compact.sql and then certificate-verification.sql, checking complete progress, award, lesson, profile, planner and event rows after each step. Installing the archive must leave it empty. Running compaction is a separate operation.

Before rollout, compare the target migration history and custom functions with the tested baseline, verify a restorable backup and rehearse on matching staging. Check that existing certificate links retain their IDs and sharing behavior and that saved progress and notes survive a reload.

### Manual rollback tests

Run psql from this directory with a preconfigured connection to an isolated, disposable Supabase database. Verify the target and fixture privileges first. Use a separate database state for each row. The scripts wrap their changes in rollback transactions.

| Command | Required state |
| --- | --- |
| `psql -v ON_ERROR_STOP=1 -f tests/test_legacy_migration.sql` | Before assessed-awards.sql |
| `psql -v ON_ERROR_STOP=1 -f tests/test_upgrade20.sql` | Seeded through Batch 4, before upgrade20.sql, with the private upgrade input available in that session |
| `psql -v ON_ERROR_STOP=1 -f tests/test_awards.sql` | Fully seeded through upgrade20.sql |
| `psql -v ON_ERROR_STOP=1 -f tests/test_compact.sql` | Event and compaction functions installed |

The migration rehearsals include the SQL under test with relative psql includes. When provisioning session-local inputs, use the same psql session to include the test. Do not run these scripts against production.

## Cloud AI tutor

Cloudflare discovers functions/api/tutor.js at the repository root. The static build and dist directory stay unchanged. The function needs a Workers AI binding named AI. No model API credential belongs in browser source. Use the Cloudflare Pages project settings, Bindings, Add binding, Workers AI. Select the intended environment, name it AI and redeploy. Leave previews unbound unless deliberately testing them. No database migration is required.

The function checks the session against Supabase Auth and accepts only confirmed accounts. It sends the model only the question, topic and an optional study excerpt. The application does not log prompts or model responses. Cloudflare and Supabase process requests under their own policies. No model actions or tools are enabled. Responses are displayed as plain text.

Each running isolate permits up to five attempts per verified user and thirty per IP per minute. These are burst limits, not a global budget. Review Workers AI usage and plan before enabling. On a paid plan add account-level controls before wider rollout. Set TUTOR_DISABLED to 1 and redeploy to disable cloud requests, or remove the binding. Device AI and study hints remain independent.

### Shared allowance required before rollout

1. In Cloudflare → Storage & databases → D1, create a dedicated preview database. In its Console run the two statements in backend/tutor-budget.sql in order. Choose caps before inserting the row. The suggested 100/day and 2,000/month count provider attempts, including errors and retries. They do not guarantee a particular cost.
2. Workers & Pages → PyPath → Settings → Bindings → Preview → Add → D1 database. Use TUTOR_BUDGET and the preview database. Save and redeploy. Use isolated test accounts and a separate preview AI binding only for approved connected tests.
3. Before enabling production, repeat with a separate production database and Production binding. Never share the two counters. If unavailable, cloud requests stop. Local hints and Device AI remain available.
4. In the D1 console inspect SELECT * FROM tutor_budget. Change day_limit and month_limit on id 1 to adjust caps. Zero pauses calls. UTC counters reset on the first accepted attempt in a new period. Re-running setup does not overwrite an existing row. Configure provider billing alerts independently.
5. The counter stores only the date, counts, limits and a constant row ID. No learner identifiers or question text. Questions and topics go to the selected cloud provider, with an excerpt only on explicit per-question opt-in. Do not paste personal information.

### Optional Google Gemini routing

Keep the AI binding. By default every confirmed account uses Workers AI. Only use Gemini in a restricted deployment eligible under [Google terms](https://ai.google.dev/gemini-api/terms), including audience, location and billing requirements. Do not enable it on a site likely to be accessed by minors. The allowlist does not verify age or location. Check Google's data use terms before sending questions and exclude personal information.

In that Pages environment add GEMINI_API_KEY as an encrypted secret restricted to the Generative Language API and GEMINI_ADULT_USER_IDS as a comma-separated list of approved adult Supabase user UUIDs. Redeploy. Never put either in browser config or source. Set provider quotas before activation. Remove the list and redeploy to return to Cloudflare alone.

Gemini 3.1 Flash-Lite gets the same bounded learning input. Timeouts, connection failures, 408, 429 and server outages fall back once to Workers AI. Safety refusals, invalid credentials and rejected inputs do not retry. Test both provider labels with a confirmed account.

Run node backend/tests/cloud-tutor.mjs for offline checks. In an approved preview test a confirmed account, a guest, an unavailable binding and a short programming question. A simulated response does not verify a live model.
