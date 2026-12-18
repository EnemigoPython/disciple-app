/* main.js — boot, routing, and every tap in the app.
 *
 * One delegated click handler on the root, in a deliberate order: the
 * checkbox first, the bottom bar last. That order is the fix for a round-1
 * bug — a tap on a row's checkbox used to fall through and open the editor as
 * well, so you completed a task and were handed a form about it.
 *
 * ROUTING. One anchor date, shared by Day, Week and Month, so switching views
 * needs no conversion (SPEC 6.3, change-4):
 *   - coarser keeps the anchor; the containing period already contains it
 *   - finer snaps to the start of the period — unless that period is the
 *     current one, in which case it lands on today
 *   - arriving from another tab resets to today
 *   - paging holds the time of day as a MINUTE, never a pixel offset
 */

import { el } from './dom.js';
import { createStore } from './store.js';
import { SCREENS } from './views/screens.js';
import { openEditor, closeEditor, isEditorOpen } from './views/editor.js';
import { enablePaging, animateIn } from './gestures.js';
import { cue } from './audio.js';
import { confirmed } from './confirm.js';
import {
  toISODate, addDays, weekStart, monthStart, dayLabel, minutesFromTime,
} from './format.js';
import { occurrences } from './recurrence.js';

const root = document.getElementById('app');

const store = createStore({ storage: window.localStorage });
const loaded = store.load();

/* The clock, read once per render rather than per call, so one render cannot
 * straddle midnight and disagree with itself. */
let now = new Date();
let today = toISODate(now);

const route = { screen: 'home', anchor: today, tagId: null, quoteId: null };
let pageDir = 0;
/* The file picked on the Import screen, held until Replace everything. */
let pendingImport = null;

/* The completion cue is locked to `streak` (round 7, J3). */
document.documentElement.dataset.cue = 'streak';

/* ------------------------------------------------------------- rendering -- */

function render({ keepTime = false } = {}) {
  now = new Date();
  today = toISODate(now);

  const screen = SCREENS[route.screen] ?? SCREENS.home;
  const keepMin = keepTime ? readDayMinute() : null;

  root.replaceChildren(screen.build({ store, route, now, todayIso: today }));
  trackScroll();
  applyMotionPreference();

  /* The grid's height comes from --hour-h, so this has to run after the
   * stylesheet has applied. Measuring too early put the prototype's day view
   * on the wrong hour. */
  const place = () => {
    if (keepMin != null) scrollDayTo(keepMin);
    else if (screen.scrollToNow && route.anchor === today) scrollDayTo(nowMinutes() - 150);
  };
  place();
  requestAnimationFrame(place);

  if (screen.paged) setUpPaging();
}

const nowMinutes = () => (now.getHours() * 60) + now.getMinutes();

function setUpPaging() {
  const pager = root.querySelector('.day__pager');
  if (!pager) return;
  if (pageDir) { animateIn(pager, pageDir); pageDir = 0; }
  enablePaging(pager, {
    onPage: (dir) => {
      if (route.screen === 'month') route.anchor = monthStart(route.anchor, dir);
      else if (route.screen === 'week') route.anchor = addDays(route.anchor, dir * 7);
      else route.anchor = addDays(route.anchor, dir);
      pageDir = dir;
      render({ keepTime: true });
    },
  });
}

/* --- the day grid's scroll position, in minutes ------------------------- */
/* Minutes rather than pixels: a pixel offset is only meaningful at one hour
 * height, so paging would land you on a different time of day the moment
 * --hour-h changed. */

function gridMetrics() {
  const outlet = root.querySelector('.app-outlet');
  const grid = root.querySelector('.day-grid');
  if (!outlet || !grid) return null;
  const perMin = grid.getBoundingClientRect().height / (24 * 60);
  if (!perMin) return null;
  const gridTop = grid.getBoundingClientRect().top
    - outlet.getBoundingClientRect().top + outlet.scrollTop;
  return { outlet, perMin, gridTop };
}

function readDayMinute() {
  const m = gridMetrics();
  return m ? (m.outlet.scrollTop - m.gridTop) / m.perMin : null;
}

function scrollDayTo(minute) {
  const m = gridMetrics();
  if (!m) return;
  m.outlet.scrollTop = Math.max(0, m.gridTop + (minute * m.perMin));
  m.outlet.dispatchEvent(new Event('scroll'));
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

/* The OS preference is respected by the stylesheets on their own; this is the
 * in-app override on top of it (SPEC 3.1). */
function applyMotionPreference() {
  document.documentElement.dataset.reduceMotion = store.doc.settings.reduceMotion ? 'on' : 'off';
}

/* ------------------------------------------------------------- navigation -- */

/* THE BACK GESTURE. On a phone, back should go back a screen or close the
 * editor — not leave the app. So every navigation pushes a history entry and
 * popstate puts the route back.
 *
 * What deliberately does NOT push: paging the calendar, and the Today
 * button. Both change the anchor date rather than the screen, and a month of
 * swipes would otherwise take thirty presses to escape.
 *
 * The editor pushes an entry of its own, so back closes it and leaves the
 * screen behind it where it was. */

const snapshot = () => ({ ...route });
const sameRoute = (a, b) => a && b
  && a.screen === b.screen && a.anchor === b.anchor
  && a.tagId === b.tagId && a.quoteId === b.quoteId;

const pushRoute = () => history.pushState({ route: snapshot() }, '', `#${route.screen}`);
const replaceRoute = () => history.replaceState({ route: snapshot() }, '', `#${route.screen}`);

const go = (screen, extra = {}) => {
  Object.assign(route, { screen }, extra);
  pushRoute();
  render();
};

/* Going COARSER keeps the anchor. Going FINER snaps to the start of the
 * period — unless that period is the current one, in which case it lands on
 * today, because "the first of this month" is almost never what you meant. */
function switchView(view) {
  if (view === route.screen) return;
  const from = SCREENS[route.screen]?.rank ?? 0;
  const to = SCREENS[view]?.rank ?? 0;

  if (to < from) {
    if (from === 2) {
      route.anchor = monthStart(route.anchor) === monthStart(today)
        ? today : monthStart(route.anchor);
    }
    if (to === 0 && from === 1) {
      route.anchor = weekStart(route.anchor) === weekStart(today)
        ? today : weekStart(route.anchor);
    }
  }
  go(view);
}

/* ---------------------------------------------------------------- tapping -- */

root.addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('.editor-host')) return;

  /* Completing a task. FIRST, and it never also opens the editor. */
  const check = t.closest('.task-row__check');
  if (check) {
    e.stopPropagation();
    return complete(check.closest('.task-row'));
  }

  /* The D | W | M pill. */
  const view = t.closest('[data-view]');
  if (view) return switchView(view.dataset.view);

  /* Tapping a date — a week header, or a month cell. */
  const dated = t.closest('[data-date]');
  if (dated) { route.anchor = dated.dataset.date; return go('day'); }

  if (t.closest('.cal-head__today')) { route.anchor = today; return render(); }

  const goto = t.closest('[data-goto]');
  if (goto) return go(goto.dataset.goto);

  /* Settings toggles. */
  const setting = t.closest('[data-setting]');
  if (setting) {
    const key = setting.dataset.setting;
    store.setSetting(key, !store.doc.settings[key]);
    setting.classList.toggle('is-on', store.doc.settings[key]);
    applyMotionPreference();
    return;
  }

  if (tagClick(t)) return;
  if (quoteClick(t)) return;
  if (ioClick(t)) return;

  /* Creating, and editing. */
  if (t.closest('[data-create]')) {
    return openTaskEditor({
      prefill: { date: route.screen === 'day' ? route.anchor : today },
    });
  }

  const node = t.closest('[data-task-id]');
  if (node) {
    return openTaskEditor({
      taskId: node.dataset.taskId,
      anchorDate: node.dataset.anchor ?? null,
    });
  }

  /* Tapping empty grid space creates a task at that time. */
  const grid = t.closest('.day-grid, .week__items');
  if (grid) {
    const r = grid.getBoundingClientRect();
    const mins = Math.max(0, Math.min(1439, ((e.clientY - r.top) / r.height) * 1440));
    const snapped = Math.round(mins / 15) * 15;
    const date = grid.closest('[data-date]')?.dataset.date ?? route.anchor;
    return openTaskEditor({
      prefill: {
        date,
        time: `${String(Math.floor(snapped / 60)).padStart(2, '0')}:${String(snapped % 60).padStart(2, '0')}`,
      },
    });
  }

  /* The bottom bar, LAST, so a tap on a row never falls through to it. */
  const tab = t.closest('[data-nav]');
  if (tab) {
    const screen = { home: 'home', calendar: 'day', stats: 'stats', settings: 'settings' }[tab.dataset.nav];
    if (!screen || screen === route.screen) return;
    /* Arriving at the calendar from another tab resets to today. */
    if (screen === 'day') route.anchor = today;
    go(screen);
  }
});

/* The editor gets its own history entry so the back gesture closes it. When
 * it is closed by its own buttons instead, that entry is popped, or the next
 * back press would appear to do nothing. */
let editorEntry = false;

function openTaskEditor(opts) {
  /* openEditor closes any editor already open, which would fire ITS onClose
   * after the push below and pop the entry we are about to make. The editor
   * is modal so this should not arise, but the failure would be a back
   * gesture that quietly does the wrong thing. */
  if (isEditorOpen()) { editorEntry = false; closeEditor(true); }

  history.pushState({ route: snapshot(), editor: true }, '', `#${route.screen}`);
  editorEntry = true;
  openEditor({
    store,
    todayIso: today,
    ...opts,
    onClose: () => {
      if (editorEntry) { editorEntry = false; history.back(); }
      render();
    },
  });
}

/* --- completion --------------------------------------------------------- */

/* The feel, from round 7 (H2's box, H4's streak, J3's timing): the box pops,
 * and the streak follows 90ms later so it reads as consequence rather than
 * decoration. The delay is in feel.css; what matters here is that both
 * classes go on and that the row is NOT re-rendered out from under the
 * animation. A completed task stays on screen — there is no undo toast
 * (change-5), because the row itself is the undo. */
function complete(row) {
  if (!row) return;
  const { taskId, anchor } = row.dataset;
  const task = store.taskById(taskId);
  if (!task) return;

  store.toggleDone(taskId, anchor ?? task.date);

  const done = task.rule
    ? !!task.overrides[anchor]?.done
    : !!task.done;

  row.classList.toggle('is-done', done);
  row.classList.toggle('is-pending', !done);

  const count = row.querySelector('.streak__count');
  if (count && task.rule) {
    count.textContent = String(store.statsFor(taskId, today).currentStreak);
  }

  if (done) {
    row.classList.remove('just-done');
    void row.offsetWidth;
    row.classList.add('just-done');
    row.querySelector('.streak')?.classList.add('just-up');
    setTimeout(() => {
      row.classList.remove('just-done');
      row.querySelector('.streak')?.classList.remove('just-up');
    }, 900);
    if (store.doc.settings.sound) cue('streak');
  }
}

/* --- tags --------------------------------------------------------------- */

function tagClick(t) {
  const item = t.closest('.tags__item');
  if (item) { go('tagedit', { tagId: item.dataset.tag }); return true; }
  if (t.closest('[data-tag-new]')) { go('tagedit', { tagId: null }); return true; }

  const colour = t.closest('[data-colour]');
  if (colour) {
    const ed = root.querySelector('.tagedit');
    for (const c of ed.querySelectorAll('.tagedit__colour')) c.classList.remove('is-on');
    colour.classList.add('is-on');
    ed.style.setProperty('--tag-color', colour.dataset.colour);
    return true;
  }

  const icon = t.closest('[data-icon]');
  if (icon) {
    const ed = root.querySelector('.tagedit');
    for (const i of ed.querySelectorAll('.tagedit__icon')) i.classList.remove('is-on');
    icon.classList.add('is-on');
    ed.querySelector('.tagedit__chip-icon').replaceChildren(icon.firstChild.cloneNode(true));
    return true;
  }

  const action = t.closest('[data-action]')?.dataset.action;
  if (!action?.startsWith('tag-')) return false;

  if (action === 'tag-cancel') { go('tags'); return true; }

  if (action === 'tag-save') {
    const ed = root.querySelector('.tagedit');
    const fields = {
      name: ed.querySelector('.tagedit__name').value.trim(),
      color: ed.querySelector('.tagedit__colour.is-on')?.dataset.colour,
      icon: ed.querySelector('.tagedit__icon.is-on')?.dataset.icon ?? 'star',
    };
    /* An unnamed tag is not a tag. Nothing to explain: Add has nothing to
     * add, so it does nothing. */
    if (!fields.name) { ed.querySelector('.tagedit__name').focus(); return true; }

    if (route.tagId) store.editTag(route.tagId, fields);
    else store.addTag(fields);
    go('tags');
    return true;
  }

  if (action === 'tag-delete') {
    /* Deleting a tag takes it off every task that uses it (SPEC 3.2). The
     * count used to be in the question; 1.0.3 standardised on "Delete?". */
    if (!confirmed(t.closest('[data-action="tag-delete"]'))) return true;
    store.deleteTag(route.tagId);
    go('tags');
    return true;
  }
  return false;
}

/* --- quotations --------------------------------------------------------- */

function quoteClick(t) {
  const act = t.closest('[data-act]')?.dataset.act;
  if (!act?.startsWith('quote-')) return false;
  const el_ = t.closest('[data-act]');

  if (act === 'quote-new') { go('quotes', { quoteId: '' }); return true; }
  if (act === 'quote-edit') { go('quotes', { quoteId: el_.dataset.quote }); return true; }
  if (act === 'quote-cancel') { go('quotes', { quoteId: null }); return true; }

  if (act === 'quote-delete') {
    /* The last one cannot go. The control already reads as unavailable, so
     * pressing it does nothing rather than failing at you (change-2). */
    if (el_.classList.contains('is-locked')) return true;
    if (!confirmed(el_)) return true;
    store.deleteQuote(el_.dataset.quote);
    go('quotes', { quoteId: null });
    return true;
  }

  if (act === 'quote-save') {
    const form = root.querySelector('.quotes__form');
    const text = form.querySelector('.quotes__input--text').value.trim();
    if (!text) { form.querySelector('.quotes__input--text').focus(); return true; }
    const author = form.querySelector('.quotes__input--author').value.trim() || null;
    if (form.dataset.quote) store.editQuote(form.dataset.quote, { text, author });
    else store.addQuote({ text, author });
    go('quotes', { quoteId: null });
    return true;
  }
  return false;
}

/* --- export and import -------------------------------------------------- */

function ioClick(t) {
  const act = t.closest('[data-act]')?.dataset.act;

  if (t.closest('[data-k="history"]')) {
    t.closest('[data-k="history"]').classList.toggle('is-on');
    return true;
  }

  if (act === 'export') {
    const withHistory = root.querySelector('[data-k="history"]')?.classList.contains('is-on');
    download(`disciple-${today}.json`, exportText(withHistory));
    return true;
  }

  if (act === 'choose') {
    root.querySelector('.io__file-input')?.click();
    return true;
  }

  if (act === 'import') {
    if (!pendingImport) return true;
    const result = store.importJSON(pendingImport);
    pendingImport = null;
    if (result.ok) { go('settings'); return true; }
    /* The one message the import screen carries, because a refusal that says
     * nothing is indistinguishable from a button that does not work. */
    const line = root.querySelector('.io__file');
    if (line) line.textContent = result.error;
    return true;
  }
  return false;
}

/* "Include history" off strips the completion record: the `done` stamps on
 * overrides and on one-off tasks. Moves, skips and per-occurrence edits are
 * structure rather than history, so they stay — without them the exported
 * series would not describe the same task. */
function exportText(withHistory) {
  if (withHistory) return store.exportJSON();

  const doc = JSON.parse(store.exportJSON());
  for (const task of doc.tasks) {
    task.done = null;
    for (const [date, o] of Object.entries(task.overrides ?? {})) {
      delete o.done;
      if (Object.keys(o).length === 0) delete task.overrides[date];
    }
  }
  return JSON.stringify(doc, null, 2);
}

function download(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = el('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

root.addEventListener('change', (e) => {
  if (!e.target.classList.contains('io__file-input')) return;
  const file = e.target.files?.[0];
  if (!file) return;
  file.text().then((text) => {
    pendingImport = text;
    const io = root.querySelector('.io--import');
    io?.classList.add('has-file');
    const line = io?.querySelector('.io__file');
    if (line) line.textContent = file.name;
  });
});

/* ------------------------------------------------------------ persistence -- */

/* Writes are debounced, so the way out of the app is where data is lost.
 * Both events, because neither fires reliably on its own: pagehide is the
 * one Safari gives you, visibilitychange is the one that fires when the app
 * is backgrounded without being closed. */
window.addEventListener('pagehide', () => store.flush());
window.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') store.flush();
});

/* Coming back after midnight must not leave yesterday on screen. */
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (toISODate(new Date()) === today) return;
  if (route.anchor === today) route.anchor = toISODate(new Date());
  store.recordOpen(toISODate(new Date()));
  render();
});

/* ------------------------------------------------------------------ boot -- */

if (!loaded.ok) {
  /* The store is in read-only: it could not read what is there and must not
   * write over it. Say so once, in the one place a message can go. */
  console.warn('[disciple]', loaded.error);
}

/* Note the day, before the first render, so the Statistics screen counts
 * today whichever screen you landed on. It writes only when the day is new,
 * so this is free on every launch after the first of the day. */
store.recordOpen(today);

const fromHash = location.hash.slice(1);
if (SCREENS[fromHash]) route.screen = fromHash;
replaceRoute();
render();

window.addEventListener('popstate', (e) => {
  /* Back out of the editor first: it sits on top of a screen, not beside
   * one. Clearing the flag before closing stops onClose popping a second
   * entry for the press that just happened. */
  if (isEditorOpen() && !e.state?.editor) {
    editorEntry = false;
    closeEditor();
    return;
  }

  const next = e.state?.route;
  if (!next) return;
  /* Popping the editor's own entry lands back on the same screen; there is
   * nothing to redraw, and redrawing would re-scroll the day grid. */
  if (sameRoute(next, route) && !isEditorOpen()) return;
  Object.assign(route, next);
  render();
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}

/* Exposed for the browser-driving pass in BUILD.md section 4: it lets a test
 * assert on real state rather than on what the DOM happens to look like. */
window.__disciple = {
  store, route, render, openEditor, closeEditor, isEditorOpen,
  occurrences, dayLabel, minutesFromTime,
  get today() { return today; },
};
