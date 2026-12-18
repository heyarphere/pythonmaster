-- Apply after learning-events.sql. Only the signed-in owner can compact their rows.
begin;
create table public.learning_events_archive (
 like public.learning_events including constraints including indexes,
 archived_at timestamptz not null default now(),
 foreign key(user_id) references auth.users(id) on delete cascade
);
alter table public.learning_events_archive enable row level security;
revoke all on public.learning_events_archive from public,anon,authenticated;
grant select on public.learning_events_archive to authenticated;
create policy read_archive on public.learning_events_archive for select to authenticated
 using(user_id=(select auth.uid()));

create function public.compact_learning_events(dry_run boolean default true)
returns bigint language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=auth.uid(); n bigint;
begin
 if owner_id is null then raise exception 'Sign in required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(owner_id::text,0));
 -- One snapshot. A concurrent append stays active until the next pass.
 with ranked as (
   select id,item,value,stamp,row_number() over(partition by item order by stamp desc,id desc) as pos
   from public.learning_events where user_id=owner_id
 ), candidates as (
   select r.id from ranked r where pos>1 and not exists (
     select from public.learning_events_archive a where a.user_id=owner_id and a.id=r.id
     and (r.item,r.value,r.stamp) is distinct from (a.item,a.value,a.stamp)
   )
 ), moved as (
   delete from public.learning_events e using candidates c
   where dry_run is false and e.user_id=owner_id and e.id=c.id returning e.*
 ), saved as (
   insert into public.learning_events_archive(user_id,id,item,value,stamp)
   select user_id,id,item,value,stamp from moved
   -- Offline clients may retry an already archived UUID. Only accept exact replays.
   on conflict(user_id,id) do nothing returning id
 )
 select count(*) into n from candidates;
 if dry_run is false and exists (
   select 1 from public.learning_events e join public.learning_events_archive a using(user_id,id)
   where e.user_id=owner_id and (e.item,e.value,e.stamp) is distinct from (a.item,a.value,a.stamp)
 ) then raise exception 'Event ID reused'; end if;
 return n;
end $$;
revoke all on function public.compact_learning_events(boolean) from public,anon;
grant execute on function public.compact_learning_events(boolean) to authenticated;
commit;
