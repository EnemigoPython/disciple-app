// Prototype harness — temporary. Deleted wholesale before v1; nothing outside
// proto/ may import from it. See spec/PROTOTYPES.md §6.

import { SCREENS, readDayMinute, scrollDayTo } from './shared/screens.js';
import { startOfWeekOffset, startOfMonthOffset, addMonthsOffset } from './data.js';
import { enablePaging, animateIn } from './shared/swipe.js';
import { openEditor } from './shared/editor.js';
import { cue } from './shared/audio.js';

const GROUPS = [
  {
    label: '9 · backlog, export/import, quotations',
    screens: ['home', 'day', 'week', 'month', 'backlog', 'settings', 'tags', 'tagedit', 'data', 'quotes'],
    items: [
      { id: 'k1', dir: 'k1-tap',   name: 'Tap',    note: 'Row opens the editor', cue: 'streak' },
      { id: 'k2', dir: 'k2-chips', name: 'Chips',  note: 'Today / Tomorrow on each row', cue: 'streak' },
      { id: 'k3', dir: 'k3-swipe', name: 'Swipe',  note: 'Actions behind a swipe', cue: 'streak' },
      { id: 'k4', dir: 'k4-strip', name: 'Strip',  note: 'Drag onto a day', cue: 'streak' },
    ],
  },
  {
    label: 'settled · rounds 1-8',
    screens: ['home', 'day', 'week', 'month', 'settings', 'tags', 'tagedit'],
    items: [
      { id: 'settled', dir: 'settled', name: 'Current', note: 'Everything locked' },
    ],
  },
];

const PROTOTYPES = GROUPS.flatMap((g) => g.items);

// A variant only supports the screens its round built, so the switcher offers
// only what the active group supports and clamps if you cross groups.
const groupOf = (proto) => GROUPS.find((g) => g.items.includes(proto));
const screensFor = (proto) => groupOf(proto).screens;

const SCREEN_KEYS = Object.keys(SCREENS);
const IDLE_MS = 3000;

// ONE anchor, in days from the frozen today, shared by all three calendar
// views: Day shows that day, Week the week containing it, Month the month
// containing it. That makes the views inherently in sync — switching needs
// no conversion, only a snap when moving to a finer view (see switchView).
const state = { p: 0, s: SCREEN_KEYS[0], anchor: 0 };
let idleTimer;

/* ------------------------------------------------------------- state io --- */

function readState() {
  const hash = new URLSearchParams(location.hash.slice(1));
  const stored = {
    p: sessionStorage.getItem('proto.p'),
    s: sessionStorage.getItem('proto.s'),
  };
  const pRaw = hash.get('p') ?? stored.p;
  const sRaw = hash.get('s') ?? stored.s;

  const pIndex = PROTOTYPES.findIndex((x) => x.id === pRaw);
  state.p = pIndex >= 0 ? pIndex : 0;
  state.s = SCREEN_KEYS.includes(sRaw) ? sRaw : SCREEN_KEYS[0];
}

function writeState() {
  const id = PROTOTYPES[state.p].id;
  sessionStorage.setItem('proto.p', id);
  sessionStorage.setItem('proto.s', state.s);
  const next = `#p=${id}&s=${state.s}`;
  if (location.hash !== next) history.replaceState(null, '', next);
}

/* -------------------------------------------------------------- render --- */

const styleLink = document.getElementById('proto-style');
const root = document.getElementById('proto-root');

/* `keepTime` holds the day grid at the same time of day across the render,
 * instead of jumping back to now. Paging between days and switching variant
 * both keep their place; ARRIVING at the screen does not, because landing on
 * the current hour is the point of arriving. */
function render({ keepTime = false } = {}) {
  const keepMin = keepTime ? readDayMinute(root) : null;

  const proto = PROTOTYPES[state.p];
  styleLink.href = `${proto.dir}/style.css`;
  document.documentElement.dataset.proto = proto.id;
  document.documentElement.dataset.cue = proto.cue || 'quiet';

  if (!screensFor(proto).includes(state.s)) state.s = screensFor(proto)[0];

  const screen = SCREENS[state.s];
  root.replaceChildren(screen.build(screen.paged ? state.anchor : undefined));
  trackScroll();

  const applyScroll = () => {
    if (keepMin != null) scrollDayTo(root, keepMin);
    else if (screen.afterMount) screen.afterMount(root);
  };

  // Immediately, so the new page never flashes at scroll 0; again on the next
  // frame and once the stylesheet has applied, because the grid's height
  // depends on the variant's --hour-h and stylesheet swaps are async.
  applyScroll();
  requestAnimationFrame(applyScroll);
  styleLink.addEventListener('load', applyScroll, { once: true });

  if (screen.paged) setUpPaging();

  renderChrome();
  writeState();
}

/* ------------------------------------------------------------- paging --- */
// Swipe left/right on the Day screen to move a day. Data alternates between
// two days for as long as you keep going, while the date label keeps
// counting, so the gesture can be judged over many repeats.

let pageDir = 0;   // direction of the swipe that produced this render

function setUpPaging() {
  const pager = root.querySelector('.day__pager');
  if (!pager) return;

  if (pageDir) {
    animateIn(pager, pageDir);
    pageDir = 0;
  }

  enablePaging(pager, {
    onPage: (dir) => {
      pageAnchor(dir);
      pageDir = dir;
      render({ keepTime: true });
    },
  });
}

/* ---------------------------------------------------------- bottom nav --- */
// The bottom bar is live: tapping Calendar goes to the Day screen and Home
// comes back. Delegated once on the root, so it survives every re-render.
//
// Navigation between screens we have actually built is not "functionality
// beyond what is necessary" (§7) — moving between them IS how the screens get
// reviewed together. Settings has no prototype screen, so its tab does
// nothing rather than pretending.

const NAV_TO_SCREEN = { home: 'home', calendar: 'day', settings: 'settings' };

/* Home's quiet count line leads to the backlog, and the backlog's rows lead
 * back into the editor like any other task. */
root.addEventListener('click', (e) => {
  if (!e.target.closest('.backlog-link')) return;
  if (!screensFor(PROTOTYPES[state.p]).includes('backlog')) return;
  state.s = 'backlog'; render(); nudge();
});

/* Settings rows that lead somewhere, and the way back. */
root.addEventListener('click', (e) => {
  const go = e.target.closest('[data-goto]');
  if (go) {
    const dest = { tags: 'tags', quotes: 'quotes', export: 'data', import: 'data', update: 'data' }[go.dataset.goto];
    if (dest && screensFor(PROTOTYPES[state.p]).includes(dest)) {
      state.s = dest; render(); nudge(); return;
    }
  }
  if (e.target.closest('.tags__back')) { state.s = 'settings'; render(); nudge(); return; }
  if (e.target.closest('.tags__item, [data-tag-new]')) { state.s = 'tagedit'; render(); nudge(); return; }
  if (e.target.closest('[data-action^="tag-"]')) { state.s = 'tags'; render(); nudge(); return; }
});

// The floating D | W | M pill switches between the three calendar views.
root.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-view]');
  if (!btn) return;
  switchView(btn.dataset.view);
});

/* Going COARSER keeps the anchor — the wider period already contains it, so
 * the week you see is the week of the day you were on. Going FINER snaps to
 * the start of the period you were looking at: month -> week lands on the
 * first week of that month, week -> day on that week's Monday. */
function switchView(view) {
  if (view === state.s) return;
  if (!screensFor(PROTOTYPES[state.p]).includes(view)) return;

  const from = SCREENS[state.s].rank ?? 0;
  const to = SCREENS[view].rank ?? 0;

  if (to < from) {
    // ...unless the period you are leaving is the CURRENT one, in which case
    // the useful landing point is today rather than its first day. Going from
    // this month to week should show this week, not the week of the 1st.
    if (from === 2) {
      const thisMonth = startOfMonthOffset(state.anchor) === startOfMonthOffset(0);
      state.anchor = thisMonth ? 0 : startOfMonthOffset(state.anchor);
    }
    if (to === 0 && from === 1) {
      const thisWeek = startOfWeekOffset(state.anchor) === startOfWeekOffset(0);
      state.anchor = thisWeek ? 0 : startOfWeekOffset(state.anchor);
    }
  }

  state.s = view;
  render();
  nudge();
}

/* Tapping a date — a weekday header in Week, a cell in Month — opens that
 * day. The date itself is the affordance; there is nothing else to tap. */
root.addEventListener('click', (e) => {
  const target = e.target.closest('[data-offset]');
  if (!target) return;
  state.anchor = Number(target.dataset.offset);
  state.s = 'day';
  render();
  nudge();
});

/* Each view pages in its own unit, all expressed as a move of the shared
 * anchor. */
function pageAnchor(dir) {
  if (state.s === "month") state.anchor = addMonthsOffset(state.anchor, dir);
  else if (state.s === "week") state.anchor += dir * 7;
  else state.anchor += dir;
}

// The header's Today button, which only appears when you have paged away.
root.addEventListener('click', (e) => {
  if (!e.target.closest('.cal-head__today')) return;
  state.anchor = 0;
  render();
  nudge();
});

root.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-nav]');
  if (!tab) return;

  const screen = NAV_TO_SCREEN[tab.dataset.nav];
  if (!screen || screen === state.s) return;
  if (!screensFor(PROTOTYPES[state.p]).includes(screen)) return;

  state.s = screen;
  state.anchor = 0;   // arriving at the calendar means today...
  render();           // ...at the current hour
  nudge();
});

/* --------------------------------------------------------- completion --- */
// Ticking a row is the most frequent thing anyone does in this app, so it is
// wired for real: the row flips state, the cue fires, and the streak ticks
// up. Each variant supplies its own feel through CSS plus its own sound.
//
// No undo toast — a completed task stays on screen with a filled box, so
// undoing it is tapping the same place again (change-5).

const cueFor = () => PROTOTYPES[state.p].cue || 'quiet';

root.addEventListener('click', (e) => {
  const check = e.target.closest('.task-row__check');
  if (!check) return;
  e.stopPropagation();                       // never also open the editor

  const row = check.closest('.task-row');
  const done = row.classList.contains('is-done');

  row.classList.toggle('is-done', !done);
  row.classList.toggle('is-pending', done);

  if (!done) {
    // Replay the animation even if the row was just un-ticked.
    row.classList.remove('just-done');
    void row.offsetWidth;
    row.classList.add('just-done');
    setTimeout(() => row.classList.remove('just-done'), 900);

    const streak = row.querySelector('.streak__count');
    if (streak) {
      streak.textContent = String(Number(streak.textContent) + 1);
      row.querySelector('.streak')?.classList.add('just-up');
      setTimeout(() => row.querySelector('.streak')?.classList.remove('just-up'), 900);
    }
    cue(cueFor());
  } else {
    const streak = row.querySelector('.streak__count');
    if (streak) streak.textContent = String(Math.max(0, Number(streak.textContent) - 1));
  }
});

/* ------------------------------------------------------------- editor --- */
// Three ways in, all landing on the same editor:
//   tap a task            -> populated, for that occurrence
//   tap the create button -> empty
//   tap empty grid space  -> empty, with the slot's date and time filled in
//
// The checkbox is excluded on purpose: completing a task must never open
// anything (round 1).

const editorMode = () => PROTOTYPES[state.p].editorMode || 'sheet';

root.addEventListener('click', (e) => {
  if (e.target.closest('.editor-host')) return;      // clicks inside the editor
  if (e.target.closest('.task-row__check')) return;  // completing is not editing

  const create = e.target.closest('[data-create]');
  if (create) return openEditor({ mode: editorMode(), anchor: create });

  const node = e.target.closest('.task-row, .time-block, .week__block, .backlog__item');
  if (node && node.__task) return openEditor({ task: node.__task, mode: editorMode(), anchor: node });

  // Empty space in the hour grid: the slot already knows when, which is most
  // of what you would otherwise have typed.
  const grid = e.target.closest('.day-grid, .week__items');
  if (grid) {
    const r = grid.getBoundingClientRect();
    const mins = Math.max(0, Math.min(1439, ((e.clientY - r.top) / r.height) * 1440));
    const snapped = Math.round(mins / 15) * 15;      // quarter-hour, as a person would
    const hh = String(Math.floor(snapped / 60)).padStart(2, '0');
    const mm = String(snapped % 60).padStart(2, '0');
    openEditor({ prefill: { date: 'Wed 16 Dec', time: `${hh}:${mm}` }, mode: editorMode(), anchor: grid });
  }
});

/* -------------------------------------------------------- scroll signal --- */
// Publishes the scroller's position as CSS variables so a stylesheet can
// react to scrolling without any JS of its own:
//   --scroll     0 → 1 across the scrollable range (unitless)
//   --scroll-px  raw offset in px
// Re-bound on every render because the outlet element is rebuilt.

function trackScroll() {
  const outlet = root.querySelector('.app-outlet');
  if (!outlet) return;

  const rootStyle = document.documentElement.style;
  let queued = false;

  const publish = () => {
    queued = false;
    const max = outlet.scrollHeight - outlet.clientHeight;
    const px = outlet.scrollTop;
    rootStyle.setProperty('--scroll', max > 0 ? (px / max).toFixed(4) : '0');
    rootStyle.setProperty('--scroll-px', `${px.toFixed(1)}px`);
  };

  outlet.addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(publish);
    },
    { passive: true }
  );

  publish();
}

/* -------------------------------------------------------------- chrome --- */

const chrome = document.getElementById('proto-chrome');
let expanded = false;

function renderChrome() {
  const proto = PROTOTYPES[state.p];
  chrome.replaceChildren();
  chrome.classList.toggle('is-expanded', expanded);

  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'chrome__chip';
  chip.innerHTML =
    `<span class="chrome__id">${proto.id.toUpperCase()}</span>` +
    `<span class="chrome__dots">${PROTOTYPES.map((x, i) =>
      `<i class="${i === state.p ? 'on' : ''}"></i>`).join('')}</span>`;
  chip.addEventListener('click', () => { expanded = !expanded; renderChrome(); nudge(); });
  chrome.append(chip);

  if (!expanded) return;

  const panel = document.createElement('div');
  panel.className = 'chrome__panel';

  const list = document.createElement('div');
  list.className = 'chrome__list';
  GROUPS.forEach((group) => {
    const head = document.createElement('div');
    head.className = 'chrome__group';
    head.textContent = group.label;
    list.append(head);

    group.items.forEach((x) => {
      const i = PROTOTYPES.indexOf(x);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `chrome__row${i === state.p ? ' is-on' : ''}`;
      b.innerHTML =
        `<span class="chrome__key">${x.id.toUpperCase()}</span>` +
        `<span class="chrome__name">${x.name}</span>` +
        `<span class="chrome__note">${x.note}</span>`;
      b.addEventListener('click', () => { state.p = i; render({ keepTime: true }); nudge(); });
      list.append(b);
    });
  });
  panel.append(list);

  // Screens from unbuilt rounds are not listed at all, rather than disabled.
  const avail = screensFor(proto);
  if (avail.length > 1) {
    const screens = document.createElement('div');
    screens.className = 'chrome__screens';
    avail.forEach((key) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `chrome__screen${key === state.s ? ' is-on' : ''}`;
      b.textContent = SCREENS[key].label;
      b.addEventListener('click', () => { state.s = key; render(); nudge(); });
      screens.append(b);
    });
    panel.append(screens);
  } else {
    const only = document.createElement('div');
    only.className = 'chrome__only';
    only.textContent = `Round ${SCREENS[state.s].round} · ${SCREENS[state.s].label}`;
    panel.append(only);
  }

  chrome.append(panel);
}

/* ----------------------------------------------------------- idle fade --- */

function nudge() {
  chrome.classList.remove('is-idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (!expanded) chrome.classList.add('is-idle');
  }, IDLE_MS);
}

/* ---------------------------------------------------------------- init --- */

readState();
render();
nudge();

/* Typing is typing. These shortcuts listen on the document, so without this
 * guard a digit typed into any field selects a variant by its position —
 * typing "6" into the length box jumped to the sixth entry in the list — and
 * the arrow keys stole the caret. Harness chrome must never outrank the
 * prototype it is hosting. */
const isTyping = (t) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

addEventListener('keydown', (e) => {
  if (isTyping(e.target)) return;

  // digits select a variant from the top of the list
  if (/^[0-9]$/.test(e.key)) {
    const i = e.key === '0' ? 9 : Number(e.key) - 1;
    if (i < PROTOTYPES.length) { state.p = i; render({ keepTime: true }); nudge(); return; }
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const avail = screensFor(PROTOTYPES[state.p]);
    const i = avail.indexOf(state.s);
    state.s = avail[(i + dir + avail.length) % avail.length];
    render();
    nudge();
  }
});

['pointerdown', 'touchstart'].forEach((ev) =>
  addEventListener(ev, nudge, { passive: true })
);
