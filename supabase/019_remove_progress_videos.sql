-- 019: videos were taken out again before release. With no policies, no account can add or open anything in the
-- empty "videos" bucket that 018 made. The bucket itself can be removed in the Supabase dashboard under Storage.
drop policy if exists "add own videos" on storage.objects;
drop policy if exists "read own videos" on storage.objects;
drop policy if exists "delete own videos" on storage.objects;
drop function if exists private.video_room();
