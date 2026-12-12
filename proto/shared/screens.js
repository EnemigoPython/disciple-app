// Screen assembly, shared by every direction.
//
// Same structure, same data, five stylesheets. Where a direction genuinely
// needs different markup it exports a replacement from its own overrides.js;
// so far none do — see spec/PROTOTYPES.md §5, "One markup, many reveals".

import { NOW, HOME, dayLabel, dayData } from '../data.js';
import {
  el, AppShell, Greeting, QuoteBlock, SectionHeader,
  BacklogLink, TaskList, CalendarHeader, AllDayStrip, HourGrid, FloatingPill,
} from './components.js';

export function HomeScreen() {
  const [overdue, today] = HOME.sections;

  const sections = [];

  if (overdue.items.length) {
    sections.push(
      el(
        'section',
        'home__section home__section--overdue',
        SectionHeader({ label: overdue.label, count: overdue.items.length }),
        // NOTE: the pinned swipe-revealed state (§7) is deliberately NOT shown
        // in round 1. Statically, a revealed row is either slid far enough to
        // clip its own title or padded until the title is a sliver — either
        // way the one overdue row reads as broken, which distracts from the
        // thing this round is actually judging. TaskRow still supports
        // { revealActions: true }; it returns in a later round.
        TaskList(overdue.items)
      )
    );
  }

  sections.push(
    el(
      'section',
      'home__section home__section--today',
      SectionHeader({ label: today.label, count: today.items.length + today.untimed.length }),
      TaskList(today.items),
      el('div', 'home__divider'),
      TaskList(today.untimed)
    )
  );

  const screen = el(
    'div',
    'home',
    Greeting({ text: HOME.greeting, dayLabel: NOW.dayLabel }),
    QuoteBlock(HOME.quote),
    ...sections,
    BacklogLink({ count: HOME.backlogCount })
  );

  return AppShell({ screen, tab: 'home' });
}

/* --------------------------------------------------------- calendar day --- */

export function DayScreen(offset = 0) {
  const isToday = offset === 0;
  const nowMin = isToday ? NOW.hour * 60 + NOW.minute : null;
  const { timed, untimed } = dayData(offset);

  // Only the pager moves when you swipe; the header and the floating pill
  // stay put. (The pill is position:fixed, and a transformed ancestor would
  // capture it, so it must live outside the pager.)
  const pager = el('div', 'day__pager', AllDayStrip(untimed), HourGrid({ items: timed, nowMin }));

  const screen = el(
    'div',
    'day',
    CalendarHeader({ title: dayLabel(offset), showToday: !isToday }),
    pager,
    FloatingPill({ active: 'day' })
  );

  return AppShell({ screen, tab: 'calendar' });
}

// Opens scrolled to the current hour, per SPEC §6.3. Behaviour rather than
// styling, but without it every variant opens on an empty 00:00 and the screen
// cannot be judged at all.
//
// Must run AFTER the variant stylesheet has applied: the grid's height comes
// from --hour-h, which each variant retunes, and the harness swaps stylesheets
// asynchronously. Measuring too early put R1 and R2 on the wrong hour.
export function placeDayScroll(root) {
  const outlet = root.querySelector('.app-outlet');
  const grid = root.querySelector('.day-grid');
  if (!outlet || !grid) return;

  const nowMin = NOW.hour * 60 + NOW.minute;
  const perMin = grid.getBoundingClientRect().height / (24 * 60);
  if (!perMin) return;

  // Put "now" about two and a half hours down the viewport, so there is
  // context above it as well as below.
  outlet.scrollTop = Math.max(0, (nowMin - 150) * perMin);
  outlet.dispatchEvent(new Event('scroll'));
}

export const SCREENS = {
  home: { label: 'Home', round: 1, build: HomeScreen },
  day: { label: 'Day', round: 2, build: DayScreen, afterMount: placeDayScroll, paged: true },
};
