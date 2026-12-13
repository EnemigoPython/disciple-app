/* components.js — the shared markup.
 *
 * Ported from the prototype's components.js. THE CLASS NAMES ARE A CONTRACT:
 * nine reviewed stylesheets select on them, so they are not up for tidying.
 * What changed is where the data comes from — real occurrences rather than a
 * frozen fixture — and that the layout maths now lives in layout.js.
 *
 * Still free of layout opinions. Anything visual belongs in a stylesheet.
 */

import { el, btn } from './dom.js';
import { formatDuration } from './format.js';
import { layoutDay } from './layout.js';
import { NavIcon, TagIcon, CheckIcon, FlameIcon } from './icons.js';

/* ---------------------------------------------------------------- shell --- */

export function AppShell({ screen, tab = 'home', bottomBar = true }) {
  const outlet = el('main', 'app-outlet', screen);
  const shell = el('div', 'app-shell', outlet);
  if (bottomBar) shell.append(BottomBar({ active: tab }));
  return shell;
}

export function BottomBar({ active }) {
  /* Five tabs since 1.0.1. "Stats" rather than "Statistics": at a fifth of
   * 360px the longer word has nowhere to go, and the screen it opens says
   * Statistics at the top. */
  const items = [
    ['home', 'Home'],
    ['calendar', 'Calendar'],
    ['create', 'New'],
    ['stats', 'Stats'],
    ['settings', 'Settings'],
  ];
  return el('nav', 'bottom-bar', items.map(([key, label]) => {
    const tab = el('button', `bottom-bar__tab${key === active ? ' is-active' : ''}`,
      el('span', 'bottom-bar__icon', NavIcon(key)),
      el('span', 'bottom-bar__label', label));
    tab.type = 'button';
    if (key === 'create') tab.dataset.create = '';
    else tab.dataset.nav = key;
    return tab;
  }));
}

/* ----------------------------------------------------------------- home --- */

export function Greeting({ text, dayLabel }) {
  return el('header', 'greeting',
    el('h1', 'greeting__text', text),
    el('p', 'greeting__day', dayLabel));
}

export function QuoteBlock({ text, author }) {
  return el('figure', 'quote',
    el('blockquote', 'quote__text', text),
    author && el('figcaption', 'quote__author', author));
}

export function SectionHeader({ label, count }) {
  return el('h2', 'section-header',
    el('span', 'section-header__label', label),
    count != null && el('span', 'section-header__count', count));
}

export function BacklogLink({ count }) {
  return btn('backlog-link',
    [el('span', 'backlog-link__count', count),
     el('span', 'backlog-link__label', 'unscheduled')],
    { goto: 'backlog' });
}

/* ------------------------------------------------------------- task row --- */

/* Emits everything: checkbox, time, title, length, location, tag dot AND tag
 * name, streak badge. Each stylesheet hides what it does not want. */
export function TaskRow(item) {
  const row = el('li', `task-row is-${item.state}`);
  row.dataset.taskId = item.taskId;
  if (item.anchorDate) row.dataset.anchor = item.anchorDate;
  if (item.tags.length) row.style.setProperty('--tag-color', item.tags[0].color);

  const check = btn('task-row__check', el('span', 'task-row__check-mark', CheckIcon()));
  check.setAttribute('aria-label', item.state === 'done' ? 'Mark not done' : 'Complete');

  const time = el('span', 'task-row__time',
    item.time ? item.time : el('span', 'task-row__time-dash', '—'));

  const meta = el('span', 'task-row__meta',
    item.lengthMin != null && el('span', 'task-row__length', formatDuration(item.lengthMin)),
    item.location && el('span', 'task-row__location', item.location),
    item.overdueBy && el('span', 'task-row__overdue', item.overdueBy));

  const tags = el('span', 'task-row__tags', item.tags.map((tag) => TagToken(tag)));

  const body = el('span', 'task-row__body',
    el('span', 'task-row__title', item.title),
    el('span', 'task-row__sub', tags, meta));

  row.append(check, time, body,
    item.streak != null ? StreakBadge({ count: item.streak }) : '');
  return row;
}

export function TagToken(tag) {
  const token = el('span', 'tag',
    el('span', 'tag__dot'),
    el('span', 'tag__icon', TagIcon(tag.icon)),
    el('span', 'tag__name', tag.name));
  token.style.setProperty('--tag-color', tag.color);
  token.dataset.tag = tag.id;
  return token;
}

export function StreakBadge({ count }) {
  return el('span', 'streak',
    el('span', 'streak__mark', FlameIcon()),
    el('span', 'streak__count', count));
}

export function TaskList(items) {
  return el('ul', 'task-list', items.map((t) => TaskRow(t)));
}

/* ------------------------------------------------------- calendar: day --- */

export function CalendarHeader({ title, showToday = true }) {
  const head = el('header', 'cal-head', el('h1', 'cal-head__title', title));
  if (showToday) head.append(btn('cal-head__today', 'Today'));
  return head;
}

export function AllDayStrip(items) {
  if (!items.length) return '';
  return el('div', 'allday',
    el('span', 'allday__label', 'All day'),
    el('ul', 'allday__list', items.map((t) => {
      const chip = el('li', `allday__item is-${t.state}`,
        el('span', 'allday__dot'),
        el('span', 'allday__title', t.title));
      chip.dataset.taskId = t.taskId;
      if (t.anchorDate) chip.dataset.anchor = t.anchorDate;
      if (t.tags.length) chip.style.setProperty('--tag-color', t.tags[0].color);
      return chip;
    })));
}

const DAY_END = 24 * 60;

function TimeBlock({ occurrence: item, start, end, col, cols, overnight }) {
  const block = el('li', `time-block is-${item.state}${overnight ? ' is-overnight' : ''}`);
  block.dataset.taskId = item.taskId;
  block.dataset.anchor = item.anchorDate;
  block.style.setProperty('--start', start);
  block.style.setProperty('--dur', end - start);
  block.style.setProperty('--col', col);
  block.style.setProperty('--cols', cols);
  if (item.tags.length) block.style.setProperty('--tag-color', item.tags[0].color);

  block.append(
    el('span', 'time-block__bar'),
    el('span', 'time-block__body',
      el('span', 'time-block__title', item.title),
      el('span', 'time-block__meta',
        el('span', 'time-block__time', item.time),
        item.lengthMin != null && el('span', 'time-block__length', formatDuration(item.lengthMin)),
        item.location && el('span', 'time-block__location', item.location)),
      el('span', 'time-block__tags', item.tags.map((tag) => TagToken(tag)))),
    item.streak != null ? StreakBadge({ count: item.streak }) : '');
  return block;
}

export function HourGrid({ items, nowMin, nowLabel }) {
  const hours = el('div', 'hours', Array.from({ length: 24 }, (_, h) =>
    el('div', 'hours__row',
      el('span', 'hours__label', `${String(h).padStart(2, '0')}:00`),
      el('span', 'hours__rule'))));

  const blocks = el('ul', 'blocks', layoutDay(items).map(TimeBlock));

  /* No now-line on a day that is not today — a red rule at 18:42 on Thursday
   * would be stating something false. */
  let now = '';
  if (nowMin != null) {
    now = el('div', 'now',
      el('span', 'now__dot'),
      el('span', 'now__rule'),
      el('span', 'now__time', nowLabel));
    now.style.setProperty('--start', nowMin);
  }

  return el('div', 'day-grid', hours, blocks, now);
}

export function FloatingPill({ active = 'day' }) {
  return el('div', 'pill', [['day', 'D'], ['week', 'W'], ['month', 'M']].map(([key, label]) =>
    btn(`pill__btn${key === active ? ' is-on' : ''}`, label, { view: key })));
}

/* ------------------------------------------------------ calendar: week --- */

/* Seven day columns over one shared hour axis. A block carries --start and
 * --dur and a day carries its index, so the stylesheet decides the axis. */
export function WeekGrid({ days, nowMin }) {
  const axis = el('div', 'week__axis', Array.from({ length: 24 }, (_, h) =>
    el('div', 'week__hour', el('span', 'week__hour-label', String(h).padStart(2, '0')))));

  /* ONE sticky row, not seven sticky column heads. Seven independently stuck
   * elements can disagree by a sub-pixel as the scroller moves, which is what
   * made the dates look like they drifted. One element cannot. */
  const headRow = el('div', 'week__headrow', days.map((day) => {
    const h = btn(`week__head${day.isToday ? ' is-today' : ''}`,
      [el('span', 'week__wd', day.label), el('span', 'week__dom', day.dayOfMonth)],
      { date: day.date });
    return h;
  }));

  const cols = days.map((day, i) => {
    const col = el('div', `week__day${day.isToday ? ' is-today' : ''}`);
    col.dataset.index = i;
    col.dataset.date = day.date;
    col.style.setProperty('--day', i);

    col.append(el('div', 'week__items',
      layoutDay(day.items, { hourHeight: 34 }).map(({ occurrence: item, start, end, col: c, cols: n }) => {
        const b = el('div', `week__block is-${item.state}`);
        b.dataset.taskId = item.taskId;
        b.dataset.anchor = item.anchorDate;
        b.style.setProperty('--start', start);
        b.style.setProperty('--dur', end - start);
        b.style.setProperty('--col', c);
        b.style.setProperty('--cols', n);
        if (item.tags.length) b.style.setProperty('--tag-color', item.tags[0].color);
        b.append(
          el('span', 'week__bar'),
          el('span', 'week__title', item.title),
          el('span', 'week__time', item.time));
        return b;
      })));

    if (day.isToday && nowMin != null) {
      const n = el('div', 'week__now');
      n.style.setProperty('--start', nowMin);
      col.append(n);
    }
    return col;
  });

  const body = el('div', 'week__body', axis, el('div', 'week__days', cols));
  const grid = el('div', 'week', headRow, body);
  if (nowMin != null) grid.style.setProperty('--now', nowMin);
  return grid;
}

/* ----------------------------------------------------- calendar: month --- */

/* Nine marks before overflow — a full 3x3 block. One row of four was
 * throwing away vertical space the cell had going spare. */
const MAX_MARKS = 9;

export function MonthGrid({ weeks, weekdayLabels }) {
  const head = el('div', 'month__head', weekdayLabels.map((w) => el('span', 'month__wd', w)));

  const body = el('div', 'month__body', weeks.map((week) =>
    el('div', 'month__week', week.map((d) => {
      const cell = el('div',
        `month__day${d.inMonth ? '' : ' is-outside'}${d.isToday ? ' is-today' : ''}`);
      cell.dataset.date = d.date;
      cell.style.setProperty('--load', d.load.toFixed(3));
      cell.style.setProperty('--count', d.items.length);
      if (d.items.length) {
        cell.style.setProperty('--tag-color', d.items[0].tags[0]?.color || 'var(--tag-default)');
      }

      const marks = el('div', 'month__marks', d.items.slice(0, MAX_MARKS).map((t) => {
        const m = el('span', `month__mark is-${t.state}`);
        m.style.setProperty('--dur', t.lengthMin ?? 30);
        if (t.tags.length) m.style.setProperty('--tag-color', t.tags[0].color);
        return m;
      }));

      cell.append(
        el('span', 'month__num', d.dayOfMonth),
        marks,
        d.items.length > MAX_MARKS
          ? el('span', 'month__more', `+${d.items.length - MAX_MARKS}`)
          : '',
        el('span', 'month__count', d.items.length || ''));
      return cell;
    }))));

  return el('div', 'month', head, body);
}
