# PyPath release checks

Baseline 5a6e83b. Eleven numbered commits correspond to the eleven requested items. A separate deployment follow-up addressed a mismatched cached HTML shell found on GitHub Pages after the eleven item commits. The previous AUDIT.md describes the earlier release.

| # | Status | Finding and resolution |
|---|---|---|
| 1 | Fixed | index.html previously shipped an empty phase grid. scripts/roadmap.py now generates eight native details sections and 74 real anchors. Chrome opened the first lesson with JavaScript disabled. app.js preserves the static grid on missing JSON. |
| 2 | Fixed | Replaced the UUID destinations with 74 lessons/<slug>.html documents. scripts/course.py retains old bookmarks through redirects. The reader and app.js use same-tab URLs, optional boxed references and stable progress IDs. npm run check:links rejects external, duplicated, missing and new-tab primary links. |
| 3 | Fixed | The hero linked to the login explainer. It now leads to lessons/variables-and-data-types.html. The login explainer remains in the HTTP lab. |
| 4 | Fixed | app.js showRecovery and watchRecovery now give invalid links their own heading. A query hint alone cannot turn a signup code into a recovery session. The client checks the user before displaying password fields. See the authentication review below. |
| 5 | Fixed | app.js shelf hides the local-only link after login. The header selects guest or student mode. New users with local data see an import offer after authentication. PyPath.html asks before copying and student-cloud.js merges by ID. The original device copy stays intact. |
| 6 | Fixed | There were two launch buttons and two CodeMirror instances. One button and one movable workspace now serve both contexts with independent drafts. The existing worker time limit, browser limits note and loading state remain. style.css adds a visible loading skeleton. |
| 7 | Fixed | The home title now matches its Open Graph and Twitter titles. Each canonical lesson has its own matching trio, description, image and URL. app.js and PyPath.html update titles on navigation. The hero now demonstrates a simulated response without contacting the health RPC. |
| 8 | Fixed | repos/index.html and 42 individual guides now cover purpose, level, package demo, source file, related lessons and an optional GitHub link. scripts/stats.py obtained public API statistics for all 42. The GitHub connector confirmed all 42 recommended source paths. Rebuild to update the snapshot. Failed requests show no guessed counts. |
| 9 | Fixed | The old eight-project shortcut now opens projects/index.html. Twelve briefs have 36 persistent milestones, rubrics and reference repository guides. The planner retains its original eight projects to preserve previous records. |
| 10 | Fixed | 22 home resources and 20 planner resources now open local summaries. Specific sources open separately with noopener. New Supabase resources use resources/detail.html. Thirteen existing URLs were replaced by matching ID and old value. The live resources table returned eight direct videos and zero channel/search links afterward. |
| 11 | Fixed | Expanded scripts/test_pages.py and scripts/check-links.mjs. Tests exposed planner social titles drifting from the active view and a reload check reading the XP placeholder before hydration. Fixed both. Final local Chrome checks passed. |

## Authentication review

- Already OK — Email sign-in and signup use Supabase. The frontend requires a trimmed signup name, native email validation and an eight-character signup password. The provider owns password storage, email confirmation and session lifetime. Google sign-in uses the existing OAuth configuration.
- Already OK — Local logout requests signOut and handles failure. Forgot password is sign-in only, prefills email, handles provider throttling and sends an index.html return URL.
- Fixed — An invalid callback displayed the new-password heading, a recent Google attempt could swallow a PKCE code, and an unrelated code with a recovery hint could show the wrong UI. Recovery now waits for session initialization and checks the exchange type or recovery event for codes, matches hash callbacks and revalidates the account. Expired links hide the form. Confirmation mismatch blocks updates. The reset form retains its existing six-character minimum, subject to stronger provider rules.
- Tested with an isolated synthetic SDK in Chrome. Signup, confirmation prompt, sign-in, logout, reset request, rate limiting, unrelated callbacks, expired links, mismatched passwords and successful PKCE/hash updates passed. No production password was changed and no real email was sent.

## Verification and limits

- npm run check:links passed for 240 static documents, including compatibility redirects. An intentionally external first lesson failed the checker. The browser suite covered all 74 route URLs and starters, JavaScript-free reading, a 360px viewport, navigation, project persistence, both themes, offline reload, editor reuse, notes and guest XP.
- No uncaught exceptions or unexpected console errors appeared on the tested local routes. Tests intentionally block external requests and exclude the resulting network-denial messages. These checks do not prove CDN availability or continuous third-party video playback.
- node scripts/check-student.mjs and node scripts/check.mjs passed, including a simulated guest merge, account isolation, planner views and concurrent saves. The latter covers the separate worker edition.
- Still open for live QA — Real inbox delivery, configured expiry, replay on another browser, a new Google account and a real student import across devices. A PKCE email link requires the browser that requested it. Guest import covers planner entries and course completions. Local flashcards and lesson scratch notes remain separate. Project milestones are browser-local. Newly authored lessons need a snapshot rebuild to receive static slugs. Package examples were not installed and executed individually.

## Published cache mismatch

The first public Lesson 1 request paired the new reader with an older index.html that lacked the local planner element. This produced an exception in shelf. The follow-up versions the reader, shell, app and data together, validates the shell before replacing static HTML, and tests stale-shell fallback. The service worker refreshes the versioned assets on installation.

## Short test checklist

1. Disable JavaScript, expand a phase and open Lesson 1. Re-enable it and try search, next, back and the standalone editor.
2. Create a guest task, register a disposable account, confirm email and approve the import. Verify the task on a second device and sign out.
3. Request a password reset, follow the latest link, update, sign in and replay the link. The expired link must not show password fields.
4. Open a resource, repository and project on a phone. Tick a milestone, reload, and verify only optional references open in a new tab.
