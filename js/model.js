/* model.js — what the data is, and what counts as valid.
 *
 * Pure. Factories, validation, occurrence resolution and the override-walk
 * statistics. No DOM, no window, no Date.now(): the current time arrives as
 * an ISO string argument, so a test can say what "now" is.
 *
 * The statistics here are deliberately the ones that need no rule expansion.
 * Everything in SPEC 3.6 except currentStreak and bestStreak can be read
 * straight off the overrides map, because an override holding `done` IS the
 * completion record. That keeps the common case cheap and keeps the
 * expensive walk in streaks.js where it belongs.
 */

import { isISODate, isoWeekday } from './format.js';

/* 2 since 1.0.1, which added the opens list behind the Statistics screen.
 * See MIGRATIONS in store.js for how a version 1 document is brought
 * forward. */
export const SCHEMA_VERSION = 2;

/* The one quotation a fresh store is born with (change-2). Home renders the
 * quote block unconditionally, so the list is never allowed to empty. */
export const SEED_QUOTE = {
  text: 'The obstacle is the way.',
  author: 'Marcus Aurelius',
};

/* And the one tag (change-12). Grey, from the ten-colour palette, so the tag
 * editor opens with a swatch selected rather than none. */
export const SEED_TAG = { name: 'General', color: '#8a8a8a', icon: 'star' };

/* ------------------------------------------------------------------ ids --- */

/* A type prefix for legibility when reading an export, plus eight base-36
 * characters of real randomness. Nothing ever parses the prefix.
 *
 * Generated once, at creation, and never regenerated — import preserves them
 * verbatim, because tagIds are cross-references and renumbering would sever
 * every task-to-tag link in the document (SPEC 3.7). */
export function newId(prefix) {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += (b % 36).toString(36);
  return `${prefix}_${out}`;
}

/* ------------------------------------------------------------ factories --- */

export function makeTag(fields, nowIso) {
  return {
    id: fields.id ?? newId('tag'),
    name: fields.name ?? '',
    icon: fields.icon ?? SEED_TAG.icon,
    color: fields.color ?? SEED_TAG.color,
    createdAt: fields.createdAt ?? nowIso,
  };
}

export function makeQuote(fields) {
  return {
    id: fields.id ?? newId('q'),
    text: fields.text ?? '',
    author: fields.author ?? null,
  };
}

/* Fill out a rule so nothing downstream has to cope with a missing field.
 *
 * The weekly case enforces the round-6 decision that at least one weekday is
 * always selected: a weekly rule with no days would generate nothing at all,
 * which looks identical to a broken app. The start date's own weekday is the
 * honest fallback. */
function makeRule(rule, startDate) {
  if (!rule) return null;
  const start = rule.start ?? startDate ?? null;
  const out = {
    freq: rule.freq,
    interval: rule.interval ?? 1,
    byWeekday: rule.byWeekday ?? null,
    byMonthDay: rule.byMonthDay ?? null,
    /* Monthly only: 1..5 = first..fifth, -1 = last (change-13). When set it
     * beats byMonthDay, and byWeekday holds exactly one day. */
    byWeekdayPos: rule.byWeekdayPos ?? null,
    start,
    until: rule.until ?? null,
    count: rule.count ?? null,
  };
  if (out.freq === 'weekly' && !out.byWeekday?.length) {
    out.byWeekday = [isISODate(start) ? isoWeekday(start) : 1];
  }
  return out;
}

export function makeTask(fields, nowIso) {
  const rule = makeRule(fields.rule, fields.date);
  return {
    id: fields.id ?? newId('t'),
    title: fields.title ?? '',
    notes: fields.notes ?? null,
    location: fields.location ?? null,
    lengthMin: fields.lengthMin ?? null,
    tagIds: fields.tagIds ? [...fields.tagIds] : [],

    date: fields.date ?? null,
    time: fields.time ?? null,
    rule,

    /* On by default for a daily task, off for everything else (SPEC 5). A
     * weekly streak is a slower, weaker signal and the toggle is right there
     * if it is wanted. */
    streakEnabled: fields.streakEnabled ?? (rule?.freq === 'daily'),
    done: fields.done ?? null,
    overrides: fields.overrides ? { ...fields.overrides } : {},

    createdAt: fields.createdAt ?? nowIso,
    updatedAt: fields.updatedAt ?? nowIso,
  };
}

export function emptyDocument(nowIso) {
  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: nowIso,
    settings: {
      /* Fixed, not settings (change-7). They stay in the document so the
       * export keeps its shape and a row could be added back later. */
      weekStart: 1,
      timeFormat: '24h',
      defaultCalendarView: 'day',
      reduceMotion: false,
      sound: true,
      haptics: true,
    },
    tags: [makeTag(SEED_TAG, nowIso)],
    tasks: [],
    quotes: [makeQuote(SEED_QUOTE)],

    /* The dates the app was opened, as local civil dates, oldest first.
     * A plain list rather than a count, because a count cannot answer "is
     * the streak still running" and a list can answer anything later. */
    opens: [],
  };
}

/* ------------------------------------------------------------ validation -- */

const fail = (error) => ({ ok: false, error });

/* Checked before anything is written, so a bad file is refused whole with the
 * reason named rather than half-applied (SPEC 3.7). */
export function validateDocument(doc) {
  if (!doc || typeof doc !== 'object') return fail('Not a Disciple file.');

  if (typeof doc.schemaVersion !== 'number') return fail('No schema version.');
  if (doc.schemaVersion > SCHEMA_VERSION) {
    return fail(`This file is from a newer version of Disciple (${doc.schemaVersion}).`);
  }

  for (const key of ['tags', 'tasks', 'quotes']) {
    if (!Array.isArray(doc[key])) return fail(`Missing ${key}.`);
  }
  if (!doc.settings || typeof doc.settings !== 'object') return fail('Missing settings.');

  /* Unique within each collection. */
  for (const key of ['tags', 'tasks', 'quotes']) {
    const seen = new Set();
    for (const item of doc[key]) {
      if (!item || typeof item.id !== 'string' || !item.id) return fail(`A ${key} entry has no id.`);
      if (seen.has(item.id)) return fail(`Duplicate id in ${key}: ${item.id}.`);
      seen.add(item.id);
    }
  }

  const tagIds = new Set(doc.tags.map((t) => t.id));

  for (const task of doc.tasks) {
    if (typeof task.title !== 'string') return fail(`Task ${task.id} has no title.`);

    for (const id of task.tagIds ?? []) {
      /* The check worth being explicit about: a tagId with nothing behind it
       * would render as an untagged task and quietly lose the link. */
      if (!tagIds.has(id)) return fail(`Task ${task.id} refers to a missing tag: ${id}.`);
    }

    if (task.date != null && !isISODate(task.date)) {
      return fail(`Task ${task.id} has an invalid date: ${task.date}.`);
    }

    for (const key of Object.keys(task.overrides ?? {})) {
      if (!isISODate(key)) return fail(`Task ${task.id} has an invalid override date: ${key}.`);
    }
  }

  for (const quote of doc.quotes) {
    if (typeof quote.text !== 'string' || !quote.text.trim()) {
      return fail(`Quotation ${quote.id} has no text.`);
    }
  }

  if (doc.opens != null) {
    if (!Array.isArray(doc.opens)) return fail('The opens list is not a list.');
    for (const date of doc.opens) {
      if (!isISODate(date)) return fail(`Invalid date in the opens list: ${date}.`);
    }
  }

  return { ok: true };
}

/* ------------------------------------------------- resolving occurrences -- */

/* Apply overrides[anchorDate] to the task to produce a renderable instance.
 *
 * `anchorDate` is the rule-generated date and stays on the occurrence even
 * when it has been moved. That anchor is what makes a move non-destructive:
 * the rule is never touched, and moving the same instance twice still
 * resolves, because the key never changes (SPEC 3.4). */
export function resolveOccurrence(task, anchorDate) {
  const o = task.overrides?.[anchorDate] ?? {};
  const has = (k) => Object.prototype.hasOwnProperty.call(o, k);

  return {
    taskId: task.id,
    anchorDate,
    date: o.movedDate ?? anchorDate,
    time: has('movedTime') ? o.movedTime : task.time,
    title: has('title') ? o.title : task.title,
    notes: has('notes') ? o.notes : task.notes,
    location: has('location') ? o.location : task.location,
    lengthMin: has('lengthMin') ? o.lengthMin : task.lengthMin,
    tagIds: has('tagIds') ? [...(o.tagIds ?? [])] : [...(task.tagIds ?? [])],
    done: o.done ?? null,
    skipped: o.skipped === true,
    moved: o.movedDate != null && o.movedDate !== anchorDate,
    /* Recurring occurrences are never overdue by design — a missed one is
     * simply missed (SPEC 4.3). The one-off case is set by the caller, which
     * is the only place that knows today's date. */
    isOverdue: false,
  };
}

/* ------------------------------------------------------------ statistics -- */

/* The completion record is the overrides map for a series, and the `done`
 * field for a one-off. Nothing else stores history, which is why an export
 * carries it for free. */
function completions(task) {
  if (!task.rule) {
    return task.done ? [{ anchorDate: task.date, done: task.done }] : [];
  }
  return Object.entries(task.overrides ?? {})
    .filter(([, o]) => o.done)
    .map(([anchorDate, o]) => ({ anchorDate, done: o.done }));
}

export function taskStats(task) {
  const list = completions(task);

  let lastCompleted = null;
  for (const c of list) if (!lastCompleted || c.done > lastCompleted) lastCompleted = c.done;

  /* The sum of each completed occurrence's RESOLVED length, not
   * lengthMin x completedCount — a 45-minute series with one 25-minute
   * deload week must report 25 for that week (change-1).
   *
   * null rather than 0 when nothing has a length: a task that was never
   * timed has no time spent, which is a different statement from zero. */
  let timeSpentMin = null;
  for (const c of list) {
    const len = task.rule
      ? resolveOccurrence(task, c.anchorDate).lengthMin
      : task.lengthMin;
    if (len != null) timeSpentMin = (timeSpentMin ?? 0) + len;
  }

  return {
    completedCount: list.length,
    lastCompleted,
    timeSpentMin,
    /* Filled in by streaks.js, which needs the occurrence series. */
    currentStreak: 0,
    bestStreak: 0,
    missedCount: 0,
  };
}
