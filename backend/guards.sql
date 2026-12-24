alter table public.dbd_settings add constraint dbd_handle_format check(nickname !~ '([0-9][ .()-]*){5,}' and nickname !~* '(https?:|@|www[.])' and array_ndims(cities)=1 and array_position(cities,null) is null and (cardinality(saved)=0 or (array_ndims(saved)=1 and array_position(saved,null) is null)));
alter table public.dbd_posts add constraint dbd_photo_list check(cardinality(photos)=0 or array_ndims(photos)=1);
create policy dbd_real_name_update on public.dbd_posts as restrictive for update to authenticated
 with check (exists(select from public.dbd_admins) or author=(select nickname from public.dbd_settings where user_id=(select auth.uid())));
create policy dbd_ban_contact on public.dbd_threads as restrictive for insert to authenticated
 with check(not exists(select from public.dbd_moderation m where m.user_id=owner_id and m.status='suspended'));
create policy dbd_reported_recipient on public.dbd_messages as restrictive for insert to authenticated
 with check(not exists(select from public.dbd_threads t join public.dbd_moderation m on m.user_id in (t.owner_id,t.guest_id) where t.id=thread_id and m.status='suspended'));
