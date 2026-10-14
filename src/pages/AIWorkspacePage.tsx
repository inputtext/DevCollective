import React, { useMemo, useState } from 'react';
import { useAuth as useClerkAuth } from '@clerk/react';
import { ArrowLeft, ArrowUpRight, BookOpen, Bot, Bug, Check, ChevronRight, CircleHelp, Compass, FolderKanban, History, LockKeyhole, MessageSquareText, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Plus, Search, Send, ShieldCheck, Sparkles, Terminal, WandSparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type WorkspaceId = 'study-buddy' | 'project-mentor' | 'debugging-practice' | 'community-guide';
type Message = { role: 'user' | 'model'; text: string };
type ProjectContext = { name: string; goal: string; techStack: string; stage: string; deadline: string; blocker: string };
const EMPTY_PROJECT_CONTEXT: ProjectContext = { name: '', goal: '', techStack: '', stage: '', deadline: '', blocker: '' };

const workspaceConfig: Record<WorkspaceId, {
  title: string; subtitle: string; label: string; number: string; icon: React.ElementType;
  accent: string; greeting: string; prompt: string; suggestions: string[]; panelTitle: string;
  panelDescription: string; panelItems: { title: string; detail: string }[];
}> = {
  'study-buddy': {
    title: 'AI Study Buddy', subtitle: 'Make every study session count.', label: 'PERSONAL LEARNING', number: '01',
    icon: BookOpen, accent: 'mint',
    greeting: 'What are we learning today?',
    prompt: 'Ask a concept, paste your notes, or tell me what you need to practise…',
    suggestions: ['Explain operating system deadlocks simply', 'Quiz me on DBMS normalization', 'Build a 30-minute revision session'],
    panelTitle: 'Your learning cockpit',
    panelDescription: 'A focused space for understanding, recall, and steady progress.',
    panelItems: [{ title: 'Learn', detail: 'Break concepts into clear steps' }, { title: 'Practise', detail: 'Recall questions and mini quizzes' }, { title: 'Reflect', detail: 'Identify what still feels unclear' }],
  },
  'project-mentor': {
    title: 'Project Mentor Agent', subtitle: 'Turn ambitious ideas into shipped work.', label: 'PROJECT GUIDANCE', number: '02',
    icon: FolderKanban, accent: 'violet',
    greeting: 'What are you building?',
    prompt: 'Describe your project, blocker, or next milestone…',
    suggestions: ['Help me plan a production-ready MVP', 'Review my project milestones', 'Break a feature into implementation tasks'],
    panelTitle: 'Project control room',
    panelDescription: 'Keep scope, architecture, risks, and delivery connected.',
    panelItems: [{ title: 'Plan', detail: 'Milestones with clear acceptance criteria' }, { title: 'Build', detail: 'Small, reviewable implementation steps' }, { title: 'Ship', detail: 'Release checks and risk tracking' }],
  },
  'debugging-practice': {
    title: 'AI Debugging Practice', subtitle: 'Learn to reason through bugs, not guess.', label: 'DEBUGGING LAB', number: '03',
    icon: Bug, accent: 'amber',
    greeting: 'Ready to investigate a bug?',
    prompt: 'Describe the bug, paste an error, or choose a practice challenge…',
    suggestions: ['Start a JavaScript debugging challenge', 'Explain how to read a stack trace', 'Give me a bug with progressive hints'],
    panelTitle: 'Debugging workbench',
    panelDescription: 'A deliberate practice loop built around evidence and reasoning.',
    panelItems: [{ title: 'Observe', detail: 'Read symptoms and reproduce the issue' }, { title: 'Hypothesize', detail: 'Test one explanation at a time' }, { title: 'Verify', detail: 'Confirm the fix with a regression test' }],
  },
  'community-guide': {
    title: 'Personalized Community Guide', subtitle: 'Find your next useful connection.', label: 'COMMUNITY DISCOVERY', number: '04',
    icon: Compass, accent: 'blue',
    greeting: 'Where do you want to grow next?',
    prompt: 'Tell me your goals, interests, or what kind of help you need…',
    suggestions: ['Find beginner-friendly open-source tasks', 'Help me choose my next CSE learning path', 'Find the right kind of mentor for my goals'],
    panelTitle: 'Your developer map',
    panelDescription: 'A more relevant path through people, projects, and discussions.',
    panelItems: [{ title: 'Discover', detail: 'Topics and conversations matching your goals' }, { title: 'Connect', detail: 'Peers and mentors with relevant experience' }, { title: 'Contribute', detail: 'Projects and discussions worth joining' }],
  },
};

const isWorkspaceId = (value: string): value is WorkspaceId => value in workspaceConfig;

export const AIWorkspacePage: React.FC = () => {
  const { user, loadingAuth } = useAuth();
  const { getToken } = useClerkAuth();
  const workspaceId = window.location.pathname.split('/').filter(Boolean).at(-1) || '';
  const valid = isWorkspaceId(workspaceId);
  const config = valid ? workspaceConfig[workspaceId] : workspaceConfig['study-buddy'];
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [showInfo, setShowInfo] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [projectContext, setProjectContext] = useState<ProjectContext>(EMPTY_PROJECT_CONTEXT);
  const [showProjectContext, setShowProjectContext] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [historyCollapsed, setHistoryCollapsed] = useState(false);
  const Icon = config.icon;
  const initials = useMemo(() => (user?.name || 'Developer').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(), [user?.name]);

  const requestStudyBuddy = async (message: string, history: Message[], agentId: WorkspaceId = workspaceId as WorkspaceId) => {
    setIsSending(true);
    setRequestError('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Your session has expired. Please sign in again and retry.');
      const endpoint = agentId === 'project-mentor' ? '/api/ai/project-mentor' : '/api/ai/study-buddy';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message, history: history.slice(-16).map(({ role, text }) => ({ role, text })), ...(agentId === 'project-mentor' ? { projectContext } : {}) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'The AI workspace request failed. Please try again.');
      if (typeof data.message !== 'string' || !data.message.trim()) throw new Error('The AI workspace returned an invalid response. Please retry.');
      setMessages((current) => [...current, { role: 'model', text: data.message.trim() }]);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const sendDraft = (value = draft) => {
    const trimmed = value.trim();
    if (!trimmed || isSending) return;
    setDraft('');
    setRequestError('');
    if (workspaceId === 'study-buddy' || workspaceId === 'project-mentor') {
      setMessages((current) => [...current, { role: 'user', text: trimmed }]);
      void requestStudyBuddy(trimmed, messages.slice(-16), workspaceId);
      return;
    }
    setMessages((current) => [...current, { role: 'user', text: trimmed }]);
    setShowInfo(true);
  };

  const retryLastMessage = () => {
    if (isSending) return;
    const lastUserIndex = messages.map((message) => message.role).lastIndexOf('user');
    if (lastUserIndex < 0) return;
    void requestStudyBuddy(messages[lastUserIndex].text, messages.slice(0, lastUserIndex).slice(-16), workspaceId as WorkspaceId);
  };

  if (loadingAuth) return <div className="dc-ai-loading"><span className="dc-ai-loader" /><p>Opening your private workspace…</p></div>;

  if (!user) return (
    <div className="dc-ai-auth-wall">
      <div className="dc-ai-auth-card"><LockKeyhole size={28} /><p className="dc-ai-eyebrow">DEVCOLLECTIVE / PRIVATE WORKSPACE</p><h1>Sign in to continue.</h1><p>This workspace uses your existing DevCollective account. Sign in first, then reopen the tool from your dashboard.</p><button onClick={() => { window.location.href = '/'; }}>Return to DevCollective <ArrowUpRight size={16} /></button></div>
    </div>
  );

  if (!valid) return <div className="dc-ai-auth-wall"><div className="dc-ai-auth-card"><CircleHelp size={28} /><h1>Workspace not found.</h1><p>This AI workspace link is not recognized.</p><button onClick={() => { window.location.href = '/'; }}>Return to DevCollective</button></div></div>;

  return (
    <div className={`dc-ai-app dc-ai-theme-${config.accent}${sidebarCollapsed ? " dc-ai-sidebar-collapsed" : ""}${historyCollapsed ? " dc-ai-history-collapsed" : ""}`}>
      <aside className="dc-ai-sidebar">
        <div className="dc-ai-brand-row"><a className="dc-ai-brand" href="/" aria-label="Return to DevCollective"><span className="dc-ai-brand-mark">D<span>.</span></span><span className="dc-ai-brand-copy">DEVCOLLECTIVE<small>INTELLIGENCE STUDIO</small></span></a><button className="dc-ai-collapse-button dc-ai-sidebar-toggle" type="button" onClick={() => setSidebarCollapsed((value) => !value)} aria-label={sidebarCollapsed ? "Expand left sidebar" : "Collapse left sidebar"} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>{sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</button></div>
        
        {Object.entries(workspaceConfig).map(([id, item]) => {
          const ItemIcon = item.icon;
          return <button key={id} className={`dc-ai-tool-link ${id === workspaceId ? 'is-active' : ''}`} onClick={() => { window.location.href = `/ai-workspace/${id}`; }}><ItemIcon size={16} /><span>{item.title}</span><ChevronRight size={14} /></button>;
        })}
        <div className="dc-ai-sidebar-spacer" />
        <div className="dc-ai-privacy-note"><ShieldCheck size={16} /><span><strong>Your workspace</strong><small>Private to your account</small></span></div>
        <a href="/" className="dc-ai-back-link"><ArrowLeft size={15} /> Back to DevCollective</a>
      </aside>

      <main className="dc-ai-main">
        <header className="dc-ai-topbar"><div className="dc-ai-breadcrumb"><span>{config.title}</span></div><label className="dc-ai-search"><Search size={16} /><input aria-label="Search this workspace" placeholder="Search this workspace" onKeyDown={(event) => { if (event.key === 'Escape') event.currentTarget.value = ''; }} /><kbd>⌘ K</kbd></label><div className="dc-ai-topbar-right"><button className="dc-ai-icon-button" type="button" aria-label="Workspace notifications"><History size={16} /></button><div className="dc-ai-avatar" title={user.name || 'Developer'}>{initials}</div></div></header>
        <div className="dc-ai-content">
          <div className="dc-ai-hero">
            <div className="dc-ai-hero-copy"><h1>{config.title}<span>.</span></h1></div>
            <div className="dc-ai-hero-art" aria-hidden="true"><div className="dc-ai-art-orbit dc-ai-art-orbit-one" /><div className="dc-ai-art-orbit dc-ai-art-orbit-two" /><div className="dc-ai-art-core"><Icon size={30} /></div><span className="dc-ai-art-spark dc-ai-art-spark-one">✳</span><span className="dc-ai-art-spark dc-ai-art-spark-two">✦</span></div>
          </div>

          <div className="dc-ai-workspace-grid">
            <section className="dc-ai-chat-panel">
              <div className="dc-ai-panel-heading"><div className="dc-ai-agent-avatar"><Bot size={18} /></div><div className="dc-ai-assistant-title"><strong>{workspaceId === "study-buddy" ? "Study Buddy" : config.title}</strong>{(workspaceId === "debugging-practice" || workspaceId === "community-guide") && <small>PREVIEW</small>}{isSending && <span className="dc-ai-thinking-label">Thinking…</span>}</div><button type="button" aria-label="Start a new conversation" onClick={() => { setMessages([]); setDraft(''); setShowInfo(false); setRequestError(''); }} disabled={isSending}><Plus size={17} /></button></div>
              {workspaceId === 'project-mentor' && (
                <section className={`dc-ai-project-context${showProjectContext ? ' is-open' : ''}`}>
                  <button type="button" className="dc-ai-project-context-toggle" onClick={() => setShowProjectContext((value) => !value)} aria-expanded={showProjectContext}>
                    <span><FolderKanban size={16} /><strong>Project context</strong><small>{Object.values(projectContext).some((value) => value.trim()) ? 'Details added' : 'Optional · helps tailor advice'}</small></span>
                    <ChevronRight size={16} className="dc-ai-project-context-chevron" />
                  </button>
                  {showProjectContext && (
                    <div className="dc-ai-project-context-fields">
                      <label>Project name<input value={projectContext.name} maxLength={120} onChange={(event) => setProjectContext((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. DevCollective" /></label>
                      <label>Goal and intended users<textarea value={projectContext.goal} maxLength={700} rows={2} onChange={(event) => setProjectContext((current) => ({ ...current, goal: event.target.value }))} placeholder="What are you building, and who is it for?" /></label>
                      <label>Technology stack<input value={projectContext.techStack} maxLength={240} onChange={(event) => setProjectContext((current) => ({ ...current, techStack: event.target.value }))} placeholder="e.g. React, TypeScript, Supabase" /></label>
                      <label>Current stage<select value={projectContext.stage} onChange={(event) => setProjectContext((current) => ({ ...current, stage: event.target.value }))}><option value="">Choose a stage</option><option value="Idea">Idea</option><option value="Planning">Planning</option><option value="MVP development">MVP development</option><option value="Testing">Testing</option><option value="Deployed / maintenance">Deployed / maintenance</option></select></label>
                      <label>Deadline or available time<input value={projectContext.deadline} maxLength={80} onChange={(event) => setProjectContext((current) => ({ ...current, deadline: event.target.value }))} placeholder="e.g. 4 weeks" /></label>
                      <label>Current blocker<textarea value={projectContext.blocker} maxLength={700} rows={2} onChange={(event) => setProjectContext((current) => ({ ...current, blocker: event.target.value }))} placeholder="What is slowing you down right now?" /></label>
                      <div className="dc-ai-project-context-footer"><span>Sent with Project Mentor requests only.</span><button type="button" onClick={() => setProjectContext(EMPTY_PROJECT_CONTEXT)}>Clear details</button></div>
                    </div>
                  )}
                </section>
              )}
              <div
                className="dc-ai-conversation"
                onWheel={(event) => {
                  const container = event.currentTarget;
                  if (container.scrollHeight > container.clientHeight) {
                    container.scrollTop += event.deltaY;
                    event.stopPropagation();
                  }
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.overscrollBehaviorY = 'contain';
                }}
              >
                {messages.length === 0 ? <div className="dc-ai-empty-state"><div className="dc-ai-empty-icon"><WandSparkles size={24} /></div><h2>{config.greeting}</h2><p>{workspaceId === "study-buddy" ? "Ask a question and get a real, step-by-step response from your AI tutor." : workspaceId === "project-mentor" ? "Plan your MVP, break down milestones, and work through project blockers with your AI mentor." : "Start with one of these prompts, or write your own. This workspace is still a UI preview."}</p><div className="dc-ai-suggestions">{config.suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => sendDraft(suggestion)}>{suggestion}<ArrowUpRight size={14} /></button>)}</div></div> : <div className="dc-ai-message-list">{messages.map((message, index) => <div className={"dc-ai-user-message " + (message.role === "model" ? "dc-ai-assistant-message" : "")} key={`${message.role}-${index}`}><span>{message.role === 'user' ? initials : 'AI'}</span><p>{message.text}</p></div>)}{isSending && <div className="dc-ai-thinking" role="status" aria-live="polite"><span className="dc-ai-loader" /><span>Study Buddy is thinking…</span></div>}{requestError && <div className="dc-ai-request-error" role="alert"><div><strong>We couldn’t get a response.</strong><p>{requestError}</p></div><button type="button" onClick={retryLastMessage} disabled={isSending}>Retry</button></div>}{showInfo && <div className="dc-ai-integration-note"><Sparkles size={16} /><div><strong>Prompt captured in this UI preview</strong><p>No AI request has been sent. This workspace is a UI preview while its agent integration is being built.</p><button type="button" onClick={() => setShowInfo(false)}><Check size={13} /> Got it</button></div></div>}</div>}
              </div>
              <form className="dc-ai-composer" onSubmit={(event) => { event.preventDefault(); sendDraft(); }}><textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); if (draft.trim() && !isSending) sendDraft(); } }} placeholder={config.prompt} rows={3} maxLength={workspaceId === 'study-buddy' ? 3000 : 5000} aria-label={config.prompt} /><div className="dc-ai-composer-footer"><span><LockKeyhole size={12} /> Private workspace · {workspaceId === "study-buddy" || workspaceId === "project-mentor" ? "Authenticated AI" : "Preview only"}</span><button type="submit" disabled={!draft.trim() || isSending} aria-label="Send prompt">{isSending ? <span className="dc-ai-button-spinner" aria-hidden="true" /> : <Send size={16} />}<span>{isSending ? "Thinking…" : workspaceId === "study-buddy" ? "Ask Study Buddy" : workspaceId === "project-mentor" ? "Ask Project Mentor" : "Preview prompt"}</span></button></div></form>
            </section>

            <aside className="dc-ai-context-panel dc-ai-history-panel">
              <div className="dc-ai-history-heading"><div><History size={16} /><h2>History</h2></div><div className="dc-ai-history-actions"><span>{messages.filter((item) => item.role === 'user').length}/50</span><button className="dc-ai-collapse-button" type="button" onClick={() => setHistoryCollapsed((value) => !value)} aria-label={historyCollapsed ? "Expand right history panel" : "Collapse right history panel"} title={historyCollapsed ? "Expand history" : "Collapse history"}>{historyCollapsed ? <PanelRightOpen size={16} /> : <PanelRightClose size={16} />}</button></div></div>
              <div className="dc-ai-history-list">
                {messages.filter((item) => item.role === 'user').length === 0 ? <div className="dc-ai-history-empty"><div className="dc-ai-history-empty-icon"><MessageSquareText size={18} /></div><strong>Your conversations</strong><p>Your prompts will appear here as you chat with {config.title}.</p></div> : messages.map((item, index) => item.role === 'user' ? <button type="button" className="dc-ai-history-item" key={index} onClick={() => { setDraft(item.text); }}><span className="dc-ai-history-item-icon"><MessageSquareText size={15} /></span><span><strong>{item.text.length > 34 ? item.text.slice(0, 34).trimEnd() + '…' : item.text}</strong><small>{config.title} · Prompt {messages.slice(0, index + 1).filter((entry) => entry.role === 'user').length}</small></span></button> : null)}
              </div>
              <button type="button" className="dc-ai-clear-history" onClick={() => { setMessages([]); setDraft(''); setShowInfo(false); setRequestError(''); }} disabled={isSending}><History size={15} /> Clear history</button>
            </aside>
          </div>
          
        </div>
      </main>
    </div>
  );
};

export default AIWorkspacePage;
