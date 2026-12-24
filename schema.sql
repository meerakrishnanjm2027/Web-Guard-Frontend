create table public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  is_phishing boolean not null,
  vulnerability_score numeric not null,
  risk_rank text not null,
  created_at timestamptz not null default now()
);
alter table public.scans enable row level security;
grant select on public.scans to authenticated;
grant insert on public.scans to service_role;
create policy "Users read own scans" on public.scans
  for select to authenticated using (auth.uid() = user_id);
