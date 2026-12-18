# Lesson audit

## Batch 1 · OpenAPI and API contracts through Monolith vs microservices

Rows 21–34 were the first 14 remaining outlines. Each now includes objectives, a concept, a worked example, common mistakes, a Hinglish recap, one related PyPath lesson, five explained questions and a unique three-hint exercise. The Baseline column records historical status. The 40 remaining outlines begin with Generators and yield.

**Execution** — All 14 worked programs ran in CPython and Chrome with Pyodide 0.27.7. All 14 reference solutions also passed 76 cases (14 examples and 62 hidden checks) in Pyodide. Unexecuted Batch 1 programs — none. These are Python models of the concepts, without launching actual web servers, containers or databases. External CDN loading failed in this environment, so the browser run used the matching npm runtime via PYODIDE_DIR. Inline quiz expressions are reading prompts, outside the program count.

## Audit order

Baseline d59684f. Body words counted by whitespace, excluding code, quiz, practice and summary. A worked example requires a walkthrough or dedicated example field, not just runnable starter code. Stubs are bodies below 40 words. Ordered by original length with JSON order breaking ties. The first 20 have expanded lessons and retain their topic quizzes.

|Lesson|Before words|Now words|Concept|Worked before|Worked now|Quiz|Exercise|Baseline|
|---|---:|---:|---|---|---|---|---|---|
| Load balancing | 19 | 59 | Yes | No | Yes | Yes | Yes | Stub |
| Middleware | 21 | 63 | Yes | No | Yes | Yes | Yes | Stub |
| Transactions | 21 | 64 | Yes | No | Yes | Yes | Yes | Stub |
| API integration tests | 21 | 70 | Yes | No | Yes | Yes | Yes | Stub |
| Tables and keys | 21 | 63 | Yes | No | Yes | Yes | Yes | Stub |
| Identity and permissions | 22 | 64 | Yes | No | Yes | Yes | Yes | Stub |
| Pagination and filtering | 22 | 62 | Yes | No | Yes | Yes | Yes | Stub |
| Continuous integration | 22 | 59 | Yes | No | Yes | Yes | Yes | Stub |
| Response models and errors | 22 | 62 | Yes | No | Yes | Yes | Yes | Stub |
| Linux basics | 22 | 61 | Yes | No | Yes | Yes | Yes | Stub |
| Git commits and branches | 22 | 63 | Yes | No | Yes | Yes | Yes | Stub |
| Routers and dependencies | 23 | 65 | Yes | No | Yes | Yes | Yes | Stub |
| REST and CRUD operations | 23 | 65 | Yes | No | Yes | Yes | Yes | Stub |
| Flask routing | 23 | 59 | Yes | No | Yes | Yes | Yes | Stub |
| Logs and monitoring | 23 | 57 | Yes | No | Yes | Yes | Yes | Stub |
| Decorators | 23 | 57 | Yes | No | Yes | Yes | Yes | Stub |
| Virtual environments and pip | 23 | 66 | Yes | No | Yes | Yes | Yes | Stub |
| GitHub Actions CI/CD | 23 | 60 | Yes | No | Yes | Yes | Yes | Stub |
| Nginx reverse proxy | 24 | 56 | Yes | No | Yes | Yes | Yes | Stub |
| Conditions and comparisons | 24 | 59 | Yes | No | Yes | Yes | Yes | Stub |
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
| Generators and yield | 26 | 26 | Yes | No | No | Yes | No | Stub |
| Lists, dictionaries and sets | 26 | 26 | Yes | No | No | Yes | Yes | Stub |
| Backups and rollback | 26 | 26 | Yes | No | No | Yes | Yes | Stub |
| Alembic schema migrations | 27 | 27 | Yes | No | No | Yes | No | Stub |
| Your first FastAPI route | 27 | 27 | Yes | No | No | Yes | Yes | Stub |
| Anatomy of an HTTP request | 27 | 27 | Yes | No | No | Yes | Yes | Stub |
| Unit tests with pytest | 27 | 27 | Yes | No | No | Yes | Yes | Stub |
| Reliability and scaling | 27 | 27 | Yes | No | No | Yes | Yes | Stub |
| Classes and type hints | 27 | 27 | Yes | No | No | Yes | Yes | Stub |
| Loops and iteration | 27 | 27 | Yes | No | No | Yes | Yes | Stub |
| Queues and background jobs | 27 | 27 | Yes | No | No | Yes | Yes | Stub |
| Async Python | 27 | 27 | Yes | No | No | Yes | Yes | Stub |
| CORS and origins | 27 | 27 | Yes | No | No | Yes | No | Stub |
| Rate limiting | 28 | 28 | Yes | No | No | Yes | No | Stub |
| AWS and Render deployment | 28 | 28 | Yes | No | No | Yes | No | Stub |
| SQLAlchemy and migrations | 28 | 28 | Yes | No | No | Yes | Yes | Stub |
| SQL injection and XSS prevention | 28 | 28 | Yes | No | No | Yes | No | Stub |
| Functions and scope | 28 | 28 | Yes | No | No | Yes | Yes | Stub |
| GitHub and pull requests | 28 | 28 | Yes | No | No | Yes | Yes | Stub |
| Indexes and query plans | 28 | 28 | Yes | No | No | Yes | Yes | Stub |
| Modules and packages | 28 | 28 | Yes | No | No | Yes | Yes | Stub |
| Joins and aggregates | 28 | 28 | Yes | No | No | Yes | Yes | Stub |
| System design walkthrough | 29 | 29 | Yes | No | No | Yes | Yes | Stub |
| Containers and images | 29 | 29 | Yes | No | No | Yes | Yes | Stub |
| Clean code and type hints | 29 | 29 | Yes | No | No | Yes | No | Stub |
| Caching and invalidation | 30 | 30 | Yes | No | No | Yes | Yes | Stub |
| Bcrypt password hashing | 30 | 30 | Yes | No | No | Yes | No | Stub |
| Status codes and errors | 30 | 30 | Yes | No | No | Yes | Yes | Stub |
| URLs, DNS and HTTPS | 30 | 30 | Yes | No | No | Yes | Yes | Stub |
| Variables and data types | 30 | 30 | Yes | No | No | Yes | Yes | Stub |
| PostgreSQL and MySQL | 30 | 30 | Yes | No | No | Yes | No | Stub |
| Password verification | 31 | 31 | Yes | No | No | Yes | Yes | Stub |
| Celery and RabbitMQ | 31 | 31 | Yes | No | No | Yes | No | Stub |
| OAuth2 scopes | 31 | 31 | Yes | No | No | Yes | No | Stub |
| Redis caching | 31 | 31 | Yes | No | No | Yes | No | Stub |
| Complexity and data structures | 32 | 32 | Yes | No | No | Yes | Yes | Stub |
| Sessions and tokens | 32 | 32 | Yes | No | No | Yes | Yes | Stub |
| Errors and debugging | 32 | 32 | Yes | No | No | Yes | Yes | Stub |
| JWT claims and expiry | 34 | 34 | Yes | No | No | Yes | No | Stub |
| Clients, servers and databases | 34 | 34 | Yes | No | No | Yes | Yes | Stub |
