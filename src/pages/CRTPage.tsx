import React, { useMemo } from 'react';
import { ArrowRight, BriefcaseBusiness, Brain, Users, Code2, Video, CheckCircle2, Circle, Clock, Target, Layers3, Sparkles, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { loadJson } from '../lib/aiClient';

/** Planned recruitment modules are previews, not interactive exams yet. */
const MODULES = [
  { icon: Brain, title: 'Aptitude assessment', desc: 'Quantitative, logical and verbal practice with timed rounds.', category: 'Assessment', tone: 'lavender' },
  { icon: Code2, title: 'Technical interview', desc: 'Explain technical concepts and practise problem-solving aloud.', category: 'Interview', tone: 'blue' },
  { icon: Users, title: 'HR round practice', desc: 'Strengthen storytelling, communication and behavioural answers.', category: 'Communication', tone: 'mint' },
  { icon: Video, title: 'Camera mock interview', desc: 'A realistic simulated interview with review and feedback.', category: 'Simulation', tone: 'yellow' },
] as const;

export const CRTPage: React.FC = () => {
  const { user, setActiveTab } = useAuth();
  const checks = useMemo(() => {
    const uid = user?.id || null;
    return [
      { label: 'Complete your profile', detail: 'Introduce your background and skills', done: !!user?.hasCompletedOnboarding, target: 'profile' as const },
      { label: 'Create a learning roadmap', detail: 'Plan the skills for your target role', done: !!loadJson<unknown>(uid ? 'devcollective_ai_roadmap_' + uid : null, null), target: 'roadmap' as const },
      { label: 'Start a project plan', detail: 'Turn what you learned into work', done: !!loadJson<unknown>(uid ? 'devcollective_project_plan_' + uid : null, null), target: 'project-generator' as const },
      { label: 'Complete your first project phase', detail: 'Build proof of hands-on progress', done: (loadJson<{ completedPhases?: number }>(uid ? 'devcollective_project_progress_' + uid : null, { completedPhases: 0 }).completedPhases || 0) > 0, target: 'project-generator' as const },
    ];
  }, [user]);
  const complete = checks.filter(c => c.done).length;
  const percent = Math.round(complete / checks.length * 100);
  return <div className="dc-saas-page dc-saas-crt">
    <header className="dc-saas-page-header dc-saas-crt-heading">
      <div>
        <div className="dc-saas-eyebrow"><BriefcaseBusiness size={15}/> Career development / CRT</div>
        <h1 className="dc-saas-heading">Placement readiness</h1>
        <p className="dc-saas-description">Build the foundation for campus placements. Understand your progress and get ready for aptitude, technical and HR rounds.</p>
      </div>
      <div className="dc-saas-hero-aside"><GraduationCap size={21} /><span><strong>Campus recruitment training</strong><small>A workspace for your placement journey</small></span></div>
    </header>

    <section className="dc-saas-metrics" aria-label="Placement progress">
      <div className="dc-saas-metric"><span className="dc-saas-metric-icon blue"><Target size={20}/></span><span className="dc-saas-metric-value">{percent}%</span><span className="dc-saas-metric-name">Preparation readiness</span><small>Based on platform milestones</small></div>
      <div className="dc-saas-metric"><span className="dc-saas-metric-icon mint"><CheckCircle2 size={20}/></span><span className="dc-saas-metric-value">{complete}<span className="dc-saas-metric-denominator"> / {checks.length}</span></span><span className="dc-saas-metric-name">Foundation checkpoints</span><small>{checks.length - complete} left to complete</small></div>
      <div className="dc-saas-metric"><span className="dc-saas-metric-icon lavender"><Layers3 size={20}/></span><span className="dc-saas-metric-value">{MODULES.length}</span><span className="dc-saas-metric-name">Planned practice modules</span><small>Previews · Assessments coming soon</small></div>
    </section>

    <div className="dc-saas-crt-layout">
      <section className="dc-saas-crt-main">
        <div className="dc-saas-section-heading"><div><span className="dc-saas-section-kicker">Practice library</span><h2>Recruitment rounds</h2><p>Explore what each upcoming practice module will cover.</p></div><span className="dc-saas-soft-tag"><Sparkles size={13}/> In development</span></div>
        <div className="dc-saas-crt-module-grid">
          {MODULES.map(({ icon: Icon, title, desc, category, tone }, index) => <article key={title} className="dc-saas-crt-module">
            <div className="dc-saas-crt-module-top"><span className={'dc-saas-metric-icon ' + tone}><Icon size={21}/></span><span className="dc-saas-crt-index">0{index+1} / {category}</span></div>
            <h3>{title}</h3><p>{desc}</p>
            <span className="dc-saas-upcoming"><Clock size={13}/> Coming soon</span>
          </article>)}
        </div>
      </section>
      <aside className="dc-saas-crt-aside" aria-label="Preparation checklist">
        <div className="dc-saas-crt-progress"><div><span className="dc-saas-section-kicker">Your next steps</span><h2>Getting ready</h2></div><span className="dc-saas-crt-progress-number">{percent}%</span></div>
        <div className="dc-saas-progress-rail" role="progressbar" aria-valuenow={complete} aria-valuemin={0} aria-valuemax={checks.length} aria-label="Preparation checkpoints"><span style={{width:String(percent)+'%'}}/></div>
        <div className="dc-saas-crt-checklist">{checks.map((item)=><button key={item.label} type="button" className={'dc-saas-crt-check' + (item.done?' is-done':'')} onClick={()=>setActiveTab(item.target)}>
          <span className="dc-saas-crt-check-symbol">{item.done ? <CheckCircle2 size={18}/> : <Circle size={18}/>}</span>
          <span><strong>{item.label}</strong><small>{item.detail}</small></span><ArrowRight size={16}/></button>)}</div>
        <div className="dc-saas-crt-note"><Sparkles size={18}/><p><strong>One milestone at a time.</strong> Complete your learning and project foundations before your placement practice sessions launch.</p></div>
      </aside>
    </div>
  </div>;
};
