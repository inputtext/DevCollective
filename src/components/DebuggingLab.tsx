import React, { useEffect, useState } from 'react';
import { useAuth as useClerkAuth } from '@clerk/react';
import { AlertCircle, CheckCircle2, ChevronRight, Code2, Lightbulb, LoaderCircle, Play, RotateCcw, Search, ShieldCheck, Terminal } from 'lucide-react';
import { runSandboxedChallenge, type RuntimeRunResult } from '../utils/debuggingSandbox';

type Challenge = {
  id: string; title: string; difficulty: string; topic: string;
  description: string; buggyCode: string; expectedBehavior: string; hintCount: number;
};
type CheckResult = { label: string; passed: boolean };
type Verification = { passed: boolean; checks: CheckResult[]; feedback: string; explanation?: string; solution?: string };

export const DebuggingLab: React.FC = () => {
  const { getToken } = useClerkAuth();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [challengeId, setChallengeId] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [hint, setHint] = useState('');
  const [hintIndex, setHintIndex] = useState(0);
  const [diagnosis, setDiagnosis] = useState('');
  const [verification, setVerification] = useState<Verification | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [runtimeResult, setRuntimeResult] = useState<RuntimeRunResult | null>(null);
  const [runtimeRunning, setRuntimeRunning] = useState(false);

  const activeChallenge = challenges.find((challenge) => challenge.id === challengeId);

  const request = async (path: string, body?: Record<string, unknown>) => {
    const token = await getToken();
    if (!token) throw new Error('Your session has expired. Sign in again to continue.');
    const response = await fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'The debugging service could not complete this request.');
    return data;
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true); setError('');
      try {
        const data = await request('/api/ai/debugging/challenges');
        if (cancelled) return;
        const items = Array.isArray(data.challenges) ? data.challenges as Challenge[] : [];
        setChallenges(items);
        if (items[0]) { setChallengeId(items[0].id); setCode(items[0].buggyCode); }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load challenges.');
      } finally { if (!cancelled) setLoading(false); }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  const chooseChallenge = (id: string) => {
    const next = challenges.find((challenge) => challenge.id === id);
    if (!next) return;
    setChallengeId(id); setCode(next.buggyCode); setHint(''); setHintIndex(0); setDiagnosis(''); setVerification(null); setRuntimeResult(null); setAttempts(0); setError('');
  };

  const getHint = async () => {
    if (!activeChallenge || busy) return;
    setBusy(true); setError('');
    try {
      const data = await request('/api/ai/debugging/hint', { challengeId, hintIndex });
      setHint(data.hint); setHintIndex((current) => current + 1);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load a hint.'); }
    finally { setBusy(false); }
  };

  const diagnose = async () => {
    if (!activeChallenge || busy) return;
    setBusy(true); setError('');
    try {
      const data = await request('/api/ai/debugging/diagnose', { challengeId });
      setDiagnosis(data.diagnosis);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not diagnose this challenge.'); }
    finally { setBusy(false); }
  };

  const verify = async () => {
    if (!activeChallenge || busy) return;
    setBusy(true); setError(''); setVerification(null); setAttempts((current) => current + 1);
    try {
      const data = await request('/api/ai/debugging/verify', { challengeId, code });
      setVerification(data as Verification);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not verify your solution.'); }
    finally { setBusy(false); }
  };

  const runTests = async () => {
    if (!activeChallenge || runtimeRunning) return;
    setRuntimeRunning(true);
    setRuntimeResult(null);
    setError('');
    setAttempts((current) => current + 1);
    try {
      const result = await runSandboxedChallenge(
        challengeId as 'js-equality' | 'js-array-total' | 'js-async-order',
        code,
      );
      setRuntimeResult(result);
    } catch {
      setError('The isolated test runner could not start. Refresh the workspace and try again.');
    } finally {
      setRuntimeRunning(false);
    }
  };

  if (loading) return <section className="dc-debug-lab"><div className="dc-debug-loading"><LoaderCircle className="dc-debug-spin" size={22} /> Loading debugging challenges…</div></section>;

  return (
    <section className="dc-debug-lab">
      <header className="dc-debug-header">
        <div><span className="dc-debug-eyebrow"><Terminal size={14} /> HANDS-ON PRACTICE</span><h2>Debugging lab<span>.</span></h2><p>Find the defect, explain the behavior, and verify your fix. Hints help you reason it out without giving away the answer immediately.</p></div>
        <div className="dc-debug-safe"><ShieldCheck size={16} /><span>Runtime tests run in an<br /><strong>isolated browser sandbox</strong></span></div>
      </header>
      <div
        className="dc-debug-scroll-area"
        onWheel={(event) => {
          const area = event.currentTarget;
          if (area.scrollHeight > area.clientHeight) {
            area.scrollTop += event.deltaY;
            event.stopPropagation();
          }
        }}
      >
      {error && <div className="dc-debug-error" role="alert"><AlertCircle size={17} />{error}</div>}
      {challenges.length === 0 ? <div className="dc-debug-empty">No challenges are available right now.</div> : (
        <>
          <div className="dc-debug-challenge-select">
            <label htmlFor="dc-debug-challenge">Choose a challenge</label>
            <select id="dc-debug-challenge" value={challengeId} onChange={(event) => chooseChallenge(event.target.value)}>
              {challenges.map((challenge) => <option key={challenge.id} value={challenge.id}>{challenge.title} · {challenge.difficulty}</option>)}
            </select>
          </div>
          {activeChallenge && <>
            <div className="dc-debug-challenge-summary">
              <div><span className="dc-debug-topic">{activeChallenge.topic}</span><span className={`dc-debug-difficulty ${activeChallenge.difficulty.toLowerCase()}`}>{activeChallenge.difficulty}</span><h3>{activeChallenge.title}</h3><p>{activeChallenge.description}</p></div>
              <div className="dc-debug-attempts"><strong>{attempts}</strong><span>attempts</span></div>
            </div>
            <div className="dc-debug-expectation"><strong>Expected behavior</strong><p>{activeChallenge.expectedBehavior}</p></div>
            <div className="dc-debug-editor-heading"><div><Code2 size={16} /><strong>Your fix</strong><span>JavaScript</span></div><button type="button" onClick={() => { setCode(activeChallenge.buggyCode); setVerification(null); setRuntimeResult(null); setError(''); }}><RotateCcw size={14} /> Reset code</button></div>
            <textarea className="dc-debug-code-editor" spellCheck={false} aria-label="JavaScript code editor" value={code} onChange={(event) => { setCode(event.target.value); setVerification(null); }} />
            <div className="dc-debug-actions">
              <button type="button" className="dc-debug-primary" onClick={() => void runTests()} disabled={runtimeRunning || busy || !code.trim()}>{runtimeRunning ? <LoaderCircle className="dc-debug-spin" size={16} /> : <Play size={16} />} {runtimeRunning ? 'Running tests…' : 'Run runtime tests'}</button>
              <button type="button" onClick={() => void verify()} disabled={busy || runtimeRunning || !code.trim()}><CheckCircle2 size={16} /> Check structure</button>
              <button type="button" onClick={() => void getHint()} disabled={busy || runtimeRunning || hintIndex >= activeChallenge.hintCount}><Lightbulb size={16} /> Hint {hintIndex}/{activeChallenge.hintCount}</button>
              <button type="button" onClick={() => void diagnose()} disabled={busy || runtimeRunning}><Search size={16} /> Diagnose bug</button>
            </div>
            {runtimeResult && <div className={`dc-debug-runtime-results ${runtimeResult.passed ? 'is-passed' : 'is-failed'}`} role="status">
              <div className="dc-debug-verification-title">{runtimeResult.passed ? <CheckCircle2 size={19} /> : <AlertCircle size={19} />}<strong>{runtimeResult.passed ? 'Runtime tests passed' : 'Runtime tests need work'}</strong></div>
              <p>{runtimeResult.output}</p>
              <ul>{runtimeResult.tests.map((test) => <li key={test.label}>{test.passed ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}<span><strong>{test.label}</strong><small>{test.detail}</small></span></li>)}</ul>
            </div>}
            {hint && <div className="dc-debug-feedback dc-debug-hint"><Lightbulb size={17} /><div><strong>Hint {hintIndex}</strong><p>{hint}</p></div></div>}
            {diagnosis && <div className="dc-debug-feedback dc-debug-diagnosis"><Search size={17} /><div><strong>Bug diagnosis</strong><p>{diagnosis}</p></div></div>}
            {verification && <div className={`dc-debug-verification ${verification.passed ? 'is-passed' : 'is-failed'}`} role="status">
              <div className="dc-debug-verification-title">{verification.passed ? <CheckCircle2 size={19} /> : <AlertCircle size={19} />}<strong>{verification.passed ? 'Structural checks passed' : 'Keep investigating'}</strong></div>
              <p>{verification.feedback}</p>
              <ul>{verification.checks.map((check) => <li key={check.label}>{check.passed ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}{check.label}</li>)}</ul>
              {verification.explanation && <div className="dc-debug-explanation"><strong>Why this works</strong><p>{verification.explanation}</p></div>}
              {verification.solution && <details className="dc-debug-solution"><summary>View reference solution <ChevronRight size={15} /></summary><pre>{verification.solution}</pre></details>}
            </div>}
          </>}
        </>
      )}
      </div>
    </section>
  );
};
