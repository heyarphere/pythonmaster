alter table public.lessons add column if not exists easy_explanation text, add column if not exists diagram_mermaid text, add column if not exists youtube_url text, add column if not exists doc_url text;
grant insert(easy_explanation,diagram_mermaid,youtube_url,doc_url),update(easy_explanation,diagram_mermaid,youtube_url,doc_url) on public.lessons to authenticated;
create table if not exists public.resources(id serial primary key, category text not null,title text not null,description text,url text not null);
alter table public.resources enable row level security;
drop policy if exists "Only admin can manage resources" on public.resources;
drop policy if exists "Anyone can read resources" on public.resources;
create policy hub_read on public.resources for select to anon,authenticated using(true);
create policy hub_write on public.resources for all to authenticated using((select pypath_private.is_admin())) with check((select pypath_private.is_admin()));
revoke all on public.resources from public,anon,authenticated;
grant select on public.resources to anon,authenticated;
grant insert,update,delete on public.resources to authenticated;
grant usage on sequence public.resources_id_seq to authenticated;
insert into public.resources(category,title,description,url) select * from jsonb_to_recordset($data$[
 {
  "category": "YouTube",
  "title": "Corey Schafer",
  "description": "Python fundamentals, classes and decorators",
  "url": "https://www.youtube.com/watch?v=FsAPt_9Bf3U"
 },
 {
  "category": "YouTube",
  "title": "ArjanCodes",
  "description": "Refactoring, architecture and type hints",
  "url": "https://www.youtube.com/watch?v=U4sPMwAiXco"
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
  "url": "https://www.youtube.com/watch?v=DLn3jOsNRVE"
 },
 {
  "category": "YouTube",
  "title": "Telusko",
  "description": "Python basics and object-oriented programming",
  "url": "https://www.youtube.com/watch?v=Eaz5e6M8tL4"
 },
 {
  "category": "YouTube",
  "title": "CodeWithHarry",
  "description": "Hindi Python tutorials and practice projects",
  "url": "https://www.youtube.com/watch?v=UrsmFxEIp5k"
 },
 {
  "category": "YouTube",
  "title": "Hussein Nasser",
  "description": "HTTP, proxies, databases and backend engineering",
  "url": "https://www.youtube.com/watch?v=J6G8DdLgdJ4"
 },
 {
  "category": "YouTube",
  "title": "FastAPI talks",
  "description": "Find conference presentations by Sebastian Ramirez",
  "url": "https://www.youtube.com/watch?v=07QqFYILP4w"
 },
 {
  "category": "Docs",
  "title": "Python Docs",
  "description": "Syntax, collections and standard library",
  "url": "https://docs.python.org/3/tutorial/controlflow.html"
 },
 {
  "category": "Docs",
  "title": "FastAPI Docs",
  "description": "Routes, validation, dependency injection and security",
  "url": "https://fastapi.tiangolo.com/tutorial/first-steps/"
 },
 {
  "category": "Docs",
  "title": "Django Docs",
  "description": "Views, models, forms and migrations",
  "url": "https://docs.djangoproject.com/en/stable/intro/tutorial01/"
 },
 {
  "category": "Docs",
  "title": "PostgreSQL Docs",
  "description": "Queries, indexes and transactions",
  "url": "https://www.postgresql.org/docs/current/tutorial-join.html"
 },
 {
  "category": "Docs",
  "title": "Docker Docs",
  "description": "Images, containers and Compose",
  "url": "https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/"
 },
 {
  "category": "Docs",
  "title": "Real Python",
  "description": "Worked tutorials on testing, web apps and Python patterns",
  "url": "https://realpython.com/python-exceptions/"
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
 }
]$data$) as r(category text,title text,description text,url text);
update public.lessons l set title=r.title,position=r.position,level=r.level,project=r.project,body='Practice '||r.title||' through guided examples and a project.' from jsonb_to_recordset($data$[
 {
  "id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "title": "Core Python & Clean Code",
  "position": 1,
  "level": "Beginner",
  "project": "Build a typed expense tracker"
 },
 {
  "id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "title": "Web Fundamentals & HTTP",
  "position": 2,
  "level": "Beginner",
  "project": "Design a book API contract"
 },
 {
  "id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "title": "Python Backend Frameworks",
  "position": 3,
  "level": "Intermediate",
  "project": "Build a validated task API"
 },
 {
  "id": "0f2da001-92f7-5095-beb9-f84769140330",
  "title": "Databases & ORM",
  "position": 4,
  "level": "Intermediate",
  "project": "Store orders and optimize queries"
 },
 {
  "id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "title": "Authentication & Security",
  "position": 5,
  "level": "Intermediate",
  "project": "Protect a private notes API"
 },
 {
  "id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "title": "Async Python & Background Tasks",
  "position": 6,
  "level": "Advanced",
  "project": "Queue report generation"
 },
 {
  "id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "title": "DevOps, Deployment & Cloud",
  "position": 7,
  "level": "Advanced",
  "project": "Deploy a containerized API"
 },
 {
  "id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "title": "Testing & System Design",
  "position": 8,
  "level": "Advanced",
  "project": "Test and monitor a learning platform"
 }
]$data$) as r(id uuid,title text,position int,level text,project text) where l.id=r.id;
update public.lessons l set parent_id=r.parent_id,position=r.position,level=r.level,easy_explanation=r.easy_explanation,diagram_mermaid=r.diagram_mermaid,youtube_url=r.youtube_url,doc_url=r.doc_url from jsonb_to_recordset($data$[
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 1,
  "diagram_mermaid": "flowchart TD\nN0[\"Name tag\"] --> N1[\"Value\"] --> N2[\"Type determines operations\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Variables%20and%20data%20types%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "id": "8323afe2-35c7-569c-9994-c6b6fff3abc1",
  "easy_explanation": "Think of a name tag. value, then type determines operations."
 },
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 2,
  "diagram_mermaid": "flowchart TD\nN0[\"Traffic light\"] --> N1[\"Check condition\"] --> N2[\"Choose branch\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Conditions%20and%20comparisons%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "id": "4c4310d7-3d9b-54fe-93e1-8b11da78c7da",
  "easy_explanation": "Think of a traffic light. check condition, then choose branch."
 },
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 3,
  "diagram_mermaid": "flowchart TD\nN0[\"Assembly line\"] --> N1[\"Process one item\"] --> N2[\"Repeat\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Loops%20and%20iteration%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "id": "84cee52a-0588-5b66-8b09-af06e04b90d8",
  "easy_explanation": "Think of a assembly line. process one item, then repeat."
 },
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 4,
  "diagram_mermaid": "flowchart TD\nN0[\"Filing cabinet\"] --> N1[\"Choose collection\"] --> N2[\"Retrieve item\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Lists%2C%20dictionaries%20and%20sets%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "id": "e9cd38b0-82f8-50ca-aa3f-9ca7eaa5da7d",
  "easy_explanation": "Think of a filing cabinet. choose collection, then retrieve item."
 },
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 5,
  "diagram_mermaid": "flowchart TD\nN0[\"Recipe\"] --> N1[\"Function inputs\"] --> N2[\"Return result\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Functions%20and%20scope%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "id": "9e6b6c0e-0273-5b08-bd9a-39c190c9c3f6",
  "easy_explanation": "Think of a recipe. function inputs, then return result."
 },
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 6,
  "diagram_mermaid": "flowchart TD\nN0[\"Smoke alarm\"] --> N1[\"Catch error\"] --> N2[\"Handle failure\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Errors%20and%20debugging%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "id": "986a81f4-f45b-5e7f-ba76-2889a2e9bab6",
  "easy_explanation": "Think of a smoke alarm. catch error, then handle failure."
 },
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 7,
  "diagram_mermaid": "flowchart TD\nN0[\"Toolbox\"] --> N1[\"Import module\"] --> N2[\"Call helper\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Modules%20and%20packages%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "id": "faaa5d13-c2f8-576b-855f-489fe0907ba7",
  "easy_explanation": "Think of a toolbox. import module, then call helper."
 },
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 8,
  "diagram_mermaid": "flowchart TD\nN0[\"Separate workshop\"] --> N1[\"Create environment\"] --> N2[\"Install packages\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Virtual%20environments%20and%20pip%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "id": "e327d8dc-a8ae-50bb-9a9a-cdec2b9b25ca",
  "easy_explanation": "Think of a separate workshop. create environment, then install packages."
 },
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 9,
  "diagram_mermaid": "flowchart TD\nN0[\"Packing list\"] --> N1[\"Encode JSON\"] --> N2[\"Write file\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Files%20and%20JSON%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "id": "0cdad0d3-1e7f-5add-8142-9d132379156f",
  "easy_explanation": "Think of a packing list. encode json, then write file."
 },
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 10,
  "diagram_mermaid": "flowchart TD\nN0[\"Blueprint\"] --> N1[\"Build instance\"] --> N2[\"Read attributes\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Classes%20and%20type%20hints%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "id": "5d776670-55e8-5edc-a9ea-d444504e765d",
  "easy_explanation": "Think of a blueprint. build instance, then read attributes."
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 1,
  "diagram_mermaid": "flowchart TD\nN0[\"Snapshot\"] --> N1[\"Stage files\"] --> N2[\"Commit history\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Git%20commits%20and%20branches%20Python%20backend%20tutorial",
  "doc_url": "https://docs.github.com/",
  "id": "e72084e4-ad8b-55e4-a020-df7caab70fed",
  "easy_explanation": "Think of a snapshot. stage files, then commit history."
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 2,
  "diagram_mermaid": "flowchart TD\nN0[\"Draft proposal\"] --> N1[\"Open pull request\"] --> N2[\"Review and merge\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=GitHub%20and%20pull%20requests%20Python%20backend%20tutorial",
  "doc_url": "https://docs.github.com/",
  "id": "a22c86d8-2d7a-553b-bea4-fe98a989205f",
  "easy_explanation": "Think of a draft proposal. open pull request, then review and merge."
 },
 {
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "level": "Beginner",
  "position": 1,
  "diagram_mermaid": "flowchart TD\nN0[\"Restaurant guest\"] --> N1[\"Waiter takes order\"] --> N2[\"Kitchen stores orders\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Clients%2C%20servers%20and%20databases%20Python%20backend%20tutorial",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "id": "6abf298c-1f45-5637-a0f4-6e4d90fbae7d",
  "easy_explanation": "Think of a restaurant guest. waiter takes order, then kitchen stores orders."
 },
 {
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "level": "Beginner",
  "position": 2,
  "diagram_mermaid": "flowchart TD\nN0[\"Address book\"] --> N1[\"Resolve hostname\"] --> N2[\"Secure connection\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=URLs%2C%20DNS%20and%20HTTPS%20Python%20backend%20tutorial",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "id": "47619ac5-267b-58a1-80b6-abd12ef98e3d",
  "easy_explanation": "Think of a address book. resolve hostname, then secure connection."
 },
 {
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "level": "Beginner",
  "position": 3,
  "diagram_mermaid": "flowchart TD\nN0[\"Envelope\"] --> N1[\"HTTP headers\"] --> N2[\"Message body\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Anatomy%20of%20an%20HTTP%20request%20Python%20backend%20tutorial",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "id": "3fb575e0-a9a1-5834-a227-5cdcf8315044",
  "easy_explanation": "Think of a envelope. http headers, then message body."
 },
 {
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "level": "Beginner",
  "position": 4,
  "diagram_mermaid": "flowchart TD\nN0[\"Library desk\"] --> N1[\"Choose HTTP method\"] --> N2[\"Update resource\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=REST%20and%20CRUD%20operations%20Python%20backend%20tutorial",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "id": "1fd3f96b-8bc9-5364-b197-c757786fa98d",
  "easy_explanation": "Think of a library desk. choose http method, then update resource."
 },
 {
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "level": "Beginner",
  "position": 5,
  "diagram_mermaid": "flowchart TD\nN0[\"Delivery receipt\"] --> N1[\"Status code\"] --> N2[\"Handle result\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Status%20codes%20and%20errors%20Python%20backend%20tutorial",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "id": "43871d08-98cd-50d2-af6a-62fc7b7ce15d",
  "easy_explanation": "Think of a delivery receipt. status code, then handle result."
 },
 {
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "level": "Beginner",
  "position": 6,
  "diagram_mermaid": "flowchart TD\nN0[\"Book pages\"] --> N1[\"Filter rows\"] --> N2[\"Return one page\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Pagination%20and%20filtering%20Python%20backend%20tutorial",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
  "id": "4fcb44f2-b6c6-5ea9-b64d-2bcbef45668f",
  "easy_explanation": "Think of a book pages. filter rows, then return one page."
 },
 {
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "level": "Intermediate",
  "position": 1,
  "diagram_mermaid": "flowchart TD\nN0[\"Reception desk\"] --> N1[\"Match route\"] --> N2[\"Return JSON\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Your%20first%20FastAPI%20route%20Python%20backend%20tutorial",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/first-steps/",
  "id": "2c1a883e-e85d-596c-bf9b-94fdfa852646",
  "easy_explanation": "Think of a reception desk. match route, then return json."
 },
 {
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "level": "Intermediate",
  "position": 2,
  "diagram_mermaid": "flowchart TD\nN0[\"Street address\"] --> N1[\"Find resource\"] --> N2[\"Apply query options\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Path%20and%20query%20parameters%20Python%20backend%20tutorial",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/first-steps/",
  "id": "f0357406-9f02-598e-9c67-ffbcb3e75dfc",
  "easy_explanation": "Think of a street address. find resource, then apply query options."
 },
 {
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "level": "Intermediate",
  "position": 3,
  "diagram_mermaid": "flowchart TD\nN0[\"Entry form\"] --> N1[\"Validate with Pydantic\"] --> N2[\"Accept or reject\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Request%20models%20and%20validation%20Python%20backend%20tutorial",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/first-steps/",
  "id": "6fcb3683-eeec-5064-8b52-ee5f75866e75",
  "easy_explanation": "Think of a entry form. validate with pydantic, then accept or reject."
 },
 {
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "level": "Intermediate",
  "position": 4,
  "diagram_mermaid": "flowchart TD\nN0[\"Privacy screen\"] --> N1[\"Filter response\"] --> N2[\"Send public fields\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Response%20models%20and%20errors%20Python%20backend%20tutorial",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/first-steps/",
  "id": "6db04b76-83bc-5916-93cd-6a92486a5172",
  "easy_explanation": "Think of a privacy screen. filter response, then send public fields."
 },
 {
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "level": "Intermediate",
  "position": 5,
  "diagram_mermaid": "flowchart TD\nN0[\"Plug socket\"] --> N1[\"Resolve dependency\"] --> N2[\"Call endpoint\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Routers%20and%20dependencies%20Python%20backend%20tutorial",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/first-steps/",
  "id": "0eee2d81-85a7-5145-923f-b1cac23c3784",
  "easy_explanation": "Think of a plug socket. resolve dependency, then call endpoint."
 },
 {
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "level": "Intermediate",
  "position": 6,
  "diagram_mermaid": "flowchart TD\nN0[\"Menu\"] --> N1[\"API schema\"] --> N2[\"Client request\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=OpenAPI%20and%20API%20contracts%20Python%20backend%20tutorial",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/first-steps/",
  "id": "4cc19d58-5174-564c-a1e2-497ce6970b44",
  "easy_explanation": "Think of a menu. api schema, then client request."
 },
 {
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "level": "Intermediate",
  "position": 1,
  "diagram_mermaid": "flowchart TD\nN0[\"Spreadsheet\"] --> N1[\"Unique row key\"] --> N2[\"Related record\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Tables%20and%20keys%20Python%20backend%20tutorial",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "id": "f3c75401-9ae6-5786-9c2c-519cbe61632e",
  "easy_explanation": "Think of a spreadsheet. unique row key, then related record."
 },
 {
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "level": "Intermediate",
  "position": 2,
  "diagram_mermaid": "flowchart TD\nN0[\"Search form\"] --> N1[\"Filter rows\"] --> N2[\"Update matching rows\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=SQL%20queries%20and%20updates%20Python%20backend%20tutorial",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "id": "42c07023-4a9a-502e-a078-418440a181b8",
  "easy_explanation": "Think of a search form. filter rows, then update matching rows."
 },
 {
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "level": "Intermediate",
  "position": 3,
  "diagram_mermaid": "flowchart TD\nN0[\"Matching name tags\"] --> N1[\"Join tables\"] --> N2[\"Group totals\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Joins%20and%20aggregates%20Python%20backend%20tutorial",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "id": "feaa2f52-925d-5f4a-ab60-0eaf01ea5b55",
  "easy_explanation": "Think of a matching name tags. join tables, then group totals."
 },
 {
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "level": "Intermediate",
  "position": 4,
  "diagram_mermaid": "flowchart TD\nN0[\"Bank transfer\"] --> N1[\"Apply both changes\"] --> N2[\"Commit or roll back\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Transactions%20Python%20backend%20tutorial",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "id": "ba81efa6-96de-597e-b39a-b4eaaa228675",
  "easy_explanation": "Think of a bank transfer. apply both changes, then commit or roll back."
 },
 {
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "level": "Intermediate",
  "position": 5,
  "diagram_mermaid": "flowchart TD\nN0[\"Book index\"] --> N1[\"Find matching keys\"] --> N2[\"Read rows\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Indexes%20and%20query%20plans%20Python%20backend%20tutorial",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "id": "bb18aa7e-805b-57fe-986e-0109ac55c035",
  "easy_explanation": "Think of a book index. find matching keys, then read rows."
 },
 {
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "level": "Intermediate",
  "position": 6,
  "diagram_mermaid": "flowchart TD\nN0[\"Translator\"] --> N1[\"Map objects\"] --> N2[\"Store records\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=SQLAlchemy%20and%20migrations%20Python%20backend%20tutorial",
  "doc_url": "https://docs.sqlalchemy.org/",
  "id": "57a583e7-a8f2-58a8-acd7-6f4bd5b5851c",
  "easy_explanation": "Think of a translator. map objects, then store records."
 },
 {
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "level": "Intermediate",
  "position": 1,
  "diagram_mermaid": "flowchart TD\nN0[\"ID check\"] --> N1[\"Verify identity\"] --> N2[\"Check permissions\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Identity%20and%20permissions%20Python%20backend%20tutorial",
  "doc_url": "https://cheatsheetseries.owasp.org/",
  "id": "02727824-b4a6-5652-826d-6139d0886be7",
  "easy_explanation": "Think of a id check. verify identity, then check permissions."
 },
 {
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "level": "Intermediate",
  "position": 2,
  "diagram_mermaid": "flowchart TD\nN0[\"Lock\"] --> N1[\"Verify password hash\"] --> N2[\"Allow sign in\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Password%20verification%20Python%20backend%20tutorial",
  "doc_url": "https://cheatsheetseries.owasp.org/",
  "id": "0366d783-60b4-5895-b649-a54f4ed2e1ec",
  "easy_explanation": "Think of a lock. verify password hash, then allow sign in."
 },
 {
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "level": "Intermediate",
  "position": 3,
  "diagram_mermaid": "flowchart TD\nN0[\"Wristband\"] --> N1[\"Validate session\"] --> N2[\"Check expiry\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Sessions%20and%20tokens%20Python%20backend%20tutorial",
  "doc_url": "https://cheatsheetseries.owasp.org/",
  "id": "5eec6607-19b2-5af2-a890-6534a77cc56e",
  "easy_explanation": "Think of a wristband. validate session, then check expiry."
 },
 {
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "level": "Advanced",
  "position": 1,
  "diagram_mermaid": "flowchart TD\nN0[\"Scale\"] --> N1[\"Compare expected result\"] --> N2[\"Pass or fail\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Unit%20tests%20with%20pytest%20Python%20backend%20tutorial",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "id": "4d5e8de6-d62f-5370-a641-747cea440594",
  "easy_explanation": "Think of a scale. compare expected result, then pass or fail."
 },
 {
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "level": "Advanced",
  "position": 2,
  "diagram_mermaid": "flowchart TD\nN0[\"Dress rehearsal\"] --> N1[\"Send test request\"] --> N2[\"Verify database\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=API%20integration%20tests%20Python%20backend%20tutorial",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "id": "d4982808-77e4-51a6-a28b-8c038763fe0a",
  "easy_explanation": "Think of a dress rehearsal. send test request, then verify database."
 },
 {
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "level": "Advanced",
  "position": 3,
  "diagram_mermaid": "flowchart TD\nN0[\"Test kitchen\"] --> N1[\"Set up fixture\"] --> N2[\"Clean up\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Fixtures%20and%20dependency%20overrides%20Python%20backend%20tutorial",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "id": "7cd228a8-0907-5ace-95fd-0e83cf959c1e",
  "easy_explanation": "Think of a test kitchen. set up fixture, then clean up."
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 3,
  "diagram_mermaid": "flowchart TD\nN0[\"Locked cabinet\"] --> N1[\"Read configuration\"] --> N2[\"Start app\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Configuration%20and%20secrets%20Python%20backend%20tutorial",
  "doc_url": "https://docs.docker.com/get-started/",
  "id": "7a892314-7125-5da2-98a9-b298a445de7d",
  "easy_explanation": "Think of a locked cabinet. read configuration, then start app."
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 4,
  "diagram_mermaid": "flowchart TD\nN0[\"Recipe card\"] --> N1[\"Build image\"] --> N2[\"Run container\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Containers%20and%20images%20Python%20backend%20tutorial",
  "doc_url": "https://docs.docker.com/get-started/",
  "id": "a8ba96d1-ddd5-50ae-8ccb-b566b65bfb00",
  "easy_explanation": "Think of a recipe card. build image, then run container."
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 5,
  "diagram_mermaid": "flowchart TD\nN0[\"Safety checklist\"] --> N1[\"Run checks\"] --> N2[\"Approve build\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Continuous%20integration%20Python%20backend%20tutorial",
  "doc_url": "https://docs.docker.com/get-started/",
  "id": "52d23ad1-49bd-533c-a6ac-4bf776cb5ca2",
  "easy_explanation": "Think of a safety checklist. run checks, then approve build."
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 6,
  "diagram_mermaid": "flowchart TD\nN0[\"Storefront\"] --> N1[\"Start service\"] --> N2[\"Accept traffic\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Hosting%20an%20API%20Python%20backend%20tutorial",
  "doc_url": "https://docs.docker.com/get-started/",
  "id": "87e7ff28-deeb-5c3d-b8dd-14884a4c5904",
  "easy_explanation": "Think of a storefront. start service, then accept traffic."
 },
 {
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "level": "Advanced",
  "position": 4,
  "diagram_mermaid": "flowchart TD\nN0[\"Dashboard gauge\"] --> N1[\"Collect metrics\"] --> N2[\"Alert operator\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Logs%20and%20monitoring%20Python%20backend%20tutorial",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "id": "8c146f9d-ef83-50cc-8738-6efb5c670447",
  "easy_explanation": "Think of a dashboard gauge. collect metrics, then alert operator."
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 7,
  "diagram_mermaid": "flowchart TD\nN0[\"Spare copy\"] --> N1[\"Restore backup\"] --> N2[\"Verify records\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Backups%20and%20rollback%20Python%20backend%20tutorial",
  "doc_url": "https://docs.docker.com/get-started/",
  "id": "fc4dd03f-de98-50f4-9a4c-77d5f135ea1e",
  "easy_explanation": "Think of a spare copy. restore backup, then verify records."
 },
 {
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "level": "Advanced",
  "position": 1,
  "diagram_mermaid": "flowchart TD\nN0[\"Restaurant waiter\"] --> N1[\"Await task\"] --> N2[\"Resume work\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Async%20Python%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/library/asyncio.html",
  "id": "cb082f6a-0d2e-5baf-9879-92997bb7cba1",
  "easy_explanation": "Think of a restaurant waiter. await task, then resume work."
 },
 {
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "level": "Advanced",
  "position": 5,
  "diagram_mermaid": "flowchart TD\nN0[\"Phone book\"] --> N1[\"Choose lookup strategy\"] --> N2[\"Measure work\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Complexity%20and%20data%20structures%20Python%20backend%20tutorial",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "id": "17dab437-83bc-5907-bbd3-2ad2fc26f55a",
  "easy_explanation": "Think of a phone book. choose lookup strategy, then measure work."
 },
 {
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "level": "Intermediate",
  "position": 7,
  "diagram_mermaid": "flowchart TD\nN0[\"Nearby shelf\"] --> N1[\"Check stored result\"] --> N2[\"Refresh stale copy\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Caching%20and%20invalidation%20Python%20backend%20tutorial",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "id": "04581f2e-a203-5b79-a396-ce1dda664581",
  "easy_explanation": "Think of a nearby shelf. check stored result, then refresh stale copy."
 },
 {
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "level": "Advanced",
  "position": 2,
  "diagram_mermaid": "flowchart TD\nN0[\"Ticket counter\"] --> N1[\"Queue work\"] --> N2[\"Worker processes job\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Queues%20and%20background%20jobs%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/library/asyncio.html",
  "id": "8ae59014-40e7-5783-9b74-099684ad6538",
  "easy_explanation": "Think of a ticket counter. queue work, then worker processes job."
 },
 {
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "level": "Advanced",
  "position": 6,
  "diagram_mermaid": "flowchart TD\nN0[\"Extra lanes\"] --> N1[\"Distribute requests\"] --> N2[\"Recover failures\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Reliability%20and%20scaling%20Python%20backend%20tutorial",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "id": "5a35eb28-0608-57f6-b9a3-d20528c10d54",
  "easy_explanation": "Think of a extra lanes. distribute requests, then recover failures."
 },
 {
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "level": "Advanced",
  "position": 7,
  "diagram_mermaid": "flowchart TD\nN0[\"City map\"] --> N1[\"Estimate traffic\"] --> N2[\"Choose components\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=System%20design%20walkthrough%20Python%20backend%20tutorial",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "id": "3b43cc9f-46fd-5614-9428-e67d02a494a3",
  "easy_explanation": "Think of a city map. estimate traffic, then choose components."
 }
]$data$) as r(id uuid,parent_id uuid,position int,level text,easy_explanation text,diagram_mermaid text,youtube_url text,doc_url text) where l.id=r.id;
insert into public.lessons(kind,parent_id,position,level,title,body,starter_code,quiz_question,quiz_options,correct_answer,diagram_mermaid,youtube_url,doc_url)
select 'lesson',r.* from jsonb_to_recordset($data$[
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 11,
  "diagram_mermaid": "flowchart TD\nN0[\"Call\"] --> N1[\"Log visit\"] --> N2[\"Run function\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Decorators%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "title": "Decorators",
  "body": "A decorator wraps a function like a receptionist logging each visit. The wrapper runs extra steps before or after calling the original function.",
  "starter_code": "def logged(fn):\n    def wrapper():\n        print('Called')\n        return fn()\n    return wrapper\n\n@logged\ndef greet():\n    print('Hi')\n\ngreet()",
  "quiz_question": "What does a decorator wrap here?",
  "quiz_options": [
   "A function",
   "A table",
   "A server"
  ],
  "correct_answer": "A function"
 },
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 12,
  "diagram_mermaid": "flowchart TD\nN0[\"Request item\"] --> N1[\"Resume generator\"] --> N2[\"Yield value\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Generators%20and%20yield%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "title": "Generators and yield",
  "body": "A generator hands you one ticket at a time. Each yield pauses the function until you ask for the next item, saving memory for large streams.",
  "starter_code": "def tickets():\n    for n in range(3):\n        yield n\n\nfor ticket in tickets():\n    print(ticket)",
  "quiz_question": "What pauses a generator?",
  "quiz_options": [
   "return",
   "yield",
   "break"
  ],
  "correct_answer": "yield"
 },
 {
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "level": "Beginner",
  "position": 13,
  "diagram_mermaid": "flowchart TD\nN0[\"Price and quantity\"] --> N1[\"Named function\"] --> N2[\"Total\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Clean%20code%20and%20type%20hints%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/tutorial/",
  "title": "Clean code and type hints",
  "body": "A clear name is like a label on a jar. Type hints tell readers what goes in and what comes out. Python needs separate checks to enforce those types.",
  "starter_code": "def total(price: int, count: int) -> int:\n    return price * count\n\nprint(total(25, 3))",
  "quiz_question": "Which hint describes the return value?",
  "quiz_options": [
   "count",
   "price",
   "-> int"
  ],
  "correct_answer": "-> int"
 },
 {
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "level": "Beginner",
  "position": 7,
  "diagram_mermaid": "flowchart TD\nN0[\"Choose fields\"] --> N1[\"Resolve data\"] --> N2[\"Selected fields\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=REST%20vs%20GraphQL%20Python%20backend%20tutorial",
  "doc_url": "https://graphql.org/learn/",
  "title": "REST vs GraphQL",
  "body": "A REST endpoint offers a set menu. GraphQL lets a caller choose fields like ordering individual dishes. This example models field selection with a dictionary.",
  "starter_code": "book = {'id': 1, 'title': 'Python'}\nfields = ['title']\nprint({k: book[k] for k in fields})",
  "quiz_question": "Which lets clients specify fields in a query?",
  "quiz_options": [
   "GraphQL",
   "DNS",
   "TLS"
  ],
  "correct_answer": "GraphQL"
 },
 {
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "level": "Beginner",
  "position": 8,
  "diagram_mermaid": "flowchart TD\nN0[\"Browser origin\"] --> N1[\"Server headers\"] --> N2[\"Browser checks access\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=CORS%20and%20origins%20Python%20backend%20tutorial",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS",
  "title": "CORS and origins",
  "body": "A browser checks a guest list before sharing a cross-origin response with JavaScript. CORS headers describe the origins allowed to read it. The server still needs authentication.",
  "starter_code": "allowed = {'https://learn.example'}\norigin = 'https://learn.example'\nprint(origin in allowed)",
  "quiz_question": "Who enforces CORS on browser scripts?",
  "quiz_options": [
   "Database",
   "Browser",
   "DNS resolver"
  ],
  "correct_answer": "Browser"
 },
 {
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "level": "Intermediate",
  "position": 7,
  "diagram_mermaid": "flowchart TD\nN0[\"URL\"] --> N1[\"View\"] --> N2[\"Response\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Django%20views%20and%20URLs%20Python%20backend%20tutorial",
  "doc_url": "https://docs.djangoproject.com/en/stable/intro/tutorial01/",
  "title": "Django views and URLs",
  "body": "Django is a furnished apartment with routing, models and admin tools. A URL pattern sends a request to a view. Model that dispatch with a dictionary.",
  "starter_code": "def home():\n    return 'Welcome'\n\nroutes = {'/': home}\nprint(routes['/']())",
  "quiz_question": "What handles the matched request?",
  "quiz_options": [
   "Migration",
   "Index",
   "View"
  ],
  "correct_answer": "View"
 },
 {
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "level": "Intermediate",
  "position": 8,
  "diagram_mermaid": "flowchart TD\nN0[\"Path\"] --> N1[\"Route lookup\"] --> N2[\"Handler\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Flask%20routing%20Python%20backend%20tutorial",
  "doc_url": "https://flask.palletsprojects.com/",
  "title": "Flask routing",
  "body": "Flask is a small toolkit. A route decorator records which function answers each path. Here is a tiny version of that registration step.",
  "starter_code": "routes = {}\ndef route(path):\n    def register(fn):\n        routes[path] = fn\n        return fn\n    return register\n\n@route('/hello')\ndef hello(): return 'Hi'\n\nprint(routes['/hello']())",
  "quiz_question": "What maps a URL to a function?",
  "quiz_options": [
   "Route",
   "Table",
   "Queue"
  ],
  "correct_answer": "Route"
 },
 {
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "level": "Intermediate",
  "position": 9,
  "diagram_mermaid": "flowchart TD\nN0[\"Request\"] --> N1[\"Middleware\"] --> N2[\"Handler\"] --> N3[\"Response headers\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Middleware%20Python%20backend%20tutorial",
  "doc_url": "https://fastapi.tiangolo.com/tutorial/first-steps/",
  "title": "Middleware",
  "body": "Middleware works like a checkpoint around a handler. It can record time before the request and attach headers after the response.",
  "starter_code": "def middleware(handler):\n    result = handler()\n    result['trace'] = 'demo'\n    return result\n\nprint(middleware(lambda: {'status': 200}))",
  "quiz_question": "What can wrap multiple routes?",
  "quiz_options": [
   "Migration",
   "Middleware",
   "Cache key"
  ],
  "correct_answer": "Middleware"
 },
 {
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "level": "Intermediate",
  "position": 8,
  "diagram_mermaid": "flowchart TD\nN0[\"SQL query\"] --> N1[\"Relational engine\"] --> N2[\"Matching rows\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=PostgreSQL%20and%20MySQL%20Python%20backend%20tutorial",
  "doc_url": "https://www.postgresql.org/docs/current/tutorial.html",
  "title": "PostgreSQL and MySQL",
  "body": "Both databases store related records like linked spreadsheets. They share core SQL and differ in features and dialects. Use Python to model filtering rows before trying SELECT on a server.",
  "starter_code": "rows = [(1,'Ana'), (2,'Jo')]\nprint([name for key,name in rows if key == 2])",
  "quiz_question": "What language queries both systems?",
  "quiz_options": [
   "HTML",
   "CSS",
   "SQL"
  ],
  "correct_answer": "SQL"
 },
 {
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "level": "Intermediate",
  "position": 9,
  "diagram_mermaid": "flowchart TD\nN0[\"Old rows\"] --> N1[\"Upgrade schema\"] --> N2[\"Backfilled rows\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Alembic%20schema%20migrations%20Python%20backend%20tutorial",
  "doc_url": "https://alembic.sqlalchemy.org/en/latest/",
  "title": "Alembic schema migrations",
  "body": "A migration is a numbered renovation plan. Alembic applies ordered changes to a SQLAlchemy schema. Here we model adding a column to existing rows with a default.",
  "starter_code": "rows = [{'id': 1}]\nfor row in rows:\n    row.setdefault('active', True)\nprint(rows)",
  "quiz_question": "What changes a schema over time?",
  "quiz_options": [
   "Migration",
   "Request header",
   "Socket"
  ],
  "correct_answer": "Migration"
 },
 {
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "level": "Intermediate",
  "position": 10,
  "diagram_mermaid": "flowchart TD\nN0[\"Key\"] --> N1[\"Check cache\"] --> N2[\"Fetch on miss\"] --> N3[\"Cache result\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Redis%20caching%20Python%20backend%20tutorial",
  "doc_url": "https://redis.io/docs/latest/",
  "title": "Redis caching",
  "body": "Think of Redis as a nearby shelf for popular results. Look up a key first. On a miss, read the database and store a temporary copy. This dictionary models the lookup.",
  "starter_code": "cache = {}\nfor key in ['book','book']:\n    if key not in cache:\n        print('Database read')\n        cache[key] = 42\n    print(cache[key])",
  "quiz_question": "What happens on a cache miss?",
  "quiz_options": [
   "Delete the source",
   "Read the source",
   "Skip all checks"
  ],
  "correct_answer": "Read the source"
 },
 {
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "level": "Intermediate",
  "position": 4,
  "diagram_mermaid": "flowchart TD\nN0[\"Token\"] --> N1[\"Verify signature\"] --> N2[\"Check claims\"] --> N3[\"Authorize\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=JWT%20claims%20and%20expiry%20Python%20backend%20tutorial",
  "doc_url": "https://jwt.io/introduction",
  "title": "JWT claims and expiry",
  "body": "A signed JWT is like a ticket with a seal and an expiry time. Verify signature, issuer, audience and expiry with a trusted library. This example checks only the time on already verified claims.",
  "starter_code": "claims = {'exp': 120}\nfor now in [90, 130]:\n    print(now < claims['exp'])",
  "quiz_question": "Which claim records expiry?",
  "quiz_options": [
   "sub",
   "aud",
   "exp"
  ],
  "correct_answer": "exp"
 },
 {
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "level": "Intermediate",
  "position": 5,
  "diagram_mermaid": "flowchart TD\nN0[\"Consent\"] --> N1[\"Access token\"] --> N2[\"Scope check\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=OAuth2%20scopes%20Python%20backend%20tutorial",
  "doc_url": "https://oauth.net/2/",
  "title": "OAuth2 scopes",
  "body": "OAuth2 lets you grant limited access like lending a valet key. A user approves scopes and a client gets a token. The API must check the granted scope for each action.",
  "starter_code": "scopes = {'books:read'}\nprint('books:write' in scopes)",
  "quiz_question": "What limits delegated actions?",
  "quiz_options": [
   "Scopes",
   "CSS",
   "Port"
  ],
  "correct_answer": "Scopes"
 },
 {
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "level": "Intermediate",
  "position": 6,
  "diagram_mermaid": "flowchart TD\nN0[\"Password and salt\"] --> N1[\"Bcrypt\"] --> N2[\"Stored hash\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Bcrypt%20password%20hashing%20Python%20backend%20tutorial",
  "doc_url": "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html",
  "title": "Bcrypt password hashing",
  "body": "Bcrypt makes checking guesses deliberately expensive. A random salt makes identical passwords produce different stored hashes. A real service uses a library to hash and verify. Inspect salt uniqueness here.",
  "starter_code": "import secrets\nsalts = [secrets.token_hex(16) for _ in range(2)]\nprint(salts[0] != salts[1])",
  "quiz_question": "Why use a random salt?",
  "quiz_options": [
   "Recover plaintext",
   "Distinguish equal passwords",
   "Shorten passwords"
  ],
  "correct_answer": "Distinguish equal passwords"
 },
 {
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "level": "Intermediate",
  "position": 7,
  "diagram_mermaid": "flowchart TD\nN0[\"Client\"] --> N1[\"Count requests\"] --> N2[\"Allow or return 429\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Rate%20limiting%20Python%20backend%20tutorial",
  "doc_url": "https://cheatsheetseries.owasp.org/",
  "title": "Rate limiting",
  "body": "A rate limit is a ticket quota per time window. Count requests per client and return 429 when the quota runs out. Production instances need a shared counter.",
  "starter_code": "for count in range(1,5):\n    print(200 if count <= 3 else 429)",
  "quiz_question": "Which status means too many requests?",
  "quiz_options": [
   "200",
   "301",
   "429"
  ],
  "correct_answer": "429"
 },
 {
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "level": "Intermediate",
  "position": 8,
  "diagram_mermaid": "flowchart TD\nN0[\"Input\"] --> N1[\"Bind SQL parameters\"] --> N2[\"Encode output\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=SQL%20injection%20and%20XSS%20prevention%20Python%20backend%20tutorial",
  "doc_url": "https://cheatsheetseries.owasp.org/",
  "title": "SQL injection and XSS prevention",
  "body": "Keep data in its own lane. Pass SQL parameters separately and render plain text with textContent. Use context-specific escaping for HTML output. The example shows HTML text escaping.",
  "starter_code": "from html import escape\nprint(escape('Tea & <coffee>'))",
  "quiz_question": "How should SQL values be supplied?",
  "quiz_options": [
   "Bound parameters",
   "String concatenation",
   "HTML formatting"
  ],
  "correct_answer": "Bound parameters"
 },
 {
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "level": "Advanced",
  "position": 3,
  "diagram_mermaid": "flowchart TD\nN0[\"Start tasks\"] --> N1[\"Await IO\"] --> N2[\"Resume tasks\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Asyncio%20event%20loop%20Python%20backend%20tutorial",
  "doc_url": "https://docs.python.org/3/library/asyncio.html",
  "title": "Asyncio event loop",
  "body": "The event loop is a waiter serving another table while food cooks. Await lets other tasks run during a wait. Compare the order of messages below.",
  "starter_code": "import asyncio\nasync def job(n):\n    print('start', n)\n    await asyncio.sleep(0.1)\n    print('end', n)\n\nawait asyncio.gather(job(1), job(2))",
  "quiz_question": "What coordinates ready coroutines?",
  "quiz_options": [
   "Disk index",
   "Event loop",
   "Cookie"
  ],
  "correct_answer": "Event loop"
 },
 {
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "level": "Advanced",
  "position": 4,
  "diagram_mermaid": "flowchart TD\nN0[\"API\"] --> N1[\"RabbitMQ\"] --> N2[\"Celery worker\"] --> N3[\"Result\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Celery%20and%20RabbitMQ%20Python%20backend%20tutorial",
  "doc_url": "https://docs.celeryq.dev/en/stable/",
  "title": "Celery and RabbitMQ",
  "body": "An API hands a work ticket to RabbitMQ. A Celery worker picks it up and processes it later. This local queue models how a web request can finish before the job.",
  "starter_code": "from collections import deque\nqueue = deque(['report'])\nprint('Accepted')\nprint('Worker received', queue.popleft())",
  "quiz_question": "Which is the message broker here?",
  "quiz_options": [
   "Celery worker",
   "Browser",
   "RabbitMQ"
  ],
  "correct_answer": "RabbitMQ"
 },
 {
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "level": "Advanced",
  "position": 5,
  "diagram_mermaid": "flowchart TD\nN0[\"Handshake\"] --> N1[\"Open connection\"] --> N2[\"Exchange messages\"] --> N3[\"Close\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=WebSockets%20Python%20backend%20tutorial",
  "doc_url": "https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API",
  "title": "WebSockets",
  "body": "A WebSocket is like an open phone call. Both ends can send messages over one connection. Model a chat stream by processing multiple messages in sequence.",
  "starter_code": "for message in ['hello','ready','bye']:\n    print('Received:', message)",
  "quiz_question": "What stays open between messages?",
  "quiz_options": [
   "Connection",
   "Transaction",
   "File"
  ],
  "correct_answer": "Connection"
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 8,
  "diagram_mermaid": "flowchart TD\nN0[\"Working directory\"] --> N1[\"Resolve path\"] --> N2[\"File\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Linux%20basics%20Python%20backend%20tutorial",
  "doc_url": "https://linuxjourney.com/",
  "title": "Linux basics",
  "body": "A filesystem is a filing cabinet. Paths identify files, permissions control access and processes run programs. Explore the browser runtime filesystem here.",
  "starter_code": "from pathlib import Path\nprint(Path.cwd())\nprint(Path('app.py').absolute())",
  "quiz_question": "What identifies a file location?",
  "quiz_options": [
   "Token",
   "Path",
   "Port"
  ],
  "correct_answer": "Path"
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 9,
  "diagram_mermaid": "flowchart TD\nN0[\"Compose\"] --> N1[\"API container\"] --> N2[\"Database container\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Docker%20Compose%20Python%20backend%20tutorial",
  "doc_url": "https://docs.docker.com/get-started/",
  "title": "Docker Compose",
  "body": "Compose is a cast list for an application. It defines services, networks and volumes. Services reach one another by service name. Model the connection below.",
  "starter_code": "services = {'api': 'db', 'db': 'postgres'}\nprint(services['api'])",
  "quiz_question": "What defines a multi-container application?",
  "quiz_options": [
   "JWT",
   "SQL index",
   "Compose file"
  ],
  "correct_answer": "Compose file"
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 10,
  "diagram_mermaid": "flowchart TD\nN0[\"Browser\"] --> N1[\"Nginx\"] --> N2[\"App server\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Nginx%20reverse%20proxy%20Python%20backend%20tutorial",
  "doc_url": "https://nginx.org/en/docs/",
  "title": "Nginx reverse proxy",
  "body": "Nginx is a front desk. It receives public HTTP traffic and forwards requests to internal app servers. Here a URL prefix chooses an upstream.",
  "starter_code": "path = '/api/books'\nprint('backend' if path.startswith('/api/') else 'static')",
  "quiz_question": "What forwards requests to an upstream?",
  "quiz_options": [
   "Reverse proxy",
   "Database key",
   "Generator"
  ],
  "correct_answer": "Reverse proxy"
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 11,
  "diagram_mermaid": "flowchart TD\nN0[\"Push\"] --> N1[\"Tests\"] --> N2[\"Build\"] --> N3[\"Deploy\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=GitHub%20Actions%20CI%2FCD%20Python%20backend%20tutorial",
  "doc_url": "https://docs.github.com/",
  "title": "GitHub Actions CI/CD",
  "body": "A workflow is an automated checklist triggered by changes. Run tests before building and releasing. This model blocks deployment after a failed check.",
  "starter_code": "checks = [True, False]\nprint('Deploy' if all(checks) else 'Blocked')",
  "quiz_question": "What should block a release?",
  "quiz_options": [
   "Passing tests",
   "Failed required test",
   "New README"
  ],
  "correct_answer": "Failed required test"
 },
 {
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "level": "Advanced",
  "position": 12,
  "diagram_mermaid": "flowchart TD\nN0[\"Repository\"] --> N1[\"Build\"] --> N2[\"Start service\"] --> N3[\"Health check\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=AWS%20and%20Render%20deployment%20Python%20backend%20tutorial",
  "doc_url": "https://render.com/docs/",
  "title": "AWS and Render deployment",
  "body": "Deployment is moving your service into a managed building. Render web services and AWS hosting options need a build, runtime configuration and health checks. Model choosing a port.",
  "starter_code": "import os\nport = int(os.getenv('PORT','8000'))\nprint('Listening on', port)",
  "quiz_question": "Where should runtime configuration come from?",
  "quiz_options": [
   "Public source secrets",
   "HTML",
   "Environment"
  ],
  "correct_answer": "Environment"
 },
 {
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "level": "Advanced",
  "position": 8,
  "diagram_mermaid": "flowchart TD\nN0[\"Requests\"] --> N1[\"Load balancer\"] --> N2[\"Healthy instance\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Load%20balancing%20Python%20backend%20tutorial",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "title": "Load balancing",
  "body": "A dispatcher sends jobs to available workers. Round robin rotates through servers. Real load balancers also check server health.",
  "starter_code": "servers = ['A','B']\nfor i in range(5):\n    print(servers[i % len(servers)])",
  "quiz_question": "What distributes traffic?",
  "quiz_options": [
   "Load balancer",
   "SQL column",
   "Password hash"
  ],
  "correct_answer": "Load balancer"
 },
 {
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "level": "Advanced",
  "position": 9,
  "diagram_mermaid": "flowchart TD\nN0[\"Order service\"] --> N1[\"Inventory check\"] --> N2[\"Order result\"]",
  "youtube_url": "https://www.youtube.com/results?search_query=Monolith%20vs%20microservices%20Python%20backend%20tutorial",
  "doc_url": "https://docs.pytest.org/en/stable/",
  "title": "Monolith vs microservices",
  "body": "A monolith ships together like one shop. Microservices deploy independently like specialist stores. Network calls add latency and failure cases. Model a local service boundary first.",
  "starter_code": "def in_stock(item): return item == 'book'\ndef order(item): return 'OK' if in_stock(item) else 'Wait'\nprint(order('book'))",
  "quiz_question": "What can microservices do independently?",
  "quiz_options": [
   "Avoid all latency",
   "Deploy",
   "Eliminate failures"
  ],
  "correct_answer": "Deploy"
 }
]$data$) as r(parent_id uuid,position int,level text,title text,body text,starter_code text,quiz_question text,quiz_options jsonb,correct_answer text,diagram_mermaid text,youtube_url text,doc_url text);
