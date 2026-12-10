-- Phase 2: ownership + updated_at for teacher-managed content.
-- created_by is set server-side only, from the authenticated session —
-- application code must never trust a client-supplied value for this column.

alter table public.private_videos
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists set_private_videos_updated_at on public.private_videos;
create trigger set_private_videos_updated_at
  before update on public.private_videos
  for each row
  execute function public.set_updated_at();

alter table public.private_notes
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists set_private_notes_updated_at on public.private_notes;
create trigger set_private_notes_updated_at
  before update on public.private_notes
  for each row
  execute function public.set_updated_at();
