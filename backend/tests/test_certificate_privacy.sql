-- Disposable PGlite only. Capture synthetic identifiers, never production data.
begin;
select set_config('test.cert',gen_random_uuid()::text,true);
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
insert into auth.users(id,email,raw_user_meta_data)
 values(auth.uid(),'cert@example.invalid','{"full_name":"Example Learner"}');
insert into public.profiles(id,email,full_name)
 values(auth.uid(),'cert@example.invalid','Example Learner') on conflict(id) do nothing;
insert into public.pypath_awards(id,learner,recipient,shared,basis)
 values(current_setting('test.cert')::uuid,auth.uid(),'Example Learner',false,'legacy self-reported');
set local role authenticated;
do $$
declare cert uuid:=current_setting('test.cert')::uuid;
begin
 if public.pypath_verify(cert,'Example Learner') is null
 or public.pypath_profile(cert) is not null then raise exception 'Owner access'; end if;
end $$;
reset role;
select set_config('test.owner',auth.uid()::text,true);
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
set local role authenticated;
do $$ begin
 if public.pypath_basis(current_setting('test.cert')::uuid,'Example Learner') is not null
 then raise exception 'Second account'; end if;
end $$;
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role anon;
do $$
declare cert uuid:=current_setting('test.cert')::uuid;
begin
 if public.pypath_verify(cert,'Example Learner') is not null
 or public.pypath_basis(cert,'Example Learner') is not null
 or public.pypath_profile(cert) is not null then raise exception 'Private certificate'; end if;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('test.owner'),true);
set local role authenticated;
select public.pypath_share(true);
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role anon;
do $$
declare cert uuid:=current_setting('test.cert')::uuid; profile jsonb;
begin
 profile:=public.pypath_profile(cert);
 if profile is null or profile - array['id','recipient','issued','basis'] <> '{}'::jsonb
 or profile->>'recipient' is distinct from 'Example Learner'
 or public.pypath_verify(cert,'Example Learner') is null
 or public.pypath_verify(cert,'Wrong') is not null
 or public.pypath_basis(cert,'Example Learner') is distinct from 'legacy self-reported'
 then raise exception 'Shared projection'; end if;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('test.owner'),true);
set local role authenticated;
select public.pypath_share(false);
reset role;
select set_config('request.jwt.claim.sub','',true);
truncate pypath_private.verification_windows;
set local role anon;
do $$
declare cert uuid:=current_setting('test.cert')::uuid;
begin
 if public.pypath_profile(cert) is not null or public.pypath_verify(cert,'Example Learner') is not null
 then raise exception 'Revoked sharing'; end if;

end $$;
reset role;
-- Hold the window through a minute boundary to avoid timing-dependent failures.
update pypath_private.verification_windows set minute=clock_timestamp()+interval '1 minute',calls=2;
set local role anon;
do $$ begin
 for i in 3..30 loop perform public.pypath_basis(gen_random_uuid(),'Unknown'); end loop;
end $$;
do $$ begin
 perform public.pypath_profile(gen_random_uuid());
 raise exception 'Expected quota';
exception when sqlstate 'PT429' then null;
end $$;
reset role;
update pypath_private.verification_windows set minute=clock_timestamp()-interval '2 minutes';
set local role anon;
select public.pypath_profile(gen_random_uuid());
reset role;
rollback;
