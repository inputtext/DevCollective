import React, { useState, useRef } from 'react';
import { useUser } from '@clerk/react';
import { useAuth } from '../context/AuthContext';
import { Camera, Check, X, ArrowLeft, UploadCloud, Sparkles, Loader2, AlertTriangle, ImagePlus } from 'lucide-react';

interface ExtractedResumeData { branch: string; academicYear: string; bio: string; skills: string[]; githubUrl: string; linkedinUrl: string; confidence?: string; }

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const ProfileSetupPage: React.FC = () => {
  const { user, updateProfile, setActiveTab } = useAuth();
  const { user: clerkUser, isLoaded: clerkUserLoaded } = useUser();
  const [branch, setBranch] = useState(user?.branch || '');
  const [academicYear, setAcademicYear] = useState(user?.academicYear || '');
  const [githubUrl, setGithubUrl] = useState(user?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl || '');
  const [skills, setSkills] = useState<string[]>(user?.skills || []);
  const [newSkillInput, setNewSkillInput] = useState('');
  const [bio, setBio] = useState(user?.bio || '');
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [resumeFileName, setResumeFileName] = useState<string | null>(null);
  const [isParsingResume, setIsParsingResume] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [appliedFromResume, setAppliedFromResume] = useState(false);
  const [resumeNote, setResumeNote] = useState<string | null>(null);

  const currentAvatar = avatarPreview || user?.avatar || clerkUser?.imageUrl || '';

  const handleProfilePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarError(null);
    if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
      setAvatarError('Use a JPG, PNG, or WebP image.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setAvatarError('Profile photos must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    if (!clerkUserLoaded || !clerkUser) {
      setAvatarError('Your account is still loading. Please try again in a moment.');
      e.target.value = '';
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setAvatarPreview(localPreview);
    setIsUploadingAvatar(true);

    try {
      await clerkUser.setProfileImage({ file });
      await clerkUser.reload();
      const imageUrl = clerkUser.imageUrl;
      if (!imageUrl) throw new Error('Clerk did not return the uploaded profile image.');
      setAvatarPreview(imageUrl);
      await updateProfile({ avatar: imageUrl });
      setIsSaved(false);
    } catch (err: any) {
      URL.revokeObjectURL(localPreview);
      setAvatarPreview(null);
      setAvatarError(err?.message || 'We could not upload your profile photo. Please try again.');
    } finally {
      setIsUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleResumeSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') { setResumeError('Please upload a PDF resume.'); return; }
    setResumeFileName(file.name); setResumeError(null); setAppliedFromResume(false); setIsParsingResume(true);
    try {
      const token = localStorage.getItem('devcollective_token');
      const formData = new FormData(); formData.append('resume', file);
      const res = await fetch('/api/resume/parse', { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : undefined, body: formData });
      const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Failed to parse resume.');
      const extracted: ExtractedResumeData = data.extracted;
      if (extracted.branch) setBranch(extracted.branch); if (extracted.academicYear) setAcademicYear(extracted.academicYear); if (extracted.bio) setBio(extracted.bio.slice(0, 250)); if (extracted.githubUrl) setGithubUrl(extracted.githubUrl); if (extracted.linkedinUrl) setLinkedinUrl(extracted.linkedinUrl); if (extracted.skills?.length) setSkills(Array.from(new Set(extracted.skills)));
      setResumeNote(extracted.confidence || null); setAppliedFromResume(true);
    } catch (err: any) { setResumeError(err.message || 'Something went wrong reading that resume.'); }
    finally { setIsParsingResume(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };

  const handleAddSkill = (e: React.KeyboardEvent) => { if (e.key !== 'Enter') return; e.preventDefault(); const skill = newSkillInput.trim(); if (skill && !skills.includes(skill)) { setSkills([...skills, skill]); setNewSkillInput(''); } };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await updateProfile({ branch, academicYear, githubUrl, linkedinUrl, skills, bio });
    setIsSaving(false);
    setIsSaved(true);
    setTimeout(() => setActiveTab(user?.hasCompletedOnboarding ? 'profile' : 'choose-path'), 600);
  };

  const handleSkip = () => setActiveTab(user?.hasCompletedOnboarding ? 'profile' : 'choose-path');

  return <div className="profile-setup-page dc-compact-profile-setup" aria-label="Profile setup">
    <main className="dc-profile-setup-layout">
      <header className="dc-profile-setup-heading">
        <div>
          <p className="dc-profile-setup-eyebrow"><Sparkles size={14}/> Account / Personalisation</p>
          <h1>Set up your profile<span>.</span></h1>
          <p>Tell the community a little about you. Import your resume to fill in details faster.</p>
        </div>
        <div className="dc-profile-setup-progress" aria-label="Step 2 of 3">
          <div className="dc-profile-setup-progress-head"><span>Profile setup</span><strong>Step 2 of 3</strong></div>
          <div className="dc-profile-setup-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={3} aria-valuenow={2} aria-label="Onboarding progress"><span /></div>
        </div>
      </header>
      <form onSubmit={handleSubmit} className="dc-profile-setup-form">
        <div className="dc-profile-setup-grid">
          <section className="dc-profile-setup-identity" aria-label="Profile photo and resume">
            <div className="dc-profile-setup-section-head"><span className="dc-profile-setup-step">01</span><div><h2>Make it yours</h2><p>Photo and quick import</p></div></div>
            <div className="dc-profile-setup-photo-row">
              <div className="profile-photo-frame dc-profile-setup-photo-frame">
                <div className="profile-photo-inner">
                  {currentAvatar ? <img src={currentAvatar} alt={user?.name ? user.name + ' profile' : 'Profile'} className="w-full h-full object-cover" /> : <Camera size={30} className="text-on-surface-variant" />}
                </div>
              </div>
              <div className="dc-profile-setup-photo-options">
                <strong>{user?.name || 'Your photo'}</strong>
                <p>JPG, PNG or WebP · up to 5 MB</p>
                <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleProfilePhotoSelect} className="sr-only" id="profile-photo-input" aria-label="Choose profile photo" />
                <button type="button" onClick={() => photoInputRef.current?.click()} disabled={isUploadingAvatar} className="profile-photo-button dc-profile-setup-outline-button">
                  {isUploadingAvatar ? <Loader2 size={15} className="animate-spin"/> : <ImagePlus size={15}/>}
                  {isUploadingAvatar ? 'Uploading...' : currentAvatar ? 'Change photo' : 'Upload photo'}
                </button>
              </div>
            </div>
            {avatarError && <p className="dc-profile-setup-error" role="alert"><AlertTriangle size={15}/>{avatarError}</p>}
            <div className="dc-profile-setup-resume">
              <div className="dc-profile-setup-mini-heading"><Sparkles size={16}/><span>Auto-fill from resume</span><small>Optional</small></div>
              <input ref={fileInputRef} type="file" accept="application/pdf" onChange={handleResumeSelect} className="sr-only" id="resume-upload-input" aria-label="Upload PDF resume" />
              <label htmlFor="resume-upload-input" className="dc-profile-setup-upload-target">
                {isParsingResume ? <Loader2 size={21} className="animate-spin"/> : appliedFromResume ? <Check size={21}/> : <UploadCloud size={21}/>}
                <span><strong>{isParsingResume ? 'Reading your resume...' : resumeFileName || 'Import resume (PDF)'}</strong><small>Extract academic info, skills and links</small></span>
                <span className="dc-profile-setup-upload-action">{resumeFileName ? 'Replace' : 'Browse'}</span>
              </label>
              {resumeError && <p className="dc-profile-setup-error" role="alert"><AlertTriangle size={15}/>{resumeError}</p>}
              {resumeNote && !resumeError && <p className="dc-profile-setup-hint">{resumeNote}</p>}
            </div>
            <div className="dc-profile-setup-tip"><Sparkles size={17}/><p>You can update everything again later from your Profile page.</p></div>
          </section>

          <section className="dc-profile-setup-details" aria-label="Profile details">
            <div className="dc-profile-setup-section-head"><span className="dc-profile-setup-step lavender">02</span><div><h2>Your details</h2><p>Academic background, skills and links</p></div></div>
            <div className="dc-profile-setup-fields">
              <label className="dc-profile-setup-field"><span>Branch of study <em>*</em></span><select value={branch} onChange={e => setBranch(e.target.value)} required><option value="" disabled>Select branch</option><option>Computer Science</option><option>Information Technology</option><option>Data Science</option><option>Artificial Intelligence</option><option>Software Engineering</option></select></label>
              <label className="dc-profile-setup-field"><span>Academic year <em>*</em></span><select value={academicYear} onChange={e => setAcademicYear(e.target.value)} required><option value="" disabled>Select year</option><option>First Year</option><option>Second Year</option><option>Third Year</option><option>Final Year</option><option>Post-Graduate</option></select></label>
              <label className="dc-profile-setup-field"><span>GitHub profile</span><input type="url" value={githubUrl} onChange={e => setGithubUrl(e.target.value)} placeholder="https://github.com/username" /></label>
              <label className="dc-profile-setup-field"><span>LinkedIn profile</span><input type="url" value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/username" /></label>
              <div className="dc-profile-setup-field dc-profile-setup-full"><label htmlFor="profile-add-skill">Skills & tech stack</label><div className="dc-profile-setup-skillbox">{skills.map(skill => <span key={skill} className="dc-profile-setup-skill">{skill}<button type="button" aria-label={'Remove ' + skill} onClick={() => setSkills(skills.filter(item => item !== skill))}><X size={13}/></button></span>)}<input id="profile-add-skill" value={newSkillInput} onChange={e => setNewSkillInput(e.target.value)} onKeyDown={handleAddSkill} placeholder="Add a skill + Enter" /></div></div>
              <label className="dc-profile-setup-field dc-profile-setup-full"><span className="dc-profile-setup-field-label">About you <small>{bio.length}/250</small></span><textarea value={bio} onChange={e => setBio(e.target.value.slice(0,250))} rows={3} maxLength={250} placeholder="What are you building or learning right now?" /></label>
            </div>
          </section>
        </div>
        <footer className="dc-profile-setup-actions">
          <p><Check size={16}/> Your details stay editable after setup.</p>
          <div className="dc-profile-setup-action-buttons">
            <button type="button" onClick={handleSkip} className="dc-profile-setup-secondary">{user?.hasCompletedOnboarding ? 'Back to profile' : 'Skip for now'}</button>
            <button type="submit" disabled={isSaving || isUploadingAvatar || isParsingResume} className="dc-profile-setup-primary">{isSaving ? <Loader2 size={17} className="animate-spin"/> : <Check size={17}/>} {isSaved ? 'Saved' : isSaving ? 'Saving...' : user?.hasCompletedOnboarding ? 'Save profile' : 'Continue to learning path'}</button>
          </div>
        </footer>
      </form>
    </main>
  </div>;
};
