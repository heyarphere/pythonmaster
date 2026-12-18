begin;
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
insert into auth.users(id,email) values(auth.uid(),auth.uid()::text||'@example.invalid');
set local role authenticated;
insert into public.learning_events(user_id,id,item,value,stamp) values
(auth.uid(),'00000000-0000-0000-0000-000000000002','memo','"new"',9),
(auth.uid(),'00000000-0000-0000-0000-000000000001','memo','"tie"',9),
(auth.uid(),gen_random_uuid(),'memo','"old"',1),
(auth.uid(),gen_random_uuid(),'card','null',2);
do $$
begin
 if public.compact_learning_events()<>2 or (select count(*) from public.learning_events)<>4
 or exists(select from public.learning_events_archive) then raise exception 'dry run'; end if;
 if public.compact_learning_events(false)<>2 then raise exception 'move'; end if;
 if (select count(*) from public.learning_events)<>2 or
 (select count(*) from public.learning_events_archive)<>2 or
 not exists(select from public.learning_events where item='memo' and value='"new"')
 or public.compact_learning_events(false)<>0 then raise exception 'winner'; end if;
 begin
 delete from public.learning_events_archive;
 raise exception 'archive writable';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 if exists(select from public.learning_events_archive) or exists(select from public.learning_events)
 or public.compact_learning_events(false)<>0 then raise exception 'owner isolation'; end if;
end $$;
rollback;
