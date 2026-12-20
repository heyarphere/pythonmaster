-- Certificates are issued only for a complete server-side checklist.
create table public.pypath_awards (
 id uuid primary key default gen_random_uuid(),
 learner uuid unique not null references auth.users(id) on delete cascade,
 recipient text not null, issued date not null default current_date
);
alter table public.pypath_awards enable row level security;
revoke all on public.pypath_awards from public,anon,authenticated;
create function public.pypath_claim() returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); award public.pypath_awards;
begin
 if who is null or (select count(*) from public.lessons where kind='lesson')<74
 or exists(select 1 from public.lessons l where l.kind='lesson' and not exists
 (select 1 from public.user_progress p where p.user_id=who and p.lesson_id=l.id))
 then raise exception 'Complete the synced course first'; end if;
 insert into public.pypath_awards(learner,recipient)
 select who,btrim(full_name) from public.profiles where id=who and btrim(full_name)<>''
 on conflict(learner) do nothing;
 select * into strict award from public.pypath_awards where learner=who;
 return jsonb_build_object('id',award.id,'recipient',award.recipient,'issued',award.issued);
end $$;
revoke all on function public.pypath_claim() from public,anon;
grant execute on function public.pypath_claim() to authenticated;
-- Verify a supplied ID and name without returning a roster.
create function public.pypath_verify(award_id uuid,holder text) returns date language sql stable security definer set search_path='' as $$
 select issued from public.pypath_awards where id=award_id and recipient=btrim(holder)
$$;
revoke all on function public.pypath_verify(uuid,text) from public;
grant execute on function public.pypath_verify(uuid,text) to authenticated,anon;