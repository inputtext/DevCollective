import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import type { Level0Submodule } from '../data/level0';
import { gradeLevel0Answers, LEVEL0_QUESTIONS } from '../data/level0Checks';

interface ActivityRendererProps {
  submodule: Level0Submodule;
  verified: boolean;
  verifying?: boolean;
  onVerify: (answers: Record<string, number>) => Promise<void> | void;
}

/**
 * Short, topic-specific formative checks replace arbitrary ordering tasks and
 * keyword-based "code verification". The server also grades these selections
 * before persisting a lesson completion.
 */
export const ActivityRenderer: React.FC<ActivityRendererProps> = ({ submodule, verified, verifying = false, onVerify }) => {
  const questions = useMemo(() => LEVEL0_QUESTIONS[submodule.id] ?? [], [submodule.id]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [reviewed, setReviewed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const result = gradeLevel0Answers(submodule.id, answers);
  const allAnswered = questions.length > 0 && questions.every((question) => Number.isInteger(answers[question.id]));
  const passed = reviewed && result.passed;
  const updateAnswer = (id: string, value: number) => {
    if (verified || submitting || verifying) return;
    setAnswers((current) => ({ ...current, [id]: value }));
    setReviewed(false);
  };
  const submit = async () => {
    if (!passed || verified || submitting || verifying) return;
    setSubmitting(true);
    try { await onVerify(answers); }
    finally { setSubmitting(false); }
  };

  return <section className="dc-level0-check" aria-labelledby="level0-knowledge-check">
    <div className="dc-level0-check-header">
      <div>
        <div className="dc-level0-eyebrow"><ShieldCheck size={15} /> Knowledge check</div>
        <h4 id="level0-knowledge-check">Apply what you learned</h4>
        <p>Answer {questions.length} scenario-based questions. Review explanations and retry until each answer is correct.</p>
      </div>
      <span className="dc-level0-check-count">{verified ? 'Complete' : `${Object.keys(answers).length}/${questions.length} answered`}</span>
    </div>
    <div className="dc-level0-question-list">
      {questions.map((question, index) => {
        const selected = answers[question.id];
        const correct = selected === question.correctIndex;
        return <fieldset key={question.id} className="dc-level0-question">
          <legend><span>Q{index + 1}</span>{question.prompt}</legend>
          <div className="dc-level0-answer-grid">
            {question.options.map((option, optionIndex) => (
              <label key={option} className={`dc-level0-answer ${selected === optionIndex ? 'is-selected' : ''} ${reviewed && optionIndex === question.correctIndex ? 'is-correct' : ''} ${reviewed && selected === optionIndex && !correct ? 'is-wrong' : ''}`}>
                <input type="radio" name={question.id} value={optionIndex} checked={selected === optionIndex} onChange={() => updateAnswer(question.id, optionIndex)} disabled={verified || submitting || verifying} />
                <span>{option}</span>
              </label>
            ))}
          </div>
          {reviewed && <div className={`dc-level0-explanation ${correct ? 'is-correct' : 'is-wrong'}`}>{correct ? <CheckCircle2 size={16} /> : <XCircle size={16} />}<span>{question.explanation}</span></div>}
        </fieldset>;
      })}
    </div>
    <div className="dc-level0-check-actions">
      <p role="status" aria-live="polite">{verified ? 'Completion saved to your account.' : reviewed ? (passed ? 'All correct — your lesson is ready to save.' : `${result.correct} of ${result.total} correct. Review the explanations and try again.`) : 'Complete the questions to review your understanding.'}</p>
      <div>
        {!verified && <button type="button" className="dc-level0-action-secondary" disabled={!allAnswered || submitting || verifying} onClick={() => setReviewed(true)}>Check answers</button>}
        {!verified && reviewed && !passed && <button type="button" className="dc-level0-action-secondary" onClick={() => { setAnswers({}); setReviewed(false); }}><RotateCcw size={14} /> Retry</button>}
        <button type="button" className="dc-level0-action-primary" disabled={!passed || verified || submitting || verifying} onClick={() => void submit()}>{verified ? <><Check size={15} /> Completed</> : submitting || verifying ? 'Saving…' : <>Save completion <ArrowRight size={15} /></>}</button>
      </div>
    </div>
    <p className="dc-level0-check-note">These questions assess concepts, not executable code. Any practical exercise is self-directed and is not automatically graded.</p>
  </section>;
};
