-- Run with psql on a disposable post-batch4 database. Roll back fixtures and DDL.
\set ON_ERROR_STOP on
begin;
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
insert into auth.users(id,email,raw_user_meta_data) values(auth.uid(),auth.uid()::text||'@example.invalid','{"full_name":"Assessment Fixture"}');
insert into public.profiles(id,email,full_name) values(auth.uid(),auth.uid()::text||'@example.invalid','Assessment Fixture') on conflict(id) do update set full_name='Assessment Fixture';
insert into public.user_progress(user_id,lesson_id) select auth.uid(),id from public.lessons where kind='lesson' limit 1;
insert into public.pypath_awards(learner,recipient,shared,basis) values(auth.uid(),'Assessment Fixture',true,'legacy self-reported');
insert into public.pypath_awards(learner,lesson_id,recipient,basis)
 select user_id,lesson_id,'','legacy self-reported' from public.user_progress where user_id=auth.uid();
create temporary table fixture as select topic,keys,inputs,outputs from pypath_private.assessments;
do $check$
begin
 if (select count(*) from pypath_private.batch1)<>14 or (select count(*) from pypath_private.batch2)<>14
 or (select count(*) from pypath_private.batch3)<>14
 or (select count(*) from pypath_private.batch4)<>12
 or has_table_privilege('authenticated','pypath_private.batch4','select')
 or has_table_privilege('anon','pypath_private.batch4','select')
 or has_table_privilege('authenticated','pypath_private.batch3','select')
 or has_table_privilege('anon','pypath_private.batch3','select')
 or has_table_privilege('authenticated','pypath_private.batch2','select')
 or has_table_privilege('anon','pypath_private.assessments','select')
 then raise exception 'Unexpected batch size or public rubric access'; end if;
end $check$;
grant select on fixture to authenticated;
set local role authenticated;
insert into public.user_progress(user_id,lesson_id) select auth.uid(),id from public.lessons where kind='lesson' on conflict do nothing;
do $test$
declare old_id uuid; result jsonb; r record; award_id uuid; wrong jsonb;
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
 if (select count(*) from fixture)<>54 or has_function_privilege('authenticated','public.pypath_grade_original(uuid,text,jsonb)','execute')
 then raise exception 'Bad batch size or phase bypass'; end if;
 for r in select * from fixture loop
  if public.pypath_inputs(r.topic) is distinct from r.inputs then raise exception 'Input routing mismatch'; end if;
  wrong:=jsonb_set(r.keys,'{0}',to_jsonb(((r.keys->>0)::int+1)%3));
  if public.pypath_grade(r.topic,'quiz',jsonb_set(wrong,'{1}',to_jsonb(((r.keys->>1)::int+1)%3)))
   or public.pypath_grade(r.topic,'quiz',r.keys-0)
   or public.pypath_grade(r.topic,'exercise',r.outputs-1)
   or public.pypath_grade(r.topic,'exercise',jsonb_set(r.outputs,'{1}','{"wrong":true}'::jsonb))
   or public.pypath_grade(r.topic,'exercise','[0,8,-4]')
   or public.pypath_grade(r.topic,'quiz','[0,1,2,3,4]')
   or (public.pypath_results()->'passed') ? r.topic::text
  then raise exception 'Invalid submission passed'; end if;
  if not public.pypath_grade(r.topic,'quiz',wrong) or not public.pypath_grade(r.topic,'quiz',r.keys)
   or not public.pypath_grade(r.topic,'exercise',r.outputs)
  then raise exception '4/5, 5/5 or correct exercise rejected'; end if;
 end loop;
 if jsonb_array_length(public.pypath_results()->'passed')<>54 then raise exception 'Duplicate awards'; end if;
 for r in select l.id,l.correct_answer,p.position from public.lessons l join public.lessons p on l.parent_id=p.id where l.kind='lesson' and l.id not in (select topic from fixture) loop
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
