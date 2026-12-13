/* The engine the whole app rests on. Expansion is where the real bugs live:
 * a rule that fires on a date nobody asked for, a moved occurrence that
 * vanishes, a streak counted against the wrong day. Every case below is one
 * I expect to get wrong at least once. */
process.env.TZ = 'America/New_York';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { makeTask } from '../js/model.js';
import { occurrences, expand, isAnchor } from '../js/recurrence.js';

const NOW = '2026-12-16T18:42:00.000Z';
const TODAY = '2026-12-16';

/* A recurring task, built through the factory so rules are filled out the
 * same way the editor fills them. */
const series = (rule, fields = {}) =>
  makeTask({ title: 'Gym', time: '18:30', lengthMin: 45, rule, ...fields }, NOW);

/** The resolved dates an expansion produced, in order. */
const dates = (task, from, to, today = TODAY) =>
  occurrences(task, from, to, today).map((o) => o.date);

/* ----------------------------------------------------------------- daily -- */

test('a daily rule fills the window', () => {
  const t = series({ freq: 'daily', start: '2026-12-14' });
  assert.deepEqual(dates(t, '2026-12-14', '2026-12-17'),
    ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']);
});

test('every third day means every third day from the start, not from the window', () => {
  const t = series({ freq: 'daily', interval: 3, start: '2026-12-01' });
  assert.deepEqual(dates(t, '2026-12-05', '2026-12-20'),
    ['2026-12-07', '2026-12-10', '2026-12-13', '2026-12-16', '2026-12-19']);
});

test('nothing is generated before the start date', () => {
  const t = series({ freq: 'daily', start: '2026-12-16' });
  assert.deepEqual(dates(t, '2026-12-01', '2026-12-17'), ['2026-12-16', '2026-12-17']);
});

test('until is inclusive', () => {
  const t = series({ freq: 'daily', start: '2026-12-14', until: '2026-12-16' });
  assert.deepEqual(dates(t, '2026-12-01', '2026-12-31'),
    ['2026-12-14', '2026-12-15', '2026-12-16']);
});

test('count stops the series after that many occurrences', () => {
  const t = series({ freq: 'daily', interval: 2, start: '2026-12-14', count: 3 });
  assert.deepEqual(dates(t, '2026-12-01', '2027-01-31'),
    ['2026-12-14', '2026-12-16', '2026-12-18']);
});

test('a window entirely after a finished series is empty', () => {
  const t = series({ freq: 'daily', start: '2026-12-14', until: '2026-12-16' });
  assert.deepEqual(dates(t, '2027-01-01', '2027-01-31'), []);
});

/* ---------------------------------------------------------------- weekly -- */

test('a weekly rule fires on each selected weekday', () => {
  const t = series({ freq: 'weekly', byWeekday: [1, 3, 5], start: '2026-12-14' });
  assert.deepEqual(dates(t, '2026-12-14', '2026-12-20'),
    ['2026-12-14', '2026-12-16', '2026-12-18']);
});

test('weekly counts occurrences across weeks in order', () => {
  const t = series({ freq: 'weekly', byWeekday: [1, 3, 5], start: '2026-12-14' });
  assert.deepEqual(dates(t, '2026-12-14', '2026-12-25'),
    ['2026-12-14', '2026-12-16', '2026-12-18',
     '2026-12-21', '2026-12-23', '2026-12-25']);
});

test('every other week is aligned to the start date week, not to the calendar', () => {
  const t = series({ freq: 'weekly', interval: 2, byWeekday: [1], start: '2026-12-14' });
  assert.deepEqual(dates(t, '2026-12-14', '2027-01-12'),
    ['2026-12-14', '2026-12-28', '2027-01-11']);
  /* The off week really is empty. */
  assert.deepEqual(dates(t, '2026-12-21', '2026-12-27'), []);
});

test('a matching weekday before the start date is not an occurrence', () => {
  /* Start on Wednesday; the Monday of that same week must not fire. */
  const t = series({ freq: 'weekly', byWeekday: [1, 3], start: '2026-12-16' });
  assert.deepEqual(dates(t, '2026-12-14', '2026-12-23'),
    ['2026-12-16', '2026-12-21', '2026-12-23']);
});

test('a weekly rule with no weekdays falls back to the start weekday rather than dying', () => {
  const t = series({ freq: 'weekly', byWeekday: [], start: '2026-12-16' });
  assert.deepEqual(dates(t, '2026-12-14', '2026-12-23'), ['2026-12-16', '2026-12-23']);
});

/* ------------------------------------------------------- monthly by date -- */

test('monthly on the 16th', () => {
  const t = series({ freq: 'monthly', byMonthDay: 16, start: '2026-12-16' });
  assert.deepEqual(dates(t, '2026-12-01', '2027-03-31'),
    ['2026-12-16', '2027-01-16', '2027-02-16', '2027-03-16']);
});

test('monthly takes its day from the start date when none is given', () => {
  const t = series({ freq: 'monthly', start: '2026-12-09' });
  assert.deepEqual(dates(t, '2026-12-01', '2027-02-28'),
    ['2026-12-09', '2027-01-09', '2027-02-09']);
});

test('monthly on the 31st SKIPS short months rather than clamping', () => {
  /* The iCal convention, and SPEC 4.2: a rule must never fire on a date the
   * user did not ask for. The 28th of February is not the 31st. */
  const t = series({ freq: 'monthly', byMonthDay: 31, start: '2027-01-31' });
  assert.deepEqual(dates(t, '2027-01-01', '2027-07-31'),
    ['2027-01-31', '2027-03-31', '2027-05-31', '2027-07-31']);
});

test('monthly on the 30th skips only February', () => {
  const t = series({ freq: 'monthly', byMonthDay: 30, start: '2027-01-30' });
  assert.deepEqual(dates(t, '2027-01-01', '2027-04-30'),
    ['2027-01-30', '2027-03-30', '2027-04-30']);
});

test('byMonthDay -1 is the real last day of each month', () => {
  const t = series({ freq: 'monthly', byMonthDay: -1, start: '2027-01-31' });
  assert.deepEqual(dates(t, '2027-01-01', '2027-04-30'),
    ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
});

test('byMonthDay -1 finds the 29th in a leap February', () => {
  const t = series({ freq: 'monthly', byMonthDay: -1, start: '2028-02-01' });
  assert.deepEqual(dates(t, '2028-02-01', '2028-02-29'), ['2028-02-29']);
});

test('every other month is aligned to the start month', () => {
  const t = series({ freq: 'monthly', interval: 2, byMonthDay: 5, start: '2026-12-05' });
  assert.deepEqual(dates(t, '2026-12-01', '2027-07-01'),
    ['2026-12-05', '2027-02-05', '2027-04-05', '2027-06-05']);
});

/* --------------------------------------------- monthly by weekday position */

test('the third Wednesday of each month (change-13)', () => {
  const t = series({ freq: 'monthly', byWeekday: [3], byWeekdayPos: 3, start: '2026-12-16' });
  assert.deepEqual(dates(t, '2026-12-01', '2027-02-28'),
    ['2026-12-16', '2027-01-20', '2027-02-17']);
});

test('the first Monday of each month', () => {
  const t = series({ freq: 'monthly', byWeekday: [1], byWeekdayPos: 1, start: '2026-12-01' });
  assert.deepEqual(dates(t, '2026-12-01', '2027-02-28'),
    ['2026-12-07', '2027-01-04', '2027-02-01']);
});

test('the last Monday of each month', () => {
  const t = series({ freq: 'monthly', byWeekday: [1], byWeekdayPos: -1, start: '2026-12-01' });
  assert.deepEqual(dates(t, '2026-12-01', '2027-02-28'),
    ['2026-12-28', '2027-01-25', '2027-02-22']);
});

test('a fifth weekday skips the months that have only four', () => {
  /* December 2026 has four Fridays; January 2027 has five. */
  const t = series({ freq: 'monthly', byWeekday: [5], byWeekdayPos: 5, start: '2026-12-01' });
  assert.deepEqual(dates(t, '2026-12-01', '2027-02-28'), ['2027-01-29']);
});

test('a weekday position beats byMonthDay when both are present', () => {
  const t = series({
    freq: 'monthly', byWeekday: [3], byWeekdayPos: 3, byMonthDay: 1, start: '2026-12-01',
  });
  assert.deepEqual(dates(t, '2026-12-01', '2026-12-31'), ['2026-12-16']);
});

/* ---------------------------------------------------------------- yearly -- */

test('yearly keeps the month and day of the start date', () => {
  const t = series({ freq: 'yearly', start: '2026-12-16' });
  assert.deepEqual(dates(t, '2026-01-01', '2029-12-31'),
    ['2026-12-16', '2027-12-16', '2028-12-16', '2029-12-16']);
});

test('yearly on 29 February fires only in leap years', () => {
  const t = series({ freq: 'yearly', start: '2028-02-29' });
  assert.deepEqual(dates(t, '2028-01-01', '2033-12-31'),
    ['2028-02-29', '2032-02-29']);
});

test('every other year is aligned to the start year', () => {
  const t = series({ freq: 'yearly', interval: 2, start: '2027-03-01' });
  assert.deepEqual(dates(t, '2026-01-01', '2032-12-31'),
    ['2027-03-01', '2029-03-01', '2031-03-01']);
});

/* ------------------------------------------------------------- overrides -- */

test('a moved occurrence appears on its new date', () => {
  const t = series({ freq: 'daily', start: '2026-12-14' });
  t.overrides = { '2026-12-16': { movedDate: '2026-12-18', movedTime: '07:00' } };
  const got = occurrences(t, '2026-12-14', '2026-12-18', TODAY);
  /* Five, not four: the 18th has its own occurrence AND the one moved onto
   * it. Moving Tuesday's session onto a Wednesday that already has one gives
   * you two that day, and pretending otherwise would hide one. */
  assert.deepEqual(got.map((o) => o.date),
    ['2026-12-14', '2026-12-15', '2026-12-17', '2026-12-18', '2026-12-18']);
  const moved = got.find((o) => o.anchorDate === '2026-12-16');
  assert.equal(moved.date, '2026-12-18');
  assert.equal(moved.time, '07:00');
});

test('an occurrence moved INTO the window from outside it is still found', () => {
  /* The easy bug: generate anchors for the window, then filter. The anchor
   * is in November and the window is December. */
  const t = series({ freq: 'monthly', byMonthDay: 20, start: '2026-11-20' });
  t.overrides = { '2026-11-20': { movedDate: '2026-12-02' } };
  assert.deepEqual(dates(t, '2026-12-01', '2026-12-31'),
    ['2026-12-02', '2026-12-20']);
});

test('an occurrence moved OUT of the window is not shown in it', () => {
  const t = series({ freq: 'daily', start: '2026-12-15' });
  t.overrides = { '2026-12-16': { movedDate: '2027-01-04' } };
  assert.deepEqual(dates(t, '2026-12-15', '2026-12-17'),
    ['2026-12-15', '2026-12-17']);
});

test('an override is keyed by the ORIGINAL date, so moving twice still resolves', () => {
  const t = series({ freq: 'daily', start: '2026-12-15' });
  /* Moved to the 18th, then moved again to the 20th. The key never changes. */
  t.overrides = { '2026-12-16': { movedDate: '2026-12-20' } };
  const got = occurrences(t, '2026-12-15', '2026-12-21', TODAY);
  assert.equal(got.filter((o) => o.anchorDate === '2026-12-16').length, 1);
  assert.equal(got.find((o) => o.anchorDate === '2026-12-16').date, '2026-12-20');
  /* And the 20th's own occurrence is still there in its own right. */
  assert.equal(got.filter((o) => o.date === '2026-12-20').length, 2);
});

test('a stale override key that is not on the rule is ignored', () => {
  const t = series({ freq: 'weekly', byWeekday: [1], start: '2026-12-14' });
  t.overrides = { '2026-12-17': { movedDate: '2026-12-18' } }; // a Thursday
  assert.deepEqual(dates(t, '2026-12-14', '2026-12-20'), ['2026-12-14']);
});

test('a skipped occurrence is emitted, flagged, so the day view can show it', () => {
  const t = series({ freq: 'daily', start: '2026-12-15' });
  t.overrides = { '2026-12-16': { skipped: true } };
  const got = occurrences(t, '2026-12-15', '2026-12-16', TODAY);
  assert.equal(got.length, 2);
  assert.equal(got[1].skipped, true);
});

test('a per-occurrence edit rides along on the occurrence', () => {
  const t = series({ freq: 'daily', start: '2026-12-15' });
  t.overrides = { '2026-12-16': { title: 'Gym, deload', lengthMin: 25 } };
  const got = occurrences(t, '2026-12-16', '2026-12-16', TODAY)[0];
  assert.equal(got.title, 'Gym, deload');
  assert.equal(got.lengthMin, 25);
});

test('a completion rides along too', () => {
  const t = series({ freq: 'daily', start: '2026-12-15' });
  t.overrides = { '2026-12-15': { done: '2026-12-15T19:00:00.000Z' } };
  assert.equal(occurrences(t, '2026-12-15', '2026-12-15', TODAY)[0].done,
    '2026-12-15T19:00:00.000Z');
});

/* --------------------------------------------------------------- one-offs -- */

test('a one-off appears on its date and nowhere else', () => {
  const t = makeTask({ title: 'Call the bank', date: '2026-12-16', time: '10:00' }, NOW);
  assert.deepEqual(dates(t, '2026-12-14', '2026-12-18'), ['2026-12-16']);
  assert.deepEqual(dates(t, '2026-12-17', '2026-12-18'), []);
});

test('an undated task is in the backlog, not on any day', () => {
  const t = makeTask({ title: 'Book the dentist' }, NOW);
  assert.deepEqual(dates(t, '2020-01-01', '2030-12-31'), []);
});

test('a past incomplete one-off is overdue', () => {
  const t = makeTask({ title: 'Call the bank', date: '2026-12-14' }, NOW);
  assert.equal(occurrences(t, '2026-12-14', '2026-12-14', TODAY)[0].isOverdue, true);
});

test('a one-off is not overdue once it is done, or on the day itself', () => {
  const done = makeTask({ title: 'A', date: '2026-12-14', done: NOW }, NOW);
  assert.equal(occurrences(done, '2026-12-14', '2026-12-14', TODAY)[0].isOverdue, false);

  const today = makeTask({ title: 'B', date: TODAY }, NOW);
  assert.equal(occurrences(today, TODAY, TODAY, TODAY)[0].isOverdue, false);
});

test('a recurring occurrence is never overdue, however long ago it was missed', () => {
  /* SPEC 4.3: a missed one is simply missed. Nothing accumulates. */
  const t = series({ freq: 'daily', start: '2026-11-01' });
  const got = occurrences(t, '2026-11-01', '2026-11-30', TODAY);
  assert.equal(got.length, 30);
  assert.equal(got.some((o) => o.isOverdue), false);
});

/* ----------------------------------------------------------------- order -- */

test('occurrences come back by date, then by time, with untimed last', () => {
  const a = makeTask({ title: 'Late', date: '2026-12-16', time: '18:30' }, NOW);
  const b = makeTask({ title: 'Early', date: '2026-12-16', time: '07:00' }, NOW);
  const c = makeTask({ title: 'Untimed', date: '2026-12-16' }, NOW);
  const d = makeTask({ title: 'Tomorrow', date: '2026-12-17', time: '09:00' }, NOW);

  const got = expand([c, d, a, b], '2026-12-16', '2026-12-17', TODAY);
  assert.deepEqual(got.map((o) => o.title),
    ['Early', 'Late', 'Untimed', 'Tomorrow']);
});

test('expand covers every task and respects the window', () => {
  const t1 = series({ freq: 'daily', start: '2026-12-15' });
  const t2 = makeTask({ title: 'One off', date: '2026-12-16' }, NOW);
  assert.equal(expand([t1, t2], '2026-12-15', '2026-12-16', TODAY).length, 3);
});

/* ------------------------------------------------------------- the bounds -- */

test('the window is inclusive at both ends', () => {
  const t = series({ freq: 'daily', start: '2026-01-01' });
  assert.deepEqual(dates(t, '2026-12-16', '2026-12-16'), ['2026-12-16']);
});

test('a backwards window yields nothing instead of hanging', () => {
  const t = series({ freq: 'daily', start: '2026-01-01' });
  assert.deepEqual(dates(t, '2026-12-17', '2026-12-16'), []);
});

test('a nonsense interval cannot hang the expansion', () => {
  for (const interval of [0, -1, null, NaN]) {
    const t = series({ freq: 'daily', interval, start: '2026-12-15' });
    assert.deepEqual(dates(t, '2026-12-15', '2026-12-17'),
      ['2026-12-15', '2026-12-16', '2026-12-17'], `interval ${interval}`);
  }
});

test('a rule with no start date yields nothing rather than throwing', () => {
  const t = series({ freq: 'daily', start: null });
  assert.deepEqual(dates(t, '2026-12-15', '2026-12-17'), []);
});

/* ----------------------------------------------------------- isAnchor ----- */

test('isAnchor answers membership without expanding the window', () => {
  const t = series({ freq: 'weekly', byWeekday: [1, 3], start: '2026-12-14' });
  assert.equal(isAnchor(t, '2026-12-16'), true);
  assert.equal(isAnchor(t, '2026-12-17'), false);
  assert.equal(isAnchor(t, '2026-12-07'), false); // before the start
});
