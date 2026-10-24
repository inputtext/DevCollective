import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('DevCollective Forward D identity is wired into all active app surfaces', () => {
  const nav = readFileSync('src/components/Navbar.tsx', 'utf8');
  const side = readFileSync('src/components/Sidebar.tsx', 'utf8');
  const html = readFileSync('index.html', 'utf8');
  assert.match(nav, /import \{ BrandMark \}/);
  assert.match(side, /<BrandMark size=\{39\}/);
  assert.match(nav, /<BrandMark size=\{38\}/);
  assert.doesNotMatch(nav, /<Terminal className="w-5 h-5"/);
  assert.doesNotMatch(side, /<Terminal size=\{21\}/);
  assert.match(html, /favicon\.svg\?v=forward-d-1/);
  assert.match(html, /site\.webmanifest/);
});

test('brand icon and browser favicon share an accessible Forward D mark', () => {
  const mark = readFileSync('public/brand/forward-d.svg', 'utf8');
  const app = readFileSync('public/brand/forward-d-app.svg', 'utf8');
  const favicon = readFileSync('public/favicon.svg', 'utf8');
  for (const svg of [mark, app, favicon]) {
    assert.match(svg, /<svg/);
    assert.match(svg, /fill-rule="evenodd"/);
    assert.match(svg, /<title/);
    assert.doesNotMatch(svg, /#FFC7D9|#FFB3C6/i);
  }
  assert.match(app, /#0C1422/);
  assert.match(mark, /#9BD9FF/);
  const manifest = JSON.parse(readFileSync('public/site.webmanifest', 'utf8'));
  assert.equal(manifest.name, 'DevCollective');
  assert.equal(manifest.icons[0].src, '/brand/forward-d-app.svg');
});
