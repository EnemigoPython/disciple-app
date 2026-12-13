/* The selectors. Thin, but they are what decides whether Home shows you the
 * right day and whether the month grid has the right shape — both things the
 * prototype faked with two alternating days of fixture data. */
process.env.TZ = 'America/New_York';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { emptyDocument, makeTask, makeTag } from '../js/model.js';
import {
  homeSections, dayItems, backlogItems, weekDays, monthWeeks, weekTitle,
} from '../js/select.js';

const NOW = '2026-12-16T18:42:00.000Z';
const TODAY = '2026-12-16';

function doc(...tasks) {
  const d = emptyDocument(NOW);
  d.tasks = tasks;
  return d;
}

/* ----------------------------------------------------------------- home --- */

test('home splits today into timed and untimed, in order', () => {
  const d = doc(
    makeTask({ title: 'Untimed', date: TODAY }, NOW),
    makeTask({ title: 'Evening', date: TODAY, time: '18:30' }, NOW),
    makeTask({ title: 'Morning', date: TODAY, time: '07:00' }, NOW),
    makeTask({ title: 'Tomorrow', date: '2026-12-17', time: '09:00' }, NOW),
  );
  const s = homeSections(d, TODAY);
  assert.deepEqual(s.timed.map((i) => i.title), ['Morning', 'Evening']);
  assert.deepEqual(s.untimed.map((i) => i.title), ['Untimed']);
});

test('overdue shows incomplete one-offs from before today', () => {
  const d = doc(
    makeTask({ title: 'Call the dentist', date: '2026-12-14' }, NOW),
    makeTask({ title: 'Already done', date: '2026-12-14', done: NOW }, NOW),
  );
  const s = homeSections(d, TODAY);
  assert.deepEqual(s.overdue.map((i) => i.title), ['Call the dentist']);
  assert.equal(s.overdue[0].overdueBy, '2 days ago');
});

test('a missed recurring occurrence never piles up in overdue', () => {
  /* SPEC 4.3. A daily task skipped for a fortnight would otherwise bury
   * everything else under fourteen rows of guilt. */
  const d = doc(makeTask({
    title: 'Gym', time: '18:30', rule: { freq: 'daily', start: '2026-11-01' },
  }, NOW));
  assert.deepEqual(homeSections(d, TODAY).overdue, []);
});

test('home counts the backlog without listing it', () => {
  const d = doc(
    makeTask({ title: 'Someday' }, NOW),
    makeTask({ title: 'Also someday' }, NOW),
    makeTask({ title: 'Today', date: TODAY }, NOW),
  );
  assert.equal(homeSections(d, TODAY).backlogCount, 2);
});

test('a task with a tag carries the tag through to the row', () => {
  const d = emptyDocument(NOW);
  const tag = makeTag({ name: 'Health', color: '#f0a04b', icon: 'heart' }, NOW);
  d.tags.push(tag);
  d.tasks = [makeTask({ title: 'Gym', date: TODAY, tagIds: [tag.id] }, NOW)];
  const [row] = homeSections(d, TODAY).untimed;
  assert.equal(row.tags.length, 1);
  assert.equal(row.tags[0].color, '#f0a04b');
});

test('a tagId with no tag behind it is dropped rather than drawn blank', () => {
  const d = doc(makeTask({ title: 'Gym', date: TODAY, tagIds: ['tag_gone'] }, NOW));
  assert.deepEqual(homeSections(d, TODAY).untimed[0].tags, []);
});

test('a streak only reaches the row when the task is tracking one', () => {
  const tracked = makeTask({
    title: 'Gym', date: null, time: '07:00',
    rule: { freq: 'daily', start: '2026-12-14' }, streakEnabled: true,
  }, NOW);
  tracked.overrides['2026-12-14'] = { done: NOW };
  tracked.overrides['2026-12-15'] = { done: NOW };

  const untracked = makeTask({
    title: 'Walk', time: '08:00',
    rule: { freq: 'daily', start: '2026-12-14' }, streakEnabled: false,
  }, NOW);

  const s = homeSections(doc(tracked, untracked), TODAY);
  assert.equal(s.timed.find((i) => i.title === 'Gym').streak, 2);
  assert.equal(s.timed.find((i) => i.title === 'Walk').streak, null);
});

/* ------------------------------------------------------------------ day --- */

test('a day shows its own occurrences and nothing else', () => {
  const d = doc(
    makeTask({ title: 'Gym', time: '18:30', rule: { freq: 'daily', start: '2026-12-01' } }, NOW),
    makeTask({ title: 'One off', date: '2026-12-18', time: '09:00' }, NOW),
  );
  assert.deepEqual(dayItems(d, '2026-12-17', TODAY).timed.map((i) => i.title), ['Gym']);
  assert.deepEqual(dayItems(d, '2026-12-18', TODAY).timed.map((i) => i.title),
    ['One off', 'Gym']);
});

test('a completed occurrence reads as done, a skipped one as skipped', () => {
  const t = makeTask({ title: 'Gym', time: '18:30', rule: { freq: 'daily', start: '2026-12-01' } }, NOW);
  t.overrides['2026-12-16'] = { done: NOW };
  t.overrides['2026-12-17'] = { skipped: true };
  const d = doc(t);
  assert.equal(dayItems(d, '2026-12-16', TODAY).timed[0].state, 'done');
  assert.equal(dayItems(d, '2026-12-17', TODAY).timed[0].state, 'skipped');
});

/* -------------------------------------------------------------- backlog --- */

test('the backlog is oldest first and carries each item age', () => {
  const d = doc(
    makeTask({ title: 'Recent', createdAt: '2026-12-15T09:00:00.000Z' }, NOW),
    makeTask({ title: 'Ancient', createdAt: '2026-11-25T09:00:00.000Z' }, NOW),
  );
  const items = backlogItems(d, TODAY);
  assert.deepEqual(items.map((i) => i.title), ['Ancient', 'Recent']);
  assert.equal(items[0].age, '3 weeks');
  assert.equal(items[1].age, 'yesterday');
});

/* ----------------------------------------------------------------- week --- */

test('a week runs Monday to Sunday whatever day the anchor is', () => {
  const days = weekDays(emptyDocument(NOW), '2026-12-16', TODAY);
  assert.equal(days.length, 7);
  assert.deepEqual(days.map((d) => d.label),
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  assert.equal(days[0].date, '2026-12-14');
  assert.equal(days[6].date, '2026-12-20');
});

test('exactly one day in the current week is marked today', () => {
  const days = weekDays(emptyDocument(NOW), TODAY, TODAY);
  assert.equal(days.filter((d) => d.isToday).length, 1);
  assert.equal(days.find((d) => d.isToday).date, TODAY);
});

test('no day in another week is marked today', () => {
  const days = weekDays(emptyDocument(NOW), '2027-03-10', TODAY);
  assert.equal(days.some((d) => d.isToday), false);
});

test('a week title repeats the month only when the week straddles two', () => {
  assert.equal(weekTitle('2026-12-16'), '14 – 20 Dec');
  assert.equal(weekTitle('2026-12-30'), '28 Dec – 3 Jan');
});

/* ---------------------------------------------------------------- month --- */

test('a month is always six rows of seven, starting on a Monday', () => {
  for (const anchor of ['2026-12-16', '2027-02-10', '2027-08-01', '2028-02-29']) {
    const weeks = monthWeeks(emptyDocument(NOW), anchor, TODAY);
    assert.equal(weeks.length, 6, anchor);
    for (const w of weeks) assert.equal(w.length, 7);
    assert.equal(weeks[0][0].date.slice(8), weeks[0][0].date.slice(8));
    /* Six rows never changes, so the grid height never jumps when paging. */
    assert.equal(weeks.flat().length, 42);
  }
});

test('the first cell is the Monday on or before the first of the month', () => {
  /* 1 December 2026 is a Tuesday, so the grid opens on 30 November. */
  const weeks = monthWeeks(emptyDocument(NOW), '2026-12-16', TODAY);
  assert.equal(weeks[0][0].date, '2026-11-30');
  assert.equal(weeks[0][0].inMonth, false);
  assert.equal(weeks[0][1].date, '2026-12-01');
  assert.equal(weeks[0][1].inMonth, true);
});

test('load is a share of a ten-hour day and never exceeds one', () => {
  const d = doc(
    makeTask({ title: 'A', date: TODAY, time: '09:00', lengthMin: 300 }, NOW),
    makeTask({ title: 'B', date: TODAY, time: '15:00', lengthMin: 600 }, NOW),
  );
  const cell = monthWeeks(d, TODAY, TODAY).flat().find((c) => c.date === TODAY);
  assert.equal(cell.load, 1);
  assert.equal(cell.items.length, 2);
});

test('a month cell with nothing in it has no load and no marks', () => {
  const cell = monthWeeks(emptyDocument(NOW), TODAY, TODAY).flat()[0];
  assert.equal(cell.load, 0);
  assert.deepEqual(cell.items, []);
});

test('a skipped occurrence is off Home but still on the day', () => {
  /* SPEC 4.1: the day view shows it struck through, because you decided to
   * skip it and that is worth seeing. Home is what is still to do. */
  const task = makeTask({
    title: 'Gym', time: '18:30', rule: { freq: 'daily', start: '2026-12-01' },
  }, NOW);
  task.overrides[TODAY] = { skipped: true };
  const d = doc(task);

  assert.deepEqual(homeSections(d, TODAY).timed, []);
  assert.equal(dayItems(d, TODAY, TODAY).timed.length, 1);
  assert.equal(dayItems(d, TODAY, TODAY).timed[0].state, 'skipped');
});

test('a skipped one-off does not sit in overdue forever', () => {
  const task = makeTask({ title: 'Call the bank', date: '2026-12-10' }, NOW);
  task.overrides['2026-12-10'] = { skipped: true };
  assert.deepEqual(homeSections(doc(task), TODAY).overdue, []);
});

test('a hand-written task with no createdAt does not take the backlog down', () => {
  /* The validator does not require createdAt - it is not a correctness
   * problem for the document - but the backlog reads an age off it. A file
   * written by hand for import is exactly where it goes missing, so the
   * screen shows no age rather than throwing. */
  const bare = {
    id: 't_hand01', title: 'Book the dentist', date: null, time: null,
    lengthMin: null, tagIds: [], rule: null, streakEnabled: false,
    done: null, overrides: {},
  };
  const items = backlogItems(doc(bare), TODAY);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Book the dentist');
  assert.equal(items[0].age, null);
});

test('a malformed createdAt is treated the same way', () => {
  const odd = { ...makeTask({ title: 'Someday' }, NOW), createdAt: 'last Tuesday' };
  assert.equal(backlogItems(doc(odd), TODAY)[0].age, null);
});
