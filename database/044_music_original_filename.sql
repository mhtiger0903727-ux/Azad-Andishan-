begin;
alter table public.music_tracks add column audio_original_name text;
alter table public.music_tracks add constraint music_original_filename_valid check(
 audio_original_name is null or (
 char_length(audio_original_name) between 1 and 255
 and position('/' in audio_original_name)=0
 and position(chr(92) in audio_original_name)=0
 and audio_original_name !~ '[[:cntrl:]]'
 and lower(substring(audio_original_name from '[^.]+$'))=lower(substring(audio_path from '[^.]+$'))
 and audio_original_name ~ '[.][^.]+$'
 )
);
grant insert(audio_original_name),update(audio_original_name) on public.music_tracks to authenticated;
commit;