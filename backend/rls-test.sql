-- Roll back every row. Only opaque IDs are used inside this transaction.
begin;
do $test$
declare ids uuid[]; post uuid; chat uuid; cnt int;
begin
 select array_agg(id) into ids from (select id from auth.users where id not in (select user_id from public.dbd_admins union select user_id from public.dbd_members union select user_id from public.dbd_settings) limit 3) as u;
 if coalesce(cardinality(ids),0)<3 then raise exception 'Need three fixture IDs'; end if;
 insert into public.dbd_members(user_id,first_name,last_name,phone,in_group) select x,'Test','Fixture','+12025550123',false from unnest(ids) x;
 insert into public.dbd_settings(user_id,nickname,cities) select x,'Test',array['AE:Dubai'] from unnest(ids) x;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 insert into public.dbd_posts(author,kind,category,title,body,cities,currency)
 values ('Test','offer','home','Test apartment','Transaction only',array['AE:Dubai'],'AED') returning id into post;
 perform set_config('request.jwt.claim.sub',ids[2]::text,true);
 insert into public.dbd_support(body) values('Private request');
 if exists(select 1 from public.dbd_members where user_id=ids[1]) then raise exception 'PII disclosure'; end if;
 update public.dbd_community set invite='';
 if found then raise exception 'Invite'; end if;
 update public.dbd_posts set title='Illegal change' where id=post;
 get diagnostics cnt = row_count;
 if cnt<>0 then raise exception 'Foreign update'; end if;
 insert into public.dbd_threads(post_id,owner_id,guest) values(post,ids[1],'Test') returning id into chat;
 insert into public.dbd_messages(thread_id,body) values(chat,'Fixture');
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 if (select count(*) from public.dbd_messages where thread_id=chat)<>1 then raise exception 'Missing message'; end if;
 perform set_config('request.jwt.claim.sub',ids[3]::text,true);
 if exists(select from public.dbd_support where member_id=ids[2]) then raise exception 'Private support exposed'; end if;
 if exists(select from public.dbd_messages where thread_id=chat) then raise exception 'Third party read'; end if;
 begin
  insert into public.dbd_messages(thread_id,body) values (chat,'Spoof');
  raise exception 'Third party sent';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',ids[1]::text,true);
 insert into public.dbd_blocks(blocked) values(ids[2]);
 if exists(select from public.dbd_messages where thread_id=chat) then raise exception 'Block failed'; end if;
 update public.dbd_posts set closed=true where id=post;
 set local role anon;
 perform set_config('request.jwt.claim.sub','',true);
 if exists(select from public.dbd_posts where id=post) then raise exception 'Closed post'; end if;
end $test$;
select 'RLS checks passed' as status;
rollback;

