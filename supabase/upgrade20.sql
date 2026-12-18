-- Apply after batch4.sql. In the same transaction set pypath.upgrade20_seed
-- privately to a JSON array of [lesson UUID, five keys, inputs, outputs] rows.
-- Keep the private payload out of source control and the public Pages build.
create table pypath_private.upgrade20(
 topic uuid primary key references public.lessons(id) on delete cascade,
 keys jsonb not null check(jsonb_array_length(keys)=5),
 inputs jsonb not null check(jsonb_array_length(inputs)>=4),
 outputs jsonb not null check(jsonb_array_length(outputs)=jsonb_array_length(inputs)));
alter table pypath_private.upgrade20 enable row level security;
revoke all on pypath_private.upgrade20 from public,anon,authenticated;


do $seed$
declare payload jsonb:=current_setting('pypath.upgrade20_seed',true)::jsonb;
begin
 insert into pypath_private.upgrade20(topic,keys,inputs,outputs)
 select (r->>0)::uuid,r->1,r->2,r->3 from jsonb_array_elements(payload) r
 where (r->>0)::uuid in (
 '4b82f630-d930-4e9d-86ad-8cd50294069e',
 '66ba5eb0-ab8c-4cbc-8f7a-206bf3fc7d83',
 'ba81efa6-96de-597e-b39a-b4eaaa228675',
 'd4982808-77e4-51a6-a28b-8c038763fe0a',
 'f3c75401-9ae6-5786-9c2c-519cbe61632e',
 '02727824-b4a6-5652-826d-6139d0886be7',
 '4fcb44f2-b6c6-5ea9-b64d-2bcbef45668f',
 '52d23ad1-49bd-533c-a6ac-4bf776cb5ca2',
 '6db04b76-83bc-5916-93cd-6a92486a5172',
 'cc886340-a47c-4388-b0d7-1d5c52300ec9',
 'e72084e4-ad8b-55e4-a020-df7caab70fed',
 '0eee2d81-85a7-5145-923f-b1cac23c3784',
 '1fd3f96b-8bc9-5364-b197-c757786fa98d',
 '498bd23d-f8c9-48e6-b37e-12528d3e36bc',
 '8c146f9d-ef83-50cc-8738-6efb5c670447',
 'b78cd018-0dc6-47c7-b4a5-d8ef3050fe01',
 'e327d8dc-a8ae-50bb-9a9a-cdec2b9b25ca',
 'e422e101-38b9-4b08-9e01-3bdc99488d29',
 '088d5440-95cd-4e23-b1ad-664de2acbb6e',
 '4c4310d7-3d9b-54fe-93e1-8b11da78c7da');
 if (select count(*) from pypath_private.upgrade20)<>20 then
   raise exception 'Supply all 20 upgrade rubrics before migrating';
 end if;
end $seed$;

create or replace view pypath_private.assessments as
 select * from pypath_private.batch1 union all select * from pypath_private.batch2
 union all select * from pypath_private.batch3
 union all select * from pypath_private.batch4
 union all select * from pypath_private.upgrade20;
revoke all on pypath_private.assessments from public,anon,authenticated;

create or replace function public.pypath_inputs(topic uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select t.inputs from pypath_private.assessments t where t.topic=$1 and auth.uid() is not null
$$;
create or replace function public.pypath_grade(topic uuid,method text,answers jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); spec pypath_private.assessments; hits int;
begin
 if who is null or jsonb_typeof(answers) is distinct from 'array' then return false; end if;
 if topic not in (
 '4b82f630-d930-4e9d-86ad-8cd50294069e',
 '66ba5eb0-ab8c-4cbc-8f7a-206bf3fc7d83',
 'ba81efa6-96de-597e-b39a-b4eaaa228675',
 'd4982808-77e4-51a6-a28b-8c038763fe0a',
 'f3c75401-9ae6-5786-9c2c-519cbe61632e',
 '02727824-b4a6-5652-826d-6139d0886be7',
 '4fcb44f2-b6c6-5ea9-b64d-2bcbef45668f',
 '52d23ad1-49bd-533c-a6ac-4bf776cb5ca2',
 '6db04b76-83bc-5916-93cd-6a92486a5172',
 'cc886340-a47c-4388-b0d7-1d5c52300ec9',
 'e72084e4-ad8b-55e4-a020-df7caab70fed',
 '0eee2d81-85a7-5145-923f-b1cac23c3784',
 '1fd3f96b-8bc9-5364-b197-c757786fa98d',
 '498bd23d-f8c9-48e6-b37e-12528d3e36bc',
 '8c146f9d-ef83-50cc-8738-6efb5c670447',
 'b78cd018-0dc6-47c7-b4a5-d8ef3050fe01',
 'e327d8dc-a8ae-50bb-9a9a-cdec2b9b25ca',
 'e422e101-38b9-4b08-9e01-3bdc99488d29',
 '088d5440-95cd-4e23-b1ad-664de2acbb6e',
 '4c4310d7-3d9b-54fe-93e1-8b11da78c7da',
 '47619ac5-267b-58a1-80b6-abd12ef98e3d',
 '8323afe2-35c7-569c-9994-c6b6fff3abc1',
 '870401df-2bcd-4df8-a09b-9dd63a9eac61',
 '0366d783-60b4-5895-b649-a54f4ed2e1ec',
 '45aaf2cd-2f9c-4424-955a-f815d3de05c4',
 '739a389d-8799-459b-89af-14c341dcf084',
 '78a9a75c-058c-4677-9be3-240e7c0c7531',
 '17dab437-83bc-5907-bbd3-2ad2fc26f55a',
 '5eec6607-19b2-5af2-a890-6534a77cc56e',
 '986a81f4-f45b-5e7f-ba76-2889a2e9bab6',
 '682f9e24-23e1-49aa-8a5a-0be58054a1a1',
 '6abf298c-1f45-5637-a0f4-6e4d90fbae7d',
 '35d0f91f-3c69-47f3-919c-72d75f0bfcda',
 '57a583e7-a8f2-58a8-acd7-6f4bd5b5851c',
 '7ba3e147-3baf-4484-b664-c02509f90977',
 '9e6b6c0e-0273-5b08-bd9a-39c190c9c3f6',
 'a22c86d8-2d7a-553b-bea4-fe98a989205f',
 'bb18aa7e-805b-57fe-986e-0109ac55c035',
 'faaa5d13-c2f8-576b-855f-489fe0907ba7',
 'feaa2f52-925d-5f4a-ab60-0eaf01ea5b55',
 '3b43cc9f-46fd-5614-9428-e67d02a494a3',
 'a8ba96d1-ddd5-50ae-8ccb-b566b65bfb00',
 'aca68895-709f-4180-bb3f-2775ca7f52ca',
 '04581f2e-a203-5b79-a396-ce1dda664581',
 '1cdc1539-2c6d-400d-841a-3ad7ab577053',
 '43871d08-98cd-50d2-af6a-62fc7b7ce15d',
 'b9813984-a258-4be8-b835-2634e8aa555f',
 'e9cd38b0-82f8-50ca-aa3f-9ca7eaa5da7d',
 'fc4dd03f-de98-50f4-9a4c-77d5f135ea1e',
 '030cc1a9-f7e9-40fd-bb20-401b5b036084',
 '2c1a883e-e85d-596c-bf9b-94fdfa852646',
 '3fb575e0-a9a1-5834-a227-5cdcf8315044',
 '4d5e8de6-d62f-5370-a641-747cea440594',
 '5a35eb28-0608-57f6-b9a3-d20528c10d54',
 '5d776670-55e8-5edc-a9ea-d444504e765d',
 '84cee52a-0588-5b66-8b09-af06e04b90d8',
 '8ae59014-40e7-5783-9b74-099684ad6538',
 'cb082f6a-0d2e-5baf-9879-92997bb7cba1',
 'cee6b359-8ed6-401b-b521-5e0461610f41',
 '2ae5661e-4edf-426b-8101-1cd3b9f1c6c8',
 '4cc19d58-5174-564c-a1e2-497ce6970b44',
 '6fcb3683-eeec-5064-8b52-ee5f75866e75',
 '87e7ff28-deeb-5c3d-b8dd-14884a4c5904',
 '42c07023-4a9a-502e-a078-418440a181b8',
 '50f30567-7456-40b1-908b-fb806afad08e',
 '7cd228a8-0907-5ace-95fd-0e83cf959c1e',
 '90ba688f-5a79-492a-9318-7148fff39d39',
 'f0357406-9f02-598e-9c67-ffbcb3e75dfc',
 '0cdad0d3-1e7f-5add-8142-9d132379156f',
 '283746e9-7e35-416f-9486-7d0a4bd1ab7f',
 '30132015-0fd9-499a-8a49-65b64df19fbd',
 '7a892314-7125-5da2-98a9-b298a445de7d',
 '7c4d9b1c-9ad4-4534-9fe7-4c6044a084d0',
 '8c90781d-4624-4e83-b705-1f3a1a1fbb50') then
   return public.pypath_grade_original(topic,method,answers);
 end if;
 select * into spec from pypath_private.assessments t where t.topic=$1;
 if not found then raise exception 'Assessment not configured'; end if;
 if method='quiz' then
   if jsonb_array_length(answers)<>5 or exists(
     select from jsonb_array_elements(answers) v where v::text not in ('0','1','2')
   ) then return false; end if;
   select count(*) into hits from generate_series(0,4) i where answers->i=spec.keys->i;
   if hits*100<5*80 then return false; end if;
 elsif method='exercise' then
   if answers is distinct from spec.outputs then return false; end if;
 else return false; end if;
 insert into public.pypath_awards(learner,lesson_id,recipient,basis)
 values(who,topic,'',method) on conflict do nothing;
 return true;
end $$;
revoke all on function public.pypath_inputs(uuid),public.pypath_grade(uuid,text,jsonb) from public,anon;
grant execute on function public.pypath_inputs(uuid),public.pypath_grade(uuid,text,jsonb) to authenticated;
