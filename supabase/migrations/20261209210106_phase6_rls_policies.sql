-- Phase 6: real RLS policies as defense in depth.
--
-- The app never queries these tables with the anon/authenticated key today
-- — every read and write goes through a server-side service-role client
-- (createAdminClient()), which bypasses RLS entirely and is unaffected by
-- anything below. These policies exist so that if the anon/authenticated
-- key is ever used directly (a future bug, a leaked key, a direct
-- PostgREST call), the database enforces the same rules the application
-- already does — no more, no less — instead of either leaking private
-- student/teacher content or leaving the tables at the current silent
-- default-deny.
--
-- Write access (insert/update/delete) is deliberately left unpoliced
-- (default deny for anon/authenticated) on every table below. Every write
-- path has side effects or validation (Bunny Stream calls, tag
-- re-authorization against teacher_assignments, slug collision handling)
-- that can't be safely or completely replicated as a pure SQL check —
-- writes continue to require the service-role key, exactly as today.

-- private_videos / private_notes: a student may read a row only if its
-- required_tag is one of their own access_tags; a teacher may read their
-- own uploads; an admin may read everything. Mirrors the exact rule used
-- by src/app/my-courses/page.tsx (required_tag in access_tags) and
-- listPrivateVideos/listPrivateNotes (admin sees all, teacher sees own).
create policy "private_videos_role_based_read"
  on public.private_videos for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and (
          p.role = 'admin'
          or private_videos.created_by = p.id
          or (p.role = 'student' and p.is_active and private_videos.required_tag = any (p.access_tags))
        )
    )
  );

create policy "private_notes_role_based_read"
  on public.private_notes for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and (
          p.role = 'admin'
          or private_notes.created_by = p.id
          or (p.role = 'student' and p.is_active and private_notes.required_tag = any (p.access_tags))
        )
    )
  );

-- teacher_assignments: a teacher may read their own assignment rows (which
-- subjects/tags admin has authorized them for) — not sensitive, and
-- useful if a teacher-facing page ever reads this directly. Admin reads
-- everything server-side via the service role, as today.
create policy "teacher_assignments_own_read"
  on public.teacher_assignments for select
  to authenticated
  using (teacher_id = auth.uid());

-- announcements: mirrors isAnnouncementVisible() in
-- src/lib/content/announcements.ts exactly — active, within its schedule
-- window, and audience-matched (admin sees every announcement regardless
-- of audience).
create policy "announcements_visible_read"
  on public.announcements for select
  to authenticated
  using (
    is_active
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())
    and (
      audience = 'all'
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
      or (audience = 'students' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student'))
      or (audience = 'teachers' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'teacher'))
    )
  );

-- homepage_sections / subject_sections / teacher_profiles / site_settings:
-- genuinely public marketing content, rendered on pages that don't require
-- login — safe for anyone (anon included) to read directly.
create policy "homepage_sections_public_read"
  on public.homepage_sections for select
  to anon, authenticated
  using (true);

create policy "subject_sections_public_read"
  on public.subject_sections for select
  to anon, authenticated
  using (true);

create policy "teacher_profiles_public_read"
  on public.teacher_profiles for select
  to anon, authenticated
  using (true);

create policy "site_settings_public_read"
  on public.site_settings for select
  to anon, authenticated
  using (true);
