import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addStudyArtifact, compactStudyHistory, emptyStudyNotebook, makeStudyActionPrompt,
  readStudyNotebook, studyPromptWithContext, studyStorageKey,
  validateStudyNotebook, writeStudyNotebook,
} from '../src/lib/studyBuddyNotebook';

const mockStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) || null,
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
};

test('saved answers, notes and pinned context are isolated by Clerk user ID', () => {
  const storage = mockStorage();
  const accountOne = 'user_One', accountTwo = 'user_Two';
  const item = { id:'a',kind:'answer' as const,title:'Operating systems',content:'**CPU** details',createdAt:100 };
  assert.equal(writeStudyNotebook(storage, accountOne, addStudyArtifact(emptyStudyNotebook(), item)), true);
  assert.equal(readStudyNotebook(storage, accountOne).artifacts[0].content, '**CPU** details');
  assert.deepEqual(readStudyNotebook(storage, accountTwo), emptyStudyNotebook());
  assert.notEqual(studyStorageKey(accountOne), studyStorageKey(accountTwo));
});

test('study notebook sanitizes untrusted browser data and limits large content', () => {
  const invalid = validateStudyNotebook({
    pinnedContext:'x'.repeat(1800),
    artifacts:[{id:'valid',kind:'note',title:'t',content:'c'.repeat(30_000),createdAt:123},
      {id:'broken',kind:'untrusted',title:'a',content:'b',createdAt:123}],
  });
  assert.equal(invalid.pinnedContext.length, 600);
  assert.equal(invalid.artifacts.length, 1);
  assert.equal(invalid.artifacts[0].content.length, 20_000);
  assert.deepEqual(validateStudyNotebook({artifacts:{}}).artifacts, []);
  assert.deepEqual(validateStudyNotebook(null), emptyStudyNotebook());
});

test('study tools produce bounded action prompts and pinned context remains separate', () => {
  const notePrompt = makeStudyActionPrompt('notes', 'Learning ideas '.repeat(600));
  assert.match(notePrompt, /structured study notes/);
  assert.ok(notePrompt.length < 2250);
  const quizPrompt = makeStudyActionPrompt('quiz', 'DBMS normalization');
  assert.match(quizPrompt, /one question at a time/);
  const final = studyPromptWithContext('What is a CPU?', 'I am learning for a viva');
  assert.match(final, /\[Pinned study context — user provided\]/);
  assert.match(final, /What is a CPU\?/);
  assert.equal(studyPromptWithContext('Hello', ''), 'Hello');
});

test('storage permission errors fail visibly instead of claiming persistence', () => {
  const noStorage = {getItem: () => { throw new Error('blocked'); },setItem: () => {throw new Error('blocked');}};
  assert.deepEqual(readStudyNotebook(noStorage, 'uid'), emptyStudyNotebook());
  assert.equal(writeStudyNotebook(noStorage, 'uid', emptyStudyNotebook()), false);
});

test('large conversation responses are compacted below backend history limits', () => {
  const messages = Array.from({length: 20}, (_, index) => ({
    role: (index % 2 ? 'model' : 'user') as 'user' | 'model',
    text: 'long answer '.repeat(1300),
  }));
  const compact = compactStudyHistory(messages);
  assert.equal(compact.length, 8);
  assert.ok(compact.every(m => m.text.length <= 1800 && m.text.length > 0));
  assert.ok(compact.reduce((sum, item) => sum + item.text.length, 0) <= 16_000);
});
