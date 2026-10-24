-- Structured progress tracking for saved Project Mentor plans.
alter table public.devcollective_project_mentor_plans
  add column if not exists progress jsonb not null default '{"milestones":[]}'::jsonb;

alter table public.devcollective_project_mentor_plans
  drop constraint if exists devcollective_project_mentor_plans_progress_object_check;
alter table public.devcollective_project_mentor_plans
  add constraint devcollective_project_mentor_plans_progress_object_check
  check (jsonb_typeof(progress) = 'object');
