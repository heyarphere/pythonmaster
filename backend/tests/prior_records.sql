-- Only for the disposable in-memory awards suite. Never run on a hosted database.
begin;
do $$ begin
 if current_setting('pypath.synthetic_drill',true) is distinct from 'disposable'
 or exists(select from auth.users) or exists(select from public.pypath_awards)
 then raise exception 'Requires empty synthetic database'; end if;
end $$;
create temporary table drill_users(id uuid primary key);
with added as (
 insert into auth.users(id,email,raw_user_meta_data)
 values (gen_random_uuid(),'prior-one@example.invalid','{"full_name":"First Learner"}'),
        (gen_random_uuid(),'prior-two@example.invalid','{"full_name":"Second Learner"}')
 returning id
) insert into drill_users select id from added;

insert into public.user_progress(user_id,lesson_id)
select u.id,l.id from drill_users u cross join public.lessons l where l.kind='lesson';

insert into public.study_fields(user_id,path,value)
select id,'notes/first',jsonb_build_object('text','saved planner note') from drill_users;

insert into public.learning_events(user_id,id,item,value,stamp)
select id,gen_random_uuid(),'lesson/sample/note',to_jsonb(n),n
from drill_users cross join generate_series(1,2) n;

insert into public.pypath_awards(learner,lesson_id,recipient,basis)
select user_id,lesson_id,'','quiz' from public.user_progress where user_id in (select id from drill_users);

insert into public.pypath_awards(learner,recipient,basis,shared)
select id,raw_user_meta_data->>'full_name',kind,kind='assessed'
from auth.users join drill_users using(id) cross join (values ('legacy self-reported'),('assessed')) t(kind);

-- Compare complete rows without emitting any data.
create temporary view current_records as
 select 'progress' as source,to_jsonb(r) as payload from public.user_progress r
 union all select 'awards',to_jsonb(r) from public.pypath_awards r
 union all select 'planner',to_jsonb(r) from public.study_fields r
 union all select 'events',to_jsonb(r) from public.learning_events r
 union all select 'profiles',to_jsonb(r) from public.profiles r
 union all select 'lessons',to_jsonb(r) from public.lessons r;
create temporary table prior_records as select * from current_records;

do $$ begin
 if (select count(*) from public.user_progress)<>148
 or (select count(*) from public.pypath_awards where lesson_id is null)<>4
 or (select count(*) from public.learning_events)<>4
 or (select count(*) from public.study_fields)<>2
 then raise exception 'Incomplete preservation fixture'; end if;
end $$;
commit;
