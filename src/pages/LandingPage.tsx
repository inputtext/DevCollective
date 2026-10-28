import React, { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Code2, GitBranch, GraduationCap, HeartHandshake, Play, Sparkles, Trophy, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Marquee } from '../components/Marquee';
import { ScrollReveal } from '../components/ScrollReveal';
import { DeveloperNotePage } from './DeveloperNotePage';

const modules = [
  { title: 'Community', description: 'Meet builders, exchange feedback, and share what you are learning.', icon: Users, tone: 'lavender', action: 'community' as const },
  { title: 'Guided roadmaps', description: 'Follow a practical learning path shaped around your goals.', icon: GitBranch, tone: 'mint', action: 'roadmap' as const },
  { title: 'Build projects', description: 'Turn knowledge into projects and a portfolio of work.', icon: Code2, tone: 'blue', action: 'project-generator' as const },
  { title: 'Find mentors', description: 'Learn alongside seniors and faculty who can guide your progress.', icon: GraduationCap, tone: 'yellow', action: 'mentors' as const },
];

const steps = [
  { title: 'Find your direction', description: 'Choose what you want to learn and begin with the foundations.' },
  { title: 'Learn with purpose', description: 'Follow resources, lessons, and clearly defined milestones.' },
  { title: 'Build something real', description: 'Practise with projects instead of stopping at tutorials.' },
  { title: 'Grow with people', description: 'Ask questions, collaborate, and share your progress.' },
];

const CFLOW_LANDING_URL = 'https://cflow-landing-web.onrender.com';

export const LandingPage: React.FC = () => {
  const { setActiveTab } = useAuth();
  const [showDeveloperNote, setShowDeveloperNote] = useState(false);

  useEffect(() => {
    if (!showDeveloperNote) return;
    const frame = window.requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior }));
    return () => window.cancelAnimationFrame(frame);
  }, [showDeveloperNote]);

  if (showDeveloperNote) return <DeveloperNotePage onBack={() => setShowDeveloperNote(false)} />;

  return <div className="dc-public dc-landing-premium">
    <section className="dc-landing-hero" aria-labelledby="dc-landing-title">
      <div className="dc-landing-hero-inner">
        <div className="dc-landing-hero-copy">
          <h1 id="dc-landing-title">Learn together.<span>Build for real.</span></h1>
          <p>One place to learn new skills, find mentors, build projects, and grow with a community of developers.</p>
          <div className="dc-landing-hero-actions">
            <button type="button" className="dc-landing-btn-primary" onClick={() => setActiveTab('register')}>Get started <ArrowUpRight size={18}/></button>
            <a href="#explore-platform" className="dc-landing-btn-secondary">Explore the platform <ArrowRight size={17}/></a>
          </div>
          <div className="dc-landing-highlights">
            <span><BookOpen size={16}/> Guided learning</span>
            <span><Code2 size={16}/> Hands-on projects</span>
            <span><HeartHandshake size={16}/> Real community</span>
          </div>
        </div>
        <figure className="dc-landing-laptop-wrap">
          <div className="dc-landing-laptop-light" aria-hidden="true"/>
          <div className="dc-landing-laptop" aria-label="Laptop displaying a DevCollective learning dashboard">
            <div className="dc-landing-laptop-screen">
              <div className="dc-landing-laptop-camera" aria-hidden="true"/>
              <img src="/devcollective-dashboard-preview.svg" alt="Illustrative DevCollective dashboard showing sidebar navigation, learning roadmap, project workspace and community tools." decoding="async" fetchPriority="high"/>
            </div>
            <div className="dc-landing-laptop-base" aria-hidden="true"><span/></div>
            <div className="dc-landing-laptop-foot" aria-hidden="true"/>
          </div>
          <figcaption>Interface preview · Illustrative workspace content</figcaption>
        </figure>
      </div>
    </section>

    <section id="explore-platform" className="dc-landing-section dc-landing-platform" aria-labelledby="dc-landing-platform-title" data-gsap-reveal>
      <div className="dc-landing-section-heading">
        <h2 id="dc-landing-platform-title">Everything you need to move forward.</h2>
        <p>Spend less time figuring out where to start and more time actually building.</p>
      </div>
      <div className="dc-landing-modules">
        {modules.map(({ title, description, icon: Icon, tone, action }, index) =>
          <ScrollReveal key={title} delay={index * 60}>
            <button type="button" className="dc-landing-module" onClick={() => setActiveTab(action)}>
              <span className={'dc-landing-module-icon tone-' + tone}><Icon size={23}/></span>
              <span className="dc-landing-module-title">{title}</span>
              <span className="dc-landing-module-description">{description}</span>
              <span className="dc-landing-module-action">Explore <ArrowUpRight size={16}/></span>
            </button>
          </ScrollReveal>
        )}
      </div>
    </section>

    <Marquee items={['LEARN WITH PURPOSE', 'BUILD REAL PROJECTS', 'FIND YOUR PEOPLE', 'SHARE YOUR WORK']} className="dc-landing-quiet-marquee" />

    <section className="dc-landing-section dc-landing-how" aria-labelledby="dc-landing-how-title" data-gsap-reveal>
      <div className="dc-landing-section-heading">
        <h2 id="dc-landing-how-title">A better way to start building.</h2>
        <p>Real progress comes from learning, practising, and getting feedback—not from collecting tutorials.</p>
      </div>
      <div className="dc-landing-step-grid">
        {steps.map((step, index) => <article className="dc-landing-step" key={step.title}>
          <span className="dc-landing-step-dot"><span aria-hidden="true">{index + 1}</span></span>
          <h3>{step.title}</h3><p>{step.description}</p>
        </article>)}
      </div>
    </section>

    <section className="dc-landing-section dc-landing-cflow" aria-labelledby="dc-landing-cflow-title" data-gsap-reveal>
      <div className="dc-landing-cflow-copy">
        <span className="dc-landing-cflow-icon"><Code2 size={22}/></span>
        <h2 id="dc-landing-cflow-title">Understand the flow.</h2>
        <p>C·FLOW helps you visualise the execution of C and C++ programs—so code becomes easier to reason about, step by step.</p>
        <a className="dc-landing-btn-primary" href={CFLOW_LANDING_URL} target="_blank" rel="noopener noreferrer">Explore C·FLOW <ArrowUpRight size={17}/></a>
      </div>
      <div className="dc-landing-cflow-card" aria-label="Illustration of a code execution flow">
        <div className="dc-landing-cflow-window"><span/><span/><span/></div>
        <div className="dc-landing-cflow-code">
          <span><b>int</b> result = 0;</span>
          <span><b>for</b> (int i = 0; i &lt; 3; i++) {'{'}</span>
          <span className="indent">result += i;</span>
          <span>{'}'}</span>
        </div>
        <div className="dc-landing-cflow-flow"><span>Source</span><ArrowRight size={16}/><span>Trace</span><ArrowRight size={16}/><span>Understand</span></div>
      </div>
    </section>

    <section className="dc-landing-section dc-landing-final" aria-labelledby="dc-landing-final-title" data-gsap-reveal>
      <Sparkles size={26} aria-hidden="true"/>
      <h2 id="dc-landing-final-title">Your next project starts here.</h2>
      <p>Start learning with direction, build with confidence, and grow alongside other developers.</p>
      <div className="dc-landing-final-actions">
        <button type="button" onClick={() => setActiveTab('register')} className="dc-landing-btn-primary">Join DevCollective <ArrowRight size={17}/></button>
        <button type="button" onClick={() => setActiveTab('login')} className="dc-landing-btn-secondary">Sign in</button>
      </div>
    </section>

    <section className="dc-landing-note" aria-labelledby="dc-landing-note-title">
      <div>
        <h2 id="dc-landing-note-title">A note from the builders.</h2>
        <p>Why we believe great developers grow faster when they learn together.</p>
      </div>
      <button type="button" className="dc-landing-note-button" onClick={() => setShowDeveloperNote(true)}>
        <span className="dc-landing-note-envelope" aria-hidden="true"><span/></span>
        Read the developer note <ArrowUpRight size={17}/>
      </button>
    </section>
    <footer className="dc-landing-footer"><strong>DevCollective</strong><span>Learn. Build. Collaborate. Ship.</span><span>© {new Date().getFullYear()}</span></footer>
  </div>;
};