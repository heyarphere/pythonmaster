begin;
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
