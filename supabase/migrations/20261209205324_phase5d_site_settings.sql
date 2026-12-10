-- Site-wide settings (phone, email, social links, tagline, announcement
-- banner text, copyright year) used across the root layout's SEO metadata,
-- Header, Footer and the Contact page. A true singleton: exactly one row,
-- seeded below, never a second one — admin edits it, never creates/deletes.
create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tagline text not null,
  phone text not null,
  email text not null default '',
  youtube_url text not null default '',
  instagram_url text not null default '',
  facebook_url text not null default '',
  announcement_text text not null default '',
  copyright_year integer not null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

create trigger set_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

insert into public.site_settings
  (name, tagline, phone, email, youtube_url, instagram_url, facebook_url, announcement_text, copyright_year)
values (
  'Teacher''s Chalk',
  'Online tuition for O Level, A Level, IGCSE, GCSE & Edexcel.',
  '+92 333 8760377',
  '',
  'https://www.youtube.com/@TeachersChalk-',
  'https://www.instagram.com/teacherschalk/',
  '',
  'New session for May/June 2027 has started. Book your free demo',
  2026
);
