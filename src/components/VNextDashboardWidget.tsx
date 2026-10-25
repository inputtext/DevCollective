import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, CheckCircle2, Clock3, GitPullRequest, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAuth as useClerkAuth } from '@clerk/react';

type Lesson = {id:string;track_id:string;level_number:number;position:number;title:string};
type Enroll = {track_id:string}|null;
type Item = {lesson_id:string;status:'pending'|'approved'|'rejected'};
const openTracks = () => window.open('/learning/tracks','_blank','noopener,noreferrer');
export const VNextDashboardWidget:React.FC=()=>{
  const { user }=useAuth();
  const {getToken}=useClerkAuth();
  const [lessons,setLessons]=useState<Lesson[]>([]);
  const [enrollment,setEnrollment]=useState<Enroll>(null);
  const [submissions,setSubmissions]=useState<Item[]>([]);
  const [available,setAvailable]=useState(false);
  useEffect(()=>{
    if(!user) return;
    let cancelled=false;
    getToken().then(token=>{
      if(!token)throw new Error('Sign in required.');
      const requestInit:RequestInit={credentials:'same-origin',headers:{Authorization:'Bearer '+token}};
      return Promise.all([
        fetch('/api/vnext/catalog',requestInit),
        fetch('/api/vnext/me',requestInit),
      ]);
    }).then(async([a,b])=>{
      if(!a.ok||!b.ok)throw new Error('Learning Tracks pilot is not configured.');
      const catalog=await a.json(),progress=await b.json();
      if(cancelled)return;
      setLessons(Array.isArray(catalog?.lessons)?catalog.lessons:[]);
      setEnrollment(progress?.enrollment || null);
      setSubmissions(Array.isArray(progress?.submissions)?progress.submissions:[]);
      setAvailable(true);
    }).catch(()=>{if(!cancelled)setAvailable(false);});
    return ()=>{cancelled=true;};
  },[user?.id,getToken]);
  const relevant=useMemo(()=>lessons.filter(x=>x.track_id===enrollment?.track_id&&x.level_number>0),[lessons,enrollment]);
  const status=new Map(submissions.map(s=>[s.lesson_id,s.status]));
  const next=relevant.find(lesson=>status.get(lesson.id)!=='approved');
  const verified=relevant.filter(lesson=>status.get(lesson.id)==='approved').length;
  const pending=submissions.filter(s=>s.status==='pending').length;
  return <section className="border border-outline-variant rounded-[18px] bg-surface p-5 md:p-6 shadow-[3px_4px_0_rgba(26,26,35,.045)]" aria-label="Learning Tracks dashboard">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><span className="text-[10px] font-bold uppercase tracking-[.1em] text-on-surface-variant">Your next verified milestone</span>
        <h3 className="text-xl font-bold tracking-tight mt-1 flex items-center gap-2"><BookOpen className="w-5 h-5"/> Learning Tracks</h3></div>
      <button type="button" onClick={openTracks} className="inline-flex items-center gap-2 rounded-xl bg-dc-blue border border-outline-variant px-4 py-2.5 text-xs font-bold">Open learning studio <ArrowUpRight className="w-4 h-4"/></button>
    </div>
    {available && enrollment ? <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto] items-center rounded-xl bg-surface-container-low p-4 border border-outline-variant">
      <div><span className="text-xs text-on-surface-variant">{next?'Level '+next.level_number+' · Next practical checkpoint':'Learning track completed'}</span><p className="text-base font-bold mt-1">{next?.title || 'All assigned lessons verified'}</p>
        <p className="text-xs text-on-surface-variant mt-1">Progress: {verified}/{relevant.length} verified · {pending} awaiting review</p></div>
      <div className="inline-flex items-center gap-2 text-xs font-semibold text-on-surface-variant">{pending?<Clock3 size={17}/>:<CheckCircle2 size={17}/>} {pending?'Review pending':'Evidence based'}</div>
    </div> : <div className="mt-4 rounded-xl bg-surface-container-low border border-outline-variant px-4 py-4"><p className="text-sm text-on-surface-variant">{available?'Choose the MERN pilot to turn learning into verified portfolio work.':'Learning Tracks pilot will appear here after its database migration is installed.'}</p></div>}
    <p className="mt-3 flex items-center gap-2 text-xs text-on-surface-variant"><ShieldCheck size={14}/><GitPullRequest size={14}/> REP is earned only after authorized review, never through a local checkbox.</p>
  </section>;
};
