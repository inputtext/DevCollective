import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync('src/pages/AIWorkspacePage.tsx','utf8');
const css = readFileSync('src/styles/ai-mentor-compact.css','utf8');
const imports = readFileSync('src/App.tsx','utf8');

test('Project Mentor reading refinements are isolated from all three other studios', () => {
  assert.match(imports, /import '\.\/styles\/ai-mentor-compact\.css'/);
  for (const selector of css.match(/^\.dc-ai-app[^\n{]+/gm) || []) {
    assert.match(selector, /\.dc-ai-experience-project-mentor/);
    assert.doesNotMatch(selector, /study-buddy|community-guide|debugging-practice/);
  }
  assert.match(page, /workspaceId === "project-mentor" && mentorFocusReading/);
});

test('Project Mentor has compact, accessible controls without losing project context', () => {
  assert.match(page, /const \[mentorFocusReading, setMentorFocusReading\] = useState\(false\)/);
  assert.match(page, /aria-pressed=\{mentorFocusReading\}/);
  assert.match(page, /Exit reading mode/);
  assert.match(page, /setShowProjectContext\(false\);setHistoryCollapsed\(true\);setComposerExpanded\(false\)/);
  assert.match(page, /aria-expanded=\{showProjectContext\}/);
  assert.match(page, /dc-ai-project-context-fields/);
  assert.match(page, /setShowProjectContext\(value => !value\)/);
  assert.match(css, /dc-ai-project-context-fields[\s\S]*?max-height:min\(38dvh,275px\)/);
});

test('Composer is compact by default, expandable and keeps AI replies in view', () => {
  assert.match(css, /\.dc-ai-composer textarea[\s\S]*?height:60px!important/);
  assert.match(css, /dc-study-composer-expanded \.dc-ai-composer textarea[\s\S]*?height:210px!important/);
  assert.match(css, /\.dc-ai-conversation[\s\S]*?flex:1 1 0%!important/);
  assert.match(css, /\.dc-ai-chat-panel[\s\S]*?overflow:hidden!important/);
  assert.match(css, /dc-mentor-focus-reading \.dc-ai-hero[\s\S]*?display:none!important/);
});

test('Existing Mentor APIs, saved plans, progress and full prompt input remain intact', () => {
  for (const essential of [
    '/api/ai/project-mentor',
    '/api/ai/project-mentor/plans',
    '/api/ai/project-mentor/conversations',
    'persistProgress',
    'saveConversation',
    'savePlan',
    'projectContext.goal',
    'projectContext.blocker',
    'projectContext.stage',
    'maxLength={workspaceId',
  ]) assert.ok(page.includes(essential), 'Missing '+ essential);
  assert.match(page, /if \(workspaceId === 'project-mentor'\) return;/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});
