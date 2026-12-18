-- Only the recipient may enable a profile. Never expose email or a roster.
alter table public.pypath_awards add column if not exists shared boolean not null default false;
create or replace function public.pypath_share(enabled boolean) returns uuid
language sql security definer set search_path='' as $$
 update public.pypath_awards set shared=enabled where learner=auth.uid() returning id
$$;
revoke all on function public.pypath_share(boolean) from public,anon;
grant execute on function public.pypath_share(boolean) to authenticated;
create or replace function public.pypath_profile(award_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('recipient',recipient,'issued',issued,'id',id)
 from public.pypath_awards where id=award_id and shared
$$;
revoke all on function public.pypath_profile(uuid) from public;
grant execute on function public.pypath_profile(uuid) to authenticated,anon;
