alter table public.lessons add column if not exists starter_code text, add column if not exists quiz_question text, add column if not exists quiz_options jsonb, add column if not exists correct_answer text;
grant insert(starter_code,quiz_question,quiz_options,correct_answer),update(starter_code,quiz_question,quiz_options,correct_answer) on public.lessons to authenticated;
update public.lessons l set starter_code=coalesce(nullif(l.starter_code,''),s.starter_code),quiz_question=s.quiz_question,quiz_options=s.quiz_options,correct_answer=s.correct_answer from jsonb_to_recordset($seed$[
 {
  "starter_code": "age = 21; print(age + 1)",
  "quiz_question": "What does str(2) + '1' produce?",
  "quiz_options": [
   "The integer 3",
   "The string '21'",
   "The integer 21"
  ],
  "correct_answer": "The string '21'",
  "id": "8323afe2-35c7-569c-9994-c6b6fff3abc1"
 },
 {
  "starter_code": "score = 70; print(score >= 70)",
  "quiz_question": "Which comparison includes 70?",
  "quiz_options": [
   "score > 70",
   "score != 70",
   "score >= 70"
  ],
  "correct_answer": "score >= 70",
  "id": "4c4310d7-3d9b-54fe-93e1-8b11da78c7da"
 },
 {
  "starter_code": "print(list(range(3)))",
  "quiz_question": "What is the last value of range(3)?",
  "quiz_options": [
   "2",
   "3",
   "4"
  ],
  "correct_answer": "2",
  "id": "84cee52a-0588-5b66-8b09-af06e04b90d8"
 },
 {
  "starter_code": "print(len(set([1,1,2])))",
  "quiz_question": "Which collection keeps unique items?",
  "quiz_options": [
   "list",
   "set",
   "tuple"
  ],
  "correct_answer": "set",
  "id": "e9cd38b0-82f8-50ca-aa3f-9ca7eaa5da7d"
 },
 {
  "starter_code": "def double(n): return n * 2;\nprint(double(4))",
  "quiz_question": "What sends a value back to a caller?",
  "quiz_options": [
   "print",
   "import",
   "return"
  ],
  "correct_answer": "return",
  "id": "9e6b6c0e-0273-5b08-bd9a-39c190c9c3f6"
 },
 {
  "starter_code": "try: int('abc')\nexcept ValueError: print('Invalid number')",
  "quiz_question": "Which error does int('abc') raise?",
  "quiz_options": [
   "ValueError",
   "KeyError",
   "IndexError"
  ],
  "correct_answer": "ValueError",
  "id": "986a81f4-f45b-5e7f-ba76-2889a2e9bab6"
 },
 {
  "starter_code": "import math; print(math.sqrt(81))",
  "quiz_question": "Which statement loads a module?",
  "quiz_options": [
   "load math",
   "import math",
   "use math"
  ],
  "correct_answer": "import math",
  "id": "faaa5d13-c2f8-576b-855f-489fe0907ba7"
 },
 {
  "starter_code": "import sys; print(sys.version)",
  "quiz_question": "What does a virtual environment isolate?",
  "quiz_options": [
   "Git history",
   "Database rows",
   "Project dependencies"
  ],
  "correct_answer": "Project dependencies",
  "id": "e327d8dc-a8ae-50bb-9a9a-cdec2b9b25ca"
 },
 {
  "starter_code": "import json; print(json.loads('{\"id\":7}')['id'])",
  "quiz_question": "What parses JSON text?",
  "quiz_options": [
   "json.loads",
   "json.dumps",
   "str"
  ],
  "correct_answer": "json.loads",
  "id": "0cdad0d3-1e7f-5add-8142-9d132379156f"
 },
 {
  "starter_code": "class Book: title = 'Python'\nprint(Book().title)",
  "quiz_question": "What creates a Book instance?",
  "quiz_options": [
   "class Book",
   "Book()",
   "import Book"
  ],
  "correct_answer": "Book()",
  "id": "5d776670-55e8-5edc-a9ea-d444504e765d"
 },
 {
  "starter_code": "print(['edit','stage','commit'])",
  "quiz_question": "What records staged changes locally?",
  "quiz_options": [
   "git push",
   "git fetch",
   "git commit"
  ],
  "correct_answer": "git commit",
  "id": "e72084e4-ad8b-55e4-a020-df7caab70fed"
 },
 {
  "starter_code": "print({'branch':'feature','target':'main'})",
  "quiz_question": "What is a pull request for?",
  "quiz_options": [
   "Reviewing proposed changes",
   "Installing Python",
   "Creating a password"
  ],
  "correct_answer": "Reviewing proposed changes",
  "id": "a22c86d8-2d7a-553b-bea4-fe98a989205f"
 },
 {
  "starter_code": "print({'client':'browser','server':'API'})",
  "quiz_question": "Where should durable records live?",
  "quiz_options": [
   "HTTP headers",
   "Database",
   "Browser console"
  ],
  "correct_answer": "Database",
  "id": "6abf298c-1f45-5637-a0f4-6e4d90fbae7d"
 },
 {
  "starter_code": "from urllib.parse import urlparse; print(urlparse('https://example.com/books').path)",
  "quiz_question": "What resolves a hostname to an IP address?",
  "quiz_options": [
   "JSON",
   "SQL",
   "DNS"
  ],
  "correct_answer": "DNS",
  "id": "47619ac5-267b-58a1-80b6-abd12ef98e3d"
 },
 {
  "starter_code": "print('GET /books HTTP/1.1')",
  "quiz_question": "Which part identifies the requested action?",
  "quiz_options": [
   "HTTP method",
   "Port",
   "Cookie"
  ],
  "correct_answer": "HTTP method",
  "id": "3fb575e0-a9a1-5834-a227-5cdcf8315044"
 },
 {
  "starter_code": "print({'GET':'read','POST':'create'})",
  "quiz_question": "Which method retrieves a resource?",
  "quiz_options": [
   "DELETE",
   "GET",
   "PATCH"
  ],
  "correct_answer": "GET",
  "id": "1fd3f96b-8bc9-5364-b197-c757786fa98d"
 },
 {
  "starter_code": "print({404:'Not found'}.get(404))",
  "quiz_question": "Which status means a missing resource?",
  "quiz_options": [
   "200",
   "201",
   "404"
  ],
  "correct_answer": "404",
  "id": "43871d08-98cd-50d2-af6a-62fc7b7ce15d"
 },
 {
  "starter_code": "print(list(range(10))[3:6])",
  "quiz_question": "Which option limits page size?",
  "quiz_options": [
   "limit",
   "offset",
   "sort"
  ],
  "correct_answer": "limit",
  "id": "4fcb44f2-b6c6-5ea9-b64d-2bcbef45668f"
 },
 {
  "starter_code": "def health(): return {'status':'ready'}\nprint(health())",
  "quiz_question": "Which decorator registers a FastAPI GET route?",
  "quiz_options": [
   "@app.post",
   "@app.get",
   "@app.delete"
  ],
  "correct_answer": "@app.get",
  "id": "2c1a883e-e85d-596c-bf9b-94fdfa852646"
 },
 {
  "starter_code": "print('/books/7?lang=en'.split('?'))",
  "quiz_question": "Which is a query parameter in /books/7?lang=en?",
  "quiz_options": [
   "books",
   "7",
   "lang"
  ],
  "correct_answer": "lang",
  "id": "f0357406-9f02-598e-9c67-ffbcb3e75dfc"
 },
 {
  "starter_code": "print(isinstance(42,int))",
  "quiz_question": "What checks request data against a model?",
  "quiz_options": [
   "Pydantic",
   "Git",
   "Docker"
  ],
  "correct_answer": "Pydantic",
  "id": "6fcb3683-eeec-5064-8b52-ee5f75866e75"
 },
 {
  "starter_code": "print({'id':1,'private':True}['id'])",
  "quiz_question": "What restricts fields returned by FastAPI?",
  "quiz_options": [
   "port",
   "response_model",
   "timeout"
  ],
  "correct_answer": "response_model",
  "id": "6db04b76-83bc-5916-93cd-6a92486a5172"
 },
 {
  "starter_code": "def current_user(): return 'Ada'\nprint(current_user())",
  "quiz_question": "Which helper injects a FastAPI dependency?",
  "quiz_options": [
   "Response",
   "Path",
   "Depends"
  ],
  "correct_answer": "Depends",
  "id": "0eee2d81-85a7-5145-923f-b1cac23c3784"
 },
 {
  "starter_code": "print({'paths':{'/books':{}}})",
  "quiz_question": "Which standard describes HTTP API contracts?",
  "quiz_options": [
   "OpenAPI",
   "CSV",
   "DNS"
  ],
  "correct_answer": "OpenAPI",
  "id": "4cc19d58-5174-564c-a1e2-497ce6970b44"
 },
 {
  "starter_code": "print({1:'Ada',2:'Sam'})",
  "quiz_question": "What uniquely identifies a row?",
  "quiz_options": [
   "Table name",
   "Primary key",
   "Row count"
  ],
  "correct_answer": "Primary key",
  "id": "f3c75401-9ae6-5786-9c2c-519cbe61632e"
 },
 {
  "starter_code": "print([x for x in range(5) if x>2])",
  "quiz_question": "Which SQL clause filters individual rows?",
  "quiz_options": [
   "ORDER BY",
   "LIMIT",
   "WHERE"
  ],
  "correct_answer": "WHERE",
  "id": "42c07023-4a9a-502e-a078-418440a181b8"
 },
 {
  "starter_code": "print(sum([3,4,5]))",
  "quiz_question": "Which SQL function totals values?",
  "quiz_options": [
   "SUM",
   "COUNT",
   "MIN"
  ],
  "correct_answer": "SUM",
  "id": "feaa2f52-925d-5f4a-ab60-0eaf01ea5b55"
 },
 {
  "starter_code": "print(['BEGIN','UPDATE','ROLLBACK'])",
  "quiz_question": "What cancels an uncommitted transaction?",
  "quiz_options": [
   "COMMIT",
   "ROLLBACK",
   "SELECT"
  ],
  "correct_answer": "ROLLBACK",
  "id": "ba81efa6-96de-597e-b39a-b4eaaa228675"
 },
 {
  "starter_code": "print({'a':10,'b':20}.get('b'))",
  "quiz_question": "What can speed up selective lookups?",
  "quiz_options": [
   "A longer timeout",
   "More columns",
   "An index"
  ],
  "correct_answer": "An index",
  "id": "bb18aa7e-805b-57fe-986e-0109ac55c035"
 },
 {
  "starter_code": "print(['add column','backfill','validate'])",
  "quiz_question": "What tracks database schema changes?",
  "quiz_options": [
   "Migrations",
   "Cookies",
   "HTTP logs"
  ],
  "correct_answer": "Migrations",
  "id": "57a583e7-a8f2-58a8-acd7-6f4bd5b5851c"
 },
 {
  "starter_code": "print('edit' in {'read','edit'})",
  "quiz_question": "What checks permission to edit?",
  "quiz_options": [
   "Authentication",
   "Authorization",
   "Serialization"
  ],
  "correct_answer": "Authorization",
  "id": "02727824-b4a6-5652-826d-6139d0886be7"
 },
 {
  "starter_code": "import secrets; print(len(secrets.token_bytes(16)))",
  "quiz_question": "What should a service store for password verification?",
  "quiz_options": [
   "Plain password",
   "Base64 password",
   "Salted password hash"
  ],
  "correct_answer": "Salted password hash",
  "id": "0366d783-60b4-5895-b649-a54f4ed2e1ec"
 },
 {
  "starter_code": "print(90 < 120)",
  "quiz_question": "What should happen to an expired session?",
  "quiz_options": [
   "Require authentication again",
   "Grant admin access",
   "Keep it valid forever"
  ],
  "correct_answer": "Require authentication again",
  "id": "5eec6607-19b2-5af2-a890-6534a77cc56e"
 },
 {
  "starter_code": "assert 2+2==4; print('Passed')",
  "quiz_question": "What checks an expected condition in pytest?",
  "quiz_options": [
   "yield",
   "assert",
   "import"
  ],
  "correct_answer": "assert",
  "id": "4d5e8de6-d62f-5370-a641-747cea440594"
 },
 {
  "starter_code": "print({'status':201,'id':7})",
  "quiz_question": "What does an integration test exercise?",
  "quiz_options": [
   "Only formatting",
   "Only comments",
   "Connected components"
  ],
  "correct_answer": "Connected components",
  "id": "d4982808-77e4-51a6-a28b-8c038763fe0a"
 },
 {
  "starter_code": "def fake_user(): return {'id':1}\nprint(fake_user())",
  "quiz_question": "What provides reusable test setup?",
  "quiz_options": [
   "Fixture",
   "Router",
   "Migration"
  ],
  "correct_answer": "Fixture",
  "id": "7cd228a8-0907-5ace-95fd-0e83cf959c1e"
 },
 {
  "starter_code": "import os; print(os.getenv('APP_MODE','dev'))",
  "quiz_question": "Where should production secrets live?",
  "quiz_options": [
   "Public repository",
   "Secret manager",
   "Client JavaScript"
  ],
  "correct_answer": "Secret manager",
  "id": "7a892314-7125-5da2-98a9-b298a445de7d"
 },
 {
  "starter_code": "print({'image':'python','state':'running'})",
  "quiz_question": "What is a running image instance called?",
  "quiz_options": [
   "Commit",
   "Volume",
   "Container"
  ],
  "correct_answer": "Container",
  "id": "a8ba96d1-ddd5-50ae-8ccb-b566b65bfb00"
 },
 {
  "starter_code": "print(all([True,True,False]))",
  "quiz_question": "What can CI run on each push?",
  "quiz_options": [
   "Automated tests",
   "User login",
   "Manual review meetings"
  ],
  "correct_answer": "Automated tests",
  "id": "52d23ad1-49bd-533c-a6ac-4bf776cb5ca2"
 },
 {
  "starter_code": "print({'port':8000,'health':'ok'})",
  "quiz_question": "What helps a host detect a failing service?",
  "quiz_options": [
   "README title",
   "Health endpoint",
   "Code comments"
  ],
  "correct_answer": "Health endpoint",
  "id": "87e7ff28-deeb-5c3d-b8dd-14884a4c5904"
 },
 {
  "starter_code": "print({'status':500,'duration_ms':42})",
  "quiz_question": "Which metric tracks response time?",
  "quiz_options": [
   "Disk capacity",
   "User count",
   "Latency"
  ],
  "correct_answer": "Latency",
  "id": "8c146f9d-ef83-50cc-8738-6efb5c670447"
 },
 {
  "starter_code": "print(['backup','restore','verify'])",
  "quiz_question": "How do you verify a backup is usable?",
  "quiz_options": [
   "Test a restore",
   "Rename it",
   "Count files only"
  ],
  "correct_answer": "Test a restore",
  "id": "fc4dd03f-de98-50f4-9a4c-77d5f135ea1e"
 },
 {
  "starter_code": "import asyncio\nasync def task(): return 42\nprint(await task())",
  "quiz_question": "What pauses a coroutine until a result is ready?",
  "quiz_options": [
   "import",
   "await",
   "global"
  ],
  "correct_answer": "await",
  "id": "cb082f6a-0d2e-5baf-9879-92997bb7cba1"
 },
 {
  "starter_code": "print(3 in {1,2,3})",
  "quiz_question": "Average set membership complexity?",
  "quiz_options": [
   "O(n squared)",
   "O(n log n)",
   "O(1)"
  ],
  "correct_answer": "O(1)",
  "id": "17dab437-83bc-5907-bbd3-2ad2fc26f55a"
 },
 {
  "starter_code": "cache={'item':2}; cache.pop('item'); print(cache)",
  "quiz_question": "What prevents stale reads after an update?",
  "quiz_options": [
   "Invalidate the cached value",
   "Cache forever",
   "Disable writes"
  ],
  "correct_answer": "Invalidate the cached value",
  "id": "04581f2e-a203-5b79-a396-ce1dda664581"
 },
 {
  "starter_code": "from collections import deque; print(deque([1,2]).popleft())",
  "quiz_question": "What makes retrying a job safe?",
  "quiz_options": [
   "Longer names",
   "Idempotency",
   "More retries alone"
  ],
  "correct_answer": "Idempotency",
  "id": "8ae59014-40e7-5783-9b74-099684ad6538"
 },
 {
  "starter_code": "print([2**i for i in range(4)])",
  "quiz_question": "What spreads retries over increasing intervals?",
  "quiz_options": [
   "Busy waiting",
   "Infinite recursion",
   "Exponential backoff"
  ],
  "correct_answer": "Exponential backoff",
  "id": "5a35eb28-0608-57f6-b9a3-d20528c10d54"
 },
 {
  "starter_code": "print(['client','API','database'])",
  "quiz_question": "What should guide initial capacity planning?",
  "quiz_options": [
   "Expected workload",
   "Logo color",
   "Variable names"
  ],
  "correct_answer": "Expected workload",
  "id": "3b43cc9f-46fd-5614-9428-e67d02a494a3"
 }
]$seed$) as s(id uuid,starter_code text,quiz_question text,quiz_options jsonb,correct_answer text) where l.id=s.id and coalesce(l.quiz_question,'')='';
