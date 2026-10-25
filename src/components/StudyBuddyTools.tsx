import React from 'react';
import { BookmarkPlus, BookOpen, Check, ChevronDown, ChevronUp, Clipboard, FileText, GraduationCap, ListChecks, MessageCircleQuestion, RefreshCcw, Sparkles, WandSparkles } from 'lucide-react';
import type { StudyArtifact } from '../lib/studyBuddyNotebook';

export type StudyAction = 'simplify' | 'summarize' | 'quiz' | 'notes' | 'practice' | 'followup';

export const STUDY_QUICK_PROMPTS = [
  { label: 'Explain simply', action: 'simplify' as const, prompt: 'Explain this topic step by step with a real-world example: ', icon: Sparkles },
  { label: 'Quiz me', action: 'quiz' as const, prompt: 'Quiz me on this topic one question at a time. Wait for my answer and then give feedback before the next question: ', icon: ListChecks },
  { label: 'Make notes', action: 'notes' as const, prompt: 'Create concise study notes with headings and bullet points for: ', icon: FileText },
  { label: 'Practice viva', action: 'practice' as const, prompt: 'Help me practise viva questions for: ', icon: GraduationCap },
] as const;

type StudyResponseActionsProps = {
  content: string;
  longResponse: boolean;
  collapsed: boolean;
  busy: boolean;
  copied: boolean;
  onCopy: () => void;
  onSave: () => void;
  onAction: (action: StudyAction) => void;
  onToggleCollapsed: () => void;
  onRegenerate: () => void;
};
export const StudyResponseActions: React.FC<StudyResponseActionsProps> = ({
  longResponse, collapsed, busy, copied, onCopy, onSave, onAction, onToggleCollapsed, onRegenerate,
}) => {
  const [moreOpen, setMoreOpen] = React.useState(false);
  return <div className="dc-study-response-actions" aria-label="Study response actions">
    <button type="button" onClick={onCopy} aria-label="Copy AI response">{copied ? <Check size={14}/> : <Clipboard size={14}/>} {copied ? 'Copied' : 'Copy'}</button>
    <button type="button" onClick={onSave}><BookmarkPlus size={14}/> Save</button>
    <button type="button" disabled={busy} onClick={() => onAction('quiz')}><ListChecks size={14}/> Quiz me</button>
    {longResponse && <button type="button" aria-expanded={!collapsed} onClick={onToggleCollapsed}>
      {collapsed ? <ChevronDown size={14}/> : <ChevronUp size={14}/>} {collapsed ? 'Expand answer' : 'Collapse answer'}
    </button>}
    <button type="button" className="dc-study-more-actions-toggle" aria-expanded={moreOpen} onClick={() => setMoreOpen(open => !open)}>
      {moreOpen ? <ChevronUp size={14}/> : <ChevronDown size={14}/>} {moreOpen ? 'Fewer tools' : 'More tools'}
    </button>
    {moreOpen && <div className="dc-study-response-secondary-actions">
      <button type="button" disabled={busy} onClick={() => onAction('notes')}><BookOpen size={14}/> Make notes</button>
      <button type="button" disabled={busy} onClick={() => onAction('simplify')}><WandSparkles size={14}/> Simplify</button>
      <button type="button" disabled={busy} onClick={() => onAction('summarize')}><FileText size={14}/> Summarize</button>
      <button type="button" disabled={busy} onClick={() => onAction('practice')}><GraduationCap size={14}/> Practice</button>
      <button type="button" disabled={busy} onClick={() => onAction('followup')}><MessageCircleQuestion size={14}/> Go deeper</button>
      <button type="button" disabled={busy} onClick={onRegenerate}><RefreshCcw size={14}/> Regenerate</button>
    </div>}
  </div>;
};

export const StudyArtifactCard: React.FC<{
  item: StudyArtifact; onOpen: () => void; onDelete: () => void;
}> = ({ item, onOpen, onDelete }) => <article className="dc-study-artifact">
  <span className="dc-study-artifact-kind">{item.kind === 'note' ? 'Study note' : 'Saved answer'}</span>
  <button type="button" className="dc-study-artifact-open" onClick={onOpen}>
    <strong>{item.title}</strong>
    <small>{new Date(item.createdAt).toLocaleDateString()} · Open in chat</small>
  </button>
  <button type="button" className="dc-study-artifact-delete" onClick={onDelete} aria-label={'Delete ' + item.title}>Remove</button>
</article>;
