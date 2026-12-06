begin;
create table public.push_subscriptions(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 endpoint text not null unique check(char_length(endpoint)<=2048 and endpoint ~ '^https://(fcm[.]googleapis[.]com|updates[.]push[.]services[.]mozilla[.]com|web[.]push[.]apple[.]com)/[^[:space:]#]+$'),
 p256dh text not null check(p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
 auth_secret text not null check(auth_secret ~ '^[A-Za-z0-9_-]{20,30}$'),
 created_at timestamptz not null default now());
create index push_subscriptions_user_idx on public.push_subscriptions(user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public,anon,authenticated;
grant select,insert(endpoint,p256dh,auth_secret),delete on public.push_subscriptions to authenticated;
grant select,delete on public.push_subscriptions to service_role;
create policy push_own_read on public.push_subscriptions for select to authenticated using(user_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy push_own_insert on public.push_subscriptions for insert to authenticated with check(user_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy push_own_delete on public.push_subscriptions for delete to authenticated using(user_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create trigger push_subscriptions_rate before insert on public.push_subscriptions for each row execute function azad_private.enforce_write_limit('4');
create function azad_private.cap_push_devices() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text,2));
 if (select count(*) from public.push_subscriptions where user_id=new.user_id)>=5 then raise exception 'push device limit' using errcode='P0001';end if;return new;
end $$;
revoke all on function azad_private.cap_push_devices() from public,anon,authenticated;
create trigger push_devices_cap before insert on public.push_subscriptions for each row execute function azad_private.cap_push_devices();
create table azad_private.push_jobs(
 subscription_id uuid primary key references public.push_subscriptions(id) on delete cascade,
 due_at timestamptz not null default now());
alter table azad_private.push_jobs enable row level security;
revoke all on azad_private.push_jobs from public,anon,authenticated;
grant select,delete on azad_private.push_jobs to service_role;
create function azad_private.enqueue_push() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into azad_private.push_jobs(subscription_id,due_at)
 select id,now() from public.push_subscriptions where user_id=new.user_id
 on conflict(subscription_id) do nothing;
 return new;
end $$;
revoke all on function azad_private.enqueue_push() from public,anon,authenticated;
create trigger queue_notification_push after insert on public.notifications for each row execute function azad_private.enqueue_push();
-- At-most-once generic notification hints. The durable notification remains in-app.
create function public.claim_push_jobs() returns table(subscription_id uuid,endpoint text,p256dh text,auth_secret text)
language sql security invoker set search_path='' as $$
 with batch as (select j.subscription_id from azad_private.push_jobs j where j.due_at<=now() order by j.due_at limit 20 for update skip locked),
 taken as (delete from azad_private.push_jobs j using batch b where j.subscription_id=b.subscription_id returning j.subscription_id)
 select s.id,s.endpoint,s.p256dh,s.auth_secret from taken t join public.push_subscriptions s on s.id=t.subscription_id
$$;
revoke all on function public.claim_push_jobs() from public,anon,authenticated;
grant execute on function public.claim_push_jobs() to service_role;
commit;