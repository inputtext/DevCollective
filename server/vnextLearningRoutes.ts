import type { Express, NextFunction, Request, Response } from 'express';
import { supabaseAdmin } from './supabase';

/**
 * vNext routes are deliberately account-scoped. Only Clerk-authenticated requests
 * reach the service-role connection; no browser accepts arbitrary user IDs or REP.
 * Requires staged Supabase migration 20261025190000_add_vnext_learning_tracks.sql.
 */
export function registerVNextLearningRoutes(
  app: Express,
  requireAuth: (req: Request, res: Response, next: NextFunction) => void,
  requirePlatformAuth: (req: Request, res: Response, next: NextFunction) => void,
) {
  const guards = [requireAuth, requirePlatformAuth];
  const uid = (req: Request) => String((req as Request & { authUserId?: string }).authUserId || '');
  const message = (err: unknown) => {
    // Supabase/PostgREST errors are plain objects, not Error instances.
    // String(err) would produce "[object Object]" and conceal the real failure.
    const fields = err && typeof err === 'object' ? err as { code?: unknown; message?: unknown } : {};
    const text = err instanceof Error ? err.message :
      typeof fields.message === 'string' ? fields.message : typeof err === 'string' ? err : '';
    const code = typeof fields.code === 'string' ? fields.code : '';
    // Do not expose raw PostgREST errors, SQL details or credentials to a browser.
    if (['42P01', '42883', 'PGRST205', 'PGRST202'].includes(code) ||
      /does not exist|schema cache|could not find the (table|function)/i.test(text))
      return 'Learning Tracks is not ready: the vNext database migrations are missing. Apply them to a staging Supabase database before testing.';
    if (/^Learning Tracks database connection is not configured\./.test(text))
      return text;
    if (code === '42501' || /permission denied|insufficient privilege/i.test(text))
      return 'Learning Tracks database permissions are not configured correctly.';
    // Only expected user-facing business rules may be returned as-is.
    if (/^(Domain switch limit reached|Unknown or unpublished track|Complete previous verified lessons first|Submission already pending or approved|Enroll in a track first|Lesson unavailable for active track|Submission already reviewed|Reviewing your own submission is not allowed|Reviewer permission denied|Invalid decision|Submission not found|Notes too long|A GitHub repository or pull-request HTTPS link is required)([.!]|$)/i.test(text))
      return text.slice(0, 240);
    return 'Learning Tracks request failed. Please try again or check the server logs.';
  };
  const failed = (res: Response, error: unknown, status = 500) => {
    const problem = message(error);
    const unavailable = /^Learning Tracks (is not ready|database connection|database permissions)/.test(problem);
    if (status >= 500) {
      const fields = error && typeof error === 'object' ? error as { code?: unknown; message?: unknown } : {};
      console.error('[vnext-learning] Request failed', {
        code: typeof fields.code === 'string' ? fields.code : 'unknown',
        message: typeof fields.message === 'string' ? fields.message.slice(0, 350) : problem,
      });
    }
    return res.status(unavailable ? 503 : status).json({ error: problem });
  };
  const db = () => {
    if (!supabaseAdmin) throw new Error('Learning Tracks database connection is not configured. Check the server Supabase environment settings.');
    return supabaseAdmin;
  };

  app.get('/api/vnext/catalog', guards, async (_req, res) => {
    try {
      const client = db();
      const [tracks, lessons] = await Promise.all([
        client.from('dc_learning_tracks').select('id,title,description,version').eq('published', true).order('title'),
        client.from('dc_learning_lessons').select('id,track_id,level_number,position,title,summary,resource_url,assignment_prompt,rep_reward').order('level_number').order('position'),
      ]);
      if (tracks.error) throw tracks.error;
      if (lessons.error) throw lessons.error;
      const published = new Set((tracks.data || []).map(track => track.id));
      return res.json({ tracks: tracks.data || [], lessons: (lessons.data || []).filter(lesson => published.has(lesson.track_id)) });
    } catch (e) { return failed(res, e); }
  });

  app.get('/api/vnext/me', guards, async (req, res) => {
    try {
      const client = db();
      const userId = uid(req);
      const [enrollment, submissions, ledger, profile] = await Promise.all([
        client.from('dc_track_enrollments').select('user_id,track_id,switches_used,enrolled_at').eq('user_id',userId).maybeSingle(),
        client.from('dc_evidence_submissions').select('id,lesson_id,status,evidence_url,notes,feedback,submitted_at,reviewed_at').eq('user_id',userId).order('submitted_at',{ascending:false}).limit(200),
        client.from('learning_rep_ledger').select('id,amount,reason,source,source_id,created_at').eq('user_id',userId).order('created_at',{ascending:false}).limit(50),
        client.from('devcollective_profiles').select('rep,level').eq('clerk_user_id',userId).maybeSingle(),
      ]);
      for (const item of [enrollment, submissions, ledger, profile]) if (item.error) throw item.error;
      return res.json({
        enrollment: enrollment.data || null, submissions: submissions.data || [],
        repHistory: ledger.data || [], rep: profile.data?.rep ?? 0, level: profile.data?.level ?? 1,
      });
    } catch (e) { return failed(res, e); }
  });

  app.post('/api/vnext/enroll', guards, async (req, res) => {
    const trackId = typeof req.body?.trackId === 'string' ? req.body.trackId : '';
    if (!/^[a-z0-9-]{2,50}$/.test(trackId)) return res.status(400).json({ error: 'Choose a valid track.' });
    try {
      const { data,error } = await db().rpc('dc_enroll_track',{p_user_id:uid(req),p_track_id:trackId});
      if (error) throw error;
      return res.json({ enrollment:data });
    } catch (e) {
      const err = message(e);
      return failed(res,e, /switch limit|unknown or unpublished/i.test(err) ? 409 : 500);
    }
  });

  app.post('/api/vnext/evidence', guards, async (req, res) => {
    const lessonId = typeof req.body?.lessonId === 'string' ? req.body.lessonId : '';
    const url = typeof req.body?.evidenceUrl === 'string' ? req.body.evidenceUrl.trim() : '';
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';
    if (!/^[a-z0-9-]{3,90}$/.test(lessonId) || notes.length > 1500 ||
      !/^https:\/\/(www\.)?github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\/[^\s]*)?$/.test(url) || url.length > 900)
      return res.status(400).json({ error: 'Submit a valid GitHub repository or PR link and up to 1500 characters of notes.' });
    try {
      const { data,error } = await db().rpc('dc_submit_evidence',
        {p_user_id:uid(req),p_lesson_id:lessonId,p_evidence_url:url,p_notes:notes});
      if (error) throw error;
      return res.status(201).json({ submission:data, repAwarded:0, message:'Submitted for mentor review; no REP awarded yet.' });
    } catch(e) {
      const err = message(e);
      return failed(res,e,/previous verified|already pending|enroll in|unavailable/i.test(err) ? 409 : 500);
    }
  });

  // Faculty, administrators and verified mentors may review evidence. Never use
  // a user-provided reviewer identity. Postgres independently checks permissions.
  const checkReviewer = async (userId:string) => {
    const { data,error } = await db().from('devcollective_profiles')
      .select('role,account_status,mentor_verified_at').eq('clerk_user_id',userId).maybeSingle();
    if (error) throw error;
    return data?.role === 'admin' ||
      (data?.role === 'faculty' && data.account_status === 'active') ||
      (data?.role === 'mentor' && Boolean(data.mentor_verified_at));
  };


  app.patch('/api/vnext/lessons/:id',guards,async(req,res)=>{
    const lessonId=String(req.params.id || '');
    const resourceUrl=typeof req.body?.resourceUrl==='string'?req.body.resourceUrl.trim():'';
    const summary=typeof req.body?.summary==='string'?req.body.summary.trim():'';
    const assignment=typeof req.body?.assignmentPrompt==='string'?req.body.assignmentPrompt.trim():'';
    if(!/^[a-z0-9-]{3,90}$/.test(lessonId) ||
      !/^https:\/\/[^\s]+$/.test(resourceUrl) || resourceUrl.length>900 ||
      summary.length<10 || summary.length>500 || assignment.length<20 || assignment.length>1200)
      return res.status(400).json({error:'Valid HTTPS resource, lesson summary and assignment instructions required.'});
    try{
      if(!await checkReviewer(uid(req)))return res.status(403).json({error:'Verified curator access required.'});
      const {data,error}=await db().rpc('dc_edit_learning_lesson',{
        p_lesson_id:lessonId,p_editor_id:uid(req),p_resource_url:resourceUrl,
        p_summary:summary,p_assignment_prompt:assignment
      });
      if(error)throw error;
      return res.json({lesson:data, auditRecorded:true});
    }catch(e){return failed(res,e);}
  });

  app.get('/api/vnext/reviews',guards,async(req,res) => {
    try {
      if (!await checkReviewer(uid(req))) return res.status(403).json({ error:'Reviewer access required.' });
      const { data,error } = await db().from('dc_evidence_submissions')
        .select('id,user_id,lesson_id,evidence_url,notes,status,submitted_at')
        .eq('status','pending').order('submitted_at',{ascending:true}).limit(100);
      if (error) throw error;
      return res.json({ submissions:data || [] });
    } catch(e) { return failed(res,e); }
  });

  app.post('/api/vnext/reviews/:id',guards,async(req,res) => {
    const submissionId = String(req.params.id || '');
    const decision = req.body?.decision;
    const feedback = typeof req.body?.feedback === 'string' ? req.body.feedback.trim() : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId) ||
      !['approved','rejected'].includes(decision) || feedback.length > 1200 ||
      (decision === 'rejected' && feedback.length < 5))
      return res.status(400).json({ error:'Valid submission, decision and meaningful rejection feedback required.' });
    try {
      if (!await checkReviewer(uid(req))) return res.status(403).json({ error:'Reviewer access required.' });
      const { data,error } = await db().rpc('dc_review_evidence',{
        p_submission_id:submissionId,p_reviewer_id:uid(req),p_decision:decision,p_feedback:feedback
      });
      if(error) throw error;
      return res.json({review:data});
    } catch(e) { return failed(res,e,/already reviewed/i.test(message(e)) ? 409 : 500); }
  });

  app.get('/api/vnext/transcript',guards,async(req,res) => {
    try {
      const userId = uid(req), client = db();
      const [submissions,profile,ledger] = await Promise.all([
        client.from('dc_evidence_submissions').select('lesson_id,evidence_url,reviewed_at').eq('user_id',userId).eq('status','approved').order('reviewed_at',{ascending:false}).limit(100),
        client.from('devcollective_profiles').select('name,skills,rep,level').eq('clerk_user_id',userId).maybeSingle(),
        client.from('learning_rep_ledger').select('amount,source,source_id,created_at').eq('user_id',userId).order('created_at',{ascending:false}).limit(100),
      ]);
      for (const item of [submissions,profile,ledger]) if(item.error) throw item.error;
      return res.json({ student:profile.data,verifiedWork:submissions.data || [],repHistory:ledger.data || [],shareable:false });
    }catch(e){return failed(res,e);}
  });
}
