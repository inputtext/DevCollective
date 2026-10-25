import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const styles = readFileSync('src/styles/minimal-workspace.css', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');

test('only authenticated workspace hides the outer browser scrollbar', () => {
  assert.match(app, /dc-workspace-shell/);
  assert.match(styles, /html:has\(\.dc-workspace-shell\)/);
  assert.match(styles, /html:has\(\.dc-workspace-shell\)::\-webkit-scrollbar/);
  assert.match(styles, /scrollbar-width: none/);
});

test('page scrolling and nested sidebar scrolling are not disabled', () => {
  const scope = styles.slice(styles.indexOf('Authenticated workspace: visually hide'));
  assert.ok(scope.length > 0);
  assert.doesNotMatch(scope, /overflow\s*:\s*hidden|overflow-y\s*:\s*hidden|position\s*:\s*fixed/);
  assert.match(styles, /\.dc-sidebar-scroll/);
  assert.match(styles, /overflow-y:\s*auto/);
  assert.doesNotMatch(scope, /body\s*\{\s*overflow\s*:/);
});
