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
const BASE = new Date(2026, 11, 16); // the frozen Wednesday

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
