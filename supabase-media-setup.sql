insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'catalyst-media',
  'catalyst-media',
  true,
  52428800,
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.experiment_media (
  id uuid primary key default gen_random_uuid(),
  experiment_id text not null check (experiment_id in ('vitamin', 'cell', 'filter', 'aspirin', 'oscillating')),
  media_type text not null check (media_type in ('image', 'video')),
  file_name text not null check (char_length(file_name) between 1 and 255),
  object_path text not null unique,
  created_at timestamptz not null default now(),
  check (object_path ~ ('^' || experiment_id || '/[0-9a-f-]{36}\.[a-z0-9]{1,8}$'))
);

alter table public.experiment_media enable row level security;
grant select, insert on public.experiment_media to anon;

drop policy if exists "Anyone can view experiment media" on public.experiment_media;
create policy "Anyone can view experiment media"
on public.experiment_media for select
to anon
using (true);

drop policy if exists "Anyone can add experiment media" on public.experiment_media;
create policy "Anyone can add experiment media"
on public.experiment_media for insert
to anon
with check (true);

drop policy if exists "Anyone can view catalyst media" on storage.objects;
create policy "Anyone can view catalyst media"
on storage.objects for select
to anon
using (bucket_id = 'catalyst-media');

drop policy if exists "Anyone can upload catalyst media" on storage.objects;
create policy "Anyone can upload catalyst media"
on storage.objects for insert
to anon
with check (
  bucket_id = 'catalyst-media'
  and (storage.foldername(name))[1] in ('vitamin', 'cell', 'filter', 'aspirin', 'oscillating')
);
