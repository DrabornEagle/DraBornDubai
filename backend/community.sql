-- Separate PII and staff access from the listing feed. Admin grants are server-side only.
create table public.dbd_admins(user_id uuid primary key references auth.users(id) on delete cascade);
create table public.dbd_members(
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 first_name text not null check(char_length(trim(first_name)) between 2 and 48 and first_name !~ '[0-9]'),
 last_name text not null check(char_length(trim(last_name)) between 2 and 48 and last_name !~ '[0-9]'),
 phone text not null check (phone ~ '^[+][1-9][0-9]{7,14}$'),
 in_group boolean not null,
 joined_at timestamptz default now() not null
);
create table public.dbd_moderation(
 user_id uuid primary key references public.dbd_members(user_id) on delete cascade,
 status text not null check(status in ('checked','suspended','active'))
);
create table public.dbd_community(
 id int primary key default 1 check(id=1),
 invite text not null default '' check(invite='' or invite ~ '^https://chat[.]whatsapp[.]com/[A-Za-z0-9_-]{16,40}$')
);
insert into public.dbd_community default values;
create table public.dbd_support(
 id uuid primary key default gen_random_uuid(),
 member_id uuid not null default auth.uid() references public.dbd_members(user_id) on delete cascade,
 sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 body text not null check(char_length(trim(body)) between 1 and 1200),
 created_at timestamptz not null default now()
);
create index dbd_support_member on public.dbd_support(member_id,created_at desc);
create index dbd_support_sender on public.dbd_support(sender_id,created_at desc);
create index dbd_members_phone on public.dbd_members(phone);
do $setup$
declare t text;
begin
 foreach t in array array['dbd_admins','dbd_members','dbd_moderation','dbd_community','dbd_support'] loop
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on public.%I from public,anon,authenticated',t);
   execute format('grant all on public.%I to service_role',t);
   execute format('grant select on public.%I to authenticated',t);
 end loop;
end $setup$;
grant insert(first_name,last_name,phone,in_group),update(in_group) on public.dbd_members to authenticated;
grant insert,update on public.dbd_moderation to authenticated;
grant update(invite) on public.dbd_community to authenticated;
grant insert(body,member_id) on public.dbd_support to authenticated;
grant select,delete on public.dbd_reports to authenticated;
grant update(hidden) on public.dbd_posts to authenticated;

create policy dbd_admin_self on public.dbd_admins for select to authenticated using (user_id=(select auth.uid()));
create policy dbd_profile_read on public.dbd_members for select to authenticated
 using(user_id=(select auth.uid()) or exists(select from public.dbd_admins));
create policy dbd_register on public.dbd_members for insert to authenticated with check(user_id=(select auth.uid()));
create policy dbd_group_change on public.dbd_members for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy dbd_status_read on public.dbd_moderation for select to authenticated using(true);
create policy dbd_status_new on public.dbd_moderation for insert to authenticated with check(exists(select from public.dbd_admins));
create policy dbd_status_update on public.dbd_moderation for update to authenticated using(exists(select from public.dbd_admins)) with check(exists(select from public.dbd_admins));
create policy dbd_link_read on public.dbd_community for select to authenticated using(exists(select from public.dbd_members where user_id=(select auth.uid())));
create policy dbd_link_change on public.dbd_community for update to authenticated using(exists(select from public.dbd_admins)) with check(exists(select from public.dbd_admins));
create policy dbd_help_read on public.dbd_support for select to authenticated
 using(member_id=(select auth.uid()) or exists(select from public.dbd_admins));
create policy dbd_help_write on public.dbd_support for insert to authenticated
 with check(sender_id=(select auth.uid()) and (member_id=(select auth.uid()) or exists(select from public.dbd_admins)));
create policy dbd_reports_read on public.dbd_reports for select to authenticated using(exists(select from public.dbd_admins));
create policy dbd_reports_done on public.dbd_reports for delete to authenticated using(exists(select from public.dbd_admins));
create policy dbd_post_admin on public.dbd_posts for select to authenticated using(exists(select from public.dbd_admins));
create policy dbd_moderate on public.dbd_posts for update to authenticated using(exists(select from public.dbd_admins)) with check(exists(select from public.dbd_admins));

-- Enforce completed private profile and moderation at the database boundary.
do $limits$
declare t text;
begin
 foreach t in array array['dbd_posts','dbd_threads','dbd_messages','dbd_reports'] loop
  execute format('create policy dbd_member_only on public.%I as restrictive for insert to authenticated with check(exists(select from public.dbd_members where user_id=(select auth.uid())) and not exists(select from public.dbd_moderation where user_id=(select auth.uid()) and status=''suspended''))',t);
 end loop;
end $limits$;
create policy dbd_no_suspended_edits on public.dbd_posts as restrictive for update to authenticated with check(not exists(select from public.dbd_moderation where user_id=(select auth.uid()) and status='suspended'));
create policy dbd_seller_name on public.dbd_posts as restrictive for insert to authenticated with check(author=(select nickname from public.dbd_settings where user_id=(select auth.uid())));
create policy dbd_guest_name on public.dbd_threads as restrictive for insert to authenticated with check(guest=(select nickname from public.dbd_settings where user_id=(select auth.uid())));
alter policy dbd_image_upload on storage.objects with check (bucket_id='dbd-listings' and name ~ ('^'||(select auth.uid())::text||'/[a-f0-9-]{36}[.]jpg$') and exists(select from public.dbd_members where user_id=(select auth.uid())) and not exists(select from public.dbd_moderation where user_id=(select auth.uid()) and status='suspended'));

create function public.dbd_support_limit() returns trigger language plpgsql security invoker set search_path='' as $body$
begin
 if (select count(*) from public.dbd_support where sender_id=new.sender_id and created_at>now()-interval '1 minute')>=12 then raise exception 'message_limit'; end if;
 return new;
end $body$;
create trigger dbd_support_rate before insert on public.dbd_support for each row execute function public.dbd_support_limit();
revoke execute on function public.dbd_support_limit() from public,anon,authenticated;
alter publication supabase_realtime add table public.dbd_support, public.dbd_community, public.dbd_moderation;
