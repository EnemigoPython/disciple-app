// Shared structural components for the prototypes.
//
// These emit a SUPERSET of the markup each direction might want, with stable
// class hooks and no styling decisions of their own. A direction's stylesheet
// decides what is visible: P4 reveals tag names, P1 keeps only the dot, P5
// turns the dot into a full-bleed edge. See spec/PROTOTYPES.md §5.
//
// Keep this free of layout opinions. If you find yourself wanting a style here,
// it belongs in a stylesheet.

export function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

/* ---------------------------------------------------------------- shell --- */

export function AppShell({ screen, tab = 'home', bottomBar = true }) {
  const outlet = el('main', 'app-outlet', screen);
  const shell = el('div', 'app-shell', outlet);
  if (bottomBar) shell.append(BottomBar({ active: tab }));
  return shell;
}

export function BottomBar({ active }) {
  const items = [
    ['home', 'Home'],
    ['calendar', 'Calendar'],
    ['create', 'New'],
    ['settings', 'Settings'],
  ];
  return el(
    'nav',
    'bottom-bar',
    items.map(([key, label]) => {
      const tab = el(
        'button',
        `bottom-bar__tab${key === active ? ' is-active' : ''}`,
        el('span', 'bottom-bar__icon', NavIcon(key)),
        el('span', 'bottom-bar__label', label)
      );
      tab.type = 'button';
      // The harness delegates on this; see its nav handler.
      if (key === 'create') tab.dataset.create = '';
      else tab.dataset.nav = key;
      return tab;
    })
  );
}

/* ----------------------------------------------------------------- home --- */

export function Greeting({ text, dayLabel }) {
  return el(
    'header',
    'greeting',
    el('h1', 'greeting__text', text),
    el('p', 'greeting__day', dayLabel)
  );
}

export function QuoteBlock({ text, author }) {
  return el(
    'figure',
    'quote',
    el('blockquote', 'quote__text', text),
    author && el('figcaption', 'quote__author', author)
  );
}

export function SectionHeader({ label, count }) {
  return el(
    'h2',
    'section-header',
    el('span', 'section-header__label', label),
    count != null && el('span', 'section-header__count', count)
  );
}

export function BacklogLink({ count }) {
  const link = el(
    'button',
    'backlog-link',
    el('span', 'backlog-link__count', count),
    el('span', 'backlog-link__label', 'unscheduled')
  );
  link.type = 'button';
  return link;
}

/* ------------------------------------------------------------- task row --- */

// Emits everything: checkbox, time, title, length, location, tag dot AND tag
// name, streak badge. Directions hide what they do not want.
export function TaskRow(task, { revealActions = false } = {}) {
  const row = el('li', `task-row is-${task.state}`);
  row.dataset.taskId = task.id;
  row.__task = task;            // the editor reads this on tap
  if (revealActions) row.classList.add('is-swiped');
  if (task.tags.length) row.style.setProperty('--tag-color', task.tags[0].color);

  const check = el(
    'button',
    'task-row__check',
    el('span', 'task-row__check-mark', CheckIcon())
  );
  check.type = 'button';
  check.setAttribute('aria-label', 'Complete');

  const time = el(
    'span',
    'task-row__time',
    task.time ? task.time : el('span', 'task-row__time-dash', '—')
  );

  const meta = el(
    'span',
    'task-row__meta',
    task.lengthMin && el('span', 'task-row__length', formatDuration(task.lengthMin)),
    task.location && el('span', 'task-row__location', task.location),
    task.overdueBy && el('span', 'task-row__overdue', task.overdueBy)
  );

  const tags = el(
    'span',
    'task-row__tags',
    task.tags.map((tag) => TagToken(tag))
  );

  const body = el(
    'span',
    'task-row__body',
    el('span', 'task-row__title', task.title),
    el('span', 'task-row__sub', tags, meta)
  );

  row.append(
    check,
    time,
    body,
    task.streak != null ? StreakBadge({ count: task.streak }) : ''
  );

  if (revealActions) {
    row.append(
      el(
        'span',
        'task-row__actions',
        ActionButton('reschedule', 'Reschedule'),
        ActionButton('delete', 'Delete')
      )
    );
  }
  return row;
}

function ActionButton(kind, label) {
  const btn = el('button', `task-row__action task-row__action--${kind}`, label);
  btn.type = 'button';
  return btn;
}

export function TagToken(tag) {
  const token = el(
    'span',
    'tag',
    el('span', 'tag__dot'),
    el('span', 'tag__icon', TagIcon(tag.icon)),
    el('span', 'tag__name', tag.name)
  );
  token.style.setProperty('--tag-color', tag.color);
  token.dataset.tag = tag.id;
  return token;
}

export function StreakBadge({ count }) {
  return el(
    'span',
    'streak',
    el('span', 'streak__mark', FlameIcon()),
    el('span', 'streak__count', count)
  );
}

export function TaskList(items, opts) {
  return el('ul', 'task-list', items.map((t) => TaskRow(t, opts)));
}

/* ---------------------------------------------------------------- icons --- */
// Single-path, currentColor, 24-box. Deliberately plain — icon style is itself
// a design question and should not be pre-decided here.

function svg(path, extra = '') {
  const wrap = document.createElement('span');
  wrap.innerHTML =
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" ` +
    `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}${extra}</svg>`;
  return wrap.firstChild;
}

const TAG_PATHS = {
  heart: '<path d="M12 20s-7-4.6-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.6C19 15.4 12 20 12 20Z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2"/>',
  house: '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/>',
  book: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Z"/><path d="M8 20a3 3 0 0 1 0-6h10"/>',
  file: '<path d="M7 3h7l4 4v14H7Z"/><path d="M14 3v4h4"/>',
  people: '<circle cx="9" cy="9" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 7a3 3 0 0 1 0 6"/>',
};

const NAV_PATHS = {
  create: '<path d="M12 5v14M5 12h14"/>',
  home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
};

export const TagIcon = (name) => svg(TAG_PATHS[name] || TAG_PATHS.file);
export const NavIcon = (name) => svg(NAV_PATHS[name]);
export const CheckIcon = () => svg('<path d="M5 12.5 10 17 19 7"/>');
export const FlameIcon = () =>
  svg('<path d="M12 21c3.3 0 6-2.4 6-5.6 0-4-4-5.2-3.2-9.4C12.4 7 9 9 9 12c0-1-.6-1.9-1.4-2.5C7 10.7 6 12.4 6 15.4 6 18.6 8.7 21 12 21Z"/>');

/* ------------------------------------------------------- calendar: day --- */

export function CalendarHeader({ title, showToday = true }) {
  const head = el(
    'header',
    'cal-head',
    el('h1', 'cal-head__title', title)
  );
  if (showToday) {
    const btn = el('button', 'cal-head__today', 'Today');
    btn.type = 'button';
    head.append(btn);
  }
  return head;
}

export function AllDayStrip(items) {
  if (!items.length) return '';
  return el(
    'div',
    'allday',
    el('span', 'allday__label', 'All day'),
    el(
      'ul',
      'allday__list',
      items.map((t) => {
        const chip = el(
          'li',
          `allday__item is-${t.state}`,
          el('span', 'allday__dot'),
          el('span', 'allday__title', t.title)
        );
        if (t.tags.length) chip.style.setProperty('--tag-color', t.tags[0].color);
        return chip;
      })
    )
  );
}

// Minutes from midnight. Untimed items never reach here.
const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const DEFAULT_DUR = 30;

/* Overlap resolution: cluster items that overlap in time, then assign each a
 * column within its cluster. The result is published on the element as
 * --col / --cols rather than as pixel geometry, so each variant's CSS decides
 * what to DO about an overlap — side by side, staggered, indented — without
 * the layout maths being rewritten five times. */
export function layoutDay(items) {
  const laid = items
    .filter((t) => t.time)
    .map((t) => {
      const start = toMin(t.time);
      return { task: t, start, end: start + (t.lengthMin || DEFAULT_DUR) };
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);

  let cluster = [];
  let clusterEnd = -1;

  const flush = () => {
    if (!cluster.length) return;
    // Greedy column assignment within the cluster.
    const cols = [];
    for (const item of cluster) {
      let c = cols.findIndex((endAt) => endAt <= item.start);
      if (c === -1) { c = cols.length; cols.push(0); }
      cols[c] = item.end;
      item.col = c;
    }
    for (const item of cluster) item.cols = cols.length;
    cluster = [];
    clusterEnd = -1;
  };

  for (const item of laid) {
    if (cluster.length && item.start >= clusterEnd) flush();
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  flush();

  return laid;
}

const DAY_END = 24 * 60;

export function TimeBlock({ task, start, end, col, cols }) {
  // A task running past midnight is marked so its spine can stop at the end
  // of the day without looking like it simply finishes there.
  const overnight = end > DAY_END;
  const block = el('li', `time-block is-${task.state}${overnight ? ' is-overnight' : ''}`);
  block.__task = task;          // the editor reads this on tap
  block.dataset.taskId = task.id;
  block.style.setProperty('--start', start);
  block.style.setProperty('--dur', end - start);
  block.style.setProperty('--col', col);
  block.style.setProperty('--cols', cols);
  if (task.tags.length) block.style.setProperty('--tag-color', task.tags[0].color);

  block.append(
    el('span', 'time-block__bar'),
    el(
      'span',
      'time-block__body',
      el('span', 'time-block__title', task.title),
      el(
        'span',
        'time-block__meta',
        el('span', 'time-block__time', task.time),
        task.lengthMin && el('span', 'time-block__length', formatDuration(task.lengthMin)),
        task.location && el('span', 'time-block__location', task.location)
      ),
      el('span', 'time-block__tags', task.tags.map((tag) => TagToken(tag)))
    ),
    task.streak != null ? StreakBadge({ count: task.streak }) : ''
  );
  return block;
}

export function HourGrid({ items, nowMin }) {
  const hours = el(
    'div',
    'hours',
    Array.from({ length: 24 }, (_, h) =>
      el(
        'div',
        'hours__row',
        el('span', 'hours__label', String(h).padStart(2, '0') + ':00'),
        el('span', 'hours__rule')
      )
    )
  );

  const blocks = el('ul', 'blocks', layoutDay(items).map(TimeBlock));

  // No now-line on a day that is not today — a red rule at 18:42 on Thursday
  // would be stating something false.
  let now = '';
  if (nowMin != null) {
    now = el(
      'div',
      'now',
      el('span', 'now__dot'),
      el('span', 'now__rule'),
      el('span', 'now__time', '18:42')
    );
    now.style.setProperty('--start', nowMin);
  }

  return el('div', 'day-grid', hours, blocks, now);
}

export function FloatingPill({ active = 'day' }) {
  const pill = el(
    'div',
    'pill',
    [['day', 'D'], ['week', 'W'], ['month', 'M']].map(([key, label]) => {
      const b = el('button', `pill__btn${key === active ? ' is-on' : ''}`, label);
      b.type = 'button';
      b.dataset.view = key;   // the harness delegates on this
      return b;
    })
  );
  return pill;
}

/* ------------------------------------------------------------- formatting --- */

/* Durations read as hours once they pass an hour, but only when they land
 * cleanly on a half hour — 120 → "2h", 150 → "2.5h". Anything else stays in
 * minutes, because "2.08h" helps nobody: 125 → "125m".
 * Under an hour is always minutes. */
export function formatDuration(min) {
  if (min == null) return null;
  if (min < 60) return `${min}m`;
  if (min % 30 === 0) {
    const hours = min / 60;
    return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;
  }
  return `${min}m`;
}

/* ------------------------------------------------------ calendar: week --- */

/* Seven day columns over one shared hour axis. The markup is deliberately
 * axis-agnostic: a block carries --start and --dur, and a day carries its
 * index, so a stylesheet can lay the week out as columns running downwards OR
 * as rows running rightwards without any change here. */
export function WeekGrid({ days, nowMin, hours = true }) {
  const axis = el(
    'div',
    'week__axis',
    Array.from({ length: 24 }, (_, h) =>
      el('div', 'week__hour', el('span', 'week__hour-label', String(h).padStart(2, '0')))
    )
  );

  // ONE sticky row, not seven sticky column heads. Seven independently
  // stuck elements can disagree by a sub-pixel as the scroller moves, which
  // is what made the dates look like they drifted. One element cannot.
  const headRow = el(
    'div',
    'week__headrow',
    days.map((day) => {
      const h = el(
        'button',
        `week__head${day.isToday ? ' is-today' : ''}`,
        el('span', 'week__wd', day.label),
        el('span', 'week__dom', day.dayOfMonth)
      );
      h.type = 'button';
      h.dataset.offset = day.offset;   // tap -> that day
      return h;
    })
  );

  const cols = days.map((day, i) => {
    const col = el('div', `week__day${day.isToday ? ' is-today' : ''}`);
    col.dataset.index = i;
    col.style.setProperty('--day', i);

    col.append(
      el(
        'div',
        'week__items',
        layoutDay(day.items).map(({ task, start, end, col: c, cols: n }) => {
          const b = el('div', `week__block is-${task.state}`);
          b.__task = task;      // the editor reads this on tap
          b.style.setProperty('--start', start);
          b.style.setProperty('--dur', end - start);
          b.style.setProperty('--col', c);
          b.style.setProperty('--cols', n);
          if (task.tags.length) b.style.setProperty('--tag-color', task.tags[0].color);
          b.append(
            el('span', 'week__bar'),
            el('span', 'week__title', task.title),
            el('span', 'week__time', task.time)
          );
          return b;
        })
      )
    );

    if (day.isToday && nowMin != null) {
      const n = el('div', 'week__now');
      n.style.setProperty('--start', nowMin);
      col.append(n);
    }
    return col;
  });

  const body = el('div', 'week__body', hours ? axis : '', el('div', 'week__days', cols));
  const grid = el('div', 'week', headRow, body);
  if (nowMin != null) grid.style.setProperty('--now', nowMin);
  return grid;
}

/* ----------------------------------------------------- calendar: month --- */

/* Six rows of seven. Each cell carries everything a variant might want:
 * its items (with tag colour and duration), a --load share of a busy day,
 * and flags for today / outside-the-month. */
export function MonthGrid({ weeks, weekdayLabels }) {
  const head = el(
    'div',
    'month__head',
    weekdayLabels.map((w) => el('span', 'month__wd', w))
  );

  const body = el(
    'div',
    'month__body',
    weeks.map((week) =>
      el(
        'div',
        'month__week',
        week.map((d) => {
          const cell = el(
            'div',
            `month__day${d.inMonth ? '' : ' is-outside'}${d.isToday ? ' is-today' : ''}`
          );
          cell.dataset.offset = d.offset;   // tap -> that day
          cell.style.setProperty('--load', d.load.toFixed(3));
          cell.style.setProperty('--count', d.items.length);
          if (d.items.length) {
            cell.style.setProperty('--tag-color', d.items[0].tags[0]?.color || 'var(--tag-default)');
          }

          // Nine marks before overflow — a full 3x3 block. One row of four
          // was throwing away vertical space the cell had going spare.
          const MAX_MARKS = 9;
          const marks = el(
            'div',
            'month__marks',
            d.items.slice(0, MAX_MARKS).map((t) => {
              const m = el('span', `month__mark is-${t.state}`);
              m.style.setProperty('--dur', t.lengthMin || 30);
              if (t.tags.length) m.style.setProperty('--tag-color', t.tags[0].color);
              return m;
            })
          );

          cell.append(
            el('span', 'month__num', d.dayOfMonth),
            marks,
            d.items.length > MAX_MARKS
              ? el('span', 'month__more', `+${d.items.length - MAX_MARKS}`)
              : '',
            el('span', 'month__count', d.items.length || '')
          );
          return cell;
        })
      )
    )
  );

  return el('div', 'month', head, body);
}

/* ------------------------------------------------------ the icon set ----- */
/* Monochrome, single-weight, 24-box, drawn to take the tag's colour as a
 * tint (SPEC §1). Grouped because a flat grid of forty glyphs is a worse
 * thing to search than four groups of ten — though whether the groups are
 * shown is a stylesheet's decision. */

export const ICON_GROUPS = [
  ['Everyday', {
    heart:     '<path d="M12 20s-7-4.6-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.6C19 15.4 12 20 12 20Z"/>',
    house:     '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/>',
    bed:       '<path d="M3 18v-7h18v7"/><path d="M3 14h18"/><circle cx="7.5" cy="9.5" r="2"/>',
    cup:       '<path d="M4 8h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z"/><path d="M16 9h2a2 2 0 0 1 0 4h-2"/>',
    cart:      '<circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/><path d="M3 4h2l2.6 10h10l2-7H6"/>',
    basket:    '<path d="M4 9h16l-1.6 9H5.6Z"/><path d="M9 9 12 4l3 5"/>',
    broom:     '<path d="M14 4 8 10"/><path d="M6 12h8l2 8H8Z"/>',
    plant:     '<path d="M12 20v-7"/><path d="M12 13c-4 0-5-3-5-6 3 0 5 2 5 6Z"/><path d="M12 13c4 0 5-3 5-6-3 0-5 2-5 6Z"/>',
    pet:       '<circle cx="8" cy="9" r="1.6"/><circle cx="16" cy="9" r="1.6"/><circle cx="12" cy="15" r="3.4"/>',
    bin:       '<path d="M5 7h14"/><path d="M7 7v12h10V7"/><path d="M10 4h4"/>',
  }],
  ['Work', {
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2"/>',
    laptop:    '<rect x="4" y="6" width="16" height="10" rx="1.5"/><path d="M2 19h20"/>',
    file:      '<path d="M7 3h7l4 4v14H7Z"/><path d="M14 3v4h4"/>',
    mail:      '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m3 8 9 6 9-6"/>',
    phone:     '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    chart:     '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/>',
    clock:     '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    target:    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    flag:      '<path d="M6 21V4"/><path d="M6 5h11l-2 4 2 4H6"/>',
    key:       '<circle cx="8" cy="12" r="3.4"/><path d="M11.4 12H20"/><path d="M17 12v3"/>',
  }],
  ['Body', {
    dumbbell:  '<path d="M3 10v4"/><path d="M6 8v8"/><path d="M18 8v8"/><path d="M21 10v4"/><path d="M6 12h12"/>',
    run:       '<circle cx="14" cy="5" r="1.8"/><path d="m8 21 3-6 3 2 1 4"/><path d="m6 12 4-3 4 3 3 1"/>',
    bike:      '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="m6 17 4-8h5l3 8"/>',
    swim:      '<path d="M3 17c2-1.4 3-1.4 5 0s3 1.4 5 0 3-1.4 5 0"/><circle cx="8" cy="8" r="1.8"/><path d="m10 10 5 2"/>',
    yoga:      '<circle cx="12" cy="5" r="1.8"/><path d="M12 8v6"/><path d="m8 20 4-6 4 6"/><path d="M7 11h10"/>',
    apple:     '<path d="M12 8c-4 0-6 3-6 6s3 6 6 6 6-2.5 6-6-2-6-6-6Z"/><path d="M12 8V5"/>',
    pill:      '<rect x="4" y="9" width="16" height="7" rx="3.5" transform="rotate(-30 12 12)"/>',
    sleep:     '<path d="M19 14a7 7 0 1 1-8.6-9 6 6 0 0 0 8.6 9Z"/>',
    water:     '<path d="M12 4c4 5 6 7.4 6 10a6 6 0 0 1-12 0c0-2.6 2-5 6-10Z"/>',
    tooth:     '<path d="M8 4c2 0 2 1 4 1s2-1 4-1 2 3 1 7-1 9-3 9-1-5-2-5-0 5-2 5-2-5-3-9S6 4 8 4Z"/>',
  }],
  ['Mind', {
    book:      '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Z"/><path d="M8 20a3 3 0 0 1 0-6h10"/>',
    pen:       '<path d="m5 19 2-5L17 4l3 3L10 17Z"/><path d="m15 6 3 3"/>',
    music:     '<circle cx="7" cy="18" r="2.4"/><circle cx="17" cy="16" r="2.4"/><path d="M9.4 18V7l10-2v11"/>',
    camera:    '<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M9 7l1.5-3h3L15 7"/>',
    paint:     '<path d="M5 20c0-3 2-4 4-4s3 1 3 2-1 2-3 2Z"/><path d="M12 16 20 6l-2-2-10 8"/>',
    people:    '<circle cx="9" cy="9" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 7a3 3 0 0 1 0 6"/>',
    chat:      '<path d="M4 5h16v10H9l-5 4Z"/>',
    gift:      '<rect x="3" y="9" width="18" height="11" rx="1.5"/><path d="M3 13h18"/><path d="M12 9v11"/><path d="M12 9S9 4 7 6s5 3 5 3Z"/>',
    globe:     '<circle cx="12" cy="12" r="8"/><path d="M4 12h16"/><path d="M12 4c2.5 2.5 2.5 13 0 16"/>',
    star:      '<path d="m12 4 2.4 5 5.6.6-4 3.8 1 5.6L12 16l-5 3 1-5.6-4-3.8L9.6 9Z"/>',
  }],
];

export const ALL_ICONS = Object.assign({}, ...ICON_GROUPS.map(([, g]) => g));
export const AnyIcon = (name) => svg(ALL_ICONS[name] || TAG_PATHS.file);

/* The ten colours a tag can take. Tuned against the dark ground; the first
 * six are the ones already in use by the seeded tags. */
export const TAG_COLOURS = [
  '#f0a04b', '#5b8def', '#46a758', '#a66ddb', '#8a8a8a',
  '#e5484d', '#2dd4bf', '#e2788c', '#d4b106', '#7a8699',
];

/* ------------------------------------------------------------ settings --- */

export function SettingsScreen() {
  const row = (label, control, nav) => {
    const r = el(nav ? 'button' : 'div', 'set__row',
      el('span', 'set__label', label),
      el('span', 'set__control', control));
    if (nav) { r.type = 'button'; r.dataset.goto = nav; r.classList.add('is-nav'); }
    return r;
  };
  const seg = (opts, on) => el('div', 'set__seg',
    ...opts.map((o) => {
      const b = el('button', `set__seg-opt${o === on ? ' is-on' : ''}`, o);
      b.type = 'button';
      return b;
    }));
  const toggle = (on) => {
    const b = el('button', `editor__toggle${on ? ' is-on' : ''}`, el('span', 'editor__knob'));
    b.type = 'button'; b.dataset.k = 'toggle';
    return b;
  };
  const chev = el('span', 'set__chev', '›');

  return el('div', 'set',
    el('h1', 'set__title', 'Settings'),

    /* No Calendar group. Week start, time format and default view are
     * fixed at Monday, 24h and Day — settings nobody will ever move are
     * just a longer screen. See change-7. */
    el('section', 'set__group',
      el('h2', 'set__group-label', 'Feedback'),
      row('Sound', toggle(true)),
      row('Reduce motion', toggle(false))),

    el('section', 'set__group',
      el('h2', 'set__group-label', 'Manage'),
      row('Tags', chev.cloneNode(true), 'tags'),
      row('Quotations', chev.cloneNode(true), 'quotes')),

    el('section', 'set__group',
      el('h2', 'set__group-label', 'Data'),
      row('Export', chev.cloneNode(true), 'export'),
      row('Import', chev.cloneNode(true), 'import'),
      row('Check for updates', chev.cloneNode(true), 'update')),

    el('p', 'set__foot', 'Disciple · 0.1.0'));
}

/* ----------------------------------------------------------- tag manager - */

export function TagsScreen(tags) {
  return el('div', 'tags',
    el('header', 'tags__head',
      el('button', 'tags__back', '‹ Settings'),
      el('h1', 'tags__title', 'Tags')),

    el('ul', 'tags__list',
      ...tags.map((t) => {
        const li = el('li', 'tags__item');
        li.style.setProperty('--tag-color', t.color);
        li.dataset.tag = t.id;
        li.append(
          el('span', 'tags__icon', AnyIcon(t.icon)),
          el('span', 'tags__name', t.name),
          el('span', 'tags__count', `${2 + (t.name.length % 5)} tasks`),
          el('span', 'tags__chev', '›'));
        return li;
      })),

    (() => {
      const b = el('button', 'tags__new', '+  New tag');
      b.type = 'button';
      b.dataset.tagNew = '';
      return b;
    })());
}

/* The tag editor — a name, one of forty glyphs, one of ten colours. The
 * icon grid is the only part with real design risk, so it is emitted with
 * its groups intact and each variant decides whether to show them. */
export function TagEditor(tag) {
  const colour = tag?.color || TAG_COLOURS[0];

  const swatches = el('div', 'tagedit__colours',
    ...TAG_COLOURS.map((c) => {
      const b = el('button', `tagedit__colour${c === colour ? ' is-on' : ''}`);
      b.type = 'button';
      b.dataset.colour = c;
      b.style.setProperty('--c', c);
      return b;
    }));

  const groups = ICON_GROUPS.map(([label, set]) =>
    el('div', 'tagedit__group',
      el('h3', 'tagedit__group-label', label),
      el('div', 'tagedit__grid',
        ...Object.keys(set).map((name) => {
          const b = el('button', `tagedit__icon${name === tag?.icon ? ' is-on' : ''}`, AnyIcon(name));
          b.type = 'button';
          b.dataset.icon = name;
          return b;
        }))));

  const ed = el('div', 'tagedit',
    el('div', 'tagedit__preview',
      el('span', 'tagedit__chip',
        el('span', 'tagedit__chip-icon', AnyIcon(tag?.icon || 'star')),
        el('span', 'tagedit__chip-name', tag?.name || 'New tag'))),
    Object.assign(el('input', 'tagedit__name'), {
      type: 'text', placeholder: 'Tag name', value: tag?.name || '',
    }),
    el('h2', 'tagedit__label', 'Colour'), swatches,
    el('h2', 'tagedit__label', 'Icon'), ...groups,
    el('div', 'tagedit__actions',
      (() => { const b = el('button', 'editor__action editor__action--delete', tag ? 'Delete' : ''); b.type='button'; b.dataset.action='tag-delete'; return b; })(),
      (() => { const b = el('button', 'editor__action editor__action--cancel', 'Cancel'); b.type='button'; b.dataset.action='tag-cancel'; return b; })(),
      (() => { const b = el('button', 'editor__action editor__action--save', 'Save'); b.type='button'; b.dataset.action='tag-save'; return b; })()));

  ed.style.setProperty('--tag-color', colour);
  return ed;
}

/* ------------------------------------------------------------ backlog --- */
/* A backlog row carries everything a variant might use to schedule it:
 * quick chips, swipe-revealed actions, and the row itself as a tap target.
 * Each stylesheet shows only the affordance it is arguing for. */

export function BacklogScreen(items) {
  return el('div', 'backlog',
    el('header', 'backlog__head',
      el('h1', 'backlog__title', 'Backlog'),
      el('p', 'backlog__sub', items.length + ' unscheduled')),

    el('div', 'backlog__strip',
      ...['Today', 'Tomorrow', 'Sat', 'Sun', 'Mon', 'Tue'].map((d, i) => {
        const b = el('button', 'backlog__strip-day', d);
        b.type = 'button';
        b.dataset.drop = String(i);
        return b;
      })),

    el('ul', 'backlog__list',
      ...items.map((t) => {
        const li = el('li', 'backlog__item');
        li.dataset.taskId = t.id;
        li.__task = t;
        if (t.tags.length) li.style.setProperty('--tag-color', t.tags[0].color);

        li.append(
          el('span', 'backlog__bar'),
          el('span', 'backlog__body',
            el('span', 'backlog__name', t.title),
            el('span', 'backlog__meta',
              el('span', 'backlog__tags', t.tags.map((tag) => TagToken(tag))),
              t.lengthMin ? el('span', 'backlog__len', formatDuration(t.lengthMin)) : '',
              el('span', 'backlog__age', t.age))),
          el('span', 'backlog__quick',
            ...['Today', 'Tomorrow', 'Pick'].map((l) => {
              const b = el('button', 'backlog__chip', l);
              b.type = 'button';
              b.dataset.sched = l;
              return b;
            })),
          el('span', 'backlog__actions',
            mkBtn('backlog__action', 'Schedule'),
            mkBtn('backlog__action is-danger', 'Delete'))
        );
        return li;
      })));
}

function mkBtn(cls, text, data) {
  const b = el('button', cls, text);
  b.type = 'button';
  if (data) Object.assign(b.dataset, data);
  return b;
}

/* ------------------------------------------------------ import/export --- */

export function DataScreen() {
  return el('div', 'data',
    el('header', 'data__head',
      el('button', 'tags__back', '< Settings'),
      el('h1', 'tags__title', 'Export & import')),

    el('section', 'data__block',
      el('h2', 'data__label', 'Export'),
      el('p', 'data__note',
        'A single JSON file. Keep it anywhere — it is the only copy that ever leaves this phone.'),
      el('div', 'data__opt',
        el('span', 'data__opt-label', 'Include history'),
        (() => {
          const b = el('button', 'editor__toggle is-on', el('span', 'editor__knob'));
          b.type = 'button';
          b.dataset.k = 'history';
          return b;
        })()),
      el('p', 'data__hint',
        'Off: rules, tags and quotes only — no record of what was done.'),
      mkBtn('data__btn', 'Export disciple-2026-12-16.json', { act: 'export' })),

    el('section', 'data__block data__block--import',
      el('h2', 'data__label', 'Import'),
      el('p', 'data__note',
        'Importing REPLACES everything on this device. There is no merge.'),

      /* The point of contention: how much is shown before the destructive
       * button is reachable. Variants show, hide or stage this block. */
      el('div', 'data__summary',
        el('h3', 'data__summary-label', 'This file contains'),
        el('ul', 'data__summary-list',
          el('li', '', '41 tasks, 12 of them recurring'),
          el('li', '', '6 tags'),
          el('li', '', '5 quotations'),
          el('li', '', '1,284 completions since March')),
        el('h3', 'data__summary-label is-warn', 'Replacing'),
        el('ul', 'data__summary-list is-warn',
          el('li', '', '38 tasks on this device'),
          el('li', '', '1,106 completions'))),

      mkBtn('data__btn', 'Choose a file', { act: 'choose' }),
      mkBtn('data__btn is-danger', 'Replace everything', { act: 'import' }),
      el('p', 'data__hint',
        'A file that fails its checks is refused before anything is written.')),

    el('section', 'data__block',
      el('h2', 'data__label', 'Updates'),
      el('p', 'data__note', 'Version 0.1.0, last checked today'),
      mkBtn('data__btn', 'Check for updates', { act: 'update' })));
}

/* --------------------------------------------------------- quotations --- */

export function QuotesScreen(quotes) {
  return el('div', 'quotes',
    el('header', 'quotes__head',
      el('button', 'tags__back', '< Settings'),
      el('h1', 'tags__title', 'Quotations'),
      el('p', 'quotes__sub', 'One shows on Home each day, picked from the date.')),

    el('ul', 'quotes__list',
      ...quotes.map((q) => {
        const li = el('li', 'quotes__item');
        li.dataset.quote = q.id;
        li.append(
          el('blockquote', 'quotes__text', q.text),
          el('span', 'quotes__by', q.author || 'Unattributed'),
          el('span', 'quotes__actions',
            mkBtn('quotes__action', 'Edit'),
            /* The last quotation cannot be deleted: the store keeps at least
             * one so Home always has something to show (change-2). */
            mkBtn('quotes__action is-danger' + (quotes.length === 1 ? ' is-locked' : ''), 'Delete')));
        return li;
      })),

    mkBtn('quotes__new', '+  Add a quotation'));
}
