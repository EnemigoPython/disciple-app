/* format.js — dates, durations and the words around them.
 *
 * Pure. No DOM, no window, no Date.now(). Anything that needs "now" takes it
 * as an argument, which is what lets node --test drive this with a fixed
 * clock instead of waiting for midnight.
 *
 * THE RULE THAT MATTERS: a date in this app is a local civil date, written
 * "YYYY-MM-DD". It never passes through UTC. toISOString() is banned in this
 * file — it would shift a date by a day for half the world's offsets, and the
 * app has no business knowing what instant a day began at. Where a Date is
 * needed for calendar arithmetic it is built from local components, and the
 * components are what get read back out.
 */

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                     'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June',
                    'July', 'August', 'September', 'October', 'November',
                    'December'];

const pad = (n) => String(n).padStart(2, '0');

/* ---------------------------------------------------------- date <-> iso -- */

/** A local Date -> "YYYY-MM-DD", read off the local clock. */
export function toISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "YYYY-MM-DD" -> a local Date at midday.
 *
 * Midday, not midnight: on a spring-forward day some zones have no 00:00, and
 * a midnight Date can land on the previous day. Noon is never missing. */
export function parseISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

/** Is this a well-formed, real calendar date? "2026-02-31" is not. */
export function isISODate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  return toISODate(parseISODate(v)) === v;
}

/* ----------------------------------------------------------- date math --- */

/** n days later (or earlier). Via date components, so DST cannot eat a day. */
export function addDays(iso, n) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

/** Civil days from a to b. A count of dates, not of elapsed hours. */
export function daysBetween(a, b) {
  const DAY = 86400000;
  /* Both ends are at midday local, so the gap is always within a couple of
   * hours of a whole number of days even across a DST change. */
  return Math.round((parseISODate(b) - parseISODate(a)) / DAY);
}

/** 0 = Sunday … 6 = Saturday, matching rule.byWeekday in the schema. */
export function isoWeekday(iso) {
  return parseISODate(iso).getDay();
}

/** The Monday of this date's week. Week start is fixed at Monday (change-7),
 *  so a Sunday belongs to the week that has just ended. */
export function weekStart(iso) {
  const wd = isoWeekday(iso);
  return addDays(iso, wd === 0 ? -6 : 1 - wd);
}

/** The first of the month, n months away. Walking by month on the 1st rather
 *  than on the original day, because "a month after the 31st" has no answer
 *  and month navigation never needs one. */
export function monthStart(iso, n = 0) {
  const [y, m] = iso.split('-').map(Number);
  const total = (y * 12) + (m - 1) + n;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}-01`;
}

/** How many days this month has. 31 in January, 29 in a leap February. */
export function daysInMonth(iso) {
  const [y, m] = iso.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/* ------------------------------------------------------------- durations -- */

/** 45m under the hour; 2h / 2.5h when it lands on a half hour; otherwise
 *  minutes. Lifted from the prototype unchanged — it was reviewed on a
 *  phone and 125m is deliberately not "2.1h". */
export function formatDuration(min) {
  if (min == null) return null;
  if (min < 60) return `${min}m`;
  if (min % 30 === 0) {
    const hours = min / 60;
    return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;
  }
  return `${min}m`;
}

/* ------------------------------------------------------------------ time -- */

/** "18:30" -> 1110. null passes through. */
export function minutesFromTime(t) {
  if (t == null) return null;
  const [h, m] = t.split(':').map(Number);
  return (h * 60) + m;
}

/** 1110 -> "18:30". Fixed 24h (change-7). */
export function timeFromMinutes(min) {
  if (min == null) return null;
  return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
}

/* ---------------------------------------------------------------- labels -- */

/** "Wed 16 Dec" — the form every screen in the prototype used. No leading
 *  zero on the day, because it was set in a serif at display size. */
export function dayLabel(iso) {
  const d = parseISODate(iso);
  return `${DAY_NAMES[d.getDay()]} ${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
}

/** "16 Dec", or "3 Nov 2025" when it is not the current year.
 *
 *  For a date that has to fit a column rather than head a screen: no
 *  weekday, and the year only when its absence would mislead. A best streak
 *  set last year is a different claim from one set in March. */
export function shortDate(iso, todayIso) {
  if (!iso) return null;
  const d = parseISODate(iso);
  const stem = `${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
  return iso.slice(0, 4) === todayIso.slice(0, 4) ? stem : `${stem} ${d.getFullYear()}`;
}

/** "December 2026". The year is always there: a calendar without it makes
 *  you count the swipes back. */
export function monthLabel(iso) {
  const d = parseISODate(iso);
  return `${MONTH_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function monthShort(iso) {
  return MONTH_SHORT[parseISODate(iso).getMonth()];
}

export function dayName(iso) {
  return DAY_NAMES[isoWeekday(iso)];
}

/** Morning until noon, afternoon until six, evening after. */
export function greeting(now) {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/** How long a backlog item has been sitting there. The only thing on that
 *  screen arguing for doing something about it (change-10), so it reads as
 *  plain language rather than a date. */
export function relativeAge(iso, todayIso) {
  const days = daysBetween(iso, todayIso);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days`;
  const weeks = Math.floor(days / 7);
  return weeks === 1 ? '1 week' : `${weeks} weeks`;
}
