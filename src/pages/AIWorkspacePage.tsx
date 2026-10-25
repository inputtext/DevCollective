import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth as useClerkAuth } from '@clerk/react';
import { ArrowLeft, ArrowUpRight, BookOpen, Bot, Bug, Check, ChevronRight, CircleHelp, Compass, FolderKanban, History, LockKeyhole, MessageSquareText, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Plus, Search, Send, ShieldCheck, Sparkles, Terminal, WandSparkles, Bookmark, FileText, Pin, Upload, X, Maximize2, Minimize2, Moon, Sun, ArrowDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MarkdownMessage } from '../components/MarkdownMessage';
import { DebuggingLab } from '../components/DebuggingLab';
import { BrandMark } from '../components/BrandMark';
import { StudyResponseActions, StudyArtifactCard, STUDY_QUICK_PROMPTS, type StudyAction } from '../components/StudyBuddyTools';
import { addStudyArtifact, compactStudyHistory, emptyStudyNotebook, makeStudyActionPrompt, readStudyNotebook, STUDY_CONTEXT_LIMIT, studyPromptWithContext, writeStudyNotebook, type StudyArtifact, type StudyNotebook } from '../lib/studyBuddyNotebook';

type WorkspaceId = 'study-buddy' | 'project-mentor' | 'debugging-practice' | 'community-guide';
type Message = { role: 'user' | 'model'; text: string };
type ProjectContext = { name: string; goal: string; techStack: string; stage: string; deadline: string; blocker: string };
type ProgressTask = { id: string; title: string; status: 'not_started' | 'in_progress' | 'completed' };
type ProgressMilestone = { id: string; title: string; tasks: ProgressTask[] };
type PlanProgress = { milestones: ProgressMilestone[] };
type SavedProjectPlan = { id: string; title: string; project_context: ProjectContext; plan_content: string; progress?: PlanProgress; created_at: string; updated_at: string };
type SavedProjectConversation = { id: string; title: string; project_context: ProjectContext; messages: Message[]; created_at: string; updated_at: string };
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
  const { getToken, userId } = useClerkAuth();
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
  const [savedPlans, setSavedPlans] = useState<SavedProjectPlan[]>([]);
  const [showSavedPlans, setShowSavedPlans] = useState(false);
  const [savedConversations, setSavedConversations] = useState<SavedProjectConversation[]>([]);
  const [showSavedConversations, setShowSavedConversations] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [savingConversation, setSavingConversation] = useState(false);
  const [savingMessageIndex, setSavingMessageIndex] = useState<number | null>(null);
  const [savedPlansError, setSavedPlansError] = useState('');
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [planProgress, setPlanProgress] = useState<PlanProgress>({ milestones: [] });
  const [progressSaving, setProgressSaving] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [historyCollapsed, setHistoryCollapsed] = useState(true);
  const [studyTab, setStudyTab] = useState<'history' | 'saved' | 'notes' | 'context'>('history');
  const [studyNotebook, setStudyNotebook] = useState<StudyNotebook>(emptyStudyNotebook);
  const [studyNotebookOwner, setStudyNotebookOwner] = useState<string | null>(null);
  const [studyNotice, setStudyNotice] = useState('');
  const [learningTrackContext, setLearningTrackContext] = useState('');
  const [useLearningTrackContext, setUseLearningTrackContext] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [collapsedAnswers, setCollapsedAnswers] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [studyTheme, setStudyTheme] = useState<'pastel' | 'midnight'>(() =>
    window.localStorage.getItem('dc-study-theme') === 'midnight' ? 'midnight' : 'pastel');
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [mentorFocusReading, setMentorFocusReading] = useState(false);
  const [studyShortcut, setStudyShortcut] = useState<StudyAction | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const promptInputRef = useRef<HTMLTextAreaElement>(null);
  const noteUploadRef = useRef<HTMLInputElement>(null);
  const endOfConversationRef = useRef<HTMLDivElement>(null);
  // In-flight responses must never cross Clerk account boundaries.
  const activeClerkUserIdRef = useRef(userId);
  activeClerkUserIdRef.current = userId;
  const [minimalUI, setMinimalUI] = useState(() => window.localStorage.getItem('dc-ai-ui-mode') !== 'classic');
  const [wallpaper, setWallpaper] = useState(() => window.localStorage.getItem('dc-ai-wallpaper') || 'aurora');
  const [wallpaperBlur, setWallpaperBlur] = useState(() => window.localStorage.getItem('dc-ai-wallpaper-blur') !== 'false');
  const [opaquePanels, setOpaquePanels] = useState(() => window.localStorage.getItem('dc-ai-opaque-panels') !== 'false');
  const [showAppearance, setShowAppearance] = useState(false);
  const Icon = config.icon;

  useEffect(() => {
    window.localStorage.setItem('dc-study-theme', studyTheme);
  }, [workspaceId, studyTheme]);

  useEffect(() => {
    window.localStorage.setItem('dc-ai-ui-mode', minimalUI ? 'minimal' : 'classic');
  }, [minimalUI]);
  useEffect(() => { window.localStorage.setItem('dc-ai-wallpaper', wallpaper); }, [wallpaper]);
  useEffect(() => { window.localStorage.setItem('dc-ai-wallpaper-blur', String(wallpaperBlur)); }, [wallpaperBlur]);
  useEffect(() => { window.localStorage.setItem('dc-ai-opaque-panels', String(opaquePanels)); }, [opaquePanels]);

  useEffect(() => {
    setStudyNotebookOwner(null);
    setStudyNotebook(userId ? readStudyNotebook(window.localStorage, userId) : emptyStudyNotebook());
    setStudyNotebookOwner(userId || null);
    setStudyNotice('');
    setLearningTrackContext('');setUseLearningTrackContext(false);
    setMessages([]); setDraft(''); setSearchQuery(''); setCollapsedAnswers([]);
    setStudyShortcut(null); setComposerExpanded(false);
    setIsSending(false); setRequestError('');
  }, [userId]);
  useEffect(() => {
    if (!userId || studyNotebookOwner !== userId) return;
    if (!writeStudyNotebook(window.localStorage, userId, studyNotebook)) setStudyNotice('Browser storage is unavailable or full. Material was not saved.');
  }, [userId, studyNotebookOwner, studyNotebook]);
  useEffect(() => {
    if (workspaceId !== 'study-buddy') return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [workspaceId]);

  useEffect(() => {
    if (workspaceId !== 'study-buddy' || searchQuery.trim()) return;
    endOfConversationRef.current?.scrollIntoView({ block: 'end', behavior: 'instant' });
  }, [messages.length, workspaceId, searchQuery]);


  // Optional curriculum context. Disabled by default: students explicitly opt
  // into including their current learning track with a Study Buddy AI request.
  useEffect(() => {
    if(workspaceId!=='study-buddy' || !userId)return;
    let cancelled=false;
    getToken().then(token=>{
      if(!token)throw new Error('Not authenticated.');
      const authenticated:RequestInit={credentials:'same-origin',headers:{Authorization:'Bearer '+token}};
      return Promise.all([
        fetch('/api/vnext/catalog',authenticated),
        fetch('/api/vnext/me',authenticated)
      ]);
    }).then(async([catalogResponse,meResponse])=>{
      if(!catalogResponse.ok || !meResponse.ok)return;
      const catalog=await catalogResponse.json(),mine=await meResponse.json();
      const enrolled=mine?.enrollment?.track_id;
      if(!enrolled || !Array.isArray(catalog?.tracks) || !Array.isArray(catalog?.lessons))return;
      const track=catalog.tracks.find((item:{id:string})=>item.id===enrolled);
      const required=catalog.lessons.filter((item:{track_id:string;level_number:number})=>
        item.track_id===enrolled && item.level_number>0);
      const verified=new Set((mine?.submissions || []).filter((item:{status:string})=>
        item.status==='approved').map((item:{lesson_id:string})=>item.lesson_id));
      const lesson=required.find((item:{id:string})=>!verified.has(item.id));
      if(!cancelled)setLearningTrackContext(
        'Enrolled track: '+String(track?.title || enrolled)+
        (lesson?' | Next verified lesson: '+String(lesson.title)+' | Goal: '+String(lesson.summary):' | Required lessons completed'));
    }).catch(()=>{if(!cancelled)setLearningTrackContext('');});
    return ()=>{cancelled=true;};
  },[workspaceId,userId,getToken]);

  const saveStudyItem = (kind: 'answer' | 'note', content: string) => {
    if (!userId || studyNotebookOwner !== userId) { setStudyNotice('Sign in to save materials.'); return; }
    const item: StudyArtifact = { id: Date.now() + '-' + Math.random().toString(36).slice(2),
      kind, title: content.replace(/[#*_~\n]+/g, ' ').trim().slice(0, 78) || 'Study material',
      content, createdAt: Date.now() };
    setStudyNotebook(current => addStudyArtifact(current, item));
    setStudyNotice(kind === 'note' ? 'Study notes saved in this browser.' : 'Answer saved in this browser.');
  };
  const copyStudyAnswer = async (content: string, index: number) => {
    try { await navigator.clipboard.writeText(content); setCopiedIndex(index); setStudyNotice('Answer copied.'); }
    catch { setStudyNotice('Could not access clipboard. Select text to copy manually.'); }
  };
  const openStudyArtifact = (item: StudyArtifact) => {
    setMessages(current => [...current,
      { role: 'user', text: 'Opened ' + (item.kind === 'note' ? 'notes' : 'saved answer') + ': ' + item.title },
      { role: 'model', text: item.content }]);
    setHistoryCollapsed(true); setSearchQuery(''); setStudyNotice('Opened saved material in your chat.');
  };
  const prepareStudyPrompt = (prompt: string) => { setDraft(prompt); promptInputRef.current?.focus(); };
  const chooseStudyShortcut = (action: StudyAction) => {
    if (isSending) return;
    if (!draft.trim()) {
      const latestAnswer = [...messages].reverse().find(message => message.role === 'model');
      if (latestAnswer) { runStudyAction(action, latestAnswer.text); return; }
    }
    setStudyShortcut(action);
    setStudyNotice(action === 'quiz' ? 'Enter a topic to start an interactive quiz.' : 'Enter a topic or paste text, then send.');
    promptInputRef.current?.focus();
  };
  const readStudyTextNote = async (file?: File) => {
    if (!file) return;
    if (!/\.(txt|md|markdown)$/i.test(file.name) || file.size > 100_000) {
      setStudyNotice('Choose a .txt or .md note under 100 KB. PDF import is not supported here.'); return;
    }
    try {
      const content = await file.text();
      prepareStudyPrompt('Help me study these notes:\n\n' + content.slice(0, 2200));
      setStudyNotice('Note added to composer. Review it before sending.');
    } catch { setStudyNotice('Could not read this note.'); }
    finally { if (noteUploadRef.current) noteUploadRef.current.value = ''; }
  };

  const initials = useMemo(() => (user?.name || 'Developer').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(), [user?.name]);

  useEffect(() => {
    if (workspaceId !== 'project-mentor' || !user) return;
    let cancelled = false;
    const loadPlans = async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const response = await fetch('/api/ai/project-mentor/plans', { headers: { Authorization: `Bearer ${token}` } });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Could not load saved plans.');
        if (!cancelled) setSavedPlans(Array.isArray(data.plans) ? data.plans : []);
      } catch (error) {
        if (!cancelled) { setSavedPlansError(error instanceof Error ? error.message : 'Could not load saved plans.'); setShowSavedPlans(true); }
      }
    };
    void loadPlans();
    return () => { cancelled = true; };
  }, [workspaceId, user, getToken]);

  useEffect(() => {
    if (workspaceId !== 'project-mentor' || !user) return;
    let cancelled = false;
    const loadConversations = async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const response = await fetch('/api/ai/project-mentor/conversations', { headers: { Authorization: `Bearer ${token}` } });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Could not load saved conversations.');
        if (!cancelled) setSavedConversations(Array.isArray(data.conversations) ? data.conversations : []);
      } catch (error) {
        if (!cancelled) setSavedPlansError(error instanceof Error ? error.message : 'Could not load saved conversations.');
      }
    };
    void loadConversations();
    return () => { cancelled = true; };
  }, [workspaceId, user, getToken]);

  const saveConversation = async () => {
    if (workspaceId !== 'project-mentor' || messages.length === 0 || isSending || savingConversation) return;
    setSavingConversation(true);
    setSavedPlansError('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Your session has expired. Please sign in again.');
      const firstPrompt = messages.find((item) => item.role === 'user')?.text.trim() || 'Project conversation';
      const title = (projectContext.name.trim() ? `${projectContext.name.trim()} — ${firstPrompt}` : firstPrompt).slice(0, 180) || 'Project conversation';
      const payload = { title, messages: messages.slice(-100), projectContext };
      const endpoint = activeConversationId ? `/api/ai/project-mentor/conversations/${encodeURIComponent(activeConversationId)}` : '/api/ai/project-mentor/conversations';
      const response = await fetch(endpoint, { method: activeConversationId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.conversation) throw new Error(typeof data.error === 'string' ? data.error : 'Could not save this conversation.');
      const saved = data.conversation as SavedProjectConversation;
      setActiveConversationId(saved.id);
      setSavedConversations((current) => [saved, ...current.filter((item) => item.id !== saved.id)].slice(0, 50));
      setShowSavedConversations(true);
      setShowSavedPlans(false);
      setHistoryCollapsed(false);
    } catch (error) {
      setSavedPlansError(error instanceof Error ? error.message : 'Could not save this conversation.');
    } finally {
      setSavingConversation(false);
    }
  };

  const openSavedConversation = async (conversationId: string) => {
    setSavedPlansError('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Your session has expired. Please sign in again.');
      const response = await fetch(`/api/ai/project-mentor/conversations/${encodeURIComponent(conversationId)}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.conversation) throw new Error(typeof data.error === 'string' ? data.error : 'Could not open this conversation.');
      const conversation = data.conversation as SavedProjectConversation;
      setMessages(Array.isArray(conversation.messages) ? conversation.messages : []);
      setProjectContext({ ...EMPTY_PROJECT_CONTEXT, ...(conversation.project_context || {}) });
      setActiveConversationId(conversation.id);
      setDraft(''); setRequestError(''); setShowInfo(false);
      setShowSavedConversations(true); setShowSavedPlans(false);
    } catch (error) {
      setSavedPlansError(error instanceof Error ? error.message : 'Could not open this conversation.');
    }
  };
  const savePlan = async (messageIndex: number) => {
    const planMessage = messages[messageIndex];
    if (workspaceId !== 'project-mentor' || !planMessage || planMessage.role !== 'model' || savingMessageIndex !== null) return;
    const previousUserMessage = [...messages.slice(0, messageIndex)].reverse().find((item) => item.role === 'user');
    if (!previousUserMessage) return;
    setSavingMessageIndex(messageIndex);
    setSavedPlansError('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Your session has expired. Please sign in again.');
      const title = (projectContext.name.trim() ? `${projectContext.name.trim()} — ${previousUserMessage.text.trim()}` : previousUserMessage.text.trim()).slice(0, 180) || 'Project plan';
      const response = await fetch('/api/ai/project-mentor/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, planContent: planMessage.text, projectContext }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Could not save this plan.');
      setSavedPlans((current) => [data.plan, ...current.filter((plan) => plan.id !== data.plan.id)].slice(0, 50));
      setShowSavedPlans(true);
      setHistoryCollapsed(false);
    } catch (error) {
      setSavedPlansError(error instanceof Error ? error.message : 'Could not save this plan.');
      setShowSavedPlans(true);
    } finally {
      setSavingMessageIndex(null);
    }
  };

  const progressFromPlan = (content: string): PlanProgress => {
    const lines = content.split(/\\r?\\n/);
    const milestones: ProgressMilestone[] = [];
    let current: ProgressMilestone | null = null;
    lines.forEach((raw, index) => {
      const line = raw.trim();
      const heading = line.match(/^#{1,3}\\s+(.+)$/) || line.match(/^\\*\\*(.{3,100})\\*\\*:?$/);
      if (heading) {
        current = { id: `milestone-${index}`, title: heading[1].replace(/\\*\\*/g, '').trim().slice(0, 180), tasks: [] };
        milestones.push(current);
        return;
      }
      const taskMatch = line.match(/^(?:[-*+]\\s+)?(?:\\[[ xX]\\]\\s+)(.+)$/) || line.match(/^[-*+]\\s+(.+)$/);
      if (taskMatch && current && current.tasks.length < 80) {
        const title = taskMatch[1].trim();
        if (title.length > 2 && current.tasks.length < 80) current.tasks.push({ id: `task-${index}`, title: title.slice(0, 240), status: /^\\[[xX]\\]/.test(line) ? 'completed' : 'not_started' });
      }
    });
    return { milestones: milestones.slice(0, 40) };
  };

  const persistProgress = async () => {
    if (!activePlanId || progressSaving) return;
    setProgressSaving(true);
    setSavedPlansError('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Your session has expired. Please sign in again.');
      const response = await fetch(`/api/ai/project-mentor/plans/${encodeURIComponent(activePlanId)}/progress`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ progress: planProgress }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Could not save progress.');
      setSavedPlans((current) => current.map((plan) => plan.id === activePlanId ? { ...plan, progress: data.plan.progress, updated_at: data.plan.updated_at } : plan));
    } catch (error) {
      setSavedPlansError(error instanceof Error ? error.message : 'Could not save progress.');
    } finally {
      setProgressSaving(false);
    }
  };

  const openSavedPlan = async (planId: string) => {
    try {
      const token = await getToken();
      if (!token) throw new Error('Your session has expired. Please sign in again.');
      const response = await fetch(`/api/ai/project-mentor/plans/${encodeURIComponent(planId)}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.plan) throw new Error(typeof data.error === 'string' ? data.error : 'Could not open this saved plan.');
      const plan = data.plan as SavedProjectPlan;
      setProjectContext({ ...EMPTY_PROJECT_CONTEXT, ...(plan.project_context || {}) });
      setActivePlanId(plan.id);
      setPlanProgress(plan.progress?.milestones ? plan.progress : progressFromPlan(plan.plan_content));
      setMessages([{ role: 'user', text: `Saved plan: ${plan.title}` }, { role: 'model', text: plan.plan_content }]);
      setShowSavedPlans(true);
      setRequestError('');
      setShowInfo(false);
    } catch (error) {
      setSavedPlansError(error instanceof Error ? error.message : 'Could not open this saved plan.');
    }
  };

  const requestStudyBuddy = async (message: string, history: Message[], agentId: WorkspaceId = workspaceId as WorkspaceId, saveGeneratedNote = false) => {
    const requestingClerkUserId = userId;
    setIsSending(true);
    setRequestError('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Your session has expired. Please sign in again and retry.');
      if (requestingClerkUserId !== activeClerkUserIdRef.current) return;
      const endpoint = agentId === 'project-mentor' ? '/api/ai/project-mentor' : '/api/ai/study-buddy';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: agentId === 'study-buddy' ? studyPromptWithContext(message, [studyNotebook.pinnedContext, useLearningTrackContext ? learningTrackContext : ''].filter(Boolean).join('\n')).slice(0, 3000) : message, history: agentId === 'study-buddy' ? compactStudyHistory(history) : history.slice(-16).map(({ role, text }) => ({ role, text })), ...(agentId === 'project-mentor' ? { projectContext } : {}) }),
      });
      const data = await response.json().catch(() => ({}));
      if (requestingClerkUserId !== activeClerkUserIdRef.current) return;
      if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'The AI workspace request failed. Please try again.');
      if (typeof data.message !== 'string' || !data.message.trim()) throw new Error('The AI workspace returned an invalid response. Please retry.');
      setMessages((current) => [...current, { role: 'model', text: data.message.trim() }]);
      if (saveGeneratedNote && agentId === 'study-buddy') saveStudyItem('note', data.message.trim());
    } catch (error) {
      if (requestingClerkUserId === activeClerkUserIdRef.current) {
        setRequestError(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
      }
    } finally {
      if (requestingClerkUserId === activeClerkUserIdRef.current) setIsSending(false);
    }
  };

  const sendDraft = (value = draft) => {
    const trimmed = value.trim();
    if (!trimmed || isSending) return;
    const selectedAction = workspaceId === 'study-buddy' ? studyShortcut : null;
    const preparedRequest = selectedAction ? makeStudyActionPrompt(selectedAction, trimmed) : trimmed;
    setDraft('');
    setRequestError('');
    if (workspaceId === 'study-buddy') setStudyShortcut(null);
    setComposerExpanded(false);
    if (workspaceId === 'study-buddy' || workspaceId === 'project-mentor') {
      setMessages((current) => [...current, { role: 'user', text: selectedAction ? selectedAction.toUpperCase() + ': ' + trimmed : trimmed }]);
      void requestStudyBuddy(preparedRequest, messages.slice(-16), workspaceId, selectedAction === 'notes');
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


  const runStudyAction = (action: StudyAction, content: string) => {
    if (isSending) return;
    const prompt = makeStudyActionPrompt(action, content);
    const labels: Record<StudyAction, string> = {
      simplify: 'Explain that more simply', summarize: 'Summarize the key points',
      quiz: 'Quiz me on this', notes: 'Turn this into study notes',
      practice: 'Give me practice questions', followup: 'Go deeper into this topic',
    };
    setMessages(current => [...current, { role: 'user', text: labels[action] }]);
    void requestStudyBuddy(prompt, messages.slice(-14), 'study-buddy', action === 'notes');
  };
  const regenerateStudyAnswer = (index: number) => {
    if (isSending) return;
    const preceding = [...messages.slice(0, index)].reverse().find(item => item.role === 'user');
    if (!preceding) return;
    setMessages(current => [...current, { role: 'user', text: 'Regenerate the answer more clearly' }]);
    void requestStudyBuddy('Provide a fresh, accurate answer to: ' + preceding.text.slice(0, 2000), messages.slice(0, index).slice(-14), 'study-buddy');
  };
  const searchedMessages = messages.map((message, index) => ({ message, index }))
    .filter(({ message }) => workspaceId !== 'study-buddy' || !searchQuery.trim() ||
      message.text.toLowerCase().includes(searchQuery.trim().toLowerCase()));

  if (loadingAuth) return <div className="dc-ai-loading"><span className="dc-ai-loader" /><p>Opening your private workspace…</p></div>;

  if (!user) return (
    <div className="dc-ai-auth-wall">
      <div className="dc-ai-auth-card"><LockKeyhole size={28} /><p className="dc-ai-eyebrow">DEVCOLLECTIVE / PRIVATE WORKSPACE</p><h1>Sign in to continue.</h1><p>This workspace uses your existing DevCollective account. Sign in first, then reopen the tool from your dashboard.</p><button onClick={() => { window.location.href = '/'; }}>Return to DevCollective <ArrowUpRight size={16} /></button></div>
    </div>
  );

  if (!valid) return <div className="dc-ai-auth-wall"><div className="dc-ai-auth-card"><CircleHelp size={28} /><h1>Workspace not found.</h1><p>This AI workspace link is not recognized.</p><button onClick={() => { window.location.href = '/'; }}>Return to DevCollective</button></div></div>;

  return (
    <div className={`dc-ai-app dc-ai-theme-${config.accent} dc-ai-wallpaper-${wallpaper}${wallpaperBlur ? " dc-ai-wallpaper-blur" : ""}${opaquePanels ? " dc-ai-opaque-panels" : " dc-ai-glass-panels"}${minimalUI ? " dc-ai-minimal" : ""}${sidebarCollapsed ? " dc-ai-sidebar-collapsed" : ""}${historyCollapsed ? " dc-ai-history-collapsed" : ""}${" dc-ai-study-refined dc-study-theme-" + studyTheme + (composerExpanded ? " dc-study-composer-expanded" : "")}${workspaceId !== "study-buddy" ? " dc-ai-collective-refined dc-ai-experience-" + workspaceId + (workspaceId === "project-mentor" && mentorFocusReading ? " dc-mentor-focus-reading" : "") : ""}`}>
      <aside className="dc-ai-sidebar">
        <div className="dc-ai-brand-row"><a className="dc-ai-brand" href="/" aria-label="Return to DevCollective"><span className="dc-ai-brand-mark"><BrandMark size={32}/></span><span className="dc-ai-brand-copy">DEVCOLLECTIVE<small>INTELLIGENCE STUDIO</small></span></a><button className="dc-ai-collapse-button dc-ai-sidebar-toggle" type="button" onClick={() => setSidebarCollapsed((value) => !value)} aria-label={sidebarCollapsed ? "Expand left sidebar" : "Collapse left sidebar"} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>{sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</button></div>
        
        {Object.entries(workspaceConfig).map(([id, item]) => {
          const ItemIcon = item.icon;
          return <button key={id} className={`dc-ai-tool-link ${id === workspaceId ? 'is-active' : ''}`} onClick={() => { window.location.href = `/ai-workspace/${id}`; }}><ItemIcon size={16} /><span>{item.title}</span><ChevronRight size={14} /></button>;
        })}
        <div className="dc-ai-sidebar-spacer" />
        <div className="dc-ai-privacy-note"><ShieldCheck size={16} /><span><strong>Your workspace</strong><small>Private to your account</small></span></div>
        <a href="/" className="dc-ai-back-link"><ArrowLeft size={15} /> Back to DevCollective</a>
      </aside>

      <main className="dc-ai-main">
        <header className="dc-ai-topbar"><div className="dc-ai-breadcrumb"><span>{config.title}</span></div><label className="dc-ai-search"><Search size={16}/><input ref={searchInputRef} aria-label="Search workspace messages" placeholder={workspaceId === 'study-buddy' ? 'Search conversation' : 'Search this workspace'} value={workspaceId === 'study-buddy' ? searchQuery : undefined} onChange={workspaceId === 'study-buddy' ? e => setSearchQuery(e.target.value) : undefined} onKeyDown={event => { if (event.key === 'Escape') { if (workspaceId === 'study-buddy') setSearchQuery(''); else event.currentTarget.value = ''; } }}/><kbd>⌘ K</kbd></label><div className="dc-ai-topbar-right">{<button type="button" className="dc-study-theme-toggle" onClick={() => setStudyTheme(t => t === 'pastel' ? 'midnight' : 'pastel')} title={studyTheme === 'pastel' ? 'Switch to Midnight' : 'Switch to Pastel'} aria-label={studyTheme === 'pastel' ? 'Switch Study Buddy to dark theme' : 'Switch Study Buddy to pastel theme'}>{studyTheme === 'pastel' ? <Moon size={16}/> : <Sun size={16}/>}<span>{studyTheme === 'pastel' ? 'Midnight' : 'Pastel'}</span></button>}<button className="dc-ai-mode-toggle" type="button" onClick={() => setMinimalUI((value) => !value)} aria-label={minimalUI ? 'Switch to classic workspace design' : 'Switch to minimalist workspace design'} title={minimalUI ? 'Switch to classic design' : 'Switch to minimalist design'}>{minimalUI ? 'Classic UI' : 'Minimal UI'}</button><div className="dc-ai-appearance-wrap"><button className="dc-ai-mode-toggle" type="button" onClick={() => setShowAppearance((value) => !value)} aria-expanded={showAppearance} aria-label="Customize wallpaper and background">Appearance</button>{showAppearance && <div className="dc-ai-appearance-popover"><strong>Workspace appearance</strong><label>Wallpaper<select value={wallpaper} onChange={(event) => setWallpaper(event.target.value)}><option value="aurora">Aurora</option><option value="ocean">Ocean</option><option value="dusk">Dusk</option><option value="mesh">Soft mesh</option><option value="none">No wallpaper</option></select></label><div className="dc-ai-appearance-options"><button type="button" className={wallpaperBlur ? 'is-selected' : ''} onClick={() => setWallpaperBlur(true)}>Blur wallpaper</button><button type="button" className={!wallpaperBlur ? 'is-selected' : ''} onClick={() => setWallpaperBlur(false)}>Clear wallpaper</button></div><div className="dc-ai-appearance-options"><button type="button" className={opaquePanels ? 'is-selected' : ''} onClick={() => setOpaquePanels(true)}>Opaque panels</button><button type="button" className={!opaquePanels ? 'is-selected' : ''} onClick={() => setOpaquePanels(false)}>Glass panels</button></div></div>}</div><button className="dc-ai-icon-button" type="button" aria-label="Workspace notifications"><History size={16} /></button><div className="dc-ai-avatar" title={user.name || 'Developer'}>{initials}</div></div></header>
        <div className="dc-ai-content">
          <div className="dc-ai-hero">
            <div className="dc-ai-hero-copy">{workspaceId === 'study-buddy' && <span className="dc-study-eyebrow"><BookOpen size={13}/> Your learning workspace</span>}<h1>{workspaceId === 'study-buddy' ? 'Study Buddy' : config.title}<span>.</span></h1><p>{workspaceId === 'study-buddy' ? 'Ask questions. Understand concepts. Learn at your pace.' : config.subtitle}</p></div>
            <div className="dc-ai-hero-art" aria-hidden="true"><div className="dc-ai-art-orbit dc-ai-art-orbit-one" /><div className="dc-ai-art-orbit dc-ai-art-orbit-two" /><div className="dc-ai-art-core"><Icon size={30} /></div><span className="dc-ai-art-spark dc-ai-art-spark-one">✳</span><span className="dc-ai-art-spark dc-ai-art-spark-two">✦</span></div>
          </div>

          {workspaceId === 'study-buddy' && <div className="dc-study-toolbar" aria-label="Conversation tools"><span className="dc-study-conversation-label"><Sparkles size={15}/> Focused learning</span><div className="dc-study-toolbar-actions"><button type="button" className="dc-study-jump-latest" onClick={() => { setSearchQuery(''); window.requestAnimationFrame(() => endOfConversationRef.current?.scrollIntoView({behavior:'smooth',block:'end'})); }}><ArrowDown size={15}/> Latest</button><button type="button" className="dc-study-panel-toggle" aria-expanded={!historyCollapsed} onClick={() => setHistoryCollapsed(v => !v)}>{historyCollapsed ? <PanelRightOpen size={16}/> : <PanelRightClose size={16}/>} {historyCollapsed ? 'Study tools' : 'Hide tools'}</button></div></div>}
          {workspaceId !== 'study-buddy' && <div className="dc-collective-toolbar" aria-label="Workspace actions"><span className="dc-collective-workspace-label"><Icon size={15}/>{workspaceId === 'project-mentor' ? 'Plan and build' : workspaceId === 'debugging-practice' ? 'Hands-on debugging' : 'Discover and connect'}</span><div className="dc-collective-toolbar-actions">{workspaceId === 'project-mentor' && <><button type="button" className="dc-mentor-focus-button" aria-pressed={mentorFocusReading} onClick={() => {setMentorFocusReading(value => !value);setShowProjectContext(false);setHistoryCollapsed(true);setComposerExpanded(false);}}>{mentorFocusReading ? <Minimize2 size={15}/> : <Maximize2 size={15}/>} {mentorFocusReading ? 'Exit reading mode' : 'Focus reading'}</button><button type="button" onClick={() => {setMentorFocusReading(false);setShowProjectContext(value => !value);setHistoryCollapsed(true);}} aria-expanded={showProjectContext}><FolderKanban size={15}/> {showProjectContext ? 'Hide details' : 'Project details'}</button></>}{workspaceId !== 'debugging-practice' && <button type="button" aria-expanded={!historyCollapsed} onClick={() => {setMentorFocusReading(false);setHistoryCollapsed(value => !value);}}>{historyCollapsed ? <PanelRightOpen size={15}/> : <PanelRightClose size={15}/>} {historyCollapsed ? workspaceId === 'project-mentor' ? 'Plans & history' : 'History' : 'Hide panel'}</button>}</div></div>}
          {workspaceId === 'study-buddy' && studyNotice && <p className="dc-study-global-status" role="status">{studyNotice}<button type="button" aria-label="Dismiss notice" onClick={() => setStudyNotice('')}><X size={13}/></button></p>}
          <div className="dc-ai-workspace-grid">
            {workspaceId === 'debugging-practice' ? <DebuggingLab /> : <section className="dc-ai-chat-panel">
              <div className="dc-ai-panel-heading"><div className="dc-ai-agent-avatar"><Bot size={18} /></div><div className="dc-ai-assistant-title"><strong>{workspaceId === "study-buddy" ? "Study Buddy" : config.title}</strong>{workspaceId === "community-guide" && <small>PREVIEW</small>}{isSending && <span className="dc-ai-thinking-label">Thinking…</span>}</div>{workspaceId === 'project-mentor' && <button type="button" className="dc-ai-save-conversation-button" onClick={() => void saveConversation()} disabled={messages.length === 0 || isSending || savingConversation} title={messages.length === 0 ? 'Start a conversation before saving' : activeConversationId ? 'Save changes to this conversation' : 'Save this conversation'}>{savingConversation ? 'Saving…' : activeConversationId ? 'Save changes' : 'Save conversation'}</button>}<button type="button" aria-label="Start a new conversation" onClick={() => { setMessages([]); setDraft(''); setShowInfo(false); setRequestError(''); setActiveConversationId(null); setShowSavedConversations(false); setShowSavedPlans(false); }} disabled={isSending}><Plus size={17} /></button></div>
              {workspaceId === 'project-mentor' && (
                <section className={`dc-ai-project-context${showProjectContext ? ' is-open' : ''}`}>
                  <button type="button" className="dc-ai-project-context-toggle" onClick={() => setShowProjectContext((value) => !value)} aria-expanded={showProjectContext}>
                    <span><FolderKanban size={16} /><strong>Project context</strong><small>{Object.values(projectContext).some((value) => typeof value === 'string' && value.trim().length > 0) ? 'Details added' : 'Optional · helps tailor advice'}</small></span>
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
                  // Native scrolling is smoother for long Project Mentor replies.
                  // Avoid manually adding wheel delta a second time.
                  if (workspaceId === 'project-mentor') return;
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
                {messages.length === 0 ? <div className="dc-ai-empty-state"><div className="dc-ai-empty-icon"><WandSparkles size={24} /></div><h2>{config.greeting}</h2><p>{workspaceId === "study-buddy" ? "Ask a question and get a real, step-by-step response from your AI tutor." : workspaceId === "project-mentor" ? "Plan your MVP, break down milestones, and work through project blockers with your AI mentor." : "Start with one of these prompts, or write your own. This workspace is still a UI preview."}</p><div className="dc-ai-suggestions">{config.suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => sendDraft(suggestion)}>{suggestion}<ArrowUpRight size={14} /></button>)}</div></div> : <div className="dc-ai-message-list">{searchedMessages.map(({message,index}) => <div className={"dc-ai-user-message " + (message.role === "model" ? "dc-ai-assistant-message" : "")} key={message.role + "-" + index}><span>{message.role === 'user' ? initials : 'AI'}</span><div className="dc-ai-message-body">{message.role === 'model' ? <div className={workspaceId === 'study-buddy' && collapsedAnswers.includes(index) ? 'dc-study-response-content is-collapsed' : 'dc-study-response-content'}><MarkdownMessage content={message.text}/></div> : <p className="dc-ai-user-text">{message.text}</p>}
  {workspaceId === 'study-buddy' && message.role === 'model' && <StudyResponseActions content={message.text} longResponse={message.text.length > 900} collapsed={collapsedAnswers.includes(index)} busy={isSending} copied={copiedIndex === index} onCopy={() => void copyStudyAnswer(message.text,index)} onSave={() => saveStudyItem('answer',message.text)} onAction={(action) => runStudyAction(action,message.text)} onToggleCollapsed={() => setCollapsedAnswers(old => old.includes(index) ? old.filter(n => n !== index) : [...old,index])} onRegenerate={() => regenerateStudyAnswer(index)}/>}
  {workspaceId === 'project-mentor' && message.role === 'model' && <button type="button" className="dc-ai-save-plan-button" onClick={() => void savePlan(index)} disabled={savingMessageIndex !== null}>{savingMessageIndex === index ? 'Saving…' : 'Save plan'}</button>}
</div></div>)}{workspaceId === 'study-buddy' && searchQuery.trim() && searchedMessages.length === 0 && <div className="dc-study-search-empty">No messages match “{searchQuery}”. <button type="button" onClick={() => setSearchQuery('')}>Clear search</button></div>}{isSending && <div className="dc-ai-thinking" role="status" aria-live="polite"><span className="dc-ai-loader" /><span>Study Buddy is thinking…</span></div>}{requestError && <div className="dc-ai-request-error" role="alert"><div><strong>We couldn’t get a response.</strong><p>{requestError}</p></div><button type="button" onClick={retryLastMessage} disabled={isSending}>Retry</button></div>}{showInfo && <div className="dc-ai-integration-note"><Sparkles size={16} /><div><strong>Prompt captured in this UI preview</strong><p>No AI request has been sent. This workspace is a UI preview while its agent integration is being built.</p><button type="button" onClick={() => setShowInfo(false)}><Check size={13} /> Got it</button></div></div>}{workspaceId === 'study-buddy' && <div ref={endOfConversationRef} aria-hidden="true" />}</div>}
              </div>
              <form className="dc-ai-composer" onSubmit={(event) => { event.preventDefault(); sendDraft(); }}>{workspaceId !== 'study-buddy' && <div className="dc-collective-composer-top"><strong>{workspaceId === 'project-mentor' ? 'Ask your Project Mentor' : 'Explore your community'}</strong><button type="button" aria-expanded={composerExpanded} aria-label={composerExpanded ? 'Minimize prompt editor' : 'Expand prompt editor'} onClick={() => setComposerExpanded(expanded => !expanded)}>{composerExpanded ? <Minimize2 size={15}/> : <Maximize2 size={15}/>} {composerExpanded ? 'Minimize' : 'Expand'}</button></div>}{workspaceId === 'study-buddy' && <><div className="dc-study-composer-top"><strong>Ask Study Buddy</strong><div className="dc-study-composer-actions"><button type="button" className="dc-study-expand-toggle" onClick={() => setComposerExpanded(v => !v)} aria-label={composerExpanded ? 'Minimize prompt editor' : 'Expand prompt editor'} aria-expanded={composerExpanded}>{composerExpanded ? <Minimize2 size={15}/> : <Maximize2 size={15}/>}<span>{composerExpanded ? 'Minimize' : 'Expand'}</span></button><button type="button" onClick={() => noteUploadRef.current?.click()}><Upload size={15}/> Add notes</button></div><input ref={noteUploadRef} className="sr-only" type="file" accept=".txt,.md,.markdown,text/plain,text/markdown" aria-label="Import text or Markdown study note" onChange={event => void readStudyTextNote(event.target.files?.[0])}/></div><div className="dc-study-prompt-chips">{STUDY_QUICK_PROMPTS.map(({label,action,icon:QuickIcon}) => <button type="button" key={label} aria-pressed={studyShortcut === action} disabled={isSending} onClick={() => chooseStudyShortcut(action)}><QuickIcon size={14}/>{label}</button>)}</div></>}<textarea ref={promptInputRef} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); if (draft.trim() && !isSending) sendDraft(); } }} placeholder={config.prompt} rows={3} maxLength={workspaceId === 'study-buddy' ? 3000 : 5000} aria-label={config.prompt} /><div className="dc-ai-composer-footer"><span><LockKeyhole size={12} /> Private workspace · {workspaceId === "study-buddy" || workspaceId === "project-mentor" ? "Authenticated AI" : "Preview only"}</span><button type="submit" disabled={!draft.trim() || isSending} aria-label="Send prompt">{isSending ? <span className="dc-ai-button-spinner" aria-hidden="true" /> : <Send size={16} />}<span>{isSending ? "Thinking…" : workspaceId === "study-buddy" ? "Ask Study Buddy" : workspaceId === "project-mentor" ? "Ask Project Mentor" : "Preview prompt"}</span></button></div>{workspaceId === 'study-buddy' && learningTrackContext && <label className="dc-study-context-opt-in"><input type="checkbox" checked={useLearningTrackContext} onChange={event=>setUseLearningTrackContext(event.target.checked)}/><span>Use my Learning Track as context in AI questions</span></label>}{workspaceId === 'study-buddy' && <p className="dc-study-composer-hint">{studyShortcut && <strong>Mode: {studyShortcut} · </strong>}Enter to ask · Shift+Enter for new line · Saved items stay on this device</p>}{workspaceId !== 'study-buddy' && <p className="dc-collective-composer-hint">{workspaceId === 'project-mentor' ? 'Enter to send · Shift+Enter for a new line · Plans and chats can be saved' : 'Preview mode · Enter to explore · Shift+Enter for a new line'}</p>}</form>
            </section>}

                        <aside className={`dc-ai-context-panel dc-ai-history-panel${workspaceId === 'debugging-practice' ? ' dc-debug-hide-history' : ''}`} aria-label={workspaceId === 'study-buddy' ? 'Study tools' : 'Conversation history'}>
              {workspaceId === 'study-buddy' && <div className="dc-study-panel-tabs" role="group" aria-label="Study panel">
                {([['history','History',History],['saved','Saved',Bookmark],['notes','Notes',FileText],['context','Context',Pin]] as const).map(([id,label,TabIcon]) => <button key={id} type="button" aria-pressed={studyTab === id} onClick={() => {setStudyTab(id);setHistoryCollapsed(false);}}><TabIcon size={15}/>{label}</button>)}
              </div>}
              <div className="dc-ai-history-heading"><div>{showSavedConversations ? <MessageSquareText size={16} /> : showSavedPlans ? <FolderKanban size={16} /> : <History size={16} />}<h2>{workspaceId === 'study-buddy' ? 'Study tools' : showSavedConversations ? 'Saved conversations' : showSavedPlans ? 'Saved plans' : 'History'}</h2></div><div className="dc-ai-history-actions">{workspaceId === 'project-mentor' && <><button type="button" className="dc-ai-saved-plans-toggle" onClick={() => { setShowSavedConversations((value) => !value); setShowSavedPlans(false); setSavedPlansError(''); }}>{showSavedConversations ? 'History' : `Chats ${savedConversations.length}`}</button><button type="button" className="dc-ai-saved-plans-toggle" onClick={() => { setShowSavedPlans((value) => !value); setShowSavedConversations(false); setSavedPlansError(''); }}>{showSavedPlans ? 'History' : `Plans ${savedPlans.length}`}</button></>}<span>{messages.filter((item) => item.role === 'user').length}/50</span><button className="dc-ai-collapse-button" type="button" onClick={() => setHistoryCollapsed((value) => !value)} aria-label={historyCollapsed ? "Expand right history panel" : "Collapse right history panel"} title={historyCollapsed ? "Expand history" : "Collapse history"}>{historyCollapsed ? <PanelRightOpen size={16} /> : <PanelRightClose size={16} />}</button></div></div>
              <div className="dc-ai-history-list">
                {workspaceId === 'study-buddy' && studyTab === 'context' ? <div className="dc-study-context"><h3>Pinned learning context</h3><p>Add a subject, goal or learning preference. Included in Study Buddy questions; stored only in this browser.</p><label htmlFor="dc-study-context-input">Study context</label><textarea id="dc-study-context-input" rows={6} maxLength={STUDY_CONTEXT_LIMIT} value={studyNotebook.pinnedContext} onChange={event => setStudyNotebook(old => ({...old, pinnedContext:event.target.value}))} placeholder="I'm revising Operating Systems for a viva. Please explain concepts simply."/><small>{studyNotebook.pinnedContext.length}/{STUDY_CONTEXT_LIMIT} characters</small></div>
                : workspaceId === 'study-buddy' && (studyTab === 'saved' || studyTab === 'notes') ? <div className="dc-study-artifacts"><p>Saved locally for this account on this device.</p>{studyNotebook.artifacts.filter(item => item.kind === (studyTab === 'notes' ? 'note' : 'answer')).length ? studyNotebook.artifacts.filter(item => item.kind === (studyTab === 'notes' ? 'note' : 'answer')).map(item => <StudyArtifactCard key={item.id} item={item} onOpen={() => openStudyArtifact(item)} onDelete={() => setStudyNotebook(old => ({...old, artifacts:old.artifacts.filter(entry => entry.id !== item.id)}))}/>) : <p className="dc-study-artifacts-empty">No {studyTab === 'notes' ? 'study notes' : 'saved answers'} yet. Use the actions under an AI reply.</p>}</div>
                : showSavedConversations ? (
                  <div className="dc-ai-saved-plan-list">
                    {savedPlansError && <p className="dc-ai-saved-plan-error" role="alert">{savedPlansError}</p>}
                    {savedConversations.length === 0 ? <div className="dc-ai-history-empty"><div className="dc-ai-history-empty-icon"><MessageSquareText size={18} /></div><strong>No saved conversations yet</strong><p>Start chatting with Project Mentor, then select Save conversation above the chat.</p></div> : savedConversations.map((conversation) => <button type="button" className={`dc-ai-history-item${activeConversationId === conversation.id ? ' is-selected' : ''}`} key={conversation.id} onClick={() => void openSavedConversation(conversation.id)}><span className="dc-ai-history-item-icon"><MessageSquareText size={15} /></span><span><strong>{conversation.title}</strong><small>{new Date(conversation.updated_at || conversation.created_at).toLocaleDateString()} · Saved conversation</small></span></button>)}
                  </div>
                ) : showSavedPlans ? (
                  <div className="dc-ai-saved-plan-list">
                    {savedPlansError && <p className="dc-ai-saved-plan-error" role="alert">{savedPlansError}</p>}
                    {savedPlans.length === 0 ? <div className="dc-ai-history-empty"><div className="dc-ai-history-empty-icon"><FolderKanban size={18} /></div><strong>No saved plans yet</strong><p>Generate a useful project plan, then select Save plan below the AI response.</p></div> : savedPlans.map((plan) => <button type="button" className={`dc-ai-history-item${activePlanId === plan.id ? ' is-selected' : ''}`} key={plan.id} onClick={() => void openSavedPlan(plan.id)}><span className="dc-ai-history-item-icon"><FolderKanban size={15} /></span><span><strong>{plan.title}</strong><small>{new Date(plan.updated_at || plan.created_at).toLocaleDateString()} · Saved plan</small></span></button>)}
                    {activePlanId && (
                      <section className="dc-ai-progress-editor">
                        <div className="dc-ai-progress-title"><strong>Project progress</strong><span>{planProgress.milestones.reduce((n, m) => n + m.tasks.length, 0) ? Math.round(planProgress.milestones.reduce((n, m) => n + m.tasks.filter((t) => t.status === 'completed').length, 0) / planProgress.milestones.reduce((n, m) => n + m.tasks.length, 0) * 100) : 0}%</span></div>
                        <div className="dc-ai-progress-track"><span style={{ width: `${planProgress.milestones.reduce((n, m) => n + m.tasks.length, 0) ? Math.round(planProgress.milestones.reduce((n, m) => n + m.tasks.filter((t) => t.status === 'completed').length, 0) / planProgress.milestones.reduce((n, m) => n + m.tasks.length, 0) * 100) : 0}%` }} /></div>
                        {planProgress.milestones.length === 0 && <p className="dc-ai-progress-empty">No task checklist was detected in this plan. Add a milestone to start tracking your work.</p>}
                        {planProgress.milestones.map((milestone) => <div className="dc-ai-progress-milestone" key={milestone.id}><strong>{milestone.title}</strong>{milestone.tasks.map((task) => <label className="dc-ai-progress-task" key={task.id}><input type="checkbox" checked={task.status === 'completed'} onChange={(event) => setPlanProgress((current) => ({ milestones: current.milestones.map((m) => m.id !== milestone.id ? m : { ...m, tasks: m.tasks.map((t) => t.id === task.id ? { ...t, status: event.target.checked ? 'completed' : 'not_started' } : t) }) }))} /><span>{task.title}</span></label>)}</div>)}
                        <button type="button" className="dc-ai-progress-save" onClick={() => void persistProgress()} disabled={progressSaving}>{progressSaving ? 'Saving…' : 'Save progress'}</button>
                      </section>
                    )}
                  </div>
                ) : messages.filter((item) => item.role === 'user').length === 0 ? <div className="dc-ai-history-empty"><div className="dc-ai-history-empty-icon"><MessageSquareText size={18} /></div><strong>Your conversations</strong><p>Your prompts will appear here as you chat with {config.title}.</p></div> : messages.map((item, index) => item.role === 'user' ? <button type="button" className="dc-ai-history-item" key={index} onClick={() => { setDraft(item.text); }}><span className="dc-ai-history-item-icon"><MessageSquareText size={15} /></span><span><strong>{item.text.length > 34 ? item.text.slice(0, 34).trimEnd() + '…' : item.text}</strong><small>{config.title} · Prompt {messages.slice(0, index + 1).filter((entry) => entry.role === 'user').length}</small></span></button> : null)}
              </div>
              {!showSavedPlans && !showSavedConversations && (workspaceId !== 'study-buddy' || studyTab === 'history') && <button type="button" className="dc-ai-clear-history" onClick={() => { setMessages([]); setDraft(''); setShowInfo(false); setRequestError(''); setActiveConversationId(null); }} disabled={isSending}><History size={15} /> Clear history</button>}
            </aside>
          </div>
          
        </div>
      </main>
    </div>
  );
};

export default AIWorkspacePage;
