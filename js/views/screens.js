/* screens.js — every screen except the editor.
 *
 * Each builder takes the store and the route and returns a shell. They read
 * through select.js and never walk the document themselves.
 *
 * Ported from the prototype's screens.js and the tail of its components.js,
 * with the fixtures replaced by real data and the four things the prototype
 * faked made real: the tag counts, the quotation form, the export filename
 * and the import file.
 */

import { el, btn } from '../dom.js';
import { AnyIcon, FlameIcon } from '../icons.js';
import {
  AppShell, Greeting, QuoteBlock, SectionHeader, BacklogLink, TaskList,
  CalendarHeader, AllDayStrip, HourGrid, FloatingPill, WeekGrid, MonthGrid,
} from '../components.js';
import {
  greeting, dayLabel, monthLabel, formatDuration, minutesFromTime, shortDate,
} from '../format.js';
import {
  homeSections, dayItems, backlogItems, weekDays, monthWeeks, weekTitle,
} from '../select.js';
import { TAG_COLOURS } from '../palette.js';
import { ICON_GROUPS } from '../icons.js';
import { VERSION } from '../version.js';

/* ----------------------------------------------------------------- home --- */

export function HomeScreen({ store, now, todayIso }) {
  const s = homeSections(store.doc, todayIso);
  /* The quote block is rendered unconditionally — the store guarantees at
   * least one quotation exists, so no screen needs an empty-state branch
   * for it (SPEC 3.5). */
  const quote = store.doc.quotes[todayQuoteIndex(store.doc.quotes, todayIso)];

  const sections = [];

  if (s.overdue.length) {
    sections.push(el('section', 'home__section home__section--overdue',
      SectionHeader({ label: 'Overdue', count: s.overdue.length }),
      TaskList(s.overdue)));
  }

  sections.push(el('section', 'home__section home__section--today',
    SectionHeader({ label: 'Today', count: s.timed.length + s.untimed.length }),
    s.timed.length || s.untimed.length
      ? [TaskList(s.timed), el('div', 'home__divider'), TaskList(s.untimed)]
      : el('p', 'home__empty', 'Nothing today')));

  const screen = el('div', 'home',
    Greeting({ text: greeting(now), dayLabel: dayLabel(todayIso) }),
    QuoteBlock(quote),
    ...sections,
    s.backlogCount ? BacklogLink({ count: s.backlogCount }) : '');

  return AppShell({ screen, tab: 'home' });
}

/* One quotation a day, the same one all day, moving on at midnight. Random
 * per render meant the quote changed every time you ticked something off,
 * which read as the app losing its place. */
function todayQuoteIndex(quotes, todayIso) {
  const days = Math.floor(Date.UTC(
    Number(todayIso.slice(0, 4)),
    Number(todayIso.slice(5, 7)) - 1,
    Number(todayIso.slice(8, 10)),
  ) / 86400000);
  return ((days % quotes.length) + quotes.length) % quotes.length;
}

/* ------------------------------------------------------------- calendar --- */

const nowMinutes = (now) => (now.getHours() * 60) + now.getMinutes();
const nowLabel = (now) =>
  `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

export function DayScreen({ store, route, now, todayIso }) {
  const date = route.anchor;
  const isToday = date === todayIso;
  const { timed, untimed } = dayItems(store.doc, date, todayIso);

  /* Only the pager moves when you swipe; the header and the floating pill
   * stay put. (The pill is position:fixed, and a transformed ancestor would
   * capture it, so it must live outside the pager.) */
  const pager = el('div', 'day__pager',
    AllDayStrip(untimed),
    HourGrid({
      items: timed,
      nowMin: isToday ? nowMinutes(now) : null,
      nowLabel: nowLabel(now),
    }));

  const screen = el('div', 'day',
    CalendarHeader({ title: dayLabel(date), showToday: !isToday }),
    pager,
    FloatingPill({ active: 'day' }));

  return AppShell({ screen, tab: 'calendar' });
}

export function WeekScreen({ store, route, now, todayIso }) {
  const days = weekDays(store.doc, route.anchor, todayIso);
  const isThisWeek = days.some((d) => d.isToday);

  const pager = el('div', 'day__pager',
    WeekGrid({ days, nowMin: isThisWeek ? nowMinutes(now) : null }));

  const screen = el('div', 'day week-screen',
    CalendarHeader({ title: weekTitle(route.anchor), showToday: !isThisWeek }),
    pager,
    FloatingPill({ active: 'week' }));

  return AppShell({ screen, tab: 'calendar' });
}

export function MonthScreen({ store, route, todayIso }) {
  const weeks = monthWeeks(store.doc, route.anchor, todayIso);
  const isThisMonth = weeks.flat().some((d) => d.isToday && d.inMonth);

  const pager = el('div', 'day__pager', MonthGrid({
    weeks,
    weekdayLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  }));

  const screen = el('div', 'day month-screen',
    CalendarHeader({ title: monthLabel(route.anchor), showToday: !isThisMonth }),
    pager,
    FloatingPill({ active: 'month' }));

  return AppShell({ screen, tab: 'calendar' });
}

/* -------------------------------------------------------------- backlog --- */

/* A backlog row is just a row. Tapping it opens the editor, which already
 * knows how to set a date — the chips, swipe actions and drop strip that
 * round 9 tried were each a second way to do that, and each lost. */
export function BacklogScreen({ store, todayIso }) {
  const items = backlogItems(store.doc, todayIso);

  const screen = el('div', 'backlog-screen', el('div', 'backlog',
    el('header', 'backlog__head',
      el('h1', 'backlog__title', 'Backlog'),
      el('p', 'backlog__sub', `${items.length} unscheduled`)),

    el('ul', 'backlog__list', items.map((t) => {
      const li = el('li', 'backlog__item');
      li.dataset.taskId = t.taskId;
      if (t.tags.length) li.style.setProperty('--tag-color', t.tags[0].color);
      li.append(
        el('span', 'backlog__bar'),
        el('span', 'backlog__body',
          el('span', 'backlog__name', t.title),
          el('span', 'backlog__meta',
            el('span', 'backlog__tags', t.tags.map((tag) => TagChip(tag))),
            t.lengthMin != null ? el('span', 'backlog__len', formatDuration(t.lengthMin)) : '',
            el('span', 'backlog__age', t.age))));
      return li;
    }))));

  return AppShell({ screen, tab: 'home' });
}

/* The tag token, without the task-row wrapper. */
function TagChip(tag) {
  const token = el('span', 'tag',
    el('span', 'tag__dot'),
    el('span', 'tag__icon', AnyIcon(tag.icon)),
    el('span', 'tag__name', tag.name));
  token.style.setProperty('--tag-color', tag.color);
  token.dataset.tag = tag.id;
  return token;
}

/* ----------------------------------------------------------- statistics --- */

/* One figure, because there is one figure worth showing. No placeholder
 * tiles waiting to be filled in: an empty dashboard is a promise, and a
 * screen with a single true number on it is a statement.
 *
 * The flame is the same mark a task streak wears, at display size, so the
 * number here reads as the same kind of thing. */
export function StatsScreen({ store, todayIso }) {
  const days = store.openStreak(todayIso);

  /* Every tracked series that has actually managed a run. A task with a
   * best of nothing has nothing to report, and a column of zeroes is the
   * placeholder content this screen was built to avoid. */
  const tracked = store.doc.tasks
    .filter((t) => t.rule && t.streakEnabled)
    .map((t) => ({ task: t, stats: store.statsFor(t.id, todayIso) }))
    .filter((x) => x.stats.bestStreak > 0)
    .sort((a, b) => b.stats.bestStreak - a.stats.bestStreak);

  const screen = el('div', 'stats-screen', el('div', 'stats',
    el('h1', 'stats__title', 'Statistics'),

    el('section', 'stats__figure',
      el('span', 'stats__mark', FlameIcon()),
      el('span', 'stats__value', days),
      el('h2', 'stats__label', 'Opened streak')),

    /* One card per task, in the same frosted surface and the same serif
     * figures, but split in two: the number, and when it happened. */
    ...tracked.map(({ task, stats }) =>
      el('section', 'stats__figure stats__figure--split',
        el('h2', 'stats__task', task.title),
        /* One grid of four, not two stacks of two: the values share a
         * baseline and the labels share a line, which two independent
         * columns cannot do when the figures are different sizes. */
        el('div', 'stats__cols',
          el('span', 'stats__value', stats.bestStreak),
          el('span', 'stats__value stats__value--date',
            shortDate(stats.bestStreakEnd, todayIso)),
          el('h3', 'stats__label', 'Best streak'),
          el('h3', 'stats__label', 'Date'))))));

  return AppShell({ screen, tab: 'stats' });
}

/* ------------------------------------------------------------- settings --- */

export function SettingsScreen({ store }) {
  const { settings } = store.doc;

  const row = (label, control, nav) => {
    const r = el(nav ? 'button' : 'div', 'set__row',
      el('span', 'set__label', label),
      el('span', 'set__control', control));
    if (nav) {
      r.type = 'button';
      r.dataset.goto = nav;
      r.classList.add('is-nav');
    }
    return r;
  };

  const toggle = (on, key) =>
    btn(`editor__toggle${on ? ' is-on' : ''}`, el('span', 'editor__knob'), { setting: key });

  const chev = () => el('span', 'set__chev', '›');

  const screen = el('div', 'settings-screen', el('div', 'set',
    el('h1', 'set__title', 'Settings'),

    /* No Calendar group. Week start, time format and default view are fixed
     * at Monday, 24h and Day — settings nobody will ever move are just a
     * longer screen (change-7). */
    el('section', 'set__group',
      el('h2', 'set__group-label', 'Feedback'),
      row('Sound', toggle(settings.sound, 'sound')),
      row('Reduce motion', toggle(settings.reduceMotion, 'reduceMotion'))),

    el('section', 'set__group',
      el('h2', 'set__group-label', 'Manage'),
      row('Tags', chev(), 'tags'),
      row('Quotations', chev(), 'quotes')),

    /* No update row. The service worker activates a new version on its own,
     * so bumping the cache IS the update, and a button reporting a fact you
     * already know is not a feature (change-11). */
    el('section', 'set__group',
      el('h2', 'set__group-label', 'Data'),
      row('Export', chev(), 'export'),
      row('Import', chev(), 'import')),

    el('p', 'set__foot', `Disciple · ${VERSION}`)));

  return AppShell({ screen, tab: 'settings' });
}

/* ------------------------------------------------------------ tag list --- */

export function TagsScreen({ store }) {
  const screen = el('div', 'tags-screen', el('div', 'tags',
    el('header', 'tags__head',
      btn('tags__back', '‹ Settings', { goto: 'settings' }),
      el('h1', 'tags__title', 'Tags')),

    el('ul', 'tags__list', store.doc.tags.map((t) => {
      const li = el('li', 'tags__item');
      li.style.setProperty('--tag-color', t.color);
      li.dataset.tag = t.id;
      /* A real count, not name.length % 5. It is also what the delete
       * confirmation names. */
      const n = store.tagUsage(t.id);
      li.append(
        el('span', 'tags__icon', AnyIcon(t.icon)),
        el('span', 'tags__name', t.name),
        el('span', 'tags__count', `${n} ${n === 1 ? 'task' : 'tasks'}`),
        el('span', 'tags__chev', '›'));
      return li;
    })),

    btn('tags__new', '+  New tag', { tagNew: '' })));

  return AppShell({ screen, tab: 'settings' });
}

/* The tag editor — a name, one of forty glyphs, one of ten colours. */
export function TagEditScreen({ store, route }) {
  const tag = route.tagId ? store.tagById(route.tagId) : null;
  const colour = tag?.color || TAG_COLOURS[0];
  const icon = tag?.icon || 'star';

  const swatches = el('div', 'tagedit__colours', TAG_COLOURS.map((c) => {
    const b = btn(`tagedit__colour${c === colour ? ' is-on' : ''}`, '', { colour: c });
    b.style.setProperty('--c', c);
    return b;
  }));

  const groups = ICON_GROUPS.map(([label, set]) =>
    el('div', 'tagedit__group',
      el('h3', 'tagedit__group-label', label),
      el('div', 'tagedit__grid', Object.keys(set).map((name) =>
        btn(`tagedit__icon${name === icon ? ' is-on' : ''}`, AnyIcon(name), { icon: name })))));

  const name = Object.assign(el('input', 'tagedit__name'), {
    type: 'text', placeholder: 'Tag name', value: tag?.name || '',
  });

  const ed = el('div', 'tagedit',
    el('div', 'tagedit__preview',
      el('span', 'tagedit__chip',
        el('span', 'tagedit__chip-icon', AnyIcon(icon)),
        el('span', 'tagedit__chip-name', tag?.name || 'New tag'))),
    name,
    el('h2', 'tagedit__label', 'Colour'), swatches,
    el('h2', 'tagedit__label', 'Icon'), ...groups,
    el('div', 'tagedit__actions',
      tag ? btn('editor__action editor__action--delete', 'Delete', { action: 'tag-delete' }) : '',
      btn('editor__action editor__action--cancel', 'Cancel', { action: 'tag-cancel' }),
      btn('editor__action editor__action--save', tag ? 'Save' : 'Add', { action: 'tag-save' })));

  ed.style.setProperty('--tag-color', colour);
  if (tag) ed.dataset.tag = tag.id;

  return AppShell({ screen: el('div', 'tagedit-screen', ed), tab: 'settings' });
}

/* ------------------------------------------------------ export, import --- */

/* Two screens, because they are two buttons doing two unrelated things — one
 * writes a file, the other destroys what is here. Stripped to the controls
 * themselves: no explanatory copy and no warnings (change-8). */

export function ExportScreen({ store, todayIso }) {
  const screen = el('div', 'io-screen', el('div', 'io',
    el('header', 'io__head',
      btn('tags__back', '‹ Settings', { goto: 'settings' }),
      el('h1', 'tags__title', 'Export')),

    el('div', 'io__row',
      el('span', 'io__label', 'Include history'),
      btn('editor__toggle is-on', el('span', 'editor__knob'), { k: 'history' })),

    btn('io__btn', `disciple-${todayIso}.json`, { act: 'export' })));

  return AppShell({ screen, tab: 'settings' });
}

export function ImportScreen() {
  /* Two steps, not as a safety gate but because that is the shape of the
   * task: you cannot import until you have picked something. The file's name
   * is the only confirmation that you picked the right one. */
  const file = Object.assign(el('input', 'io__file-input'), { type: 'file', accept: '.json,application/json' });
  file.hidden = true;

  const screen = el('div', 'io-screen', el('div', 'io io--import',
    el('header', 'io__head',
      btn('tags__back', '‹ Settings', { goto: 'settings' }),
      el('h1', 'tags__title', 'Import')),

    file,
    btn('io__btn', 'Choose a file', { act: 'choose' }),
    el('div', 'io__chosen',
      el('span', 'io__file', ''),
      btn('io__btn is-danger', 'Replace everything', { act: 'import' }))));

  return AppShell({ screen, tab: 'settings' });
}

/* ----------------------------------------------------------- quotations --- */

export function QuotesScreen({ store, route }) {
  const quotes = store.doc.quotes;
  const editing = route.quoteId ?? null;

  const screen = el('div', 'quotes-screen', el('div', 'quotes',
    el('header', 'quotes__head',
      btn('tags__back', '‹ Settings', { goto: 'settings' }),
      el('h1', 'tags__title', 'Quotations')),

    editing != null ? QuoteForm(quotes.find((q) => q.id === editing) ?? null) : '',

    el('ul', 'quotes__list', quotes.map((q) => {
      const li = el('li', 'quotes__item');
      li.dataset.quote = q.id;
      li.append(
        el('blockquote', 'quotes__text', q.text),
        el('span', 'quotes__by', q.author || 'Unattributed'),
        el('span', 'quotes__actions',
          btn('quotes__action', 'Edit', { act: 'quote-edit', quote: q.id }),
          /* The last quotation cannot be deleted: the store keeps at least
           * one so Home always has something to show (change-2). The control
           * reads as unavailable rather than failing when pressed. */
          btn(`quotes__action is-danger${quotes.length === 1 ? ' is-locked' : ''}`,
            'Delete', { act: 'quote-delete', quote: q.id })));
      return li;
    })),

    editing != null ? '' : btn('quotes__new', '+  Add a quotation', { act: 'quote-new' })));

  return AppShell({ screen, tab: 'settings' });
}

/* The form the prototype's Edit and Add buttons opened nothing for. Two
 * fields and a Save, in keeping with the rest: the labels say what they take
 * and there is nothing else to read. */
function QuoteForm(quote) {
  const text = Object.assign(el('textarea', 'quotes__input quotes__input--text'), {
    placeholder: 'Quotation', value: quote?.text ?? '',
  });
  const author = Object.assign(el('input', 'quotes__input quotes__input--author'), {
    type: 'text', placeholder: 'Author', value: quote?.author ?? '',
  });

  const form = el('div', 'quotes__form', text, author,
    el('div', 'quotes__form-actions',
      btn('editor__action editor__action--cancel', 'Cancel', { act: 'quote-cancel' }),
      btn('editor__action editor__action--save', quote ? 'Save' : 'Add', { act: 'quote-save' })));

  if (quote) form.dataset.quote = quote.id;
  return form;
}

/* ----------------------------------------------------------- the routes --- */

export const SCREENS = {
  home: { build: HomeScreen, tab: 'home' },
  day: { build: DayScreen, tab: 'calendar', paged: true, rank: 0, scrollToNow: true },
  week: { build: WeekScreen, tab: 'calendar', paged: true, rank: 1 },
  month: { build: MonthScreen, tab: 'calendar', paged: true, rank: 2 },
  backlog: { build: BacklogScreen, tab: 'home' },
  stats: { build: StatsScreen, tab: 'stats' },
  settings: { build: SettingsScreen, tab: 'settings' },
  tags: { build: TagsScreen, tab: 'settings' },
  tagedit: { build: TagEditScreen, tab: 'settings' },
  export: { build: ExportScreen, tab: 'settings' },
  import: { build: ImportScreen, tab: 'settings' },
  quotes: { build: QuotesScreen, tab: 'settings' },
};

export { minutesFromTime };
