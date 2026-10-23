import test from 'node:test';
import assert from 'node:assert/strict';
import { facultyDecisionsFor, invitationCanBeResent, inviteStatusLabel } from '../src/lib/facultyAdminWorkflow';

test('invitation acceptance remains separate from administrative approval', () => {
  assert.equal(invitationCanBeResent('pending'), true);
  for (const state of ['accepted', 'revoked', 'expired', 'approved']) {
    assert.equal(invitationCanBeResent(state), false, state);
  }
  assert.equal(inviteStatusLabel('pending'), 'Awaiting recipient');
  assert.equal(inviteStatusLabel('accepted'), 'Registration submitted');
});

test('only pending verified faculty profiles offer approve and reject', () => {
  assert.deepEqual(facultyDecisionsFor('pending'), ['approve', 'reject']);
  assert.deepEqual(facultyDecisionsFor('approved'), ['suspend']);
  assert.deepEqual(facultyDecisionsFor('suspended'), ['reinstate']);
  assert.deepEqual(facultyDecisionsFor('rejected'), []);
  assert.deepEqual(facultyDecisionsFor('unregistered'), []);
});
