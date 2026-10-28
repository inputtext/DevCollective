import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { LEVEL_0_MODULES, LEVEL_0_SUBTITLE, LEVEL_0_TITLE } from '../data/level0';
import type { Level0Module, Level0Submodule } from '../data/level0';
import { ActivityRenderer } from '../components/ActivityRenderer';
import { ArrowRight, BookOpen, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Clock, Code2, Cpu, ExternalLink, GraduationCap, GitBranch, Layers, Network, Play, ShieldCheck, Sparkles, Target, Circle } from 'lucide-react';

interface ModuleProgress { verifiedSubmodules: string[]; completedAt?: string; }
type ProgressMap = Record<string, ModuleProgress>;
const ICONS: Record<string, React.ReactNode> = { layers: <Layers className="h-5 w-5" />, 'git-branch': <GitBranch className="h-5 w-5" />, network: <Network className="h-5 w-5" />, 'code-2': <Code2 className="h-5 w-5" />, 'graduation-cap': <GraduationCap className="h-5 w-5" />, cpu: <Cpu className="h-5 w-5" /> };
const storageKey = (userId: string) => `devcollective_level_progress_${userId}`;
function youtubeEmbedUrl(resourceUrl: string, embedUrl?: string) {
  try {
    const url = new URL(embedUrl || resourceUrl);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return undefined;
    let id: string | null = null;
    if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname)) {
      id = url.pathname.startsWith('/embed/') ? url.pathname.slice(7) : url.searchParams.get('v');
    }
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? `https://www.youtube.com/embed/${id}` : undefined;
  } catch { return undefined; }
}
const progressFromServer = (data: any): ProgressMap => { const next: ProgressMap = {}; const modules = Array.isArray(data?.modules) ? data.modules : []; const submodules = Array.isArray(data?.submodules) ? data.submodules : []; const progress = Array.isArray(data?.progress) ? data.progress : []; for (const module of modules) next[module.id] = { verifiedSubmodules: [], completedAt: undefined }; for (const row of progress) { const submodule = submodules.find((item: any) => item.id === row.submodule_id); const module = modules.find((item: any) => item.id === submodule?.module_id); if (!module || !submodule) continue; const current = next[module.id] ?? { verifiedSubmodules: [] }; if (!current.verifiedSubmodules.includes(submodule.id)) current.verifiedSubmodules.push(submodule.id); next[module.id] = current; } for (const module of modules) { const moduleProgress = Array.isArray(data?.moduleProgress) ? data.moduleProgress.find((item: any) => item.module_id === module.id) : null; if (moduleProgress?.completed_at) next[module.id] = { ...(next[module.id] ?? { verifiedSubmodules: [] }), completedAt: moduleProgress.completed_at }; } return next; };

export const Level0Page: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [selectedModuleId, setSelectedModuleId] = useState(LEVEL_0_MODULES[0]?.id ?? '');
  const [selectedSubmoduleId, setSelectedSubmoduleId] = useState(LEVEL_0_MODULES[0]?.submodules[0]?.id ?? '');
  const [progress, setProgress] = useState<ProgressMap>({});
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(LEVEL_0_MODULES[0]?.id ?? null);
  const [moduleRailOpen, setModuleRailOpen] = useState(true);
  const [moduleRailWidth, setModuleRailWidth] = useState(() => {
    try { return Math.min(430, Math.max(250, Number(window.localStorage.getItem('dc_level0_rail_width')) || 315)); } catch { return 315; }
  });
  const moduleRailWidthRef = useRef(moduleRailWidth);
  useEffect(() => { moduleRailWidthRef.current = moduleRailWidth; }, [moduleRailWidth]);
  useEffect(() => { try { window.localStorage.setItem('dc_level0_rail_width', String(moduleRailWidth)); } catch { /* optional */ } }, [moduleRailWidth]);
  const moduleStopRef = useRef<(() => void) | null>(null);
  useEffect(() => () => moduleStopRef.current?.(), []);
  const updateModuleRail = (value: number) => {
    const width = Math.max(250, Math.min(430, value));
    moduleRailWidthRef.current = width;
    setModuleRailWidth(width);
  };
  const startModuleResize = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !moduleRailOpen) return;
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = moduleRailWidthRef.current;
    const previousCursor = document.body.style.cursor;
    const previousSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    const move = (e: PointerEvent) => updateModuleRail(startWidth + e.clientX - startX);
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      document.body.style.cursor = previousCursor;
      document.body.style.userSelect = previousSelect;
      moduleStopRef.current = null;
      try { window.localStorage.setItem('dc_level0_rail_width', String(moduleRailWidthRef.current)); } catch { /* optional */ }
    };
    moduleStopRef.current = stop;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };
  const [verifying, setVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [serverLoaded, setServerLoaded] = useState(false);

  useEffect(() => { if (!user) return; let cancelled = false; const load = async () => { try { const response = await fetch('/api/learning/level-0'); if (!response.ok) throw new Error(`Progress request failed (${response.status}).`); const data = await response.json(); const next = progressFromServer(data); if (!cancelled) { setProgress(next); setServerLoaded(true); localStorage.setItem(storageKey(user.id), JSON.stringify(next)); } } catch (error) { console.error('Could not load authoritative Level 0 progress:', error); try { const raw = localStorage.getItem(storageKey(user.id)); if (!cancelled && raw) setProgress(JSON.parse(raw)); } catch {} } }; void load(); return () => { cancelled = true; }; }, [user]);
  const selectedModule = useMemo(() => LEVEL_0_MODULES.find((module) => module.id === selectedModuleId) ?? LEVEL_0_MODULES[0], [selectedModuleId]);
  const selectedSubmodule = useMemo(() => selectedModule?.submodules.find((submodule) => submodule.id === selectedSubmoduleId) ?? selectedModule?.submodules[0], [selectedModule, selectedSubmoduleId]);
  const totalSubmodules = LEVEL_0_MODULES.reduce((sum, module) => sum + module.submodules.length, 0);
  const verifiedSubmodules = LEVEL_0_MODULES.reduce((sum, module) => sum + (progress[module.id]?.verifiedSubmodules.length ?? 0), 0);
  const completedModules = LEVEL_0_MODULES.reduce((sum, module) => sum + (progress[module.id]?.completedAt ? 1 : 0), 0);
  const overallPercent = totalSubmodules ? Math.round((verifiedSubmodules / totalSubmodules) * 100) : 0;
  const selectModule = (module: Level0Module) => { setSelectedModuleId(module.id); setSelectedSubmoduleId(module.submodules[0]?.id ?? ''); setExpandedModuleId((current) => current === module.id ? null : module.id); setVerificationError(null); };
  const selectSubmodule = (module: Level0Module, submodule: Level0Submodule) => { setSelectedModuleId(module.id); setSelectedSubmoduleId(submodule.id); setExpandedModuleId(module.id); setVerificationError(null); };
  const saveLocalVerification = (module: Level0Module, submodule: Level0Submodule) => { if (!user) return; const current = progress[module.id] ?? { verifiedSubmodules: [] }; if (current.verifiedSubmodules.includes(submodule.id)) return; const verified = [...current.verifiedSubmodules, submodule.id]; const next = { ...progress, [module.id]: { verifiedSubmodules: verified, completedAt: verified.length === module.submodules.length ? new Date().toISOString() : current.completedAt } }; setProgress(next); localStorage.setItem(storageKey(user.id), JSON.stringify(next)); };
  const verifySubmodule = async (module: Level0Module, submodule: Level0Submodule, answers: Record<string, number>) => { if (!user || verifying) return; setVerificationError(null); setVerifying(true); try { const response = await fetch(`/api/learning/level-0/submodules/${encodeURIComponent(submodule.id)}/verify`, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ answers }) }); const body = await response.json().catch(() => null); if (!response.ok) { const message = body?.error || `Verification failed (${response.status}).`; if (response.status === 404) throw new Error(`${message} If you just updated the code, restart the DevCollective server and try again.`); throw new Error(message); } saveLocalVerification(module, submodule); await refreshProfile(); } catch (error: any) { console.error('Level 0 verification failed:', error); setVerificationError(error?.message || 'Could not verify this sub-module on the server.'); } finally { setVerifying(false); } };
  const moduleProgress = selectedModule ? progress[selectedModule.id]?.verifiedSubmodules.length ?? 0 : 0;
  const selectedVerified = Boolean(selectedModule && selectedSubmodule && progress[selectedModule.id]?.verifiedSubmodules.includes(selectedSubmodule.id));


  const lessonIndex = selectedModule?.submodules.findIndex((lesson) => lesson.id === selectedSubmodule?.id) ?? -1;
  const nextLesson = selectedModule?.submodules[lessonIndex + 1];
  return (
    <div className="dc-level0 dc-saas-level0 dc-level0-v2">
      <div className="dc-level0-v2-container">
        <div className="dc-level0-v2-breadcrumb"><BookOpen size={14} /> Learning <span>/</span> Level 0 <span className="dc-level0-v2-sync">{serverLoaded ? 'Progress synced' : 'Progress not yet synced'}</span></div>
        <header className="dc-level0-v2-header">
          <div className="dc-level0-v2-header-copy">
            <span className="dc-level0-v2-kicker"><ShieldCheck size={14} /> Foundation curriculum</span>
            <h1>Level 0 <span>· {LEVEL_0_TITLE}</span></h1>
            <p>Build core engineering knowledge through focused lessons, trusted documentation and practical understanding checks.</p>
            <div className="dc-level0-v2-meta"><span><Layers size={14} /> {LEVEL_0_MODULES.length} modules</span><span><BookOpen size={14} /> {totalSubmodules} lessons</span><span><CheckCircle2 size={14} /> {verifiedSubmodules} completed</span></div>
          </div>
          <div className="dc-level0-v2-progress" aria-label={String(overallPercent) + '% completed'}>
            <div><span>Overall progress</span><strong>{overallPercent}%</strong></div>
            <div className="dc-level0-v2-meter" role="progressbar" aria-valuenow={overallPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Level 0 progress"><span style={{ width: String(overallPercent) + '%' }} /></div>
            <small>{completedModules} / {LEVEL_0_MODULES.length} modules complete</small>
          </div>
        </header>

        <div className={['dc-level0-v2-layout', !moduleRailOpen ? 'is-collapsed' : ''].join(' ')} style={{ '--dc-level0-nav-width': moduleRailOpen ? String(moduleRailWidth) + 'px' : '64px' } as React.CSSProperties}>
          <aside className="dc-level0-v2-rail" aria-label="Level 0 curriculum">
            <div className="dc-level0-v2-rail-top">
              {moduleRailOpen && <div><strong>Curriculum</strong><span>Choose a lesson</span></div>}
              <button type="button" onClick={() => setModuleRailOpen((value) => !value)} className="dc-level0-v2-collapse" aria-label={moduleRailOpen ? 'Collapse curriculum' : 'Expand curriculum'} aria-expanded={moduleRailOpen}>{moduleRailOpen ? <ChevronLeft size={17} /> : <ChevronRight size={17} />}</button>
            </div>
            {moduleRailOpen && <nav className="dc-level0-v2-nav">{LEVEL_0_MODULES.map((module) => {
              const active = selectedModule?.id === module.id;
              const complete = Boolean(progress[module.id]?.completedAt);
              const count = module.submodules.filter((lesson) => progress[module.id]?.verifiedSubmodules.includes(lesson.id)).length;
              return <div className="dc-level0-v2-group" key={module.id}>
                <button type="button" className={['dc-level0-v2-module', active ? 'is-active' : ''].join(' ')} onClick={() => selectModule(module)} aria-expanded={expandedModuleId === module.id}>
                  <span className="dc-level0-v2-module-icon">{complete ? <CheckCircle2 size={18} /> : ICONS[module.icon]}</span>
                  <span className="dc-level0-v2-module-text"><strong>{module.title}</strong><small>{count}/{module.submodules.length} lessons</small></span>
                  <ChevronDown size={15} className={expandedModuleId === module.id ? 'rotate-180' : ''} />
                </button>
                {expandedModuleId === module.id && <div className="dc-level0-v2-lesson-nav">{module.submodules.map((submodule) => {
                  const selected = selectedSubmodule?.id === submodule.id;
                  const finished = Boolean(progress[module.id]?.verifiedSubmodules.includes(submodule.id));
                  return <button type="button" key={submodule.id} className={['dc-level0-v2-nav-lesson', selected ? 'is-active' : ''].join(' ')} onClick={() => selectSubmodule(module, submodule)} aria-current={selected ? 'page' : undefined}>{finished ? <CheckCircle2 size={14} /> : <Circle size={14} />}<span>{submodule.title}</span></button>;
                })}</div>}
              </div>;
            })}</nav>}
            {moduleRailOpen && <div className="dc-level0-module-resizer" role="separator" aria-label="Resize curriculum sidebar" aria-orientation="vertical" aria-valuemin={250} aria-valuemax={430} aria-valuenow={moduleRailWidth} tabIndex={0} onPointerDown={startModuleResize} onDoubleClick={() => updateModuleRail(315)} onKeyDown={(event) => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); updateModuleRail(moduleRailWidth + (event.key === 'ArrowRight' ? 12 : -12)); } }}><span /></div>}
          </aside>

          {selectedModule && selectedSubmodule && <main className="dc-level0-v2-main">
            <div className="dc-level0-v2-lesson-top">
              <div className="dc-level0-v2-lesson-label"><span>Module {selectedModule.order}</span><ChevronRight size={13} /><span>Lesson {lessonIndex + 1} of {selectedModule.submodules.length}</span><span className="dc-level0-v2-duration"><Clock size={13} /> {selectedSubmodule.estimatedMinutes} min</span></div>
              {selectedVerified && <span className="dc-level0-v2-completed"><Check size={15} /> Completed</span>}
              <h2>{selectedSubmodule.title}</h2>
              <p>{selectedSubmodule.description}</p>
            </div>
            <section className="dc-level0-v2-reading" aria-labelledby="level0-key-concepts">
              <div className="dc-level0-v2-section-title"><BookOpen size={16} /><h3 id="level0-key-concepts">Key concepts</h3></div>
              {selectedSubmodule.content.map((paragraph, index) => <div className="dc-level0-v2-concept" key={index}><span>{String(index + 1).padStart(2, '0')}</span><p>{paragraph}</p></div>)}
            </section>
            {selectedSubmodule.practice && <section className="dc-level0-v2-practice"><div className="dc-level0-v2-section-title"><Code2 size={16} /><h3>Try it yourself</h3></div><p>{selectedSubmodule.practice}</p><small>Suggested independent practice · no code is executed or graded here</small></section>}
            {selectedSubmodule.resources?.length ? <section className="dc-level0-v2-resources"><div className="dc-level0-v2-section-title"><ExternalLink size={16} /><h3>Primary learning references</h3></div><div className="dc-level0-v2-resource-list">{selectedSubmodule.resources.map((resource) => <a key={resource.id} href={resource.url} rel="noopener noreferrer" target="_blank"><span><strong>{resource.title}</strong><small>{resource.provider} · {resource.description}</small></span><ExternalLink size={15} /></a>)}</div></section> : null}
            <ActivityRenderer key={selectedSubmodule.id} submodule={selectedSubmodule} verified={selectedVerified} verifying={verifying} onVerify={(answers) => verifySubmodule(selectedModule, selectedSubmodule, answers)} />
            {verificationError && <div className="dc-level0-v2-error" role="alert">{verificationError}</div>}
            {nextLesson && <div className="dc-level0-v2-next"><button type="button" onClick={() => selectSubmodule(selectedModule, nextLesson)}>Next lesson: {nextLesson.title} <ArrowRight size={16} /></button></div>}
          </main>}
        </div>
      </div>
    </div>
  );
};
