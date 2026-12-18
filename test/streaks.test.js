/* Streaks. The whole point of the app's name, and the one number a user
 * will trust completely until the day it is wrong.
 *
 * Two rules drive every case below:
 *   A streak counts consecutive OCCURRENCES, not days. Mon/Wed/Fri at 6 is
 *   two full weeks.
 *   It breaks at PERIOD END, not at the due moment. An untouched task today
 *   leaves yesterday's run standing until midnight passes. */
process.env.TZ = 'America/New_York';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { makeTask } from '../js/model.js';
import { streaksFor } from '../js/streaks.js';

const NOW = '2026-12-16T18:42:00.000Z';
const TODAY = '2026-12-16'; // a Wednesday

/** Build a series and mark the given dates. */
function task(rule, { done = [], skipped = [] } = {}) {
  const t = makeTask({ title: 'Gym', rule, streakEnabled: true }, NOW);
  for (const d of done) t.overrides[d] = { done: `${d}T19:00:00.000Z` };
  for (const d of skipped) t.overrides[d] = { skipped: true };
  return t;
}

const daily = (opts) => task({ freq: 'daily', start: '2026-12-01' }, opts);

/** Every date from a to b inclusive. */
function range(a, b) {
  const out = [];
  for (let d = a; d <= b; d = nextDay(d)) out.push(d);
  return out;
}
function nextDay(iso) {
  const d = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)), 12);
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* ---------------------------------------------------------------- daily --- */

test('an unbroken daily run counts every elapsed occurrence', () => {
  const s = streaksFor(daily({ done: range('2026-12-01', '2026-12-15') }), TODAY);
  assert.equal(s.currentStreak, 15);
  assert.equal(s.bestStreak, 15);
});

test('today being untouched does not break yesterday', () => {
  /* The rule that matters. At 09:00 with nothing done yet, the streak must
   * still read 15, not 0. */
  const s = streaksFor(daily({ done: range('2026-12-01', '2026-12-15') }), TODAY);
  assert.equal(s.currentStreak, 15);
});

test('today being done adds one', () => {
  const s = streaksFor(daily({ done: range('2026-12-01', '2026-12-16') }), TODAY);
  assert.equal(s.currentStreak, 16);
});

test('a missed day breaks the run at that point', () => {
  const s = streaksFor(daily({
    done: [...range('2026-12-01', '2026-12-12'), '2026-12-14', '2026-12-15'],
  }), TODAY);
  assert.equal(s.currentStreak, 2);   // the 14th and 15th
  assert.equal(s.bestStreak, 12);     // the 1st to the 12th
});

test('yesterday missed means the current streak is nothing', () => {
  const s = streaksFor(daily({ done: range('2026-12-01', '2026-12-14') }), TODAY);
  assert.equal(s.currentStreak, 0);
  assert.equal(s.bestStreak, 14);
});

test('yesterday missed but today done is a streak of one', () => {
  const s = streaksFor(daily({
    done: [...range('2026-12-01', '2026-12-14'), '2026-12-16'],
  }), TODAY);
  assert.equal(s.currentStreak, 1);
});

test('nothing done at all is zero, not a crash', () => {
  const s = streaksFor(daily(), TODAY);
  assert.equal(s.currentStreak, 0);
  assert.equal(s.bestStreak, 0);
});

test('a task that starts today has no elapsed occurrences yet', () => {
  const t = task({ freq: 'daily', start: TODAY });
  assert.equal(streaksFor(t, TODAY).currentStreak, 0);
  t.overrides[TODAY] = { done: NOW };
  assert.equal(streaksFor(t, TODAY).currentStreak, 1);
});

/* -------------------------------------------------------------- skipping -- */

test('a skipped occurrence is neutral: it neither breaks the run nor counts', () => {
  /* The honest-action rule. Skipping is not a cheat and not a failure. */
  const s = streaksFor(daily({
    done: [...range('2026-12-01', '2026-12-13'), '2026-12-15'],
    skipped: ['2026-12-14'],
  }), TODAY);
  assert.equal(s.currentStreak, 14); // 13 + the 15th; the 14th adds nothing
});

test('a run of skips does not inflate the streak', () => {
  const s = streaksFor(daily({
    done: ['2026-12-01', '2026-12-15'],
    skipped: range('2026-12-02', '2026-12-14'),
  }), TODAY);
  assert.equal(s.currentStreak, 2);
});

test('skipping everything leaves the streak at zero rather than at the count of skips', () => {
  const s = streaksFor(daily({ skipped: range('2026-12-01', '2026-12-15') }), TODAY);
  assert.equal(s.currentStreak, 0);
  assert.equal(s.bestStreak, 0);
});

/* ---------------------------------------------------------------- weekly -- */

/* Mon/Wed/Fri from Monday 30 November. Three full weeks land before the
 * current one: Nov 30 - Dec 4, Dec 7 - 11, and Dec 14 - 18 is this week. */
const weekly = (opts) =>
  task({ freq: 'weekly', interval: 1, byWeekday: [1, 3, 5], start: '2026-11-30' }, opts);

const WEEK1 = ['2026-11-30', '2026-12-02', '2026-12-04'];
const WEEK2 = ['2026-12-07', '2026-12-09', '2026-12-11'];

test('a weekly streak counts occurrences, so two full weeks of Mon/Wed/Fri is six', () => {
  const s = streaksFor(weekly({ done: [...WEEK1, ...WEEK2] }), TODAY);
  assert.equal(s.currentStreak, 6);
});

test('this week is not elapsed, so a missed Monday has not broken anything yet', () => {
  /* Monday the 14th is in the past but its WEEK has not ended. The streak
   * stands until Sunday. */
  const s = streaksFor(weekly({ done: [...WEEK1, ...WEEK2] }), TODAY);
  assert.equal(s.currentStreak, 6);
});

test('completions in the current week add to the run', () => {
  const s = streaksFor(weekly({ done: [...WEEK1, ...WEEK2, '2026-12-14'] }), TODAY);
  assert.equal(s.currentStreak, 7);
});

test('a week that has ended with a gap in it breaks the run', () => {
  const s = streaksFor(weekly({
    done: [...WEEK1, '2026-12-07', '2026-12-11', '2026-12-14'],
  }), TODAY);
  /* The 9th was missed and its week is over, so the run restarts there:
   * the 11th, then the 14th in the open week. */
  assert.equal(s.currentStreak, 2);
  assert.equal(s.bestStreak, 4);
});

/* --------------------------------------------------------------- monthly -- */

test('a monthly streak counts months, and this month is still open', () => {
  const t = task({ freq: 'monthly', byMonthDay: 16, start: '2026-09-16' },
    { done: ['2026-09-16', '2026-10-16', '2026-11-16'] });
  assert.equal(streaksFor(t, TODAY).currentStreak, 3);
  t.overrides['2026-12-16'] = { done: NOW };
  assert.equal(streaksFor(t, TODAY).currentStreak, 4);
});

test('a skipped month in the middle stays neutral', () => {
  const t = task({ freq: 'monthly', byMonthDay: 16, start: '2026-08-16' }, {
    done: ['2026-08-16', '2026-11-16'],
    skipped: ['2026-09-16', '2026-10-16'],
  });
  assert.equal(streaksFor(t, TODAY).currentStreak, 2);
});

/* ------------------------------------------------------------------ best -- */

test('best streak is the longest run in the whole history, not the latest', () => {
  const s = streaksFor(daily({
    done: [...range('2026-12-01', '2026-12-08'), '2026-12-14', '2026-12-15'],
  }), TODAY);
  assert.equal(s.bestStreak, 8);
  assert.equal(s.currentStreak, 2);
});

test('best streak equals current streak when the current run is the best one', () => {
  const s = streaksFor(daily({
    done: [...range('2026-12-01', '2026-12-03'), ...range('2026-12-07', '2026-12-15')],
  }), TODAY);
  assert.equal(s.currentStreak, 9);
  assert.equal(s.bestStreak, 9);
});

test('a pending occurrence in the current period does not end the best run', () => {
  const s = streaksFor(daily({ done: range('2026-12-01', '2026-12-15') }), TODAY);
  assert.equal(s.bestStreak, 15);
});

/* ----------------------------------------------------------- the misses --- */

test('missed counts only elapsed occurrences that were neither done nor skipped', () => {
  const s = streaksFor(daily({
    done: range('2026-12-01', '2026-12-10'),
    skipped: ['2026-12-11'],
  }), TODAY);
  /* The 12th to the 15th were missed. The 16th is today and still open. */
  assert.equal(s.missedCount, 4);
});

/* -------------------------------------------------------------- the edges -- */

test('a one-off has no streak', () => {
  const t = makeTask({ title: 'Call the bank', date: '2026-12-15', done: NOW }, NOW);
  const s = streaksFor(t, TODAY);
  assert.equal(s.currentStreak, 0);
  assert.equal(s.bestStreak, 0);
});

test('a completion dated after today is not counted', () => {
  /* Only reachable from a hand-edited file, but it must not inflate a run. */
  const s = streaksFor(daily({
    done: [...range('2026-12-01', '2026-12-15'), '2026-12-20'],
  }), TODAY);
  assert.equal(s.currentStreak, 15);
  assert.equal(s.bestStreak, 15);
});

test('a finished series keeps the streak it earned', () => {
  const t = task({ freq: 'daily', start: '2026-12-01', until: '2026-12-10' },
    { done: range('2026-12-01', '2026-12-10') });
  assert.equal(streaksFor(t, TODAY).currentStreak, 10);
});

test('a long daily history does not take forever', () => {
  const t = task({ freq: 'daily', start: '2019-01-01' },
    { done: range('2026-12-01', '2026-12-15') });
  const started = Date.now();
  const s = streaksFor(t, TODAY);
  assert.equal(s.currentStreak, 15);
  assert.ok(Date.now() - started < 500, 'eight years of dailies should be fast');
});

/* ------------------------------------------------- when the best run ended */

test('the best streak knows the date it ended on', () => {
  const s = streaksFor(daily({ done: range('2026-12-01', '2026-12-08') }), TODAY);
  assert.equal(s.bestStreak, 8);
  assert.equal(s.bestStreakEnd, '2026-12-08');
});

test('the date is the end of the BEST run, not of the latest one', () => {
  const s = streaksFor(daily({
    done: [...range('2026-12-01', '2026-12-08'), '2026-12-14', '2026-12-15'],
  }), TODAY);
  assert.equal(s.bestStreak, 8);
  assert.equal(s.bestStreakEnd, '2026-12-08');
  assert.equal(s.currentStreak, 2);
});

test('a tied best reports the most recent time you did it', () => {
  /* Two runs of three. Having just matched your best reads better as "you
   * did that again" than as a date from a fortnight ago. */
  const s = streaksFor(daily({
    done: [...range('2026-12-01', '2026-12-03'), ...range('2026-12-13', '2026-12-15')],
  }), TODAY);
  assert.equal(s.bestStreak, 3);
  assert.equal(s.bestStreakEnd, '2026-12-15');
});

test('a run still going reports today or the last elapsed day, not a future date', () => {
  const s = streaksFor(daily({ done: range('2026-12-01', '2026-12-16') }), TODAY);
  assert.equal(s.bestStreak, 16);
  assert.equal(s.bestStreakEnd, TODAY);
});

test('a skipped day in the middle does not end the run early', () => {
  const s = streaksFor(daily({
    done: [...range('2026-12-01', '2026-12-13'), '2026-12-15'],
    skipped: ['2026-12-14'],
  }), TODAY);
  assert.equal(s.bestStreak, 14);
  assert.equal(s.bestStreakEnd, '2026-12-15');
});

test('no completions means no date', () => {
  assert.equal(streaksFor(daily(), TODAY).bestStreakEnd, null);
  assert.equal(streaksFor(daily({ skipped: range('2026-12-01', '2026-12-10') }), TODAY).bestStreakEnd, null);
});

test('a one-off has no best streak date', () => {
  const t = makeTask({ title: 'Call the bank', date: '2026-12-15', done: NOW }, NOW);
  assert.equal(streaksFor(t, TODAY).bestStreakEnd, null);
});

test('a weekly best reports the occurrence it ended on, not the week', () => {
  const s = streaksFor(weekly({ done: [...WEEK1, ...WEEK2] }), TODAY);
  assert.equal(s.bestStreak, 6);
  assert.equal(s.bestStreakEnd, '2026-12-11');
});
