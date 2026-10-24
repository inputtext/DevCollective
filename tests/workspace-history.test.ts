import test from 'node:test';
import assert from 'node:assert/strict';
import { bootstrapWorkspaceHistory, restoredWorkspaceRoute, routeFromHash, workspaceHash } from '../src/lib/workspaceHistory';

const pages = new Set(['dashboard', 'community', 'roadmap', 'profile', 'level-0', 'events']);

test('first authenticated deep link gets same-origin Dashboard history seed', () => {
  const initial = bootstrapWorkspaceHistory('community');
  assert.deepEqual(initial, {
    initial: '#/workspace/dashboard',
    destination: '#/workspace/community',
    needsDestinationEntry: true,
  });
  assert.equal(restoredWorkspaceRoute(initial.initial, pages, true), 'dashboard');
});

test('Dashboard entry is normalized without creating a duplicate route', () => {
  const seed = bootstrapWorkspaceHistory('dashboard');
  assert.equal(seed.needsDestinationEntry, false);
  assert.equal(seed.initial, seed.destination);
});

test('Back and Forward resolve real workspace route hashes', () => {
  assert.equal(restoredWorkspaceRoute(workspaceHash('profile'), pages, true), 'profile');
  assert.equal(restoredWorkspaceRoute(workspaceHash('events'), pages, true), 'events');
  assert.equal(restoredWorkspaceRoute('#/workspace/unrecognized', pages, true), 'dashboard');
  assert.equal(restoredWorkspaceRoute('', pages, true), 'dashboard');
  assert.equal(restoredWorkspaceRoute('', pages, false), 'landing');
});

test('malformed or unrecognized hashes cannot navigate to unauthorized route names', () => {
  assert.equal(routeFromHash('#/workspace/%ZZ', pages), null);
  assert.equal(routeFromHash('#/workspace/admin', pages), null);
  assert.equal(routeFromHash('#/workspace/community', pages), 'community');
  assert.equal(routeFromHash('#/different/community', pages), null);
});
