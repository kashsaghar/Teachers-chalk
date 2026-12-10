-- Content-only CMS for subject pages: admin can edit the display label and
-- topics list of each existing subject. The slug (and its link to
-- lib/tagVideo.ts's Subject enum used for video tagging / teacher
-- assignments) stays developer-managed — the check constraint below locks
-- the row set to the six subjects that already exist in src/data/subjects.ts.
create table public.subject_sections (
  id uuid primary key default gen_random_uuid(),
  subject_slug text not null unique check (
    subject_slug in ('physics', 'maths', 'chemistry', 'biology', 'computer-science', 'commerce')
  ),
  label text not null,
  topics jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.subject_sections enable row level security;

create trigger set_subject_sections_updated_at
  before update on public.subject_sections
  for each row execute function public.set_updated_at();

insert into public.subject_sections (subject_slug, label, topics) values
  ('physics', 'Physics', '["Mechanics", "Waves & Light", "Electricity & Magnetism", "Thermal Physics", "Atomic & Nuclear Physics"]'::jsonb),
  ('maths', 'Mathematics', '["Algebra", "Geometry & Trigonometry", "Calculus", "Statistics & Probability", "Number & Mensuration"]'::jsonb),
  ('chemistry', 'Chemistry', '["Atomic Structure & Bonding", "Stoichiometry", "Organic Chemistry", "Acids, Bases & Salts", "Electrochemistry"]'::jsonb),
  ('biology', 'Biology', '["Cell Biology", "Genetics", "Human Physiology", "Ecology", "Plant Biology"]'::jsonb),
  ('computer-science', 'Computer Science', '["Algorithms & Programming", "Data Representation", "Computer Systems", "Networks", "Databases"]'::jsonb),
  ('commerce', 'Commerce', '["Accounting Principles", "Business Studies", "Economics Fundamentals", "Financial Statements", "Markets & Trade"]'::jsonb);
