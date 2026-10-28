import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync('src/pages/DeveloperNotePage.tsx', 'utf8');
const stylesheet = readFileSync('src/styles/developer-note.css', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');

test('Developer Note has a single natural reading column and a right-side section guide', () => {
  assert.match(page, /className="dn-reading-column"/);
  assert.match(page, /className="dn-side-rail"/);
  assert.match(page, /<article className="dn-reading-column">/);
  assert.match(stylesheet, /grid-template-columns: minmax\(0, 726px\)/);
  assert.match(stylesheet, /\.dn-section > p/);
  assert.match(app, /import '\.\/styles\/developer-note\.css'/);
});

test('original developer perspective, inspirations, tech stack and social links are preserved', () => {
  for (const phrase of [
    'Build tools people want to return to.',
    'Every touch should answer.',
    'Motion should communicate, not distract.',
    'Steve Jobs',
    'Terry A. Davis',
    'React',
    'Supabase',
    'Clerk',
    'https://github.com/inputtext/DevCollective',
    'https://www.linkedin.com/in/',
    'https://www.instagram.com/',
  ]) assert.ok(page.includes(phrase), phrase);
});

test('no personal headshot, unnecessary section numbering or perpetual motion', () => {
  assert.doesNotMatch(page, /avatars\.githubusercontent\.com|dn-portrait|DC \/ NOTE \/ 01|gsap\.registerPlugin|gsap\.to\(|from 'gsap'|from 'gsap\/ScrollTrigger'/);
  assert.match(page, /className="dn-hero-art" aria-hidden="true"/);
  assert.match(stylesheet, /prefers-reduced-motion/);
  assert.match(stylesheet, /focus-visible/);
  assert.match(page, /target\.scrollIntoView\(/);
  assert.doesNotMatch(page, /href="#vision"|href=\{'#' \+ id\}/);
});
