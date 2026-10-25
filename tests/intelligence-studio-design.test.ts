import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const studio = readFileSync('src/pages/AIWorkspacePage.tsx', 'utf8');
const collective = readFileSync('src/styles/ai-collective-refined.css', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const debuggerCode = readFileSync('src/components/DebuggingLab.tsx', 'utf8');

test('all four Intelligence workspaces share an optional pastel / Midnight design without overriding Study Buddy', () => {
  for (const id of ['study-buddy','project-mentor','debugging-practice','community-guide']) {
    assert.ok(studio.includes("'"+id+"'"), 'missing original studio route '+id);
  }
  assert.match(studio, /dc-ai-collective-refined dc-ai-experience-/);
  assert.match(studio, /dc-ai-study-refined dc-study-theme-/);
  assert.match(studio, /setStudyTheme\(t => t === 'pastel' \? 'midnight' : 'pastel'\)/);
  assert.match(collective, /\.dc-ai-app\.dc-ai-collective-refined/);
  assert.match(app, /import '\.\/styles\/ai-collective-refined\.css'/);
  assert.doesNotMatch(collective, /\.dc-ai-app\.dc-ai-study-refined[\s.{]/);
});

test('Mentor still sends contextual authenticated requests and saves its work to existing endpoints', () => {
  for (const path of ['/api/ai/project-mentor', '/api/ai/project-mentor/plans', '/api/ai/project-mentor/conversations']) {
    assert.ok(studio.includes(path), 'lost Project Mentor endpoint '+path);
  }
  for (const feature of ['projectContext','saveConversation','savePlan','persistProgress','openSavedPlan','openSavedConversation']) {
    assert.ok(studio.includes(feature), 'lost Project Mentor capability '+feature);
  }
  assert.match(studio, /dc-collective-composer-top/);
  assert.match(collective, /dc-ai-experience-project-mentor \.dc-ai-project-context-fields/);
});

test('Debugging Lab keeps its original authenticated challenge, hints, runner and verification', () => {
  for (const feature of [
    '/api/ai/debugging/challenges','/api/ai/debugging/hint',
    '/api/ai/debugging/diagnose','/api/ai/debugging/verify',
    'runSandboxedChallenge','dc-debug-code-editor','Run runtime tests',
  ]) assert.ok(debuggerCode.includes(feature), 'lost debugging feature '+feature);
  assert.match(collective, /dc-ai-experience-debugging-practice \.dc-ai-workspace-grid/);
  assert.match(collective, /dc-ai-experience-debugging-practice \.dc-debug-code-editor/);
  assert.match(collective, /dc-ai-experience-debugging-practice \.dc-debug-scroll-area/);
});

test('Community Guide stays explicitly in preview mode without phantom AI response claims', () => {
  assert.match(studio, /workspaceId === "community-guide" && <small>PREVIEW<\/small>/);
  assert.match(studio, /This workspace is a UI preview while its agent integration is being built/);
  assert.match(studio, /Preview only/);
  assert.match(collective, /dc-ai-experience-community-guide/);
});

test('Study Buddy page controls remain specific to study-buddy and the new theme stays scoped', () => {
  assert.match(studio, /workspaceId === 'study-buddy' && message\.role === 'model' && <StudyResponseActions/);
  assert.match(studio, /workspaceId === 'study-buddy' && <div className="dc-study-toolbar"/);
  assert.match(studio, /dc-ai-collective-refined/);
  assert.match(collective, /@media\(max-width:760px\)/);
  assert.match(collective, /prefers-reduced-motion:reduce/);
});
