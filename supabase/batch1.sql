-- Run after assessed-awards.sql. Seed via a privileged connection only.
-- Each row stores five zero-based quiz keys and ordered exercise inputs/outputs.
create schema if not exists pypath_private;
revoke all on schema pypath_private from public,anon,authenticated;
create table pypath_private.batch1(
 topic uuid primary key references public.lessons(id) on delete cascade,
 keys jsonb not null check(jsonb_array_length(keys)=5),
 inputs jsonb not null check(jsonb_array_length(inputs)>=4),
 outputs jsonb not null check(jsonb_array_length(outputs)=jsonb_array_length(inputs)));
alter table pypath_private.batch1 enable row level security;
revoke all on pypath_private.batch1 from public,anon,authenticated;

-- Old phase-wide grading is unreachable from clients.
alter function public.pypath_grade(uuid,text,jsonb) rename to pypath_grade_original;
revoke all on function public.pypath_grade_original(uuid,text,jsonb) from public,anon,authenticated;

create function public.pypath_inputs(topic uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select t.inputs from pypath_private.batch1 t where t.topic=$1 and auth.uid() is not null
$$;
create function public.pypath_grade(topic uuid,method text,answers jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); spec pypath_private.batch1; hits int;
begin
 if who is null or jsonb_typeof(answers) is distinct from 'array' then return false; end if;
 if topic not in (
 '4cc19d58-5174-564c-a1e2-497ce6970b44',
 '6fcb3683-eeec-5064-8b52-ee5f75866e75',
 '87e7ff28-deeb-5c3d-b8dd-14884a4c5904',
 '42c07023-4a9a-502e-a078-418440a181b8',
 '50f30567-7456-40b1-908b-fb806afad08e',
 '7cd228a8-0907-5ace-95fd-0e83cf959c1e',
 '90ba688f-5a79-492a-9318-7148fff39d39',
 'f0357406-9f02-598e-9c67-ffbcb3e75dfc',
 '0cdad0d3-1e7f-5add-8142-9d132379156f',
 '283746e9-7e35-416f-9486-7d0a4bd1ab7f',
 '30132015-0fd9-499a-8a49-65b64df19fbd',
 '7a892314-7125-5da2-98a9-b298a445de7d',
 '7c4d9b1c-9ad4-4534-9fe7-4c6044a084d0',
 '8c90781d-4624-4e83-b705-1f3a1a1fbb50') then
   return public.pypath_grade_original(topic,method,answers);
 end if;
 select * into spec from pypath_private.batch1 t where t.topic=$1;
 if not found then raise exception 'Assessment not configured'; end if;
 if method='quiz' then
   if jsonb_array_length(answers)<>5 or exists(
     select from jsonb_array_elements(answers) v where v::text not in ('0','1','2')
   ) then return false; end if;
   select count(*) into hits from generate_series(0,4) i where answers->i=spec.keys->i;
   if hits*100<5*80 then return false; end if;
 elsif method='exercise' then
   if answers is distinct from spec.outputs then return false; end if;
 else return false; end if;
 insert into public.pypath_awards(learner,lesson_id,recipient,basis)
 values(who,topic,'',method) on conflict do nothing;
 return true;
end $$;
revoke all on function public.pypath_inputs(uuid),public.pypath_grade(uuid,text,jsonb) from public,anon;
grant execute on function public.pypath_inputs(uuid),public.pypath_grade(uuid,text,jsonb) to authenticated;
