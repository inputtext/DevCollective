import React from 'react';
import { ArrowUpRight, BookOpen, Bug, Compass, FolderKanban, Sparkles } from 'lucide-react';

const workspaces = [
  {
    id: 'study-buddy',
    title: 'AI Study Buddy',
    eyebrow: 'LEARN / 01',
    description: 'Understand difficult concepts, practise recall, and turn study goals into a plan.',
    icon: BookOpen,
    accent: 'mint',
    tag: 'PERSONAL LEARNING',
  },
  {
    id: 'project-mentor',
    title: 'Project Mentor Agent',
    eyebrow: 'BUILD / 02',
    description: 'Break ideas into milestones, review decisions, and keep your project moving.',
    icon: FolderKanban,
    accent: 'violet',
    tag: 'PROJECT GUIDANCE',
  },
  {
    id: 'debugging-practice',
    title: 'AI Debugging Practice',
    eyebrow: 'PRACTISE / 03',
    description: 'Train your debugging instincts with structured challenges and progressive hints.',
    icon: Bug,
    accent: 'amber',
    tag: 'DEBUGGING LAB',
  },
  {
    id: 'community-guide',
    title: 'Personalized Community Guide',
    eyebrow: 'DISCOVER / 04',
    description: 'Find relevant discussions, learning paths, projects, and people in DevCollective.',
    icon: Compass,
    accent: 'blue',
    tag: 'YOUR DEVELOPER GRAPH',
  },
] as const;

export const AIWorkspaceLaunchers: React.FC = () => {
  const openWorkspace = (id: string) => {
    const opened = window.open(`/ai-workspace/${id}`, `devcollective-${id}`, 'popup=yes,width=1360,height=900,resizable=yes,scrollbars=yes');
    if (opened) { opened.opener = null; opened.focus(); }
    else window.location.href = `/ai-workspace/${id}`;
  };

  return (
    <section className="dc-ai-launchers" aria-labelledby="dc-ai-launchers-title">
      <div className="dc-ai-launchers-heading">
        <div>
          <div className="dc-ai-kicker"><Sparkles size={13} /> DEVCOLLECTIVE INTELLIGENCE</div>
          <h2 id="dc-ai-launchers-title">Your AI workspaces<span>.</span></h2>
          <p>Four focused tools. Each opens in its own workspace so you can keep your main dashboard untouched.</p>
        </div>
        <div className="dc-ai-launchers-count">04 <span>WORKSPACES</span></div>
      </div>
      <div className="dc-ai-launcher-grid">
        {workspaces.map(({ id, title, eyebrow, description, icon: Icon, accent, tag }) => (
          <button key={id} type="button" className={`dc-ai-launcher dc-ai-${accent}`} onClick={() => openWorkspace(id)} aria-label={`Open ${title} in a new window`}>
            <div className="dc-ai-launcher-top"><span>{eyebrow}</span><ArrowUpRight size={18} /></div>
            <div className="dc-ai-launcher-icon"><Icon size={22} strokeWidth={1.8} /></div>
            <div className="dc-ai-launcher-copy">
              <span className="dc-ai-launcher-tag">{tag}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
            <div className="dc-ai-launcher-bottom"><span>OPEN WORKSPACE</span><span className="dc-ai-launcher-arrow">↗</span></div>
          </button>
        ))}
      </div>
    </section>
  );
};

export default AIWorkspaceLaunchers;
