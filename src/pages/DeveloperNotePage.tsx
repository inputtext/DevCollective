import React, { useEffect } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Code2, Github, Heart, Instagram, Linkedin, Sparkles } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';

const inspirations = [
  {
    name: 'Steve Jobs',
    discipline: 'Design · Product · Craft',
    image: 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Stevejobs.jpg',
    note: 'I admire the way Jobs treated technology as a medium for taste, clarity and human experience. The lesson I keep is simple: make the complicated feel inevitable, and care about the details people touch.',
  },
  {
    name: 'Terry A. Davis',
    discipline: 'Systems · Curiosity · Independent craft',
    image: 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Terry_A._Davis.jpg',
    note: 'Davis represents an extreme kind of independent technical curiosity. TempleOS, his willingness to build from first principles, and his refusal to follow conventional paths are reminders that deep understanding often comes from making the whole thing yourself.',
  },
] as const;

const technologies = ['React', 'TypeScript', 'Vite', 'Tailwind', 'GSAP', 'ScrollTrigger', 'Lenis', 'Three.js', 'Node.js', 'Supabase', 'Clerk'] as const;

const sections = [
  { id: 'vision', label: 'The idea' },
  { id: 'influences', label: 'The people' },
  { id: 'philosophy', label: 'The philosophy' },
  { id: 'tools', label: 'The tools' },
  { id: 'connect', label: 'Find me' },
] as const;

const socialLinks = [
  { label: 'GitHub', description: 'Source code & projects', href: 'https://github.com/inputtext/DevCollective', Icon: Github },
  { label: 'LinkedIn', description: 'Professional updates', href: 'https://www.linkedin.com/in/piyush-kanojiya-b78340358/', Icon: Linkedin },
  { label: 'Instagram', description: 'Everyday experiments', href: 'https://www.instagram.com/_input_text.jpg/', Icon: Instagram },
] as const;

export const DeveloperNotePage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const jumpToSection = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  return (
    <div className="dn-editorial-page">
      <header className="dn-topbar">
        <div className="dn-topbar-inner">
          <button type="button" className="dn-back" onClick={onBack}>
            <ArrowLeft size={17} aria-hidden="true" /> Back to DevCollective
          </button>
          <span className="dn-topbar-brand"><BrandMark size={30} /> <strong>DevCollective</strong></span>
        </div>
      </header>

      <main id="developer-note-main">
        <header className="dn-hero">
          <div className="dn-hero-inner">
            <div className="dn-hero-copy">
              <span className="dn-eyebrow"><BookOpen size={15} aria-hidden="true" /> A note from the developer</span>
              <h1>Build with <span>intent.</span></h1>
              <p className="dn-hero-description">
                DevCollective is a place to learn, build, collaborate and ship — but this note is a little more personal.
                It is a record of the ideas, people and tiny interactions that shape the way I want to build software.
              </p>
              <button type="button" className="dn-read-link" onClick={() => jumpToSection('vision')}>Read the note <ArrowRight size={17} aria-hidden="true" /></button>
            </div>
            <div className="dn-hero-art" aria-hidden="true">
              <div className="dn-art-orbit dn-art-orbit-outer" />
              <div className="dn-art-orbit dn-art-orbit-inner" />
              <div className="dn-art-center"><Code2 size={41} strokeWidth={1.8} /></div>
              <span className="dn-art-dot dot-a" />
              <span className="dn-art-dot dot-b" />
              <span className="dn-art-dot dot-c" />
            </div>
          </div>
        </header>

        <div className="dn-content-layout">
          <article className="dn-reading-column">
            <section id="vision" className="dn-section" aria-labelledby="dn-vision-title">
              <span className="dn-section-kicker">The idea</span>
              <h2 id="dn-vision-title">Build tools people want to return to.</h2>
              <p>
                I want software to feel alive without becoming noisy. The goal is not to decorate interfaces
                with animation; it is to use motion, hierarchy and feedback to make a product easier to
                understand. DevCollective is an experiment in that philosophy: useful first, expressive
                second, obsessive about the details underneath.
              </p>
              <div className="dn-principle"><span className="dn-principle-icon"><Sparkles size={19} aria-hidden="true" /></span>
                <span>Useful first. Expressive second. Thoughtful in every detail.</span>
              </div>
            </section>

            <section id="influences" className="dn-section" aria-labelledby="dn-influences-title">
              <span className="dn-section-kicker">The people</span>
              <h2 id="dn-influences-title">The makers who inspire me.</h2>
              <p>
                Some of the strongest lessons in software come from people who care deeply about their craft.
                These are two perspectives that have shaped mine.
              </p>
              <div className="dn-people">
                {inspirations.map(person => (
                  <article key={person.name} className="dn-person">
                    <div className="dn-person-copy">
                      <span className="dn-person-discipline"><Heart size={14} aria-hidden="true" /> {person.discipline}</span>
                      <h3>{person.name}</h3>
                      <p>{person.note}</p>
                    </div>
                    <img src={person.image} alt={person.name} className="dn-person-image" loading="lazy" decoding="async" />
                  </article>
                ))}
              </div>
            </section>

            <section id="philosophy" className="dn-section" aria-labelledby="dn-philosophy-title">
              <span className="dn-section-kicker">The philosophy</span>
              <h2 id="dn-philosophy-title">Every touch should answer.</h2>
              <p>
                I admire Apple's attention to micro-interactions — the way a tap, swipe, transition
                or tiny response makes an interface feel physical.
              </p>
              <blockquote className="dn-quote">
                <Sparkles size={22} aria-hidden="true" />
                <p>Motion should communicate, not distract.</p>
              </blockquote>
            </section>

            <section id="tools" className="dn-section" aria-labelledby="dn-tools-title">
              <span className="dn-section-kicker">The tools</span>
              <h2 id="dn-tools-title">Tools I like to build with.</h2>
              <p>
                React, TypeScript, Vite, Tailwind CSS, GSAP, ScrollTrigger, Lenis, Three.js,
                Node.js, Supabase and Clerk — a stack chosen for fast iteration, expressive
                interfaces and products that can grow beyond a prototype.
              </p>
              <div className="dn-stack-list" aria-label="Development technologies">
                {technologies.map(item => <span className="dn-stack-tag" key={item}>{item}</span>)}
              </div>
            </section>

            <section id="connect" className="dn-section dn-connect" aria-labelledby="dn-connect-title">
              <span className="dn-section-kicker">Find me</span>
              <h2 id="dn-connect-title">Across the web.</h2>
              <p>Projects, notes, experiments and the things I am building in public.</p>
              <div className="dn-social-links">
                {socialLinks.map(({ label, description, href, Icon }) => (
                  <a className="dn-social-link" key={label} href={href} target="_blank" rel="noopener noreferrer">
                    <span className="dn-social-icon"><Icon size={19} aria-hidden="true" /></span>
                    <span className="dn-social-copy"><strong>{label}</strong><small>{description}</small></span>
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </section>
          </article>

          <aside className="dn-side-rail" aria-label="Developer note navigation">
            <div className="dn-side-sticky">
              <span className="dn-side-heading">In this note</span>
              <nav aria-label="Sections in this note">
                {sections.map(({ id, label }) => <button type="button" onClick={() => jumpToSection(id)} key={id}>{label}<ArrowUpRight size={13} aria-hidden="true" /></button>)}
              </nav>
              <div className="dn-side-thought">
                <span className="dn-side-thinking-mark"><Sparkles size={18} aria-hidden="true" /></span>
                <strong>Make it feel right.</strong>
                <p>Clarity in the details. Care in every interaction.</p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <footer className="dn-footer">
        <div className="dn-footer-inner">
          <span><BrandMark size={28} /> <strong>DevCollective</strong></span>
          <p>Learn together. Build for real.</p>
          <button type="button" onClick={onBack}>Back to the platform <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </footer>
    </div>
  );
};
