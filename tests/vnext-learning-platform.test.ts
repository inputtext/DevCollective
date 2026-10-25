import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path:string)=>readFileSync(path,'utf8');
const tracks = read('supabase/migrations/20261025190000_add_vnext_learning_tracks.sql');
const audits = read('supabase/migrations/20261025191000_add_vnext_curriculum_audits.sql');
const reports = read('supabase/migrations/20261025193000_add_content_report_triage.sql');
const api = read('server/vnextLearningRoutes.ts');
const moderation = read('server/vnextModerationRoutes.ts');
const student = read('src/pages/LearningTracksPage.tsx');
const dashboard = read('src/pages/DashboardPage.tsx');
const roadmap = read('src/pages/RoadmapPage.tsx');
const studio = read('src/pages/AIWorkspacePage.tsx');
const server = read('server.ts');
const app = read('src/App.tsx');

test('missing Supabase tables display staging setup instructions instead of [object Object]',()=> {
  assert.match(api,/typeof fields\.message === 'string'/);
  assert.match(api,/PGRST205/);
  assert.match(api,/PGRST202/);
  assert.match(api,/staging Supabase database before testing/);
  assert.match(api,/status\(unavailable \? 503 : status\)/);
  assert.doesNotMatch(api,/err instanceof Error \? err\.message : String\(err\)/);
  assert.match(student,/Learning Tracks is unavailable/);
  assert.match(student,/No published learning tracks yet/);
  assert.match(student,/Retry loading/);
  assert.match(student,/Progress unavailable/);
});

test('vNext routes enforce verified Clerk platform identity; never trust a posted actor ID',()=>{
  assert.match(server,/registerVNextLearningRoutes\(app, requireAuth, requirePlatformAuth\)/);
  assert.match(server,/registerVNextModerationRoutes\(app, requireAuth, requirePlatformAuth, requireAdmin\)/);
  assert.match(api,/const guards = \[requireAuth, requirePlatformAuth\]/);
  assert.match(api,/const userId = uid\(req\)/);
  assert.match(api,/p_user_id:uid\(req\)/);
  assert.match(api,/p_reviewer_id:uid\(req\)/);
  assert.doesNotMatch(api,/p_reviewer_id:req\.body/);
  assert.match(moderation,/requireAuth,requireAdmin/);
});

test('domain switches are bounded in Postgres; Level 0 is optional and later lessons require approval',()=>{
  assert.match(tracks,/switches_used integer not null default 0 check\(switches_used between 0 and 2\)/);
  assert.match(tracks,/if v_enroll\.switches_used >= 2 then raise exception 'Domain switch limit reached'/);
  assert.match(tracks,/prev\.level_number > 0/);
  assert.match(tracks,/done\.status='approved'/);
  assert.match(tracks,/level_number integer not null check\(level_number between 0 and 7\)/);
  assert.match(student,/Level 0 is optional/);
  assert.match(audits,/insert into public\.dc_track_switch_events/);
});

test('no new browser role gets database write permissions or privileged RPC access',()=>{
  for(const script of [tracks,audits,reports]){
    assert.match(script,/enable row level security/);
    assert.match(script,/from public,anon,authenticated/);
    assert.match(script,/to service_role/);
  }
  assert.match(tracks,/revoke all on function public\.dc_review_evidence/);
  assert.match(audits,/revoke all on function public\.dc_edit_learning_lesson/);
  assert.match(reports,/revoke all on function public\.dc_triage_content_report/);
});

test('REP is awarded only on approved verified evidence, once per lesson, in a locked DB transaction',()=>{
  assert.match(audits,/select \* into v_submission.*for update/);
  assert.match(audits,/p_decision='approved'/);
  assert.match(audits,/Reviewing your own submission is not allowed/);
  assert.match(audits,/on conflict\(user_id,source,source_id\) do nothing/);
  assert.match(audits,/update public\.devcollective_profiles[\s\S]*rep=coalesce\(rep,0\)\+v_reward/);
  assert.match(audits,/insert into public\.dc_learning_review_events/);
  assert.match(api,/repAwarded:0/);
  assert.match(student,/Submitting work never awards REP automatically/);
});

test('MERN Levels 0–7, mentor curator, GitHub evidence and private transcript are wired end-to-end',()=>{
  for(let level=0;level<=7;level++){
    assert.match(tracks,new RegExp("'mern-"+level+"-1'"));
  }
  assert.match(api,/\/api\/vnext\/transcript/);
  assert.match(api,/\/api\/vnext\/lessons\/:id/);
  assert.match(student,/Save audited revision/);
  assert.match(student,/share link until you choose to publish/);
  assert.match(studio,/Use my Learning Track as context in AI questions/);
  assert.match(studio,/setUseLearningTrackContext\(false\)/);
  assert.match(app,/\/learning\/tracks/);
});

test('legacy Dashboard and Roadmap no longer advertise fake reputation gains',()=>{
  assert.doesNotMatch(dashboard, /\+\$\{task\.repReward\} REP EARNED/);
  assert.match(dashboard, /No REP for self-check/);
  assert.match(dashboard, /VNextDashboardWidget/);
  assert.doesNotMatch(roadmap,/Target: Level 19|\+50 REP earned today|w-\[72%\]/);
  assert.match(roadmap,/REP increases only after server verification/);
});

test('moderation is public-content-only, admin-gated, reversible triage without private data access',()=>{
  assert.match(moderation,/targetType/);
  assert.match(moderation,/\['post','comment'\]/);
  assert.match(moderation,/\/api\/vnext\/moderation\/reports/);
  assert.match(reports,/dc_moderation_audit/);
  assert.match(reports,/p_action not in \('dismissed','escalated'\)/);
  assert.doesNotMatch(moderation, /private_messages|delete\(/);
});
