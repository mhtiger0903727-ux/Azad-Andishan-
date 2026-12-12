begin;
create table public.appearance_preferences(
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 theme text not null default 'neon' check(theme in ('neon','light','forest','violet','ocean','sand','system')),
 layout text not null default 'classic' check(layout in ('classic','compact','magazine','soft')),
 text_size text not null default 'normal' check(text_size in ('normal','large','larger'))
);
alter table public.appearance_preferences enable row level security;
revoke all on public.appearance_preferences from public,anon,authenticated;
grant select on public.appearance_preferences to authenticated;
grant insert(user_id,theme,layout,text_size),update(user_id,theme,layout,text_size) on public.appearance_preferences to authenticated;
create policy appearance_own_read on public.appearance_preferences for select to authenticated using(user_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy appearance_own_insert on public.appearance_preferences for insert to authenticated with check(user_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy appearance_own_update on public.appearance_preferences for update to authenticated using(user_id=(select auth.uid()) and (select azad_private.session_ok(true))) with check(user_id=(select auth.uid()) and (select azad_private.session_ok(true)));
commit;