import React, { useCallback, useEffect, useState } from 'react';
import { useAuth as useClerkAuth } from '@clerk/react';
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';

type Report = {id:string;target_type:'post'|'comment';target_id:string;reason:string;details:string;status:string;created_at:string};
export const VNextModerationPanel:React.FC=()=>{
  const {getToken}=useClerkAuth();
  const [reports,setReports]=useState<Report[]>([]);
  const [reason,setReason]=useState<Record<string,string>>({});
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const load=useCallback(async()=>{
    try {
      const token=await getToken();
      if(!token)return;
      const response=await fetch('/api/vnext/moderation/reports',{headers:{Authorization:'Bearer '+token}});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error || 'Report queue unavailable');
      setReports(Array.isArray(data.reports)?data.reports:[]);setError('');
    }catch(e){setError(e instanceof Error?e.message:'Report queue unavailable');}
  },[getToken]);
  useEffect(()=>{void load();},[load]);
  const triage=async(report:Report,action:'dismissed'|'escalated')=>{
    const justification=(reason[report.id] || '').trim();
    if(justification.length<5)return;
    setBusy(true);setMessage('');setError('');
    try{
      const token=await getToken();
      if(!token)throw new Error('Admin sign-in required.');
      const response=await fetch('/api/vnext/moderation/reports/'+encodeURIComponent(report.id)+'/triage',{
        method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({action,justification})
      });
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error || 'Could not triage report');
      setMessage('Report '+action+'. Audit record saved.');
      await load();
    }catch(e){setError(e instanceof Error?e.message:'Could not triage report');}
    finally{setBusy(false);}
  };
  return <section className="rounded-2xl border-2 border-outline-variant bg-surface p-5 md:p-6" aria-label="Public content moderation">
    <div className="flex flex-wrap justify-between gap-3 items-center mb-4">
      <div><p className="text-[10px] uppercase tracking-wider text-on-surface-variant">Platform trust / phase 4 pilot</p><h2 className="text-xl font-bold flex items-center gap-2 mt-1"><ShieldCheck size={20}/> Public content reports</h2><p className="mt-1 text-sm text-on-surface-variant">Audited triage only. No private messages or automatic content removal.</p></div>
      <button type="button" onClick={()=>void load()} className="px-3 py-2 border border-outline-variant rounded-lg flex items-center gap-2 text-xs font-bold"><RefreshCw size={14}/> Refresh</button>
    </div>
    {error && <p role="alert" className="border border-dc-pink bg-surface p-3 text-xs mb-3">{error}</p>}
    {message && <p role="status" className="border border-dc-mint bg-surface p-3 text-xs mb-3">{message}</p>}
    {reports.length===0 && !error && <div className="p-6 border border-dashed border-outline-variant rounded-xl text-center"><CheckCircle2 className="mx-auto mb-2 text-tertiary" size={26}/><p className="text-sm">No open reports.</p></div>}
    <div className="grid gap-3">
      {reports.map(report=><article key={report.id} className="rounded-xl border border-outline-variant p-4 bg-background">
        <p className="font-semibold text-sm flex items-center gap-2"><AlertTriangle size={15}/>{report.reason} · {report.target_type}</p>
        <p className="text-xs text-on-surface-variant mt-1">Content ID: {report.target_id} · {new Date(report.created_at).toLocaleString()}</p>
        {report.details && <p className="mt-3 text-sm whitespace-pre-wrap">{report.details}</p>}
        <label className="block mt-3 text-xs font-semibold">Administrator decision reason<textarea rows={2} className="mt-2 w-full p-3 border border-outline-variant rounded-lg bg-surface" maxLength={1000} value={reason[report.id] || ''} onChange={e=>setReason(prev=>({...prev,[report.id]:e.target.value}))} placeholder="Explain why this report is dismissed or escalated."/></label>
        <div className="flex flex-wrap gap-2 mt-3"><button type="button" disabled={busy || (reason[report.id]||'').trim().length<5} onClick={()=>void triage(report,'dismissed')} className="px-4 py-2 text-xs font-bold bg-dc-mint border border-outline-variant rounded-lg">Dismiss</button><button type="button" disabled={busy || (reason[report.id]||'').trim().length<5} onClick={()=>void triage(report,'escalated')} className="px-4 py-2 text-xs font-bold bg-dc-yellow border border-outline-variant rounded-lg">Escalate for action</button></div>
      </article>)}
    </div>
  </section>;
};
