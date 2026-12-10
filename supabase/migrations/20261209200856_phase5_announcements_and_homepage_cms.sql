-- Phase 5a: portal announcements + homepage CMS for the structured,
-- already-data-driven homepage sections (stats, FAQ, testimonials, CTA
-- band). Reuses set_updated_at() from migration 20261209184729. No RLS
-- policies yet — same default-deny-to-everyone-but-service-role pattern as
-- private_videos/private_notes/teacher_assignments; the public homepage and
-- portal dashboards read these via the server-side service-role client, the
-- same way src/lib/youtube.ts and the existing admin-client page fetches do.

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text not null default 'all' check (audience in ('all', 'students', 'teachers')),
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

create trigger set_announcements_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();

create table public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique check (section_key in ('stats', 'faq', 'testimonials', 'cta_band')),
  content jsonb not null,
  is_visible boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.homepage_sections enable row level security;

create trigger set_homepage_sections_updated_at before update on public.homepage_sections
  for each row execute function public.set_updated_at();

-- Seed rows mirroring the current static content in src/data/*.ts, so the
-- admin UI shows real content immediately and the public homepage reads
-- from the DB from day one. Those static files stay in the codebase as the
-- in-process fallback if a row is ever missing or the DB is unreachable.
insert into public.homepage_sections (section_key, content) values
  (
    'stats',
    '{"items": [
      {"label": "Years of teaching", "value": null, "suffix": "+"},
      {"label": "Students taught", "value": null, "suffix": "+"},
      {"label": "A/A* grades", "value": null, "suffix": "+"},
      {"label": "Subjects offered", "value": 5}
    ]}'::jsonb
  ),
  (
    'faq',
    '{"items": [
      {"question": "Are classes live or recorded?", "answer": "Classes are live and interactive, taught online by our subject teachers. On top of that, our full YouTube lecture library is free to watch any time for revision and past-paper practice."},
      {"question": "How does the free demo work?", "answer": "Message us on WhatsApp or fill out the contact form with your level, board and subject. We''ll schedule a free demo class so you can meet the teacher and see how classes run before you commit."},
      {"question": "Do you offer one-on-one classes?", "answer": "Yes. Alongside group sessions, we offer one-on-one classes for students who want individual attention or a more flexible schedule."},
      {"question": "Which boards do you cover?", "answer": "We teach CAIE (Cambridge International) O Level, A Level and IGCSE, as well as Edexcel O Level, A Level, IGCSE and GCSE."},
      {"question": "What are the fees?", "answer": "Message us on WhatsApp with your level, board and subject and we''ll share the fee details for your class."},
      {"question": "What happens if I miss a class?", "answer": "Let your teacher know in advance where possible. We can share notes for the session, and our YouTube lecture library covers most topics for you to catch up on."},
      {"question": "Do you provide notes and past papers?", "answer": "Yes, notes and past-paper practice are included as part of our classes."},
      {"question": "Can international students join? What time zone are classes in?", "answer": "Yes, we teach students in Pakistan and overseas. All class timings are set in Pakistan Standard Time (PKT, GMT+5) — we''ll help you find a slot that works for your time zone."}
    ]}'::jsonb
  ),
  ('testimonials', '{"items": []}'::jsonb),
  (
    'cta_band',
    '{"eyebrow": "your future won''t wait", "heading": "Book your free demo today", "buttonLabel": "Chat on WhatsApp", "badge": "New session · May/June 2027"}'::jsonb
  );
