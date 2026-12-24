-- DraBornDubai v0.1. Standalone additions to the shared project.
create table public.dbd_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  nickname text not null check(char_length(trim(nickname)) between 2 and 36),
  cities text[] not null check(cardinality(cities) between 1 and 16 and octet_length(cities::text)<1400),
  saved text[] not null default '{}' check(cardinality(saved)<=1000 and octet_length(saved::text)<44000)
);
create table public.dbd_posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author text not null check(char_length(trim(author)) between 2 and 36),
  kind text not null check (kind in ('want','offer')),
  category text not null check(category in ('home','car','job','service','taxi','event','shop','class','market','money','community','other')),
  title text not null check(char_length(trim(title)) between 5 and 94),
  body text not null check(char_length(trim(body)) between 12 and 2200),
  cities text[] not null check(cardinality(cities) between 1 and 16 and octet_length(cities::text)<1400 and array_ndims(cities)=1 and array_position(cities,null) is null),
  area text not null default '' check(char_length(area)<=60),
  price numeric(13,2) check (price>=0 and price < 100000000000),
  currency text not null check(currency ~ '^[A-Z]{3}$'),
  unit text not null default '' check(char_length(unit)<16),
  extra text not null default '' check(char_length(extra)<=100),
  photos text[] not null default '{}' check (cardinality(photos)<=3 and octet_length(photos::text)<500),
  urgent boolean not null default false,
  closed boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  check(category <> 'money' or (kind='want' and price is null)),
  check((title || ' ' || body || ' ' || author || ' ' || area || ' ' || extra) !~ '([0-9][ .()-]*){10,}')
);
create index dbd_by_owner on public.dbd_posts(owner_id,created_at desc);
create index dbd_by_city on public.dbd_posts using gin(cities);
create index dbd_by_date on public.dbd_posts(created_at desc) where not closed and not hidden;

create table public.dbd_blocks (
  user_id uuid default auth.uid() references auth.users(id) on delete cascade,
  blocked uuid references auth.users(id) on delete cascade,
  primary key(user_id,blocked), check(blocked<>user_id)
);
create index dbd_by_blocked on public.dbd_blocks(blocked);
create table public.dbd_threads (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.dbd_posts(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  guest_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  guest text not null check (char_length(trim(guest)) between 2 and 36),
  created_at timestamptz not null default now(),
  unique(post_id,guest_id), check(guest_id<>owner_id)
);
create index dbd_inbox_owner on public.dbd_threads(owner_id);
create index dbd_inbox_guest on public.dbd_threads(guest_id);
create table public.dbd_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.dbd_threads(id) on delete cascade,
  sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check(char_length(trim(body)) between 1 and 1200),
  created_at timestamptz not null default now()
);
create index dbd_thread_date on public.dbd_messages(thread_id,created_at desc);
create index dbd_sender_date on public.dbd_messages(sender_id,created_at desc);
create table public.dbd_reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null default auth.uid() references auth.users(id) on delete cascade,
  post_id uuid not null references public.dbd_posts(id) on delete cascade,
  reason text not null check(char_length(trim(reason)) between 3 and 500),
  created_at timestamptz not null default now(),
  unique(reporter,post_id)
);
create index dbd_reports_post on public.dbd_reports(post_id);

do $setup$
declare t text;
begin
  foreach t in array array['dbd_posts','dbd_settings','dbd_blocks','dbd_threads','dbd_messages','dbd_reports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant all on public.%I to service_role',t);
  end loop;
end $setup$;
grant select on public.dbd_posts to anon,authenticated;
grant insert(author,kind,category,title,body,cities,area,price,currency,unit,extra,photos,urgent),
  update(author,kind,category,title,body,cities,area,price,currency,unit,extra,photos,urgent,closed),delete on public.dbd_posts to authenticated;
grant select,insert,update,delete on public.dbd_settings to authenticated;
grant select,insert,delete on public.dbd_blocks to authenticated;
grant select,insert(post_id,owner_id,guest) on public.dbd_threads to authenticated;
grant select,insert(thread_id,body) on public.dbd_messages to authenticated;
grant insert(post_id,reason) on public.dbd_reports to authenticated;

create policy dbd_own_settings on public.dbd_settings to authenticated
 using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy dbd_view_posts on public.dbd_posts for select to anon, authenticated
 using (not hidden and (not closed or owner_id=(select auth.uid())));
create policy dbd_publish on public.dbd_posts for insert to authenticated with check (owner_id=(select auth.uid()));
create policy dbd_change on public.dbd_posts for update to authenticated
 using(owner_id=(select auth.uid()) and not hidden) with check(owner_id=(select auth.uid()) and not hidden);
create policy dbd_remove on public.dbd_posts for delete to authenticated using(owner_id=(select auth.uid()));
create policy dbd_block_read on public.dbd_blocks for select to authenticated
 using((select auth.uid()) in (user_id,blocked));
create policy dbd_block_add on public.dbd_blocks for insert to authenticated with check(user_id=(select auth.uid()));
create policy dbd_unblock on public.dbd_blocks for delete to authenticated using(user_id=(select auth.uid()));
create policy dbd_thread_participants on public.dbd_threads for select to authenticated
 using ((select auth.uid()) in (owner_id,guest_id) and not exists(
  select 1 from public.dbd_blocks b where (b.user_id=owner_id and b.blocked=guest_id) or (b.user_id=guest_id and b.blocked=owner_id)));
create policy dbd_create_inquiry on public.dbd_threads for insert to authenticated
 with check (guest_id=(select auth.uid()) and exists(select 1 from public.dbd_posts p
 where p.id=post_id and p.owner_id=dbd_threads.owner_id and not p.closed and not p.hidden)
 and not exists(select 1 from public.dbd_blocks b where (b.user_id=owner_id and b.blocked=guest_id) or (b.user_id=guest_id and b.blocked=owner_id)));
create policy dbd_read_chat on public.dbd_messages for select to authenticated
 using (exists(select 1 from public.dbd_threads t where t.id=thread_id and (select auth.uid()) in (t.owner_id,t.guest_id)));
create policy dbd_write_chat on public.dbd_messages for insert to authenticated
 with check(sender_id=(select auth.uid()) and exists(select 1 from public.dbd_threads t
 join public.dbd_posts p on p.id=t.post_id where t.id=thread_id and not p.closed and not p.hidden and (select auth.uid()) in (t.owner_id,t.guest_id)));
create policy dbd_flag_post on public.dbd_reports for insert to authenticated
 with check(reporter=(select auth.uid()) and exists(select 1 from public.dbd_posts p where p.id=post_id and p.owner_id<>(select auth.uid())));

create function public.dbd_check_post() returns trigger language plpgsql security invoker set search_path='' as $body$
declare photo text;
begin
 if tg_op='INSERT' and (select count(*) from public.dbd_posts where owner_id=new.owner_id and created_at>now()-interval '1 hour')>=10 then
   raise exception 'post_limit';
 end if;
 foreach photo in array new.photos loop
   if photo is null or photo !~ ('^'||new.owner_id::text||'/[a-f0-9-]{36}[.]jpg$') then raise exception 'bad_photo'; end if;
 end loop;
 return new;
end $body$;
create trigger dbd_check_before_post before insert or update on public.dbd_posts for each row execute function public.dbd_check_post();
create function public.dbd_check_message() returns trigger language plpgsql security invoker set search_path='' as $body$
begin
 if (select count(*) from public.dbd_messages where sender_id=new.sender_id and created_at>now()-interval '1 minute')>=30 then raise exception 'message_limit'; end if;
 return new;
end $body$;
create trigger dbd_before_send before insert on public.dbd_messages for each row execute function public.dbd_check_message();
revoke execute on function public.dbd_check_post(),public.dbd_check_message() from public,anon,authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values ('dbd-listings','dbd-listings',true,1048576,array['image/jpeg']);
create policy dbd_image_upload on storage.objects for insert to authenticated
 with check (bucket_id='dbd-listings' and name ~ ('^'||(select auth.uid())::text||'/[a-f0-9-]{36}[.]jpg$'));
create policy dbd_image_own on storage.objects for select to authenticated
 using (bucket_id='dbd-listings' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy dbd_image_remove on storage.objects for delete to authenticated
 using (bucket_id='dbd-listings' and (storage.foldername(name))[1]=(select auth.uid())::text);
alter publication supabase_realtime add table public.dbd_posts, public.dbd_settings, public.dbd_threads, public.dbd_messages;
