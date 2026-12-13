// Frozen placeholder data for the visual prototypes.
// Never `new Date()` — see spec/PROTOTYPES.md §4. Nothing here may be mutated
// by a prototype; identical content is what makes the comparison honest.

export const NOW = {
  date: '2026-12-16',
  time: '18:42',
  weekday: 'Wednesday',
  dayLabel: 'Wednesday 16 December',
  hour: 18,
  minute: 42,
};

export const TAGS = {
  health: { id: 'tag_health', name: 'Health', icon: 'heart',     color: '#f0a04b' },
  work:   { id: 'tag_work',   name: 'Work',   icon: 'briefcase', color: '#5b8def' },
  home:   { id: 'tag_home',   name: 'Home',   icon: 'house',     color: '#46a758' },
  study:  { id: 'tag_study',  name: 'Study',  icon: 'book',      color: '#a66ddb' },
  admin:  { id: 'tag_admin',  name: 'Admin',  icon: 'file',      color: '#8a8a8a' },
  social: { id: 'tag_social', name: 'Social', icon: 'people',    color: '#e5484d' },
};

// state: 'pending' | 'done' | 'skipped'
// Every awkward case the components must survive is represented here on
// purpose: a wrapping title, two overlapping times, a skipped occurrence, a
// two-tag row, a four-figure-adjacent streak.

export const OVERDUE = [
  {
    id: 'o1', title: 'Call the dentist', state: 'pending',
    time: null, lengthMin: null, tags: [TAGS.admin], streak: null,
    overdueBy: '2 days ago',
  },
];

export const TIMED = [
  {
    id: 't1', title: 'Morning pages', state: 'done',
    time: '07:00', lengthMin: 20, tags: [TAGS.study], streak: 142,
  },
  {
    id: 't2', title: 'Standup', state: 'done',
    time: '08:30', lengthMin: 15, tags: [TAGS.work], streak: null,
  },
  {
    id: 't3', title: 'Physio exercises', state: 'done',
    time: '12:30', lengthMin: 20, tags: [TAGS.health], streak: 23,
  },
  {
    // A long block, added in round 2b. Without one, no task on the Day grid
    // is ever tall enough to earn a second line, so the progressive-detail
    // tiers could not be judged at all. Real days have two-hour blocks; the
    // dataset must contain the cases the design has to handle.
    id: 't8', title: 'Deep work — Q1 planning doc', state: 'pending',
    time: '14:00', lengthMin: 120, tags: [TAGS.work], streak: null,
    location: 'Library',
  },
  {
    id: 't4', title: 'Budget review', state: 'pending',
    time: '17:00', lengthMin: 30, tags: [TAGS.work, TAGS.admin], streak: null,
  },
  {
    id: 't5', title: 'Gym', state: 'pending',
    time: '18:30', lengthMin: 45, tags: [TAGS.health], streak: 11,
    location: 'Pure Gym',
  },
  {
    id: 't6', title: 'Call Mum', state: 'pending',
    time: '18:45', lengthMin: 20, tags: [TAGS.social], streak: null,
  },
  {
    id: 't7',
    title: 'Finish the chapter on deliberate practice and write up notes',
    state: 'pending',
    time: '21:00', lengthMin: 40, tags: [TAGS.study], streak: null,
  },
];

export const UNTIMED = [
  {
    id: 'u1', title: 'Water plants', state: 'pending',
    time: null, lengthMin: null, tags: [TAGS.home], streak: null,
  },
  {
    id: 'u2', title: 'Read 20 pages', state: 'done',
    time: null, lengthMin: null, tags: [TAGS.study], streak: 4,
  },
  {
    id: 'u3', title: 'Evening walk', state: 'skipped',
    time: null, lengthMin: 30, tags: [TAGS.health], streak: 7,
  },
];

/* --------------------------------------------------------------- day two --- */
/* A second day so the paging gesture has somewhere to go. Deliberately
 * different in shape from day one — lighter morning, a long afternoon block —
 * so a swipe visibly lands somewhere else rather than looking like a redraw.
 *
 * It also carries the cases the two edits in this pass need:
 *   90m  -> "1.5h"      150m -> "2.5h"      125m -> "125m" (no clean half)
 *   two tasks with NO tags, for the default spine colour. */

export const TIMED_2 = [
  {
    id: 'd2t1', title: 'Swim', state: 'done',
    time: '07:30', lengthMin: 45, tags: [TAGS.health], streak: 3,
    location: 'Leisure centre',
  },
  {
    id: 'd2t2', title: 'Collect parcel', state: 'pending',
    time: '10:00', lengthMin: 15, tags: [], streak: null,   // untagged
  },
  {
    id: 'd2t3', title: 'Team retro', state: 'pending',
    time: '11:00', lengthMin: 90, tags: [TAGS.work], streak: null,
  },
  {
    id: 'd2t4', title: 'Workshop — onboarding rewrite', state: 'pending',
    time: '14:00', lengthMin: 150, tags: [TAGS.work], streak: null,
    location: 'Room 3',
  },
  {
    id: 'd2t5', title: 'Dinner with Sam', state: 'pending',
    time: '19:00', lengthMin: 125, tags: [TAGS.social], streak: null,
  },
  {
    // Deliberately the nastiest slot on the grid: starts ten minutes before
    // midnight and runs past it. Tests that a block near the end of the day
    // still has room to render, and that one crossing midnight is clamped
    // rather than running off the bottom. Untagged too, so it exercises the
    // default spine colour at the same time.
    id: 'd2t6', title: 'Lock up and set the alarm', state: 'pending',
    time: '23:50', lengthMin: 30, tags: [], streak: null,
  },
];

export const UNTIMED_2 = [
  {
    id: 'd2u1', title: 'Reply to the landlord', state: 'pending',
    time: null, lengthMin: null, tags: [TAGS.admin], streak: null,
  },
  {
    id: 'd2u2', title: 'Morning pages', state: 'pending',
    time: null, lengthMin: 20, tags: [TAGS.study], streak: 142,
  },
];

/* Paging alternates between these two for as long as you keep swiping. */
export const DAYS = [
  { timed: TIMED, untimed: UNTIMED },
  { timed: TIMED_2, untimed: UNTIMED_2 },
];

/* Labels keep counting, so the dates stay plausible however far you go.
 * `Date` is used for formatting only — never for scheduling logic (SPEC §2.4). */
const BASE = new Date(2026, 11, 16, 12); // the frozen Wednesday, at noon
// Noon, so adding days can never land on a DST boundary and shift the date.

export function dayLabel(offset) {
  const d = new Date(BASE);
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
}

export function dayData(offset) {
  return DAYS[((offset % DAYS.length) + DAYS.length) % DAYS.length];
}

export const QUOTE = {
  text: 'The obstacle is the way.',
  author: 'Marcus Aurelius',
};

export const BACKLOG_COUNT = 3;

export const GREETING = 'Good evening'; // 18:42 — derived once, frozen

// Convenience: the whole of Home in render order.
export const HOME = {
  greeting: GREETING,
  quote: QUOTE,
  sections: [
    { key: 'overdue', label: 'Overdue', items: OVERDUE },
    { key: 'today', label: 'Today', items: TIMED, untimed: UNTIMED },
  ],
  backlogCount: BACKLOG_COUNT,
};

/* ======================================================= week and month ====
 * Day gave us two hand-authored days. Week needs seven and Month needs
 * thirty-five, which is past the point where authoring each one by hand is
 * useful — so the rest of the month comes from a SEEDED generator.
 *
 * It is still frozen data: the seed is fixed, there is no Math.random, and it
 * produces byte-identical output on every run and every device. The two
 * authored days are spliced in at their real dates, so the week containing
 * today shows the real content and the rest is plausible filler around it. */

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAG_LIST = Object.values(TAGS);
const TITLES = [
  'Stand-up', 'Review PRs', 'Physio', 'Groceries', 'Run', 'Call Dad',
  'Invoices', 'Reading', 'Meal prep', 'Sprint planning', 'Laundry',
  'Guitar practice', 'Budget', 'Stretch', 'Inbox zero', 'Walk',
];

const key = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const AUTHORED = { '2026-12-16': TIMED, '2026-12-17': TIMED_2 };

/** Deterministic occurrences for any date. */
export function itemsFor(date) {
  const k = key(date);
  if (AUTHORED[k]) return AUTHORED[k];

  const r = rng(date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate());
  const weekend = date.getDay() === 0 || date.getDay() === 6;
  const count = Math.floor(r() * (weekend ? 3 : 5)) + (weekend ? 0 : 1);

  const out = [];
  let minute = 7 * 60 + Math.floor(r() * 120);
  for (let i = 0; i < count; i++) {
    const lengthMin = [15, 20, 30, 45, 60, 90][Math.floor(r() * 6)];
    out.push({
      id: `${k}-${i}`,
      title: TITLES[Math.floor(r() * TITLES.length)],
      state: date < BASE ? 'done' : 'pending',
      time: `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`,
      lengthMin,
      tags: [TAG_LIST[Math.floor(r() * TAG_LIST.length)]],
      streak: null,
    });
    minute += lengthMin + 30 + Math.floor(r() * 180);
    if (minute > 21 * 60) break;
  }
  return out;
}

/** The seven days of the week containing `offset` days from today (Mon-first). */
export function weekDays(offset = 0) {
  const anchor = new Date(BASE);
  anchor.setDate(anchor.getDate() + offset);
  const mondayDelta = (anchor.getDay() + 6) % 7;
  const monday = new Date(anchor);
  monday.setDate(monday.getDate() - mondayDelta);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return {
      date: d,
      key: key(d),
      offset: offset - mondayDelta + i,   // tapping a header jumps here
      label: d.toLocaleDateString('en-GB', { weekday: 'short' }),
      dayOfMonth: d.getDate(),
      isToday: key(d) === key(BASE),
      items: itemsFor(d),
    };
  });
}

/** Six weeks covering the month containing `offset`, Mon-first. */
export function monthWeeks(offset = 0) {
  const anchor = new Date(BASE);
  anchor.setDate(anchor.getDate() + offset);
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const start = new Date(first);
  start.setDate(start.getDate() - ((first.getDay() + 6) % 7));

  return Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + w * 7 + i);
      const items = itemsFor(d);
      return {
        date: d,
        key: key(d),
        offset: offsetOf(d),              // tapping a cell jumps here
        dayOfMonth: d.getDate(),
        inMonth: d.getMonth() === anchor.getMonth(),
        isToday: key(d) === key(BASE),
        items,
        // Total committed minutes, as a 0-1 share of a 10-hour day. Variants
        // that render load or heat read this; the rest ignore it.
        load: Math.min(1, items.reduce((s, t) => s + (t.lengthMin || 30), 0) / 600),
      };
    })
  );
}

export function monthLabel(offset = 0) {
  const d = new Date(BASE);
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

export function weekLabel(offset = 0) {
  const days = weekDays(offset);
  const a = days[0].date, b = days[6].date;
  const fmt = (d, withMonth) =>
    d.toLocaleDateString('en-GB', withMonth ? { day: 'numeric', month: 'short' } : { day: 'numeric' });
  return `${fmt(a, a.getMonth() !== b.getMonth())} – ${fmt(b, true)}`;
}

/* --- anchor arithmetic ---------------------------------------------------
 * All three calendar views read ONE anchor, a day offset from BASE. Day shows
 * that day, Week the week containing it, Month the month containing it — so
 * switching views is automatically in sync and needs no conversion.
 *
 * Going to a FINER view snaps the anchor to the start of the period you were
 * looking at: month -> week gives the first week of that month, week -> day
 * the first day of that week. Going coarser needs no snap, because the
 * containing period already contains the anchor. */

export function offsetToDate(offset) {
  const d = new Date(BASE);
  d.setDate(d.getDate() + offset);
  return d;
}

export function offsetOf(date) {
  const a = new Date(BASE);
  const b = new Date(date);
  b.setHours(12, 0, 0, 0);
  return Math.round((b - a) / 86400000);
}

export function startOfWeekOffset(offset) {
  const d = offsetToDate(offset);
  return offset - ((d.getDay() + 6) % 7);   // Monday-first
}

export function startOfMonthOffset(offset) {
  const d = offsetToDate(offset);
  return offset - (d.getDate() - 1);
}

export function addMonthsOffset(offset, n) {
  const d = offsetToDate(offset);
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  return offsetOf(d);
}

/* ------------------------------------------- backlog and quotations ----- */
/* Undated tasks. Deliberately a mix: a couple that are nearly real tasks and
 * a couple that are really notes-to-self, because that is what a backlog
 * silts up with and the screen has to survive it. The ages matter — an old
 * item is the only thing on that screen arguing for action. */

export const BACKLOG = [
  { id: 'b1', title: 'Book the dentist for a check-up', state: 'pending',
    date: null, time: null, lengthMin: null, tags: [TAGS.health], streak: null, age: '3 weeks' },
  { id: 'b2', title: 'Research standing desks', state: 'pending',
    date: null, time: null, lengthMin: 45, tags: [TAGS.home], streak: null, age: '2 weeks' },
  { id: 'b3', title: 'Reply to Tom about the weekend', state: 'pending',
    date: null, time: null, lengthMin: null, tags: [TAGS.social], streak: null, age: '6 days' },
  { id: 'b4', title: 'Sort out the loft — boxes, old cables, the lot', state: 'pending',
    date: null, time: null, lengthMin: 120, tags: [TAGS.home], streak: null, age: '5 days' },
  { id: 'b5', title: 'Renew car insurance', state: 'pending',
    date: null, time: null, lengthMin: 30, tags: [TAGS.admin], streak: null, age: '2 days' },
  { id: 'b6', title: 'Read that article on deliberate practice', state: 'pending',
    date: null, time: null, lengthMin: null, tags: [TAGS.study], streak: null, age: 'yesterday' },
];

/* The seeded Marcus Aurelius line (change-2) plus a few more, including one
 * long enough to wrap and one with no author. */
export const QUOTES = [
  { id: 'q1', text: 'The obstacle is the way.', author: 'Marcus Aurelius' },
  { id: 'q2', text: 'We are what we repeatedly do. Excellence, then, is not an act but a habit.', author: 'Will Durant' },
  { id: 'q3', text: 'Discipline equals freedom.', author: 'Jocko Willink' },
  { id: 'q4', text: 'Start where you are. Use what you have. Do what you can.', author: 'Arthur Ashe' },
  { id: 'q5', text: 'Not today.', author: null },
];
