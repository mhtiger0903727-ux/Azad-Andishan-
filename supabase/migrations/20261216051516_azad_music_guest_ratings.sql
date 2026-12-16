create table azad_private.music_guest_ratings (
 track_id uuid not null references public.music_tracks(id) on delete cascade,
 visitor_hash bytea not null check(octet_length(visitor_hash)=32),
 stars smallint not null check(stars between 1 and 5),
 updated_at timestamptz not null default now(),
 primary key(track_id,visitor_hash)
);
create table azad_private.music_rating_totals (
 track_id uuid primary key references public.music_tracks(id) on delete cascade,
 vote_count bigint not null default 0 check(vote_count>=0),
 star_sum bigint not null default 0 check(star_sum>=vote_count and star_sum<=vote_count*5),
 window_start timestamptz not null default now(),
 window_count integer not null default 0 check(window_count between 0 and 60)
);
alter table azad_private.music_guest_ratings enable row level security;
alter table azad_private.music_rating_totals enable row level security;
revoke all on azad_private.music_guest_ratings,azad_private.music_rating_totals from public,anon,authenticated;
create function azad_private.music_rating_state(p_tracks uuid[],p_token text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare h bytea;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' or coalesce(cardinality(p_tracks),0)>100 then raise exception 'invalid request' using errcode='22023';end if;
 h:=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8'));
 return coalesce((select jsonb_agg(jsonb_build_object('track_id',t.id,'vote_count',coalesce(s.vote_count,0),'average',round(s.star_sum::numeric/nullif(s.vote_count,0),2),'my_stars',r.stars)) from public.music_tracks t left join azad_private.music_rating_totals s on s.track_id=t.id left join azad_private.music_guest_ratings r on r.track_id=t.id and r.visitor_hash=h where t.published and t.id=any(p_tracks)),'[]'::jsonb);
end;$$;
create function azad_private.music_set_rating(p_track uuid,p_token text,p_stars integer) returns jsonb language plpgsql security definer set search_path='' as $$
declare h bytea; old_stars smallint; s azad_private.music_rating_totals%rowtype;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' or p_stars is null or p_stars not between 1 and 5 then raise exception 'invalid rating' using errcode='22023';end if;
 perform 1 from public.music_tracks where id=p_track and published for share;
 if not found then return null;end if;
 h:=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8'));
 insert into azad_private.music_rating_totals(track_id) values(p_track) on conflict do nothing;
 select * into s from azad_private.music_rating_totals where track_id=p_track for update;
 select stars into old_stars from azad_private.music_guest_ratings where track_id=p_track and visitor_hash=h;
 if old_stars is distinct from p_stars then
   if s.window_start<=now()-interval '1 minute' then s.window_start:=now();s.window_count:=0;end if;
   if s.window_count>=60 then raise exception 'rating rate limit' using errcode='P0001';end if;
   insert into azad_private.music_guest_ratings(track_id,visitor_hash,stars) values(p_track,h,p_stars) on conflict(track_id,visitor_hash) do update set stars=excluded.stars,updated_at=now();
   update azad_private.music_rating_totals set vote_count=s.vote_count+case when old_stars is null then 1 else 0 end,star_sum=s.star_sum+p_stars-coalesce(old_stars,0),window_start=s.window_start,window_count=s.window_count+1 where track_id=p_track returning * into s;
 end if;
 return jsonb_build_object('track_id',p_track,'vote_count',s.vote_count,'average',round(s.star_sum::numeric/nullif(s.vote_count,0),2),'my_stars',p_stars);
end;$$;
create function public.music_rating_state(p_tracks uuid[],p_token text) returns jsonb language sql stable set search_path='' begin atomic select azad_private.music_rating_state(p_tracks,p_token); end;
create function public.music_set_rating(p_track uuid,p_token text,p_stars integer) returns jsonb language sql set search_path='' begin atomic select azad_private.music_set_rating(p_track,p_token,p_stars); end;
revoke all on function azad_private.music_rating_state(uuid[],text),azad_private.music_set_rating(uuid,text,integer),public.music_rating_state(uuid[],text),public.music_set_rating(uuid,text,integer) from public,anon,authenticated;
grant execute on function azad_private.music_rating_state(uuid[],text),azad_private.music_set_rating(uuid,text,integer),public.music_rating_state(uuid[],text),public.music_set_rating(uuid,text,integer) to anon,authenticated;