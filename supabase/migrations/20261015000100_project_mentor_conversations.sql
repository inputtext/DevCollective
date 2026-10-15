-- Persistent Project Mentor conversation history, separate from saved plans.
-- All access goes through authenticated server routes using supabaseAdmin.
create table if not exists public.devcollective_project_mentor_conversations (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text not null,
  title text not null check (char_length(title) between 1 and 180),
  project_context jsonb not null default '{}'::jsonb,
  messages jsonb not null check (jsonb_typeof(messages) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists devcollective_project_mentor_conversations_owner_updated_idx
  on public.devcollective_project_mentor_conversations (clerk_user_id, updated_at desc);

alter table public.devcollective_project_mentor_conversations enable row level security;

-- Intentionally no anon/authenticated policies: browser clients cannot access conversations directly.
-- The server enforces Clerk identity and filters every query by clerk_user_id.
