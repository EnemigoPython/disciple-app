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

import { weekStart, monthStart } from './format.js';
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
    return { currentStreak: 0, bestStreak: 0, missedCount: 0 };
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

  /* --- best: one pass forward ------------------------------------------- */

  let best = 0;
  let run = 0;
  for (const { state, elapsed } of list) {
    if (state === DONE) { run += 1; if (run > best) best = run; continue; }
    if (state === SKIPPED || !elapsed) continue;  // neutral, as above
    run = 0;
  }

  const missedCount = list.filter((o) => o.state === MISSED).length;

  return { currentStreak: current, bestStreak: best, missedCount };
}
