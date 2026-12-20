-- Existing insert and sign-in triggers both use this routine.
create or replace function pypath_private.sync_profile()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id,email,full_name,created_at,last_login)
  values(new.id,coalesce(new.email,''),left(coalesce(
    nullif(btrim(new.raw_user_meta_data->>'full_name'),''),
    nullif(btrim(new.raw_user_meta_data->>'name'),''),''),160),
    coalesce(new.created_at,now()),new.last_sign_in_at)
  on conflict(id) do update set email=excluded.email,
    full_name=coalesce(nullif(excluded.full_name,''),profiles.full_name),
    last_login=coalesce(excluded.last_login,profiles.last_login);
  return new;
end $$;