import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const landing = readFileSync('src/pages/LandingPage.tsx', 'utf8');
const events = readFileSync('src/components/LandingEventsSection.tsx', 'utf8');
const preview = readFileSync('public/devcollective-dashboard-preview.svg', 'utf8');

test('landing uses a meaningful product hero without fake mission statistics', () => {
  assert.match(landing, /Learn together/);
  assert.match(landing, /Build for real/);
  assert.match(landing, /devcollective-dashboard-preview\.svg/);
  assert.doesNotMatch(landing, /DC \/ 00|MISSION CONTROL|mission\.progress|REP \+120/);
});

test('illustrative dashboard preview is labeled honestly and descriptively', () => {
  assert.match(landing, /Illustrative workspace content/);
  assert.match(landing, /alt="Illustrative DevCollective dashboard/);
  assert.match(preview, /Illustrative DevCollective workspace/);
});

test('landing event status reflects event dates and avoids fabricated active counts', () => {
  assert.match(events, /statusOf\(event\)/);
  assert.match(events, /Past event/);
  assert.doesNotMatch(events, /ACTIVE\s*\}|LIVE CAMPUS CALENDAR/);
});
