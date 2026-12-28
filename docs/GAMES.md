# Contributing to the study arcade

The six practice games are separate from student records, cloud AI and grading. All decisions use simulated inputs. The Python, SQL and JavaScript examples are readable text. No code submitted by a student is evaluated.

| Change | File under frontend/src/games |
| --- | --- |
| Game selector and controls | index.html |
| Colour, layout and reduced motion | arcade.css |
| Shuffle, retries and revision | engine.js |
| Accessible page updates and copy action | play.js |
| Subject missions | html.js, css.js, javascript.js, python.js, sql.js, backend.js |

## Add a mission

1. Pick a subject file. Keep its existing key. Append a round with a short topic, goal, visible example and three distinct choices.
2. Each choice contains its label and an explanation. Set correct to the zero-based index before shuffling. Explain what happens to the data.
3. Check the related project link. Keep all content public and ungraded. Do not include answer keys from private assessments.
4. Adjust the expected total in frontend/tests/arcade.mjs for a deliberate change. Run node frontend/tests/arcade.mjs from the repo root. This checks the engine without a browser.
5. Entry links come from frontend/scripts/html_hub.py and frontend/scripts/technologies.py. Never edit dist or .preview.

## Manual acceptance after browser clearance

Start at each hub. Play with keyboard alone, try two wrong options and solve. Confirm each explanation is announced. Verify only missed rounds return, including a new mistake during revision. Check restart, clipboard rejection and the linked project. At 320 and 474 pixels and 200% zoom check wrapping, contrast, focus and motion reduction. No scores should appear in assessed progress.

## Other areas

Frontend lessons live in frontend/content. Static generation lives in frontend/scripts. Cloudflare requests live in functions/api. Supabase migrations and database tests live in backend. No backend migration is needed for this feature.

Night Train uses night-train.js and night-train.css for the ticket simulator. The offline bundle is built by frontend/scripts/arcade_review.py. Run frontend/tests/arcade_isolated.py only on an approved disposable isolated Linux runner.

## Last train to Delhi

The code lab uses ticket-lab.js and ticket-lab.css. The browser parses markup inside an inert template and renders only reconstructed controls. Each of the three stops checks label association, FormData and button behaviour. The optional download contains passive reconstructed elements only. The hosted arcade loads the existing tutor through arcade-tutor.js. The offline packager excludes that module. The lab never sends editor content to a tutor or booking service.
