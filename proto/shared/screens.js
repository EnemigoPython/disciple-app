// Screen assembly, shared by every direction.
//
// Same structure, same data, five stylesheets. Where a direction genuinely
// needs different markup it exports a replacement from its own overrides.js;
// so far none do — see spec/PROTOTYPES.md §5, "One markup, many reveals".

import {
  NOW, HOME, TAGS, BACKLOG, QUOTES, dayLabel, dayData,
  weekDays, weekLabel, monthWeeks, monthLabel,
} from '../data.js';
import {
  el, AppShell, Greeting, QuoteBlock, SectionHeader,
  BacklogLink, TaskList, CalendarHeader, AllDayStrip, HourGrid, FloatingPill,
  WeekGrid, MonthGrid, SettingsScreen, TagsScreen, TagEditor,
  BacklogScreen, ExportScreen, ImportScreen, QuotesScreen,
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

/* --- day scroll position -------------------------------------------------
 * Positions are handled as MINUTES rather than pixels. Pixels are only
 * meaningful for one variant at one density: swapping to a variant with a
 * different --hour-h would otherwise jump you to a different time of day.
 *
 * All of this must run AFTER the variant stylesheet has applied — the grid's
 * height comes from --hour-h and the harness swaps stylesheets asynchronously.
 * Measuring too early put R1 and R2 on the wrong hour. */

function gridMetrics(root) {
  const outlet = root.querySelector('.app-outlet');
  const grid = root.querySelector('.day-grid');
  if (!outlet || !grid) return null;

  const perMin = grid.getBoundingClientRect().height / (24 * 60);
  if (!perMin) return null;

  // Where the grid begins within the scrollable content — below the header,
  // the all-day strip and the top margin.
  const gridTop =
    grid.getBoundingClientRect().top -
    outlet.getBoundingClientRect().top +
    outlet.scrollTop;

  return { outlet, perMin, gridTop };
}

/** The minute of the day currently at the top of the viewport. */
export function readDayMinute(root) {
  const m = gridMetrics(root);
  return m ? (m.outlet.scrollTop - m.gridTop) / m.perMin : null;
}

export function scrollDayTo(root, minute) {
  const m = gridMetrics(root);
  if (!m) return;
  m.outlet.scrollTop = Math.max(0, m.gridTop + minute * m.perMin);
  m.outlet.dispatchEvent(new Event('scroll'));
}

/** Opens on the current hour, per SPEC §6.3. Used when ARRIVING at the
 *  screen — not when paging between days, which holds its position. */
export function placeDayScroll(root) {
  // Put "now" about two and a half hours down the viewport, so there is
  // context above it as well as below.
  scrollDayTo(root, NOW.hour * 60 + NOW.minute - 150);
}

export const SCREENS = {
  home: { label: 'Home', round: 1, build: HomeScreen },
  day: { label: 'Day', round: 2, build: DayScreen, afterMount: placeDayScroll, paged: true, rank: 0 },
};

/* ------------------------------------------------------ week and month --- */

export function WeekScreen(offset = 0) {
  const days = weekDays(offset);
  const isThisWeek = days.some((d) => d.isToday);
  const nowMin = isThisWeek ? NOW.hour * 60 + NOW.minute : null;

  const pager = el('div', 'day__pager', WeekGrid({ days, nowMin }));

  const screen = el(
    'div',
    'day week-screen',
    CalendarHeader({ title: weekLabel(offset), showToday: !isThisWeek }),
    pager,
    FloatingPill({ active: 'week' })
  );
  return AppShell({ screen, tab: 'calendar' });
}

export function MonthScreen(offset = 0) {
  const weeks = monthWeeks(offset);
  const isThisMonth = weeks.flat().some((d) => d.isToday && d.inMonth);

  const pager = el(
    'div',
    'day__pager',
    MonthGrid({ weeks, weekdayLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] })
  );

  const screen = el(
    'div',
    'day month-screen',
    CalendarHeader({ title: monthLabel(offset), showToday: !isThisMonth }),
    pager,
    FloatingPill({ active: 'month' })
  );
  return AppShell({ screen, tab: 'calendar' });
}

SCREENS.week = { label: 'Week', round: 3, build: WeekScreen, paged: true, rank: 1 };
SCREENS.month = { label: 'Month', round: 3, build: MonthScreen, paged: true, rank: 2 };

/* --------------------------------------------------- settings and tags --- */

export function SettingsPage() {
  return AppShell({ screen: el('div', 'settings-screen', SettingsScreen()), tab: 'settings' });
}

export function TagsPage() {
  return AppShell({
    screen: el('div', 'tags-screen', TagsScreen(Object.values(TAGS))),
    tab: 'settings',
  });
}

export function TagEditPage() {
  // Editing an existing tag, so the grid shows a current selection.
  return AppShell({
    screen: el('div', 'tagedit-screen', TagEditor(TAGS.health)),
    tab: 'settings',
  });
}

SCREENS.settings = { label: 'Settings', round: 7, build: SettingsPage };
SCREENS.tags = { label: 'Tags', round: 7, build: TagsPage };
SCREENS.tagedit = { label: 'Tag editor', round: 7, build: TagEditPage };

export function BacklogPage() {
  return AppShell({ screen: el('div', 'backlog-screen', BacklogScreen(BACKLOG)), tab: 'home' });
}
export function ExportPage() {
  return AppShell({ screen: el('div', 'io-screen', ExportScreen()), tab: 'settings' });
}
export function ImportPage() {
  return AppShell({ screen: el('div', 'io-screen', ImportScreen()), tab: 'settings' });
}
export function QuotesPage() {
  return AppShell({ screen: el('div', 'quotes-screen', QuotesScreen(QUOTES)), tab: 'settings' });
}

SCREENS.backlog = { label: 'Backlog', round: 9, build: BacklogPage };
SCREENS.export = { label: 'Export', round: 9, build: ExportPage };
SCREENS.import = { label: 'Import', round: 9, build: ImportPage };
SCREENS.quotes = { label: 'Quotations', round: 9, build: QuotesPage };
