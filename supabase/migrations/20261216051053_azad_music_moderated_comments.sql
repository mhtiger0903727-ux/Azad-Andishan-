create table public.music_comments (
 id uuid primary key default gen_random_uuid(),
 track_id uuid not null references public.music_tracks(id) on delete cascade,
 display_name text not null check(char_length(btrim(display_name)) between 1 and 60),
 body text not null check(char_length(btrim(body)) between 1 and 1000),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create index music_comments_track_status_date on public.music_comments(track_id,status,created_at desc);
create index music_comments_moderation_date on public.music_comments(status,created_at desc);
alter table public.music_comments enable row level security;
revoke all on public.music_comments from public,anon,authenticated;
grant select on public.music_comments to anon,authenticated;
grant update(status) on public.music_comments to authenticated;
create policy music_comments_public_read on public.music_comments for select to anon,authenticated using(status='approved' and exists(select 1 from public.music_tracks t where t.id=track_id and t.published));
create policy music_comments_owner_read on public.music_comments for select to authenticated using((select azad_private.owner_access()));
create policy music_comments_owner_moderate on public.music_comments for update to authenticated using((select azad_private.owner_access())) with check((select azad_private.owner_access()));
create table azad_private.music_comment_limits (
 track_id uuid primary key references public.music_tracks(id) on delete cascade,
 window_start timestamptz not null default now(),
 hits integer not null default 0 check(hits between 0 and 20)
);
alter table azad_private.music_comment_limits enable row level security;
revoke all on azad_private.music_comment_limits from public,anon,authenticated;
create function azad_private.submit_music_comment(p_track uuid,p_name text,p_body text) returns uuid
language plpgsql security definer set search_path='' as $$
declare c uuid; n integer;
begin
 if p_name is null or p_body is null or char_length(btrim(p_name)) not between 1 and 60 or char_length(btrim(p_body)) not between 1 and 1000 then raise exception 'invalid comment' using errcode='22023';end if;
 perform 1 from public.music_tracks where id=p_track and published for share;
 if not found then return null;end if;
 insert into azad_private.music_comment_limits as l(track_id,window_start,hits) values(p_track,now(),1)
 on conflict(track_id) do update set window_start=case when l.window_start<=now()-interval '1 minute' then now() else l.window_start end,hits=case when l.window_start<=now()-interval '1 minute' then 1 else l.hits+1 end
 where l.window_start<=now()-interval '1 minute' or l.hits<20 returning hits into n;
 if n is null then raise exception 'comment rate limit' using errcode='P0001';end if;
 insert into public.music_comments(track_id,display_name,body,status) values(p_track,btrim(p_name),btrim(p_body),'pending') returning id into c;
 return c;
end;$$;
create function public.submit_music_comment(p_track uuid,p_name text,p_body text) returns uuid language sql set search_path='' begin atomic select azad_private.submit_music_comment(p_track,p_name,p_body); end;
revoke all on function azad_private.submit_music_comment(uuid,text,text),public.submit_music_comment(uuid,text,text) from public,anon,authenticated;
grant execute on function azad_private.submit_music_comment(uuid,text,text),public.submit_music_comment(uuid,text,text) to anon,authenticated;