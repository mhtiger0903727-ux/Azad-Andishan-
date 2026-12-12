begin;
create table azad_private.welcome_email_jobs(
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 attempts integer not null default 0 check(attempts>=0),
 sent_at timestamptz,
 last_error text check(last_error is null or char_length(last_error)<=100)
);
alter table azad_private.welcome_email_jobs enable row level security;
revoke all on azad_private.welcome_email_jobs from public,anon,authenticated;
grant select,update on azad_private.welcome_email_jobs to service_role;
create function azad_private.enqueue_welcome_email() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from auth.users u where u.id=new.id and u.email_confirmed_at is not null and not u.is_anonymous and u.deleted_at is null) then
 insert into azad_private.welcome_email_jobs(user_id) values(new.id) on conflict(user_id) do nothing;
 end if;
 return new;
end;$$;
revoke all on function azad_private.enqueue_welcome_email() from public,anon,authenticated;
create trigger enqueue_welcome_email after insert on public.profiles for each row execute function azad_private.enqueue_welcome_email();
commit;