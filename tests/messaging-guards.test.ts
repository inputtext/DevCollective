import test from 'node:test';
import assert from 'node:assert/strict';
import { messageIsActiveInConversation } from '../server/messagingGuards';

function fakeDb(result: { data: unknown; error: unknown }) {
  const filters: Array<[string, string, unknown]> = [];
  const query: any = {
    select: () => query,
    eq: (column: string, value: unknown) => { filters.push(['eq', column, value]); return query; },
    is: (column: string, value: unknown) => { filters.push(['is', column, value]); return query; },
    maybeSingle: async () => result,
  };
  return {
    filters,
    from: (table: string) => { assert.equal(table, 'devcollective_messages'); return query; },
  };
}

test('message action guard binds message id and conversation id to one active message', async () => {
  const db = fakeDb({ data: { id: 'message-1' }, error: null });
  assert.equal(await messageIsActiveInConversation(db, 'message-1', 'conversation-A'), true);
  assert.deepEqual(db.filters, [
    ['eq', 'id', 'message-1'],
    ['eq', 'conversation_id', 'conversation-A'],
    ['is', 'deleted_at', null],
  ]);
});

test('message action guard rejects missing or cross-conversation messages', async () => {
  assert.equal(await messageIsActiveInConversation(fakeDb({ data: null, error: null }), 'message-foreign', 'conversation-A'), false);
  assert.equal(await messageIsActiveInConversation(fakeDb({ data: null, error: null }), '', 'conversation-A'), false);
  assert.equal(await messageIsActiveInConversation(fakeDb({ data: { id: 'message-1' }, error: null }), 'message-1', ''), false);
});

test('message action guard propagates database errors instead of authorizing', async () => {
  const dbError = new Error('database unavailable');
  await assert.rejects(messageIsActiveInConversation(fakeDb({ data: null, error: dbError }), 'message-1', 'conversation-A'), dbError);
});
