# Lesson audit

## HTML practice

Eight stops keep their existing phase and step keys. Each of the 32 review items now includes an explanation, example, editable challenge, structural check and hint. Eight project briefs have separate workspaces. These device-only reviews do not grant assessed course credit.

## Original 20 assessment upgrade

**74 of 74 lessons have individual assessments.** Rows 1–20 retain their lesson IDs, slugs, examples and original question. Each now includes four more questions, explanations for all five, a scenario, a code-reading prompt, three hints and a unique exercise. The current totals are 370 questions, 74 exercises and 222 hints. The Baseline column describes historical status.

**Execution** — Chrome ran all 74 examples with local Pyodide 0.27.7. CPython ran the 20 original worked examples and all 20 new code-reading expressions. All 20 reference solutions passed 128 cases in Pyodide (20 examples and 108 private checks). No upgraded worked example or code-reading expression was skipped. The migration rehearsal retained all 74 existing passes and the original certificate UUID for a temporary learner.

## Batch 4 · URLs, DNS and HTTPS through Clients, servers and databases

**All 74 lessons are expanded. No outlines remain.** Rows 63–74 retain their original slugs and IDs. Each includes objectives, a concept, a worked example, pitfalls, a Hinglish summary, related on-site reading, five explained questions including a scenario and code reading, and a dedicated three-hint exercise. The Baseline column describes the old content. Rows 21–74 have private exercise rubrics. At the end of Batch 4 the initial 20 still had single questions and shared phase tasks.

**Execution** — All 12 worked examples and all 12 code-reading expressions ran in CPython. Chrome ran all 54 batch examples using the local Pyodide 0.27.7 package. The 12 new reference solutions passed 82 cases in Pyodide, comprising 12 samples and 70 private checks. Unexecuted Batch 4 snippets — none. The browser exercises use parsing and in-memory models. They do not connect to live databases, DNS, TLS, Redis or RabbitMQ. Password and JWT examples start from simulated verification results and do not authenticate credentials.

## Batch 3 · AWS and Render deployment through Status codes and errors

At the end of Batch 3, 62 lessons were expanded and 12 were still outlines. Rows 49–62 retain their original order, UUIDs and slugs. Each has objectives, a concept, a worked example, mistakes, a Hinglish recap, a related on-site lesson, five explained questions including scenario and code reading, and a unique three-hint exercise. The last column describes the baseline.

**Execution** — All 14 worked examples ran in CPython and Chrome with Pyodide 0.27.7. All 14 code-reading expressions were evaluated in CPython. The reference solutions passed 92 cases in Pyodide (14 public samples and 78 private cases). No Batch 3 executable lesson snippet was skipped. Cloud probes, ORM schema differences, container persistence and similar examples model the behavior in Python. The SQL placeholder example prepares a string and parameters without issuing a query. The bcrypt example checks UTF-8 size only. No cloud resources, real password hashing or live application database queries were needed to run those examples.

## Batch 2 · Generators and yield through Rate limiting

Rows 35–48 in the original audit order now have objectives, a concept, a worked example, common mistakes, a Hinglish summary and one related PyPath lesson each. Each has five explained questions including a scenario and a code-reading prompt, plus a unique exercise with three hints. The Baseline column is historical. At the end of Batch 2, 48 lessons were expanded and 26 were still outlines.

**Execution** — All 14 worked programs ran in CPython and Chrome with Pyodide 0.27.7. The Async Python example uses top-level await in PyPath. All 14 code-reading expressions ran in CPython. All 14 reference solutions ran against 87 cases in Pyodide (14 samples and 73 private cases). No Batch 2 worked example or quiz expression was skipped. The examples model hosting and framework behavior in Python. No live FastAPI server, Alembic database migration or pytest discovery process was needed for those snippets.

## Batch 1 · OpenAPI and API contracts through Monolith vs microservices

Rows 21–34 were the first 14 remaining outlines. Each now includes objectives, a concept, a worked example, common mistakes, a Hinglish recap, one related PyPath lesson, five explained questions and a unique three-hint exercise. The Baseline column records historical status. At the end of Batch 1 the 40 remaining outlines began with Generators and yield.

**Execution** — All 14 worked programs ran in CPython and Chrome with Pyodide 0.27.7. All 14 reference solutions also passed 76 cases (14 examples and 62 hidden checks) in Pyodide. Unexecuted Batch 1 programs — none. These are Python models of the concepts, without launching actual web servers, containers or databases. External CDN loading failed in this environment, so the browser run used the matching npm runtime via PYODIDE_DIR. Inline quiz expressions are reading prompts, outside the program count.

## Audit order

Baseline d59684f. Body words counted by whitespace, excluding code, quiz, practice and summary. A worked example requires a walkthrough or dedicated example field, not just runnable starter code. Stubs are bodies below 40 words. Ordered by original length with JSON order breaking ties. The first 20 have expanded lessons and retain their topic quizzes.

|Lesson|Before words|Now words|Concept|Worked before|Worked now|Quiz|Exercise|Baseline|
|---|---:|---:|---|---|---|---|---|---|
| Load balancing | 19 | 59 | Yes | No | Yes | 5 | Unique | Stub |
| Middleware | 21 | 63 | Yes | No | Yes | 5 | Unique | Stub |
| Transactions | 21 | 64 | Yes | No | Yes | 5 | Unique | Stub |
| API integration tests | 21 | 70 | Yes | No | Yes | 5 | Unique | Stub |
| Tables and keys | 21 | 63 | Yes | No | Yes | 5 | Unique | Stub |
| Identity and permissions | 22 | 64 | Yes | No | Yes | 5 | Unique | Stub |
| Pagination and filtering | 22 | 62 | Yes | No | Yes | 5 | Unique | Stub |
| Continuous integration | 22 | 59 | Yes | No | Yes | 5 | Unique | Stub |
| Response models and errors | 22 | 62 | Yes | No | Yes | 5 | Unique | Stub |
| Linux basics | 22 | 61 | Yes | No | Yes | 5 | Unique | Stub |
| Git commits and branches | 22 | 63 | Yes | No | Yes | 5 | Unique | Stub |
| Routers and dependencies | 23 | 65 | Yes | No | Yes | 5 | Unique | Stub |
| REST and CRUD operations | 23 | 65 | Yes | No | Yes | 5 | Unique | Stub |
| Flask routing | 23 | 59 | Yes | No | Yes | 5 | Unique | Stub |
| Logs and monitoring | 23 | 57 | Yes | No | Yes | 5 | Unique | Stub |
| Decorators | 23 | 57 | Yes | No | Yes | 5 | Unique | Stub |
| Virtual environments and pip | 23 | 66 | Yes | No | Yes | 5 | Unique | Stub |
| GitHub Actions CI/CD | 23 | 60 | Yes | No | Yes | 5 | Unique | Stub |
| Nginx reverse proxy | 24 | 56 | Yes | No | Yes | 5 | Unique | Stub |
| Conditions and comparisons | 24 | 59 | Yes | No | Yes | 5 | Unique | Stub |
| OpenAPI and API contracts | 24 | 166 | Yes | No | Yes | 5 | Unique | Stub |
| Request models and validation | 24 | 159 | Yes | No | Yes | 5 | Unique | Stub |
| Hosting an API | 24 | 153 | Yes | No | Yes | 5 | Unique | Stub |
| SQL queries and updates | 25 | 162 | Yes | No | Yes | 5 | Unique | Stub |
| REST vs GraphQL | 25 | 145 | Yes | No | Yes | 5 | Unique | Stub |
| Fixtures and dependency overrides | 25 | 146 | Yes | No | Yes | 5 | Unique | Stub |
| Docker Compose | 25 | 149 | Yes | No | Yes | 5 | Unique | Stub |
| Path and query parameters | 25 | 132 | Yes | No | Yes | 5 | Unique | Stub |
| Files and JSON | 26 | 142 | Yes | No | Yes | 5 | Unique | Stub |
| WebSockets | 26 | 142 | Yes | No | Yes | 5 | Unique | Stub |
| Django views and URLs | 26 | 146 | Yes | No | Yes | 5 | Unique | Stub |
| Configuration and secrets | 26 | 152 | Yes | No | Yes | 5 | Unique | Stub |
| Asyncio event loop | 26 | 151 | Yes | No | Yes | 5 | Unique | Stub |
| Monolith vs microservices | 26 | 157 | Yes | No | Yes | 5 | Unique | Stub |
| Generators and yield | 26 | 162 | Yes | No | Yes | 5 | Unique | Stub |
| Lists, dictionaries and sets | 26 | 163 | Yes | No | Yes | 5 | Unique | Stub |
| Backups and rollback | 26 | 169 | Yes | No | Yes | 5 | Unique | Stub |
| Alembic schema migrations | 27 | 171 | Yes | No | Yes | 5 | Unique | Stub |
| Your first FastAPI route | 27 | 169 | Yes | No | Yes | 5 | Unique | Stub |
| Anatomy of an HTTP request | 27 | 167 | Yes | No | Yes | 5 | Unique | Stub |
| Unit tests with pytest | 27 | 168 | Yes | No | Yes | 5 | Unique | Stub |
| Reliability and scaling | 27 | 161 | Yes | No | Yes | 5 | Unique | Stub |
| Classes and type hints | 27 | 176 | Yes | No | Yes | 5 | Unique | Stub |
| Loops and iteration | 27 | 165 | Yes | No | Yes | 5 | Unique | Stub |
| Queues and background jobs | 27 | 167 | Yes | No | Yes | 5 | Unique | Stub |
| Async Python | 27 | 167 | Yes | No | Yes | 5 | Unique | Stub |
| CORS and origins | 27 | 170 | Yes | No | Yes | 5 | Unique | Stub |
| Rate limiting | 28 | 168 | Yes | No | Yes | 5 | Unique | Stub |
| AWS and Render deployment | 28 | 170 | Yes | No | Yes | 5 | Unique | Stub |
| SQLAlchemy and migrations | 28 | 153 | Yes | No | Yes | 5 | Unique | Stub |
| SQL injection and XSS prevention | 28 | 150 | Yes | No | Yes | 5 | Unique | Stub |
| Functions and scope | 28 | 157 | Yes | No | Yes | 5 | Unique | Stub |
| GitHub and pull requests | 28 | 156 | Yes | No | Yes | 5 | Unique | Stub |
| Indexes and query plans | 28 | 168 | Yes | No | Yes | 5 | Unique | Stub |
| Modules and packages | 28 | 169 | Yes | No | Yes | 5 | Unique | Stub |
| Joins and aggregates | 28 | 166 | Yes | No | Yes | 5 | Unique | Stub |
| System design walkthrough | 29 | 171 | Yes | No | Yes | 5 | Unique | Stub |
| Containers and images | 29 | 170 | Yes | No | Yes | 5 | Unique | Stub |
| Clean code and type hints | 29 | 161 | Yes | No | Yes | 5 | Unique | Stub |
| Caching and invalidation | 30 | 172 | Yes | No | Yes | 5 | Unique | Stub |
| Bcrypt password hashing | 30 | 180 | Yes | No | Yes | 5 | Unique | Stub |
| Status codes and errors | 30 | 169 | Yes | No | Yes | 5 | Unique | Stub |
| URLs, DNS and HTTPS | 30 | 187 | Yes | No | Yes | 5 | Unique | Stub |
| Variables and data types | 30 | 165 | Yes | No | Yes | 5 | Unique | Stub |
| PostgreSQL and MySQL | 30 | 173 | Yes | No | Yes | 5 | Unique | Stub |
| Password verification | 31 | 168 | Yes | No | Yes | 5 | Unique | Stub |
| Celery and RabbitMQ | 31 | 169 | Yes | No | Yes | 5 | Unique | Stub |
| OAuth2 scopes | 31 | 155 | Yes | No | Yes | 5 | Unique | Stub |
| Redis caching | 31 | 187 | Yes | No | Yes | 5 | Unique | Stub |
| Complexity and data structures | 32 | 168 | Yes | No | Yes | 5 | Unique | Stub |
| Sessions and tokens | 32 | 168 | Yes | No | Yes | 5 | Unique | Stub |
| Errors and debugging | 32 | 158 | Yes | No | Yes | 5 | Unique | Stub |
| JWT claims and expiry | 34 | 184 | Yes | No | Yes | 5 | Unique | Stub |
| Clients, servers and databases | 34 | 180 | Yes | No | Yes | 5 | Unique | Stub |
