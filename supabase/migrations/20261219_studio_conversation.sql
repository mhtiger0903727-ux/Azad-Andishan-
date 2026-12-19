-- Project snapshots inherit studio_gallery's authenticated session and owner policies.
-- Fetch the document only on explicit resume, not with the gallery index.
alter table public.studio_gallery
 add column conversation jsonb,
 add column has_conversation boolean generated always as (conversation is not null) stored,
 add constraint studio_conversation_shape check (
   conversation is null or (
     kind='text' and jsonb_typeof(conversation)='object'
     and conversation ?& array['version','docs','turns','question']
     and conversation->'version'='1'::jsonb
     and jsonb_typeof(conversation->'question')='string'
     and jsonb_array_length(conversation->'docs') between 1 and 5
     and jsonb_array_length(conversation->'turns') between 0 and 8
     and octet_length(conversation::text)<=524288
   )
 );
grant insert(conversation) on public.studio_gallery to authenticated;
notify pgrst,'reload schema';
