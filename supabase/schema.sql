-- Brand Bloom Labs — Supabase schema for the enquiry form.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 3 and 254),
  service text not null check (char_length(service) between 1 and 80),
  details text not null check (char_length(details) between 10 and 5000)
);

-- Row Level Security: the public site key can only ADD enquiries.
-- Reading, editing and deleting happen in the Supabase dashboard only.
alter table public.enquiries enable row level security;

drop policy if exists "Public can send an enquiry" on public.enquiries;
create policy "Public can send an enquiry"
  on public.enquiries
  for insert
  to anon
  with check (true);

-- Table grants: the anon role needs INSERT. No SELECT, UPDATE or DELETE grant.
grant usage on schema public to anon;
grant insert on public.enquiries to anon;
