/* select.js — what each screen needs, read off the document.
 *
 * Pure: takes the document and a date, returns presented view models. No
 * DOM, no clock. The views call these and render; they never walk the
 * document themselves.
 *
 * Every function here takes `todayIso` rather than reading a clock, for the
 * same reason the engine does: it makes a render deterministic for a given
 * day, and it makes all of this testable.
 */

import {
  addDays, weekStart, monthStart, daysInMonth, dayName, dayLabel, monthShort,
  relativeAge, isoWeekday, isISODate,
} from './format.js';
import { expand, occurrences, backlog } from './recurrence.js';
import { present, presentBacklog, tagIndex } from './present.js';

/* How full a day has to be to read as fully loaded, for the month grid's
 * --load. Ten hours of commitments is a day with nothing left in it. */
const FULL_DAY_MIN = 600;

/** Presented occurrences for one date, split the way every screen wants
 *  them: timed items on the grid, untimed ones in a strip or a list. */
export function dayItems(doc, date, todayIso) {
  const tagsById = tagIndex(doc.tags);
  const byId = new Map(doc.tasks.map((t) => [t.id, t]));

  const items = expand(doc.tasks, date, date, todayIso)
    .map((o) => present(o, { tagsById, task: byId.get(o.taskId), todayIso }));

  return {
    timed: items.filter((i) => i.time),
    untimed: items.filter((i) => !i.time),
    all: items,
  };
}

/** Home. Overdue one-offs, then today, then the backlog count.
 *
 *  Overdue shows only incomplete ONE-OFFS: a missed recurring occurrence
 *  never accumulates (SPEC 4.3), because a daily task you skipped for a
 *  fortnight would otherwise bury everything else under fourteen rows of
 *  guilt. */
export function homeSections(doc, todayIso, { overdueWindowDays = 365 } = {}) {
  const tagsById = tagIndex(doc.tags);
  const byId = new Map(doc.tasks.map((t) => [t.id, t]));

  const from = addDays(todayIso, -overdueWindowDays);
  const overdue = expand(doc.tasks, from, addDays(todayIso, -1), todayIso)
    .filter((o) => o.isOverdue && !o.skipped)
    .map((o) => present(o, { tagsById, task: byId.get(o.taskId), todayIso }));

  /* Skipped occurrences are emitted by the engine so the DAY view can show
   * them struck through, but Home is the list of what is still to do and a
   * skip is a decision already taken (SPEC 4.1). */
  const today = dayItems(doc, todayIso, todayIso);
  const live = (list) => list.filter((i) => i.state !== 'skipped');

  return {
    overdue: overdue.filter((i) => i.state !== 'skipped'),
    timed: live(today.timed),
    untimed: live(today.untimed),
    backlogCount: backlog(doc.tasks).length,
  };
}

/** The backlog: undated, incomplete one-offs, oldest first (change-10). */
export function backlogItems(doc, todayIso) {
  const tagsById = tagIndex(doc.tags);
  return backlog(doc.tasks).map((task) => presentBacklog(task, {
    tagsById,
    todayIso,
    age: ageOf(task, todayIso),
  }));
}

/** How long this has been sitting there, or null if the document cannot say.
 *
 *  createdAt is not something validateDocument insists on — its absence is
 *  not a correctness problem for the document — but a file written by hand
 *  for import is exactly where it goes missing. Showing no age is honest;
 *  inventing one, or throwing, is not. */
function ageOf(task, todayIso) {
  const created = typeof task.createdAt === 'string' ? task.createdAt.slice(0, 10) : null;
  return created && isISODate(created) ? relativeAge(created, todayIso) : null;
}

/** Seven days, Monday first (change-7), for the week grid. */
export function weekDays(doc, anchorDate, todayIso) {
  const monday = weekStart(anchorDate);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    const { timed } = dayItems(doc, date, todayIso);
    return {
      date,
      label: dayName(date),
      dayOfMonth: Number(date.slice(8, 10)),
      isToday: date === todayIso,
      items: timed,
    };
  });
}

/** Six rows of seven covering the month containing the anchor.
 *
 *  Always six, never five: a grid that changes height as you page makes the
 *  whole screen jump, and the sixth row is empty often enough that its
 *  absence would be the thing you noticed. */
export function monthWeeks(doc, anchorDate, todayIso) {
  const first = monthStart(anchorDate);
  const start = addDays(first, -((isoWeekday(first) + 6) % 7));
  const month = first.slice(0, 7);

  return Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const date = addDays(start, (w * 7) + i);
      const { all } = dayItems(doc, date, todayIso);
      const minutes = all.reduce((sum, t) => sum + (t.lengthMin ?? 30), 0);
      return {
        date,
        dayOfMonth: Number(date.slice(8, 10)),
        inMonth: date.slice(0, 7) === month,
        isToday: date === todayIso,
        items: all,
        load: Math.min(1, minutes / FULL_DAY_MIN),
      };
    }));
}

/* ---------------------------------------------------------------- labels -- */

export const dayTitle = (date) => dayLabel(date);

/** "14 – 20 Dec", with the month repeated only when the week straddles two. */
export function weekTitle(anchorDate) {
  const a = weekStart(anchorDate);
  const b = addDays(a, 6);
  const dayNum = (d) => String(Number(d.slice(8, 10)));
  const sameMonth = a.slice(0, 7) === b.slice(0, 7);
  const left = sameMonth ? dayNum(a) : `${dayNum(a)} ${monthShort(a)}`;
  return `${left} – ${dayNum(b)} ${monthShort(b)}`;
}

/** One occurrence by task and anchor, for the editor. */
export function occurrenceAt(doc, taskId, anchorDate, todayIso) {
  const task = doc.tasks.find((t) => t.id === taskId);
  if (!task) return null;
  const list = occurrences(task, anchorDate, anchorDate, todayIso);
  return list.find((o) => o.anchorDate === anchorDate) ?? list[0] ?? null;
}

export { daysInMonth };
