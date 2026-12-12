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
