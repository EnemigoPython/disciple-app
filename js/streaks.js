/* streaks.js — the number the app is named for.
 *
 * Pure. Takes a task and today's date, returns counts.
 *
 * TWO RULES, both from SPEC 5:
 *
 *   A streak counts consecutive OCCURRENCES, not days. A Mon/Wed/Fri task at
 *   streak 6 has hit two full weeks. Counting days would make a three-a-week
 *   habit look like a 43% failure.
 *
 *   It breaks at PERIOD END, not at the due moment. An untouched task today
 *   leaves yesterday's run standing until midnight passes — otherwise every
 *   streak in the app would read zero every morning, which is both useless
 *   and a lie.
 *
 * SKIPPED IS NEUTRAL. A skip neither breaks a run nor extends it. That is
 * what makes "skip" an honest action rather than a streak-saving cheat: you
 * get to say "not today" without being punished and without being rewarded.
 */

import { weekStart, monthStart, addDays } from './format.js';
import { anchorsBetween } from './recurrence.js';

/* Has this occurrence's period fully passed?
 *
 * Daily: a date before today. Weekly: a week that has ended. Monthly: a
 * month that has ended. Yearly: a year that has ended. Anything else is
 * still open, and an open occurrence is pending rather than missed. */
function elapsedTest(freq, todayIso) {
  switch (freq) {
    case 'weekly': {
      const thisWeek = weekStart(todayIso);
      return (date) => weekStart(date) < thisWeek;
    }
    case 'monthly': {
      const thisMonth = monthStart(todayIso);
      return (date) => monthStart(date) < thisMonth;
    }
    case 'yearly': {
      const thisYear = todayIso.slice(0, 4);
      return (date) => date.slice(0, 4) < thisYear;
    }
    default:
      return (date) => date < todayIso;
  }
}

const DONE = 'done';
const SKIPPED = 'skipped';
const MISSED = 'missed';
const PENDING = 'pending';

/** The whole series up to today, each occurrence labelled.
 *
 *  Anchors, not resolved dates: a moved session is still that session, and
 *  the rhythm of the series is what the streak measures. */
function series(task, todayIso) {
  const anchors = anchorsBetween(task.rule, task.rule.start, todayIso);
  const isElapsed = elapsedTest(task.rule.freq, todayIso);

  return anchors.map((date) => {
    const o = task.overrides?.[date] ?? {};
    const elapsed = isElapsed(date);
    let state;
    if (o.done) state = DONE;
    else if (o.skipped) state = SKIPPED;
    else state = elapsed ? MISSED : PENDING;
    return { date, state, elapsed };
  });
}

/** currentStreak, bestStreak and missedCount for one task.
 *
 *  Computed for any recurring task. The streakEnabled flag governs whether a
 *  view SHOWS the number, not whether it exists: turning tracking on should
 *  reveal the run already earned rather than starting from zero.
 *
 *  bestStreak is derived and exported but surfaced nowhere in v1 — see
 *  BUILD.md section 6. It has to be computed now because a run that has
 *  already passed cannot be recovered later. */
export function streaksFor(task, todayIso) {
  if (!task.rule?.start) {
    return { currentStreak: 0, bestStreak: 0, bestStreakEnd: null, missedCount: 0 };
  }

  const list = series(task, todayIso);

  /* --- current: walk back from the end ---------------------------------- */

  let current = 0;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const { state, elapsed } = list[i];
    if (state === DONE) { current += 1; continue; }
    if (state === SKIPPED) continue;              // neutral
    if (!elapsed) continue;                       // still open, not a failure
    break;                                        // elapsed and missed
  }

  /* --- best, and the day it ended on: one pass forward ------------------- */

  let best = 0;
  let bestEnd = null;
  let run = 0;
  for (const { date, state, elapsed } of list) {
    if (state === DONE) {
      run += 1;
      /* >= rather than >, so a run that MATCHES the best takes the date with
       * it. Having just equalled your best reads as "you did that again",
       * not as a date from a fortnight ago — and within a single run it is
       * what advances the end date day by day. */
      if (run >= best) { best = run; bestEnd = date; }
      continue;
    }
    if (state === SKIPPED || !elapsed) continue;  // neutral, as above
    run = 0;
  }

  const missedCount = list.filter((o) => o.state === MISSED).length;

  return { currentStreak: current, bestStreak: best, bestStreakEnd: bestEnd, missedCount };
}

/* ------------------------------------------------------- the open streak -- */

/** How many days in a row the app has been opened, counting back from today.
 *
 *  Same rule as a task streak, for the same reason: it BREAKS AT PERIOD END.
 *  A run ending yesterday still stands this morning, because today is not
 *  over. In practice opening the app records today, so today is nearly
 *  always present — but the streak must not read zero in the gap between
 *  midnight and the first launch of the day, and a stat that resets itself
 *  overnight is worse than no stat.
 *
 *  Takes the list and today rather than reading a clock, like everything
 *  else here. */
export function openStreak(opens, todayIso) {
  if (!Array.isArray(opens) || opens.length === 0) return 0;

  /* A set, so a day recorded twice counts once and the walk is O(1) a day. */
  const seen = new Set(opens);

  /* Start at today if it is there, otherwise at yesterday — anything later
   * than today came from a hand-edited file or a clock that moved, and must
   * not add to the count. */
  let cursor = seen.has(todayIso) ? todayIso : addDays(todayIso, -1);
  if (!seen.has(cursor)) return 0;

  let run = 0;
  while (seen.has(cursor)) {
    run += 1;
    cursor = addDays(cursor, -1);
  }
  return run;
}
