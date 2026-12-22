-- Apply once after assessed-awards and upgrade20, using the schema owner.
begin;
create table pypath_private.verification_windows (
  slot integer primary key check (slot between 0 and 65535),
  minute timestamptz not null,
  calls integer not null check (calls between 1 and 30)
);
alter table pypath_private.verification_windows enable row level security;
revoke all on pypath_private.verification_windows from public, anon, authenticated;

-- Shared fixed-minute budget across all three RPCs. Bounded slots can collide.
-- No names, certificate IDs, request headers or raw addresses are persisted.
create function pypath_private.count_verification() returns void
language plpgsql volatile security definer set search_path='' as $$
declare
  client text := 'user:' || auth.uid()::text;
  headers jsonb;
  bucket integer;
begin
  if client is null then
    headers := nullif(current_setting('request.headers',true),'')::jsonb;
    client := 'guest:' || coalesce(nullif(btrim(split_part(headers->>'x-forwarded-for',',',1)),''),'unknown');
  end if;
  bucket := hashtext(client) & 65535;
  insert into pypath_private.verification_windows as w (slot,minute,calls)
    values (bucket,date_trunc('minute',clock_timestamp()),1)
  on conflict (slot) do update set
    calls=case when w.minute < excluded.minute then 1 else w.calls+1 end,
    minute=greatest(w.minute,excluded.minute)
  where w.minute < excluded.minute or w.calls < 30;
  if not found then
    raise sqlstate 'PT429' using message='Please retry next minute.';
  end if;
end $$;
revoke all on function pypath_private.count_verification() from public, anon, authenticated;

create or replace function public.pypath_verify(award_id uuid,holder text) returns date
language plpgsql volatile security definer set search_path='' as $$
begin
  perform pypath_private.count_verification();
  return (select issued
    from public.pypath_awards where lesson_id is null and id=award_id
    and recipient=btrim(holder) and (shared or learner=auth.uid()));
end $$;

create or replace function public.pypath_basis(award_id uuid,holder text) returns text
language plpgsql volatile security definer set search_path='' as $$
begin
  perform pypath_private.count_verification();
  return (select basis
    from public.pypath_awards where lesson_id is null and id=award_id
    and recipient=btrim(holder) and (shared or learner=auth.uid()));
end $$;

create or replace function public.pypath_profile(award_id uuid) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
begin
  perform pypath_private.count_verification();
  return (select jsonb_build_object('recipient',recipient,'issued',issued,'id',id,'basis',basis)
    from public.pypath_awards where lesson_id is null and id=award_id
    and shared);
end $$;

notify pgrst, 'reload schema';
commit;
