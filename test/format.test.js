/* Run every date test in a zone with a real UTC offset. A formatter that
 * leaks through UTC — toISOString(), getUTCDate() — passes in a UTC
 * environment and fails here, which is the whole point: the app deals in
 * local civil time and must never round-trip a date through an instant. */
process.env.TZ = 'America/New_York';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  formatDuration, toISODate, parseISODate, addDays, daysBetween,
  dayLabel, monthLabel, weekStart, monthStart, greeting, relativeAge,
  minutesFromTime, timeFromMinutes, isoWeekday, shortDate,
} from '../js/format.js';

/* ------------------------------------------------------------ durations -- */

test('durations read as the prototype wrote them', () => {
  assert.equal(formatDuration(null), null);
  assert.equal(formatDuration(15), '15m');
  assert.equal(formatDuration(45), '45m');
  assert.equal(formatDuration(59), '59m');
  assert.equal(formatDuration(60), '1h');
  assert.equal(formatDuration(90), '1.5h');
  assert.equal(formatDuration(120), '2h');
  assert.equal(formatDuration(150), '2.5h');
});

test('an hour-plus length that is not a half hour stays in minutes', () => {
  assert.equal(formatDuration(125), '125m');
  assert.equal(formatDuration(61), '61m');
});

test('a zero length is not the same as no length', () => {
  assert.equal(formatDuration(0), '0m');
});

/* ------------------------------------------------------ civil date math -- */

test('a date is read off the local clock, not off UTC', () => {
  /* 23:30 local on the 16th is already the 17th in UTC. */
  assert.equal(toISODate(new Date(2026, 11, 16, 23, 30)), '2026-12-16');
  /* 00:30 local on the 16th is still the 15th in some zones the other way. */
  assert.equal(toISODate(new Date(2026, 11, 16, 0, 30)), '2026-12-16');
});

test('parse and format round-trip', () => {
  for (const iso of ['2026-01-01', '2026-12-31', '2028-02-29', '2026-03-08']) {
    assert.equal(toISODate(parseISODate(iso)), iso);
  }
});

test('adding days crosses months, years and a leap day', () => {
  assert.equal(addDays('2026-12-16', 1), '2026-12-17');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-01-01', -1), '2026-12-31');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2027-02-28', 1), '2027-03-01');
  assert.equal(addDays('2026-12-16', 0), '2026-12-16');
});

test('adding days survives a daylight-saving boundary', () => {
  /* US clocks go forward on 2027-03-14. A naive +86400000ms lands back on
   * the 14th. */
  assert.equal(addDays('2027-03-13', 1), '2027-03-14');
  assert.equal(addDays('2027-03-14', 1), '2027-03-15');
  /* And back in November, when a day is 25 hours long. */
  assert.equal(addDays('2027-11-06', 1), '2027-11-07');
  assert.equal(addDays('2027-11-07', 1), '2027-11-08');
});

test('days between is a civil count, not an elapsed-hours count', () => {
  assert.equal(daysBetween('2026-12-16', '2026-12-16'), 0);
  assert.equal(daysBetween('2026-12-16', '2026-12-17'), 1);
  assert.equal(daysBetween('2026-12-17', '2026-12-16'), -1);
  assert.equal(daysBetween('2026-12-01', '2027-01-01'), 31);
  /* Across the spring forward: still 1. */
  assert.equal(daysBetween('2027-03-13', '2027-03-14'), 1);
});

/* ------------------------------------------------------------- weekdays -- */

test('isoWeekday is 0=Sunday through 6=Saturday, as the schema says', () => {
  assert.equal(isoWeekday('2026-12-13'), 0); // Sunday
  assert.equal(isoWeekday('2026-12-14'), 1); // Monday
  assert.equal(isoWeekday('2026-12-16'), 3); // Wednesday
  assert.equal(isoWeekday('2026-12-19'), 6); // Saturday
});

test('the week starts on Monday and a Sunday belongs to the week before', () => {
  assert.equal(weekStart('2026-12-16'), '2026-12-14'); // Wed -> Mon
  assert.equal(weekStart('2026-12-14'), '2026-12-14'); // Mon -> itself
  assert.equal(weekStart('2026-12-20'), '2026-12-14'); // Sun -> the Mon before
});

/* --------------------------------------------------------------- months -- */

test('monthStart walks whole months without drifting on day length', () => {
  assert.equal(monthStart('2026-12-16'), '2026-12-01');
  assert.equal(monthStart('2026-12-16', 1), '2027-01-01');
  assert.equal(monthStart('2026-12-16', -1), '2026-11-01');
  assert.equal(monthStart('2026-01-31', 1), '2026-02-01');
  assert.equal(monthStart('2026-12-01', 13), '2028-01-01');
});

/* ---------------------------------------------------------------- labels -- */

test('a day label reads as the prototype showed it', () => {
  assert.equal(dayLabel('2026-12-16'), 'Wed 16 Dec');
  assert.equal(dayLabel('2026-01-01'), 'Thu 1 Jan');
});

test('a month label carries the year', () => {
  assert.equal(monthLabel('2026-12-16'), 'December 2026');
});

/* -------------------------------------------------------------- greeting -- */

test('the greeting turns at noon and at six', () => {
  const at = (h, m = 0) => greeting(new Date(2026, 11, 16, h, m));
  assert.equal(at(0), 'Good morning');
  assert.equal(at(5), 'Good morning');
  assert.equal(at(11, 59), 'Good morning');
  assert.equal(at(12), 'Good afternoon');
  assert.equal(at(17, 59), 'Good afternoon');
  assert.equal(at(18), 'Good evening');
  assert.equal(at(23, 59), 'Good evening');
});

/* ------------------------------------------------------------------ ages -- */

test('backlog ages read as the prototype showed them', () => {
  const age = (d) => relativeAge(addDays('2026-12-16', -d), '2026-12-16');
  assert.equal(age(0), 'today');
  assert.equal(age(1), 'yesterday');
  assert.equal(age(2), '2 days');
  assert.equal(age(5), '5 days');
  assert.equal(age(6), '6 days');
  assert.equal(age(7), '1 week');
  assert.equal(age(13), '1 week');
  assert.equal(age(14), '2 weeks');
  assert.equal(age(21), '3 weeks');
});

/* ------------------------------------------------------------------ time -- */

test('times convert to minutes and back', () => {
  assert.equal(minutesFromTime('00:00'), 0);
  assert.equal(minutesFromTime('18:30'), 1110);
  assert.equal(minutesFromTime('23:59'), 1439);
  assert.equal(minutesFromTime(null), null);
  assert.equal(timeFromMinutes(0), '00:00');
  assert.equal(timeFromMinutes(1110), '18:30');
  assert.equal(timeFromMinutes(540), '09:00');
});

/* ------------------------------------------------------- a date in a column */

test('a short date drops the weekday, and the year when it is this one', () => {
  assert.equal(shortDate('2026-12-16', '2026-12-16'), '16 Dec');
  assert.equal(shortDate('2026-01-01', '2026-12-16'), '1 Jan');
});

test('a short date keeps the year when it is a different one', () => {
  /* A best streak from last year is a different claim from one from March. */
  assert.equal(shortDate('2025-11-03', '2026-12-16'), '3 Nov 2025');
  assert.equal(shortDate('2027-01-02', '2026-12-16'), '2 Jan 2027');
});

test('a short date of nothing is nothing', () => {
  assert.equal(shortDate(null, '2026-12-16'), null);
});
