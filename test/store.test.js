/* The store. Everything else can be wrong and recoverable; this is the
 * module where a mistake loses data that was never written down anywhere
 * else. The tests lean hard on the invariants and on what happens to a file
 * that cannot be read. */
process.env.TZ = 'America/New_York';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createStore, STORAGE_KEY, BACKUP_KEY } from '../js/store.js';
import { makeTask, makeTag, SCHEMA_VERSION } from '../js/model.js';

const NOW = '2026-12-16T18:42:00.000Z';

/** A localStorage stand-in, plus a scheduler that never fires on its own so
 *  a test can prove a write was deferred. */
function harness(seed = null) {
  const map = new Map();
  if (seed != null) map.set(STORAGE_KEY, typeof seed === 'string' ? seed : JSON.stringify(seed));

  let pending = null;
  const storage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
  const store = createStore({
    storage,
    now: () => NOW,
    schedule: (fn) => { pending = fn; },
  });
  return { store, map, fire: () => { const f = pending; pending = null; f?.(); } };
}

const parse = (map) => JSON.parse(map.get(STORAGE_KEY));

/* ------------------------------------------------------------- first run -- */

test('an empty storage gives a seeded document', () => {
  const { store } = harness();
  assert.equal(store.load().ok, true);
  assert.equal(store.doc.schemaVersion, SCHEMA_VERSION);
  assert.equal(store.doc.tags.length, 1);
  assert.equal(store.doc.tags[0].name, 'General');
  assert.equal(store.doc.quotes.length, 1);
  assert.deepEqual(store.doc.tasks, []);
});

test('the seed is written out, so the next launch reads it rather than reseeding', () => {
  const { store, map } = harness();
  store.load();
  store.flush();
  assert.equal(parse(map).tags[0].name, 'General');
});

/* ------------------------------------------------------- round-tripping -- */

test('what goes in comes back out', () => {
  const a = harness();
  a.store.load();
  a.store.addTask(makeTask({ title: 'Gym', date: '2026-12-16', time: '18:30', lengthMin: 45 }, NOW));
  a.store.flush();

  const b = harness(a.map.get(STORAGE_KEY));
  assert.equal(b.store.load().ok, true);
  assert.equal(b.store.doc.tasks.length, 1);
  assert.equal(b.store.doc.tasks[0].title, 'Gym');
  assert.equal(b.store.doc.tasks[0].lengthMin, 45);
});

test('the export is the document, not a reshaped copy of it', () => {
  /* SPEC 3.1: this shape IS the export format. If the two ever diverge, an
   * export stops being a backup. */
  const { store } = harness();
  store.load();
  store.addTask(makeTask({ title: 'Gym' }, NOW));
  assert.deepEqual(JSON.parse(store.exportJSON()), store.doc);
});

test('ids survive a round trip untouched', () => {
  const a = harness();
  a.store.load();
  const tag = a.store.doc.tags[0];
  a.store.addTask(makeTask({ title: 'Gym', tagIds: [tag.id] }, NOW));
  const taskId = a.store.doc.tasks[0].id;
  a.store.flush();

  const b = harness(a.map.get(STORAGE_KEY));
  b.store.load();
  assert.equal(b.store.doc.tasks[0].id, taskId);
  assert.deepEqual(b.store.doc.tasks[0].tagIds, [tag.id]);
});

/* ------------------------------------------------------------- bad files -- */

test('unreadable storage is kept as a backup rather than thrown away', () => {
  const { store, map } = harness('{not json at all');
  const r = store.load();
  assert.equal(r.ok, false);
  /* The app still has to start. */
  assert.equal(store.doc.quotes.length, 1);
  /* But the bytes that could not be read are still there. */
  assert.equal(map.get(BACKUP_KEY), '{not json at all');
});

test('a document from a newer version is refused and NOT overwritten', () => {
  const { store, map } = harness({ schemaVersion: SCHEMA_VERSION + 5, tags: [], tasks: [], quotes: [], settings: {} });
  const r = store.load();
  assert.equal(r.ok, false);
  assert.match(r.error, /newer version/i);
  /* The refusal must not take the data with it. */
  assert.equal(parse(map).schemaVersion, SCHEMA_VERSION + 5);
  assert.equal(store.isReadOnly, true);
});

test('a refused document blocks writes instead of clobbering the file', () => {
  const { store, map } = harness({ schemaVersion: SCHEMA_VERSION + 5, tags: [], tasks: [], quotes: [], settings: {} });
  store.load();
  store.addTask(makeTask({ title: 'Gym' }, NOW));
  store.flush();
  assert.equal(parse(map).schemaVersion, SCHEMA_VERSION + 5);
});

/* ------------------------------------------------------------ invariants -- */

test('a document that arrives with no quotations gets the seed back', () => {
  /* SPEC 3.5: Home renders the quote block unconditionally, so the list is
   * never allowed to be empty. */
  const { store } = harness({
    schemaVersion: SCHEMA_VERSION, settings: {}, tags: [], tasks: [], quotes: [],
  });
  assert.equal(store.load().ok, true);
  assert.equal(store.doc.quotes.length, 1);
  assert.match(store.doc.quotes[0].text, /obstacle/i);
});

test('the last quotation cannot be deleted', () => {
  const { store } = harness();
  store.load();
  const only = store.doc.quotes[0].id;
  assert.equal(store.deleteQuote(only), false);
  assert.equal(store.doc.quotes.length, 1);
});

test('the second-to-last quotation can be, and then the last one cannot', () => {
  const { store } = harness();
  store.load();
  store.addQuote({ text: 'Discipline equals freedom.', author: 'Jocko Willink' });
  assert.equal(store.doc.quotes.length, 2);
  assert.equal(store.deleteQuote(store.doc.quotes[1].id), true);
  assert.equal(store.deleteQuote(store.doc.quotes[0].id), false);
});

test('deleting a tag removes it from every task that used it', () => {
  /* SPEC 3.2: tasks themselves survive. A dangling tagId would fail
   * validation on the next import. */
  const { store } = harness();
  store.load();
  const keep = store.doc.tags[0];
  const going = store.addTag(makeTag({ name: 'Work', color: '#5b8def', icon: 'briefcase' }, NOW));
  store.addTask(makeTask({ title: 'A', tagIds: [keep.id, going.id] }, NOW));
  store.addTask(makeTask({ title: 'B', tagIds: [going.id] }, NOW));

  store.deleteTag(going.id);
  assert.equal(store.doc.tags.length, 1);
  assert.deepEqual(store.doc.tasks[0].tagIds, [keep.id]);
  assert.deepEqual(store.doc.tasks[1].tagIds, []);
  assert.equal(store.doc.tasks.length, 2);
});

test('a tag reports how many tasks would be affected before it is deleted', () => {
  const { store } = harness();
  store.load();
  const t = store.addTag(makeTag({ name: 'Work' }, NOW));
  store.addTask(makeTask({ title: 'A', tagIds: [t.id] }, NOW));
  store.addTask(makeTask({ title: 'B', tagIds: [t.id] }, NOW));
  store.addTask(makeTask({ title: 'C' }, NOW));
  assert.equal(store.tagUsage(t.id), 2);
});

/* ------------------------------------------------------------ completion -- */

test('completing a one-off stamps it, and unticking clears it', () => {
  const { store } = harness();
  store.load();
  const t = store.addTask(makeTask({ title: 'Call the bank', date: '2026-12-16' }, NOW));

  store.toggleDone(t.id, '2026-12-16');
  assert.equal(store.doc.tasks[0].done, NOW);

  store.toggleDone(t.id, '2026-12-16');
  assert.equal(store.doc.tasks[0].done, null);
});

test('completing an occurrence writes an override keyed by its anchor', () => {
  const { store } = harness();
  store.load();
  const t = store.addTask(makeTask({
    title: 'Gym', rule: { freq: 'daily', start: '2026-12-01' },
  }, NOW));

  store.toggleDone(t.id, '2026-12-16');
  assert.equal(store.doc.tasks[0].overrides['2026-12-16'].done, NOW);
  /* And nothing else in the series moved. */
  assert.equal(Object.keys(store.doc.tasks[0].overrides).length, 1);
});

test('unticking an occurrence leaves its other edits alone', () => {
  /* The override is a per-occurrence record, not a completion flag. Clearing
   * the tick must not take a length edit with it. */
  const { store } = harness();
  store.load();
  const t = store.addTask(makeTask({
    title: 'Gym', lengthMin: 45, rule: { freq: 'daily', start: '2026-12-01' },
  }, NOW));
  store.editOccurrence(t.id, '2026-12-16', { lengthMin: 25 });
  store.toggleDone(t.id, '2026-12-16');
  store.toggleDone(t.id, '2026-12-16');

  const o = store.doc.tasks[0].overrides['2026-12-16'];
  assert.equal(o.lengthMin, 25);
  assert.equal(o.done ?? null, null);
});

test('an override with nothing left in it is removed rather than left empty', () => {
  const { store } = harness();
  store.load();
  const t = store.addTask(makeTask({
    title: 'Gym', rule: { freq: 'daily', start: '2026-12-01' },
  }, NOW));
  store.toggleDone(t.id, '2026-12-16');
  store.toggleDone(t.id, '2026-12-16');
  assert.deepEqual(store.doc.tasks[0].overrides, {});
});

test('skipping an occurrence marks it, and deleting the series removes the task', () => {
  const { store } = harness();
  store.load();
  const t = store.addTask(makeTask({
    title: 'Gym', rule: { freq: 'daily', start: '2026-12-01' },
  }, NOW));

  store.skipOccurrence(t.id, '2026-12-17');
  assert.equal(store.doc.tasks[0].overrides['2026-12-17'].skipped, true);

  store.deleteTask(t.id);
  assert.deepEqual(store.doc.tasks, []);
});

/* ----------------------------------------------------------------- edits -- */

test('editing one occurrence does not touch the series', () => {
  const { store } = harness();
  store.load();
  const t = store.addTask(makeTask({
    title: 'Gym', lengthMin: 45, rule: { freq: 'daily', start: '2026-12-01' },
  }, NOW));
  store.editOccurrence(t.id, '2026-12-16', { title: 'Gym, deload', lengthMin: 25 });

  assert.equal(store.doc.tasks[0].title, 'Gym');
  assert.equal(store.doc.tasks[0].lengthMin, 45);
  assert.equal(store.doc.tasks[0].overrides['2026-12-16'].title, 'Gym, deload');
});

test('editing the series does not disturb per-occurrence edits', () => {
  const { store } = harness();
  store.load();
  const t = store.addTask(makeTask({
    title: 'Gym', lengthMin: 45, rule: { freq: 'daily', start: '2026-12-01' },
  }, NOW));
  store.editOccurrence(t.id, '2026-12-16', { lengthMin: 25 });
  store.editTask(t.id, { lengthMin: 60 });

  assert.equal(store.doc.tasks[0].lengthMin, 60);
  assert.equal(store.doc.tasks[0].overrides['2026-12-16'].lengthMin, 25);
});

test('moving one occurrence is recorded against its original date', () => {
  const { store } = harness();
  store.load();
  const t = store.addTask(makeTask({
    title: 'Gym', time: '18:30', rule: { freq: 'daily', start: '2026-12-01' },
  }, NOW));
  store.editOccurrence(t.id, '2026-12-16', { movedDate: '2026-12-18', movedTime: '07:00' });
  /* Moved again. The key must not follow it. */
  store.editOccurrence(t.id, '2026-12-16', { movedDate: '2026-12-20' });

  assert.deepEqual(Object.keys(store.doc.tasks[0].overrides), ['2026-12-16']);
  assert.equal(store.doc.tasks[0].overrides['2026-12-16'].movedDate, '2026-12-20');
});

test('every mutation bumps updatedAt', () => {
  const { store } = harness();
  store.load();
  store.doc.updatedAt = 'stale';
  store.addTask(makeTask({ title: 'Gym' }, NOW));
  assert.equal(store.doc.updatedAt, NOW);
});

/* ----------------------------------------------------------- the writing -- */

test('writes are deferred, then written once', () => {
  const { store, map, fire } = harness();
  store.load();
  store.addTask(makeTask({ title: 'A' }, NOW));
  store.addTask(makeTask({ title: 'B' }, NOW));
  /* Nothing on disk yet: typing in the editor must not write per keystroke. */
  assert.equal(map.has(STORAGE_KEY), false);

  fire();
  assert.equal(parse(map).tasks.length, 2);
});

test('flush writes immediately, which is what the page-hide handler needs', () => {
  const { store, map } = harness();
  store.load();
  store.addTask(makeTask({ title: 'A' }, NOW));
  store.flush();
  assert.equal(parse(map).tasks.length, 1);
});

test('flush with nothing pending does not rewrite the file', () => {
  const { store, map } = harness();
  store.load();
  store.flush();
  const first = map.get(STORAGE_KEY);
  store.flush();
  assert.equal(map.get(STORAGE_KEY), first);
});

/* ---------------------------------------------------------------- import -- */

test('import replaces everything and keeps the ids from the file', () => {
  const { store } = harness();
  store.load();
  store.addTask(makeTask({ title: 'Mine' }, NOW));

  const incoming = {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: NOW,
    settings: store.doc.settings,
    tags: [{ id: 'tag_imported1', name: 'Imported', icon: 'star', color: '#8a8a8a', createdAt: NOW }],
    tasks: [makeTask({ id: 't_imported01', title: 'Theirs', tagIds: ['tag_imported1'] }, NOW)],
    quotes: [{ id: 'q_imported1', text: 'Imported quote.', author: null }],
  };

  const r = store.importJSON(JSON.stringify(incoming));
  assert.equal(r.ok, true);
  assert.equal(store.doc.tasks.length, 1);
  assert.equal(store.doc.tasks[0].id, 't_imported01');
  assert.equal(store.doc.tags[0].id, 'tag_imported1');
  assert.deepEqual(store.doc.tasks[0].tagIds, ['tag_imported1']);
});

test('a bad import is refused whole and leaves the store exactly as it was', () => {
  const { store } = harness();
  store.load();
  store.addTask(makeTask({ title: 'Mine' }, NOW));
  const before = JSON.stringify(store.doc);

  for (const bad of [
    'not json',
    JSON.stringify({ schemaVersion: SCHEMA_VERSION }),
    JSON.stringify({
      schemaVersion: SCHEMA_VERSION, settings: {}, tags: [], quotes: [{ id: 'q1', text: 'x' }],
      tasks: [makeTask({ title: 'A', tagIds: ['tag_missing'] }, NOW)],
    }),
    JSON.stringify({ schemaVersion: SCHEMA_VERSION + 9, settings: {}, tags: [], tasks: [], quotes: [] }),
  ]) {
    const r = store.importJSON(bad);
    assert.equal(r.ok, false, bad.slice(0, 30));
    assert.equal(JSON.stringify(store.doc), before);
  }
});

test('an import with no quotations still ends up with one', () => {
  const { store } = harness();
  store.load();
  const r = store.importJSON(JSON.stringify({
    schemaVersion: SCHEMA_VERSION, updatedAt: NOW, settings: store.doc.settings,
    tags: [], tasks: [], quotes: [],
  }));
  assert.equal(r.ok, true);
  assert.equal(store.doc.quotes.length, 1);
});

test('an import is written out at once, not left waiting on a debounce', () => {
  const { store, map } = harness();
  store.load();
  store.importJSON(JSON.stringify({
    schemaVersion: SCHEMA_VERSION, updatedAt: NOW, settings: store.doc.settings,
    tags: [], tasks: [makeTask({ id: 't_x', title: 'Theirs' }, NOW)], quotes: [],
  }));
  assert.equal(parse(map).tasks[0].title, 'Theirs');
});

/* ------------------------------------------------------------ migrations -- */

test('a document older than any known version is refused rather than guessed at', () => {
  const { store } = harness({ schemaVersion: 0, settings: {}, tags: [], tasks: [], quotes: [] });
  const r = store.load();
  assert.equal(r.ok, false);
  assert.equal(store.isReadOnly, true);
});

/* ---------------------------------------------------------------- backlog -- */

test('the backlog is the undated, incomplete one-offs, oldest first', () => {
  const { store } = harness();
  store.load();
  store.addTask(makeTask({ title: 'Newer', createdAt: '2026-12-10T09:00:00.000Z' }, NOW));
  store.addTask(makeTask({ title: 'Oldest', createdAt: '2026-11-20T09:00:00.000Z' }, NOW));
  store.addTask(makeTask({ title: 'Dated', date: '2026-12-16' }, NOW));
  store.addTask(makeTask({ title: 'Done', done: NOW, createdAt: '2026-11-01T09:00:00.000Z' }, NOW));

  assert.deepEqual(store.backlog().map((t) => t.title), ['Oldest', 'Newer']);
});

/* ------------------------------------------------------------- app opens -- */

test('a fresh document starts recording opens', () => {
  const { store } = harness();
  store.load();
  assert.deepEqual(store.doc.opens, []);
});

test('opening records today, once, however many times it is called', () => {
  const { store } = harness();
  store.load();
  store.recordOpen('2026-12-16');
  store.recordOpen('2026-12-16');
  store.recordOpen('2026-12-16');
  assert.deepEqual(store.doc.opens, ['2026-12-16']);
});

test('a second day is appended and the streak follows', () => {
  const { store } = harness();
  store.load();
  store.recordOpen('2026-12-15');
  store.recordOpen('2026-12-16');
  assert.deepEqual(store.doc.opens, ['2026-12-15', '2026-12-16']);
  assert.equal(store.openStreak('2026-12-16'), 2);
});

test('recording an open that changes nothing does not dirty the document', () => {
  /* Every launch calls this. If it wrote every time, the file would be
   * rewritten on every app open for no reason. */
  const { store, map, fire } = harness();
  store.load();
  store.recordOpen('2026-12-16');
  fire();
  const first = map.get(STORAGE_KEY);
  store.recordOpen('2026-12-16');
  fire();
  assert.equal(map.get(STORAGE_KEY), first);
});

test('opens survive a round trip', () => {
  const a = harness();
  a.store.load();
  a.store.recordOpen('2026-12-15');
  a.store.recordOpen('2026-12-16');
  a.store.flush();

  const b = harness(a.map.get(STORAGE_KEY));
  b.store.load();
  assert.deepEqual(b.store.doc.opens, ['2026-12-15', '2026-12-16']);
  assert.equal(b.store.openStreak('2026-12-16'), 2);
});

/* ------------------------------------------------- migrating v1 to v2 ----- */

test('a version 1 document is migrated rather than refused', () => {
  /* The first real migration. v1 had no opens list; adding one is the whole
   * of it, and the test exists as much to prove the migration machinery
   * runs at all as to prove this particular step. */
  const v1 = {
    schemaVersion: 1,
    updatedAt: NOW,
    settings: { sound: true },
    tags: [makeTag({ id: 'tag_keep0001', name: 'Health' }, NOW)],
    tasks: [makeTask({ id: 't_keep00001', title: 'Gym', tagIds: ['tag_keep0001'] }, NOW)],
    quotes: [{ id: 'q_keep00001', text: 'The obstacle is the way.', author: 'Marcus Aurelius' }],
  };

  const { store } = harness(v1);
  const r = store.load();
  assert.equal(r.ok, true);
  assert.equal(store.isReadOnly, false);
  assert.equal(store.doc.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(store.doc.opens, []);
  /* And nothing was lost on the way. */
  assert.equal(store.doc.tasks[0].id, 't_keep00001');
  assert.deepEqual(store.doc.tasks[0].tagIds, ['tag_keep0001']);
  assert.equal(store.doc.quotes[0].id, 'q_keep00001');
});

test('importing a version 1 file migrates it too', () => {
  const { store } = harness();
  store.load();
  const r = store.importJSON(JSON.stringify({
    schemaVersion: 1, updatedAt: NOW, settings: {},
    tags: [], tasks: [], quotes: [{ id: 'q1', text: 'Imported.' }],
  }));
  assert.equal(r.ok, true);
  assert.equal(store.doc.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(store.doc.opens, []);
});

test('a v1 document that already had an opens list keeps it', () => {
  const { store } = harness({
    schemaVersion: 1, updatedAt: NOW, settings: {}, tags: [], tasks: [],
    quotes: [{ id: 'q1', text: 'x' }], opens: ['2026-12-15'],
  });
  store.load();
  assert.deepEqual(store.doc.opens, ['2026-12-15']);
});
