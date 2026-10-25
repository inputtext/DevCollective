-- Incremental audit and curriculum curator capabilities. STAGED ONLY.
create table if not exists public.dc_learning_review_events(
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.dc_evidence_submissions(id) on delete restrict,
  reviewer_user_id text not null,
  decision text not null check(decision in ('approved','rejected')),
  feedback text not null default '',
  reviewed_at timestamptz not null default now()
);
create index if not exists dc_learning_review_events_submission on public.dc_learning_review_events(submission_id,reviewed_at);
create table if not exists public.dc_track_switch_events(
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  from_track text,
  to_track text not null,
  switch_number integer not null check(switch_number between 0 and 2),
  created_at timestamptz not null default now()
);
create index if not exists dc_track_switch_events_user on public.dc_track_switch_events(user_id,created_at);
create table if not exists public.dc_curriculum_revisions(
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null references public.dc_learning_lessons(id) on delete restrict,
  editor_user_id text not null,
  previous_resource_url text not null,
  resource_url text not null,
  previous_summary text not null,
  summary text not null,
  previous_assignment_prompt text not null,
  assignment_prompt text not null,
  edited_at timestamptz not null default now()
);
create index if not exists dc_curriculum_revisions_lesson on public.dc_curriculum_revisions(lesson_id,edited_at);
alter table public.dc_learning_review_events enable row level security;
alter table public.dc_track_switch_events enable row level security;
alter table public.dc_curriculum_revisions enable row level security;
revoke all on public.dc_learning_review_events,public.dc_track_switch_events,
 public.dc_curriculum_revisions from public,anon,authenticated;
grant select,insert on public.dc_learning_review_events,public.dc_track_switch_events,
 public.dc_curriculum_revisions to service_role;

-- Backfill baseline switch events for prior enrollments; no profile mutations.
insert into public.dc_track_switch_events(user_id,from_track,to_track,switch_number)
select e.user_id,null,e.track_id,e.switches_used
from public.dc_track_enrollments e
where not exists(select 1 from public.dc_track_switch_events a where a.user_id=e.user_id);

-- Replace initial enrollment function, preserving original counter semantics.
create or replace function public.dc_enroll_track(p_user_id text,p_track_id text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_enroll public.dc_track_enrollments%rowtype;
begin
 if length(trim(coalesce(p_user_id,'')))=0 then raise exception 'User required'; end if;
 if not exists(select 1 from public.dc_learning_tracks where id=p_track_id and published)
   then raise exception 'Unknown or unpublished track'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user_id,42));
 select * into v_enroll from public.dc_track_enrollments where user_id=p_user_id for update;
 if not found then
   insert into public.dc_track_enrollments(user_id,track_id) values(p_user_id,p_track_id);
   insert into public.dc_track_switch_events(user_id,to_track,switch_number) values(p_user_id,p_track_id,0);
 elsif v_enroll.track_id<>p_track_id then
   if v_enroll.switches_used>=2 then raise exception 'Domain switch limit reached'; end if;
   update public.dc_track_enrollments set track_id=p_track_id,
     switches_used=switches_used+1,updated_at=now() where user_id=p_user_id;
   insert into public.dc_track_switch_events(user_id,from_track,to_track,switch_number)
     values(p_user_id,v_enroll.track_id,p_track_id,v_enroll.switches_used+1);
 end if;
 return (select to_jsonb(e) from public.dc_track_enrollments e where user_id=p_user_id);
end;$$;

-- Review decisions append to an audit trail atomically, even after re-submission.
create or replace function public.dc_review_evidence(p_submission_id uuid,p_reviewer_id text,
 p_decision text,p_feedback text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_submission public.dc_evidence_submissions%rowtype;
 v_reward integer;v_awarded integer:=0;v_role text;v_status text;v_verified timestamptz;
begin
 if p_decision not in ('approved','rejected') then raise exception 'Invalid decision'; end if;
 if length(coalesce(p_feedback,''))>1200 then raise exception 'Feedback too long'; end if;
 select role,account_status,mentor_verified_at into v_role,v_status,v_verified
   from public.devcollective_profiles where clerk_user_id=p_reviewer_id;
 if not found or not coalesce(
   v_role='admin' or (v_role='faculty' and v_status='active')
   or (v_role='mentor' and v_verified is not null),false)
   then raise exception 'Reviewer permission denied'; end if;
 select * into v_submission from public.dc_evidence_submissions where id=p_submission_id for update;
 if not found then raise exception 'Submission not found'; end if;
 if v_submission.status<>'pending' then raise exception 'Submission already reviewed'; end if;
 if v_submission.user_id=p_reviewer_id then raise exception 'Reviewing your own submission is not allowed'; end if;
 update public.dc_evidence_submissions set status=p_decision,reviewed_by=p_reviewer_id,
   reviewed_at=now(),feedback=left(coalesce(p_feedback,''),1200) where id=p_submission_id;
 insert into public.dc_learning_review_events(submission_id,reviewer_user_id,decision,feedback)
   values(p_submission_id,p_reviewer_id,p_decision,coalesce(p_feedback,''));
 if p_decision='approved' then
   select rep_reward into v_reward from public.dc_learning_lessons where id=v_submission.lesson_id;
   if v_reward>0 then
     insert into public.learning_rep_ledger(user_id,amount,reason,source,source_id)
       values(v_submission.user_id,v_reward,'Reviewer-approved learning evidence','dc_learning_lesson',v_submission.lesson_id)
     on conflict(user_id,source,source_id) do nothing;
     if found then
       v_awarded:=v_reward;
       update public.devcollective_profiles
         set rep=coalesce(rep,0)+v_reward,
         level=greatest(1,floor((coalesce(rep,0)+v_reward)/150)::integer+1)
         where clerk_user_id=v_submission.user_id;
     end if;
   end if;
 end if;
 return jsonb_build_object('submissionId',p_submission_id,'status',p_decision,
   'repAwarded',v_awarded,'reviewedBy',p_reviewer_id);
end;$$;

-- Mentor/faculty/admin curator edits only; review rewards and level gates are
-- intentionally absent from this API. One transaction updates the lesson and
-- records before/after text.
create or replace function public.dc_edit_learning_lesson(
 p_lesson_id text,p_editor_id text,p_resource_url text,p_summary text,p_assignment_prompt text
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_old public.dc_learning_lessons%rowtype;
 v_role text;v_status text;v_verified timestamptz;
begin
 select role,account_status,mentor_verified_at into v_role,v_status,v_verified
 from public.devcollective_profiles where clerk_user_id=p_editor_id;
 if not found or not coalesce(
   v_role='admin' or (v_role='faculty' and v_status='active')
   or (v_role='mentor' and v_verified is not null),false)
 then raise exception 'Curriculum editor permission denied'; end if;
 if length(coalesce(p_resource_url,''))>900 or
   coalesce(p_resource_url,'') !~ '^https://[^[:space:]]+$'
   or length(trim(coalesce(p_summary,''))) not between 10 and 500
   or length(trim(coalesce(p_assignment_prompt,''))) not between 20 and 1200
 then raise exception 'Invalid curriculum content'; end if;
 select * into v_old from public.dc_learning_lessons where id=p_lesson_id for update;
 if not found then raise exception 'Lesson not found'; end if;
 update public.dc_learning_lessons set resource_url=p_resource_url,summary=trim(p_summary),
   assignment_prompt=trim(p_assignment_prompt) where id=p_lesson_id;
 insert into public.dc_curriculum_revisions(lesson_id,editor_user_id,
   previous_resource_url,resource_url,previous_summary,summary,
   previous_assignment_prompt,assignment_prompt)
 values(p_lesson_id,p_editor_id,v_old.resource_url,p_resource_url,v_old.summary,trim(p_summary),
   v_old.assignment_prompt,trim(p_assignment_prompt));
 return (select to_jsonb(l) from public.dc_learning_lessons l where l.id=p_lesson_id);
end;$$;

revoke all on function public.dc_edit_learning_lesson(text,text,text,text,text)
 from public,anon,authenticated;
grant execute on function public.dc_edit_learning_lesson(text,text,text,text,text) to service_role;
