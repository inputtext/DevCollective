import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { DeleteAccountSection } from '../components/DeleteAccountSection';
import { MentorAccessModal } from '../components/MentorAccessModal';
import { SocialNetworkPanel } from '../components/SocialNetworkPanel';
import { DcBadge } from '../components/ui/DcBadge';
import { DcButton } from '../components/ui/DcButton';
import { DcCard } from '../components/ui/DcCard';
import { DcEmptyState } from '../components/ui/DcEmptyState';
import { Flame, Github, Linkedin, Pencil, Compass, ArrowRight, Code2, Link2, Activity, X, Loader2, Save, ShieldCheck, Trophy, UserRound, Sparkles } from 'lucide-react';

export const StudentProfilePage: React.FC = () => {
  const { user, setActiveTab, updateProfile } = useAuth();
  const [showIdentityEditor, setShowIdentityEditor] = useState(false);
  const [mentorAccessOpen, setMentorAccessOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCollege, setEditCollege] = useState('');
  const [identitySaving, setIdentitySaving] = useState(false);
  const [identityError, setIdentityError] = useState<string | null>(null);

  if (!user) return null;

  const display = (value: string | undefined, empty = 'Not set') => value?.trim() || empty;
  const interests = user.selectedDomains || [];

  const openIdentityEditor = () => {
    setEditName(user.name || '');
    setEditCollege(user.college || '');
    setIdentityError(null);
    setShowIdentityEditor(true);
  };

  const closeIdentityEditor = () => {
    if (identitySaving) return;
    setShowIdentityEditor(false);
    setIdentityError(null);
  };

  const saveIdentity = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = editName.trim().replace(/\s+/g, ' ');
    const college = editCollege.trim().replace(/\s+/g, ' ');
    if (!name) {
      setIdentityError('Name cannot be empty.');
      return;
    }
    if (name.length > 100) {
      setIdentityError('Name must be 100 characters or fewer.');
      return;
    }
    if (college.length > 160) {
      setIdentityError('College name must be 160 characters or fewer.');
      return;
    }

    setIdentitySaving(true);
    setIdentityError(null);
    try {
      await updateProfile({ name, college });
      setShowIdentityEditor(false);
    } catch (err: any) {
      setIdentityError(err?.message || 'Could not save your profile details.');
    } finally {
      setIdentitySaving(false);
    }
  };

  const statCards = [
    { label: 'LEVEL', value: String(user.level), tone: 'bg-dc-blue' },
    { label: 'REP', value: user.rep.toLocaleString(), tone: 'bg-dc-lavender' },
    { label: 'STREAK', value: `${user.streakDays}d`, tone: 'bg-dc-mint' },
    { label: 'ROLE', value: user.role.toUpperCase(), tone: 'bg-dc-yellow' },
  ];

  return (
    <div className="dc-saas-page dc-saas-profile space-y-5 pb-16">
      <DcCard shadow="none" className="dc-saas-profile-hero relative overflow-hidden">
        <div className="dc-saas-profile-banner h-40 md:h-52 bg-[linear-gradient(135deg,var(--dc-blue),var(--dc-lavender),var(--dc-mint))] border-b-2 border-outline-variant" />
        <div className="dc-saas-profile-hero-body p-6 md:p-8 -mt-14 relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 text-center sm:text-left">
            <div className="dc-saas-profile-avatar w-28 h-28 sm:w-32 sm:h-32 border-2 border-outline-variant bg-surface-container flex items-center justify-center overflow-hidden dc-shadow-sm">
              {user.avatar ? <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" /> : <span className="font-label-mono text-3xl font-bold">{user.name.slice(0, 1).toUpperCase()}</span>}
            </div>
            <div className="space-y-2">
              <p className="dc-saas-eyebrow"><UserRound size={14} /> Your identity / {user.role}</p>
              <h1 className="dc-saas-profile-name">{display(user.name)}</h1>
              {user.role === 'mentor' && (
                <DcBadge tone="mint" className="text-[#171717]">
                  <ShieldCheck className="w-4 h-4" /> Verified Mentor
                </DcBadge>
              )}
              <p className="font-label-mono text-xs uppercase text-primary font-bold">{display(user.college)} · {display(user.branch)} · {display(user.academicYear)}</p>
              <p className="text-sm text-on-surface-variant max-w-2xl leading-relaxed">{display(user.bio, 'Your bio will appear here once you add it.')}</p>
            </div>
          </div>
          <div className="dc-saas-profile-actions flex flex-wrap items-center justify-center gap-2">
            <DcButton type="button" variant="pastel" onClick={openIdentityEditor}>
              <Pencil className="w-4 h-4" /> Edit name & college
            </DcButton>
            <DcButton type="button" variant="primary" onClick={() => setActiveTab('profile-setup')}>
              <Pencil className="w-4 h-4" /> Edit Profile
            </DcButton>
            {user.githubUrl && (
              <a href={user.githubUrl} target="_blank" rel="noreferrer" aria-label="Open GitHub profile" className="inline-flex p-3 bg-surface border-2 border-outline-variant rounded-[var(--dc-radius-control)] transition-transform duration-180 hover:-translate-x-0.5 hover:-translate-y-0.5">
                <Github className="w-5 h-5" />
              </a>
            )}
            {user.linkedinUrl && (
              <a href={user.linkedinUrl} target="_blank" rel="noreferrer" aria-label="Open LinkedIn profile" className="inline-flex p-3 bg-surface border-2 border-outline-variant rounded-[var(--dc-radius-control)] transition-transform duration-180 hover:-translate-x-0.5 hover:-translate-y-0.5">
                <Linkedin className="w-5 h-5" />
              </a>
            )}
          </div>
        </div>
      </DcCard>

      {user.role === 'student' && (
        <DcCard shadow="none" className="dc-saas-profile-mentor-callout relative overflow-hidden p-6 md:p-8">
          <div className="absolute inset-x-0 top-0 h-2 bg-dc-yellow" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 border-2 border-outline-variant bg-dc-yellow flex items-center justify-center shrink-0"><ShieldCheck className="w-5 h-5" /></div>
              <div>
                <p className="font-label-mono text-[10px] uppercase tracking-[0.18em] text-on-surface-variant">MENTOR PATH / VERIFIED ACCESS</p>
                <h2 className="dc-saas-profile-section-title mt-1">Share your experience as a mentor</h2>
                <p className="text-sm text-on-surface-variant mt-2 max-w-2xl leading-relaxed">Apply for verified mentor access. Your application and resume are reviewed by the DevCollective developer/admin team before your role is upgraded.</p>
              </div>
            </div>
            <DcButton type="button" variant="primary" onClick={() => setMentorAccessOpen(true)} className="shrink-0">
              Apply to become a mentor <ArrowRight className="w-4 h-4" />
            </DcButton>
          </div>
        </DcCard>
      )}

      <section className="dc-saas-profile-stats grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Your profile statistics">
        {statCards.map(({ label, value, tone }) => (
          <DcCard key={label} shadow="none" className="dc-saas-profile-stat relative overflow-hidden p-5">
            <div className={`absolute inset-x-0 top-0 h-2 ${tone}`} />
            <span className="dc-saas-profile-stat-icon" aria-hidden="true">{label === 'LEVEL' ? <Sparkles size={17}/> : label === 'REP' ? <Trophy size={17}/> : label === 'STREAK' ? <Flame size={17}/> : <ShieldCheck size={17}/>}</span><span className="dc-saas-profile-stat-label">{label}</span>
            <span className="dc-saas-profile-stat-value">{value}</span>
          </DcCard>
        ))}
      </section>

      <DcCard shadow="none" className="dc-saas-profile-panel dc-saas-profile-interests relative overflow-hidden p-6 md:p-8">
        <div className="absolute inset-y-0 left-0 w-2 bg-dc-lavender" />
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-outline-variant pb-4 mb-6 pl-2">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 border-2 border-outline-variant bg-dc-lavender flex items-center justify-center"><Compass className="w-5 h-5" /></div>
            <div><p className="font-label-mono text-[10px] uppercase text-on-surface-variant">DISCOVERY / PATH SIGNAL</p><h2 className="dc-saas-profile-section-title mt-1">Learning interests</h2></div>
          </div>
          <DcButton type="button" variant="ghost" onClick={() => setActiveTab('choose-path')} className="px-2 py-2 border-0 shadow-none">
            Edit paths <ArrowRight className="w-3.5 h-3.5" />
          </DcButton>
        </div>
        {interests.length ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 pl-2">
            {interests.map((interest, index) => (
              <DcCard key={interest} interactive className="bg-surface-container-low p-4 flex items-center gap-3">
                <span className={`w-8 h-8 border-2 border-outline-variant ${index % 3 === 0 ? 'bg-dc-blue' : index % 3 === 1 ? 'bg-dc-lavender' : 'bg-dc-mint'} flex items-center justify-center font-label-mono text-[10px] font-bold`}>0{index + 1}</span>
                <div><p className="font-bold text-sm">{interest}</p><p className="font-label-mono text-[9px] uppercase text-on-surface-variant mt-1">Learning path selected</p></div>
              </DcCard>
            ))}
          </div>
        ) : (
          <DcEmptyState
            className="ml-2"
            title="No paths selected"
            description="Choose a learning path to personalize your DevCollective experience."
            action={
              <DcButton type="button" variant="primary" onClick={() => setActiveTab('choose-path')}>
                Choose your path <ArrowRight className="w-3.5 h-3.5" />
              </DcButton>
            }
          />
        )}
      </DcCard>

      <section className="dc-saas-profile-detail-grid grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DcCard shadow="none" className="dc-saas-profile-panel dc-saas-profile-skills relative overflow-hidden p-6 md:p-8">
          <div className="absolute inset-x-0 top-0 h-2 bg-dc-blue" />
          <div className="flex items-end justify-between border-b-2 border-outline-variant pb-4 mb-5 pt-1">
            <div className="flex items-end gap-3"><div className="w-9 h-9 border-2 border-outline-variant bg-dc-blue flex items-center justify-center"><Code2 className="w-4 h-4" /></div><div><p className="font-label-mono text-[10px] uppercase text-on-surface-variant">DATA / SKILLS</p><h2 className="dc-saas-profile-section-title mt-1">Skills & technologies</h2></div></div>
            <span className="font-label-mono text-[10px]">{user.skills.length} ITEMS</span>
          </div>
          {user.skills.length ? (
            <div className="flex flex-wrap gap-2">
              {user.skills.map((skill) => <DcBadge key={skill} tone="blue">{skill}</DcBadge>)}
            </div>
          ) : (
            <DcEmptyState title="No skills added yet" description="Add skills from your profile setup to show your current stack." />
          )}
        </DcCard>

        <DcCard shadow="none" className="dc-saas-profile-panel dc-saas-profile-links relative overflow-hidden p-6 md:p-8">
          <div className="absolute inset-x-0 top-0 h-2 bg-dc-mint" />
          <div className="border-b-2 border-outline-variant pb-4 mb-5 pt-1"><div className="flex items-end gap-3"><div className="w-9 h-9 border-2 border-outline-variant bg-dc-mint flex items-center justify-center"><Link2 className="w-4 h-4" /></div><div><p className="font-label-mono text-[10px] uppercase text-on-surface-variant">DATA / LINKS</p><h2 className="dc-saas-profile-section-title mt-1">Personal links</h2></div></div></div>
          <div className="space-y-4 font-label-mono text-xs">
            <div className="flex justify-between gap-4 border-b border-outline-variant/40 pb-3"><span className="text-on-surface-variant">EMAIL</span><span className="text-right break-all">{user.email}</span></div>
            <div className="flex justify-between gap-4 border-b border-outline-variant/40 pb-3"><span className="text-on-surface-variant">GITHUB</span><span className="text-right break-all">{display(user.githubUrl)}</span></div>
            <div className="flex justify-between gap-4"><span className="text-on-surface-variant">LINKEDIN</span><span className="text-right break-all">{display(user.linkedinUrl)}</span></div>
          </div>
        </DcCard>
      </section>

      <DcCard shadow="none" className="dc-saas-profile-panel dc-saas-profile-activity relative overflow-hidden p-6 md:p-8">
        <div className="absolute inset-x-0 top-0 h-2 bg-dc-yellow" />
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b-2 border-outline-variant pb-4 mb-6 pt-1">
          <div className="flex items-end gap-3"><div className="w-9 h-9 border-2 border-outline-variant bg-dc-yellow flex items-center justify-center"><Activity className="w-4 h-4" /></div><div><p className="font-label-mono text-[10px] uppercase text-on-surface-variant">ACTIVITY / LIVE DATA</p><h2 className="dc-saas-profile-section-title">Your activity</h2></div></div>
          <DcBadge tone="mint">Activity appears as you contribute</DcBadge>
        </div>
        <p className="text-sm text-on-surface-variant">Your activity, achievements, projects, and learning history will appear here as you use DevCollective. Nothing is pre-populated.</p>
      </DcCard>

      <SocialNetworkPanel userId={user.id} />
      <DeleteAccountSection />

      {showIdentityEditor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
          <DcCard shadow="none" className="dc-saas-profile-editor relative max-w-lg w-full p-6 sm:p-7">
            <button type="button" onClick={closeIdentityEditor} disabled={identitySaving} className="absolute top-3 right-3 inline-flex items-center justify-center rounded-[var(--dc-radius-control)] p-2 disabled:opacity-40" aria-label="Close editor">
              <X className="w-5 h-5" />
            </button>
            <p className="font-label-mono text-[10px] uppercase text-on-surface-variant">PROFILE / IDENTITY</p>
            <h2 className="dc-saas-profile-section-title mt-2">Edit your identity</h2>
            <p className="text-sm text-on-surface-variant mt-2 mb-6">Keep the public identity on your DevCollective profile current.</p>
            <form onSubmit={saveIdentity} className="space-y-4">
              <label className="block">
                <span className="font-label-mono text-[10px] uppercase text-on-surface-variant">Full name</span>
                <input value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={100} autoFocus disabled={identitySaving} className="mt-2 w-full bg-surface border-2 border-outline-variant rounded-[var(--dc-radius-control)] p-3.5 text-sm" />
              </label>
              <label className="block">
                <span className="font-label-mono text-[10px] uppercase text-on-surface-variant">College / Institution</span>
                <input value={editCollege} onChange={(e) => setEditCollege(e.target.value)} maxLength={160} disabled={identitySaving} placeholder="Your college or institution" className="mt-2 w-full bg-surface border-2 border-outline-variant rounded-[var(--dc-radius-control)] p-3.5 text-sm" />
              </label>
              {identityError && <p className="text-xs text-error">{identityError}</p>}
              <div className="flex gap-3 pt-2">
                <DcButton type="button" variant="secondary" onClick={closeIdentityEditor} disabled={identitySaving} className="flex-1">Cancel</DcButton>
                <DcButton type="submit" variant="primary" disabled={identitySaving} className="flex-1">
                  {identitySaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {identitySaving ? 'Saving...' : 'Save changes'}
                </DcButton>
              </div>
            </form>
          </DcCard>
        </div>
      )}
      <MentorAccessModal open={mentorAccessOpen} onClose={() => setMentorAccessOpen(false)} />
    </div>
  );
};
