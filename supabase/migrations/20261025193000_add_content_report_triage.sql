-- Additive public-content report triage. STAGED; production DB remains unchanged.
-- Phase 4 foundation: triage only. No private messages, hidden drafts or destructive
-- moderation actions are exposed through these APIs.
create table if not exists public.dc_content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id text not null,
  target_type text not null check(target_type in ('post','comment')),
  target_id text not null,
  reason text not null check(reason in ('spam','harassment','unsafe','misinformation','other')),
  details text not null default '' check(length(details)<=1000),
  status text not null default 'open' check(status in ('open','dismissed','escalated')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by text,
  unique(reporter_user_id,target_type,target_id,reason)
);
create index if not exists dc_content_reports_queue on public.dc_content_reports(status,created_at);
create table if not exists public.dc_moderation_audit (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.dc_content_reports(id) on delete restrict,
  actor_user_id text not null,
  action text not null check(action in ('dismissed','escalated')),
  justification text not null check(length(justification) between 5 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists dc_moderation_audit_report on public.dc_moderation_audit(report_id,created_at);
alter table public.dc_content_reports enable row level security;
alter table public.dc_moderation_audit enable row level security;
revoke all on public.dc_content_reports,public.dc_moderation_audit from public,anon,authenticated;
grant select,insert,update on public.dc_content_reports to service_role;
grant select,insert on public.dc_moderation_audit to service_role;

create or replace function public.dc_triage_content_report(
  p_report_id uuid,p_admin_id text,p_action text,p_justification text
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_report public.dc_content_reports%rowtype;
begin
  if p_action not in ('dismissed','escalated') or length(trim(coalesce(p_justification,'')))<5
    or length(p_justification)>1000 then raise exception 'Reasoned decision required'; end if;
  if not exists(select 1 from public.devcollective_profiles
    where clerk_user_id=p_admin_id and role='admin') then raise exception 'Admin role required'; end if;
  select * into v_report from public.dc_content_reports where id=p_report_id for update;
  if not found then raise exception 'Report not found'; end if;
  if v_report.status<>'open' then raise exception 'Report already closed'; end if;
  update public.dc_content_reports set status=p_action,resolved_at=now(),resolved_by=p_admin_id
    where id=p_report_id;
  insert into public.dc_moderation_audit(report_id,actor_user_id,action,justification)
    values(p_report_id,p_admin_id,p_action,trim(p_justification));
  return jsonb_build_object('reportId',p_report_id,'status',p_action);
end;
$$;
revoke all on function public.dc_triage_content_report(uuid,text,text,text)
  from public,anon,authenticated;
grant execute on function public.dc_triage_content_report(uuid,text,text,text) to service_role;
