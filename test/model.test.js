process.env.TZ = 'America/New_York';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  newId, makeTag, makeTask, makeQuote, emptyDocument, validateDocument,
  resolveOccurrence, taskStats, SEED_QUOTE, SCHEMA_VERSION,
} from '../js/model.js';

const NOW = '2026-12-16T18:42:00.000Z';

/* ---------------------------------------------------------------- ids ----- */

test('an id is its prefix and eight base-36 characters', () => {
  assert.match(newId('t'), /^t_[0-9a-z]{8}$/);
  assert.match(newId('tag'), /^tag_[0-9a-z]{8}$/);
});

test('ids do not collide', () => {
  const seen = new Set();
  for (let i = 0; i < 5000; i += 1) seen.add(newId('t'));
  assert.equal(seen.size, 5000);
});

/* ------------------------------------------------------------ factories -- */

test('a new task is a one-off in the backlog until told otherwise', () => {
  const t = makeTask({ title: 'Gym' }, NOW);
  assert.equal(t.title, 'Gym');
  assert.equal(t.date, null);
  assert.equal(t.time, null);
  assert.equal(t.rule, null);
  assert.equal(t.notes, null);
  assert.equal(t.location, null);
  assert.equal(t.lengthMin, null);
  assert.deepEqual(t.tagIds, []);
  assert.equal(t.done, null);
  assert.deepEqual(t.overrides, {});
  assert.equal(t.createdAt, NOW);
  assert.equal(t.updatedAt, NOW);
});

test('streak tracking defaults on for a daily task and off for everything else', () => {
  const rule = (freq) => ({ freq, interval: 1, start: '2026-12-01' });
  assert.equal(makeTask({ title: 'A', rule: rule('daily') }, NOW).streakEnabled, true);
  assert.equal(makeTask({ title: 'A', rule: rule('weekly') }, NOW).streakEnabled, false);
  assert.equal(makeTask({ title: 'A', rule: rule('monthly') }, NOW).streakEnabled, false);
  assert.equal(makeTask({ title: 'A' }, NOW).streakEnabled, false);
});

test('an explicit streak setting beats the default', () => {
  const rule = { freq: 'daily', interval: 1, start: '2026-12-01' };
  assert.equal(makeTask({ title: 'A', rule, streakEnabled: false }, NOW).streakEnabled, false);
});

test('a rule is filled out so no caller has to guess at a missing field', () => {
  const t = makeTask({ title: 'Gym', rule: { freq: 'weekly', byWeekday: [1] } }, NOW);
  assert.equal(t.rule.interval, 1);
  assert.equal(t.rule.until, null);
  assert.equal(t.rule.count, null);
  assert.equal(t.rule.byMonthDay, null);
  assert.deepEqual(t.rule.byWeekday, [1]);
});

test('a weekly rule always keeps at least one weekday', () => {
  const t = makeTask({ title: 'Gym', rule: { freq: 'weekly', byWeekday: [], start: '2026-12-16' } }, NOW);
  assert.deepEqual(t.rule.byWeekday, [3]); // the start date's own weekday
});

test('a tag and a quote carry what the schema says and nothing else', () => {
  const tag = makeTag({ name: 'Health', color: '#f0a04b', icon: 'heart' }, NOW);
  assert.deepEqual(Object.keys(tag).sort(), ['color', 'createdAt', 'icon', 'id', 'name']);
  const q = makeQuote({ text: 'Discipline equals freedom.' });
  assert.equal(q.author, null);
});

/* --------------------------------------------------------- the first run -- */

test('a fresh document seeds one grey General tag and one quotation', () => {
  const doc = emptyDocument(NOW);
  assert.equal(doc.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(doc.tasks, []);
  assert.equal(doc.tags.length, 1);
  assert.equal(doc.tags[0].name, 'General');
  assert.equal(doc.tags[0].color, '#8a8a8a');
  assert.equal(doc.quotes.length, 1);
  assert.equal(doc.quotes[0].text, SEED_QUOTE.text);
  assert.equal(doc.quotes[0].author, 'Marcus Aurelius');
});

test('the fixed settings are the fixed settings', () => {
  const { settings } = emptyDocument(NOW);
  assert.equal(settings.weekStart, 1);
  assert.equal(settings.timeFormat, '24h');
  assert.equal(settings.defaultCalendarView, 'day');
  assert.equal(settings.sound, true);
  assert.equal(settings.reduceMotion, false);
});

/* ------------------------------------------------------------ validation -- */

const docWith = (over) => Object.assign(emptyDocument(NOW), over);

test('a valid document validates', () => {
  assert.equal(validateDocument(emptyDocument(NOW)).ok, true);
});

test('a document from a newer schema is refused rather than half-read', () => {
  const r = validateDocument(docWith({ schemaVersion: SCHEMA_VERSION + 1 }));
  assert.equal(r.ok, false);
  assert.match(r.error, /newer version/i);
});

test('duplicate ids within a collection are refused', () => {
  const t = makeTask({ title: 'A' }, NOW);
  const r = validateDocument(docWith({ tasks: [t, { ...t }] }));
  assert.equal(r.ok, false);
  assert.match(r.error, /duplicate/i);
});

test('a tagId that resolves to nothing is refused, it would sever a link', () => {
  const r = validateDocument(docWith({
    tasks: [makeTask({ title: 'A', tagIds: ['tag_nope1234'] }, NOW)],
  }));
  assert.equal(r.ok, false);
  assert.match(r.error, /tag/i);
});

test('a tagId that resolves to a tag in the same file is accepted', () => {
  const doc = emptyDocument(NOW);
  doc.tasks = [makeTask({ title: 'A', tagIds: [doc.tags[0].id] }, NOW)];
  assert.equal(validateDocument(doc).ok, true);
});

test('an override key that is not a real date is refused', () => {
  for (const key of ['2026-13-01', '2026-02-31', 'tomorrow', '2026-2-1']) {
    const t = makeTask({ title: 'A' }, NOW);
    t.overrides = { [key]: { skipped: true } };
    const r = validateDocument(docWith({ tasks: [t] }));
    assert.equal(r.ok, false, key + ' should be refused');
    assert.match(r.error, /date/i);
  }
});

test('a missing collection is refused, not silently defaulted', () => {
  const doc = emptyDocument(NOW);
  delete doc.tasks;
  assert.equal(validateDocument(doc).ok, false);
});

/* ------------------------------------------------- resolving occurrences -- */

const SERIES = {
  ...makeTask({
    title: 'Gym', lengthMin: 45, time: '18:30', tagIds: [],
    rule: { freq: 'daily', interval: 1, start: '2026-12-01' },
  }, NOW),
  overrides: {
    '2026-12-15': { done: '2026-12-15T19:14:02.000Z' },
    '2026-12-17': { movedDate: '2026-12-18', movedTime: '07:00' },
    '2026-12-19': { skipped: true },
    '2026-12-22': { title: 'Gym, deload week', lengthMin: 25 },
  },
};

test('an untouched occurrence resolves to the task itself', () => {
  const o = resolveOccurrence(SERIES, '2026-12-16');
  assert.equal(o.anchorDate, '2026-12-16');
  assert.equal(o.date, '2026-12-16');
  assert.equal(o.time, '18:30');
  assert.equal(o.title, 'Gym');
  assert.equal(o.lengthMin, 45);
  assert.equal(o.done, null);
  assert.equal(o.skipped, false);
  assert.equal(o.moved, false);
});

test('a per-occurrence edit wins for that occurrence only', () => {
  assert.equal(resolveOccurrence(SERIES, '2026-12-22').title, 'Gym, deload week');
  assert.equal(resolveOccurrence(SERIES, '2026-12-22').lengthMin, 25);
  assert.equal(resolveOccurrence(SERIES, '2026-12-23').lengthMin, 45);
});

test('a moved occurrence keeps its anchor and reports the new date', () => {
  const o = resolveOccurrence(SERIES, '2026-12-17');
  assert.equal(o.anchorDate, '2026-12-17');
  assert.equal(o.date, '2026-12-18');
  assert.equal(o.time, '07:00');
  assert.equal(o.moved, true);
});

test('a skipped occurrence says so', () => {
  assert.equal(resolveOccurrence(SERIES, '2026-12-19').skipped, true);
});

/* ------------------------------------------------------------ time spent -- */

test('time spent sums each completed occurrence at its own length', () => {
  const t = {
    ...SERIES,
    overrides: {
      '2026-12-14': { done: '2026-12-14T19:00:00.000Z' },
      '2026-12-15': { done: '2026-12-15T19:00:00.000Z' },
      '2026-12-22': { done: '2026-12-22T19:00:00.000Z', lengthMin: 25 },
      '2026-12-19': { skipped: true },
    },
  };
  /* 45 + 45 + 25, not 45 x 3. This is change-1. */
  assert.equal(taskStats(t).timeSpentMin, 115);
  assert.equal(taskStats(t).completedCount, 3);
});

test('a task with no length anywhere reports null, not zero', () => {
  const t = {
    ...SERIES, lengthMin: null,
    overrides: { '2026-12-14': { done: '2026-12-14T19:00:00.000Z' } },
  };
  assert.equal(taskStats(t).timeSpentMin, null);
});

test('an occurrence with no length contributes nothing but does not void the sum', () => {
  const t = {
    ...SERIES,
    overrides: {
      '2026-12-14': { done: '2026-12-14T19:00:00.000Z' },
      '2026-12-15': { done: '2026-12-15T19:00:00.000Z', lengthMin: null },
    },
  };
  assert.equal(taskStats(t).timeSpentMin, 45);
});

test('a completed one-off reports itself', () => {
  const t = makeTask({ title: 'Call the bank', lengthMin: 30, date: '2026-12-15' }, NOW);
  t.done = '2026-12-15T10:00:00.000Z';
  const s = taskStats(t);
  assert.equal(s.completedCount, 1);
  assert.equal(s.timeSpentMin, 30);
  assert.equal(s.lastCompleted, '2026-12-15T10:00:00.000Z');
});

test('last completed is the latest completion, whatever order the keys are in', () => {
  const t = {
    ...SERIES,
    overrides: {
      '2026-12-22': { done: '2026-12-22T19:00:00.000Z' },
      '2026-12-14': { done: '2026-12-14T19:00:00.000Z' },
      '2026-12-18': { done: '2026-12-18T19:00:00.000Z' },
    },
  };
  assert.equal(taskStats(t).lastCompleted, '2026-12-22T19:00:00.000Z');
});

test('an untouched task has no completions and no last completed', () => {
  const s = taskStats(makeTask({ title: 'A' }, NOW));
  assert.equal(s.completedCount, 0);
  assert.equal(s.lastCompleted, null);
  assert.equal(s.timeSpentMin, null);
});
