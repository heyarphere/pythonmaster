# PyPath reference audit

Before changes at 89d3177. The main nav in index.html links to #guide as Study tools. None of the five destinations has its own nav link. app.js results() indexes individual #reference details, visual explainers and planner links, but omits the four reference headings. No standalone guide pages were tracked.

|Area|Existing content|Missing|
|---|---|---|
|Cheat sheets|guide.js has Python, HTTP, SQL and Git snippets|Dedicated page, Docker and FastAPI, direct nav and page search|
|Glossary|Five guide.js entries|Dedicated page, 100+ terms and direct discovery|
|FAQ|Three entries, including an outdated sync answer|Dedicated page, 25 answers and direct discovery|
|Common errors|Four short entries|Dedicated page, 30 causes and fixes and direct discovery|
|Interview prep|PyPath.html interview() has eight tracked questions. The field guide and global search expose Interview bank via data-plan.|Main nav link and a standalone, searchable bank. Preserve the existing planner practice records.|

Certificate preview and verification are in index.html, with public sharing in profile.html. No separate explanation page existed. The app.js language switch covers a handful of labels and uses a single browser-wide pypath.hi flag.

## After

Study tools in the main navigation and Ctrl/Cmd+K now link directly to the six pages under resources/. The five reference pages filter locally. Their static content remains readable without JavaScript. The catalog generator includes them in the sitemap.

|Page|Coverage|
|---|---|
|cheat-sheets.html|Python, HTTP, SQL, Git, Docker and FastAPI|
|glossary.html|121 definitions|
|faq.html|25 answers|
|common-errors.html|30 symptoms with causes and fixes|
|interview.html|16 questions with model answers, including the eight planner prompts|
|certificates.html|Pass requirements, legacy credit and limits of verification|
