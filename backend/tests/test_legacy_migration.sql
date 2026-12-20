-- Run with psql on a disposable pre-migration database. Roll back fixtures and DDL.
\set ON_ERROR_STOP on
begin;
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
insert into auth.users(id,email,raw_user_meta_data) values(auth.uid(),auth.uid()::text||'@example.invalid','{"full_name":"Assessment Fixture"}');
insert into public.profiles(id,email,full_name) values(auth.uid(),auth.uid()::text||'@example.invalid','Assessment Fixture') on conflict(id) do update set full_name='Assessment Fixture';
insert into public.user_progress(user_id,lesson_id) select auth.uid(),id from public.lessons where kind='lesson' limit 1;
insert into public.pypath_awards(learner,recipient,shared) values(auth.uid(),'Assessment Fixture',true);
\ir ../supabase/migrations/assessed-awards.sql
set local role authenticated;
insert into public.user_progress(user_id,lesson_id) select auth.uid(),id from public.lessons where kind='lesson' on conflict do nothing;
do $test$
declare old_id uuid; result jsonb; r record; award_id uuid;
begin
 result:=public.pypath_results();
 old_id:=(result->'certificates'->0->>'id')::uuid;
 if jsonb_array_length(result->'legacy')<>1 or result->'passed'<>'[]'::jsonb
 or public.pypath_basis(old_id,'Assessment Fixture') is distinct from 'legacy self-reported'
 or public.pypath_profile(old_id)->>'basis' is distinct from 'legacy self-reported'
 or public.pypath_verify(old_id,'Assessment Fixture') is null then raise exception 'Legacy migration failed'; end if;
 begin
  perform public.pypath_claim();
  raise exception 'Read-only certificate issued';
 exception when raise_exception then if sqlerrm <> 'Pass every lesson assessment first' then raise; end if; end;
 begin
  insert into public.pypath_awards(learner,recipient,basis) values(auth.uid(),'Fake','assessed');
  raise exception 'Direct writes allowed';
 exception when insufficient_privilege then null; end;
 for r in select l.id,l.correct_answer,p.position from public.lessons l join public.lessons p on l.parent_id=p.id where l.kind='lesson' loop
  if public.pypath_grade(r.id,'quiz','[false]') or public.pypath_grade(r.id,'exercise','[true]') then raise exception 'False pass'; end if;
  if r.position=1 then
   if not public.pypath_grade(r.id,'exercise','[0,8,-4]') then raise exception 'Exercise failed'; end if;
  elsif not public.pypath_grade(r.id,'quiz',jsonb_build_array(r.correct_answer)) then raise exception 'Quiz failed'; end if;
 end loop;
 award_id:=(public.pypath_claim()->>'id')::uuid;
 if award_id=old_id or public.pypath_verify(award_id,'Assessment Fixture') is null or public.pypath_verify(award_id,'Wrong') is not null
 or public.pypath_basis(award_id,'Assessment Fixture') is distinct from 'assessed'
 or public.pypath_basis(old_id,'Assessment Fixture') is distinct from 'legacy self-reported'
 then raise exception 'Certificate verification failed'; end if;
end $test$;
select 'passed' as assessment_tests;
rollback;
