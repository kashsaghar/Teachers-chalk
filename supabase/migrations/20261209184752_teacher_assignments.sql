-- Phase 2/3: which subjects and required_tag values an admin has
-- authorized a given teacher to manage. A teacher's video/note uploads
-- must use a required_tag present in allowed_tags for the chosen subject,
-- enforced server-side (never trust the client for this).

create table public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  subject_slug text not null,
  allowed_tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (teacher_id, subject_slug)
);

alter table public.teacher_assignments enable row level security;
-- No policies yet (defaults to deny for anon/authenticated) — this table is
-- read/written server-side with the service-role key, same pattern as
-- private_videos/private_notes. Real policies are added as defense in depth
-- in the Phase 6 RLS pass.

drop trigger if exists set_teacher_assignments_updated_at on public.teacher_assignments;
create trigger set_teacher_assignments_updated_at
  before update on public.teacher_assignments
  for each row
  execute function public.set_updated_at();
