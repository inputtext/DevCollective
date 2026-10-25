import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Award, BookOpen, Check, CheckCircle2, Clock, ExternalLink, FileCode2, GitPullRequest, GraduationCap, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAuth as useClerkAuth } from '@clerk/react';
import { BrandMark } from '../components/BrandMark';
import '../styles/learning-tracks.css';

type Track = { id:string; title:string; description:string; version:number };
type Lesson = { id:string; track_id:string; level_number:number; position:number; title:string; summary:string; resource_url:string; assignment_prompt:string; rep_reward:number };
type Enrollment = { user_id:string;track_id:string;switches_used:number;enrolled_at:string };
type Submission = {id:string;user_id?:string;lesson_id:string;status:'pending'|'approved'|'rejected';evidence_url:string;notes:string;feedback?:string|null;submitted_at:string;reviewed_at?:string|null};
type RepEntry = {id:string;amount:number;reason:string;created_at:string};
type Data = {tracks:Track[];lessons:Lesson[]};
type Progress = {enrollment:Enrollment|null;submissions:Submission[];repHistory:RepEntry[];rep:number;level:number};
type Review = Submission & {user_id:string};

const levelNames = [
  'Orientation & prerequisites','HTML, CSS & JavaScript','React & frontend engineering',
  'Node.js & Express APIs','Data models & authentication','Full-stack integration',
  'Testing & deployment','Capstone & career readiness',
];
const api = async <T,>(path:string,getToken:()=>Promise<string|null>,options?:RequestInit):Promise<T> => {
  const token=await getToken();
  if(!token)throw new Error('Please sign in again to continue.');
  const response = await fetch(path,{...options,credentials:'same-origin',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,...options?.headers}});
  const payload:unknown = await response.json().catch(() => ({}));
  if(!response.ok) {
    const data = payload && typeof payload === 'object' ? payload as Record<string,unknown> : {};
    const detail = typeof data.error === 'string' ? data.error :
      data.error && typeof data.error === 'object' && typeof (data.error as Record<string,unknown>).message === 'string'
        ? (data.error as {message:string}).message :
      typeof data.message === 'string' ? data.message : '';
    const errorText = detail && detail !== '[object Object]' ? detail : '';
    throw new Error(errorText || (response.status===503
      ? 'Learning Tracks is unavailable. Check the staging database configuration and migrations.'
      : `Learning Tracks request failed (HTTP ${response.status}).`));
  }
  return payload as T;
};

export const LearningTracksPage:React.FC = () => {
  const {user,loadingAuth} = useAuth();
  const {getToken}=useClerkAuth();
  const [catalog,setCatalog] = useState<Data>({tracks:[],lessons:[]});
  const [progress,setProgress] = useState<Progress | null>(null);
  const [selected,setSelected] = useState(1);
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(true);
  const [notice,setNotice] = useState('');
  const [busy,setBusy] = useState(false);
  const [evidence,setEvidence] = useState<Record<string,string>>({});
  const [notes,setNotes] = useState<Record<string,string>>({});
  const [reviewItems,setReviewItems] = useState<Review[]>([]);
  const [canReview,setCanReview] = useState(false);
  const [editingLesson,setEditingLesson]=useState<string|null>(null);
  const [curriculumDraft,setCurriculumDraft]=useState({resourceUrl:'',summary:'',assignmentPrompt:''});
  const [reviewNotes,setReviewNotes] = useState<Record<string,string>>({});
  const [tab,setTab] = useState<'learn'|'transcript'|'review'>('learn');

  const refresh = useCallback(async()=>{
    if(!user){setLoading(false);return;}
    setLoading(true);
    try{
      const [all, mine] = await Promise.all([
        api<Data>('/api/vnext/catalog',getToken),api<Progress>('/api/vnext/me',getToken),
      ]);
      setCatalog(all);setProgress(mine);setError('');
      try {
        const reviews=await api<{submissions:Review[]}>('/api/vnext/reviews',getToken);
        setReviewItems(reviews.submissions);setCanReview(true);
      } catch {setReviewItems([]);setCanReview(false);}
    }catch(err){
      setError(err instanceof Error?err.message:'Could not load Learning Tracks.');
      setCanReview(false);
    }finally{setLoading(false);}
  },[user?.id,getToken]);
  useEffect(()=>{void refresh();},[refresh]);
  const submissions = useMemo(()=>new Map((progress?.submissions || []).map(s=>[s.lesson_id,s])),[progress]);
  const activeTrack = catalog.tracks.find(t=>t.id===progress?.enrollment?.track_id) || null;
  const trackLessons = catalog.lessons.filter(l=>l.track_id===activeTrack?.id);
  const requiredLessons = trackLessons.filter(l=>l.level_number>0);
  const verified = requiredLessons.filter(l=>submissions.get(l.id)?.status==='approved').length;
  const chosenLessons = trackLessons.filter(l=>l.level_number===selected);
  const remainingSwitches = 2-(progress?.enrollment?.switches_used || 0);
  const openBack = () => { if(window.opener && !window.opener.closed) {window.close();return;}window.location.href='/#/workspace/dashboard'; };
  const action = async<T,>(path:string,body:unknown,after:(result:T)=>void,method:'POST'|'PATCH'='POST') => {
    if(busy)return;
    setBusy(true);setError('');setNotice('');
    try{
      const result=await api<T>(path,getToken,{method,body:JSON.stringify(body)});
      after(result); await refresh();
    }catch(err){setError(err instanceof Error?err.message:'Action failed.');}
    finally{setBusy(false);}
  };
  const submitEvidence = (lesson:Lesson) => {
    const url=(evidence[lesson.id]||'').trim();
    const text=(notes[lesson.id]||'').trim();
    void action<{submission:Submission}>('/api/vnext/evidence',{lessonId:lesson.id,evidenceUrl:url,notes:text},
      ()=>setNotice('Evidence submitted for review. REP will be awarded only after approval.'));
  };
  const decide = (item:Review,decision:'approved'|'rejected') => {
    void action<{review:{repAwarded:number}}>('/api/vnext/reviews/'+encodeURIComponent(item.id),
      {decision,feedback:reviewNotes[item.id] || ''},
      result=>setNotice('Review saved. REP awarded: '+result.review.repAwarded+'.'));
  };
  const editCurriculum=(lesson:Lesson)=>{
    if(editingLesson===lesson.id){setEditingLesson(null);return;}
    setEditingLesson(lesson.id);
    setCurriculumDraft({resourceUrl:lesson.resource_url,summary:lesson.summary,assignmentPrompt:lesson.assignment_prompt});
  };
  const saveCurriculum=(lesson:Lesson)=>{
    void action<{lesson:Lesson}>('/api/vnext/lessons/'+encodeURIComponent(lesson.id),
      curriculumDraft,()=>{setEditingLesson(null);setNotice('Curriculum updated and audit revision saved.');},'PATCH');
  };
  const eligible = (lesson:Lesson) => {
    if(lesson.level_number===0)return true;
    return !requiredLessons.some(other=>
      (other.level_number<lesson.level_number ||
       (other.level_number===lesson.level_number && other.position<lesson.position)) &&
      submissions.get(other.id)?.status!=='approved');
  };

  if(loadingAuth) return <main className="dc-tracks-standalone" aria-live="polite"><p>Checking your session…</p></main>;
  if(!user) return <main className="dc-tracks-standalone"><h1>Sign in to access Learning Tracks</h1><p>Your lessons and submissions are private to your account.</p><a href="/">Return to DevCollective</a></main>;
  return <div className="dc-tracks-standalone">
    <header className="dc-tracks-topbar"><div className="dc-tracks-brand"><BrandMark size={36}/><span><strong>DevCollective</strong><small>Learning Tracks · Beta</small></span></div><div className="dc-tracks-top-actions"><button type="button" onClick={openBack}><ArrowLeft size={16}/> Back to workspace</button><button type="button" disabled={loading} onClick={()=>void refresh()}><RefreshCw size={16}/> {loading?'Loading…':'Refresh'}</button></div></header>
    <main className="dc-tracks-body">
      <section className="dc-tracks-hero"><div><span className="dc-tracks-kicker"><GraduationCap size={15}/> LEARNING OS / PILOT</span><h1>Build skills. Prove what you know.</h1><p>Follow a reviewed path, submit actual work, and progress only when your skills are verified.</p></div><div className="dc-tracks-metrics"><strong>{progress ? `${verified}/${requiredLessons.length || '—'}` : '—/—'}</strong><span>required lessons verified</span><small>{progress ? `${progress.rep} total REP · ${remainingSwitches} domain switches left` : loading ? 'Loading verified progress…' : 'Progress unavailable'}</small></div></section>
      {error && <div className="dc-tracks-alert" role="alert">{error}</div>}
      {notice && <div className="dc-tracks-success" role="status">{notice}</div>}
      <div className="dc-tracks-tabs" role="group" aria-label="Learning workspace views"><button type="button" aria-pressed={tab==='learn'} onClick={()=>setTab('learn')}><BookOpen size={16}/> Learn</button><button type="button" aria-pressed={tab==='transcript'} onClick={()=>setTab('transcript')}><Award size={16}/> Developer Transcript</button>{canReview && <button type="button" aria-pressed={tab==='review'} onClick={()=>setTab('review')}><ShieldCheck size={16}/> Review queue ({reviewItems.length})</button>}</div>
      {tab==='learn' && <>
        <section className="dc-tracks-section"><div className="dc-tracks-heading"><div><h2>Choose your developer track</h2><p>One active domain at a time. Switching is limited to twice by the server.</p></div></div>
          <div className="dc-track-options">{catalog.tracks.map(track=><article className="dc-track-option" key={track.id}><div className="dc-track-option-icon"><FileCode2 size={21}/></div><div><h3>{track.title}</h3><p>{track.description}</p><small>Curriculum v{track.version} · 8 levels</small></div><button type="button" disabled={busy || (Boolean(progress?.enrollment) && remainingSwitches===0 && progress?.enrollment?.track_id!==track.id)} aria-pressed={activeTrack?.id===track.id} onClick={()=>void action<{enrollment:Enrollment}>('/api/vnext/enroll',{trackId:track.id},()=>setNotice('Track enrollment saved.'))}>{activeTrack?.id===track.id?<><Check size={16}/> Enrolled</>:progress?.enrollment?'Switch track':'Start track'}<ArrowRight size={15}/></button></article>)}
          {!catalog.tracks.length && <div className="dc-track-empty" role="status">
            <BookOpen size={23}/>
            <strong>{loading ? 'Loading available tracks…' : error ? 'Learning Tracks is unavailable' : 'No published learning tracks yet'}</strong>
            <p>{loading ? 'Checking the learning catalog and your account.' :
              error ? 'Check the message above. If the database migrations are missing, set up the pilot in staging before testing.' :
              'The administrator has not published any developer tracks yet.'}</p>
            {!loading && <button type="button" onClick={()=>void refresh()}><RefreshCw size={15}/> Retry loading</button>}
          </div>}</div>
        </section>
        {activeTrack && <div className="dc-tracks-layout">
          <aside className="dc-tracks-level-nav"><h2>Learning roadmap</h2><p>Level 0 is optional. Levels 1–7 unlock in order.</p>{levelNames.map((title,index)=>{
            const items=trackLessons.filter(l=>l.level_number===index);
            const total=items.length, completed=items.filter(l=>submissions.get(l.id)?.status==='approved').length;
            const unlocked=index===0 || items.some(l=>eligible(l));
            return <button type="button" key={index} aria-pressed={selected===index} onClick={()=>setSelected(index)}><span className="dc-tracks-step">{index}</span><span className="dc-tracks-level-name"><strong>{title}</strong><small>{completed}/{total} verified · {index===0?'Optional':unlocked?'Available':'Locked'}</small></span>{unlocked?<ArrowRight size={15}/>:<LockKeyhole size={15}/>}</button>;
          })}</aside>
          <section className="dc-tracks-lessons"><div className="dc-tracks-heading"><div><span className="dc-tracks-kicker">LEVEL {selected} / 7</span><h2>{levelNames[selected]}</h2><p>{selected===0?'Optional preparation — feel free to start at Level 1.':'Complete each practical task and receive reviewer approval to advance.'}</p></div></div>
          {chosenLessons.map((lesson)=>{const status=submissions.get(lesson.id);const unlocked=eligible(lesson);
            return <article className="dc-tracks-lesson" key={lesson.id}><div className="dc-tracks-lesson-top"><div><span className="dc-tracks-kicker">LESSON {lesson.position} · {lesson.rep_reward} VERIFIED REP</span><h3>{lesson.title}</h3><p>{lesson.summary}</p></div><span className={'dc-tracks-status '+(status?.status|| (unlocked?'ready':'locked'))}>{status?.status || (unlocked?'Ready':'Locked')}</span></div>
              <a className="dc-tracks-resource" href={lesson.resource_url} target="_blank" rel="noopener noreferrer"><BookOpen size={16}/> Read official learning resource <ExternalLink size={14}/></a>
              {canReview && <div className="dc-tracks-curator"><button type="button" className="dc-tracks-curator-toggle" aria-expanded={editingLesson===lesson.id} onClick={()=>editCurriculum(lesson)}>{editingLesson===lesson.id?'Close curriculum editor':'Edit resource & assignment (mentor)'}</button>
                {editingLesson===lesson.id && <form className="dc-tracks-form" onSubmit={event=>{event.preventDefault();saveCurriculum(lesson);}}>
                  <label>Resource HTTPS URL<input required type="url" value={curriculumDraft.resourceUrl} onChange={event=>setCurriculumDraft(current=>({...current,resourceUrl:event.target.value}))}/></label>
                  <label>Lesson summary<textarea required minLength={10} maxLength={500} rows={2} value={curriculumDraft.summary} onChange={event=>setCurriculumDraft(current=>({...current,summary:event.target.value}))}/></label>
                  <label>Practical assignment<textarea required minLength={20} maxLength={1200} rows={3} value={curriculumDraft.assignmentPrompt} onChange={event=>setCurriculumDraft(current=>({...current,assignmentPrompt:event.target.value}))}/></label>
                  <button type="submit" disabled={busy}>Save audited revision</button>
                  <small>Curriculum editing cannot change REP amounts, level order or student progress.</small>
                </form>}
              </div>}
              <div className="dc-tracks-assignment"><strong><GitPullRequest size={16}/> Practical evidence</strong><p>{lesson.assignment_prompt}</p></div>
              {status?.feedback && <p className="dc-tracks-feedback"><strong>Reviewer feedback:</strong> {status.feedback}</p>}
              {status?.status==='approved' ? <p className="dc-tracks-approved"><CheckCircle2 size={17}/> Verified and awarded by the server</p>:
              unlocked ? <form className="dc-tracks-form" onSubmit={event=>{event.preventDefault();submitEvidence(lesson);}}>
                <label>GitHub repository / pull request URL<input type="url" value={evidence[lesson.id] || ''} onChange={e=>setEvidence(current=>({...current,[lesson.id]:e.target.value}))} placeholder="https://github.com/yourname/project/pull/1" required disabled={busy || status?.status==='pending'}/></label>
                <label>Submission notes<textarea value={notes[lesson.id] || ''} onChange={e=>setNotes(current=>({...current,[lesson.id]:e.target.value}))} maxLength={1500} rows={2} placeholder="What you built and how to test it…" disabled={busy || status?.status==='pending'}/></label>
                <button type="submit" disabled={busy || status?.status==='pending'}>{status?.status==='pending'?<><Clock size={16}/> Pending reviewer decision</>:<><GitPullRequest size={16}/> {status?.status==='rejected'?'Resubmit evidence':'Submit for review'}</>}</button>
                <small>Submitting work never awards REP automatically. GitHub proof is evaluated by an authorized reviewer.</small>
              </form> : <p className="dc-tracks-locked"><LockKeyhole size={15}/> Verify all previous required lessons to unlock submission.</p>}
            </article>;
          })}</section></div>}
      </>}
      {tab==='transcript' && <section className="dc-tracks-section"><div className="dc-tracks-heading"><h2>Your verified developer transcript</h2><p>Private preview — no public share link until you choose to publish one.</p></div><div className="dc-tracks-transcript"><strong>{user.name}</strong><p>Verified lessons: {verified} · Server REP: {progress?.rep ?? user.rep}</p>{progress?.submissions.filter(s=>s.status==='approved').map(s=><div key={s.id}><CheckCircle2 size={17}/><span>{catalog.lessons.find(l=>l.id===s.lesson_id)?.title || s.lesson_id}</span><a href={s.evidence_url} rel="noopener noreferrer" target="_blank">Evidence</a></div>)}{!progress?.submissions.some(s=>s.status==='approved') && <p>No verified work yet. Your approved assignments will appear here.</p>}</div></section>}
      {tab==='review' && canReview && <section className="dc-tracks-section"><div className="dc-tracks-heading"><h2>Evidence awaiting review</h2><p>Review submitted GitHub work before granting verified REP. Every review is recorded.</p></div>{reviewItems.length===0 && <p>No submissions waiting for review.</p>}{reviewItems.map(item=><article className="dc-tracks-review" key={item.id}><span>Student: {item.user_id} · {catalog.lessons.find(l=>l.id===item.lesson_id)?.title || item.lesson_id}</span><a href={item.evidence_url} target="_blank" rel="noopener noreferrer">Inspect GitHub evidence <ExternalLink size={14}/></a><p>{item.notes||'No notes supplied.'}</p><label>Reviewer feedback<textarea rows={2} maxLength={1200} value={reviewNotes[item.id] || ''} onChange={e=>setReviewNotes(cur=>({...cur,[item.id]:e.target.value}))} placeholder="What worked; what needs improvement?"/></label><div className="dc-tracks-review-actions"><button type="button" disabled={busy} onClick={()=>decide(item,'approved')}>Approve verified work</button><button type="button" disabled={busy || (reviewNotes[item.id]||'').trim().length<5} onClick={()=>decide(item,'rejected')}>Request changes</button></div></article>)}</section>}
    </main><footer className="dc-tracks-footer"><ShieldCheck size={16}/> Verified learning — no self-awarded REP. <span>DevCollective vNext Pilot</span></footer>
  </div>;
};
