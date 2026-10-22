import React from 'react';
import { ArrowRight, BookOpen, BrainCircuit, Code2, Lightbulb, Sparkles } from 'lucide-react';
import { AiChatPanel } from '../components/AiChatPanel';
import { useAuth } from '../context/AuthContext';

/** Standalone entry point. Uses the existing authenticated Study Buddy endpoint and chat primitives. */
export const StudyBuddyPage: React.FC = () => {
  const { user, setActiveTab } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'developer';
  return <div className="dc-minimal-studio space-y-6 pb-12">
    <header className="dc-minimal-studio-intro">
      <div className="inline-flex items-center gap-2 text-xs font-medium text-on-surface-variant">
        <span className="w-8 h-8 rounded-xl grid place-items-center bg-dc-lavender text-black"><Sparkles className="w-4 h-4" /></span>
        Intelligence / Personal study space
      </div>
      <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight mt-5">Your AI Study Buddy.</h1>
      <p className="text-sm sm:text-base text-on-surface-variant mt-3 max-w-2xl leading-relaxed">Hey, {firstName}. Ask a question, work through a difficult concept, or share a screenshot of code to get unstuck.</p>
    </header>
    <div className="dc-minimal-studio-grid">
      <section className="dc-minimal-studio-chat" aria-label="Study Buddy conversation">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-outline-variant/15">
          <div className="w-10 h-10 rounded-xl bg-dc-blue text-black grid place-items-center"><BrainCircuit className="w-5 h-5" /></div>
          <div className="min-w-0 flex-1"><h2 className="font-semibold text-base">Study session</h2><p className="text-xs text-on-surface-variant">Your own conversation · Private to this account</p></div>
          <span className="text-xs font-medium text-on-surface-variant">AI Assistant</span>
        </div>
        <AiChatPanel
          storageKey={user ? 'devcollective_studio_buddy_' + user.id : null}
          endpoint="/api/ai/study-buddy"
          heightClass="h-[min(65vh,620px)]"
          welcome="Hi! I'm your Study Buddy. Tell me what you're learning or what you're stuck on and we'll work through it together."
          placeholder="Ask a question or paste a code error..."
          buildContext={() => ({ profile: user ? { name: user.name, branch: user.branch, academicYear: user.academicYear, skills: user.skills } : undefined })}
          suggestions={['Explain a complex topic simply', 'Give me a DSA practice problem', 'Help me debug a code issue', 'Create a study checklist']}
        />
      </section>
      <aside className="dc-minimal-studio-aside" aria-label="Helpful starting points">
        <div className="dc-minimal-studio-tip">
          <div className="w-10 h-10 rounded-xl bg-dc-yellow text-black grid place-items-center"><Lightbulb className="w-5 h-5" /></div>
          <h3 className="font-semibold text-lg mt-4">Learn at your pace</h3>
          <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">Ask for explanations, exercises and step-by-step hints. Check important answers against your course material.</p>
        </div>
        <div className="dc-minimal-studio-tip">
          <div className="w-10 h-10 rounded-xl bg-dc-mint text-black grid place-items-center"><Code2 className="w-5 h-5" /></div>
          <h3 className="font-semibold text-lg mt-4">Build with context</h3>
          <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">Your chat stays separate from your Roadmap Study Buddy and is scoped to your signed-in profile.</p>
        </div>
        <button type="button" onClick={() => setActiveTab('roadmap')} className="dc-minimal-studio-link">
          <BookOpen className="w-5 h-5" /><span className="flex-1 text-left"><strong className="block text-sm">Go to roadmaps</strong><small className="text-xs text-on-surface-variant">Study with a personalized learning plan</small></span><ArrowRight className="w-4 h-4" />
        </button>
      </aside>
    </div>
  </div>;
};
