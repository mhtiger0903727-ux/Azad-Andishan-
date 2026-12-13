begin;
update storage.buckets set file_size_limit=50000000 where id='azad-music-audio' and public=false;
update storage.buckets set file_size_limit=10000000 where id='azad-music-cover' and public=false;
commit;