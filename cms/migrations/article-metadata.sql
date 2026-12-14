-- Apply before deploying the CMS. Existing articles retain their original content.
alter table public.articles
  add column if not exists tags text,
  add column if not exists language text,
  add column if not exists image_caption text,
  add column if not exists image_alt text;
