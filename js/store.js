/* store.js — the only thing that writes.
 *
 * Pure in the sense that matters: the storage backend, the clock and the
 * debounce scheduler are all injected, so node --test can drive the whole
 * module with a Map and a manual trigger. Nothing in here touches
 * localStorage, window or Date.now() by name.
 *
 * THE DOCUMENT IS THE EXPORT. There is no serialisation layer, no DTO and no
 * reshaping on the way out: `exportJSON()` is `JSON.stringify(doc)`. The
 * moment those two diverge, an export stops being a backup, so a test asserts
 * they are identical.
 *
 * WRITES ARE DEFERRED. Typing a title must not write on every keystroke.
 * Mutations mark the document dirty and schedule a flush; the page-hide and
 * visibility handlers in main.js call flush() so nothing is lost on the way
 * out of the app.
 */

import {
  SCHEMA_VERSION, emptyDocument, makeQuote, makeTag, validateDocument, taskStats,
} from './model.js';
import { streaksFor, openStreak } from './streaks.js';
import { backlog as backlogOf } from './recurrence.js';

export const STORAGE_KEY = 'disciple.doc';
/* Where an unreadable document goes. It is never deleted automatically: the
 * only copy of someone's data is not something to clear up tidily. */
export const BACKUP_KEY = 'disciple.unreadable';

const SAVE_DELAY = 400;

/* Ordered migrations, indexed by the version they migrate FROM. A document
 * below the current version is piped through each in turn; one with no
 * migration at its version is refused rather than guessed at, because
 * guessing at an older shape is how data gets quietly mangled.
 *
 * MIGRATIONS[0] is deliberately absent: there was never a version 0. */
const MIGRATIONS = [];

/* 1 -> 2 (app version 1.0.1). Adds the list of days the app was opened,
 * which the Statistics screen reads. Nothing else moves, and a document
 * that somehow already has the list keeps it. */
MIGRATIONS[1] = (d) => ({ ...d, opens: Array.isArray(d.opens) ? d.opens : [] });

export function createStore({
  storage,
  now = () => new Date().toISOString(),
  schedule = (fn) => setTimeout(fn, SAVE_DELAY),
} = {}) {
  let doc = emptyDocument(now());
  let dirty = false;
  let timer = null;
  /* Set when the document on disk could not be read or is from the future.
   * The app still runs, but it must not write over what it cannot read. */
  let readOnly = false;

  const listeners = new Set();

  /* ---------------------------------------------------------- persistence -- */

  function write() {
    timer = null;
    if (!dirty || readOnly) return;
    dirty = false;
    storage.setItem(STORAGE_KEY, JSON.stringify(doc));
  }

  function touch() {
    doc.updatedAt = now();
    dirty = true;
    if (timer == null) timer = schedule(write) ?? true;
    for (const fn of listeners) fn();
  }

  /** Write now. What the pagehide and visibilitychange handlers call. */
  function flush() {
    write();
  }

  /** Enforce what every screen is allowed to assume (SPEC 3.5). */
  function holdInvariants(d) {
    if (!Array.isArray(d.quotes) || d.quotes.length === 0) {
      d.quotes = [makeQuote({ text: 'The obstacle is the way.', author: 'Marcus Aurelius' })];
    }
    /* So the Statistics screen never has to ask whether the list is there. */
    if (!Array.isArray(d.opens)) d.opens = [];
    return d;
  }

  function load() {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw == null) {
      doc = emptyDocument(now());
      dirty = true;
      if (timer == null) timer = schedule(write) ?? true;
      return { ok: true, fresh: true };
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      /* Keep the bytes. They are the only copy. */
      storage.setItem(BACKUP_KEY, raw);
      doc = emptyDocument(now());
      return { ok: false, error: 'Your saved data could not be read. A copy has been kept.' };
    }

    const migrated = migrate(parsed);
    if (!migrated.ok) {
      readOnly = true;
      doc = holdInvariants(parsed && typeof parsed === 'object' ? parsed : emptyDocument(now()));
      if (!Array.isArray(doc.tasks)) doc = emptyDocument(now());
      return migrated;
    }

    const check = validateDocument(migrated.doc);
    if (!check.ok) {
      readOnly = true;
      return check;
    }

    doc = holdInvariants(migrated.doc);
    return { ok: true };
  }

  function migrate(d) {
    if (!d || typeof d !== 'object' || typeof d.schemaVersion !== 'number') {
      return { ok: false, error: 'That file is not a Disciple document.' };
    }
    if (d.schemaVersion > SCHEMA_VERSION) {
      return {
        ok: false,
        error: `This data is from a newer version of Disciple (${d.schemaVersion}).`,
      };
    }
    let out = d;
    while (out.schemaVersion < SCHEMA_VERSION) {
      const step = MIGRATIONS[out.schemaVersion];
      if (!step) {
        return {
          ok: false,
          error: `This data is from an older version of Disciple (${out.schemaVersion}) that cannot be read.`,
        };
      }
      out = step(out);
      out.schemaVersion += 1;
    }
    return { ok: true, doc: out };
  }

  /* ---------------------------------------------------------------- reads -- */

  const taskById = (id) => doc.tasks.find((t) => t.id === id) ?? null;
  const tagById = (id) => doc.tags.find((t) => t.id === id) ?? null;

  /** How many tasks a tag is on. Named in the delete confirmation, which is
   *  the one place the prototype faked a count (DESIGN-REFERENCE 6). */
  const tagUsage = (id) => doc.tasks.filter((t) => (t.tagIds ?? []).includes(id)).length;

  /* ------------------------------------------------------------ mutations -- */

  function addTask(task) {
    doc.tasks.push(task);
    touch();
    return task;
  }

  /** Edit the whole series, or a one-off. */
  function editTask(id, fields) {
    const task = taskById(id);
    if (!task) return null;
    Object.assign(task, fields);
    task.updatedAt = now();
    touch();
    return task;
  }

  function deleteTask(id) {
    const i = doc.tasks.findIndex((t) => t.id === id);
    if (i < 0) return false;
    doc.tasks.splice(i, 1);
    touch();
    return true;
  }

  /** Write fields against one occurrence.
   *
   *  Keyed by the ORIGINAL anchor date, always, even when the fields move the
   *  occurrence somewhere else. That is what lets the same instance be moved
   *  twice without the key drifting (SPEC 3.4). */
  function editOccurrence(id, anchorDate, fields) {
    const task = taskById(id);
    if (!task) return null;
    const next = { ...(task.overrides[anchorDate] ?? {}), ...fields };
    task.overrides[anchorDate] = next;
    prune(task, anchorDate);
    task.updatedAt = now();
    touch();
    return task;
  }

  /** An override holding nothing is noise in the export and a false positive
   *  for "this occurrence has been edited". */
  function prune(task, anchorDate) {
    const o = task.overrides[anchorDate];
    if (!o) return;
    for (const [k, v] of Object.entries(o)) if (v == null) delete o[k];
    if (Object.keys(o).length === 0) delete task.overrides[anchorDate];
  }

  /** Tick or untick. Always this occurrence only, never the series — the
   *  editor's scope switch deliberately does not apply to the tickbox
   *  (change-6). */
  function toggleDone(id, anchorDate) {
    const task = taskById(id);
    if (!task) return null;

    if (!task.rule) {
      task.done = task.done ? null : now();
      task.updatedAt = now();
      touch();
      return task;
    }

    const o = task.overrides[anchorDate] ?? {};
    if (o.done) {
      /* Clear the tick and keep every other per-occurrence edit. */
      delete o.done;
      task.overrides[anchorDate] = o;
      prune(task, anchorDate);
    } else {
      task.overrides[anchorDate] = { ...o, done: now() };
    }
    task.updatedAt = now();
    touch();
    return task;
  }

  const skipOccurrence = (id, anchorDate) => editOccurrence(id, anchorDate, { skipped: true });
  const unskipOccurrence = (id, anchorDate) => editOccurrence(id, anchorDate, { skipped: null });

  /* ------------------------------------------------------------------ tags -- */

  /* Takes FIELDS and builds the tag, the same way addQuote does. The
   * asymmetry it replaces was a trap: a caller passing a bare object got a
   * tag with no id, every such tag collided on `undefined` in the view's
   * lookup, and every task showed whichever one was added last. */
  function addTag(fields) {
    const tag = makeTag(fields, now());
    doc.tags.push(tag);
    touch();
    return tag;
  }

  function editTag(id, fields) {
    const tag = tagById(id);
    if (!tag) return null;
    Object.assign(tag, fields);
    touch();
    return tag;
  }

  /** Deleting a tag removes its id from every task; the tasks survive
   *  (SPEC 3.2). A dangling tagId would fail validation on the next import. */
  function deleteTag(id) {
    const i = doc.tags.findIndex((t) => t.id === id);
    if (i < 0) return false;
    doc.tags.splice(i, 1);
    for (const task of doc.tasks) {
      if (!task.tagIds?.length) continue;
      const next = task.tagIds.filter((x) => x !== id);
      if (next.length !== task.tagIds.length) task.tagIds = next;
    }
    for (const task of doc.tasks) {
      for (const o of Object.values(task.overrides ?? {})) {
        if (Array.isArray(o.tagIds)) o.tagIds = o.tagIds.filter((x) => x !== id);
      }
    }
    touch();
    return true;
  }

  /* ---------------------------------------------------------------- quotes -- */

  function addQuote(fields) {
    const q = makeQuote(fields);
    doc.quotes.push(q);
    touch();
    return q;
  }

  function editQuote(id, fields) {
    const q = doc.quotes.find((x) => x.id === id);
    if (!q) return null;
    Object.assign(q, fields);
    touch();
    return q;
  }

  /** Refuses the last one. The invariant lives here rather than in the view
   *  so Home can render the quote block unconditionally (SPEC 3.5). */
  function deleteQuote(id) {
    if (doc.quotes.length <= 1) return false;
    const i = doc.quotes.findIndex((q) => q.id === id);
    if (i < 0) return false;
    doc.quotes.splice(i, 1);
    touch();
    return true;
  }

  /* ----------------------------------------------------------- app opens -- */

  /** Note that the app was opened today. Called on every launch, so it must
   *  be cheap and it must not dirty the document when nothing changed —
   *  otherwise the file would be rewritten on every open for no reason. */
  function recordOpen(todayIso) {
    if (doc.opens.includes(todayIso)) return false;
    doc.opens.push(todayIso);
    doc.opens.sort();
    touch();
    return true;
  }

  /* -------------------------------------------------------------- settings -- */

  function setSetting(key, value) {
    doc.settings[key] = value;
    touch();
  }

  /* ------------------------------------------------------- export / import -- */

  const exportJSON = () => JSON.stringify(doc, null, 2);

  /** Replace-all, validated before anything is written (SPEC 10).
   *
   *  No confirmation anywhere near this — that is change-8, and deliberate.
   *  The protection is that a bad file is refused whole with the reason
   *  named, so the only way to lose data is to import a VALID file you did
   *  not mean to. */
  function importJSON(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { ok: false, error: 'That file is not valid JSON.' };
    }

    const migrated = migrate(parsed);
    if (!migrated.ok) return migrated;

    const check = validateDocument(migrated.doc);
    if (!check.ok) return check;

    doc = holdInvariants(migrated.doc);
    readOnly = false;
    doc.updatedAt = now();
    dirty = true;
    /* Written at once. An import is the one action with no undo, so it must
     * not be sitting in a debounce when the app is closed. */
    write();
    for (const fn of listeners) fn();
    return { ok: true };
  }

  /* ----------------------------------------------------------------- stats -- */

  /** The SPEC 3.6 bundle. Rebuilt from the document rather than stored, so a
   *  stale cache can never produce a wrong number. */
  function statsFor(id, todayIso) {
    const task = taskById(id);
    if (!task) return null;
    return { ...taskStats(task), ...streaksFor(task, todayIso) };
  }

  return {
    get doc() { return doc; },
    get isReadOnly() { return readOnly; },

    load, flush,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    taskById, tagById, tagUsage, backlog: () => backlogOf(doc.tasks), statsFor,
    recordOpen, openStreak: (todayIso) => openStreak(doc.opens, todayIso),

    addTask, editTask, deleteTask, editOccurrence, toggleDone,
    skipOccurrence, unskipOccurrence,
    addTag, editTag, deleteTag,
    addQuote, editQuote, deleteQuote,
    setSetting,
    exportJSON, importJSON,
  };
}
