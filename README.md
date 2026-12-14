# PyPath

Python backend learning dashboard for multiple learners. The app contains eight phases, 48 lessons, exercises, project milestones, quizzes, a cumulative test, study planning, time logs, notes, interviews and a final checklist.

Visit [the PyPath website](https://heyarphere.github.io/pythonmaster/) to explore the curriculum and try a sample lesson before opening the dashboard.

## Student dashboard on GitHub Pages

Open [PyPath student login](https://heyarphere.github.io/pythonmaster/PyPath.html?student=1) and choose **Continue with Puter**. Each student signs in or creates their own Puter account. Open the same link and use the same account on another device. PyPath loads the latest changes on opening or returning to the tab. You can also open **Study settings → Sync now**. Sign out in Study settings on shared devices.

The Pages edition uses Puter's hosted sign-in and private per-user key-value storage. New accounts start with a fresh study plan. To transfer existing browser progress, export a backup in the browser-only dashboard, sign in, then use **Study settings → Restore backup**. Restoring replaces the current account plan after confirmation.

The browser-only dashboard also works without signing in. Its records and downloaded backups stay separate from account data.

## ChatGPT Sites edition

When deployed with public Site access, anyone can open the sign-in page. Each learner signs in with a ChatGPT account, and PyPath saves their study plan, notes and progress under that account. The dashboard uses the authenticated account ID from Sites to select the learner's records. Sign out from Settings. To bring over work from the offline edition, export a JSON backup there and use Restore backup from Settings after signing in.

## Standalone use

Open PyPath.html in a normal Chrome or Edge window. Keep the file in the same location and use the same browser profile. Settings lets you export and restore a JSON backup. Export before clearing browser data, moving or replacing the file, or switching devices. Private browsing may discard your progress. Learning content and tracking work locally. External learning resources need an internet connection.

## Project structure

- worker/index.js contains the page, curriculum, client interactions and API handler.
- drizzle/0000_study.sql creates the per-learner storage table.
- .openai/hosting.json defines the Site identity and the DB binding.
- scripts/preview.mjs runs an isolated in-memory local demo on loopback with a test identity.
- scripts/check.mjs exercises the dashboard and API with simulated browser events and SQLite.

## Development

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
