-- Additive rollout. Apply only after preview tests and database review.
alter table public.music_tracks
 add column mood text not null default '' check (mood in ('','happy','sad','romantic','calm','energetic')),
 add column featured boolean not null default false,
 add column display_order integer not null default 0 check (display_order between 0 and 100000),
 add column artist_bio text not null default '' check (char_length(artist_bio)<=4000),
 add column album_description text not null default '' check (char_length(album_description)<=4000),
 add column video_url text not null default '' check (char_length(video_url)<=1000 and (video_url='' or video_url ~ '^https://(azadandishan[.]com|ouqojodxcipwfmdywmsb[.]supabase[.]co)/')),
 add column seo_title text not null default '' check (char_length(seo_title)<=160),
 add column seo_description text not null default '' check (char_length(seo_description)<=320),
 add column scheduled_at timestamptz,
 add column announce_release boolean not null default false,
 add constraint music_schedule_state check (scheduled_at is null or (not published and cover_path is not null)),
 add constraint music_announce_state check (not announce_release or scheduled_at is not null);
grant insert(mood,featured,display_order,artist_bio,album_description,video_url,seo_title,seo_description,scheduled_at,announce_release),update(mood,featured,display_order,artist_bio,album_description,video_url,seo_title,seo_description,scheduled_at,announce_release) on public.music_tracks to authenticated;
create index music_tracks_scheduled_idx on public.music_tracks(scheduled_at) where scheduled_at is not null;

create function azad_private.music_upcoming_releases() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('title',title,'artist',artist,'scheduled_at',scheduled_at) order by scheduled_at),'[]'::jsonb) from (select title,artist,scheduled_at from public.music_tracks where not published and announce_release and scheduled_at>now() order by scheduled_at limit 20) q;
$$;
create function public.music_upcoming_releases() returns jsonb language sql stable set search_path='' begin atomic select azad_private.music_upcoming_releases(); end;
revoke all on function azad_private.music_upcoming_releases(),public.music_upcoming_releases() from public,anon,authenticated;
grant execute on function azad_private.music_upcoming_releases(),public.music_upcoming_releases() to anon,authenticated;

create table azad_private.music_daily_stats (
 track_id uuid not null references public.music_tracks(id) on delete cascade, day date not null,
 plays bigint not null default 0 check(plays>=0), downloads bigint not null default 0 check(downloads>=0),
 primary key(track_id,day)
);
create table azad_private.music_play_totals (
 track_id uuid primary key references public.music_tracks(id) on delete cascade,
 play_count bigint not null default 0 check(play_count>=0),
 window_start timestamptz not null default now(), window_count integer not null default 0 check(window_count between 0 and 120)
);
create table azad_private.music_play_seen (
 track_id uuid not null references public.music_tracks(id) on delete cascade, visitor_hash bytea not null check(octet_length(visitor_hash)=32),
 last_seen timestamptz not null, primary key(track_id,visitor_hash)
);
create table azad_private.music_visit_seen (
 day date not null, visitor_hash bytea not null check(octet_length(visitor_hash)=32), primary key(day,visitor_hash)
);
create table azad_private.music_country_visits (
 day date not null, country text not null check(country ~ '^[A-Z]{2}$'), visits bigint not null default 0 check(visits>=0),
 primary key(day,country)
);
create table azad_private.music_visit_limit (
 minute timestamptz primary key, hits integer not null check(hits between 1 and 240)
);
alter table azad_private.music_daily_stats enable row level security;
alter table azad_private.music_play_totals enable row level security;
alter table azad_private.music_play_seen enable row level security;
alter table azad_private.music_visit_seen enable row level security;
alter table azad_private.music_country_visits enable row level security;
alter table azad_private.music_visit_limit enable row level security;
revoke all on azad_private.music_daily_stats,azad_private.music_play_totals,azad_private.music_play_seen,azad_private.music_visit_seen,azad_private.music_country_visits,azad_private.music_visit_limit from public,anon,authenticated;

create function azad_private.music_record_play(p_track uuid,p_token text) returns bigint language plpgsql security definer set search_path='' as $$
declare h bytea; s azad_private.music_play_totals%rowtype;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'invalid token' using errcode='22023';end if;
 perform 1 from public.music_tracks where id=p_track and published for share;
 if not found then return null;end if;
 h:=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8'));
 insert into azad_private.music_play_totals(track_id) values(p_track) on conflict do nothing;
 select * into s from azad_private.music_play_totals where track_id=p_track for update;
 if exists(select 1 from azad_private.music_play_seen where track_id=p_track and visitor_hash=h and last_seen>now()-interval '30 minutes') then return s.play_count;end if;
 if s.window_start<=now()-interval '1 minute' then s.window_start:=now();s.window_count:=0;end if;
 if s.window_count>=120 then return s.play_count;end if;
 insert into azad_private.music_play_seen(track_id,visitor_hash,last_seen) values(p_track,h,now()) on conflict(track_id,visitor_hash) do update set last_seen=excluded.last_seen;
 update azad_private.music_play_totals set play_count=s.play_count+1,window_start=s.window_start,window_count=s.window_count+1 where track_id=p_track returning * into s;
 insert into azad_private.music_daily_stats as d(track_id,day,plays) values(p_track,(now() at time zone 'UTC')::date,1) on conflict(track_id,day) do update set plays=d.plays+1;
 return s.play_count;
end;$$;
create function azad_private.music_play_counts(p_tracks uuid[]) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if coalesce(cardinality(p_tracks),0)>100 then raise exception 'too many tracks' using errcode='22023';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('track_id',t.id,'play_count',coalesce(s.play_count,0))) from public.music_tracks t left join azad_private.music_play_totals s on s.track_id=t.id where t.published and t.id=any(p_tracks)),'[]'::jsonb);
end;$$;
create function azad_private.music_download_daily() returns trigger language plpgsql security definer set search_path='' as $$
declare delta bigint;
begin
 delta:=case when TG_OP='INSERT' then new.download_count else new.download_count-old.download_count end;
 if delta>0 then insert into azad_private.music_daily_stats as d(track_id,day,downloads) values(new.track_id,(now() at time zone 'UTC')::date,delta) on conflict(track_id,day) do update set downloads=d.downloads+excluded.downloads;end if;
 return new;
end;$$;
revoke all on function azad_private.music_download_daily() from public,anon,authenticated;
create trigger music_download_daily after insert or update of download_count on public.music_download_stats for each row execute function azad_private.music_download_daily();

create function azad_private.music_record_visit(p_token text) returns boolean language plpgsql security definer set search_path='' as $$
declare h bytea; country_code text; d date:=(now() at time zone 'UTC')::date; n int;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'invalid token' using errcode='22023';end if;
 h:=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8'));
 if exists(select 1 from azad_private.music_visit_seen where day=d and visitor_hash=h) then return true;end if;
 insert into azad_private.music_visit_limit as l(minute,hits) values(date_trunc('minute',now()),1) on conflict(minute) do update set hits=l.hits+1 where l.hits<240 returning hits into n;
 if n is null then return false;end if;
 insert into azad_private.music_visit_seen(day,visitor_hash) values(d,h) on conflict do nothing;
 if not found then return true;end if;
 country_code:=upper(coalesce((nullif(current_setting('request.headers',true),'')::jsonb)->>'cf-ipcountry','XX'));
 if country_code !~ '^[A-Z]{2}$' then country_code:='XX';end if;
 insert into azad_private.music_country_visits as v(day,country,visits) values(d,country_code,1) on conflict(day,country) do update set visits=v.visits+1;
 return true;
end;$$;
create function azad_private.music_admin_stats() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not azad_private.owner_access() then raise exception 'not authorized' using errcode='42501';end if;
 return jsonb_build_object(
 'daily',coalesce((select jsonb_agg(jsonb_build_object('day',day,'plays',plays,'downloads',downloads) order by day) from (select day,sum(plays) plays,sum(downloads) downloads from azad_private.music_daily_stats where day>=(now() at time zone 'UTC')::date-29 group by day) q),'[]'::jsonb),
 'countries',coalesce((select jsonb_agg(jsonb_build_object('country',country,'visits',visits) order by visits desc) from (select country,sum(visits) visits from azad_private.music_country_visits where day>=(now() at time zone 'UTC')::date-29 group by country) q),'[]'::jsonb),
 'ratings',coalesce((select jsonb_agg(jsonb_build_object('track_id',t.id,'title',t.title,'vote_count',s.vote_count,'average',round(s.star_sum::numeric/nullif(s.vote_count,0),2))) from public.music_tracks t join azad_private.music_rating_totals s on s.track_id=t.id),'[]'::jsonb));
end;$$;
create function azad_private.music_admin_reset_ratings(p_track uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not azad_private.owner_access() then raise exception 'not authorized' using errcode='42501';end if;
 perform 1 from public.music_tracks where id=p_track for share;
 if not found then return false;end if;
 insert into azad_private.music_rating_totals(track_id) values(p_track) on conflict do nothing;
 perform 1 from azad_private.music_rating_totals where track_id=p_track for update;
 delete from azad_private.music_guest_ratings where track_id=p_track;
 update azad_private.music_rating_totals set vote_count=0,star_sum=0 where track_id=p_track;
 return true;
end;$$;

create function public.music_record_play(p_track uuid,p_token text) returns bigint language sql set search_path='' begin atomic select azad_private.music_record_play(p_track,p_token); end;
create function public.music_play_counts(p_tracks uuid[]) returns jsonb language sql stable set search_path='' begin atomic select azad_private.music_play_counts(p_tracks); end;
create function public.music_record_visit(p_token text) returns boolean language sql set search_path='' begin atomic select azad_private.music_record_visit(p_token); end;
create function public.music_admin_stats() returns jsonb language sql stable set search_path='' begin atomic select azad_private.music_admin_stats(); end;
create function public.music_admin_reset_ratings(p_track uuid) returns boolean language sql set search_path='' begin atomic select azad_private.music_admin_reset_ratings(p_track); end;
revoke all on function azad_private.music_record_play(uuid,text),azad_private.music_play_counts(uuid[]),azad_private.music_record_visit(text),public.music_record_play(uuid,text),public.music_play_counts(uuid[]),public.music_record_visit(text),azad_private.music_admin_stats(),azad_private.music_admin_reset_ratings(uuid),public.music_admin_stats(),public.music_admin_reset_ratings(uuid) from public,anon,authenticated;
grant execute on function azad_private.music_record_play(uuid,text),azad_private.music_play_counts(uuid[]),azad_private.music_record_visit(text),public.music_record_play(uuid,text),public.music_play_counts(uuid[]),public.music_record_visit(text) to anon,authenticated;
grant execute on function azad_private.music_admin_stats(),azad_private.music_admin_reset_ratings(uuid),public.music_admin_stats(),public.music_admin_reset_ratings(uuid) to authenticated;

-- Called solely by the scheduled database job. Never expose a public publication RPC.
create function azad_private.publish_due_music() returns void language plpgsql set search_path='' as $$
begin
 update public.music_tracks set published=true,scheduled_at=null,announce_release=false where not published and scheduled_at<=now() and cover_path is not null;
 delete from azad_private.music_play_seen where last_seen<now()-interval '2 days';
 delete from azad_private.music_visit_seen where day<(now() at time zone 'UTC')::date-2;
 delete from azad_private.music_visit_limit where minute<now()-interval '2 days';
end;$$;
revoke all on function azad_private.publish_due_music() from public,anon,authenticated;

-- Scheduled server-side publication and short-lived deduplication cleanup.
create index music_play_seen_last_seen_idx on azad_private.music_play_seen(last_seen);
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('azad-music-publish-due','* * * * *','select azad_private.publish_due_music()');
