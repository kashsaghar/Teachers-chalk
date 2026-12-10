-- Public faculty bio cards (/teachers, home "Meet our faculty", subject-page
-- teacher lists). Unlike subjects, nothing else in the app keys off a
-- teacher's slug or content — it's unrelated to the teacher login accounts
-- in public.profiles / public.teacher_assignments — so admin gets full
-- add/edit/reorder/delete here, not just content edits to a fixed set.
create table public.teacher_profiles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  photo text,
  subjects jsonb not null default '[]'::jsonb,
  levels jsonb not null default '[]'::jsonb,
  qualifications text not null default '',
  years_experience integer not null default 0,
  bio text not null default '',
  best_results text,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.teacher_profiles enable row level security;

create trigger set_teacher_profiles_updated_at
  before update on public.teacher_profiles
  for each row execute function public.set_updated_at();

insert into public.teacher_profiles
  (slug, name, photo, subjects, levels, qualifications, years_experience, bio, best_results, sort_order)
values
  ('ghazanfar', 'Ghazanfar Sultan', '/teachers/ghazanfar.jpeg', '["Chemistry", "Biology"]'::jsonb, '["O Level", "A Level"]'::jsonb,
   'Cambridge, Edexcel, AQA & AP Examiner-Aligned', 25,
   'Teaches Chemistry and Biology across Cambridge O/A Level, Edexcel O/A Level, AQA, and AP Chemistry, as well as all Sindh boards, Aga Khan Education Board, and the Federal Board.',
   null, 0),
  ('sabir', 'Muhammad Sabir', '/teachers/sabir.jpg', '["Chemistry"]'::jsonb, '["O Level", "A Level"]'::jsonb,
   'Cambridge & Edexcel Examiner-Aligned', 10,
   'A dedicated Chemistry specialist known for breaking down tough concepts into simple, exam-ready steps. Has helped hundreds of students build confidence and score top grades across Cambridge and Edexcel syllabi.',
   null, 1),
  ('shahid-ansari', 'Shahid Ansari', '/teachers/shahid-ansari.jpeg', '["Islamiyat"]'::jsonb, '["O Level", "A Level"]'::jsonb,
   'Cambridge & Edexcel Examiner-Aligned', 12,
   'Brings Islamiyat to life with clear explanations and real-world context, helping students connect with the subject beyond rote learning while staying fully aligned with exam requirements.',
   null, 2),
  ('abdul-sami', 'Muhammad Abdul Sami', '/teachers/abdul-sami.jpeg', '["Economics"]'::jsonb, '["O Level", "IGCSE", "A Level"]'::jsonb,
   'Cambridge, Edexcel, Oxford AQA & IB Examiner-Aligned', 17,
   'A senior Economics educator and mentor teaching since 2009, holding a Master of Education and a Master of Economics. Teaches Economics across Cambridge O Level, IGCSE and A Level, Edexcel International GCSE & A Level, Oxford AQA International GCSE & A Level, and IB Economics at Standard and Higher Level.',
   null, 3),
  ('taha', 'Muhammad Taha', '/teachers/taha.jpeg', '["Accounting", "Economics"]'::jsonb, '["O Level", "A Level"]'::jsonb,
   'Cambridge O/A Level Examiner-Aligned', 10,
   'Has taught O/A Level Accounting and Economics for the last 10 years, with past affiliations at the International School of Karachi, Pathways British School, and The City School''s PECHS and Darakshan campuses. Currently affiliated with Foundation Public School.',
   null, 4),
  ('hina-imran', 'Hina Imran', '/teachers/hina-imran.jpeg', '["Maths"]'::jsonb, '["O Level", "IGCSE"]'::jsonb,
   'Cambridge & Edexcel Examiner-Aligned', 25,
   'A Mathematics teacher with 25 years of experience across O Level, IGCSE and Edexcel, having taught at The City School.',
   null, 5);
