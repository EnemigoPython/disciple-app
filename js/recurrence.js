/* recurrence.js — turning a rule into dates.
 *
 * Pure. The hardest module in the app and the one with the most tests, for
 * two reasons: a rule that fires on a date the user did not ask for is a lie
 * the app tells every day until it is noticed, and an occurrence that goes
 * missing because it was moved is indistinguishable from data loss.
 *
 * TWO CONVENTIONS, both from SPEC 4.2, both deliberate:
 *
 *   SKIP, NEVER CLAMP. Monthly on the 31st produces nothing in February.
 *   The 28th is not the 31st, and silently moving the rule would make the app
 *   fire on a date that was never asked for.
 *
 *   THE ANCHOR IS THE ORIGINAL DATE. An override is keyed by the date the
 *   rule generated, never by where the occurrence ended up. That is what
 *   makes a move non-destructive and what lets the same instance be moved
 *   twice without the key drifting.
 */

import {
  addDays, daysBetween, isoWeekday, weekStart, monthStart, daysInMonth,
  parseISODate, toISODate,
} from './format.js';
import { resolveOccurrence } from './model.js';

/* A period is one turn of the rule: a day, a week, a month, a year. Most
 * produce exactly one date; monthly and yearly can produce none, which is
 * what skipping looks like from in here. */
const MAX_PERIODS = 20000;

/** interval, defended. A 0 or a NaN from a hand-edited file must not spin. */
function step(rule) {
  const n = Number(rule.interval);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

const monthsBetween = (a, b) => {
  const [ay, am] = a.split('-').map(Number);
  const [by, bm] = b.split('-').map(Number);
  return ((by * 12) + bm) - ((ay * 12) + am);
};

const yearOf = (iso) => Number(iso.slice(0, 4));
const dayOf = (iso) => Number(iso.slice(8, 10));

const iso = (y, m, d) => toISODate(new Date(y, m - 1, d, 12));

/** The nth weekday of a month. pos 1..5, or -1 for the last one.
 *  Returns null when the month has no such weekday — a fifth Friday in a
 *  month with four (change-13). */
function nthWeekdayOfMonth(monthFirst, weekday, pos) {
  const [y, m] = monthFirst.split('-').map(Number);
  const len = daysInMonth(monthFirst);

  if (pos === -1) {
    for (let d = len; d > len - 7; d -= 1) {
      if (isoWeekday(iso(y, m, d)) === weekday) return iso(y, m, d);
    }
    return null;
  }

  const firstWd = isoWeekday(monthFirst);
  const firstMatch = 1 + ((weekday - firstWd + 7) % 7);
  const day = firstMatch + ((pos - 1) * 7);
  return day <= len ? iso(y, m, day) : null;
}

/* --------------------------------------------------------- the periods --- */

/* Each shape below answers two questions: where does period k start (used
 * only to know when to stop), and what dates does it produce. */

function periodShape(rule) {
  const n = step(rule);
  const start = rule.start;

  switch (rule.freq) {
    case 'daily':
      return {
        /* One date per period, so the start IS the date. */
        at: (k) => addDays(start, k * n),
        dates: (k) => [addDays(start, k * n)],
        firstFrom: (from) => Math.max(0, Math.ceil(daysBetween(start, from) / n)),
      };

    case 'weekly': {
      const days = [...new Set(rule.byWeekday ?? [])].sort((a, b) => a - b);
      const week0 = weekStart(start);
      return {
        at: (k) => addDays(week0, k * n * 7),
        dates: (k) => {
          const w = addDays(week0, k * n * 7);
          /* Monday is index 0 of the week; the schema numbers Sunday 0, so a
             Sunday sits at the END of its week (change-7 fixes Monday). */
          return days.map((wd) => addDays(w, wd === 0 ? 6 : wd - 1));
        },
        firstFrom: (from) =>
          Math.max(0, Math.floor(daysBetween(week0, weekStart(from)) / 7 / n)),
      };
    }

    case 'monthly': {
      const month0 = monthStart(start);
      const byPos = rule.byWeekdayPos ?? null;
      const wd = (rule.byWeekday ?? [])[0] ?? isoWeekday(start);
      const mday = rule.byMonthDay ?? dayOf(start);
      return {
        at: (k) => monthStart(month0, k * n),
        dates: (k) => {
          const month = monthStart(month0, k * n);

          /* The weekday-position mode wins when it is set (change-13). */
          if (byPos != null) {
            const d = nthWeekdayOfMonth(month, wd, byPos);
            return d ? [d] : [];
          }

          const len = daysInMonth(month);
          const day = mday === -1 ? len : mday;
          /* Skip, never clamp. */
          return day >= 1 && day <= len
            ? [`${month.slice(0, 8)}${String(day).padStart(2, '0')}`]
            : [];
        },
        firstFrom: (from) => Math.max(0, Math.floor(monthsBetween(month0, monthStart(from)) / n)),
      };
    }

    case 'yearly': {
      const y0 = yearOf(start);
      const month = Number(start.slice(5, 7));
      const mday = rule.byMonthDay ?? dayOf(start);
      return {
        at: (k) => `${y0 + (k * n)}-01-01`,
        dates: (k) => {
          const y = y0 + (k * n);
          const day = mday === -1 ? daysInMonth(`${y}-${start.slice(5, 7)}-01`) : mday;
          /* 29 February in a non-leap year produces nothing. */
          if (day > daysInMonth(`${y}-${start.slice(5, 7)}-01`)) return [];
          return [iso(y, month, day)];
        },
        firstFrom: (from) => Math.max(0, Math.floor((yearOf(from) - y0) / n)),
      };
    }

    default:
      return null;
  }
}

/* --------------------------------------------------------- the anchors --- */

/** Every rule-generated date in [from, to], in order.
 *
 *  These are ANCHORS: where the rule says the occurrence belongs, before any
 *  override has had its say. */
export function anchorsBetween(rule, from, to) {
  if (!rule?.start || !rule.freq || from > to) return [];
  const shape = periodShape(rule);
  if (!shape) return [];

  const limit = rule.until && rule.until < to ? rule.until : to;
  if (rule.start > limit) return [];

  const out = [];

  /* With a count, the series has to be walked from its start — the nth
   * occurrence cannot be known without knowing the first n-1, because
   * monthly and yearly skip. Without one, the first period in the window is
   * computed directly, which is what keeps a years-old daily task cheap to
   * render. */
  const counting = rule.count != null && Number.isFinite(Number(rule.count));
  let k = counting ? 0 : shape.firstFrom(from);
  if (k < 0 || !Number.isFinite(k)) k = 0;

  let emitted = 0;
  for (let guard = 0; guard < MAX_PERIODS; guard += 1, k += 1) {
    if (shape.at(k) > limit) break;

    for (const date of shape.dates(k)) {
      if (date < rule.start) continue;           // the start week can precede it
      if (rule.until && date > rule.until) continue;
      if (counting) {
        if (emitted >= Number(rule.count)) return out;
        emitted += 1;
      }
      if (date >= from && date <= to) out.push(date);
    }
    if (counting && emitted >= Number(rule.count)) break;
  }

  out.sort();
  return out;
}

/** Is this date one the rule generates? */
export function isAnchor(task, date) {
  if (!task.rule) return task.date != null && task.date === date;
  return anchorsBetween(task.rule, date, date).length > 0;
}

/* ------------------------------------------------------- the occurrences -- */

const timeRank = (t) => (t == null ? 1441 : (Number(t.slice(0, 2)) * 60) + Number(t.slice(3, 5)));

/** Sort by date, then by time, with untimed items after timed ones — the
 *  order every screen in the prototype showed (SPEC 3.3). */
export function byWhen(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const ta = timeRank(a.time);
  const tb = timeRank(b.time);
  if (ta !== tb) return ta - tb;
  return a.title.localeCompare(b.title);
}

/** Resolved, renderable instances of one task between two dates inclusive.
 *
 *  `todayIso` is passed in rather than read from the clock so a test can say
 *  what day it is, and so a render is deterministic for a given day.
 *
 *  ON THE WINDOW. SPEC 4.1 suggests over-scanning by a margin and filtering
 *  on the resolved date, because a move can push an instance either way
 *  across the boundary. A margin is a guess, and a move has no bound — so
 *  instead the overrides map is consulted directly for anything that moved
 *  INTO the window, which is exact and costs one pass over a sparse object.
 *  Anything moved OUT falls away in the filter below. */
export function occurrences(task, from, to, todayIso) {
  if (from > to) return [];

  /* A one-off is its own single occurrence. An undated one is in the
   * backlog and belongs to no day at all. */
  if (!task.rule) {
    if (!task.date || task.date < from || task.date > to) return [];
    const o = resolveOccurrence(task, task.date);
    o.done = task.done ?? null;
    o.isOverdue = !o.done && !o.skipped && task.date < todayIso;
    return [o];
  }

  const anchors = new Set(anchorsBetween(task.rule, from, to));

  for (const [key, over] of Object.entries(task.overrides ?? {})) {
    if (!over?.movedDate) continue;
    if (over.movedDate < from || over.movedDate > to) continue;
    if (anchors.has(key)) continue;
    /* A key left behind by an edited rule is not an occurrence. */
    if (isAnchor(task, key)) anchors.add(key);
  }

  const out = [];
  for (const anchor of anchors) {
    const o = resolveOccurrence(task, anchor);
    /* Moved out of the window. */
    if (o.date < from || o.date > to) continue;
    out.push(o);
  }

  return out.sort(byWhen);
}

/** Every occurrence of every task in the window, in display order. */
export function expand(tasks, from, to, todayIso) {
  const out = [];
  for (const task of tasks) out.push(...occurrences(task, from, to, todayIso));
  return out.sort(byWhen);
}

/** Undated one-offs: the backlog. Oldest first (change-10) — the age of an
 *  item is the only thing arguing for doing something about it. */
export function backlog(tasks) {
  return tasks
    .filter((t) => !t.rule && t.date == null && !t.done)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
}

/* Kept so the module's own date helpers are exercised by the same import in
 * tests that build fixtures. */
export { parseISODate };
