import React, { useState } from 'react';
import { useSignUp } from '@clerk/react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, AlertCircle, UserRound, Mail, LockKeyhole, GraduationCap, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getPlatformEmailError, isAllowedPlatformEmail } from '../lib/accessControl';

const PENDING_REGISTRATION_KEY = 'devcollective_pending_registration';

const splitName = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return { firstName: parts[0] || '', lastName: parts.slice(1).join(' ') };
};

export const RegisterPage: React.FC = () => {
  const { setActiveTab, triggerOAuthLogin } = useAuth();
  const { signUp, errors, fetchStatus } = useSignUp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [collegeName, setCollegeName] = useState('G H Raisoni College of Engineering & Management, Nagpur');
  const [branch, setBranch] = useState('Computer Science & Engineering');
  const [academicYear, setAcademicYear] = useState('4th Year');
  const [showPassword, setShowPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationMode, setVerificationMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const isBusy = fetchStatus === 'fetching';
  const clerkError = errors?.fields?.emailAddress?.message || errors?.fields?.password?.message || errors?.fields?.code?.message;
  const inputClass = 'w-full bg-surface border-2 border-outline-variant rounded-[4px] px-4 py-3.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors';
  const labelClass = 'dc-mono text-[10px] uppercase tracking-[0.16em] text-on-surface-variant';

  const savePendingRegistration = () => sessionStorage.setItem(PENDING_REGISTRATION_KEY, JSON.stringify({
    name: fullName.trim(), role: 'student', college: collegeName.trim(), branch: branch.trim(), academicYear,
  }));

  const navigateHome = async () => {
    await signUp.finalize({ navigate: ({ session, decorateUrl }) => { if (session?.currentTask) return; window.location.href = decorateUrl('/'); } });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSuccess(null);
    const name = fullName.trim(), normalizedEmail = email.trim(), college = collegeName.trim(), normalizedBranch = branch.trim();
    if (!name || !normalizedEmail || !password || !college || !normalizedBranch) return setError('Please complete all required fields before creating your account.');
    if (!isAllowedPlatformEmail(normalizedEmail)) return setError(getPlatformEmailError());
    if (password.length < 8) return setError('Please choose a password with at least 8 characters.');
    savePendingRegistration();
    const { firstName, lastName } = splitName(name);
    const { error: passwordError } = await signUp.password({ emailAddress: normalizedEmail, password });
    if (passwordError) return setError(passwordError.message || 'We could not create your account.');
    if (firstName || lastName) {
      const { error: nameError } = await signUp.update({ firstName, lastName });
      if (nameError) return setError(nameError.message || 'We could not save your name.');
    }
    if (signUp.status === 'complete') { await navigateHome(); return; }
    const { error: verificationError } = await signUp.verifications.sendEmailCode();
    if (verificationError) return setError(verificationError.message || 'We could not send the verification code.');
    setVerificationMode(true); setSuccess(`We sent a verification code to ${normalizedEmail}.`);
  };

  const handleVerify = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSuccess(null);
    if (!verificationCode.trim()) return setError('Enter the verification code from your email.');
    const { error: verifyError } = await signUp.verifications.verifyEmailCode({ code: verificationCode.trim() });
    if (verifyError) return setError(verifyError.message || 'That verification code is not valid.');
    if (signUp.status === 'complete') { await navigateHome(); return; }
    setError('Verification succeeded, but the account still has required Clerk setup steps.');
  };

  const resetRegistration = () => { signUp.reset(); setVerificationMode(false); setVerificationCode(''); setPassword(''); setError(null); setSuccess(null); };

  return (
    <div className="dc-public dc-auth-page dc-compact-register">
      <div className="dc-auth-layout">
        <div className="dc-auth-topline">
          <button onClick={() => setActiveTab('landing')} className="dc-mono text-[10px] sm:text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 hover:text-primary"><ArrowLeft className="w-4 h-4" /> DC / BACK</button>
          <span className="dc-mono text-[10px] sm:text-xs uppercase tracking-[0.18em] hidden sm:block">DC / 02 — PROFILE INITIALIZATION</span>
          <span className="dc-mono text-[10px] uppercase tracking-[0.16em] flex items-center gap-2"><span className="dc-status-dot" /> {verificationMode ? 'VERIFY' : 'STUDENT'}</span>
        </div>

        <main className="dc-auth-columns">
          <aside className="dc-auth-intro">
  <p className="dc-auth-eyebrow">NEW HERE / STUDENT COMMUNITY</p>
  <h1>Learn. Build.<br/><span>Belong.</span></h1>
  <p>Create an account with your eligible college email. Meet builders, share projects, and grow your skills.</p>
  <div className="dc-auth-intro-foot"><CheckCircle2 size={18}/><span>Faculty access remains invitation-only</span></div>
</aside>
<section className="dc-auth-panel">
            <div className="dc-auth-panel-heading"><div><p className="dc-auth-eyebrow">STUDENT ACCOUNT / {verificationMode ? 'VERIFICATION' : 'REGISTRATION'}</p><h2>{verificationMode ? 'Verify your email' : 'Create your account'}</h2><p>{verificationMode ? 'Enter the confirmation code sent to your college email.' : 'Fill in the essentials to get started.'}</p></div>{verificationMode ? <CheckCircle2 size={24}/> : <UserRound size={24}/>}</div>
            {(error || clerkError) && <div className="mb-7 p-4 bg-dc-pink border-2 border-outline-variant flex items-start gap-3 text-[#171717] text-xs dc-mono"><AlertCircle className="w-5 h-5 shrink-0 mt-0.5" /><span>{error || clerkError}</span></div>}
            {success && <div className="mb-7 p-4 bg-dc-mint border-2 border-outline-variant flex items-start gap-3 text-[#171717] text-xs dc-mono"><CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" /><span>{success}</span></div>}

            {verificationMode ? (
              <form onSubmit={handleVerify} className="space-y-7">
                <p className="text-sm leading-relaxed text-on-surface-variant">Enter the six-digit code sent to <strong className="text-on-surface">{email.trim()}</strong>.</p>
                <input value={verificationCode} onChange={(e) => setVerificationCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" className={inputClass + ' h-16 text-2xl tracking-[0.35em]'} required />
                <button type="submit" disabled={isBusy} className="w-full dc-hard-shadow-sm inline-flex items-center justify-center gap-3 bg-primary text-on-primary border-2 border-outline-variant px-6 py-4 font-bold uppercase disabled:opacity-50">{isBusy ? 'VERIFYING EMAIL...' : 'VERIFY & ENTER WORKSPACE'}<ArrowRight className="w-5 h-5" /></button>
                <div className="flex justify-between pt-2"><button type="button" onClick={resetRegistration} className="dc-mono text-[10px] uppercase tracking-[0.14em] text-on-surface-variant hover:text-on-surface">Start over</button></div>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="dc-auth-register-form space-y-9">
                <div><p className={labelClass}>Your details</p><div className="dc-auth-register-fields grid sm:grid-cols-2 gap-5 mt-4">
                  <div className="space-y-2"><label className={labelClass}>Full Name</label><div className="relative"><UserRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" /><input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="John Doe" className={inputClass + ' pl-10'} required /></div></div>
                  <div className="space-y-2"><label className={labelClass}>College Email</label><div className="relative"><Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" /><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="firstname.surname.cse@ghrietn.raisoni.net" className={inputClass + ' pl-10'} required /></div></div>
                  <div className="space-y-2"><label className={labelClass}>Password</label><div className="relative"><LockKeyhole className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" className={inputClass + ' pl-10 pr-11'} required /><button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button></div></div>
                  <div className="space-y-2"><label className={labelClass}>College</label><div className="relative"><GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" /><input value={collegeName} onChange={(e) => setCollegeName(e.target.value)} className={inputClass + ' pl-10'} required /></div></div>
                  <div className="space-y-2"><label className={labelClass}>Branch</label><input value={branch} onChange={(e) => setBranch(e.target.value)} className={inputClass} required /></div>
                  <div className="space-y-2"><label className={labelClass}>Academic Year</label><select value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className={inputClass}><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option><option>Postgrad</option></select></div>
                </div></div>
                <div className="border-t-2 border-outline-variant pt-7"><button type="submit" disabled={isBusy} className="w-full dc-hard-shadow-sm inline-flex items-center justify-center gap-3 bg-primary text-on-primary border-2 border-outline-variant px-6 py-4 font-bold uppercase disabled:opacity-50">{isBusy ? 'CREATING ACCOUNT...' : 'CREATE STUDENT ACCOUNT'}<ArrowRight className="w-5 h-5" /></button></div>
                <div className="relative py-2"><div className="absolute inset-0 flex items-center"><div className="w-full border-t-2 border-outline-variant" /></div><div className="relative flex justify-center"><span className="bg-surface px-4 dc-mono text-[9px] uppercase tracking-[0.16em]">OR REGISTER WITH</span></div></div>
                <div className="grid sm:grid-cols-2 gap-3"><button type="button" onClick={() => triggerOAuthLogin('google', { name: fullName, email, role: 'student', college: collegeName, branch, academicYear })} className="h-12 border-2 border-outline-variant bg-background hover:bg-dc-blue font-bold uppercase text-xs dc-mono transition-colors">Google</button><button type="button" onClick={() => triggerOAuthLogin('github', { name: fullName, email, role: 'student', college: collegeName, branch, academicYear })} className="h-12 border-2 border-outline-variant bg-background hover:bg-dc-lavender font-bold uppercase text-xs dc-mono transition-colors">GitHub</button></div>
                <p className="text-center text-sm text-on-surface-variant">Already have an account? <button type="button" onClick={() => setActiveTab('login')} className="text-primary font-bold hover:underline ml-1">Log In</button></p>
                <p className="text-center text-xs text-on-surface-variant">Faculty member? <button type="button" onClick={() => setActiveTab('faculty-register')} className="text-primary font-bold hover:underline ml-1">Use your invitation</button></p>
                <div id="clerk-captcha" />
              </form>
            )}
          </section>
        </main>
        <footer className="dc-auth-page-footer"><span>DEVCOLLECTIVE / REGISTRATION</span><span>LEARN → BUILD → COLLABORATE → SHIP</span></footer>
      </div>
    </div>
  );
};
