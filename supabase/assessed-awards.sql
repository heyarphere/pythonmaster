-- Run once after awards.sql and public-profile.sql. Existing UUIDs remain valid.
alter table public.pypath_awards drop constraint pypath_awards_learner_key,
 add column lesson_id uuid,
 add column basis text not null default 'legacy self-reported';
alter table public.pypath_awards alter column basis drop default,
 add constraint award_shape check (
   (lesson_id is null and basis in ('legacy self-reported','assessed')) or
   (lesson_id is not null and not shared and basis in ('legacy self-reported','quiz','exercise')));
create unique index certificate_per_basis on public.pypath_awards(learner,basis) where lesson_id is null;
create unique index pass_per_lesson on public.pypath_awards(learner,lesson_id)
 where lesson_id is not null and basis in ('quiz','exercise');
revoke all on public.pypath_awards from public,anon,authenticated;

-- Preserve historical self-reports separately. New user_progress changes are reads only.
insert into public.pypath_awards(learner,lesson_id,recipient,basis)
 select user_id,lesson_id,'','legacy self-reported' from public.user_progress;

create function public.pypath_results() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'passed',coalesce(jsonb_agg(lesson_id) filter(where basis in ('quiz','exercise')),'[]'::jsonb),
 'legacy',coalesce(jsonb_agg(lesson_id) filter(where lesson_id is not null and basis='legacy self-reported'),'[]'::jsonb),
 'certificates',coalesce(jsonb_agg(jsonb_build_object('id',id,'recipient',recipient,'issued',issued,'basis',basis) order by issued desc)
 filter(where lesson_id is null),'[]'::jsonb))
 from public.pypath_awards where learner=auth.uid()
$$;

-- Course quizzes currently have one question, so only 1/1 reaches 80%.
-- Grade actual answer values, never a submitted score or client-side pass flag.
create function public.pypath_grade(topic uuid,method text,answers jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); expected jsonb; phase_no integer; correct integer;
begin
 if who is null or method is null or method not in ('quiz','exercise') then return false; end if;
 select p.position,jsonb_build_array(l.correct_answer) into phase_no,expected
 from public.lessons l join public.lessons p on l.parent_id=p.id
 where l.id=topic and l.kind='lesson' and p.kind='phase'
 and (method='exercise' or (btrim(l.quiz_question)<>'' and btrim(l.correct_answer)<>'' and l.quiz_options ? l.correct_answer));
 if not found then return false; end if;
 if method='exercise' then
   -- Expected solve(n) outputs in challenges.js order. Require every case.
   expected:=case phase_no when 1 then '[0,8,-4]'::jsonb when 2 then '[200,404]'::jsonb
    when 3 then '["/users","/books"]'::jsonb when 4 then '[2,0]'::jsonb
    when 5 then '[false,true,false]'::jsonb when 6 then '[7,null]'::jsonb
    when 7 then '["Deploy","Blocked"]'::jsonb when 8 then '[0,1,2]'::jsonb end;
   if expected is null or answers is distinct from expected then return false; end if;
 else
   if jsonb_typeof(answers) is distinct from 'array' then return false; end if;
   if jsonb_array_length(answers)<>jsonb_array_length(expected) then return false; end if;
   select count(*) into correct from jsonb_array_elements(expected) with ordinality as k(val,n)
    where val=answers->(n::int-1);
   if correct*100<80*jsonb_array_length(expected) then return false; end if;
 end if;
 insert into public.pypath_awards(learner,lesson_id,recipient,basis)
 values(who,topic,'',method) on conflict do nothing;
 return true;
end $$;

create or replace function public.pypath_claim() returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); award public.pypath_awards;
begin
 if who is null or (select count(*) from public.lessons where kind='lesson')<74
 or exists(select from public.lessons l where l.kind='lesson' and not exists
 (select from public.pypath_awards a where a.learner=who and a.lesson_id=l.id and a.basis in ('quiz','exercise')))
 then raise exception 'Pass every lesson assessment first'; end if;
 insert into public.pypath_awards(learner,recipient,basis)
 select who,btrim(full_name),'assessed' from public.profiles where id=who and btrim(full_name)<>''
 on conflict do nothing;
 select * into strict award from public.pypath_awards where learner=who and lesson_id is null and basis='assessed';
 return jsonb_build_object('id',award.id,'recipient',award.recipient,'issued',award.issued,'basis',award.basis);
end $$;

create or replace function public.pypath_verify(award_id uuid,holder text) returns date language sql stable security definer set search_path='' as $$
 select issued from public.pypath_awards where lesson_id is null and id=award_id and recipient=btrim(holder)
$$;
create function public.pypath_basis(award_id uuid,holder text) returns text language sql stable security definer set search_path='' as $$
 select basis from public.pypath_awards where lesson_id is null and id=award_id and recipient=btrim(holder)
$$;
create or replace function public.pypath_profile(award_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('recipient',recipient,'issued',issued,'id',id,'basis',basis)
 from public.pypath_awards where lesson_id is null and id=award_id and shared
$$;
create or replace function public.pypath_share(enabled boolean) returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 select id into target from public.pypath_awards where learner=auth.uid() and lesson_id is null
 order by (basis='assessed') desc limit 1;
 update public.pypath_awards set shared=(enabled and id=target) where learner=auth.uid() and lesson_id is null;
 return target;
end $$;
revoke all on function public.pypath_grade(uuid,text,jsonb),public.pypath_results() from public,anon;
grant execute on function public.pypath_grade(uuid,text,jsonb),public.pypath_results() to authenticated;
revoke all on function public.pypath_basis(uuid,text) from public;
grant execute on function public.pypath_basis(uuid,text) to anon,authenticated;
