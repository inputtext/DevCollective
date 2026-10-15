-- Persistent Project Mentor plans.
-- These records are accessed only through authenticated server routes using supabaseAdmin.
create table if not exists public.devcollective_project_mentor_plans (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text not null,
  title text not null check (char_length(title) between 1 and 180),
  project_context jsonb not null default '{}'::jsonb,
  plan_content text not null check (char_length(plan_content) between 1 and 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists devcollective_project_mentor_plans_owner_updated_idx
  on public.devcollective_project_mentor_plans (clerk_user_id, updated_at desc);

alter table public.devcollective_project_mentor_plans enable row level security;

-- Intentionally no anon/authenticated policies: browser clients cannot read or mutate plans directly.
-- The server enforces Clerk identity and filters every query by clerk_user_id.
