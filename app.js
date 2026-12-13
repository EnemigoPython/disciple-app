// Disciple — the review build.
//
// This is the settled prototype running as the app itself, so it can be
// installed to a home screen and used rather than inspected. It is the
// prototype's behaviour with the prototype's scaffolding removed: no variant
// list, no stylesheet swapping, no switcher chrome, no keyboard shortcuts.
//
// It carries no store, no recurrence engine and no persistence — the data is
// still the frozen set from proto/data.js, and nothing survives a reload.
// That is the point: this is a review build, not v1.
//
// NOTE on the element ids: #proto-root and #proto-backdrop are kept because
// every promoted stylesheet selects on them. Renaming them is a v1 job, not
// something to risk the night before a review.

import { SCREENS, readDayMinute, scrollDayTo } from './proto/shared/screens.js';
import { startOfWeekOffset, startOfMonthOffset, addMonthsOffset } from './proto/data.js';
import { enablePaging, animateIn } from './proto/shared/swipe.js';
import { openEditor } from './proto/shared/editor.js';
import { cue } from './proto/shared/audio.js';

const root = document.getElementById('proto-root');

/* One anchor, in days from today, shared by Day, Week and Month. */
const state = { s: 'home', anchor: 0 };

document.documentElement.dataset.cue = 'streak';

/* ------------------------------------------------------------- render --- */

let pageDir = 0;

function render({ keepTime = false } = {}) {
  const keepMin = keepTime ? readDayMinute(root) : null;
  const screen = SCREENS[state.s];

  root.replaceChildren(screen.build(screen.paged ? state.anchor : undefined));
  trackScroll();

  const applyScroll = () => {
    if (keepMin != null) scrollDayTo(root, keepMin);
    else if (screen.afterMount) screen.afterMount(root);
  };
  applyScroll();
  requestAnimationFrame(applyScroll);

  if (screen.paged) setUpPaging();

  const next = `#${state.s}`;
  if (location.hash !== next) history.replaceState(null, '', next);
}

function setUpPaging() {
  const pager = root.querySelector('.day__pager');
  if (!pager) return;
  if (pageDir) { animateIn(pager, pageDir); pageDir = 0; }
  enablePaging(pager, {
    onPage: (dir) => { pageAnchor(dir); pageDir = dir; render({ keepTime: true }); },
  });
}

function pageAnchor(dir) {
  if (state.s === 'month') state.anchor = addMonthsOffset(state.anchor, dir);
  else if (state.s === 'week') state.anchor += dir * 7;
  else state.anchor += dir;
}

/* --- the scroll signal the background orbits read ----------------------- */

function trackScroll() {
  const outlet = root.querySelector('.app-outlet');
  if (!outlet) return;
  const style = document.documentElement.style;
  let queued = false;

  const publish = () => {
    queued = false;
    const max = outlet.scrollHeight - outlet.clientHeight;
    const px = outlet.scrollTop;
    style.setProperty('--scroll', max > 0 ? (px / max).toFixed(4) : '0');
    style.setProperty('--scroll-px', `${px.toFixed(1)}px`);
  };

  outlet.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(publish);
  }, { passive: true });

  publish();
}

/* ------------------------------------------------------------ routing --- */

const NAV_TO_SCREEN = { home: 'home', calendar: 'day', settings: 'settings' };

const go = (s, { keepTime = false } = {}) => { state.s = s; render({ keepTime }); };

/* Going COARSER keeps the anchor; going FINER snaps to the start of the
 * period — unless that period is the current one, in which case it lands on
 * today. */
function switchView(view) {
  if (view === state.s) return;
  const from = SCREENS[state.s].rank ?? 0;
  const to = SCREENS[view].rank ?? 0;

  if (to < from) {
    if (from === 2) {
      const thisMonth = startOfMonthOffset(state.anchor) === startOfMonthOffset(0);
      state.anchor = thisMonth ? 0 : startOfMonthOffset(state.anchor);
    }
    if (to === 0 && from === 1) {
      const thisWeek = startOfWeekOffset(state.anchor) === startOfWeekOffset(0);
      state.anchor = thisWeek ? 0 : startOfWeekOffset(state.anchor);
    }
  }
  go(view);
}

root.addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('.editor-host')) return;

  /* Completing a task. Never also opens the editor. */
  const check = t.closest('.task-row__check');
  if (check) {
    e.stopPropagation();
    const row = check.closest('.task-row');
    const done = row.classList.contains('is-done');
    row.classList.toggle('is-done', !done);
    row.classList.toggle('is-pending', done);

    const count = row.querySelector('.streak__count');
    if (!done) {
      row.classList.remove('just-done');
      void row.offsetWidth;
      row.classList.add('just-done');
      setTimeout(() => row.classList.remove('just-done'), 900);
      if (count) {
        count.textContent = String(Number(count.textContent) + 1);
        row.querySelector('.streak')?.classList.add('just-up');
        setTimeout(() => row.querySelector('.streak')?.classList.remove('just-up'), 900);
      }
      cue('streak');
    } else if (count) {
      count.textContent = String(Math.max(0, Number(count.textContent) - 1));
    }
    return;
  }

  /* The D | W | M pill. */
  const view = t.closest('[data-view]');
  if (view) return switchView(view.dataset.view);

  /* Tapping a date — a weekday header, or a month cell. */
  const dated = t.closest('[data-offset]');
  if (dated) { state.anchor = Number(dated.dataset.offset); return go('day'); }

  if (t.closest('.cal-head__today')) { state.anchor = 0; return render(); }
  if (t.closest('.backlog-link')) return go('backlog');
  if (t.closest('.tags__back')) return go('settings');
  if (t.closest('.tags__item, [data-tag-new]')) return go('tagedit');
  if (t.closest('[data-action^="tag-"]')) return go('tags');

  const settingsRow = t.closest('[data-goto]');
  if (settingsRow) {
    const dest = { tags: 'tags', quotes: 'quotes', export: 'export', import: 'import' }[settingsRow.dataset.goto];
    if (dest) return go(dest);
  }

  /* Picking a file reveals the import button. */
  if (t.closest('[data-act="choose"]')) {
    root.querySelector('.io--import')?.classList.add('has-file');
    return;
  }

  /* Creating, and editing. */
  if (t.closest('[data-create]')) return openEditor({ mode: 'page' });

  const node = t.closest('.task-row, .time-block, .week__block, .backlog__item');
  if (node?.__task) return openEditor({ task: node.__task, mode: 'page' });

  /* Empty grid space creates a task at that time. */
  const grid = t.closest('.day-grid, .week__items');
  if (grid) {
    const r = grid.getBoundingClientRect();
    const mins = Math.max(0, Math.min(1439, ((e.clientY - r.top) / r.height) * 1440));
    const snapped = Math.round(mins / 15) * 15;
    const hh = String(Math.floor(snapped / 60)).padStart(2, '0');
    const mm = String(snapped % 60).padStart(2, '0');
    return openEditor({ prefill: { date: 'Wed 16 Dec', time: `${hh}:${mm}` }, mode: 'page' });
  }

  /* The bottom bar, last, so a tap on a row never falls through to it. */
  const tab = t.closest('[data-nav]');
  if (tab) {
    const screen = NAV_TO_SCREEN[tab.dataset.nav];
    if (!screen || screen === state.s) return;
    if (screen === 'day') state.anchor = 0;
    go(screen);
  }
});

/* -------------------------------------------------------------- start --- */

const fromHash = location.hash.slice(1);
if (SCREENS[fromHash]) state.s = fromHash;
render();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
