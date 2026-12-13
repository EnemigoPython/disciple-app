/* editor.js — the task editor.
 *
 * Ported from the prototype's editor.js, which round 4 settled as a full
 * page with the recurring scope decided UP FRONT, as a permanent switch
 * rather than a prompt at the end, and round 5 filled in: the date grid, the
 * analogue clock, the length control and the repeat rules.
 *
 * What is gone from the prototype: the keypad and the hour/minute columns
 * (G1 chose the clock, and editor.css hides them), the common-times row (a
 * second way to do the dial's job), and the More expander (round 6 made the
 * fields always open). What is new is all the behaviour — the prototype's
 * date grid was December-only with inert arrows, and nothing it did survived
 * being closed.
 *
 * TWO RULES WORTH NOT BREAKING AGAIN, both of which cost real time in the
 * prototype:
 *
 *   The state attribute and the trigger attribute must not be the same name.
 *   `data-panel` was on both the form and its buttons, so
 *   `closest('[data-panel]')` matched the form from every click inside the
 *   editor and silently swallowed every interaction. The open panel is
 *   `data-open` on the form; `data-panel` is only ever on a button.
 *
 *   Do not reintroduce a collapse rule for .editor__fields. The expander is
 *   gone, so nothing can set the class that would open them again.
 */

import { el, btn } from '../dom.js';
import { TagIcon, CheckIcon } from '../icons.js';
import { StreakBadge } from '../components.js';
import {
  formatDuration, addDays, monthStart, monthLabel, daysInMonth, dayLabel,
  isoWeekday, weekStart,
} from '../format.js';
import { makeTask } from '../model.js';
import { occurrences, anchorsBetween } from '../recurrence.js';
import { streaksFor } from '../streaks.js';
import { cue } from '../audio.js';

const LENGTHS = [15, 30, 45, 60, 90, 120];
const FREQS = [
  ['none', 'Never'],
  ['daily', 'Daily'],
  ['weekly', 'Weekly'],
  ['monthly', 'Monthly'],
  ['yearly', 'Yearly'],
];
const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
/* Monday-first columns, mapped to the schema's Sunday-zero numbering. */
const COLUMN_TO_WEEKDAY = [1, 2, 3, 4, 5, 6, 0];
const UNIT = { daily: 'days', weekly: 'weeks', monthly: 'months', yearly: 'years' };
const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth'];

let host = null;
let state = null;

/* ------------------------------------------------------------- markup ----- */

const field = (name, label, ...control) =>
  el('div', `editor__field editor__field--${name}`,
    el('span', 'editor__label', label),
    el('div', 'editor__control', ...control));

/* A real month grid, navigable. The prototype's was December 2026 with inert
 * arrows — the one thing on this screen that could not be faked past a
 * review. */
function DatePanel(draft, pickerMonth, todayIso) {
  const grid = el('div', 'picker__grid');
  for (const d of WEEKDAY_LABELS) grid.append(el('span', 'picker__wd', d));

  const first = monthStart(pickerMonth);
  /* Monday-first: how many blanks before the 1st. */
  const pad = (isoWeekday(first) + 6) % 7;
  for (let i = 0; i < pad; i += 1) grid.append(el('span', 'picker__pad'));

  for (let d = 1; d <= daysInMonth(first); d += 1) {
    const date = `${first.slice(0, 8)}${String(d).padStart(2, '0')}`;
    const b = btn(`picker__day${date === draft.date ? ' is-on' : ''}`, String(d), { day: date });
    if (date === todayIso) b.classList.add('is-today');
    grid.append(b);
  }

  return el('div', 'picker picker--date',
    el('div', 'picker__head',
      btn('picker__nav', '‹', { nav: 'prev' }),
      el('span', 'picker__title', monthLabel(first)),
      btn('picker__nav', '›', { nav: 'next' })),
    grid,
    el('div', 'picker__quick',
      btn('picker__quick-opt', 'Today', { quick: 'today' }),
      btn('picker__quick-opt', 'Tomorrow', { quick: 'tomorrow' }),
      btn('picker__quick-opt', 'Next week', { quick: 'nextweek' }),
      btn('picker__quick-opt is-clear', 'No date', { quick: 'none' })));
}

/* An analogue clock. Hours live on two rings — 1-12 outside, 13-00 inside —
 * which is how a 24-hour dial avoids an AM/PM toggle. Picking an hour moves
 * it on to minutes, so the whole time is two taps.
 *
 * Five-minute granularity is all a dial can comfortably offer. That is an
 * accepted limit, recorded in DESIGN-REFERENCE 7: the keypad reached any
 * minute and lost anyway. */
function ClockPanel(draft) {
  const [dh, dm] = (draft.time || '07:00').split(':');
  const face = el('div', 'clock__face', el('div', 'clock__hand'), el('div', 'clock__center'));

  const num = (cls, label, data, angle) => {
    const b = btn(cls, label, data);
    b.style.setProperty('--a', `${angle}deg`);
    return b;
  };

  for (let h = 1; h <= 12; h += 1) {
    face.append(num('clock__num', String(h), { h: String(h) }, h * 30));
  }
  for (let i = 13; i <= 24; i += 1) {
    const v = i === 24 ? 0 : i;
    face.append(num('clock__num clock__num--inner', String(v).padStart(2, '0'),
      { h: String(v) }, (i - 12) * 30));
  }
  for (let m = 0; m < 60; m += 5) {
    face.append(num('clock__num clock__num--min', String(m).padStart(2, '0'),
      { m: String(m) }, m * 6));
  }

  const clock = el('div', 'clock',
    el('div', 'clock__readout',
      btn('clock__part clock__part--h is-on', dh, { part: 'h' }),
      el('span', 'clock__colon', ':'),
      btn('clock__part clock__part--m', dm, { part: 'm' })),
    face);
  clock.dataset.mode = 'h';
  clock.style.setProperty('--hand', `${(Number(dh) % 12) * 30}deg`);
  return clock;
}

function LengthControl(draft) {
  const range = Object.assign(el('input', 'length__range'), {
    type: 'range', min: '0', max: '240', step: '5',
    value: String(draft.lengthMin ?? 0),
  });
  range.dataset.k = 'lengthMin';

  /* Reads as "1.5h" at rest and as plain minutes once you tap into it, so one
   * control both states the value and takes it. */
  const value = Object.assign(el('input', 'length__value'), {
    type: 'text',
    inputMode: 'numeric',
    value: draft.lengthMin ? formatDuration(draft.lengthMin) : 'No length',
  });
  value.dataset.k = 'lengthMin';

  return el('div', 'length',
    el('div', 'length__readout', value, el('span', 'length__hint', 'min')),
    range,
    el('div', 'length__row',
      el('div', 'editor__opts',
        btn(`editor__opt${!draft.lengthMin ? ' is-on' : ''}`, 'None', { k: 'lengthMin', v: '' }),
        ...LENGTHS.map((m) => btn(
          `editor__opt${draft.lengthMin === m ? ' is-on' : ''}`,
          formatDuration(m), { k: 'lengthMin', v: String(m) })))));
}

/* Repeat. Each frequency gets the control it actually needs, and only that
 * one — weekly was the easy case and everything else was an afterthought
 * until round 5. */
function RepeatControl(draft) {
  const freq = el('div', 'editor__opts repeat__freq',
    ...FREQS.map(([v, label]) =>
      btn(`editor__opt${draft.freq === v ? ' is-on' : ''}`, label, { k: 'repeat', v })));

  const interval = el('div', 'repeat__interval',
    el('span', 'repeat__every', 'Every'),
    btn('repeat__step', '−', { step: '-1' }),
    el('span', 'repeat__n', String(draft.interval || 1)),
    btn('repeat__step', '+', { step: '1' }),
    el('span', 'repeat__unit', UNIT[draft.freq] || 'weeks'));

  const weekdays = el('div', 'repeat__weekdays',
    ...WEEKDAY_LABELS.map((label, i) => btn(
      `repeat__wd${draft.byWeekday.includes(COLUMN_TO_WEEKDAY[i]) ? ' is-on' : ''}`,
      label, { wd: String(COLUMN_TO_WEEKDAY[i]) })));

  /* "The 16th" and "the third Wednesday" are different rules, and a weekday
   * row cannot express either (change-13). Both readings are derived from
   * the date, so this only has to choose between them. */
  const base = draft.date || monthStart(draft.date || '2026-01-01');
  const dom = Number(base.slice(8, 10));
  const pos = Math.min(5, Math.floor((dom - 1) / 7) + 1);
  const monthly = el('div', 'repeat__monthly',
    btn(`repeat__mode${draft.monthMode === 'date' ? ' is-on' : ''}`,
      `On the ${dom}${ordinalSuffix(dom)}`, { mmode: 'date' }),
    btn(`repeat__mode${draft.monthMode === 'weekday' ? ' is-on' : ''}`,
      `On the ${ORDINALS[pos]} ${longDay(base)}`, { mmode: 'weekday' }));

  const yearly = el('div', 'repeat__yearly',
    el('span', 'repeat__note', draft.date ? `On ${dayLabel(draft.date).slice(4)}` : 'On this date'));

  const sentence = el('p', 'repeat__sentence',
    el('span', 'repeat__s-lead', 'Repeats'),
    el('span', 'repeat__s-part', sentenceFor(draft)));

  return el('div', 'repeat', sentence, freq, interval, weekdays, monthly, yearly);
}

const ordinalSuffix = (n) => {
  if (n % 100 >= 11 && n % 100 <= 13) return 'th';
  return ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
};

const LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const longDay = (iso) => LONG_DAYS[isoWeekday(iso)];

function sentenceFor(draft) {
  if (draft.freq === 'none') return 'never';
  const n = draft.interval || 1;
  const unit = n === 1
    ? { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year' }[draft.freq]
    : `${n} ${UNIT[draft.freq]}`;
  if (draft.freq === 'weekly' && draft.byWeekday.length) {
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const days = [...draft.byWeekday].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
      .map((d) => names[d]).join(', ');
    return `every ${unit} on ${days}`;
  }
  return `every ${unit}`;
}

function buildEditor(draft, { isNew, recurring, scope, tags, streakCount, pickerMonth, todayIso }) {
  const ed = el('form',
    `editor${isNew ? ' is-new' : ''}${recurring ? ' is-recurring' : ''} scope-${scope}`);
  ed.addEventListener('submit', (e) => e.preventDefault());

  const scopeBlock = el('div', 'editor__scope',
    el('p', 'editor__scope-what', ''),
    el('div', 'editor__scope-opts',
      btn(`editor__scope-opt${scope === 'one' ? ' is-on' : ''}`, 'This occurrence', { scope: 'one' }),
      btn(`editor__scope-opt${scope === 'all' ? ' is-on' : ''}`, 'All occurrences', { scope: 'all' })));

  const title = Object.assign(el('input', 'editor__title'), {
    type: 'text', placeholder: 'Title', value: draft.title || '',
  });
  title.dataset.k = 'title';

  /* Completion is per-occurrence by definition — there is no such thing as
   * completing a whole series — so this ignores the scope switch entirely,
   * and sits with the title rather than among the fields: it is a fact about
   * today, not a property of the task (change-6). */
  const check = btn('editor__done', el('span', 'editor__done-mark', CheckIcon()),
    { action: 'toggle-done' });
  check.setAttribute('aria-label', 'Complete');

  const when = el('div', 'editor__when',
    el('div', 'editor__when-row',
      btn(`editor__chip editor__chip--date${draft.date ? ' is-set' : ''}`,
        draft.date ? dayLabel(draft.date) : 'No date', { panel: 'date' }),
      btn(`editor__chip editor__chip--time${draft.time ? ' is-set' : ''}`,
        draft.time || 'Any time', { panel: 'time' })),
    el('div', 'editor__panel editor__panel--date', DatePanel(draft, pickerMonth, todayIso)),
    el('div', 'editor__panel editor__panel--time',
      el('div', 'picker picker--time', ClockPanel(draft))));

  const fields = el('div', 'editor__fields',
    field('length', 'Length', LengthControl(draft)),
    field('repeat', 'Repeat', RepeatControl(draft)),
    field('tags', 'Tags', el('div', 'editor__opts editor__opts--tags',
      ...tags.map((t) => {
        const on = draft.tagIds.includes(t.id);
        const b = btn(`editor__tag${on ? ' is-on' : ''}`,
          [el('span', 'editor__tag-icon', TagIcon(t.icon)),
           el('span', 'editor__tag-name', t.name)],
          { tag: t.id });
        b.style.setProperty('--tag-color', t.color);
        return b;
      }))),
    /* The streak is the reason the toggle exists, so it is shown beside it
     * rather than left to be discovered on Home. It also gives the tickbox
     * something to visibly move. */
    field('streak', 'Track streak',
      btn(`editor__toggle${draft.streakOn ? ' is-on' : ''}`, el('span', 'editor__knob'),
        { k: 'streakOn' }),
      StreakBadge({ count: streakCount })),
    field('location', 'Location', Object.assign(el('input', 'editor__input'), {
      type: 'text', placeholder: 'Where', value: draft.location || '',
    })),
    field('notes', 'Notes', Object.assign(el('textarea', 'editor__notes'), {
      placeholder: 'Anything worth remembering', value: draft.notes || '',
    })));
  fields.querySelector('.editor__field--location .editor__input').dataset.k = 'location';
  fields.querySelector('.editor__notes').dataset.k = 'notes';

  /* Delete takes its cue from the scope switch rather than offering its own
   * fork — with scope visible at all times, a second this-or-all choice is
   * the same question asked twice. */
  const confirm = el('div', 'editor__confirm',
    el('p', 'editor__confirm-q', ''),
    el('div', 'editor__confirm-opts',
      btn('editor__confirm-opt is-danger', 'Delete', { action: 'confirm-delete' }),
      btn('editor__confirm-opt is-quiet', 'Keep it', { action: 'cancel' })));

  const actions = el('div', 'editor__actions',
    isNew ? '' : btn('editor__action editor__action--delete', 'Delete', { action: 'delete' }),
    btn('editor__action editor__action--cancel', 'Cancel', { action: 'cancel' }),
    btn('editor__action editor__action--save', isNew ? 'Add' : 'Save', { action: 'save' }));

  ed.append(
    el('div', 'editor__grab'),
    el('h2', 'editor__heading', isNew ? 'New' : 'Edit'),
    scopeBlock, el('div', 'editor__title-row', check, title), when, fields, confirm, actions);

  if (draft.title) ed.classList.add('has-title');
  if (draft.done) ed.classList.add('is-done');
  if (draft.streakOn) ed.classList.add('is-tracking');
  if (draft.freq !== 'none') ed.classList.add('is-repeating');
  ed.dataset.freq = draft.freq;
  return ed;
}

/* --------------------------------------------------------- the draft ----- */

function draftFromTask(task, occurrence, scope) {
  const src = scope === 'one' && occurrence ? occurrence : task;
  const rule = task.rule;
  return {
    title: src.title ?? '',
    /* Three different things, depending on what is being edited:
     *   one occurrence  -> the date that occurrence falls on
     *   a whole series  -> the rule's START, which is the only date a series
     *                      has; showing "No date" there was true of the
     *                      record and useless to the reader
     *   a one-off       -> its date, or null. A backlog task carries null
     *                      explicitly: unscheduled is a fact about it, not an
     *                      absence to be filled in with today. */
    date: scope === 'one' && occurrence
      ? occurrence.date
      : (rule?.start ?? task.date ?? null),
    time: src.time ?? null,
    notes: src.notes ?? '',
    location: src.location ?? '',
    lengthMin: src.lengthMin ?? null,
    tagIds: [...(src.tagIds ?? [])],
    freq: rule?.freq ?? 'none',
    interval: rule?.interval ?? 1,
    byWeekday: rule?.byWeekday ? [...rule.byWeekday] : [],
    monthMode: rule?.byWeekdayPos != null ? 'weekday' : 'date',
    streakOn: !!task.streakEnabled,
    done: !!(occurrence?.done ?? task.done),
  };
}

const emptyDraft = (prefill, todayIso) => ({
  title: '',
  date: prefill?.date ?? todayIso,
  time: prefill?.time ?? null,
  notes: '',
  location: '',
  lengthMin: null,
  tagIds: [],
  freq: 'none',
  interval: 1,
  byWeekday: [],
  monthMode: 'date',
  streakOn: false,
  done: false,
});

/* ------------------------------------------------------------- opening ---- */

export function openEditor({
  store, taskId = null, anchorDate = null, prefill = null, todayIso, onClose,
}) {
  closeEditor(true);

  const task = taskId ? store.taskById(taskId) : null;
  const isNew = !task;
  const recurring = !!task?.rule;
  const occurrence = task && anchorDate
    ? occurrences(task, anchorDate, anchorDate, todayIso)
      .find((o) => o.anchorDate === anchorDate) ?? null
    : null;

  /* A recurring task opens on THIS occurrence: it is the thing that was
   * tapped, and widening the blast radius to the series by default is how
   * people edit things they did not mean to. */
  const scope = recurring ? 'one' : 'all';
  const draft = task ? draftFromTask(task, occurrence, scope) : emptyDraft(prefill, todayIso);

  state = {
    store, task, occurrence, anchorDate, isNew, recurring, scope, draft, todayIso,
    onClose: onClose ?? null,
    pickerMonth: monthStart(draft.date ?? todayIso),
  };

  host = el('div', 'editor-host editor-host--page');
  host.append(el('div', 'editor-host__scrim'), render());
  document.getElementById('app').append(host);

  requestAnimationFrame(() => host.classList.add('is-open'));

  /* Only a NEW task takes focus. Opening an existing one threw the keyboard
   * up over the content you came to read. */
  if (isNew) {
    setTimeout(() => host?.querySelector('.editor__title')?.focus({ preventScroll: true }), 240);
  }

  host.addEventListener('click', onClick);
  host.addEventListener('input', onInput);
  host.addEventListener('focusin', onFocusIn);
  host.addEventListener('focusout', onFocusOut);
  return host;
}

function render() {
  const { draft, isNew, recurring, scope, store, task, todayIso, pickerMonth } = state;
  const streakCount = task?.rule ? streaksFor(task, todayIso).currentStreak : 0;
  return buildEditor(draft, {
    isNew, recurring, scope, streakCount, pickerMonth, todayIso,
    tags: store.doc.tags,
  });
}

/** Rebuild the form in place. Used only by the actions that change its
 *  shape — the date grid's month, and the scope switch. Everything else
 *  mutates the DOM it already has, because a rebuild would take the caret
 *  and the keyboard with it. */
function rerender() {
  const ed = host.querySelector('.editor');
  const open = ed.dataset.open;
  const next = render();
  next.dataset.open = open ?? '';
  ed.replaceWith(next);
}

export function closeEditor(immediate = false) {
  if (!host) return;
  const h = host;
  const cb = state?.onClose ?? null;
  host = null;
  state = null;
  h.classList.remove('is-open');
  const done = () => { h.remove(); cb?.(); };
  if (immediate) done();
  else setTimeout(done, 200);
}

export const isEditorOpen = () => host != null;

/* ------------------------------------------------------------- writing ---- */

/** The rule the draft describes, or null for a one-off. */
function ruleFromDraft(draft, existing) {
  if (draft.freq === 'none') return null;
  const start = draft.date ?? state.todayIso;
  const rule = {
    freq: draft.freq,
    interval: Math.max(1, draft.interval || 1),
    byWeekday: null,
    byMonthDay: null,
    byWeekdayPos: null,
    /* The date chip IS the series start when the scope is the series, so
     * moving it moves the rule. Overrides keyed to anchors the new rule no
     * longer generates are ignored rather than resurrected — recurrence.js
     * checks isAnchor before honouring a stale key. */
    start,
    until: existing?.until ?? null,
    count: existing?.count ?? null,
  };

  if (draft.freq === 'weekly') {
    /* There is no such thing as a weekly rule that happens on no days. */
    rule.byWeekday = draft.byWeekday.length ? [...draft.byWeekday] : [isoWeekday(start)];
  }
  if (draft.freq === 'monthly') {
    if (draft.monthMode === 'weekday') {
      rule.byWeekday = [isoWeekday(start)];
      rule.byWeekdayPos = Math.min(5, Math.floor((Number(start.slice(8, 10)) - 1) / 7) + 1);
    } else {
      rule.byMonthDay = Number(start.slice(8, 10));
    }
  }
  return rule;
}

function save() {
  const { store, task, draft, isNew, scope, anchorDate } = state;
  const title = draft.title.trim();
  /* An untitled task is not a task. Nothing to warn about: the Add button
   * simply has nothing to add. */
  if (!title) {
    host.querySelector('.editor__title')?.focus();
    return;
  }

  const common = {
    title,
    notes: draft.notes.trim() || null,
    location: draft.location.trim() || null,
    lengthMin: draft.lengthMin,
    tagIds: [...draft.tagIds],
  };

  if (isNew) {
    const rule = ruleFromDraft(draft, null);
    store.addTask(makeTask({
      ...common,
      date: rule ? null : draft.date,
      time: draft.time,
      rule,
      streakEnabled: draft.streakOn,
    }, new Date().toISOString()));
    return closeEditor();
  }

  if (scope === 'one' && task.rule) {
    /* Keyed by the ORIGINAL anchor, even though the fields may move the
     * occurrence elsewhere. That is what lets it be moved twice. */
    store.editOccurrence(task.id, anchorDate, {
      ...common,
      movedDate: draft.date !== anchorDate ? draft.date : null,
      movedTime: draft.time !== task.time ? draft.time : null,
    });
    return closeEditor();
  }

  const rule = ruleFromDraft(draft, task.rule);
  store.editTask(task.id, {
    ...common,
    date: rule ? null : draft.date,
    time: draft.time,
    rule,
    streakEnabled: draft.streakOn,
  });
  return closeEditor();
}

/* --------------------------------------------------------- interaction ---- */

function setChip(which, text, isSet) {
  const chip = host.querySelector(`.editor__chip--${which}`);
  chip.textContent = text;
  chip.classList.toggle('is-set', isSet);
}

function setDate(date) {
  state.draft.date = date;
  setChip('date', date ? dayLabel(date) : 'No date', !!date);
  host.querySelector('.editor').dataset.open = '';
  /* The repeat sentence reads off the date — "the third Wednesday" moves
   * when the date does. */
  if (state.draft.freq === 'monthly' || state.draft.freq === 'yearly') rerender();
}

function setTime(time) {
  state.draft.time = time;
  setChip('time', time || 'Any time', !!time);
}

function syncLength(value, { fromReadout = false } = {}) {
  const ed = host.querySelector('.editor');
  const n = value === '' || value == null ? null : Number(value);
  state.draft.lengthMin = Number.isFinite(n) && n > 0 ? n : null;

  const readout = ed.querySelector('.length__value');
  /* Leave it alone while it is being typed into, or the caret jumps. */
  if (!fromReadout) {
    readout.value = state.draft.lengthMin
      ? (document.activeElement === readout
        ? String(state.draft.lengthMin)
        : formatDuration(state.draft.lengthMin))
      : (document.activeElement === readout ? '' : 'No length');
  }

  ed.querySelector('.length__range').value = String(state.draft.lengthMin ?? 0);
  for (const o of ed.querySelectorAll('.editor__field--length .editor__opt')) {
    const v = o.dataset.v === '' ? null : Number(o.dataset.v);
    o.classList.toggle('is-on', v === state.draft.lengthMin);
  }
}

function onFocusIn(e) {
  if (!e.target.classList.contains('length__value')) return;
  e.target.value = state.draft.lengthMin ? String(state.draft.lengthMin) : '';
  e.target.select();
}

function onFocusOut(e) {
  if (!e.target.classList.contains('length__value')) return;
  e.target.value = state.draft.lengthMin ? formatDuration(state.draft.lengthMin) : 'No length';
}

function onInput(e) {
  const ed = host.querySelector('.editor');
  const t = e.target;

  if (t.classList.contains('length__range')) return syncLength(t.value);
  if (t.classList.contains('length__value')) {
    return syncLength(t.value.replace(/[^0-9]/g, ''), { fromReadout: true });
  }

  const k = t.dataset.k;
  if (k === 'title') {
    state.draft.title = t.value;
    ed.classList.toggle('has-title', !!t.value.trim());
    return;
  }
  if (k === 'location') state.draft.location = t.value;
  if (k === 'notes') state.draft.notes = t.value;
}

function onClick(e) {
  const ed = host.querySelector('.editor');
  const t = e.target;

  if (t.closest('.editor-host__scrim')) return closeEditor();

  /* `data-panel` is ONLY ever on a button. See the header comment. */
  const panelBtn = t.closest('button[data-panel]');
  if (panelBtn) {
    const which = panelBtn.dataset.panel;
    ed.dataset.open = ed.dataset.open === which ? '' : which;
    return;
  }

  const nav = t.closest('[data-nav]');
  if (nav) {
    state.pickerMonth = monthStart(state.pickerMonth, nav.dataset.nav === 'next' ? 1 : -1);
    rerender();
    host.querySelector('.editor').dataset.open = 'date';
    return;
  }

  const day = t.closest('[data-day]');
  if (day) {
    for (const d of ed.querySelectorAll('.picker__day')) d.classList.remove('is-on');
    day.classList.add('is-on');
    return setDate(day.dataset.day);
  }

  const quick = t.closest('[data-quick]');
  if (quick) {
    const { todayIso } = state;
    const date = {
      today: todayIso,
      tomorrow: addDays(todayIso, 1),
      nextweek: addDays(weekStart(todayIso), 7),
      none: null,
    }[quick.dataset.quick];
    return setDate(date);
  }

  /* --- the clock ------------------------------------------------------- */

  const clock = ed.querySelector('.clock');

  const part = t.closest('[data-part]');
  if (part) {
    clock.dataset.mode = part.dataset.part;
    for (const p of ed.querySelectorAll('.clock__part')) p.classList.toggle('is-on', p === part);
    const v = part.dataset.part === 'h'
      ? (Number(ed.querySelector('.clock__part--h').textContent) % 12) * 30
      : Number(ed.querySelector('.clock__part--m').textContent) * 6;
    clock.style.setProperty('--hand', `${v}deg`);
    return;
  }

  const readHands = () =>
    `${ed.querySelector('.clock__part--h').textContent}:${ed.querySelector('.clock__part--m').textContent}`;

  const ch = t.closest('[data-h]');
  if (ch) {
    ed.querySelector('.clock__part--h').textContent = String(ch.dataset.h).padStart(2, '0');
    clock.style.setProperty('--hand', `${(Number(ch.dataset.h) % 12) * 30}deg`);
    /* Picking the hour hands you straight to the minutes — two taps, no
     * third one to say "now the minutes". */
    clock.dataset.mode = 'm';
    for (const p of ed.querySelectorAll('.clock__part')) {
      p.classList.toggle('is-on', p.classList.contains('clock__part--m'));
    }
    return setTime(readHands());
  }

  const cm = t.closest('[data-m]');
  if (cm) {
    ed.querySelector('.clock__part--m').textContent = String(cm.dataset.m).padStart(2, '0');
    clock.style.setProperty('--hand', `${Number(cm.dataset.m) * 6}deg`);
    setTime(readHands());
    /* The minute is the last thing the clock has to ask, so it closes itself
     * rather than waiting to be dismissed. Reset to hours for the next open. */
    ed.dataset.open = '';
    clock.dataset.mode = 'h';
    for (const p of ed.querySelectorAll('.clock__part')) {
      p.classList.toggle('is-on', p.classList.contains('clock__part--h'));
    }
    return;
  }

  /* --- length, repeat, tags -------------------------------------------- */

  const lenOpt = t.closest('.editor__field--length .editor__opt');
  if (lenOpt) return syncLength(lenOpt.dataset.v);

  const freqOpt = t.closest('.repeat__freq .editor__opt');
  if (freqOpt) {
    const v = freqOpt.dataset.v;
    /* Weekly with no day selected is not a rule, it is a half-finished one.
     * Rather than validate on save, the common case is pre-filled. */
    if (v === 'weekly' && !state.draft.byWeekday.length) {
      state.draft.byWeekday = [isoWeekday(state.draft.date ?? state.todayIso)];
    }
    state.draft.freq = v;
    rerender();
    return;
  }

  const step = t.closest('[data-step]');
  if (step) {
    state.draft.interval = Math.max(1, (state.draft.interval || 1) + Number(step.dataset.step));
    ed.querySelector('.repeat__n').textContent = String(state.draft.interval);
    ed.querySelector('.repeat__s-part').textContent = sentenceFor(state.draft);
    return;
  }

  const wd = t.closest('[data-wd]');
  if (wd) {
    const day = Number(wd.dataset.wd);
    const on = state.draft.byWeekday.includes(day);
    /* The last remaining day cannot be turned off. */
    if (on && state.draft.byWeekday.length === 1) {
      wd.classList.add('is-locked');
      setTimeout(() => wd.classList.remove('is-locked'), 320);
      return;
    }
    state.draft.byWeekday = on
      ? state.draft.byWeekday.filter((d) => d !== day)
      : [...state.draft.byWeekday, day];
    wd.classList.toggle('is-on', !on);
    ed.querySelector('.repeat__s-part').textContent = sentenceFor(state.draft);
    return;
  }

  const mmode = t.closest('[data-mmode]');
  if (mmode) {
    state.draft.monthMode = mmode.dataset.mmode;
    for (const m of ed.querySelectorAll('[data-mmode]')) {
      m.classList.toggle('is-on', m === mmode);
    }
    return;
  }

  const tag = t.closest('[data-tag]');
  if (tag) {
    const id = tag.dataset.tag;
    const on = state.draft.tagIds.includes(id);
    state.draft.tagIds = on
      ? state.draft.tagIds.filter((x) => x !== id)
      : [...state.draft.tagIds, id];
    tag.classList.toggle('is-on', !on);
    return;
  }

  const toggle = t.closest('.editor__toggle');
  if (toggle) {
    state.draft.streakOn = !state.draft.streakOn;
    toggle.classList.toggle('is-on', state.draft.streakOn);
    ed.classList.toggle('is-tracking', state.draft.streakOn);
    return;
  }

  const scopeOpt = t.closest('.editor__scope-opt');
  if (scopeOpt) {
    const next = scopeOpt.dataset.scope;
    if (next === state.scope) return;
    state.scope = next;
    state.draft = draftFromTask(state.task, state.occurrence, next);
    rerender();
    return;
  }

  /* --- the actions ----------------------------------------------------- */

  const action = t.closest('[data-action]')?.dataset.action;
  if (!action) return;

  if (action === 'toggle-done') return toggleDone(ed);

  if (action === 'cancel') {
    if (ed.classList.contains('is-confirming')) {
      ed.classList.remove('is-confirming');
      return;
    }
    return closeEditor();
  }

  if (action === 'delete') return askToDelete(ed);
  if (action === 'confirm-delete') return doDelete();
  if (action === 'save') return save();
}

/* Ticking writes through immediately rather than waiting for Save: it is a
 * fact about this occurrence, not an edit to the task, and the whole point of
 * the round-7 feel is that it lands the moment you tap it. */
function toggleDone(ed) {
  const { store, task, anchorDate, draft, todayIso } = state;
  if (task) store.toggleDone(task.id, anchorDate ?? task.date);

  draft.done = task
    ? !!(task.rule ? task.overrides[anchorDate]?.done : task.done)
    : !draft.done;

  ed.classList.toggle('is-done', draft.done);

  const badge = ed.querySelector('.editor__field--streak .streak');
  const count = ed.querySelector('.editor__field--streak .streak__count');
  if (count && task?.rule) {
    count.textContent = String(streaksFor(task, todayIso).currentStreak);
  }

  if (draft.done) {
    ed.classList.remove('just-done');
    void ed.offsetWidth;
    ed.classList.add('just-done');
    badge?.classList.add('just-up');
    setTimeout(() => {
      ed.classList.remove('just-done');
      badge?.classList.remove('just-up');
    }, 900);
    if (store.doc.settings.sound) cue('streak');
  }
}

/* The wording follows the scope switch — the question is already answered. */
function askToDelete(ed) {
  const { task, scope, todayIso } = state;
  const one = scope === 'one' && state.recurring;

  let question;
  if (one) question = 'Skip this occurrence? The rest of the series stays.';
  else if (state.recurring) {
    const n = anchorsBetween(task.rule, task.rule.start, todayIso).length;
    question = `Delete the whole series? ${n} ${n === 1 ? 'occurrence' : 'occurrences'} so far.`;
  } else question = 'Delete this task?';

  ed.querySelector('.editor__confirm-q').textContent = question;
  ed.querySelector('[data-action="confirm-delete"]').textContent = one ? 'Skip it' : 'Delete';
  ed.classList.add('is-confirming');
}

function doDelete() {
  const { store, task, scope, anchorDate } = state;
  if (scope === 'one' && state.recurring) store.skipOccurrence(task.id, anchorDate);
  else store.deleteTask(task.id);
  closeEditor();
}
