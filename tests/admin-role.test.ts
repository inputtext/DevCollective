import test from 'node:test';
import assert from 'node:assert/strict';
import { synchronizedAdminRole } from '../server/adminRole';

test('only verified allowlisted identities receive the persisted admin role', () => {
  assert.equal(synchronizedAdminRole('student', true), 'admin');
  assert.equal(synchronizedAdminRole('faculty', true), 'admin');
  assert.equal(synchronizedAdminRole('student', false), 'student');
});

test('stale admin role is demoted when the identity is no longer allowlisted', () => {
  assert.equal(synchronizedAdminRole('admin', false), 'student');
});

test('non-admin approval roles remain unchanged by admin synchronization', () => {
  assert.equal(synchronizedAdminRole('faculty', false), 'faculty');
  assert.equal(synchronizedAdminRole('mentor', false), 'mentor');
});
