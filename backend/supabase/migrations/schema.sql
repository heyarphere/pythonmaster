-- Apply once, as the project owner, in Supabase SQL Editor. All schema and seed
-- changes run in one transaction. A conflicting existing table stops the migration.
begin;

-- Preserve the empty starter objects. Stop if a concurrent student has added data.
create schema pypath_private;
revoke all on schema pypath_private from public,anon,authenticated;
grant usage on schema pypath_private to authenticated;

do $adopt$
begin
  if to_regclass('public.lessons') is not null then
    if not exists(select from information_schema.columns where table_schema='public'
      and table_name='lessons' and column_name='phase_number') or to_regprocedure('public.handle_new_user()') is null then
      raise exception 'Unexpected existing curriculum schema; no changes applied';
    end if;
    lock table public.profiles, public.lessons, public.user_progress in access exclusive mode;
    if exists(select from public.profiles) or exists(select from public.lessons) or exists(select from public.user_progress) then
      raise exception 'Existing records require a data migration; no changes applied';
    end if;
    if not exists(select from pg_trigger where tgrelid='auth.users'::regclass and tgname='on_auth_user_created'
      and tgfoid=to_regprocedure('public.handle_new_user()')) then
      raise exception 'Unexpected existing signup trigger; no changes applied';
    end if;
    create schema pypath_starter_archive;
    revoke all on schema pypath_starter_archive from public,anon,authenticated;
    alter table public.user_progress set schema pypath_starter_archive;
    alter table public.lessons set schema pypath_starter_archive;
    alter table public.profiles set schema pypath_starter_archive;
    alter function public.handle_new_user() set schema pypath_private;
    alter function pypath_private.handle_new_user() rename to sync_profile;
    revoke all on all tables in schema pypath_starter_archive from public,anon,authenticated;
    revoke all on all functions in schema pypath_starter_archive from public,anon,authenticated;
  end if;
end $adopt$;



create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  last_login timestamptz
);

-- A phase is a root row. A lesson must point to a phase, never to another lesson.
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('phase', 'lesson')),
  parent_id uuid,
  parent_kind text generated always as (case when parent_id is not null then 'phase'::text end) stored,
  title text not null check (length(trim(title)) between 1 and 180),
  level text not null default 'Beginner' check (level in ('Beginner','Intermediate','Advanced')),
  position integer not null default 1 check (position between 1 and 1000000),
  body text not null default '' check (length(body) <= 50000),
  code_sample text not null default '' check (length(code_sample) <= 50000),
  practice text not null default '' check (length(practice) <= 20000),
  project text not null default '' check (length(project) <= 500),
  version integer not null default 1,
  unique (id,kind),
  check ((kind = 'phase') = (parent_id is null)),
  foreign key (parent_id,parent_kind) references public.lessons(id,kind) on delete cascade
);
create index lessons_parent_order on public.lessons(parent_id,position,id);
create table public.user_progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lesson_id uuid not null,
  lesson_kind text generated always as ('lesson'::text) stored,
  completed_at timestamptz not null default now(),
  primary key (user_id,lesson_id),
  foreign key (lesson_id,lesson_kind) references public.lessons(id,kind) on delete cascade
);
create index progress_lesson on public.user_progress(lesson_id);
create index profiles_login on public.profiles(last_login desc nulls last,id);

create function pypath_private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u where u.id = (select auth.uid())
    and u.email_confirmed_at is not null and lower(u.email) = 'adityarajpathak08@gmail.com')
$$;
revoke all on function pypath_private.is_admin() from public, anon;
grant execute on function pypath_private.is_admin() to authenticated;
-- The API exposes only this invoker wrapper for the current caller.
create function public.pypath_is_admin() returns boolean language sql stable
security invoker set search_path='' as $$select pypath_private.is_admin()$$;
revoke all on function public.pypath_is_admin() from public, anon;
grant execute on function public.pypath_is_admin() to authenticated;

-- Supabase Auth owns identity, email and login timestamps. Browsers get no
-- write access to profiles, including their own email or last-login value.
create or replace function pypath_private.sync_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,email,full_name,last_login)
  values (new.id,coalesce(new.email,''),left(coalesce(new.raw_user_meta_data->>'full_name',''),160),new.last_sign_in_at)
  on conflict (id) do update set email=excluded.email, full_name=excluded.full_name, last_login=excluded.last_login;
  return new;
end $$;
revoke all on function pypath_private.sync_profile() from public, anon, authenticated;
-- The starter insert trigger follows its function by OID. Add only the events
-- it does not cover, so each authentication event writes the profile once.
do $triggers$
begin
  if exists(select from pg_trigger where tgrelid='auth.users'::regclass
    and tgname='on_auth_user_created' and tgfoid='pypath_private.sync_profile()'::regprocedure) then
    create trigger pypath_profile_after_auth after update of email,raw_user_meta_data,last_sign_in_at
    on auth.users for each row execute function pypath_private.sync_profile();
  else
    create trigger pypath_profile_after_auth after insert or update of email,raw_user_meta_data,last_sign_in_at
    on auth.users for each row execute function pypath_private.sync_profile();
  end if;
end $triggers$;
insert into public.profiles(id,email,full_name,last_login)
select id,coalesce(email,''),left(coalesce(raw_user_meta_data->>'full_name',''),160),last_sign_in_at from auth.users;

create function pypath_private.bump_version() returns trigger
language plpgsql set search_path = '' as $$
begin new.version := old.version + 1; return new; end $$;
create trigger pypath_lesson_revision before update on public.lessons
for each row execute function pypath_private.bump_version();

alter table public.profiles enable row level security;
alter table public.lessons enable row level security;
alter table public.user_progress enable row level security;
revoke all on public.profiles,public.lessons,public.user_progress from public,anon,authenticated;
grant select on public.profiles to authenticated;
grant select on public.lessons to anon,authenticated;
grant insert(kind,parent_id,title,level,position,body,code_sample,practice,project),
      update(parent_id,title,level,position,body,code_sample,practice,project), delete on public.lessons to authenticated;
grant select,delete on public.user_progress to authenticated;
grant insert(user_id,lesson_id) on public.user_progress to authenticated;
create policy profiles_read on public.profiles for select to authenticated
using (id=(select auth.uid()) or (select pypath_private.is_admin()));
create policy curriculum_read on public.lessons for select to anon,authenticated using(true);
create policy curriculum_insert on public.lessons for insert to authenticated with check ((select pypath_private.is_admin()));
create policy curriculum_update on public.lessons for update to authenticated
using ((select pypath_private.is_admin())) with check ((select pypath_private.is_admin()));
create policy curriculum_delete on public.lessons for delete to authenticated using ((select pypath_private.is_admin()));
create policy progress_read on public.user_progress for select to authenticated using(user_id=(select auth.uid()));
create policy progress_mark on public.user_progress for insert to authenticated with check(user_id=(select auth.uid()));
create policy progress_unmark on public.user_progress for delete to authenticated using(user_id=(select auth.uid()));

-- Initial curriculum, copied from PyPath's existing 8 phases and 48 lessons.

insert into public.lessons(id,kind,parent_id,title,level,position,body,project,code_sample,practice)
select id,kind,parent_id,title,level,position,body,project,code_sample,practice
from jsonb_to_recordset($pypath$[
 {
  "id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "kind": "phase",
  "parent_id": null,
  "title": "Python Foundations",
  "level": "Beginner",
  "position": 1,
  "body": "Write small programs and explain each step from input to output.",
  "project": "Study time calculator",
  "code_sample": "",
  "practice": ""
 },
 {
  "id": "8323afe2-35c7-569c-9994-c6b6fff3abc1",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "title": "Variables and data types",
  "level": "Beginner",
  "position": 1,
  "body": "A name refers to a value. Its type determines what operations mean. Adding integers performs arithmetic, while adding strings joins text. Even if someone types digits, input() returns a string.",
  "code_sample": "age = '21'\nprint(age + '1')       # 211\nprint(int(age) + 1)    # 22",
  "practice": "Install Python 3 if needed. Save the example as first.py and run python first.py in a terminal. Replace '21' with input('Age? '). What would happen with 'twenty'?",
  "project": ""
 },
 {
  "id": "4c4310d7-3d9b-54fe-93e1-8b11da78c7da",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "title": "Conditions and comparisons",
  "level": "Beginner",
  "position": 2,
  "body": "A comparison produces True or False. An if chain chooses the first matching branch, so check a more specific condition before a general one.",
  "code_sample": "score = 80\nif score >= 80:\n    print('Great')\nelif score >= 50:\n    print('Pass')\nelse:\n    print('Try again')",
  "practice": "Predict the result for 49, 50 and 80. Swap the first two conditions and explain the change.",
  "project": ""
 },
 {
  "id": "84cee52a-0588-5b66-8b09-af06e04b90d8",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "title": "Loops and iteration",
  "level": "Beginner",
  "position": 3,
  "body": "A for loop takes one item at a time. An accumulator holds the answer so far. A while loop needs a condition that will eventually become false.",
  "code_sample": "total = 0\nfor price in [40, 60, 20]:\n    total += price\nprint(total)  # 120",
  "practice": "Trace total on paper. Change the loop so it skips prices under 30.",
  "project": ""
 },
 {
  "id": "e9cd38b0-82f8-50ca-aa3f-9ca7eaa5da7d",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "title": "Lists, dictionaries and sets",
  "level": "Beginner",
  "position": 4,
  "body": "A list records order, a dictionary connects keys to values and a set stores unique items. Choose the structure that makes your most common operation simple.",
  "code_sample": "tags = ['api', 'sql', 'api']\ncounts = {}\nfor tag in tags:\n    counts[tag] = counts.get(tag, 0) + 1\nprint(counts)",
  "practice": "How many unique tags are there? Add another tag and print the most frequent one.",
  "project": ""
 },
 {
  "id": "9e6b6c0e-0273-5b08-bd9a-39c190c9c3f6",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "title": "Functions and scope",
  "level": "Beginner",
  "position": 5,
  "body": "A function gives a name to reusable work. Parameters bind inputs locally. Returning a result lets another part of the program use it, while printing only displays it.",
  "code_sample": "def minutes(hours):\n    return hours * 60\n\nweekly = minutes(2) * 5\nprint(weekly)",
  "practice": "Rewrite minutes to accept hours and extra minutes. Test zero hours and 25 extra minutes.",
  "project": ""
 },
 {
  "id": "986a81f4-f45b-5e7f-ba76-2889a2e9bab6",
  "kind": "lesson",
  "parent_id": "cdc71643-4a29-5a63-ac97-95283338bc1d",
  "title": "Errors and debugging",
  "level": "Beginner",
  "position": 6,
  "body": "An exception interrupts normal control flow. Read the last line of the traceback for the type and message, then trace it back to your code. Catch the specific failure you can handle.",
  "code_sample": "try:\n    minutes = int('oops')\nexcept ValueError:\n    print('Enter a whole number')",
  "practice": "Ask for a positive integer until the input is valid. Test a blank input, zero and 12.",
  "project": ""
 },
 {
  "id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "kind": "phase",
  "parent_id": null,
  "title": "Python Tools & Git",
  "level": "Beginner",
  "position": 2,
  "body": "Organize code, manage dependencies and work with GitHub.",
  "project": "Expense tracker CLI",
  "code_sample": "",
  "practice": ""
 },
 {
  "id": "faaa5d13-c2f8-576b-855f-489fe0907ba7",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "title": "Modules and packages",
  "level": "Beginner",
  "position": 1,
  "body": "A module is an importable unit of Python. Keeping calculations separate from input and output makes it easier to test them or reuse them in a web app.",
  "code_sample": "# units.py\ndef seconds(m):\n    return 60 * m\n\n# main.py\nfrom units import seconds\nprint(seconds(3))",
  "practice": "Save the two files. Run main.py, then import seconds from another script.",
  "project": ""
 },
 {
  "id": "e327d8dc-a8ae-50bb-9a9a-cdec2b9b25ca",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "title": "Virtual environments and pip",
  "level": "Beginner",
  "position": 2,
  "body": "Each project can have its own interpreter environment and installed packages. Using python -m pip ties the installer to the interpreter you selected.",
  "code_sample": "python -m venv .venv\n# Windows PowerShell\n.\\.venv\\Scripts\\Activate.ps1\n# macOS or Linux instead: source .venv/bin/activate\npython -m pip install pytest",
  "practice": "Print sys.executable before and after activation. Save your dependencies and ignore .venv in Git.",
  "project": ""
 },
 {
  "id": "0cdad0d3-1e7f-5add-8142-9d132379156f",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "title": "Files and JSON",
  "level": "Beginner",
  "position": 3,
  "body": "A JSON document stores structured data as text. Loads parses a string and dumps produces one. A with block closes a file even if reading fails.",
  "code_sample": "import json\nfrom pathlib import Path\np = Path('log.json')\np.write_text(json.dumps({'minutes': 15}))\nprint(json.loads(p.read_text())['minutes'])",
  "practice": "Save a list of sessions. Reload it and handle the case where the file is missing.",
  "project": ""
 },
 {
  "id": "5d776670-55e8-5edc-a9ea-d444504e765d",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "title": "Classes and type hints",
  "level": "Beginner",
  "position": 4,
  "body": "An instance bundles state and behavior. A dataclass creates an initializer from declared fields. Type hints describe intent but Python does not generally enforce them at runtime.",
  "code_sample": "from dataclasses import dataclass\n\n@dataclass\nclass Session:\n    minutes: int\n    def hours(self) -> float:\n        return self.minutes / 60",
  "practice": "Create two sessions. Change the first and verify the second is independent.",
  "project": ""
 },
 {
  "id": "e72084e4-ad8b-55e4-a020-df7caab70fed",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "title": "Git commits and branches",
  "level": "Beginner",
  "position": 5,
  "body": "Git records snapshots. Staging selects changes for the next commit, while a branch gives a movable name to a line of work.",
  "code_sample": "git init\ngit status\ngit add main.py units.py\ngit commit -m \"Convert study minutes to seconds\"\ngit switch -c add-tests",
  "practice": "In a new practice folder, commit the files from the modules lesson. Add a test in the branch and inspect git diff.",
  "project": ""
 },
 {
  "id": "a22c86d8-2d7a-553b-bea4-fe98a989205f",
  "kind": "lesson",
  "parent_id": "0c533e14-83c3-5604-aa35-c34f09124afb",
  "title": "GitHub and pull requests",
  "level": "Beginner",
  "position": 6,
  "body": "A remote hosts a copy of your repository. A pull request lets others compare a branch to a target branch, discuss changes and run checks before a merge.",
  "code_sample": "git remote -v\ngit push -u origin add-tests",
  "practice": "Follow GitHub Hello World to create a repository. Add a README on a branch, open a pull request and review the diff.",
  "project": ""
 },
 {
  "id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "kind": "phase",
  "parent_id": null,
  "title": "Backend & HTTP",
  "level": "Beginner",
  "position": 3,
  "body": "Trace a request through the server and design a predictable API.",
  "project": "Reading list API design",
  "code_sample": "",
  "practice": ""
 },
 {
  "id": "6abf298c-1f45-5637-a0f4-6e4d90fbae7d",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "title": "Clients, servers and databases",
  "level": "Beginner",
  "position": 1,
  "body": "A client asks for something. A server runs the rules and returns a response. A database keeps durable records. For a task list, the server checks who can read the tasks before querying them.",
  "code_sample": "Browser  →  GET /tasks  →  Server\nServer   →  SELECT ...  →  Database\nBrowser  ←  200 + JSON  ←  Server",
  "practice": "Draw the round trip for saving a note. Where would you enforce a title length limit?",
  "project": ""
 },
 {
  "id": "47619ac5-267b-58a1-80b6-abd12ef98e3d",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "title": "URLs, DNS and HTTPS",
  "level": "Beginner",
  "position": 2,
  "body": "A URL names a resource. DNS resolves a host to network addresses. With HTTPS the client sets up an encrypted connection and checks the server identity before sending HTTP data.",
  "code_sample": "https://example.org/tasks?done=true\nHost: example.org\nPath: /tasks\nQuery: done=true",
  "practice": "Split a URL from your browser into scheme, host, path and query.",
  "project": ""
 },
 {
  "id": "3fb575e0-a9a1-5834-a227-5cdcf8315044",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "title": "Anatomy of an HTTP request",
  "level": "Beginner",
  "position": 3,
  "body": "A request includes a method, a target and headers. Some requests include a body. The status code describes the outcome and the response body carries the representation.",
  "code_sample": "GET /tasks/4 HTTP/1.1\nHost: example.org\nAccept: application/json\n\nHTTP/1.1 200 OK\nContent-Type: application/json\n\n{\"id\": 4, \"done\": false}",
  "practice": "Use the Network panel on a page you own. Identify one request method, status and content type.",
  "project": ""
 },
 {
  "id": "1fd3f96b-8bc9-5364-b197-c757786fa98d",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "title": "REST and CRUD operations",
  "level": "Beginner",
  "position": 4,
  "body": "An API is a contract between programs. REST-style HTTP APIs use resource URLs and method semantics. CRUD means create, read, update and delete.",
  "code_sample": "POST   /tasks     Create\nGET    /tasks/7   Read\nPATCH  /tasks/7   Update selected fields\nDELETE /tasks/7   Delete",
  "practice": "Design URLs for a book collection. Explain what repeating a create request might do.",
  "project": ""
 },
 {
  "id": "43871d08-98cd-50d2-af6a-62fc7b7ce15d",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "title": "Status codes and errors",
  "level": "Beginner",
  "position": 5,
  "body": "2xx codes indicate success. A 4xx response points to a request issue. A 5xx response means a server-side failure. A useful error includes a stable code and an actionable message.",
  "code_sample": "201 Created     New task stored\n404 Not Found   Unknown task ID\n409 Conflict    Duplicate unique field\n500             Unexpected server failure",
  "practice": "Choose a response for an empty collection and compare it to a missing record.",
  "project": ""
 },
 {
  "id": "4fcb44f2-b6c6-5ea9-b64d-2bcbef45668f",
  "kind": "lesson",
  "parent_id": "be9aa93f-badd-52e3-88e7-0c54807f37b5",
  "title": "Pagination and filtering",
  "level": "Beginner",
  "position": 6,
  "body": "Filters select a subset. Pagination divides it into pages. A stable ordering with a unique tie breaker helps prevent ambiguous page boundaries.",
  "code_sample": "GET /tasks?done=false&limit=10&offset=20\nORDER BY created_at, id LIMIT 10 OFFSET 20",
  "practice": "Describe what happens if someone inserts a row before page two while you are reading page one.",
  "project": ""
 },
 {
  "id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "kind": "phase",
  "parent_id": null,
  "title": "FastAPI Development",
  "level": "Intermediate",
  "position": 4,
  "body": "Build a web API with typed inputs and documented responses.",
  "project": "Task manager API",
  "code_sample": "",
  "practice": ""
 },
 {
  "id": "2c1a883e-e85d-596c-bf9b-94fdfa852646",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "title": "Your first FastAPI route",
  "level": "Intermediate",
  "position": 1,
  "body": "A decorator registers a function for a method and path. The server calls that function for matching requests. FastAPI turns the returned dictionary into a JSON response.",
  "code_sample": "# python -m pip install \"fastapi[standard]\"\n# main.py\nfrom fastapi import FastAPI\napp = FastAPI()\n\n@app.get('/health')\ndef health():\n    return {'ok': True}",
  "practice": "Run fastapi dev main.py. Visit /health and /docs on the local address it prints.",
  "project": ""
 },
 {
  "id": "f0357406-9f02-598e-9c67-ffbcb3e75dfc",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "title": "Path and query parameters",
  "level": "Intermediate",
  "position": 2,
  "body": "A parameter named in the path selects a resource. Other simple parameters can supply query options. A type declaration lets FastAPI parse and validate input.",
  "code_sample": "@app.get('/books/{book_id}')\ndef book(book_id: int, short: bool = False):\n    return {'id': book_id, 'short': short}",
  "practice": "Call /books/4?short=true and /books/abc. Compare the responses.",
  "project": ""
 },
 {
  "id": "6fcb3683-eeec-5064-8b52-ee5f75866e75",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "title": "Request models and validation",
  "level": "Intermediate",
  "position": 3,
  "body": "A Pydantic model defines the expected body shape. Validation creates typed Python values before the route runs. Length or range constraints reject implausible inputs.",
  "code_sample": "from pydantic import BaseModel, Field\nclass Task(BaseModel):\n    title: str = Field(min_length=1, max_length=100)\n\n@app.post('/tasks', status_code=201)\ndef create(task: Task):\n    return task",
  "practice": "Try an empty title in the interactive docs. Read the validation error location.",
  "project": ""
 },
 {
  "id": "6db04b76-83bc-5916-93cd-6a92486a5172",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "title": "Response models and errors",
  "level": "Intermediate",
  "position": 4,
  "body": "A response model limits the fields returned by a route. Raising HTTPException stops the normal path and sends a specific HTTP error.",
  "code_sample": "from fastapi import HTTPException\n@app.get('/tasks/{task_id}', response_model=Task)\ndef read(task_id: int):\n    if task_id != 1:\n        raise HTTPException(404, 'Task not found')\n    return {'title': 'Read', 'internal': 5}",
  "practice": "Try two IDs. Explain why the internal value is absent from the success response.",
  "project": ""
 },
 {
  "id": "0eee2d81-85a7-5145-923f-b1cac23c3784",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "title": "Routers and dependencies",
  "level": "Intermediate",
  "position": 5,
  "body": "An APIRouter groups endpoints. Depends asks FastAPI to supply a value, so shared logic such as reading pagination options can be tested separately.",
  "code_sample": "from fastapi import APIRouter, Depends\nrouter = APIRouter(prefix='/items')\ndef page(limit: int = 10):\n    return limit\n@router.get('/')\ndef items(n: int = Depends(page)):\n    return {'limit': n}\napp.include_router(router)",
  "practice": "Add a second endpoint using the same dependency. Limit the maximum page size.",
  "project": ""
 },
 {
  "id": "4cc19d58-5174-564c-a1e2-497ce6970b44",
  "kind": "lesson",
  "parent_id": "4e00f326-2e2f-5a47-b061-8174dac07a71",
  "title": "OpenAPI and API contracts",
  "level": "Intermediate",
  "position": 6,
  "body": "OpenAPI describes paths, inputs and responses in machine-readable form. FastAPI derives the schema from your declarations. Clients can use it to discover your API.",
  "code_sample": "GET /openapi.json\nGET /docs\nGET /redoc",
  "practice": "Compare the generated schema to your reading list design. Find one constraint that needs clearer documentation.",
  "project": ""
 },
 {
  "id": "0f2da001-92f7-5095-beb9-f84769140330",
  "kind": "phase",
  "parent_id": null,
  "title": "SQL & Databases",
  "level": "Intermediate",
  "position": 5,
  "body": "Design relational data and query it from a Python service.",
  "project": "PostgreSQL reading list",
  "code_sample": "",
  "practice": ""
 },
 {
  "id": "f3c75401-9ae6-5786-9c2c-519cbe61632e",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "title": "Tables and keys",
  "level": "Intermediate",
  "position": 1,
  "body": "Each row represents one record. A primary key identifies it uniquely. Foreign keys prevent references to records that do not exist.",
  "code_sample": "CREATE TABLE users (id SERIAL PRIMARY KEY, name TEXT NOT NULL);\nCREATE TABLE tasks (\n id SERIAL PRIMARY KEY,\n owner_id INTEGER REFERENCES users(id),\n title TEXT NOT NULL\n);",
  "practice": "Insert a user and one task. Predict the result of a task with a missing owner ID.",
  "project": ""
 },
 {
  "id": "42c07023-4a9a-502e-a078-418440a181b8",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "title": "SQL queries and updates",
  "level": "Intermediate",
  "position": 2,
  "body": "WHERE narrows the rows affected by a statement. Preview the matching rows with SELECT before changing them. Bind external values as parameters in application code.",
  "code_sample": "SELECT id, title FROM tasks WHERE owner_id = 1;\nUPDATE tasks SET title = 'Study' WHERE id = 2;",
  "practice": "In your practice database, fetch tasks alphabetically and rename just one.",
  "project": ""
 },
 {
  "id": "feaa2f52-925d-5f4a-ab60-0eaf01ea5b55",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "title": "Joins and aggregates",
  "level": "Intermediate",
  "position": 3,
  "body": "A join pairs related rows. A left join keeps unmatched rows on the left. COUNT(column) ignores NULL, so a user without tasks can have a count of zero.",
  "code_sample": "SELECT u.id, COUNT(t.id)\nFROM users u LEFT JOIN tasks t ON u.id = t.owner_id\nGROUP BY u.id;",
  "practice": "Replace LEFT JOIN with JOIN. Which users disappeared and why?",
  "project": ""
 },
 {
  "id": "ba81efa6-96de-597e-b39a-b4eaaa228675",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "title": "Transactions",
  "level": "Intermediate",
  "position": 4,
  "body": "A transaction groups related writes into a single unit. A commit makes the changes permanent. A rollback discards the pending changes.",
  "code_sample": "BEGIN;\nUPDATE tasks SET owner_id = 2 WHERE id = 7;\nROLLBACK;",
  "practice": "Run this against sample records. Check the owner before and after rollback.",
  "project": ""
 },
 {
  "id": "bb18aa7e-805b-57fe-986e-0109ac55c035",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "title": "Indexes and query plans",
  "level": "Intermediate",
  "position": 5,
  "body": "An index helps locate rows without scanning the entire table. Maintaining it consumes space and slows writes. A database may still prefer a scan for a small table.",
  "code_sample": "CREATE INDEX tasks_owner_idx ON tasks(owner_id);\nEXPLAIN SELECT * FROM tasks WHERE owner_id = 2;",
  "practice": "Compare plans before and after building an index with more sample rows.",
  "project": ""
 },
 {
  "id": "57a583e7-a8f2-58a8-acd7-6f4bd5b5851c",
  "kind": "lesson",
  "parent_id": "0f2da001-92f7-5095-beb9-f84769140330",
  "title": "SQLAlchemy and migrations",
  "level": "Intermediate",
  "position": 6,
  "body": "An ORM maps Python objects to rows. A session tracks changes within a unit of work. A migration records a reproducible schema change so different environments stay aligned.",
  "code_sample": "from sqlalchemy import select\nfrom sqlalchemy.orm import Session\n# With a configured engine and mapped Task class\nwith Session(engine) as session:\n    rows = session.scalars(select(Task)).all()",
  "practice": "Map the task table using the SQLAlchemy tutorial. Plan a migration that adds a completed flag to existing rows.",
  "project": ""
 },
 {
  "id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "kind": "phase",
  "parent_id": null,
  "title": "Authentication & Testing",
  "level": "Intermediate",
  "position": 6,
  "body": "Protect user data and test both successful and rejected requests.",
  "project": "Private notes API",
  "code_sample": "",
  "practice": ""
 },
 {
  "id": "02727824-b4a6-5652-826d-6139d0886be7",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "title": "Identity and permissions",
  "level": "Intermediate",
  "position": 1,
  "body": "Authentication establishes who is calling. Authorization checks whether that identity may act on a particular record. Always check ownership on the server.",
  "code_sample": "# Scope the query to the current user\nselect(Task).where(Task.owner_id == current_user.id)",
  "practice": "Explain why hiding an edit button cannot protect another user’s task.",
  "project": ""
 },
 {
  "id": "0366d783-60b4-5895-b649-a54f4ed2e1ec",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "title": "Password verification",
  "level": "Intermediate",
  "position": 2,
  "body": "Registration stores a password hash using a password hashing library. During sign-in, verification checks the supplied password against the stored hash. A unique salt helps identical passwords produce different stored values.",
  "code_sample": "# With pwdlib and its Argon2 dependency installed\nfrom pwdlib import PasswordHash\nhasher = PasswordHash.recommended()\nencoded = hasher.hash('sample only')\nprint(hasher.verify('sample only', encoded))",
  "practice": "Use sample text only. Hash it twice and compare the results. Verify both hashes.",
  "project": ""
 },
 {
  "id": "5eec6607-19b2-5af2-a890-6534a77cc56e",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "title": "Sessions and tokens",
  "level": "Intermediate",
  "position": 3,
  "body": "A session ID refers to server-side state. A signed token carries claims. A valid signature protects integrity, while expiry limits lifetime. Signed JWT payloads can be read, so leave private data out.",
  "code_sample": "Example claims\nsub = user identifier\nexp = expiry time\naud = intended recipient",
  "practice": "Describe how a user signs out. Compare deleting a server session with revoking a token.",
  "project": ""
 },
 {
  "id": "4d5e8de6-d62f-5370-a641-747cea440594",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "title": "Unit tests with pytest",
  "level": "Intermediate",
  "position": 4,
  "body": "A unit test isolates one behavior. Arrange the input, act by calling the function and assert the result. Boundary values often expose errors that normal examples miss.",
  "code_sample": "def seconds(m):\n    return m * 60\n\ndef test_zero_minutes():\n    assert seconds(0) == 0",
  "practice": "Save as test_time.py, run python -m pytest and add a second test.",
  "project": ""
 },
 {
  "id": "d4982808-77e4-51a6-a28b-8c038763fe0a",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "title": "API integration tests",
  "level": "Intermediate",
  "position": 5,
  "body": "An integration test checks how routing, validation and persistence work together. TestClient sends simulated requests. Isolate test records from production data.",
  "code_sample": "from fastapi.testclient import TestClient\nfrom main import app\nclient = TestClient(app)\n\ndef test_health():\n    assert client.get('/health').json() == {'ok': True}",
  "practice": "Add tests for an invalid body and a missing resource. Check both the status and response body.",
  "project": ""
 },
 {
  "id": "7cd228a8-0907-5ace-95fd-0e83cf959c1e",
  "kind": "lesson",
  "parent_id": "7c7d9f83-8ed4-514b-95f6-ba989a5032a0",
  "title": "Fixtures and dependency overrides",
  "level": "Intermediate",
  "position": 6,
  "body": "A fixture supplies reusable test setup and cleanup. FastAPI dependency overrides let you supply a controlled dependency for a test and restore normal behavior afterwards.",
  "code_sample": "app.dependency_overrides[get_db] = get_test_db\ntry:\n    response = client.get('/tasks')\nfinally:\n    app.dependency_overrides.clear()",
  "practice": "Prepare two sample accounts and verify that one cannot edit the other’s resources.",
  "project": ""
 },
 {
  "id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "kind": "phase",
  "parent_id": null,
  "title": "Deployment & DevOps",
  "level": "Advanced",
  "position": 7,
  "body": "Ship a tested API and keep it running reliably.",
  "project": "Deployed portfolio API",
  "code_sample": "",
  "practice": ""
 },
 {
  "id": "7a892314-7125-5da2-98a9-b298a445de7d",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "title": "Configuration and secrets",
  "level": "Advanced",
  "position": 1,
  "body": "Configuration changes between environments. Read private settings at runtime and keep real credentials out of source control. Fail at startup when a required setting is missing.",
  "code_sample": "import os\ndatabase_url = os.environ['DATABASE_URL']",
  "practice": "Write an example environment file with placeholder names only. Ignore your local .env in Git.",
  "project": ""
 },
 {
  "id": "a8ba96d1-ddd5-50ae-8ccb-b566b65bfb00",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "title": "Containers and images",
  "level": "Advanced",
  "position": 2,
  "body": "A Dockerfile describes a reusable image. A container is an instance of that image. Put durable application records in a database or volume so replacing the container preserves them.",
  "code_sample": "FROM python:3.13-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY main.py .\nCMD [\"fastapi\", \"run\", \"main.py\", \"--port\", \"8000\"]",
  "practice": "Add fastapi[standard] to requirements.txt. Build your image with docker build -t study-api . and map the port when running it.",
  "project": ""
 },
 {
  "id": "52d23ad1-49bd-533c-a6ac-4bf776cb5ca2",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "title": "Continuous integration",
  "level": "Advanced",
  "position": 3,
  "body": "CI runs checks on a clean machine for each change. This exposes missing dependencies and failing tests before the change is merged.",
  "code_sample": "# Example steps after checkout and Python setup\n- run: python -m pip install -r requirements.txt\n- run: python -m pytest",
  "practice": "Use the GitHub Actions guide to add a workflow for pull requests. Confirm a deliberately failing test blocks the check.",
  "project": ""
 },
 {
  "id": "87e7ff28-deeb-5c3d-b8dd-14884a4c5904",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "title": "Hosting an API",
  "level": "Advanced",
  "position": 4,
  "body": "The host needs dependencies, a start command and a port. Listen on the address the host expects. Set runtime configuration in the host settings.",
  "code_sample": "uvicorn main:app --host 0.0.0.0 --port $PORT",
  "practice": "Follow the deployment guide. Verify /health over HTTPS and test one real API request.",
  "project": ""
 },
 {
  "id": "8c146f9d-ef83-50cc-8738-6efb5c670447",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "title": "Logs and monitoring",
  "level": "Advanced",
  "position": 5,
  "body": "Logs describe individual events. Metrics aggregate patterns like error rate and latency. A request ID connects related log lines without logging private content.",
  "code_sample": "request_id=42 route=/tasks status=200 duration_ms=28",
  "practice": "Measure one route and record the method, status and elapsed time. Leave passwords and tokens out.",
  "project": ""
 },
 {
  "id": "fc4dd03f-de98-50f4-9a4c-77d5f135ea1e",
  "kind": "lesson",
  "parent_id": "35b6bb21-0dce-5c24-966d-6d4e2c604e83",
  "title": "Backups and rollback",
  "level": "Advanced",
  "position": 6,
  "body": "A previous code release must still understand the database schema after a rollback. Add compatible fields first, move readers and writers, then retire obsolete fields later.",
  "code_sample": "1. Add a nullable field\n2. Deploy compatible code\n3. Fill missing values\n4. Verify before removing old fields",
  "practice": "Write a release checklist. Practise restoring a sample database into a separate test database.",
  "project": ""
 },
 {
  "id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "kind": "phase",
  "parent_id": null,
  "title": "Advanced Backend & System Design",
  "level": "Advanced",
  "position": 8,
  "body": "Reason about trade-offs, performance and a production-style capstone.",
  "project": "Capstone • Learning platform",
  "code_sample": "",
  "practice": ""
 },
 {
  "id": "cb082f6a-0d2e-5baf-9879-92997bb7cba1",
  "kind": "lesson",
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "title": "Async Python",
  "level": "Advanced",
  "position": 1,
  "body": "An async function can yield control at an await point. Other tasks can then progress during I/O. Blocking calls inside it can still stall the event loop.",
  "code_sample": "import asyncio\nasync def demo():\n    await asyncio.gather(asyncio.sleep(1), asyncio.sleep(1))\nasyncio.run(demo())",
  "practice": "Measure elapsed time for concurrent and sequential waits. Why would this work differently with CPU-heavy loops?",
  "project": ""
 },
 {
  "id": "17dab437-83bc-5907-bbd3-2ad2fc26f55a",
  "kind": "lesson",
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "title": "Complexity and data structures",
  "level": "Advanced",
  "position": 2,
  "body": "Big O describes how work grows with input size. A nested scan over two long lists can grow quadratically. Building a set once can turn repeated membership checks into average constant-time lookups.",
  "code_sample": "allowed = set(user_ids)\nvisible = [task for task in tasks if task.owner_id in allowed]",
  "practice": "Compare the set approach with checking a list. Explain the trade-off in memory.",
  "project": ""
 },
 {
  "id": "04581f2e-a203-5b79-a396-ce1dda664581",
  "kind": "lesson",
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "title": "Caching and invalidation",
  "level": "Advanced",
  "position": 3,
  "body": "A cache reuses expensive results. Cache keys must include all factors that affect a result, including user scope. Expiry bounds staleness, while invalidation can remove outdated values after a write.",
  "code_sample": "Key: user:42:tasks:page:1\nOn miss: query database, store for 60 seconds\nOn update: invalidate affected pages",
  "practice": "Design a cache for public book details. Describe what readers see immediately after an edit.",
  "project": ""
 },
 {
  "id": "8ae59014-40e7-5783-9b74-099684ad6538",
  "kind": "lesson",
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "title": "Queues and background jobs",
  "level": "Advanced",
  "position": 4,
  "body": "Queues separate request latency from slow work. Workers may receive a job more than once. Idempotent processing uses a stable job identifier to avoid repeating the effect.",
  "code_sample": "API accepts export request → 202 + job ID\nWorker generates file → saves result\nClient checks job status → download link",
  "practice": "Draw states for a failed report export. Decide which failures are worth retrying.",
  "project": ""
 },
 {
  "id": "5a35eb28-0608-57f6-b9a3-d20528c10d54",
  "kind": "lesson",
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "title": "Reliability and scaling",
  "level": "Advanced",
  "position": 5,
  "body": "Timeouts limit how long one dependency can occupy resources. Bounded retries help with transient failures. Replicas can share work when request state lives outside a single process.",
  "code_sample": "Client → Load balancer → API instances → Database\n                                      → Queue → Workers",
  "practice": "Find a bottleneck if the database allows 20 connections and each of four instances requests 10.",
  "project": ""
 },
 {
  "id": "3b43cc9f-46fd-5614-9428-e67d02a494a3",
  "kind": "lesson",
  "parent_id": "68cddf9c-3863-58aa-a7da-a62a2e4fa21d",
  "title": "System design walkthrough",
  "level": "Advanced",
  "position": 6,
  "body": "Start with user actions and constraints. Estimate load, choose a schema and API, then walk through reads, writes and failure modes. Justify each added component with a measured need.",
  "code_sample": "Example: 10,000 learners × 6 writes/day\n= 60,000 writes/day ≈ 0.69 writes/second on average",
  "practice": "Design a study tracker. Estimate peak load, explain consistency needs and outline a recovery plan.",
  "project": ""
 }
]$pypath$::jsonb) as r(id uuid,kind text,parent_id uuid,title text,level text,position integer,body text,project text,code_sample text,practice text);

-- Upgrade a project that has already applied schema.sql.
alter table public.profiles add column created_at timestamptz;
update public.profiles p set created_at=u.created_at from auth.users u where u.id=p.id;
alter table public.profiles alter column created_at set default now(), alter column created_at set not null;
create or replace function pypath_private.sync_profile() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id,email,full_name,created_at,last_login)
  values(new.id,coalesce(new.email,''),left(coalesce(new.raw_user_meta_data->>'full_name',''),160),coalesce(new.created_at,now()),new.last_sign_in_at)
  on conflict(id) do update set email=excluded.email,full_name=excluded.full_name,last_login=excluded.last_login;
  return new;
end $$;

-- Broadcast an invalidation only. The owner reads the latest rows through RLS.
create function pypath_private.roster_changed() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform realtime.send('{}'::jsonb,'refresh','pypath-roster',true);
  return null;
end $$;
revoke all on function pypath_private.roster_changed() from public,anon,authenticated;
create trigger pypath_roster_changed after insert or update or delete on public.profiles
for each statement execute function pypath_private.roster_changed();
create policy pypath_receive_roster on realtime.messages for select to authenticated
using ((select realtime.topic())='pypath-roster' and extension='broadcast' and (select pypath_private.is_admin()));

-- Diff planner fields to preserve unrelated concurrent edits across devices.
create table public.study_fields (
  user_id uuid not null references auth.users(id) on delete cascade,
  path text not null check(length(path) between 1 and 500),
  value jsonb not null,
  primary key(user_id,path)
);
alter table public.study_fields enable row level security;
revoke all on public.study_fields from public,anon,authenticated;
grant select,insert,update(value),delete on public.study_fields to authenticated;
create policy pypath_private_study on public.study_fields for all to authenticated
using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

-- The checklist, additions, edits and deletions commit as one transaction.
create function public.pypath_save_plan(p_user_id uuid,p_fields jsonb,p_mark uuid[],p_unmark uuid[])
returns void language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null or auth.uid() is distinct from p_user_id then raise insufficient_privilege; end if;
  delete from public.study_fields s using jsonb_each(p_fields) f
    where s.user_id=p_user_id and s.path=f.key and f.value='null'::jsonb;
  insert into public.study_fields(user_id,path,value)
    select p_user_id,key,value from jsonb_each(p_fields) where value<>'null'::jsonb order by key
    on conflict(user_id,path) do update set value=excluded.value;
  delete from public.user_progress where user_id=p_user_id and lesson_id=any(p_unmark);
  insert into public.user_progress(user_id,lesson_id)
    select p_user_id,id from unnest(p_mark) as mark(id) order by id
    on conflict(user_id,lesson_id) do nothing;
end $$;
revoke all on function public.pypath_save_plan(uuid,jsonb,uuid[],uuid[]) from public,anon;
grant execute on function public.pypath_save_plan(uuid,jsonb,uuid[],uuid[]) to authenticated;

-- Public, read-only endpoint exercised by the homepage terminal.
create function public.pypath_health() returns jsonb language sql stable security invoker
set search_path='' as $$select jsonb_build_object('status','ready')$$;
revoke all on function public.pypath_health() from public;
grant execute on function public.pypath_health() to anon,authenticated;
commit;
