-- Run with psql on a disposable pre-upgrade, seeded Batch 4 database. Roll back fixtures and DDL.
\set ON_ERROR_STOP on
-- Provide pypath.upgrade20_seed privately in this session before running.
begin;
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
insert into auth.users(id,email,raw_user_meta_data) values(auth.uid(),auth.uid()::text||'@example.invalid','{"full_name":"Assessment Fixture"}');
insert into public.profiles(id,email,full_name) values(auth.uid(),auth.uid()::text||'@example.invalid','Assessment Fixture') on conflict(id) do update set full_name='Assessment Fixture';
-- Earn credit using the old five-question and single-question paths.
do $old$
declare r record;
begin
 for r in select l.id,l.correct_answer,a.keys from public.lessons l
 left join pypath_private.assessments a on a.topic=l.id where l.kind='lesson' loop
  if not public.pypath_grade(r.id,'quiz',coalesce(r.keys,jsonb_build_array(r.correct_answer)))
  then raise exception 'Could not earn pre-upgrade pass'; end if;
 end loop;
 perform public.pypath_claim();
end $old$;
create temporary table preserved as select * from public.pypath_awards where learner=auth.uid();
\ir ../supabase/migrations/upgrade20.sql
set local role authenticated;
do $after$
declare cert uuid;
begin
 if jsonb_array_length(public.pypath_results()->'passed')<>74 then raise exception 'Lost passes'; end if;
 cert:=(public.pypath_claim()->>'id')::uuid;
 if public.pypath_verify(cert,'Assessment Fixture') is null then raise exception 'Lost verification'; end if;
end $after$;
reset role;
do $same$
begin
 if exists(table preserved except select * from public.pypath_awards where learner=auth.uid())
 or exists(select * from public.pypath_awards where learner=auth.uid() except table preserved)
 then raise exception 'Existing award rows changed'; end if;
end $same$;
select 'passed' as preservation_test;
rollback;
