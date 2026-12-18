create table public.learning_events(
 user_id uuid not null references auth.users on delete cascade,
 id uuid not null, item text not null check(length(item) between 1 and 180),
 value jsonb not null check(octet_length(value::text)<100000),
 stamp bigint not null,
 primary key(user_id,id));
alter table public.learning_events enable row level security;
revoke all on public.learning_events from public,anon,authenticated;
grant select,insert on public.learning_events to authenticated;
create policy read_own on public.learning_events for select to authenticated using(user_id=(select auth.uid()));
create policy append_own on public.learning_events for insert to authenticated with check(user_id=(select auth.uid()));
revoke insert,update,delete,truncate on public.lessons,public.resources from anon;
revoke all on public.profiles,public.study_fields,public.user_progress,public.pypath_awards from anon;
