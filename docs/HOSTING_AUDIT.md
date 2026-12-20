# Cloudflare Pages cutover

The reviewed baseline was e47d8f7. GitHub hosts source only. No Pages workflow exists in the checkout. The repository Pages setting was previously disabled and remains a manual check. No account settings are managed by this change.

## Fixed

- hosting.json and scripts/hosting.py now default to the assigned Cloudflare origin at the root. Retired target and subpath selections fail explicitly.
- scripts/course.py writes shell metadata, lesson pages, legacy stubs, robots and the first sitemap. scripts/catalog.py writes guides and the final sitemap. scripts/pages.py builds dist, replaces legacy files with both URL forms, stamps social images and fingerprints sw.js.
- scripts/check-links.mjs checks root metadata, source file links and deployed clean paths. scripts/test_pages.py resolves clean sitemap locations back to files. scripts/test_deploy.py simulates two Cloudflare releases. The previous GitHub test target is retired.

## Already OK

- manifest.webmanifest uses relative start and scope. app.js registers sw.js relative to the module root. The worker separates caches by scope, bypasses callback queries and cannot clear storage on another origin.
- config.js derives the browser root from its own URL. Cloudflare emits CLEAN_URLS=true. All four authentication actions use this root. The raw local static checkout retains index.html for file-based testing. Certificate and profile links follow the current host.
- Historical audit and change records may mention the retired address. Third-party GitHub source links remain intentional.

## Still open

Follow the README cutover checklist. Preserve local-only work before removing the old worker. Verify deployed headers and actual email and Google returns before removing obsolete redirect entries. A local build does not verify dashboard settings.
