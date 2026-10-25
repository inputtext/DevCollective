-- DevCollective vNext: evidence-based learning tracks (STAGED; not applied to production).
-- Clerk user IDs are text, not Supabase auth.uid(). All writes originate from a verified
-- Express session through service_role. Browser roles receive no direct table grants.
-- This migration is additive; existing Level 0, REP, and mentor data remain untouched.

create table if not exists public.dc_learning_tracks (
  id text primary key,
  title text not null,
  description text not null,
  version integer not null default 1 check(version > 0),
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.dc_learning_lessons (
  id text primary key,
  track_id text not null references public.dc_learning_tracks(id) on delete cascade,
  level_number integer not null check(level_number between 0 and 7),
  position integer not null check(position > 0),
  title text not null,
  summary text not null,
  resource_url text not null check(resource_url ~ '^https://'),
  assignment_prompt text not null,
  rep_reward integer not null default 0 check(rep_reward between 0 and 100),
  unique(track_id,level_number,position)
);
create index if not exists dc_learning_lessons_order on public.dc_learning_lessons(track_id,level_number,position);
create table if not exists public.dc_track_enrollments (
  user_id text primary key,
  track_id text not null references public.dc_learning_tracks(id),
  switches_used integer not null default 0 check(switches_used between 0 and 2),
  enrolled_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists dc_track_enrollments_track on public.dc_track_enrollments(track_id);
create table if not exists public.dc_evidence_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  lesson_id text not null references public.dc_learning_lessons(id),
  evidence_url text not null check(length(evidence_url) <= 900),
  notes text not null default '' check(length(notes) <= 1500),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text,
  feedback text check(feedback is null or length(feedback) <= 1200),
  unique(user_id,lesson_id)
);
create index if not exists dc_evidence_queue on public.dc_evidence_submissions(status,submitted_at);
create index if not exists dc_evidence_student on public.dc_evidence_submissions(user_id,submitted_at desc);

alter table public.dc_learning_tracks enable row level security;
alter table public.dc_learning_lessons enable row level security;
alter table public.dc_track_enrollments enable row level security;
alter table public.dc_evidence_submissions enable row level security;
revoke all on public.dc_learning_tracks, public.dc_learning_lessons,
  public.dc_track_enrollments, public.dc_evidence_submissions from public, anon, authenticated;
grant select,insert,update,delete on public.dc_learning_tracks,public.dc_learning_lessons,
  public.dc_track_enrollments,public.dc_evidence_submissions to service_role;

-- Enforce the two-switch rule inside the database, regardless of client state.
create or replace function public.dc_enroll_track(p_user_id text,p_track_id text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_enroll public.dc_track_enrollments%rowtype;
begin
  if length(trim(coalesce(p_user_id,''))) = 0 then raise exception 'User required'; end if;
  if not exists(select 1 from public.dc_learning_tracks where id=p_track_id and published) then
    raise exception 'Unknown or unpublished track';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id, 42));
  select * into v_enroll from public.dc_track_enrollments where user_id=p_user_id for update;
  if not found then
    insert into public.dc_track_enrollments(user_id,track_id) values(p_user_id,p_track_id);
  elsif v_enroll.track_id <> p_track_id then
    if v_enroll.switches_used >= 2 then raise exception 'Domain switch limit reached'; end if;
    update public.dc_track_enrollments set track_id=p_track_id,
      switches_used=switches_used+1,updated_at=now() where user_id=p_user_id;
  end if;
  return (select to_jsonb(e) from public.dc_track_enrollments e where e.user_id=p_user_id);
end;
$$;

-- Submissions do not award REP. Every level 1–7 lesson requires reviewer approval
-- before moving to the next. Level 0 can be skipped by design.
create or replace function public.dc_submit_evidence(p_user_id text,p_lesson_id text,p_evidence_url text,p_notes text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_lesson public.dc_learning_lessons%rowtype;
v_enroll public.dc_track_enrollments%rowtype;
v_record public.dc_evidence_submissions%rowtype;
begin
  if length(trim(coalesce(p_user_id,'')))=0 then raise exception 'User required'; end if;
  if length(coalesce(p_notes,''))>1500 then raise exception 'Notes too long'; end if;
  if length(coalesce(p_evidence_url,''))>900 or
    coalesce(p_evidence_url,'') !~ '^https://(www\.)?github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+(/[^[:space:]]*)?$'
    then raise exception 'A GitHub repository or pull-request HTTPS link is required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id, 42));
  select * into v_enroll from public.dc_track_enrollments where user_id=p_user_id for update;
  if not found then raise exception 'Enroll in a track first'; end if;
  select * into v_lesson from public.dc_learning_lessons where id=p_lesson_id and track_id=v_enroll.track_id;
  if not found then raise exception 'Lesson unavailable for active track'; end if;
  if v_lesson.level_number > 0 and exists (
    select 1 from public.dc_learning_lessons prev
    where prev.track_id=v_enroll.track_id and prev.level_number > 0
      and (prev.level_number < v_lesson.level_number
        or (prev.level_number=v_lesson.level_number and prev.position < v_lesson.position))
      and not exists (
        select 1 from public.dc_evidence_submissions done
        where done.user_id=p_user_id and done.lesson_id=prev.id and done.status='approved'
      )
  ) then raise exception 'Complete previous verified lessons first'; end if;
  insert into public.dc_evidence_submissions(user_id,lesson_id,evidence_url,notes)
    values(p_user_id,p_lesson_id,p_evidence_url,coalesce(p_notes,''))
  on conflict(user_id,lesson_id) do update set
    evidence_url=excluded.evidence_url,notes=excluded.notes,status='pending',
    submitted_at=now(),reviewed_at=null,reviewed_by=null,feedback=null
  where public.dc_evidence_submissions.status='rejected'
  returning * into v_record;
  if v_record.id is null then raise exception 'Submission already pending or approved'; end if;
  return to_jsonb(v_record);
end;
$$;

-- Atomic reviewer decision + idempotent REP ledger entry.
-- The server checks role; this function independently checks an active reviewer.
create or replace function public.dc_review_evidence(p_submission_id uuid,p_reviewer_id text,
  p_decision text,p_feedback text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_submission public.dc_evidence_submissions%rowtype;
v_reward integer;v_awarded integer:=0;v_role text;v_status text;v_verified timestamptz;
begin
  if p_decision not in ('approved','rejected') then raise exception 'Invalid decision'; end if;
  if length(coalesce(p_feedback,''))>1200 then raise exception 'Feedback too long'; end if;
  select role,account_status,mentor_verified_at into v_role,v_status,v_verified
    from public.devcollective_profiles where clerk_user_id=p_reviewer_id;
  if not found or not (
    v_role='admin' or (v_role='faculty' and v_status='active')
    or (v_role='mentor' and v_verified is not null)
  ) then raise exception 'Reviewer permission denied'; end if;
  select * into v_submission from public.dc_evidence_submissions where id=p_submission_id for update;
  if not found then raise exception 'Submission not found'; end if;
  if v_submission.status <> 'pending' then raise exception 'Submission already reviewed'; end if;
  if v_submission.user_id=p_reviewer_id then raise exception 'Reviewing your own submission is not allowed'; end if;
  update public.dc_evidence_submissions set status=p_decision,reviewed_by=p_reviewer_id,
    reviewed_at=now(),feedback=left(coalesce(p_feedback,''),1200) where id=p_submission_id;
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
end;
$$;
revoke all on function public.dc_enroll_track(text,text) from public,anon,authenticated;
revoke all on function public.dc_submit_evidence(text,text,text,text) from public,anon,authenticated;
revoke all on function public.dc_review_evidence(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.dc_enroll_track(text,text) to service_role;
grant execute on function public.dc_submit_evidence(text,text,text,text) to service_role;
grant execute on function public.dc_review_evidence(uuid,text,text,text) to service_role;

-- Pilot: a real, narrow MERN learning track with practical checkpoints.
-- Mentors can replace official-resource pointers with reviewed YouTube content later.
insert into public.dc_learning_tracks(id,title,description,published) values
 ('mern','MERN Full-stack Engineer','Build React, Node.js, Express and MongoDB projects from foundations to a documented capstone.',true)
on conflict(id) do update set title=excluded.title,description=excluded.description;

insert into public.dc_learning_lessons
(id,track_id,level_number,position,title,summary,resource_url,assignment_prompt,rep_reward) values
('mern-0-1','mern',0,1,'Optional web orientation','Understand the browser/server relationship.','https://developer.mozilla.org/en-US/docs/Learn_web_development','Create a GitHub README explaining a browser request and response.',0),
('mern-1-1','mern',1,1,'Semantic HTML','Build accessible page structure.','https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content','Submit a semantic portfolio page in a GitHub repository.',20),
('mern-1-2','mern',1,2,'Responsive CSS','Build adaptable layouts and components.','https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics','Build and document mobile and desktop portfolio layouts.',25),
('mern-1-3','mern',1,3,'JavaScript fundamentals','Events, arrays, functions and async behavior.','https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide','Build a browser task tracker using JavaScript, with input validation.',30),
('mern-2-1','mern',2,1,'React fundamentals','Components, props, hooks and state.','https://react.dev/learn','Build a React task board with reusable components and filters.',35),
('mern-2-2','mern',2,2,'React data flows','Effects, forms, errors and client routing.','https://react.dev/learn/managing-state','Submit a React app with loading, empty and error states.',40),
('mern-3-1','mern',3,1,'Node.js runtime','Runtime, modules and asynchronous IO.','https://nodejs.org/en/learn','Create a Node.js service with proper error handling.',35),
('mern-3-2','mern',3,2,'Express API','Validated JSON endpoints and tests.','https://expressjs.com/en/guide/routing.html','Submit an Express REST API with tests and documented routes.',45),
('mern-4-1','mern',4,1,'MongoDB models','Document storage and queries.','https://www.mongodb.com/docs/manual/introduction/','Add validated MongoDB persistence to your Express API.',40),
('mern-4-2','mern',4,2,'Authentication and permissions','Identity, authorization and secure secrets.','https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html','Demonstrate authenticated CRUD and unauthorized request tests.',45),
('mern-5-1','mern',5,1,'Full-stack integration','Typed contracts, end-to-end workflows.','https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side','Connect React to API and persistence with loading and error states.',55),
('mern-6-1','mern',6,1,'Testing and deployment','CI, integration tests and production troubleshooting.','https://docs.github.com/en/actions','Configure automated checks, document environment setup and deploy safely.',60),
('mern-7-1','mern',7,1,'Capstone and career portfolio','Ship, explain and demonstrate real outcomes.','https://docs.github.com/en/repositories','Submit an end-to-end full-stack capstone with README, screenshots and working demo evidence.',75)
on conflict(id) do update set title=excluded.title,summary=excluded.summary,
 resource_url=excluded.resource_url,assignment_prompt=excluded.assignment_prompt,rep_reward=excluded.rep_reward;
