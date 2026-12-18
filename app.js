import {external,showDiagram} from './hub.js';
import {configured, getClient, pages, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY} from './supabase-client.js';

const $ = selector => document.querySelector(selector);
const make = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
function status(selector, message = '', error = false) {
  const node = $(selector);
  node.textContent = message;
  node.classList.toggle('error', error);
}
let db, sessionUser = null, catalog = [], completed = new Set(), filter = 'All';
let activeLesson = null, cloudCatalog = false, progressReady = false, marking = false;
let userEpoch = 0, refreshEpoch = 0, mode = 'login';
const sorted = (a,b) => a.position - b.position || a.id.localeCompare(b.id);


// The snapshot contains public learning material only. Live edits win by ID.
const baseline = [
 {
  "id": "02727824-b4a6-5652-826d-6139d0886be7",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "position": 1,
  "level": "Intermediate",
  "title": "Identity and permissions",
  "body": "Authentication establishes who is calling. Authorization checks whether that identity may act on a particular record. Always check ownership on the server.",
  "project": "",
  "practice": "Explain why hiding an edit button cannot protect another user’s task.",
  "starter_code": "print('edit' in {'read','edit'})",
  "easy_explanation": "Think of a id check. verify identity, then check permissions.",
  "diagram_mermaid": "flowchart TD\nN0[\"ID check\"] --> N1[\"Verify identity\"] --> N2[\"Check permissions\"]",
  "doc_url": "https://cheatsheetseries.owasp.org/",
  "youtube_url": "https://www.youtube.com/results?search_query=Identity%20and%20permissions%20Python%20backend%20tutorial",
  "quiz_question": "What checks permission to edit?",
  "quiz_options": [
   "Authentication",
   "Authorization",
   "Serialization"
  ],
  "correct_answer": "Authorization"
 },
 {
  "id": "030cc1a9-f7e9-40fd-bb20-401b5b036084",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "position": 9,
  "level": "Intermediate",
  "title": "Alembic schema migrations",
  "body": "A migration is a numbered renovation plan. Alembic applies ordered changes to a SQLAlchemy schema. Here we model adding a column to existing rows with a default.",
  "project": "",
  "practice": "",
  "starter_code": "rows = [{'id': 1}]\nfor row in rows:\n    row.setdefault('active', True)\nprint(rows)",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Old rows\"] --> N1[\"Upgrade schema\"] --> N2[\"Backfilled rows\"]",
  "doc_url": "https://alembic.sqlalchemy.org/en/latest/",
  "youtube_url": "https://www.youtube.com/results?search_query=Alembic%20schema%20migrations%20Python%20backend%20tutorial",
  "quiz_question": "What changes a schema over time?",
  "quiz_options": [
   "Migration",
   "Request header",
   "Socket"
  ],
  "correct_answer": "Migration"
 },
 {
  "id": "0366d783-60b4-5895-b649-a54f4ed2e1ec",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "position": 2,
  "level": "Intermediate",
  "title": "Password verification",
  "body": "Registration stores a password hash using a password hashing library. During sign-in, verification checks the supplied password against the stored hash. A unique salt helps identical passwords produce different stored values.",
  "project": "",
  "practice": "Use sample text only. Hash it twice and compare the results. Verify both hashes.",
  "starter_code": "import secrets; print(len(secrets.token_bytes(16)))",
  "easy_explanation": "Think of a lock. verify password hash, then allow sign in.",
  "diagram_mermaid": "flowchart TD\nN0[\"Lock\"] --> N1[\"Verify password hash\"] --> N2[\"Allow sign in\"]",
  "doc_url": "https://cheatsheetseries.owasp.org/",
  "youtube_url": "https://www.youtube.com/results?search_query=Password%20verification%20Python%20backend%20tutorial",
  "quiz_question": "What should a service store for password verification?",
  "quiz_options": [
   "Plain password",
   "Base64 password",
   "Salted password hash"
  ],
  "correct_answer": "Salted password hash"
 },
 {
  "id": "04581f2e-a203-5b79-a396-ce1dda664581",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "position": 7,
  "level": "Intermediate",
  "title": "Caching and invalidation",
  "body": "A cache reuses expensive results. Cache keys must include all factors that affect a result, including user scope. Expiry bounds staleness, while invalidation can remove outdated values after a write.",
  "project": "",
  "practice": "Design a cache for public book details. Describe what readers see immediately after an edit.",
  "starter_code": "cache={'item':2}; cache.pop('item'); print(cache)",
  "easy_explanation": "Think of a nearby shelf. check stored result, then refresh stale copy.",
  "diagram_mermaid": "flowchart TD\nN0[\"Nearby shelf\"] --> N1[\"Check stored result\"] --> N2[\"Refresh stale copy\"]",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "youtube_url": "https://www.youtube.com/results?search_query=Caching%20and%20invalidation%20Python%20backend%20tutorial",
  "quiz_question": "What prevents stale reads after an update?",
  "quiz_options": [
   "Invalidate the cached value",
   "Cache forever",
   "Disable writes"
  ],
  "correct_answer": "Invalidate the cached value"
 },
 {
  "id": "088d5440-95cd-4e23-b1ad-664de2acbb6e",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 10,
  "level": "Advanced",
  "title": "Nginx reverse proxy",
  "body": "Nginx is a front desk. It receives public HTTP traffic and forwards requests to internal app servers. Here a URL prefix chooses an upstream.",
  "project": "",
  "practice": "",
  "starter_code": "path = '/api/books'\nprint('backend' if path.startswith('/api/') else 'static')",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Browser\"] --> N1[\"Nginx\"] --> N2[\"App server\"]",
  "doc_url": "https://nginx.org/en/docs/",
  "youtube_url": "https://www.youtube.com/results?search_query=Nginx%20reverse%20proxy%20Python%20backend%20tutorial",
  "quiz_question": "What forwards requests to an upstream?",
  "quiz_options": [
   "Reverse proxy",
   "Database key",
   "Generator"
  ],
  "correct_answer": "Reverse proxy"
 },
 {
  "id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "kind": "phase",
  "parent_id": null,
  "position": 8,
  "level": "Advanced",
  "title": "Testing & System Design",
  "body": "Practice Testing & System Design through guided examples and a project.",
  "project": "Test and monitor a learning platform",
  "practice": "",
  "starter_code": null,
  "easy_explanation": null,
  "diagram_mermaid": null,
  "doc_url": null,
  "youtube_url": null,
  "quiz_question": null,
  "quiz_options": null,
  "correct_answer": null
 },
 {
  "id": "0cdad0d3-1e7f-5add-8142-9d132379156f",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 9,
  "level": "Beginner",
  "title": "Files and JSON",
  "body": "A JSON document stores structured data as text. Loads parses a string and dumps produces one. A with block closes a file even if reading fails.",
  "project": "",
  "practice": "Save a list of sessions. Reload it and handle the case where the file is missing.",
  "starter_code": "import json; print(json.loads('{\"id\":7}')['id'])",
  "easy_explanation": "Think of a packing list. encode json, then write file.",
  "diagram_mermaid": "flowchart TD\nN0[\"Packing list\"] --> N1[\"Encode JSON\"] --> N2[\"Write file\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Files%20and%20JSON%20Python%20backend%20tutorial",
  "quiz_question": "What parses JSON text?",
  "quiz_options": [
   "json.loads",
   "json.dumps",
   "str"
  ],
  "correct_answer": "json.loads"
 },
 {
  "id": "0eee2d81-85a7-5145-923f-b1cac23c3784",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "position": 5,
  "level": "Intermediate",
  "title": "Routers and dependencies",
  "body": "An APIRouter groups endpoints. Depends asks FastAPI to supply a value, so shared logic such as reading pagination options can be tested separately.",
  "project": "",
  "practice": "Add a second endpoint using the same dependency. Limit the maximum page size.",
  "starter_code": "def current_user(): return 'Ada'\nprint(current_user())",
  "easy_explanation": "Think of a plug socket. resolve dependency, then call endpoint.",
  "diagram_mermaid": "flowchart TD\nN0[\"Plug socket\"] --> N1[\"Resolve dependency\"] --> N2[\"Call endpoint\"]",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Routers%20and%20dependencies%20Python%20backend%20tutorial",
  "quiz_question": "Which helper injects a FastAPI dependency?",
  "quiz_options": [
   "Response",
   "Path",
   "Depends"
  ],
  "correct_answer": "Depends"
 },
 {
  "id": "0f2da001-92f7-5095-beb9-f84769140330",
  "kind": "phase",
  "parent_id": null,
  "position": 4,
  "level": "Intermediate",
  "title": "Databases & ORM",
  "body": "Practice Databases & ORM through guided examples and a project.",
  "project": "Store orders and optimize queries",
  "practice": "",
  "starter_code": null,
  "easy_explanation": null,
  "diagram_mermaid": null,
  "doc_url": null,
  "youtube_url": null,
  "quiz_question": null,
  "quiz_options": null,
  "correct_answer": null
 },
 {
  "id": "17dab437-83bc-5907-bbd3-2ad2fc26f55a",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "position": 5,
  "level": "Advanced",
  "title": "Complexity and data structures",
  "body": "Big O describes how work grows with input size. A nested scan over two long lists can grow quadratically. Building a set once can turn repeated membership checks into average constant-time lookups.",
  "project": "",
  "practice": "Compare the set approach with checking a list. Explain the trade-off in memory.",
  "starter_code": "print(3 in {1,2,3})",
  "easy_explanation": "Think of a phone book. choose lookup strategy, then measure work.",
  "diagram_mermaid": "flowchart TD\nN0[\"Phone book\"] --> N1[\"Choose lookup strategy\"] --> N2[\"Measure work\"]",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "youtube_url": "https://www.youtube.com/results?search_query=Complexity%20and%20data%20structures%20Python%20backend%20tutorial",
  "quiz_question": "Average set membership complexity?",
  "quiz_options": [
   "O(n squared)",
   "O(n log n)",
   "O(1)"
  ],
  "correct_answer": "O(1)"
 },
 {
  "id": "1cdc1539-2c6d-400d-841a-3ad7ab577053",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "position": 6,
  "level": "Intermediate",
  "title": "Bcrypt password hashing",
  "body": "Bcrypt makes checking guesses deliberately expensive. A random salt makes identical passwords produce different stored hashes. A real service uses a library to hash and verify. Inspect salt uniqueness here.",
  "project": "",
  "practice": "",
  "starter_code": "import secrets\nsalts = [secrets.token_hex(16) for _ in range(2)]\nprint(salts[0] != salts[1])",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Password and salt\"] --> N1[\"Bcrypt\"] --> N2[\"Stored hash\"]",
  "doc_url": "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html",
  "youtube_url": "https://www.youtube.com/results?search_query=Bcrypt%20password%20hashing%20Python%20backend%20tutorial",
  "quiz_question": "Why use a random salt?",
  "quiz_options": [
   "Recover plaintext",
   "Distinguish equal passwords",
   "Shorten passwords"
  ],
  "correct_answer": "Distinguish equal passwords"
 },
 {
  "id": "1fd3f96b-8bc9-5364-b197-c757786fa98d",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "position": 4,
  "level": "Beginner",
  "title": "REST and CRUD operations",
  "body": "An API is a contract between programs. REST-style HTTP APIs use resource URLs and method semantics. CRUD means create, read, update and delete.",
  "project": "",
  "practice": "Design URLs for a book collection. Explain what repeating a create request might do.",
  "starter_code": "print({'GET':'read','POST':'create'})",
  "easy_explanation": "Think of a library desk. choose http method, then update resource.",
  "diagram_mermaid": "flowchart TD\nN0[\"Library desk\"] --> N1[\"Choose HTTP method\"] --> N2[\"Update resource\"]",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "youtube_url": "https://www.youtube.com/results?search_query=REST%20and%20CRUD%20operations%20Python%20backend%20tutorial",
  "quiz_question": "Which method retrieves a resource?",
  "quiz_options": [
   "DELETE",
   "GET",
   "PATCH"
  ],
  "correct_answer": "GET"
 },
 {
  "id": "283746e9-7e35-416f-9486-7d0a4bd1ab7f",
  "kind": "lesson",
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "position": 5,
  "level": "Advanced",
  "title": "WebSockets",
  "body": "A WebSocket is like an open phone call. Both ends can send messages over one connection. Model a chat stream by processing multiple messages in sequence.",
  "project": "",
  "practice": "",
  "starter_code": "for message in ['hello','ready','bye']:\n    print('Received:', message)",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Handshake\"] --> N1[\"Open connection\"] --> N2[\"Exchange messages\"] --> N3[\"Close\"]",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API",
  "youtube_url": "https://www.youtube.com/results?search_query=WebSockets%20Python%20backend%20tutorial",
  "quiz_question": "What stays open between messages?",
  "quiz_options": [
   "Connection",
   "Transaction",
   "File"
  ],
  "correct_answer": "Connection"
 },
 {
  "id": "2ae5661e-4edf-426b-8101-1cd3b9f1c6c8",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "position": 7,
  "level": "Intermediate",
  "title": "Rate limiting",
  "body": "A rate limit is a ticket quota per time window. Count requests per client and return 429 when the quota runs out. Production instances need a shared counter.",
  "project": "",
  "practice": "",
  "starter_code": "for count in range(1,5):\n    print(200 if count <= 3 else 429)",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Client\"] --> N1[\"Count requests\"] --> N2[\"Allow or return 429\"]",
  "doc_url": "https://cheatsheetseries.owasp.org/",
  "youtube_url": "https://www.youtube.com/results?search_query=Rate%20limiting%20Python%20backend%20tutorial",
  "quiz_question": "Which status means too many requests?",
  "quiz_options": [
   "200",
   "301",
   "429"
  ],
  "correct_answer": "429"
 },
 {
  "id": "2c1a883e-e85d-596c-bf9b-94fdfa852646",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "position": 1,
  "level": "Intermediate",
  "title": "Your first FastAPI route",
  "body": "A decorator registers a function for a method and path. The server calls that function for matching requests. FastAPI turns the returned dictionary into a JSON response.",
  "project": "",
  "practice": "Run fastapi dev main.py. Visit /health and /docs on the local address it prints.",
  "starter_code": "def health(): return {'status':'ready'}\nprint(health())",
  "easy_explanation": "Think of a reception desk. match route, then return json.",
  "diagram_mermaid": "flowchart TD\nN0[\"Reception desk\"] --> N1[\"Match route\"] --> N2[\"Return JSON\"]",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Your%20first%20FastAPI%20route%20Python%20backend%20tutorial",
  "quiz_question": "Which decorator registers a FastAPI GET route?",
  "quiz_options": [
   "@app.post",
   "@app.get",
   "@app.delete"
  ],
  "correct_answer": "@app.get"
 },
 {
  "id": "30132015-0fd9-499a-8a49-65b64df19fbd",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "position": 7,
  "level": "Intermediate",
  "title": "Django views and URLs",
  "body": "Django is a furnished apartment with routing, models and admin tools. A URL pattern sends a request to a view. Model that dispatch with a dictionary.",
  "project": "",
  "practice": "",
  "starter_code": "def home():\n    return 'Welcome'\n\nroutes = {'/': home}\nprint(routes['/']())",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"URL\"] --> N1[\"View\"] --> N2[\"Response\"]",
  "doc_url": "https://docs.djangoproject.com/en/stable/",
  "youtube_url": "https://www.youtube.com/results?search_query=Django%20views%20and%20URLs%20Python%20backend%20tutorial",
  "quiz_question": "What handles the matched request?",
  "quiz_options": [
   "Migration",
   "Index",
   "View"
  ],
  "correct_answer": "View"
 },
 {
  "id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "kind": "phase",
  "parent_id": null,
  "position": 7,
  "level": "Advanced",
  "title": "DevOps, Deployment & Cloud",
  "body": "Practice DevOps, Deployment & Cloud through guided examples and a project.",
  "project": "Deploy a containerized API",
  "practice": "",
  "starter_code": null,
  "easy_explanation": null,
  "diagram_mermaid": null,
  "doc_url": null,
  "youtube_url": null,
  "quiz_question": null,
  "quiz_options": null,
  "correct_answer": null
 },
 {
  "id": "35d0f91f-3c69-47f3-919c-72d75f0bfcda",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 12,
  "level": "Advanced",
  "title": "AWS and Render deployment",
  "body": "Deployment is moving your service into a managed building. Render web services and AWS hosting options need a build, runtime configuration and health checks. Model choosing a port.",
  "project": "",
  "practice": "",
  "starter_code": "import os\nport = int(os.getenv('PORT','8000'))\nprint('Listening on', port)",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Repository\"] --> N1[\"Build\"] --> N2[\"Start service\"] --> N3[\"Health check\"]",
  "doc_url": "https://render.com/docs/",
  "youtube_url": "https://www.youtube.com/results?search_query=AWS%20and%20Render%20deployment%20Python%20backend%20tutorial",
  "quiz_question": "Where should runtime configuration come from?",
  "quiz_options": [
   "Public source secrets",
   "HTML",
   "Environment"
  ],
  "correct_answer": "Environment"
 },
 {
  "id": "3b43cc9f-46fd-5614-9428-e67d02a494a3",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "position": 7,
  "level": "Advanced",
  "title": "System design walkthrough",
  "body": "Start with user actions and constraints. Estimate load, choose a schema and API, then walk through reads, writes and failure modes. Justify each added component with a measured need.",
  "project": "",
  "practice": "Design a study tracker. Estimate peak load, explain consistency needs and outline a recovery plan.",
  "starter_code": "print(['client','API','database'])",
  "easy_explanation": "Think of a city map. estimate traffic, then choose components.",
  "diagram_mermaid": "flowchart TD\nN0[\"City map\"] --> N1[\"Estimate traffic\"] --> N2[\"Choose components\"]",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "youtube_url": "https://www.youtube.com/results?search_query=System%20design%20walkthrough%20Python%20backend%20tutorial",
  "quiz_question": "What should guide initial capacity planning?",
  "quiz_options": [
   "Expected workload",
   "Logo color",
   "Variable names"
  ],
  "correct_answer": "Expected workload"
 },
 {
  "id": "3fb575e0-a9a1-5834-a227-5cdcf8315044",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "position": 3,
  "level": "Beginner",
  "title": "Anatomy of an HTTP request",
  "body": "A request includes a method, a target and headers. Some requests include a body. The status code describes the outcome and the response body carries the representation.",
  "project": "",
  "practice": "Use the Network panel on a page you own. Identify one request method, status and content type.",
  "starter_code": "print('GET /books HTTP/1.1')",
  "easy_explanation": "Think of a envelope. http headers, then message body.",
  "diagram_mermaid": "flowchart TD\nN0[\"Envelope\"] --> N1[\"HTTP headers\"] --> N2[\"Message body\"]",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "youtube_url": "https://www.youtube.com/results?search_query=Anatomy%20of%20an%20HTTP%20request%20Python%20backend%20tutorial",
  "quiz_question": "Which part identifies the requested action?",
  "quiz_options": [
   "HTTP method",
   "Port",
   "Cookie"
  ],
  "correct_answer": "HTTP method"
 },
 {
  "id": "42c07023-4a9a-502e-a078-418440a181b8",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "position": 2,
  "level": "Intermediate",
  "title": "SQL queries and updates",
  "body": "WHERE narrows the rows affected by a statement. Preview the matching rows with SELECT before changing them. Bind external values as parameters in application code.",
  "project": "",
  "practice": "In your practice database, fetch tasks alphabetically and rename just one.",
  "starter_code": "print([x for x in range(5) if x>2])",
  "easy_explanation": "Think of a search form. filter rows, then update matching rows.",
  "diagram_mermaid": "flowchart TD\nN0[\"Search form\"] --> N1[\"Filter rows\"] --> N2[\"Update matching rows\"]",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "youtube_url": "https://www.youtube.com/results?search_query=SQL%20queries%20and%20updates%20Python%20backend%20tutorial",
  "quiz_question": "Which SQL clause filters individual rows?",
  "quiz_options": [
   "ORDER BY",
   "LIMIT",
   "WHERE"
  ],
  "correct_answer": "WHERE"
 },
 {
  "id": "43871d08-98cd-50d2-af6a-62fc7b7ce15d",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "position": 5,
  "level": "Beginner",
  "title": "Status codes and errors",
  "body": "2xx codes indicate success. A 4xx response points to a request issue. A 5xx response means a server-side failure. A useful error includes a stable code and an actionable message.",
  "project": "",
  "practice": "Choose a response for an empty collection and compare it to a missing record.",
  "starter_code": "print({404:'Not found'}.get(404))",
  "easy_explanation": "Think of a delivery receipt. status code, then handle result.",
  "diagram_mermaid": "flowchart TD\nN0[\"Delivery receipt\"] --> N1[\"Status code\"] --> N2[\"Handle result\"]",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "youtube_url": "https://www.youtube.com/results?search_query=Status%20codes%20and%20errors%20Python%20backend%20tutorial",
  "quiz_question": "Which status means a missing resource?",
  "quiz_options": [
   "200",
   "201",
   "404"
  ],
  "correct_answer": "404"
 },
 {
  "id": "45aaf2cd-2f9c-4424-955a-f815d3de05c4",
  "kind": "lesson",
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "position": 4,
  "level": "Advanced",
  "title": "Celery and RabbitMQ",
  "body": "An API hands a work ticket to RabbitMQ. A Celery worker picks it up and processes it later. This local queue models how a web request can finish before the job.",
  "project": "",
  "practice": "",
  "starter_code": "from collections import deque\nqueue = deque(['report'])\nprint('Accepted')\nprint('Worker received', queue.popleft())",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"API\"] --> N1[\"RabbitMQ\"] --> N2[\"Celery worker\"] --> N3[\"Result\"]",
  "doc_url": "https://docs.celeryq.dev/en/stable/",
  "youtube_url": "https://www.youtube.com/results?search_query=Celery%20and%20RabbitMQ%20Python%20backend%20tutorial",
  "quiz_question": "Which is the message broker here?",
  "quiz_options": [
   "Celery worker",
   "Browser",
   "RabbitMQ"
  ],
  "correct_answer": "RabbitMQ"
 },
 {
  "id": "47619ac5-267b-58a1-80b6-abd12ef98e3d",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "position": 2,
  "level": "Beginner",
  "title": "URLs, DNS and HTTPS",
  "body": "A URL names a resource. DNS resolves a host to network addresses. With HTTPS the client sets up an encrypted connection and checks the server identity before sending HTTP data.",
  "project": "",
  "practice": "Split a URL from your browser into scheme, host, path and query.",
  "starter_code": "from urllib.parse import urlparse; print(urlparse('https://example.com/books').path)",
  "easy_explanation": "Think of a address book. resolve hostname, then secure connection.",
  "diagram_mermaid": "flowchart TD\nN0[\"Address book\"] --> N1[\"Resolve hostname\"] --> N2[\"Secure connection\"]",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "youtube_url": "https://www.youtube.com/results?search_query=URLs%2C%20DNS%20and%20HTTPS%20Python%20backend%20tutorial",
  "quiz_question": "What resolves a hostname to an IP address?",
  "quiz_options": [
   "JSON",
   "SQL",
   "DNS"
  ],
  "correct_answer": "DNS"
 },
 {
  "id": "498bd23d-f8c9-48e6-b37e-12528d3e36bc",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "position": 8,
  "level": "Intermediate",
  "title": "Flask routing",
  "body": "Flask is a small toolkit. A route decorator records which function answers each path. Here is a tiny version of that registration step.",
  "project": "",
  "practice": "",
  "starter_code": "routes = {}\ndef route(path):\n    def register(fn):\n        routes[path] = fn\n        return fn\n    return register\n\n@route('/hello')\ndef hello(): return 'Hi'\n\nprint(routes['/hello']())",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Path\"] --> N1[\"Route lookup\"] --> N2[\"Handler\"]",
  "doc_url": "https://flask.palletsprojects.com/",
  "youtube_url": "https://www.youtube.com/results?search_query=Flask%20routing%20Python%20backend%20tutorial",
  "quiz_question": "What maps a URL to a function?",
  "quiz_options": [
   "Route",
   "Table",
   "Queue"
  ],
  "correct_answer": "Route"
 },
 {
  "id": "4b82f630-d930-4e9d-86ad-8cd50294069e",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "position": 8,
  "level": "Advanced",
  "title": "Load balancing",
  "body": "A dispatcher sends jobs to available workers. Round robin rotates through servers. Real load balancers also check server health.",
  "project": "",
  "practice": "",
  "starter_code": "servers = ['A','B']\nfor i in range(5):\n    print(servers[i % len(servers)])",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Requests\"] --> N1[\"Load balancer\"] --> N2[\"Healthy instance\"]",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "youtube_url": "https://www.youtube.com/results?search_query=Load%20balancing%20Python%20backend%20tutorial",
  "quiz_question": "What distributes traffic?",
  "quiz_options": [
   "Load balancer",
   "SQL column",
   "Password hash"
  ],
  "correct_answer": "Load balancer"
 },
 {
  "id": "4c4310d7-3d9b-54fe-93e1-8b11da78c7da",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 2,
  "level": "Beginner",
  "title": "Conditions and comparisons",
  "body": "A comparison produces True or False. An if chain chooses the first matching branch, so check a more specific condition before a general one.",
  "project": "",
  "practice": "Predict the result for 49, 50 and 80. Swap the first two conditions and explain the change.",
  "starter_code": "score = 70; print(score >= 70)",
  "easy_explanation": "Think of a traffic light. check condition, then choose branch.",
  "diagram_mermaid": "flowchart TD\nN0[\"Traffic light\"] --> N1[\"Check condition\"] --> N2[\"Choose branch\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Conditions%20and%20comparisons%20Python%20backend%20tutorial",
  "quiz_question": "Which comparison includes 70?",
  "quiz_options": [
   "score > 70",
   "score != 70",
   "score >= 70"
  ],
  "correct_answer": "score >= 70"
 },
 {
  "id": "4cc19d58-5174-564c-a1e2-497ce6970b44",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "position": 6,
  "level": "Intermediate",
  "title": "OpenAPI and API contracts",
  "body": "OpenAPI describes paths, inputs and responses in machine-readable form. FastAPI derives the schema from your declarations. Clients can use it to discover your API.",
  "project": "",
  "practice": "Compare the generated schema to your reading list design. Find one constraint that needs clearer documentation.",
  "starter_code": "print({'paths':{'/books':{}}})",
  "easy_explanation": "Think of a menu. api schema, then client request.",
  "diagram_mermaid": "flowchart TD\nN0[\"Menu\"] --> N1[\"API schema\"] --> N2[\"Client request\"]",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=OpenAPI%20and%20API%20contracts%20Python%20backend%20tutorial",
  "quiz_question": "Which standard describes HTTP API contracts?",
  "quiz_options": [
   "OpenAPI",
   "CSV",
   "DNS"
  ],
  "correct_answer": "OpenAPI"
 },
 {
  "id": "4d5e8de6-d62f-5370-a641-747cea440594",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "position": 1,
  "level": "Advanced",
  "title": "Unit tests with pytest",
  "body": "A unit test isolates one behavior. Arrange the input, act by calling the function and assert the result. Boundary values often expose errors that normal examples miss.",
  "project": "",
  "practice": "Save as test_time.py, run python -m pytest and add a second test.",
  "starter_code": "assert 2+2==4; print('Passed')",
  "easy_explanation": "Think of a scale. compare expected result, then pass or fail.",
  "diagram_mermaid": "flowchart TD\nN0[\"Scale\"] --> N1[\"Compare expected result\"] --> N2[\"Pass or fail\"]",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "youtube_url": "https://www.youtube.com/results?search_query=Unit%20tests%20with%20pytest%20Python%20backend%20tutorial",
  "quiz_question": "What checks an expected condition in pytest?",
  "quiz_options": [
   "yield",
   "assert",
   "import"
  ],
  "correct_answer": "assert"
 },
 {
  "id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "kind": "phase",
  "parent_id": null,
  "position": 3,
  "level": "Intermediate",
  "title": "Python Backend Frameworks",
  "body": "Practice Python Backend Frameworks through guided examples and a project.",
  "project": "Build a validated task API",
  "practice": "",
  "starter_code": null,
  "easy_explanation": null,
  "diagram_mermaid": null,
  "doc_url": null,
  "youtube_url": null,
  "quiz_question": null,
  "quiz_options": null,
  "correct_answer": null
 },
 {
  "id": "4fcb44f2-b6c6-5ea9-b64d-2bcbef45668f",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "position": 6,
  "level": "Beginner",
  "title": "Pagination and filtering",
  "body": "Filters select a subset. Pagination divides it into pages. A stable ordering with a unique tie breaker helps prevent ambiguous page boundaries.",
  "project": "",
  "practice": "Describe what happens if someone inserts a row before page two while you are reading page one.",
  "starter_code": "print(list(range(10))[3:6])",
  "easy_explanation": "Think of a book pages. filter rows, then return one page.",
  "diagram_mermaid": "flowchart TD\nN0[\"Book pages\"] --> N1[\"Filter rows\"] --> N2[\"Return one page\"]",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "youtube_url": "https://www.youtube.com/results?search_query=Pagination%20and%20filtering%20Python%20backend%20tutorial",
  "quiz_question": "Which option limits page size?",
  "quiz_options": [
   "limit",
   "offset",
   "sort"
  ],
  "correct_answer": "limit"
 },
 {
  "id": "50f30567-7456-40b1-908b-fb806afad08e",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "position": 7,
  "level": "Beginner",
  "title": "REST vs GraphQL",
  "body": "A REST endpoint offers a set menu. GraphQL lets a caller choose fields like ordering individual dishes. This example models field selection with a dictionary.",
  "project": "",
  "practice": "",
  "starter_code": "book = {'id': 1, 'title': 'Python'}\nfields = ['title']\nprint({k: book[k] for k in fields})",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Choose fields\"] --> N1[\"Resolve data\"] --> N2[\"Selected fields\"]",
  "doc_url": "https://graphql.org/learn/",
  "youtube_url": "https://www.youtube.com/results?search_query=REST%20vs%20GraphQL%20Python%20backend%20tutorial",
  "quiz_question": "Which lets clients specify fields in a query?",
  "quiz_options": [
   "GraphQL",
   "DNS",
   "TLS"
  ],
  "correct_answer": "GraphQL"
 },
 {
  "id": "52d23ad1-49bd-533c-a6ac-4bf776cb5ca2",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 5,
  "level": "Advanced",
  "title": "Continuous integration",
  "body": "CI runs checks on a clean machine for each change. This exposes missing dependencies and failing tests before the change is merged.",
  "project": "",
  "practice": "Use the GitHub Actions guide to add a workflow for pull requests. Confirm a deliberately failing test blocks the check.",
  "starter_code": "print(all([True,True,False]))",
  "easy_explanation": "Think of a safety checklist. run checks, then approve build.",
  "diagram_mermaid": "flowchart TD\nN0[\"Safety checklist\"] --> N1[\"Run checks\"] --> N2[\"Approve build\"]",
  "doc_url": "https://docs.docker.com/get-started/",
  "youtube_url": "https://www.youtube.com/results?search_query=Continuous%20integration%20Python%20backend%20tutorial",
  "quiz_question": "What can CI run on each push?",
  "quiz_options": [
   "Automated tests",
   "User login",
   "Manual review meetings"
  ],
  "correct_answer": "Automated tests"
 },
 {
  "id": "57a583e7-a8f2-58a8-acd7-6f4bd5b5851c",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "position": 6,
  "level": "Intermediate",
  "title": "SQLAlchemy and migrations",
  "body": "An ORM maps Python objects to rows. A session tracks changes within a unit of work. A migration records a reproducible schema change so different environments stay aligned.",
  "project": "",
  "practice": "Map the task table using the SQLAlchemy tutorial. Plan a migration that adds a completed flag to existing rows.",
  "starter_code": "print(['add column','backfill','validate'])",
  "easy_explanation": "Think of a translator. map objects, then store records.",
  "diagram_mermaid": "flowchart TD\nN0[\"Translator\"] --> N1[\"Map objects\"] --> N2[\"Store records\"]",
  "doc_url": "https://docs.sqlalchemy.org/",
  "youtube_url": "https://www.youtube.com/results?search_query=SQLAlchemy%20and%20migrations%20Python%20backend%20tutorial",
  "quiz_question": "What tracks database schema changes?",
  "quiz_options": [
   "Migrations",
   "Cookies",
   "HTTP logs"
  ],
  "correct_answer": "Migrations"
 },
 {
  "id": "5a35eb28-0608-57f6-b9a3-d20528c10d54",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "position": 6,
  "level": "Advanced",
  "title": "Reliability and scaling",
  "body": "Timeouts limit how long one dependency can occupy resources. Bounded retries help with transient failures. Replicas can share work when request state lives outside a single process.",
  "project": "",
  "practice": "Find a bottleneck if the database allows 20 connections and each of four instances requests 10.",
  "starter_code": "print([2**i for i in range(4)])",
  "easy_explanation": "Think of a extra lanes. distribute requests, then recover failures.",
  "diagram_mermaid": "flowchart TD\nN0[\"Extra lanes\"] --> N1[\"Distribute requests\"] --> N2[\"Recover failures\"]",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "youtube_url": "https://www.youtube.com/results?search_query=Reliability%20and%20scaling%20Python%20backend%20tutorial",
  "quiz_question": "What spreads retries over increasing intervals?",
  "quiz_options": [
   "Busy waiting",
   "Infinite recursion",
   "Exponential backoff"
  ],
  "correct_answer": "Exponential backoff"
 },
 {
  "id": "5d776670-55e8-5edc-a9ea-d444504e765d",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 10,
  "level": "Beginner",
  "title": "Classes and type hints",
  "body": "An instance bundles state and behavior. A dataclass creates an initializer from declared fields. Type hints describe intent but Python does not generally enforce them at runtime.",
  "project": "",
  "practice": "Create two sessions. Change the first and verify the second is independent.",
  "starter_code": "class Book: title = 'Python'\nprint(Book().title)",
  "easy_explanation": "Think of a blueprint. build instance, then read attributes.",
  "diagram_mermaid": "flowchart TD\nN0[\"Blueprint\"] --> N1[\"Build instance\"] --> N2[\"Read attributes\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Classes%20and%20type%20hints%20Python%20backend%20tutorial",
  "quiz_question": "What creates a Book instance?",
  "quiz_options": [
   "class Book",
   "Book()",
   "import Book"
  ],
  "correct_answer": "Book()"
 },
 {
  "id": "5eec6607-19b2-5af2-a890-6534a77cc56e",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "position": 3,
  "level": "Intermediate",
  "title": "Sessions and tokens",
  "body": "A session ID refers to server-side state. A signed token carries claims. A valid signature protects integrity, while expiry limits lifetime. Signed JWT payloads can be read, so leave private data out.",
  "project": "",
  "practice": "Describe how a user signs out. Compare deleting a server session with revoking a token.",
  "starter_code": "print(90 < 120)",
  "easy_explanation": "Think of a wristband. validate session, then check expiry.",
  "diagram_mermaid": "flowchart TD\nN0[\"Wristband\"] --> N1[\"Validate session\"] --> N2[\"Check expiry\"]",
  "doc_url": "https://cheatsheetseries.owasp.org/",
  "youtube_url": "https://www.youtube.com/results?search_query=Sessions%20and%20tokens%20Python%20backend%20tutorial",
  "quiz_question": "What should happen to an expired session?",
  "quiz_options": [
   "Require authentication again",
   "Grant admin access",
   "Keep it valid forever"
  ],
  "correct_answer": "Require authentication again"
 },
 {
  "id": "66ba5eb0-ab8c-4cbc-8f7a-206bf3fc7d83",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "position": 9,
  "level": "Intermediate",
  "title": "Middleware",
  "body": "Middleware works like a checkpoint around a handler. It can record time before the request and attach headers after the response.",
  "project": "",
  "practice": "",
  "starter_code": "def middleware(handler):\n    result = handler()\n    result['trace'] = 'demo'\n    return result\n\nprint(middleware(lambda: {'status': 200}))",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Request\"] --> N1[\"Middleware\"] --> N2[\"Handler\"] --> N3[\"Response headers\"]",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Middleware%20Python%20backend%20tutorial",
  "quiz_question": "What can wrap multiple routes?",
  "quiz_options": [
   "Migration",
   "Middleware",
   "Cache key"
  ],
  "correct_answer": "Middleware"
 },
 {
  "id": "682f9e24-23e1-49aa-8a5a-0be58054a1a1",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "position": 4,
  "level": "Intermediate",
  "title": "JWT claims and expiry",
  "body": "A signed JWT is like a ticket with a seal and an expiry time. Verify signature, issuer, audience and expiry with a trusted library. This example checks only the time on already verified claims.",
  "project": "",
  "practice": "",
  "starter_code": "claims = {'exp': 120}\nfor now in [90, 130]:\n    print(now < claims['exp'])",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Token\"] --> N1[\"Verify signature\"] --> N2[\"Check claims\"] --> N3[\"Authorize\"]",
  "doc_url": "https://jwt.io/introduction",
  "youtube_url": "https://www.youtube.com/results?search_query=JWT%20claims%20and%20expiry%20Python%20backend%20tutorial",
  "quiz_question": "Which claim records expiry?",
  "quiz_options": [
   "sub",
   "aud",
   "exp"
  ],
  "correct_answer": "exp"
 },
 {
  "id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "kind": "phase",
  "parent_id": null,
  "position": 6,
  "level": "Advanced",
  "title": "Async Python & Background Tasks",
  "body": "Practice Async Python & Background Tasks through guided examples and a project.",
  "project": "Queue report generation",
  "practice": "",
  "starter_code": null,
  "easy_explanation": null,
  "diagram_mermaid": null,
  "doc_url": null,
  "youtube_url": null,
  "quiz_question": null,
  "quiz_options": null,
  "correct_answer": null
 },
 {
  "id": "6abf298c-1f45-5637-a0f4-6e4d90fbae7d",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "position": 1,
  "level": "Beginner",
  "title": "Clients, servers and databases",
  "body": "A client asks for something. A server runs the rules and returns a response. A database keeps durable records. For a task list, the server checks who can read the tasks before querying them.",
  "project": "",
  "practice": "Draw the round trip for saving a note. Where would you enforce a title length limit?",
  "starter_code": "print({'client':'browser','server':'API'})",
  "easy_explanation": "Think of a restaurant guest. waiter takes order, then kitchen stores orders.",
  "diagram_mermaid": "flowchart TD\nN0[\"Restaurant guest\"] --> N1[\"Waiter takes order\"] --> N2[\"Kitchen stores orders\"]",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "youtube_url": "https://www.youtube.com/results?search_query=Clients%2C%20servers%20and%20databases%20Python%20backend%20tutorial",
  "quiz_question": "Where should durable records live?",
  "quiz_options": [
   "HTTP headers",
   "Database",
   "Browser console"
  ],
  "correct_answer": "Database"
 },
 {
  "id": "6db04b76-83bc-5916-93cd-6a92486a5172",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "position": 4,
  "level": "Intermediate",
  "title": "Response models and errors",
  "body": "A response model limits the fields returned by a route. Raising HTTPException stops the normal path and sends a specific HTTP error.",
  "project": "",
  "practice": "Try two IDs. Explain why the internal value is absent from the success response.",
  "starter_code": "print({'id':1,'private':True}['id'])",
  "easy_explanation": "Think of a privacy screen. filter response, then send public fields.",
  "diagram_mermaid": "flowchart TD\nN0[\"Privacy screen\"] --> N1[\"Filter response\"] --> N2[\"Send public fields\"]",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Response%20models%20and%20errors%20Python%20backend%20tutorial",
  "quiz_question": "What restricts fields returned by FastAPI?",
  "quiz_options": [
   "port",
   "response_model",
   "timeout"
  ],
  "correct_answer": "response_model"
 },
 {
  "id": "6fcb3683-eeec-5064-8b52-ee5f75866e75",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "position": 3,
  "level": "Intermediate",
  "title": "Request models and validation",
  "body": "A Pydantic model defines the expected body shape. Validation creates typed Python values before the route runs. Length or range constraints reject implausible inputs.",
  "project": "",
  "practice": "Try an empty title in the interactive docs. Read the validation error location.",
  "starter_code": "print(isinstance(42,int))",
  "easy_explanation": "Think of a entry form. validate with pydantic, then accept or reject.",
  "diagram_mermaid": "flowchart TD\nN0[\"Entry form\"] --> N1[\"Validate with Pydantic\"] --> N2[\"Accept or reject\"]",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Request%20models%20and%20validation%20Python%20backend%20tutorial",
  "quiz_question": "What checks request data against a model?",
  "quiz_options": [
   "Pydantic",
   "Git",
   "Docker"
  ],
  "correct_answer": "Pydantic"
 },
 {
  "id": "739a389d-8799-459b-89af-14c341dcf084",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "position": 5,
  "level": "Intermediate",
  "title": "OAuth2 scopes",
  "body": "OAuth2 lets you grant limited access like lending a valet key. A user approves scopes and a client gets a token. The API must check the granted scope for each action.",
  "project": "",
  "practice": "",
  "starter_code": "scopes = {'books:read'}\nprint('books:write' in scopes)",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Consent\"] --> N1[\"Access token\"] --> N2[\"Scope check\"]",
  "doc_url": "https://oauth.net/2/",
  "youtube_url": "https://www.youtube.com/results?search_query=OAuth2%20scopes%20Python%20backend%20tutorial",
  "quiz_question": "What limits delegated actions?",
  "quiz_options": [
   "Scopes",
   "CSS",
   "Port"
  ],
  "correct_answer": "Scopes"
 },
 {
  "id": "78a9a75c-058c-4677-9be3-240e7c0c7531",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "position": 10,
  "level": "Intermediate",
  "title": "Redis caching",
  "body": "Think of Redis as a nearby shelf for popular results. Look up a key first. On a miss, read the database and store a temporary copy. This dictionary models the lookup.",
  "project": "",
  "practice": "",
  "starter_code": "cache = {}\nfor key in ['book','book']:\n    if key not in cache:\n        print('Database read')\n        cache[key] = 42\n    print(cache[key])",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Key\"] --> N1[\"Check cache\"] --> N2[\"Fetch on miss\"] --> N3[\"Cache result\"]",
  "doc_url": "https://redis.io/docs/latest/",
  "youtube_url": "https://www.youtube.com/results?search_query=Redis%20caching%20Python%20backend%20tutorial",
  "quiz_question": "What happens on a cache miss?",
  "quiz_options": [
   "Delete the source",
   "Read the source",
   "Skip all checks"
  ],
  "correct_answer": "Read the source"
 },
 {
  "id": "7a892314-7125-5da2-98a9-b298a445de7d",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 3,
  "level": "Advanced",
  "title": "Configuration and secrets",
  "body": "Configuration changes between environments. Read private settings at runtime and keep real credentials out of source control. Fail at startup when a required setting is missing.",
  "project": "",
  "practice": "Write an example environment file with placeholder names only. Ignore your local .env in Git.",
  "starter_code": "import os; print(os.getenv('APP_MODE','dev'))",
  "easy_explanation": "Think of a locked cabinet. read configuration, then start app.",
  "diagram_mermaid": "flowchart TD\nN0[\"Locked cabinet\"] --> N1[\"Read configuration\"] --> N2[\"Start app\"]",
  "doc_url": "https://docs.docker.com/get-started/",
  "youtube_url": "https://www.youtube.com/results?search_query=Configuration%20and%20secrets%20Python%20backend%20tutorial",
  "quiz_question": "Where should production secrets live?",
  "quiz_options": [
   "Public repository",
   "Secret manager",
   "Client JavaScript"
  ],
  "correct_answer": "Secret manager"
 },
 {
  "id": "7ba3e147-3baf-4484-b664-c02509f90977",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "position": 8,
  "level": "Intermediate",
  "title": "SQL injection and XSS prevention",
  "body": "Keep data in its own lane. Pass SQL parameters separately and render plain text with textContent. Use context-specific escaping for HTML output. The example shows HTML text escaping.",
  "project": "",
  "practice": "",
  "starter_code": "from html import escape\nprint(escape('Tea & <coffee>'))",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Input\"] --> N1[\"Bind SQL parameters\"] --> N2[\"Encode output\"]",
  "doc_url": "https://cheatsheetseries.owasp.org/",
  "youtube_url": "https://www.youtube.com/results?search_query=SQL%20injection%20and%20XSS%20prevention%20Python%20backend%20tutorial",
  "quiz_question": "How should SQL values be supplied?",
  "quiz_options": [
   "Bound parameters",
   "String concatenation",
   "HTML formatting"
  ],
  "correct_answer": "Bound parameters"
 },
 {
  "id": "7c4d9b1c-9ad4-4534-9fe7-4c6044a084d0",
  "kind": "lesson",
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "position": 3,
  "level": "Advanced",
  "title": "Asyncio event loop",
  "body": "The event loop is a waiter serving another table while food cooks. Await lets other tasks run during a wait. Compare the order of messages below.",
  "project": "",
  "practice": "",
  "starter_code": "import asyncio\nasync def job(n):\n    print('start', n)\n    await asyncio.sleep(0.1)\n    print('end', n)\n\nawait asyncio.gather(job(1), job(2))",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Start tasks\"] --> N1[\"Await IO\"] --> N2[\"Resume tasks\"]",
  "doc_url": "https://docs.python.org/3/library/asyncio.html",
  "youtube_url": "https://www.youtube.com/results?search_query=Asyncio%20event%20loop%20Python%20backend%20tutorial",
  "quiz_question": "What coordinates ready coroutines?",
  "quiz_options": [
   "Disk index",
   "Event loop",
   "Cookie"
  ],
  "correct_answer": "Event loop"
 },
 {
  "id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "kind": "phase",
  "parent_id": null,
  "position": 5,
  "level": "Intermediate",
  "title": "Authentication & Security",
  "body": "Practice Authentication & Security through guided examples and a project.",
  "project": "Protect a private notes API",
  "practice": "",
  "starter_code": null,
  "easy_explanation": null,
  "diagram_mermaid": null,
  "doc_url": null,
  "youtube_url": null,
  "quiz_question": null,
  "quiz_options": null,
  "correct_answer": null
 },
 {
  "id": "7cd228a8-0907-5ace-95fd-0e83cf959c1e",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "position": 3,
  "level": "Advanced",
  "title": "Fixtures and dependency overrides",
  "body": "A fixture supplies reusable test setup and cleanup. FastAPI dependency overrides let you supply a controlled dependency for a test and restore normal behavior afterwards.",
  "project": "",
  "practice": "Prepare two sample accounts and verify that one cannot edit the other’s resources.",
  "starter_code": "def fake_user(): return {'id':1}\nprint(fake_user())",
  "easy_explanation": "Think of a test kitchen. set up fixture, then clean up.",
  "diagram_mermaid": "flowchart TD\nN0[\"Test kitchen\"] --> N1[\"Set up fixture\"] --> N2[\"Clean up\"]",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "youtube_url": "https://www.youtube.com/results?search_query=Fixtures%20and%20dependency%20overrides%20Python%20backend%20tutorial",
  "quiz_question": "What provides reusable test setup?",
  "quiz_options": [
   "Fixture",
   "Router",
   "Migration"
  ],
  "correct_answer": "Fixture"
 },
 {
  "id": "8323afe2-35c7-569c-9994-c6b6fff3abc1",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 1,
  "level": "Beginner",
  "title": "Variables and data types",
  "body": "A name refers to a value. Its type determines what operations mean. Adding integers performs arithmetic, while adding strings joins text. Even if someone types digits, input() returns a string.",
  "project": "",
  "practice": "Install Python 3 if needed. Save the example as first.py and run python first.py in a terminal. Replace '21' with input('Age? '). What would happen with 'twenty'?",
  "starter_code": "age = 21; print(age + 1)",
  "easy_explanation": "Think of a name tag. value, then type determines operations.",
  "diagram_mermaid": "flowchart TD\nN0[\"Name tag\"] --> N1[\"Value\"] --> N2[\"Type determines operations\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Variables%20and%20data%20types%20Python%20backend%20tutorial",
  "quiz_question": "What does str(2) + '1' produce?",
  "quiz_options": [
   "The integer 3",
   "The string '21'",
   "The integer 21"
  ],
  "correct_answer": "The string '21'"
 },
 {
  "id": "84cee52a-0588-5b66-8b09-af06e04b90d8",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 3,
  "level": "Beginner",
  "title": "Loops and iteration",
  "body": "A for loop takes one item at a time. An accumulator holds the answer so far. A while loop needs a condition that will eventually become false.",
  "project": "",
  "practice": "Trace total on paper. Change the loop so it skips prices under 30.",
  "starter_code": "print(list(range(3)))",
  "easy_explanation": "Think of a assembly line. process one item, then repeat.",
  "diagram_mermaid": "flowchart TD\nN0[\"Assembly line\"] --> N1[\"Process one item\"] --> N2[\"Repeat\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Loops%20and%20iteration%20Python%20backend%20tutorial",
  "quiz_question": "What is the last value of range(3)?",
  "quiz_options": [
   "2",
   "3",
   "4"
  ],
  "correct_answer": "2"
 },
 {
  "id": "870401df-2bcd-4df8-a09b-9dd63a9eac61",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "position": 8,
  "level": "Intermediate",
  "title": "PostgreSQL and MySQL",
  "body": "Both databases store related records like linked spreadsheets. They share core SQL and differ in features and dialects. Use Python to model filtering rows before trying SELECT on a server.",
  "project": "",
  "practice": "",
  "starter_code": "rows = [(1,'Ana'), (2,'Jo')]\nprint([name for key,name in rows if key == 2])",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"SQL query\"] --> N1[\"Relational engine\"] --> N2[\"Matching rows\"]",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "youtube_url": "https://www.youtube.com/results?search_query=PostgreSQL%20and%20MySQL%20Python%20backend%20tutorial",
  "quiz_question": "What language queries both systems?",
  "quiz_options": [
   "HTML",
   "CSS",
   "SQL"
  ],
  "correct_answer": "SQL"
 },
 {
  "id": "87e7ff28-deeb-5c3d-b8dd-14884a4c5904",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 6,
  "level": "Advanced",
  "title": "Hosting an API",
  "body": "The host needs dependencies, a start command and a port. Listen on the address the host expects. Set runtime configuration in the host settings.",
  "project": "",
  "practice": "Follow the deployment guide. Verify /health over HTTPS and test one real API request.",
  "starter_code": "print({'port':8000,'health':'ok'})",
  "easy_explanation": "Think of a storefront. start service, then accept traffic.",
  "diagram_mermaid": "flowchart TD\nN0[\"Storefront\"] --> N1[\"Start service\"] --> N2[\"Accept traffic\"]",
  "doc_url": "https://docs.docker.com/get-started/",
  "youtube_url": "https://www.youtube.com/results?search_query=Hosting%20an%20API%20Python%20backend%20tutorial",
  "quiz_question": "What helps a host detect a failing service?",
  "quiz_options": [
   "README title",
   "Health endpoint",
   "Code comments"
  ],
  "correct_answer": "Health endpoint"
 },
 {
  "id": "8ae59014-40e7-5783-9b74-099684ad6538",
  "kind": "lesson",
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "position": 2,
  "level": "Advanced",
  "title": "Queues and background jobs",
  "body": "Queues separate request latency from slow work. Workers may receive a job more than once. Idempotent processing uses a stable job identifier to avoid repeating the effect.",
  "project": "",
  "practice": "Draw states for a failed report export. Decide which failures are worth retrying.",
  "starter_code": "from collections import deque; print(deque([1,2]).popleft())",
  "easy_explanation": "Think of a ticket counter. queue work, then worker processes job.",
  "diagram_mermaid": "flowchart TD\nN0[\"Ticket counter\"] --> N1[\"Queue work\"] --> N2[\"Worker processes job\"]",
  "doc_url": "https://docs.python.org/3/library/asyncio.html",
  "youtube_url": "https://www.youtube.com/results?search_query=Queues%20and%20background%20jobs%20Python%20backend%20tutorial",
  "quiz_question": "What makes retrying a job safe?",
  "quiz_options": [
   "Longer names",
   "Idempotency",
   "More retries alone"
  ],
  "correct_answer": "Idempotency"
 },
 {
  "id": "8c146f9d-ef83-50cc-8738-6efb5c670447",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "position": 4,
  "level": "Advanced",
  "title": "Logs and monitoring",
  "body": "Logs describe individual events. Metrics aggregate patterns like error rate and latency. A request ID connects related log lines without logging private content.",
  "project": "",
  "practice": "Measure one route and record the method, status and elapsed time. Leave passwords and tokens out.",
  "starter_code": "print({'status':500,'duration_ms':42})",
  "easy_explanation": "Think of a dashboard gauge. collect metrics, then alert operator.",
  "diagram_mermaid": "flowchart TD\nN0[\"Dashboard gauge\"] --> N1[\"Collect metrics\"] --> N2[\"Alert operator\"]",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "youtube_url": "https://www.youtube.com/results?search_query=Logs%20and%20monitoring%20Python%20backend%20tutorial",
  "quiz_question": "Which metric tracks response time?",
  "quiz_options": [
   "Disk capacity",
   "User count",
   "Latency"
  ],
  "correct_answer": "Latency"
 },
 {
  "id": "8c90781d-4624-4e83-b705-1f3a1a1fbb50",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "position": 9,
  "level": "Advanced",
  "title": "Monolith vs microservices",
  "body": "A monolith ships together like one shop. Microservices deploy independently like specialist stores. Network calls add latency and failure cases. Model a local service boundary first.",
  "project": "",
  "practice": "",
  "starter_code": "def in_stock(item): return item == 'book'\ndef order(item): return 'OK' if in_stock(item) else 'Wait'\nprint(order('book'))",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Order service\"] --> N1[\"Inventory check\"] --> N2[\"Order result\"]",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "youtube_url": "https://www.youtube.com/results?search_query=Monolith%20vs%20microservices%20Python%20backend%20tutorial",
  "quiz_question": "What can microservices do independently?",
  "quiz_options": [
   "Avoid all latency",
   "Deploy",
   "Eliminate failures"
  ],
  "correct_answer": "Deploy"
 },
 {
  "id": "90ba688f-5a79-492a-9318-7148fff39d39",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 9,
  "level": "Advanced",
  "title": "Docker Compose",
  "body": "Compose is a cast list for an application. It defines services, networks and volumes. Services reach one another by service name. Model the connection below.",
  "project": "",
  "practice": "",
  "starter_code": "services = {'api': 'db', 'db': 'postgres'}\nprint(services['api'])",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Compose\"] --> N1[\"API container\"] --> N2[\"Database container\"]",
  "doc_url": "https://docs.docker.com/get-started/",
  "youtube_url": "https://www.youtube.com/results?search_query=Docker%20Compose%20Python%20backend%20tutorial",
  "quiz_question": "What defines a multi-container application?",
  "quiz_options": [
   "JWT",
   "SQL index",
   "Compose file"
  ],
  "correct_answer": "Compose file"
 },
 {
  "id": "986a81f4-f45b-5e7f-ba76-2889a2e9bab6",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 6,
  "level": "Beginner",
  "title": "Errors and debugging",
  "body": "An exception interrupts normal control flow. Read the last line of the traceback for the type and message, then trace it back to your code. Catch the specific failure you can handle.",
  "project": "",
  "practice": "Ask for a positive integer until the input is valid. Test a blank input, zero and 12.",
  "starter_code": "try: int('abc')\nexcept ValueError: print('Invalid number')",
  "easy_explanation": "Think of a smoke alarm. catch error, then handle failure.",
  "diagram_mermaid": "flowchart TD\nN0[\"Smoke alarm\"] --> N1[\"Catch error\"] --> N2[\"Handle failure\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Errors%20and%20debugging%20Python%20backend%20tutorial",
  "quiz_question": "Which error does int('abc') raise?",
  "quiz_options": [
   "ValueError",
   "KeyError",
   "IndexError"
  ],
  "correct_answer": "ValueError"
 },
 {
  "id": "9e6b6c0e-0273-5b08-bd9a-39c190c9c3f6",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 5,
  "level": "Beginner",
  "title": "Functions and scope",
  "body": "A function gives a name to reusable work. Parameters bind inputs locally. Returning a result lets another part of the program use it, while printing only displays it.",
  "project": "",
  "practice": "Rewrite minutes to accept hours and extra minutes. Test zero hours and 25 extra minutes.",
  "starter_code": "def double(n): return n * 2;\nprint(double(4))",
  "easy_explanation": "Think of a recipe. function inputs, then return result.",
  "diagram_mermaid": "flowchart TD\nN0[\"Recipe\"] --> N1[\"Function inputs\"] --> N2[\"Return result\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Functions%20and%20scope%20Python%20backend%20tutorial",
  "quiz_question": "What sends a value back to a caller?",
  "quiz_options": [
   "print",
   "import",
   "return"
  ],
  "correct_answer": "return"
 },
 {
  "id": "a22c86d8-2d7a-553b-bea4-fe98a989205f",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 2,
  "level": "Advanced",
  "title": "GitHub and pull requests",
  "body": "A remote hosts a copy of your repository. A pull request lets others compare a branch to a target branch, discuss changes and run checks before a merge.",
  "project": "",
  "practice": "Follow GitHub Hello World to create a repository. Add a README on a branch, open a pull request and review the diff.",
  "starter_code": "print({'branch':'feature','target':'main'})",
  "easy_explanation": "Think of a draft proposal. open pull request, then review and merge.",
  "diagram_mermaid": "flowchart TD\nN0[\"Draft proposal\"] --> N1[\"Open pull request\"] --> N2[\"Review and merge\"]",
  "doc_url": "https://docs.github.com/",
  "youtube_url": "https://www.youtube.com/results?search_query=GitHub%20and%20pull%20requests%20Python%20backend%20tutorial",
  "quiz_question": "What is a pull request for?",
  "quiz_options": [
   "Reviewing proposed changes",
   "Installing Python",
   "Creating a password"
  ],
  "correct_answer": "Reviewing proposed changes"
 },
 {
  "id": "a8ba96d1-ddd5-50ae-8ccb-b566b65bfb00",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 4,
  "level": "Advanced",
  "title": "Containers and images",
  "body": "A Dockerfile describes a reusable image. A container is an instance of that image. Put durable application records in a database or volume so replacing the container preserves them.",
  "project": "",
  "practice": "Add fastapi[standard] to requirements.txt. Build your image with docker build -t study-api . and map the port when running it.",
  "starter_code": "print({'image':'python','state':'running'})",
  "easy_explanation": "Think of a recipe card. build image, then run container.",
  "diagram_mermaid": "flowchart TD\nN0[\"Recipe card\"] --> N1[\"Build image\"] --> N2[\"Run container\"]",
  "doc_url": "https://docs.docker.com/get-started/",
  "youtube_url": "https://www.youtube.com/results?search_query=Containers%20and%20images%20Python%20backend%20tutorial",
  "quiz_question": "What is a running image instance called?",
  "quiz_options": [
   "Commit",
   "Volume",
   "Container"
  ],
  "correct_answer": "Container"
 },
 {
  "id": "aca68895-709f-4180-bb3f-2775ca7f52ca",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 13,
  "level": "Beginner",
  "title": "Clean code and type hints",
  "body": "A clear name is like a label on a jar. Type hints tell readers what goes in and what comes out. Python needs separate checks to enforce those types.",
  "project": "",
  "practice": "",
  "starter_code": "def total(price: int, count: int) -> int:\n    return price * count\n\nprint(total(25, 3))",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Price and quantity\"] --> N1[\"Named function\"] --> N2[\"Total\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Clean%20code%20and%20type%20hints%20Python%20backend%20tutorial",
  "quiz_question": "Which hint describes the return value?",
  "quiz_options": [
   "count",
   "price",
   "-> int"
  ],
  "correct_answer": "-> int"
 },
 {
  "id": "b78cd018-0dc6-47c7-b4a5-d8ef3050fe01",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 11,
  "level": "Beginner",
  "title": "Decorators",
  "body": "A decorator wraps a function like a receptionist logging each visit. The wrapper runs extra steps before or after calling the original function.",
  "project": "",
  "practice": "",
  "starter_code": "def logged(fn):\n    def wrapper():\n        print('Called')\n        return fn()\n    return wrapper\n\n@logged\ndef greet():\n    print('Hi')\n\ngreet()",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Call\"] --> N1[\"Log visit\"] --> N2[\"Run function\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Decorators%20Python%20backend%20tutorial",
  "quiz_question": "What does a decorator wrap here?",
  "quiz_options": [
   "A function",
   "A table",
   "A server"
  ],
  "correct_answer": "A function"
 },
 {
  "id": "b9813984-a258-4be8-b835-2634e8aa555f",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 12,
  "level": "Beginner",
  "title": "Generators and yield",
  "body": "A generator hands you one ticket at a time. Each yield pauses the function until you ask for the next item, saving memory for large streams.",
  "project": "",
  "practice": "",
  "starter_code": "def tickets():\n    for n in range(3):\n        yield n\n\nfor ticket in tickets():\n    print(ticket)",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Request item\"] --> N1[\"Resume generator\"] --> N2[\"Yield value\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Generators%20and%20yield%20Python%20backend%20tutorial",
  "quiz_question": "What pauses a generator?",
  "quiz_options": [
   "return",
   "yield",
   "break"
  ],
  "correct_answer": "yield"
 },
 {
  "id": "ba81efa6-96de-597e-b39a-b4eaaa228675",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "position": 4,
  "level": "Intermediate",
  "title": "Transactions",
  "body": "A transaction groups related writes into a single unit. A commit makes the changes permanent. A rollback discards the pending changes.",
  "project": "",
  "practice": "Run this against sample records. Check the owner before and after rollback.",
  "starter_code": "print(['BEGIN','UPDATE','ROLLBACK'])",
  "easy_explanation": "Think of a bank transfer. apply both changes, then commit or roll back.",
  "diagram_mermaid": "flowchart TD\nN0[\"Bank transfer\"] --> N1[\"Apply both changes\"] --> N2[\"Commit or roll back\"]",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "youtube_url": "https://www.youtube.com/results?search_query=Transactions%20Python%20backend%20tutorial",
  "quiz_question": "What cancels an uncommitted transaction?",
  "quiz_options": [
   "COMMIT",
   "ROLLBACK",
   "SELECT"
  ],
  "correct_answer": "ROLLBACK"
 },
 {
  "id": "bb18aa7e-805b-57fe-986e-0109ac55c035",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "position": 5,
  "level": "Intermediate",
  "title": "Indexes and query plans",
  "body": "An index helps locate rows without scanning the entire table. Maintaining it consumes space and slows writes. A database may still prefer a scan for a small table.",
  "project": "",
  "practice": "Compare plans before and after building an index with more sample rows.",
  "starter_code": "print({'a':10,'b':20}.get('b'))",
  "easy_explanation": "Think of a book index. find matching keys, then read rows.",
  "diagram_mermaid": "flowchart TD\nN0[\"Book index\"] --> N1[\"Find matching keys\"] --> N2[\"Read rows\"]",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "youtube_url": "https://www.youtube.com/results?search_query=Indexes%20and%20query%20plans%20Python%20backend%20tutorial",
  "quiz_question": "What can speed up selective lookups?",
  "quiz_options": [
   "A longer timeout",
   "More columns",
   "An index"
  ],
  "correct_answer": "An index"
 },
 {
  "id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "kind": "phase",
  "parent_id": null,
  "position": 2,
  "level": "Beginner",
  "title": "Web Fundamentals & HTTP",
  "body": "Practice Web Fundamentals & HTTP through guided examples and a project.",
  "project": "Design a book API contract",
  "practice": "",
  "starter_code": null,
  "easy_explanation": null,
  "diagram_mermaid": null,
  "doc_url": null,
  "youtube_url": null,
  "quiz_question": null,
  "quiz_options": null,
  "correct_answer": null
 },
 {
  "id": "cb082f6a-0d2e-5baf-9879-92997bb7cba1",
  "kind": "lesson",
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "position": 1,
  "level": "Advanced",
  "title": "Async Python",
  "body": "An async function can yield control at an await point. Other tasks can then progress during I/O. Blocking calls inside it can still stall the event loop.",
  "project": "",
  "practice": "Measure elapsed time for concurrent and sequential waits. Why would this work differently with CPU-heavy loops?",
  "starter_code": "import asyncio\nasync def task(): return 42\nprint(await task())",
  "easy_explanation": "Think of a restaurant waiter. await task, then resume work.",
  "diagram_mermaid": "flowchart TD\nN0[\"Restaurant waiter\"] --> N1[\"Await task\"] --> N2[\"Resume work\"]",
  "doc_url": "https://docs.python.org/3/library/asyncio.html",
  "youtube_url": "https://www.youtube.com/results?search_query=Async%20Python%20Python%20backend%20tutorial",
  "quiz_question": "What pauses a coroutine until a result is ready?",
  "quiz_options": [
   "import",
   "await",
   "global"
  ],
  "correct_answer": "await"
 },
 {
  "id": "cc886340-a47c-4388-b0d7-1d5c52300ec9",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 8,
  "level": "Advanced",
  "title": "Linux basics",
  "body": "A filesystem is a filing cabinet. Paths identify files, permissions control access and processes run programs. Explore the browser runtime filesystem here.",
  "project": "",
  "practice": "",
  "starter_code": "from pathlib import Path\nprint(Path.cwd())\nprint(Path('app.py').absolute())",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Working directory\"] --> N1[\"Resolve path\"] --> N2[\"File\"]",
  "doc_url": "https://linuxjourney.com/",
  "youtube_url": "https://www.youtube.com/results?search_query=Linux%20basics%20Python%20backend%20tutorial",
  "quiz_question": "What identifies a file location?",
  "quiz_options": [
   "Token",
   "Path",
   "Port"
  ],
  "correct_answer": "Path"
 },
 {
  "id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "kind": "phase",
  "parent_id": null,
  "position": 1,
  "level": "Beginner",
  "title": "Core Python & Clean Code",
  "body": "Practice Core Python & Clean Code through guided examples and a project.",
  "project": "Build a typed expense tracker",
  "practice": "",
  "starter_code": null,
  "easy_explanation": null,
  "diagram_mermaid": null,
  "doc_url": null,
  "youtube_url": null,
  "quiz_question": null,
  "quiz_options": null,
  "correct_answer": null
 },
 {
  "id": "cee6b359-8ed6-401b-b521-5e0461610f41",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "position": 8,
  "level": "Beginner",
  "title": "CORS and origins",
  "body": "A browser checks a guest list before sharing a cross-origin response with JavaScript. CORS headers describe the origins allowed to read it. The server still needs authentication.",
  "project": "",
  "practice": "",
  "starter_code": "allowed = {'https://learn.example'}\norigin = 'https://learn.example'\nprint(origin in allowed)",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Browser origin\"] --> N1[\"Server headers\"] --> N2[\"Browser checks access\"]",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS",
  "youtube_url": "https://www.youtube.com/results?search_query=CORS%20and%20origins%20Python%20backend%20tutorial",
  "quiz_question": "Who enforces CORS on browser scripts?",
  "quiz_options": [
   "Database",
   "Browser",
   "DNS resolver"
  ],
  "correct_answer": "Browser"
 },
 {
  "id": "d4982808-77e4-51a6-a28b-8c038763fe0a",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "position": 2,
  "level": "Advanced",
  "title": "API integration tests",
  "body": "An integration test checks how routing, validation and persistence work together. TestClient sends simulated requests. Isolate test records from production data.",
  "project": "",
  "practice": "Add tests for an invalid body and a missing resource. Check both the status and response body.",
  "starter_code": "print({'status':201,'id':7})",
  "easy_explanation": "Think of a dress rehearsal. send test request, then verify database.",
  "diagram_mermaid": "flowchart TD\nN0[\"Dress rehearsal\"] --> N1[\"Send test request\"] --> N2[\"Verify database\"]",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "youtube_url": "https://www.youtube.com/results?search_query=API%20integration%20tests%20Python%20backend%20tutorial",
  "quiz_question": "What does an integration test exercise?",
  "quiz_options": [
   "Only formatting",
   "Only comments",
   "Connected components"
  ],
  "correct_answer": "Connected components"
 },
 {
  "id": "e327d8dc-a8ae-50bb-9a9a-cdec2b9b25ca",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 8,
  "level": "Beginner",
  "title": "Virtual environments and pip",
  "body": "Each project can have its own interpreter environment and installed packages. Using python -m pip ties the installer to the interpreter you selected.",
  "project": "",
  "practice": "Print sys.executable before and after activation. Save your dependencies and ignore .venv in Git.",
  "starter_code": "import sys; print(sys.version)",
  "easy_explanation": "Think of a separate workshop. create environment, then install packages.",
  "diagram_mermaid": "flowchart TD\nN0[\"Separate workshop\"] --> N1[\"Create environment\"] --> N2[\"Install packages\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Virtual%20environments%20and%20pip%20Python%20backend%20tutorial",
  "quiz_question": "What does a virtual environment isolate?",
  "quiz_options": [
   "Git history",
   "Database rows",
   "Project dependencies"
  ],
  "correct_answer": "Project dependencies"
 },
 {
  "id": "e422e101-38b9-4b08-9e01-3bdc99488d29",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 11,
  "level": "Advanced",
  "title": "GitHub Actions CI/CD",
  "body": "A workflow is an automated checklist triggered by changes. Run tests before building and releasing. This model blocks deployment after a failed check.",
  "project": "",
  "practice": "",
  "starter_code": "checks = [True, False]\nprint('Deploy' if all(checks) else 'Blocked')",
  "easy_explanation": null,
  "diagram_mermaid": "flowchart TD\nN0[\"Push\"] --> N1[\"Tests\"] --> N2[\"Build\"] --> N3[\"Deploy\"]",
  "doc_url": "https://docs.github.com/",
  "youtube_url": "https://www.youtube.com/results?search_query=GitHub%20Actions%20CI%2FCD%20Python%20backend%20tutorial",
  "quiz_question": "What should block a release?",
  "quiz_options": [
   "Passing tests",
   "Failed required test",
   "New README"
  ],
  "correct_answer": "Failed required test"
 },
 {
  "id": "e72084e4-ad8b-55e4-a020-df7caab70fed",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 1,
  "level": "Advanced",
  "title": "Git commits and branches",
  "body": "Git records snapshots. Staging selects changes for the next commit, while a branch gives a movable name to a line of work.",
  "project": "",
  "practice": "In a new practice folder, commit the files from the modules lesson. Add a test in the branch and inspect git diff.",
  "starter_code": "print(['edit','stage','commit'])",
  "easy_explanation": "Think of a snapshot. stage files, then commit history.",
  "diagram_mermaid": "flowchart TD\nN0[\"Snapshot\"] --> N1[\"Stage files\"] --> N2[\"Commit history\"]",
  "doc_url": "https://docs.github.com/",
  "youtube_url": "https://www.youtube.com/results?search_query=Git%20commits%20and%20branches%20Python%20backend%20tutorial",
  "quiz_question": "What records staged changes locally?",
  "quiz_options": [
   "git push",
   "git fetch",
   "git commit"
  ],
  "correct_answer": "git commit"
 },
 {
  "id": "e9cd38b0-82f8-50ca-aa3f-9ca7eaa5da7d",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 4,
  "level": "Beginner",
  "title": "Lists, dictionaries and sets",
  "body": "A list records order, a dictionary connects keys to values and a set stores unique items. Choose the structure that makes your most common operation simple.",
  "project": "",
  "practice": "How many unique tags are there? Add another tag and print the most frequent one.",
  "starter_code": "print(len(set([1,1,2])))",
  "easy_explanation": "Think of a filing cabinet. choose collection, then retrieve item.",
  "diagram_mermaid": "flowchart TD\nN0[\"Filing cabinet\"] --> N1[\"Choose collection\"] --> N2[\"Retrieve item\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Lists%2C%20dictionaries%20and%20sets%20Python%20backend%20tutorial",
  "quiz_question": "Which collection keeps unique items?",
  "quiz_options": [
   "list",
   "set",
   "tuple"
  ],
  "correct_answer": "set"
 },
 {
  "id": "f0357406-9f02-598e-9c67-ffbcb3e75dfc",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "position": 2,
  "level": "Intermediate",
  "title": "Path and query parameters",
  "body": "A parameter named in the path selects a resource. Other simple parameters can supply query options. A type declaration lets FastAPI parse and validate input.",
  "project": "",
  "practice": "Call /books/4?short=true and /books/abc. Compare the responses.",
  "starter_code": "print('/books/7?lang=en'.split('?'))",
  "easy_explanation": "Think of a street address. find resource, then apply query options.",
  "diagram_mermaid": "flowchart TD\nN0[\"Street address\"] --> N1[\"Find resource\"] --> N2[\"Apply query options\"]",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Path%20and%20query%20parameters%20Python%20backend%20tutorial",
  "quiz_question": "Which is a query parameter in /books/7?lang=en?",
  "quiz_options": [
   "books",
   "7",
   "lang"
  ],
  "correct_answer": "lang"
 },
 {
  "id": "f3c75401-9ae6-5786-9c2c-519cbe61632e",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "position": 1,
  "level": "Intermediate",
  "title": "Tables and keys",
  "body": "Each row represents one record. A primary key identifies it uniquely. Foreign keys prevent references to records that do not exist.",
  "project": "",
  "practice": "Insert a user and one task. Predict the result of a task with a missing owner ID.",
  "starter_code": "print({1:'Ada',2:'Sam'})",
  "easy_explanation": "Think of a spreadsheet. unique row key, then related record.",
  "diagram_mermaid": "flowchart TD\nN0[\"Spreadsheet\"] --> N1[\"Unique row key\"] --> N2[\"Related record\"]",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "youtube_url": "https://www.youtube.com/results?search_query=Tables%20and%20keys%20Python%20backend%20tutorial",
  "quiz_question": "What uniquely identifies a row?",
  "quiz_options": [
   "Table name",
   "Primary key",
   "Row count"
  ],
  "correct_answer": "Primary key"
 },
 {
  "id": "faaa5d13-c2f8-576b-855f-489fe0907ba7",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "position": 7,
  "level": "Beginner",
  "title": "Modules and packages",
  "body": "A module is an importable unit of Python. Keeping calculations separate from input and output makes it easier to test them or reuse them in a web app.",
  "project": "",
  "practice": "Save the two files. Run main.py, then import seconds from another script.",
  "starter_code": "import math; print(math.sqrt(81))",
  "easy_explanation": "Think of a toolbox. import module, then call helper.",
  "diagram_mermaid": "flowchart TD\nN0[\"Toolbox\"] --> N1[\"Import module\"] --> N2[\"Call helper\"]",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "youtube_url": "https://www.youtube.com/results?search_query=Modules%20and%20packages%20Python%20backend%20tutorial",
  "quiz_question": "Which statement loads a module?",
  "quiz_options": [
   "load math",
   "import math",
   "use math"
  ],
  "correct_answer": "import math"
 },
 {
  "id": "fc4dd03f-de98-50f4-9a4c-77d5f135ea1e",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "position": 7,
  "level": "Advanced",
  "title": "Backups and rollback",
  "body": "A previous code release must still understand the database schema after a rollback. Add compatible fields first, move readers and writers, then retire obsolete fields later.",
  "project": "",
  "practice": "Write a release checklist. Practise restoring a sample database into a separate test database.",
  "starter_code": "print(['backup','restore','verify'])",
  "easy_explanation": "Think of a spare copy. restore backup, then verify records.",
  "diagram_mermaid": "flowchart TD\nN0[\"Spare copy\"] --> N1[\"Restore backup\"] --> N2[\"Verify records\"]",
  "doc_url": "https://docs.docker.com/get-started/",
  "youtube_url": "https://www.youtube.com/results?search_query=Backups%20and%20rollback%20Python%20backend%20tutorial",
  "quiz_question": "How do you verify a backup is usable?",
  "quiz_options": [
   "Test a restore",
   "Rename it",
   "Count files only"
  ],
  "correct_answer": "Test a restore"
 },
 {
  "id": "feaa2f52-925d-5f4a-ab60-0eaf01ea5b55",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "position": 3,
  "level": "Intermediate",
  "title": "Joins and aggregates",
  "body": "A join pairs related rows. A left join keeps unmatched rows on the left. COUNT(column) ignores NULL, so a user without tasks can have a count of zero.",
  "project": "",
  "practice": "Replace LEFT JOIN with JOIN. Which users disappeared and why?",
  "starter_code": "print(sum([3,4,5]))",
  "easy_explanation": "Think of a matching name tags. join tables, then group totals.",
  "diagram_mermaid": "flowchart TD\nN0[\"Matching name tags\"] --> N1[\"Join tables\"] --> N2[\"Group totals\"]",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "youtube_url": "https://www.youtube.com/results?search_query=Joins%20and%20aggregates%20Python%20backend%20tutorial",
  "quiz_question": "Which SQL function totals values?",
  "quiz_options": [
   "SUM",
   "COUNT",
   "MIN"
  ],
  "correct_answer": "SUM"
 }
];
const library = [
 {
  "category": "YouTube",
  "title": "Corey Schafer",
  "description": "Python fundamentals, classes and decorators",
  "url": "https://www.youtube.com/@coreyms"
 },
 {
  "category": "YouTube",
  "title": "ArjanCodes",
  "description": "Refactoring, architecture and type hints",
  "url": "https://www.youtube.com/@ArjanCodes"
 },
 {
  "category": "YouTube",
  "title": "freeCodeCamp",
  "description": "Full FastAPI course with databases and deployment",
  "url": "https://www.youtube.com/watch?v=0sOvCWFmrtA"
 },
 {
  "category": "YouTube",
  "title": "Tech With Tim",
  "description": "Python projects and web apps",
  "url": "https://www.youtube.com/@TechWithTim"
 },
 {
  "category": "YouTube",
  "title": "Telusko",
  "description": "Python basics and object-oriented programming",
  "url": "https://www.youtube.com/@Telusko"
 },
 {
  "category": "YouTube",
  "title": "CodeWithHarry",
  "description": "Hindi Python tutorials and practice projects",
  "url": "https://www.youtube.com/@CodeWithHarry"
 },
 {
  "category": "YouTube",
  "title": "Hussein Nasser",
  "description": "HTTP, proxies, databases and backend engineering",
  "url": "https://www.youtube.com/@hnasr"
 },
 {
  "category": "YouTube",
  "title": "FastAPI talks",
  "description": "Find conference presentations by Sebastian Ramirez",
  "url": "https://www.youtube.com/results?search_query=Sebastian+Ramirez+FastAPI+PyCon"
 },
 {
  "category": "Docs",
  "title": "Python Docs",
  "description": "Syntax, collections and standard library",
  "url": "https://docs.python.org/3/"
 },
 {
  "category": "Docs",
  "title": "FastAPI Docs",
  "description": "Routes, validation, dependency injection and security",
  "url": "https://fastapi.tiangolo.com/tutorial/"
 },
 {
  "category": "Docs",
  "title": "Django Docs",
  "description": "Views, models, forms and migrations",
  "url": "https://docs.djangoproject.com/en/stable/"
 },
 {
  "category": "Docs",
  "title": "PostgreSQL Docs",
  "description": "Queries, indexes and transactions",
  "url": "https://www.postgresql.org/docs/current/"
 },
 {
  "category": "Docs",
  "title": "Docker Docs",
  "description": "Images, containers and Compose",
  "url": "https://docs.docker.com/"
 },
 {
  "category": "Docs",
  "title": "Real Python",
  "description": "Worked tutorials on testing, web apps and Python patterns",
  "url": "https://realpython.com/"
 },
 {
  "category": "Certification",
  "title": "PCEP · Python Institute",
  "description": "Entry level: types, control flow, collections and functions",
  "url": "https://pythoninstitute.org/pcep"
 },
 {
  "category": "Certification",
  "title": "PCAP · Python Institute",
  "description": "Associate: modules, exceptions, OOP, strings and file handling",
  "url": "https://pythoninstitute.org/pcap"
 },
 {
  "category": "Certification",
  "title": "PCPP1 · Python Institute",
  "description": "Professional: advanced OOP, conventions, GUI, networking and files",
  "url": "https://pythoninstitute.org/pcpp1"
 },
 {
  "category": "Certification",
  "title": "AWS Certified Developer – Associate",
  "description": "Develop, secure, deploy and debug cloud applications",
  "url": "https://aws.amazon.com/certification/certified-developer-associate/"
 },
 {
  "category": "Certification",
  "title": "Linux Foundation LFCS",
  "description": "Linux commands, users, networking, storage and administration",
  "url": "https://training.linuxfoundation.org/certification/linux-foundation-certified-sysadmin-lfcs/"
 },
 {
  "category": "Certification",
  "title": "Linux Foundation CKA",
  "description": "Kubernetes clusters, workloads, services, storage and troubleshooting",
  "url": "https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/"
 },
 {
  "category": "Docs",
  "title": "Redis Docs",
  "description": "Cache data and explore Redis commands.",
  "url": "https://redis.io/docs/latest/"
 },
 {
  "category": "Docs",
  "title": "SQLAlchemy tutorial",
  "description": "Map Python objects to database tables.",
  "url": "https://docs.sqlalchemy.org/en/20/tutorial/"
 }
];
let published = new Set(), eligible = false;
function mergeLessons(rows) {
  const map = new Map(baseline.map(row=>[row.id,row]));
  published = new Set(rows.map(row=>row.id));
  for (const row of rows) {
    const original = map.get(row.id);
    const merged = {...original,...row};
    for(const key of ['starter_code','diagram_mermaid','easy_explanation','body'])
      if(!merged[key] && original?.[key]) merged[key]=original[key];
    map.set(row.id,merged);
  }
  return [...map.values()];
}
const normalize = value=>value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
let directory = library;
function drawResources(){
  const term=normalize($('#search-resource').value), category=$('#category').value;
  const list=$('#resources-list');
  list.replaceChildren();
  for(const item of directory){
    if(category!=='All' && category!==item.category)continue;
    if(!normalize([item.title,item.description,item.category].join(' ')).includes(term))continue;
    const card=make('article',undefined,'glass resource');
    card.append(make('small',item.category),external(item.title,item.url),make('p',item.description));
    list.append(card);
  }
  if(!list.children.length)list.append(make('p','No matches. Try a shorter search or select All.'));
}
async function syncResources(){
  try{
    const live=await pages(()=>db.from('resources').select('*').order('id'));
    directory=[...live,...library.filter(x=>!live.some(y=>x.url===y.url || normalize(x.title)===normalize(y.title)))];
    drawResources();
  }catch{ /* Keep the bundled library available. */ }
}
$('#find-topic').oninput=renderCatalog;
$('#search-resource').oninput=drawResources;
$('#category').onchange=drawResources;
function rewards(lessons){
  const count=lessons.filter(row=>completed.has(row.id)).length;
  const percent=Math.floor(100*count/Math.max(1,lessons.length));
  eligible=Boolean(sessionUser && progressReady && count && count===lessons.length && lessons.every(l=>published.has(l.id)));
  $('#meter').value=percent;
  $('#percent').textContent=percent+'% complete';
  $('#xp').textContent=count*10+' XP';
  $('#earned').textContent=count+' of '+lessons.length+' lessons · 10 XP per lesson. '+(eligible?'Certificate unlocked!':'Complete all synced lessons to claim your certificate.');
  $('#claim').textContent=eligible?'🎓 Claim Certificate':'🎓 Preview Certificate';
}
$('#claim').onclick=async()=>{
  const owner=sessionUser?.id;
  const button=$('#claim');
  button.disabled=true;
  status('#claim-status');
  try{
    let award;
    if(eligible){
      const {data,error}=await db.rpc('pypath_claim');
      if(error || !data)throw Error();
      if(sessionUser?.id!==owner || !eligible)return;
      award=data;
    }
    $('#recipient').textContent=award?.recipient || sessionUser?.user_metadata?.full_name || sessionUser?.user_metadata?.name || 'Your name';
    $('#seal').textContent=award?'PYPATH • COURSE COMPLETED':'PREVIEW • NOT ISSUED';
    $('#issue').textContent=award?'Awarded on '+award.issued:'Complete the roadmap to unlock your dated certificate.';
    $('#serial').textContent=award?'Verification ID · '+award.id+' · heyarphere.github.io/pythonmaster/#account':'Sample certificate';
    $('#print-award').hidden=!award;
    $('#award').showModal();
  }catch{status('#claim-status','Could not confirm completion. Check your profile name and refresh your progress.',true)}
  finally{button.disabled=false}
};
$('#verify').onsubmit=async e=>{
  e.preventDefault();
  const fields=e.currentTarget.elements;
  status('#verified','Checking…');
  try{
    const {data,error}=await db.rpc('pypath_verify',{award_id:fields.serial.value,holder:fields.holder.value});
    if(error)throw error;
    status('#verified',data?'Verified · awarded '+data:'No matching certificate.',!data);
  }catch{status('#verified','Verification unavailable. Please retry.',true)}
};
$('#print-award').onclick=()=>window.print();
$('#dismiss-award').onclick=()=>$('#award').close();
const updateTop=()=>{ $('#to-top').hidden=window.scrollY<450; };
window.addEventListener('scroll',updateTop,{passive:true});
updateTop();
$('#to-top').onclick=()=>window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});

// Each record has a stable UUID. Reordering or renaming a lesson keeps its progress.
function renderCatalog() {
  const term=normalize($('#find-topic').value);
  const opened = new Set([...document.querySelectorAll('.phase[open]')].map(el => el.dataset.id));
  const phases = catalog.filter(row => row.kind === 'phase').sort(sorted);
  const lessons = catalog.filter(row => row.kind === 'lesson');
  rewards(lessons); resumeLesson();
  $('#overview-counts').textContent = phases.length + ' phases  /  ' + lessons.length + ' lessons  /  ' + phases.filter(p => p.project).length + ' projects';
  $('#progress-summary').textContent = sessionUser && progressReady ? completed.size + ' / ' + lessons.length + ' completed' : '';
  const fragment = document.createDocumentFragment();
  for (const [index,phase] of phases.entries()) {
    if (filter !== 'All' && filter !== phase.level) continue;
    const whole = normalize(phase.title+' '+phase.level).includes(term);
    const children = lessons.filter(l => l.parent_id === phase.id && (whole || normalize(l.title).includes(term))).sort(sorted);
    if(term && !whole && !children.length) continue;
    const card = make('details', undefined, 'phase');
    card.dataset.id = phase.id;
    card.open = Boolean(term) || opened.has(phase.id);
    const summary = make('summary');
    const heading = make('span');
    heading.append(make('strong',phase.title),make('small',phase.level + ' · ' + children.length + ' lessons'));
    summary.append(make('span',String(index+1).padStart(2,'0'),'phase-num'),heading);
    const content = make('div',undefined,'phase-content');
    if (phase.body) content.append(make('p',phase.body));
    if (phase.project) content.append(make('p','Project · ' + phase.project));
    const list = make('div',undefined,'lessons');
    for (const lesson of children) {
      const row = lessonLink(lesson,''); row.className='lesson-row';
      row.append(make('span',lesson.title),make('small',completed.has(lesson.id) ? '✓ Complete' : 'Open →',completed.has(lesson.id) ? 'checked' : ''));

      list.append(row);
    }
    if (!children.length) list.append(make('p','Lessons will appear here as they are published.'));
    content.append(list); card.append(summary,content); fragment.append(card);
  }
  if (!fragment.childNodes.length) fragment.append(make('p','No matches. Try a different search or level.'));
  $('#phases').replaceChildren(fragment);
}
$('#levels').addEventListener('click', event => {
  const button = event.target.closest('button[data-level]');
  if (!button) return;
  filter = button.dataset.level;
  $('#levels').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b === button)));
  renderCatalog();
});
function markLabel() {
  $('#mark').disabled = marking || Boolean(sessionUser && (!cloudCatalog || !progressReady || !published.has(activeLesson?.id)));
  $('#mark').textContent = !sessionUser ? 'Sign in to track this lesson' :
    !published.has(activeLesson?.id) ? 'Practice only · offline lesson' :
    completed.has(activeLesson?.id) ? '✓ Completed · Mark incomplete' : 'Mark lesson complete';
}
function openLesson(lesson) {
  if (!$('#lesson-dialog').open || activeLesson?.id!==lesson.id || activeLesson?.version!==lesson.version) setupPractice(lesson);
  activeLesson = lesson;
  decorateLesson(lesson);
  $('#lesson-phase').textContent = catalog.find(p => p.id === lesson.parent_id)?.title || '';
  $('#lesson-title').textContent = lesson.title;
  $('#lesson-body').textContent = [lesson.easy_explanation,lesson.body].filter(Boolean).join('\n\n');
  showDiagram(lesson);
  $('#reading').replaceChildren();
  for (const [label,url] of [['YouTube',lesson.youtube_url],['Documentation',lesson.doc_url]]) {
    if (url?.startsWith('https://')) $('#reading').append(external(label,url));
  }
  $('#lesson-code').hidden = !lesson.code_sample;
  $('#lesson-code').textContent = lesson.code_sample;
  $('#exercise').hidden = !lesson.practice;
  $('#lesson-exercise').textContent = lesson.practice;
  status('#mark-status'); markLabel();
  if (!$('#lesson-dialog').open) $('#lesson-dialog').showModal();
}
$('#lesson-close').onclick = () => $('#lesson-dialog').close();
$('#mark').onclick = () => saveCompletion(false);
async function saveCompletion(quiz) {
  if (!sessionUser) { $('#lesson-dialog').close(); location.hash = 'account'; $('#account').scrollIntoView(); return; }
  if (marking || !progressReady || !cloudCatalog || !activeLesson || !published.has(activeLesson.id)) return;
  const lesson = activeLesson.id, user = sessionUser.id, epoch = userEpoch;
  marking = true; ++refreshEpoch; markLabel();
  try {
    const wasComplete = completed.has(lesson);
    if (quiz && wasComplete) return;
    const table = db.from('user_progress');
    const result = wasComplete ? await table.delete().eq('user_id',user).eq('lesson_id',lesson)
      : await table.upsert({user_id:user,lesson_id:lesson},{onConflict:'user_id,lesson_id',ignoreDuplicates:true});
    if (result.error) throw result.error;
    if (epoch !== userEpoch) return;
    if (wasComplete) completed.delete(lesson); else completed.add(lesson);
    renderCatalog(); status('#mark-status','Saved to your account.');
  } catch { if (epoch === userEpoch) status('#mark-status','Could not save this change. Check your connection and try again.',true); }
  finally { marking = false; markLabel(); }
};

async function refreshCloud() {
  if (!db || marking) return;
  const current = ++refreshEpoch, user = sessionUser;
  try {
    const [items,marks] = await Promise.all([
      pages(() => db.from('lessons').select('*').order('id')),
      user ? pages(() => db.from('user_progress').select('lesson_id').eq('user_id',user.id).order('lesson_id')) : [],
    ]);
    if (current !== refreshEpoch) return;
    catalog = mergeLessons(items); cloudCatalog = true; progressReady = Boolean(user);
    completed = new Set(marks.map(row => row.lesson_id));
    status('#course-status'); renderCatalog();
    if (!$('#lesson-dialog').open) routeLesson();
    if ($('#lesson-dialog').open) {
      const fresh = catalog.find(x => x.id === activeLesson?.id);
      if (fresh) openLesson(fresh); else $('#lesson-dialog').close();
    }
  } catch {
    if (current !== refreshEpoch) return;
    progressReady = false; markLabel(); renderCatalog();
    status('#course-status','Could not refresh the database. Showing the last loaded curriculum. Reopen this tab to retry.',true);
  }
}
async function applySession(user) {
  const epoch = ++userEpoch;
  if(sessionUser?.id!==user?.id){
    $('#award').close(); status('#claim-status');
    $('#recipient').textContent=''; $('#serial').textContent='';
  }
  ++refreshEpoch; sessionUser = user; completed = new Set(); progressReady = false;
  $('#signed-in').hidden = !user;
  if (user) { ++resetRequest; resetForm.hidden = true; }
  $('#auth-form').hidden = !configured || !db || Boolean(user) || !resetForm.hidden;
  $('#admin-link').hidden = true;
  $('#account-link').textContent = user ? 'My account' : 'Student login';
  $('#student-name').textContent = user?.user_metadata?.full_name || user?.user_metadata?.name || 'Student workspace';
  $('#student-email').textContent = user?.email || '';
  markLabel(); renderCatalog();
  await refreshCloud();
  if (!user || epoch !== userEpoch) return;
  if (new URLSearchParams(location.search).get('next')==='planner') return location.replace('PyPath.html?student=1');
  const {data,error} = await db.rpc('pypath_is_admin');
  if (epoch !== userEpoch) return;
  $('#admin-link').hidden = error || data !== true;
  if (data === true && new URLSearchParams(location.search).get('next') === 'admin') location.replace('admin.html');
}
// Supabase handles Google's consent screen and returns to the published app.
const google = $('#google-login');
const pendingGoogle = 'pypath.google.started';
google.onclick = async () => {
  if (google.disabled || !db) return;
  google.disabled = true;
  status('#auth-status','Connecting to Google…');
  try {
    const response = await fetch(SUPABASE_URL+'/auth/v1/settings',{
      headers:{apikey:SUPABASE_PUBLISHABLE_KEY},cache:'no-store'
    });
    if (response.ok && (await response.json()).external?.google === false) {
      status('#auth-status','Google sign-in is awaiting activation. Please continue with email.',true);
      return;
    }
    sessionStorage.setItem(pendingGoogle,String(Date.now()));
    const {error} = await db.auth.signInWithOAuth({
      provider:'google',options:{redirectTo:new URL('index.html',location.href).href}
    });
    if(error) throw error;
  } catch {
    sessionStorage.removeItem(pendingGoogle);
    status('#auth-status','Could not start Google sign-in. Please retry or use email.',true);
  } finally { google.disabled=false; }
};
window.addEventListener('pageshow',e=>{if(e.persisted){google.disabled=false;status('#auth-status');}});
const passwordField = $('#account-password');
const passwordToggle = $('#password-toggle');
function setPasswordVisible(visible) {
  passwordField.type = visible ? 'text' : 'password';
  passwordToggle.setAttribute('aria-label', visible ? 'Conceal password' : 'Reveal password');
}
passwordToggle.onclick = () => {
  setPasswordVisible(passwordField.type === 'password');
  passwordField.focus({preventScroll:true});
};
window.addEventListener('pagehide', () => setPasswordVisible(false));
$('#auth-modes').onclick = event => {
  const button = event.target.closest('button[data-mode]'); if (!button) return;
  mode = button.dataset.mode;
  $('#forgot-password').hidden = mode !== 'login';
  setPasswordVisible(false);
  const signup = mode === 'signup', form = $('#auth-form');
  $('#auth-modes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b === button)));
  $('#name-label').hidden = !signup; form.elements.full_name.required = signup;
  form.elements.password.autocomplete = signup ? 'new-password' : 'current-password';
  form.elements.password.minLength = signup ? 8 : 1;
  $('#auth-submit').textContent = signup ? 'Create account' : 'Sign in';
  status('#auth-status');
};
$('#auth-form').onsubmit = async event => {
  event.preventDefault();
  setPasswordVisible(false);
  if (!db) return;
  const form = event.currentTarget, email = form.elements.email.value.trim(), password = form.elements.password.value;
  const signup = mode === 'signup', name = form.elements.full_name.value.trim();
  if (signup && !name) { status('#auth-status','Enter your full name.',true); return; }
  $('#auth-submit').disabled = true; status('#auth-status','Connecting…');
  try {
    const result = signup ? await db.auth.signUp({email,password,options:{data:{full_name:name},
      emailRedirectTo:new URL('index.html',location.href).href}}) : await db.auth.signInWithPassword({email,password});
    if (result.error) throw result.error;
    form.elements.password.value='';
    status('#auth-status',signup && !result.data.session ? 'Check your email for the confirmation link, then sign in.' : 'Signed in.');
  } catch (error) {status('#auth-status',error.status===429 ? 'Too many attempts. Wait a few minutes and retry.' :
    error.code==='invalid_credentials' ? 'Email or password is incorrect.' :
    error.code==='email_not_confirmed' ? 'Confirm your email before signing in.' :
    error.message || 'Sign-in failed. Please try again.',true);}
  finally { $('#auth-submit').disabled=false; }
};
$('#logout').onclick = async () => {
  $('#logout').disabled=true;
  try {
    const {error}=await db.auth.signOut({scope:'local'});
    if(error) throw error;
    status('#auth-status','Signed out on this device.');
  } catch { status('#auth-status','Sign out failed. Check your connection and try again.',true); }
  finally { $('#logout').disabled=false; }
};


// Capture the recovery hint before Supabase consumes the URL fragment.
// A fragment alone must never authorize an update to a pre-existing session.
const recoveryURL = new URL('index.html',location.href).href;
const resetForm = $('#reset-form'), resetEmail = $('#reset-email'), login = $('#auth-form');
const recoveryDialog = $('#recovery-dialog'), recoveryForm = $('#recovery-form');
const recoveryResult = $('#recovery-result'), cancelRecovery = $('#cancel-recovery');
const nextPassword = $('#new-password'), repeatedPassword = $('#confirm-password');
const sendReset = $('#send-reset'), updatePassword = $('#update-password');
let resetRequest = 0, recoveryUser = null;
function busy(button, value, label) {
  if (!button.dataset.idle) button.dataset.idle = button.textContent;
  button.disabled = value;
  button.setAttribute('aria-busy', String(value));
  button.textContent = value ? label : button.dataset.idle;
}
function resetView(open) {
  ++resetRequest;
  resetForm.hidden = !open;
  login.hidden = open || Boolean(sessionUser) || !db;
  $('#reset-notice').hidden = true;
  status('#reset-error'); status('#auth-status');
  busy(sendReset,false);
  resetEmail.disabled = false;
  setPasswordVisible(false);
  passwordField.value = '';
  if (open) {
    resetEmail.value = login.elements.email.value.trim();
    resetEmail.focus();
  } else if (!sessionUser) {
    login.elements.email.value = resetEmail.value.trim();
    login.elements.email.focus();
  }
}
$('#forgot-password').onclick = () => {
  if (mode === 'login' && !$('#auth-submit').disabled) resetView(true);
};
$('#back-login').onclick = () => resetView(false);

function recoveryMessage(error, updating) {
  if (error?.status === 429 || /rate_limit/.test(error?.code || ''))
    return 'Too many attempts. Wait a few minutes before trying again.';
  if (error?.code === 'same_password') return 'Choose a password different from your current one.';
  if (error?.code === 'weak_password') return error.message || 'Choose a stronger password.';
  if (/email_address_invalid|validation_failed/.test(error?.code || '') && !updating)
    return 'Enter a valid email address.';
  if (error?.status >= 500 && !updating) return 'Email delivery is unavailable. Please try again later or contact support.';
  if (updating && error?.status === 422) return error.message || 'Choose a stronger password.';
  return updating ? 'Could not update your password. Check your connection and try again.'
    : 'Could not send the reset link. Check your connection or contact support.';
}
resetForm.onsubmit = async event => {
  event.preventDefault();
  if (sendReset.disabled || !resetForm.reportValidity()) return;
  if(Date.now() - Number(sessionStorage.getItem('pypath.reset.sent')) < 60000)
    return status('#reset-error','Wait one minute before requesting another link.',true);
  const request = ++resetRequest;
  status('#reset-error');
  busy(sendReset,true,'Sending…');
  resetEmail.disabled = true;
  try {
    const {error} = await db.auth.resetPasswordForEmail(resetEmail.value.trim(), {redirectTo:recoveryURL});
    if (error) throw error;
    if (request !== resetRequest) return;
    sessionStorage.setItem('pypath.reset.sent',String(Date.now()));
    $('#reset-notice').hidden = false;
  } catch (error) {
    if (request === resetRequest) status('#reset-error',recoveryMessage(error,false),true);
  } finally {
    if (request === resetRequest) {
      busy(sendReset,false);
      sendReset.disabled = !$('#reset-notice').hidden;
      resetEmail.disabled = false;
    }
  }
};
resetEmail.oninput = () => {
  $('#reset-notice').hidden = true;
  sendReset.disabled = false;
  status('#reset-error');
};
function concealRecovery() {
  recoveryForm.reset();
  for (const button of recoveryForm.querySelectorAll('.recovery-eye')) {
    const field = document.getElementById(button.getAttribute('aria-controls'));
    const name = field === nextPassword ? 'new password' : 'confirmation password';
    function reveal(show) {
      field.type = show ? 'text' : 'password';
      button.setAttribute('aria-label',(show ? 'Conceal ' : 'Reveal ') + name);
    }
    reveal(false);
    button.onclick = () => { reveal(field.type === 'password'); field.focus({preventScroll:true}); };
  }
}
window.addEventListener('pagehide',concealRecovery);
function showRecovery(user) {
  recoveryUser = user?.id || null;
  concealRecovery();
  recoveryForm.hidden = !recoveryUser;
  busy(updatePassword,false);
  cancelRecovery.disabled = false;
  cancelRecovery.textContent = recoveryUser ? 'Cancel and sign out' : 'Close';
  recoveryResult.classList.remove('recovery-success');
  status('#recovery-result', recoveryUser ? '' : 'This link is invalid or has expired. Request a new link from Sign in.', !recoveryUser);
  if (!recoveryDialog.open) recoveryDialog.showModal();
  if (recoveryUser) nextPassword.focus();
}
cancelRecovery.onclick = async () => {
  if (updatePassword.disabled || cancelRecovery.disabled) return;
  if (recoveryUser) {
    cancelRecovery.disabled = true;
    try {
      const {data,error} = await db.auth.getSession();
      if (error) throw error;
      if (data.session?.user.id === recoveryUser) {
        const result = await db.auth.signOut({scope:'local'});
        if (result.error) throw result.error;
      }
    } catch {
      status('#recovery-result','Could not sign out. Check your connection and retry.',true);
      return;
    } finally { cancelRecovery.disabled = false; }
  }
  recoveryUser = null;
  concealRecovery();
  recoveryDialog.close();
  $('#account').scrollIntoView();
};
recoveryDialog.addEventListener('cancel', event => { event.preventDefault(); cancelRecovery.click(); });
recoveryForm.onsubmit = async event => {
  event.preventDefault();
  if (!recoveryUser || updatePassword.disabled) return;
  const userId = recoveryUser;
  const password = nextPassword.value;
  if (password.length < 6 || repeatedPassword.value.length < 6 || password !== repeatedPassword.value) {
    status('#recovery-result','Both passwords must match and contain at least 6 characters.',true);
    repeatedPassword.focus();
    return;
  }
  busy(updatePassword,true,'Updating…');
  cancelRecovery.disabled = true;
  status('#recovery-result');
  try {
    const {data,error} = await db.auth.getUser();
    if (error) throw error;
    if (!data.user || data.user.id !== userId || recoveryUser !== userId) return showRecovery(null);
    const result = await db.auth.updateUser({password});
    if (result.error) throw result.error;
    if (result.data.user?.id !== userId || recoveryUser !== userId) return showRecovery(null);
    recoveryUser = null;
    concealRecovery();
    recoveryForm.hidden = true;
    recoveryResult.classList.add('recovery-success');
    status('#recovery-result','Password updated. You’re signed in!');
    // Supabase already established the session when it verified the recovery link.
    await sleep(1300);
    recoveryDialog.close();
    $('#account').scrollIntoView();
  } catch (error) {
    if ([401,403].includes(error?.status) || /session_not_found|bad_jwt|otp_expired/.test(error?.code || ''))
      return showRecovery(null);
    status('#recovery-result',recoveryMessage(error,true),true);
  } finally {
    busy(updatePassword,false);
    cancelRecovery.disabled = false;
  }
};

// Read the callback synchronously, before any feature creates the shared client.
// Claim ?code here so detectSessionInUrl cannot redeem the same one-time code.
// Leave implicit tokens in the fragment for the SDK to validate and remove.
async function watchRecovery() {
  const query = new URLSearchParams(window.location.search);
  const code = query.get('code');
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const type = fragment.get('type') || query.get('type');
  // OAuth fragments can omit type. Leave them for the shared SDK client.
  const recentGoogle = Date.now()-Number(sessionStorage.getItem(pendingGoogle)) < 900000;
  if(type !== 'recovery' && (fragment.has('provider_token') || (recentGoogle &&
      (code || fragment.has('access_token') || fragment.has('error') || query.has('error'))))) {
    sessionStorage.removeItem(pendingGoogle);
    if(fragment.has('error') || query.has('error')){
      history.replaceState(null,'',location.pathname+'#account');
      status('#auth-status','Google sign-in was cancelled or could not be completed.',true);
    }
    return;
  }
  const token = fragment.get('access_token');
  const errorCode = fragment.get('error_code') || query.get('error_code');
  const explicitError = errorCode === 'otp_expired' || (type === 'recovery' &&
    (errorCode || fragment.has('error') || query.has('error')));
  if (!code && type !== 'recovery' && !explicitError) return;
  if (explicitError && type !== 'recovery') {
    history.replaceState(null,'',location.pathname+'#account');
    status('#auth-status','This email link expired or was already used. Request a fresh link.',true);
    return;
  }
  if (code) {
    query.delete('code');
    const search = query.toString();
    history.replaceState(history.state, '', location.pathname + (search ? '?' + search : '') + location.hash);
  }
  // Sign-up confirmations have their own flow. Never infer recovery from a
  // previously signed-in user, even when the URL contains #type=recovery.
  if (!code && type && type !== 'recovery' && !explicitError) return;
  const clean = () => history.replaceState(history.state, '', location.pathname + '#account');
  const fail = message => {
    clean();
    showRecovery(null);
    if (message) status('#recovery-result', message, true);
  };
  try {
    db = await getClient();
    let initialReady, recoveryReady;
    const initialized = new Promise(resolve => { initialReady = resolve; });
    const recovered = new Promise(resolve => { recoveryReady = resolve; });
    let eventUser = null, listening = true;
    // Keep callbacks synchronous. Supabase serializes Auth calls under a lock.
    db.auth.onAuthStateChange((event, session) => {
      if (recoveryUser && event !== 'INITIAL_SESSION' && session?.user?.id !== recoveryUser)
        showRecovery(null);
      if (!listening) return;
      if (event === 'INITIAL_SESSION') initialReady();
      if (event === 'PASSWORD_RECOVERY' && session?.user &&
          (!token || token === session.access_token)) {
        eventUser = session.user;
        recoveryReady();
        initialReady();
      }
    });

    let exchanged = null, exchangeError = null, recoveryExchange = false;
    if (code) {
      const result = await db.auth.exchangeCodeForSession(code);
      exchanged = result.data?.session;
      exchangeError = result.error;
      recoveryExchange = result.data?.redirectType?.toLowerCase() === 'recovery';
    }
    // INITIAL_SESSION may be empty or describe the previous user. Wait for
    // the SDK to settle and read the stored session after any code exchange.
    let current = await db.auth.getSession();
    await initialized;
    const matches = session => Boolean(session?.user && (
      code ? exchanged?.user?.id === session.user.id :
      (token && session.access_token === token) || eventUser?.id === session.user.id
    ));
    if (!code && !explicitError && !current.error && !matches(current.data?.session)) {
      // Older SDKs dispatch recovery on the next task after initialization.
      // The timer bounds only the extra event wait, never the network request.
      let timer;
      await Promise.race([recovered, new Promise(resolve => { timer = setTimeout(resolve, 1500); })]);
      clearTimeout(timer);
      current = await db.auth.getSession();
    }
    listening = false;
    if (type !== 'recovery' && !eventUser && !recoveryExchange) {
      clean();
      if (exchangeError) status('#auth-status','Unable to confirm this email link. Request a new one in this browser.',true);
      return;
    }
    if (explicitError) return fail();
    if (exchangeError || current.error) {
      const error = exchangeError || current.error;
      if (error.code === 'otp_expired' || error.code === 'flow_state_expired') return fail();
      if (code && error.status >= 400 && error.status < 500 && error.status !== 429)
        return fail('Open the newest link in the same browser and on the same device where you requested it. Otherwise, request a new link here.');
      return fail('Could not verify this link. Check your connection and reopen the latest email.');
    }
    const session = current.data?.session;
    if (!matches(session))
      return fail('Could not verify this reset link. Open the complete link from your latest email or request a new one.');
    clean();
    showRecovery(session.user);
  } catch {
    fail('Could not complete recovery. Check your connection and reopen the latest email.');
  }
}
const recoveryStartup = watchRecovery();

// The terminal checks the live database. The request lab steps through a worked example.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
async function runTerminal() {
  const button = $('#run'), out = $('#terminal-result');
  if (button.disabled) return;
  button.disabled = true; out.textContent = 'GET /health\nAwaiting response…';
  try {
    const client = await getClient();
    const {data,error,status} = await client.rpc('pypath_health', {}, {get:true});
    if (error) throw error;
    if (!reduced.matches) await sleep(350);
    const response='HTTP ' + status + ' OK\n' + JSON.stringify(data);
    for(let n=1;n<response.length && !reduced.matches;n+=2){
      out.textContent=response.slice(0,n);
      await sleep(22);
    }
    out.textContent=response;
  } catch {
    out.textContent = 'Request failed. Check your connection and try again.';
  }
  out.classList.remove('reveal'); void out.offsetWidth; out.classList.add('reveal');
  button.disabled = false;
}
$('#run').onclick = runTerminal; runTerminal();
const trace = [
  ['01 · Client','GET /lessons/1','The browser requests the first lesson.'],
  ['02 · Server','lesson = lessons.get(1)','The server looks up the lesson by ID.'],
  ['03 · Response','200 OK  {"title": "Variables and data types"}','The browser reads the JSON and displays the lesson title.'],
];
let step = 0;
function traceStep() {
  $('#trace-stage').textContent=trace[step][0]; $('#trace-code').textContent=trace[step][1]; $('#trace-info').textContent=trace[step][2];
  $('.flow').dataset.step=String(step); $('#trace-next').textContent=step===2?'Replay request ↺':'Next step →';
  $('.trace').classList.remove('reveal'); void $('.trace').offsetWidth; $('.trace').classList.add('reveal');
}
$('#trace-next').onclick=()=>{step=(step+1)%trace.length;traceStep();}; traceStep();

async function start() {
  catalog=baseline; renderCatalog(); drawResources(); routeLesson();
  try {
    await recoveryStartup;
    db=await getClient();
    syncResources();
    // Do not await database calls inside the SDK's auth callback.
    let seen;
    db.auth.onAuthStateChange((_event,session)=>{
      const id=session?.user?.id || null;
      if (id===seen && _event!=='USER_UPDATED') return; seen=id;
      setTimeout(()=>{ if (seen===id) applySession(session?.user || null).catch(()=>status('#auth-status','Unable to read account permissions.',true)); },0);
    });
    window.addEventListener('focus',refreshCloud);
    window.addEventListener('focus',syncResources);
    window.addEventListener('online',refreshCloud);
  } catch {status('#auth-status','Unable to connect to Supabase. Reload to retry.',true);}
}
// Shared lazy editor engine. Keep the lesson and scratch buffers independent.
let engine;
function loadEngine(){
  if(engine)return engine;
  engine=(async()=>{
    const base='https://cdn.jsdelivr.net/npm/codemirror@5.65.16/';
    const sheet=document.createElement('link');
    sheet.rel='stylesheet';sheet.href=base+'lib/codemirror.css';
    document.head.prepend(sheet);
    for(const path of ['lib/codemirror','mode/python/python','addon/edit/closebrackets','addon/selection/active-line']){
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=base+path+'.js';script.onload=resolve;script.onerror=reject;
        document.head.append(script);
      });
    }
  })();
  return engine;
}
function createWorkspace(dialog, input, run, output, reset, clear, cursor) {
  const note=make('small','Browser Python · 60s limit · no server or interactive input. Run only trusted code. Ctrl + M releases Tab.','fine');
  output.after(note);
  let cm, worker, timer, tabMoves=false;
  const busy=value=>output.setAttribute('aria-busy',String(value));
  let original=input.value;
  function stop(){
    busy(false);clearTimeout(timer);
    worker?.terminate();
    worker=null;
    run.textContent='\u25b6 Run Code';
  }
  function value(){return cm ? cm.getValue() : input.value;}
  function setValue(code){
    input.value=code;
    if(cm){cm.setValue(code);cm.clearHistory();}
  }
  function execute(){
    if(worker){stop();output.textContent='Stopped.';return;}
    busy(true);output.textContent='Loading Python...';
    const finish=text=>{output.textContent=text;stop();};
    try {
      const task=new Worker('./python-worker.js?v=hub1');
      worker=task;
      run.textContent='Stop';
      task.onmessage=event=>{
        if(task!==worker)return;
        const {done,text}=event.data;
        if(done)finish(text);
        else output.textContent=text;
        output.scrollTop=output.scrollHeight;
      };
      task.onerror=()=>{if(task===worker)finish('Python could not load. Please retry.');};
      timer=setTimeout(()=>finish('Execution timed out.'),60000);
      task.postMessage(value());
    }catch{finish('Could not start Python. Please retry.');}
  }
  async function mount(){
    if(!cm){
      input.classList.add('loading-editor');
      try{await loadEngine();}catch{note.textContent='Plain editor · 60s limit · only run trusted code.';return;}
      finally{input.classList.remove('loading-editor');}
    }
    if(!dialog.open)return;
    if(!cm && window.CodeMirror){
      cm=CodeMirror.fromTextArea(input,{
        mode:'python',theme:'pypath',lineNumbers:true,styleActiveLine:true,
        autoCloseBrackets:true,indentUnit:4,tabSize:4,smartIndent:true,indentWithTabs:false,
        ariaLabel:'Python editor', extraKeys:{
          'Ctrl-Enter':execute,'Cmd-Enter':execute,
          'Ctrl-M':()=>{tabMoves=!tabMoves;note.textContent=tabMoves?'Tab moves focus. Ctrl + M restores indentation.':'Tab indents. Ctrl + M releases Tab.';},
          Tab:view=>tabMoves?CodeMirror.Pass:view.somethingSelected()?view.indentSelection('add'):view.execCommand('insertSoftTab'),
          'Shift-Tab':view=>tabMoves?CodeMirror.Pass:view.indentSelection('subtract'),
          Esc:()=>dialog.close()
        }
      });
      if(cursor)cm.on('cursorActivity',view=>{
        const pos=view.getCursor();
        cursor.textContent='Ln '+(pos.line+1)+', Col '+(pos.ch+1);
      });
    }
    cm?.refresh();
    if(cursor)cm?.focus();
  }
  run.onclick=execute;
  reset.onclick=()=>{stop();setValue(original);};
  clear.onclick=()=>{output.textContent='';};
  dialog.addEventListener('close',()=>{
    if(worker)output.textContent='Stopped.';
    stop();
  });
  window.addEventListener('load',()=>{if(dialog.open)mount();});
  return {mount,value,load(code){
    stop();
    original=code;
    setValue(code);
    requestAnimationFrame(mount);
  }};
}
const practice=createWorkspace($('#lesson-dialog'),$('#python'),$('#execute'),$('#output'),$('#reset-code'),$('#clear-output'));
const studio=$('#studio');
const scratch=createWorkspace(studio,$('#scratch'),$('#studio-run'),$('#studio-output'),$('#studio-reset'),$('#studio-clear'),$('#cursor'));
function openStudio(){
  if(!studio.open)studio.showModal();
  requestAnimationFrame(scratch.mount);
}
document.querySelectorAll('[data-studio]').forEach(button=>button.onclick=openStudio);
$('#studio-close').onclick=()=>studio.close();
$('#studio-copy').onclick=async event=>{
  const button=event.currentTarget;
  try{await navigator.clipboard.writeText(scratch.value());button.textContent='Copied';}
  catch{button.textContent='Copy failed';}
  setTimeout(()=>button.textContent='Copy',1600);
};
if(new URLSearchParams(location.search).get('editor')==='1')openStudio();

function setupPractice(lesson){
  practice.load(lesson.starter_code || 'print("Hello, Python!")');
  $('#output').textContent='Output will appear here.';
  $('#quiz').hidden=!lesson.quiz_question;
  $('#question').textContent=lesson.quiz_question || '';
  $('#options').replaceChildren();
  $('#feedback').textContent='';
  for(const choice of lesson.quiz_options || []){
    const button=make('button',choice,'secondary');
    button.type='button';
    button.onclick=()=>{
      const correct=choice===lesson.correct_answer;
      $('#feedback').className=correct?'correct':'';
      $('#feedback').textContent=correct?'Correct!'+(sessionUser?'':' Sign in and answer again to save progress.'):'Try again.';
      if(correct && sessionUser) saveCompletion(true);
    };
    $('#options').append(button);
  }
}
const homeTitle='PyPath — Python backend development';
const lessonURL=id=>'./?lesson='+encodeURIComponent(id);
const routeId=()=>new URLSearchParams(location.search).get('lesson');
const lastKey=()=> 'pypath.last.'+(sessionUser?.id||'guest');
const viewer=$('#lesson-dialog');
function resumeLesson(){
  const last=catalog.find(x=>x.id===localStorage.getItem(lastKey()));
  $('#resume').hidden=!last;
  if(last) $('#resume').href=lessonURL(last.id);
}
function lessonLink(item,label=item.title){
  const link=make('a',label,'inline');
  link.href=lessonURL(item.id);
  link.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    $('#lookup').close();
    history.pushState(null,'',link.href);
    routeLesson();
  };
  return link;
}
function routeLesson(){
  const item=catalog.find(x=>x.kind==='lesson'&&x.id===routeId());
  if(!item){
    if(viewer.open)viewer.close();
    document.title=homeTitle;
    if(routeId())status('#course-status','Lesson unavailable. Try the roadmap or reconnect.',true);
    return;
  }
  openLesson(item);
  viewer.scrollTop=0;
  $('#lesson-title').focus({preventScroll:true});
}
function decorateLesson(item){
  document.title=item.title+' · PyPath';
  localStorage.setItem(lastKey(),item.id);
  resumeLesson();
  const phase=catalog.find(x=>x.id===item.parent_id);
  const home=make('a','Home','inline'),back=make('button',phase?.title||'Roadmap','secondary');
  home.href='./';
  back.onclick=()=>{
    filter='All';$('#find-topic').value='';$('#levels button').click();
    viewer.close();
    const target=[...document.querySelectorAll('.phase')].find(x=>x.dataset.id===item.parent_id);
    if(target){target.open=true;target.querySelector('summary').focus();}
  };
  $('#crumbs').replaceChildren(home,' › ',back,' › ',item.title);
  const list=catalog.filter(x=>x.kind==='lesson'&&x.parent_id===item.parent_id).sort(sorted);
  const i=list.indexOf(item);
  $('#adjacent').replaceChildren();
  if(i>0)$('#adjacent').append(lessonLink(list[i-1],'← '+list[i-1].title));
  if(list[i+1])$('#adjacent').append(lessonLink(list[i+1],list[i+1].title+' →'));
}
viewer.addEventListener('close',()=>{
  if(!viewer.open && routeId()){
    history.replaceState(null,'','./'+(location.hash||'#roadmap'));
    document.title=homeTitle;
  }
});
window.addEventListener('popstate',routeLesson);
const lookup=$('#lookup'), search=$('#lookup-input');
function results(){
  const box=$('#matches'),term=normalize(search.value);
  box.replaceChildren();
  for(const x of [...catalog,...directory]){
    if(!normalize([x.title,x.description,x.body,x.category].join(' ')).includes(term))continue;
    const link=x.kind==='lesson'?lessonLink(x):x.kind==='phase'?make('button',x.title,'secondary'):external(x.title,x.url);
    if(x.kind==='phase')link.onclick=()=>{
      lookup.close();viewer.close();$('#find-topic').value=x.title;$('#levels button').click();location.hash='roadmap';
    };
    box.append(link);
  }
  if(!box.children.length)box.textContent='No matches.';
}
search.oninput=results;
$('#lookup-close').onclick=()=>lookup.close();
$('#search-all').onclick=()=>{results();lookup.showModal();search.focus();search.select();};
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!recoveryDialog.open){
    e.preventDefault();$('#search-all').click();
  }
});
start();

// Observe dynamically generated cards without hiding content when motion is reduced.
if(!reduced.matches && 'IntersectionObserver' in window){
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      entry.target.classList.add('arrive');
      reveal.unobserve(entry.target);
    }
  });
  for(const list of [$('#phases'),$('#resources-list')]){
    const watch=()=>Array.from(list.children).forEach(card=>reveal.observe(card));
    new MutationObserver(watch).observe(list,{childList:true});
    watch();
  }
}
