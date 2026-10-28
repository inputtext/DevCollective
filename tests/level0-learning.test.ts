import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_0_MODULES } from '../src/data/level0';
import { LEVEL0_QUESTIONS, gradeLevel0Answers } from '../src/data/level0Checks';

const expectedIds = [
  'cse-map', 'how-software-comes-together', 'cse-foundations-checkpoint',
  'git-mental-model', 'git-core-workflow', 'git-github-workflow', 'git-practical-checkpoint',
  'network-basics', 'dns-http-tcp', 'url-to-page', 'network-checkpoint',
  'c-syntax-control-flow', 'c-arrays-pointers', 'c-memory-functions', 'c-foundations-checkpoint',
  'study-senior-stories', 'study-planning', 'study-reflection',
  'hardware-basics', 'os-basics', 'execution-cycle', 'fundamentals-checkpoint',
];
const trustedHosts = new Set(['developer.mozilla.org','git-scm.com','docs.github.com','www.gnu.org','missing.csail.mit.edu','cs50.harvard.edu','learn.microsoft.com']);

test('keeps all historic Level 0 IDs for persisted progress', () => {
  assert.equal(LEVEL_0_MODULES.length, 6);
  const actual = LEVEL_0_MODULES.flatMap((module) => module.submodules.map((lesson) => lesson.id));
  assert.deepEqual(actual, expectedIds);
  assert.equal(new Set(actual).size, 22);
});

test('every lesson has substantive content and an authoritative external resource', () => {
  for (const module of LEVEL_0_MODULES) {
    for (const lesson of module.submodules) {
      assert.ok(lesson.content.length >= 3, lesson.id);
      assert.ok(lesson.practice && lesson.practice.length > 50, lesson.id);
      assert.ok(lesson.resources?.length, lesson.id);
      for (const resource of lesson.resources || []) {
        const url = new URL(resource.url);
        assert.equal(url.protocol, 'https:', lesson.id);
        assert.ok(trustedHosts.has(url.hostname), resource.url);
        assert.notEqual(resource.type, 'video');
      }
    }
  }
});

test('knowledge checks exist for every lesson, grade correct answers, and reject missing answers', () => {
  assert.deepEqual(Object.keys(LEVEL0_QUESTIONS).sort(), [...expectedIds].sort());
  for (const id of expectedIds) {
    const questions = LEVEL0_QUESTIONS[id];
    assert.ok(questions.length >= 2, id);
    const valid: Record<string, number> = {};
    for (const question of questions) {
      assert.equal(question.options.length, 3);
      assert.ok(question.correctIndex >= 0 && question.correctIndex < question.options.length);
      assert.ok(question.explanation.length > 15);
      valid[question.id] = question.correctIndex;
    }
    assert.deepEqual(gradeLevel0Answers(id, valid), {passed: true,correct: questions.length,total: questions.length});
    assert.equal(gradeLevel0Answers(id, {}).passed, false);
    assert.equal(gradeLevel0Answers(id, null).passed, false);
    assert.equal(gradeLevel0Answers(id, []).passed, false);
    assert.equal(gradeLevel0Answers(id, { ...valid, [questions[0].id]: (questions[0].correctIndex + 1) % 3 }).passed, false);
  }
  assert.deepEqual(gradeLevel0Answers('nonexistent', {}), { passed: false,correct: 0,total: 0 });
});
