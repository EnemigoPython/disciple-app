/* The opened streak: how many days in a row the app has been opened.
 *
 * It follows the same rule as a task streak and for the same reason - it
 * BREAKS AT PERIOD END, not at the moment of opening. Opening the app is
 * what records today, so today is always present while you are looking at
 * the screen; the interesting cases are all about what happens overnight
 * and what a gap does. */
process.env.TZ = 'America/New_York';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { openStreak } from '../js/streaks.js';

const TODAY = '2026-12-16';

/* n days before today. */
const ago = (n) => {
  const d = new Date(2026, 11, 16, 12);
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const run = (n) => Array.from({ length: n }, (_, i) => ago(i));

test('opening the app for the first time is a streak of one', () => {
  assert.equal(openStreak([TODAY], TODAY), 1);
});

test('an unbroken run counts every day of it', () => {
  assert.equal(openStreak(run(12), TODAY), 12);
});

test('a gap breaks it, and only the run since the gap counts', () => {
  const opens = [...run(3), ago(5), ago(6), ago(7)];
  assert.equal(openStreak(opens, TODAY), 3);
});

test('yesterday without today still stands, because today is not over', () => {
  /* The period-end rule. A streak must not read zero just because the app
   * has not been opened yet at 00:30 - and in practice, looking at the
   * screen is what records today anyway. */
  assert.equal(openStreak(run(5).slice(1), TODAY), 4);
});

test('a run that ended before yesterday is over', () => {
  assert.equal(openStreak([ago(2), ago(3), ago(4)], TODAY), 0);
});

test('nothing recorded is zero, not a crash', () => {
  assert.equal(openStreak([], TODAY), 0);
  assert.equal(openStreak(undefined, TODAY), 0);
});

test('the same day twice counts once', () => {
  assert.equal(openStreak([TODAY, TODAY, ago(1), ago(1)], TODAY), 2);
});

test('order does not matter', () => {
  const shuffled = [ago(2), TODAY, ago(3), ago(1)];
  assert.equal(openStreak(shuffled, TODAY), 4);
});

test('a date in the future does not inflate the streak', () => {
  /* Only reachable from a hand-edited file or a clock that moved. */
  assert.equal(openStreak([ago(-3), TODAY, ago(1)], TODAY), 2);
});

test('a long history does not take forever', () => {
  const opens = Array.from({ length: 4000 }, (_, i) => ago(i));
  const started = Date.now();
  assert.equal(openStreak(opens, TODAY), 4000);
  assert.ok(Date.now() - started < 500, 'eleven years of opens should be fast');
});
