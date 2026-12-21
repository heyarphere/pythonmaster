-- Local API surface for disposable PGlite only. No connected services.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (
 id uuid primary key, email text, raw_user_meta_data jsonb default '{}',
 created_at timestamptz default now(), last_sign_in_at timestamptz,
 email_confirmed_at timestamptz
);
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth, public to anon, authenticated;
create schema realtime;
create table realtime.messages (extension text);
create function realtime.topic() returns text language sql as $$select null::text$$;
create function realtime.send(jsonb,text,text,boolean) returns void language plpgsql as $$begin return; end$$;
