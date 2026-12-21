-- Run with psql on a disposable post-upgrade20 database. Roll back fixtures and DDL.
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
 or (select count(*) from pypath_private.upgrade20)<>20
 or has_table_privilege('authenticated','pypath_private.upgrade20','select')
 or has_table_privilege('anon','pypath_private.upgrade20','select')
 or has_table_privilege('authenticated','pypath_private.batch4','select')
 or has_table_privilege('anon','pypath_private.batch4','select')
 or has_table_privilege('authenticated','pypath_private.batch3','select')
 or has_table_privilege('anon','pypath_private.batch3','select')
 or has_table_privilege('authenticated','pypath_private.batch2','select')
 or has_table_privilege('anon','pypath_private.assessments','select')
 then raise exception 'Unexpected batch size or public rubric access'; end if;
end $check$;
-- Synthetic users only. All changes roll back with this suite.
do $access$
begin
 if exists (
   select 1 from pg_class c join pg_namespace n on c.relnamespace=n.oid
   where n.nspname='public' and c.relname in
    ('profiles','user_progress','study_fields','learning_events','pypath_awards','lessons')
   and not c.relrowsecurity
 ) then raise exception 'Expected row security'; end if;
 if exists (
   select 1 from pg_class c join pg_namespace n on c.relnamespace=n.oid
   cross join (values ('anon'),('authenticated')) roles(client)
   where n.nspname='pypath_private' and c.relkind in ('r','p')
    and (has_any_column_privilege(client::name,c.oid,'SELECT,INSERT,UPDATE')
         or has_table_privilege(client::name,c.oid,'DELETE,TRUNCATE'))
 ) then raise exception 'Private tables require server access'; end if;
end $access$;
select set_config('test.owner_id',auth.uid()::text,true);
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
 values(auth.uid(),auth.uid()::text||'@example.invalid',now(),'{"role":"admin"}');
do $identity$
begin
 if pypath_private.is_admin() is distinct from false then
   raise exception 'Profile metadata cannot grant administrator rights';
 end if;
end $identity$;
set local role authenticated;
do $learner$
begin
 begin
 if public.pypath_is_admin() is distinct from false then
   raise exception 'Learner must not be an administrator';
 end if;
 -- A denied helper call also blocks access. Record it independently of the write test.
 exception when insufficient_privilege then raise notice 'Admin helper denied';
 end;
 if exists(select from public.profiles where id=current_setting('test.owner_id')::uuid)
 or exists(select from public.user_progress where user_id=current_setting('test.owner_id')::uuid)
 then raise exception 'Expected separate learner records'; end if;
 begin
   update public.lessons set title=title where kind='lesson';
   if found then raise exception 'Learner cannot edit curriculum'; end if;
 exception when insufficient_privilege then null;
 end;
end $learner$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('test.owner_id'),true);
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
 if (select count(*) from fixture)<>74 or has_function_privilege('authenticated','public.pypath_grade_original(uuid,text,jsonb)','execute')
 then raise exception 'Bad batch size or phase bypass'; end if;
 for r in select * from fixture loop
  if public.pypath_inputs(r.topic) is distinct from r.inputs then raise exception 'Input routing mismatch'; end if;
  if public.pypath_grade(r.topic,'quiz',(select jsonb_build_array(correct_answer) from public.lessons where id=r.topic))
  then raise exception 'Single-answer bypass'; end if;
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
 if jsonb_array_length(public.pypath_results()->'passed')<>74 then raise exception 'Duplicate awards'; end if;
 award_id:=(public.pypath_claim()->>'id')::uuid;
 if (public.pypath_claim()->>'id')::uuid is distinct from award_id then raise exception 'Certificate ID changed'; end if;
 if award_id=old_id or public.pypath_verify(award_id,'Assessment Fixture') is null or public.pypath_verify(award_id,'Wrong') is not null
 or public.pypath_basis(award_id,'Assessment Fixture') is distinct from 'assessed'
 or public.pypath_basis(old_id,'Assessment Fixture') is distinct from 'legacy self-reported'
 then raise exception 'Certificate verification failed'; end if;
end $test$;
select 'passed' as assessment_tests;
rollback;
