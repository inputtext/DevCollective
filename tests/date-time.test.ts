import test from 'node:test';
import assert from 'node:assert/strict';
import { isoToLocalDateTimeInput } from '../src/lib/dateTime';

test('formats UTC timestamps for datetime-local in the browser timezone', () => {
  const originalTimezone = process.env.TZ;
  try {
    process.env.TZ = 'Asia/Kolkata';
    assert.equal(isoToLocalDateTimeInput('2026-09-09T03:30:00.000Z'), '2026-09-09T09:00');
    assert.equal(isoToLocalDateTimeInput('2026-12-31T20:00:00.000Z'), '2027-01-01T01:30');
  } finally {
    if (originalTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimezone;
  }
});

test('returns an empty value for invalid timestamps', () => {
  assert.equal(isoToLocalDateTimeInput('not-a-timestamp'), '');
});
