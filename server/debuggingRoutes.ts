import type { Express, NextFunction, Request, Response } from 'express';

type RequireAuth = (req: Request, res: Response, next: NextFunction) => void;

type Challenge = {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate';
  topic: string;
  description: string;
  buggyCode: string;
  expectedBehavior: string;
  errorClue: string;
  hints: string[];
  solution: string;
  explanation: string;
  checks: Array<{ label: string; test: (code: string) => boolean }>;
};

const challenges: Challenge[] = [
  {
    id: 'js-equality',
    title: 'Fix the comparison',
    difficulty: 'Beginner',
    topic: 'Conditionals',
    description: 'This function should return true only when the supplied value is the number 5. It currently accepts values it should reject.',
    buggyCode: 'function isFive(value) {\n  return value == 5;\n}\n\n// isFive("5") should be false\n// isFive(5) should be true',
    expectedBehavior: 'isFive(5) returns true, while isFive("5") returns false.',
    errorClue: 'The function treats a numeric string and a number as equivalent.',
    hints: [
      'Look closely at the operator used to compare value with 5.',
      'JavaScript has both coercive equality and strict equality operators.',
      'Use === so the value and type must both match.',
    ],
    solution: 'function isFive(value) {\n  return value === 5;\n}',
    explanation: 'The == operator performs type coercion, so "5" == 5 is true. The === operator compares both type and value, which matches the requirement.',
    checks: [
      { label: 'Uses strict equality', test: (code) => /\bvalue\s*===\s*5\b/.test(code) },
      { label: 'Does not use coercive equality for this comparison', test: (code) => !/\bvalue\s*==\s*5\b/.test(code) },
      { label: 'Returns the comparison result', test: (code) => /return\s+value\s*===\s*5\s*;?/.test(code) },
    ],
  },
  {
    id: 'js-array-total',
    title: 'Calculate the total',
    difficulty: 'Beginner',
    topic: 'Arrays and reduce',
    description: 'The function should add all numeric values in an array. Find why the current version does not return the sum.',
    buggyCode: 'function total(numbers) {\n  numbers.reduce((sum, number) => {\n    sum + number;\n  }, 0);\n}\n\n// total([2, 3, 4]) should return 9',
    expectedBehavior: 'total([2, 3, 4]) returns 9 and total([]) returns 0.',
    errorClue: 'The accumulator callback calculates an expression but does not pass its result back to reduce. The outer function also does not return the reduce result.',
    hints: [
      'Follow the value returned by the callback on every iteration.',
      'An arrow function with braces needs an explicit return statement.',
      'Return the reduce call from total, and return sum + number from its callback.',
    ],
    solution: 'function total(numbers) {\n  return numbers.reduce((sum, number) => {\n    return sum + number;\n  }, 0);\n}',
    explanation: 'With a block-bodied arrow function, an expression is not returned automatically. reduce needs the callback to return the next accumulator, and total must return the final reduce value to its caller.',
    checks: [
      { label: 'Returns the reduce result', test: (code) => /return\s+numbers\.reduce\s*\(/.test(code) },
      { label: 'Returns the next accumulator', test: (code) => /return\s+sum\s*\+\s*number\s*;?/.test(code) },
      { label: 'Uses zero as the initial accumulator', test: (code) => /,\s*0\s*\)/.test(code) },
    ],
  },
  {
    id: 'js-async-order',
    title: 'Wait for the result',
    difficulty: 'Intermediate',
    topic: 'Async JavaScript',
    description: 'getUserName should resolve to the name returned by fetchUser. Instead, callers receive undefined.',
    buggyCode: 'function getUserName(id) {\n  fetchUser(id).then((user) => {\n    return user.name;\n  });\n}\n\n// Assume fetchUser(id) returns a Promise for { name: "Ada" }',
    expectedBehavior: 'Awaiting getUserName(1) produces "Ada".',
    errorClue: 'The value is returned from the callback, not from getUserName. The promise chain is discarded.',
    hints: [
      'A return inside a .then callback returns from that callback only.',
      'The outer function must return the promise chain, or use async/await.',
      'Try returning fetchUser(id).then(user => user.name).',
    ],
    solution: 'function getUserName(id) {\n  return fetchUser(id).then((user) => user.name);\n}',
    explanation: 'Returning the promise chain lets callers await the eventual value. Returning from the inner callback alone does not return anything from getUserName.',
    checks: [
      { label: 'Returns the asynchronous result', test: (code) => /return\s+fetchUser\s*\(\s*id\s*\)/.test(code) },
      { label: 'Maps the resolved user to its name', test: (code) => /\.then\s*\(\s*\(?\s*user\s*\)?\s*=>\s*user\.name\s*\)/.test(code) || /await\s+fetchUser\s*\(\s*id\s*\)/.test(code) && /return\s+user\.name/.test(code) },
    ],
  },
];

function publicChallenge(challenge: Challenge) {
  return {
    id: challenge.id,
    title: challenge.title,
    difficulty: challenge.difficulty,
    topic: challenge.topic,
    description: challenge.description,
    buggyCode: challenge.buggyCode,
    expectedBehavior: challenge.expectedBehavior,
    hintCount: challenge.hints.length,
  };
}

export function registerDebuggingRoutes(app: Express, requireAuth: RequireAuth) {
  app.get('/api/ai/debugging/challenges', requireAuth, (_req: Request, res: Response) => {
    res.json({ challenges: challenges.map(publicChallenge) });
  });

  app.post('/api/ai/debugging/hint', requireAuth, (req: Request, res: Response) => {
    const challenge = challenges.find((item) => item.id === req.body?.challengeId);
    if (!challenge) return res.status(404).json({ error: 'Challenge not found.' });
    const hintIndex = Number(req.body?.hintIndex);
    if (!Number.isInteger(hintIndex) || hintIndex < 0 || hintIndex >= challenge.hints.length) {
      return res.status(400).json({ error: 'That hint is unavailable.' });
    }
    return res.json({ hint: challenge.hints[hintIndex], hintsRemaining: challenge.hints.length - hintIndex - 1 });
  });

  app.post('/api/ai/debugging/diagnose', requireAuth, (req: Request, res: Response) => {
    const challenge = challenges.find((item) => item.id === req.body?.challengeId);
    if (!challenge) return res.status(404).json({ error: 'Challenge not found.' });
    return res.json({ diagnosis: challenge.errorClue, expectedBehavior: challenge.expectedBehavior });
  });

  app.post('/api/ai/debugging/verify', requireAuth, (req: Request, res: Response) => {
    const challenge = challenges.find((item) => item.id === req.body?.challengeId);
    const code = req.body?.code;
    if (!challenge) return res.status(404).json({ error: 'Challenge not found.' });
    if (typeof code !== 'string' || code.trim().length === 0 || code.length > 12000) {
      return res.status(400).json({ error: 'Submit code between 1 and 12,000 characters.' });
    }
    const checks = challenge.checks.map((check) => ({ label: check.label, passed: check.test(code) }));
    const passed = checks.every((check) => check.passed);
    return res.json({
      passed,
      checks,
      feedback: passed
        ? 'All structural checks passed. Review the explanation and test the edge cases in your own environment before using this pattern in a project.'
        : 'Not quite yet. Use the check results to identify which part of the required behavior is still missing, then revise and submit again.',
      explanation: passed ? challenge.explanation : undefined,
      solution: passed ? challenge.solution : undefined,
    });
  });
}
