create table azad_private.music_guest_likes (
 track_id uuid not null references public.music_tracks(id) on delete cascade,
 visitor_hash bytea not null check(octet_length(visitor_hash)=32),
 primary key(track_id,visitor_hash)
);
create table azad_private.music_like_totals (
 track_id uuid primary key references public.music_tracks(id) on delete cascade,
 like_count bigint not null default 0 check(like_count>=0),
 window_start timestamptz not null default now(),
 window_count integer not null default 0 check(window_count between 0 and 60)
);
alter table azad_private.music_guest_likes enable row level security;
alter table azad_private.music_like_totals enable row level security;
revoke all on azad_private.music_guest_likes,azad_private.music_like_totals from public,anon,authenticated;
create function azad_private.music_guest_like_state(p_tracks uuid[],p_token text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare h bytea;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' or coalesce(cardinality(p_tracks),0)>100 then raise exception 'invalid request' using errcode='22023';end if;
 h:=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8'));
 return coalesce((select jsonb_agg(jsonb_build_object('track_id',t.id,'like_count',coalesce(s.like_count,0),'liked',exists(select 1 from azad_private.music_guest_likes l where l.track_id=t.id and l.visitor_hash=h))) from public.music_tracks t left join azad_private.music_like_totals s on s.track_id=t.id where t.published and t.id=any(p_tracks)),'[]'::jsonb);
end;$$;
create function azad_private.music_set_guest_like(p_track uuid,p_token text,p_liked boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare h bytea; old_liked boolean; s azad_private.music_like_totals%rowtype;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' or p_liked is null then raise exception 'invalid request' using errcode='22023';end if;
 perform 1 from public.music_tracks where id=p_track and published for share;
 if not found then return null;end if;
 h:=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8'));
 insert into azad_private.music_like_totals(track_id) values(p_track) on conflict do nothing;
 select * into s from azad_private.music_like_totals where track_id=p_track for update;
 select exists(select 1 from azad_private.music_guest_likes where track_id=p_track and visitor_hash=h) into old_liked;
 if old_liked is distinct from p_liked then
   if s.window_start<=now()-interval '1 minute' then s.window_start:=now();s.window_count:=0;end if;
   if s.window_count>=60 then raise exception 'like rate limit' using errcode='P0001';end if;
   if p_liked then insert into azad_private.music_guest_likes values(p_track,h);else delete from azad_private.music_guest_likes where track_id=p_track and visitor_hash=h;end if;
   update azad_private.music_like_totals set like_count=s.like_count+case when p_liked then 1 else -1 end,window_start=s.window_start,window_count=s.window_count+1 where track_id=p_track returning * into s;
 end if;
 return jsonb_build_object('track_id',p_track,'like_count',s.like_count,'liked',p_liked);
end;$$;
create function public.music_guest_like_state(p_tracks uuid[],p_token text) returns jsonb language sql stable set search_path='' begin atomic select azad_private.music_guest_like_state(p_tracks,p_token); end;
create function public.music_set_guest_like(p_track uuid,p_token text,p_liked boolean) returns jsonb language sql set search_path='' begin atomic select azad_private.music_set_guest_like(p_track,p_token,p_liked); end;
revoke all on function azad_private.music_guest_like_state(uuid[],text),azad_private.music_set_guest_like(uuid,text,boolean),public.music_guest_like_state(uuid[],text),public.music_set_guest_like(uuid,text,boolean) from public,anon,authenticated;
grant execute on function azad_private.music_guest_like_state(uuid[],text),azad_private.music_set_guest_like(uuid,text,boolean),public.music_guest_like_state(uuid[],text),public.music_set_guest_like(uuid,text,boolean) to anon,authenticated;