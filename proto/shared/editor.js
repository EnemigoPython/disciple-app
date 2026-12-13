// The task editor — markup and controller.
//
// Round 4 settled the surface: a full page with the recurring scope decided
// up front, as a permanent switch rather than a prompt at the end. Round 5
// is about the three controls that were still stubs — date/time, length, and
// repeat — so those are emitted here in full and each variant decides how
// they present.
//
// Everything is a superset: the sentence form, the panels and the typed
// inputs all render, and a stylesheet shows the ones its approach uses.

import { el, TagIcon, CheckIcon, StreakBadge, formatDuration } from './components.js';
import { TAGS } from '../data.js';
import { cue } from './audio.js';

const TAG_LIST = Object.values(TAGS);
const LENGTHS = [15, 30, 45, 60, 90, 120];
const FREQS = [
  ['none', 'Never'],
  ['daily', 'Daily'],
  ['weekly', 'Weekly'],
  ['monthly', 'Monthly'],
  ['yearly', 'Yearly'],
];
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const UNIT = { daily: 'days', weekly: 'weeks', monthly: 'months', yearly: 'years' };
const COMMON_TIMES = ['06:00', '07:00', '08:00', '09:00', '12:00', '17:00', '18:30', '21:00'];

let host = null;
let current = null;
let onCloseCb = null;

/* ------------------------------------------------------------ markup ----- */

const btn = (cls, text, data = {}) => {
  if (text === '') return '';
  const b = el('button', cls, text);
  b.type = 'button';
  Object.assign(b.dataset, data);
  return b;
};

const field = (name, label, ...control) =>
  el('div', `editor__field editor__field--${name}`,
    el('span', 'editor__label', label),
    el('div', 'editor__control', ...control));

/* A month grid for the date. Dates are illustrative — this is a visual
 * prototype, not the recurrence engine. */
function DatePanel(draft) {
  const grid = el('div', 'picker__grid');
  WEEKDAYS.forEach((d) => grid.append(el('span', 'picker__wd', d)));
  // December 2026 starts on a Tuesday; 31 days.
  for (let i = 0; i < 1; i++) grid.append(el('span', 'picker__pad'));
  for (let d = 1; d <= 31; d++) {
    const b = btn('picker__day' + (d === 16 ? ' is-on' : ''), String(d), { day: String(d) });
    if (d === 16) b.classList.add('is-today');
    grid.append(b);
  }
  return el('div', 'picker picker--date',
    el('div', 'picker__head',
      btn('picker__nav', '‹', { nav: 'prev' }),
      el('span', 'picker__title', 'December 2026'),
      btn('picker__nav', '›', { nav: 'next' })),
    grid,
    el('div', 'picker__quick',
      btn('picker__quick-opt', 'Today', { quick: 'today' }),
      btn('picker__quick-opt', 'Tomorrow', { quick: 'tomorrow' }),
      btn('picker__quick-opt', 'Next week', { quick: 'nextweek' }),
      btn('picker__quick-opt is-clear', 'No date', { quick: 'none' })));
}

function TimePanel(draft) {
  const hours = el('div', 'picker__col picker__col--h',
    ...Array.from({ length: 24 }, (_, h) =>
      btn('picker__t' + (draft.time?.startsWith(String(h).padStart(2, '0')) ? ' is-on' : ''),
        String(h).padStart(2, '0'), { hour: String(h) })));
  const mins = el('div', 'picker__col picker__col--m',
    ...['00', '15', '30', '45'].map((m) =>
      btn('picker__t' + (draft.time?.endsWith(m) ? ' is-on' : ''), m, { min: m })));

  return el('div', 'picker picker--time',
    el('div', 'picker__common',
      ...COMMON_TIMES.map((t) =>
        btn('picker__quick-opt' + (draft.time === t ? ' is-on' : ''), t, { settime: t })),
      btn('picker__quick-opt is-clear', 'Any time', { settime: '' })),
    el('div', 'picker__cols', hours, mins),
    ClockPanel(draft),
    KeypadPanel(draft));
}

/* Length: a slider, a preset row and a typed box, all driving one value.
 * Which of the three a variant shows is its decision. */
/* An analogue clock. Hours live on two rings — 1-12 outside, 13-00 inside —
 * which is how a 24-hour dial avoids an AM/PM toggle. Picking an hour moves
 * it on to minutes, so the whole time is two taps.
 *
 * Positioning is one transform per number: rotate out to the angle, push out
 * by the ring radius, then counter-rotate so the digit itself stays upright. */
function ClockPanel(draft) {
  const [dh, dm] = (draft.time || '07:00').split(':');
  const face = el('div', 'clock__face', el('div', 'clock__hand'), el('div', 'clock__center'));

  const num = (cls, label, data, angle) => {
    const b = btn(cls, label, data);
    b.style.setProperty('--a', angle + 'deg');
    return b;
  };

  for (let h = 1; h <= 12; h++) face.append(num('clock__num', String(h), { h: String(h) }, h * 30));
  for (let i = 13; i <= 24; i++) {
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
  clock.style.setProperty('--hand', (Number(dh) % 12) * 30 + 'deg');
  return clock;
}

/* Typing the time as four digits, the way you would read it aloud. */
function KeypadPanel(draft) {
  const keys = el('div', 'keypad__keys');
  for (let n = 1; n <= 9; n++) keys.append(btn('keypad__key', String(n), { digit: String(n) }));
  keys.append(btn('keypad__key is-quiet', 'Clear', { digit: 'clear' }));
  keys.append(btn('keypad__key', '0', { digit: '0' }));
  keys.append(btn('keypad__key is-quiet', '⌫', { digit: 'back' }));

  return el('div', 'keypad',
    el('div', 'keypad__display', el('span', 'keypad__value', draft.time || '--:--')),
    keys);
}

function LengthControl(draft) {
  const range = Object.assign(el('input', 'length__range'), {
    type: 'range', min: '0', max: '240', step: '5',
    value: String(draft.lengthMin ?? 0),
  });
  range.dataset.k = 'lengthMin';

  // Reads as "1.5h" at rest and as plain minutes once you tap into it, so
  // one control both states the value and takes it.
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
        btn('editor__opt' + (!draft.lengthMin ? ' is-on' : ''), 'None', { k: 'lengthMin', v: '' }),
        ...LENGTHS.map((m) =>
          btn('editor__opt' + (draft.lengthMin === m ? ' is-on' : ''), formatDuration(m),
            { k: 'lengthMin', v: String(m) })))));
}

/* Repeat. The point of this round: weekly is the easy case, and everything
 * else was an afterthought. Each frequency now gets the control it actually
 * needs, and only that one. */
function RepeatControl(draft) {
  const freq = el('div', 'editor__opts repeat__freq',
    ...FREQS.map(([v, label]) =>
      btn('editor__opt' + (draft.repeat === v ? ' is-on' : ''), label, { k: 'repeat', v })));

  const interval = el('div', 'repeat__interval',
    el('span', 'repeat__every', 'Every'),
    btn('repeat__step', '−', { step: '-1' }),
    el('span', 'repeat__n', String(draft.interval || 1)),
    btn('repeat__step', '+', { step: '1' }),
    el('span', 'repeat__unit', UNIT[draft.repeat] || 'weeks'));

  const weekdays = el('div', 'repeat__weekdays',
    ...WEEKDAYS.map((d, i) =>
      btn('repeat__wd' + ((draft.byWeekday || []).includes(i) ? ' is-on' : ''), d, { wd: String(i) })));

  // Monthly is the case that gets forgotten: "the 16th" and "the third
  // Wednesday" are different rules and a weekday row cannot express either.
  const monthly = el('div', 'repeat__monthly',
    btn('repeat__mode is-on', 'On the 16th', { mmode: 'date' }),
    btn('repeat__mode', 'On the third Wednesday', { mmode: 'weekday' }));

  const yearly = el('div', 'repeat__yearly', el('span', 'repeat__note', 'On 16 December'));

  const sentence = el('p', 'repeat__sentence',
    el('span', 'repeat__s-lead', 'Repeats'),
    el('button', 'repeat__s-part', 'every week'),
    el('span', 'repeat__s-mid', 'on'),
    el('button', 'repeat__s-part', 'Mon, Wed, Fri'));

  return el('div', 'repeat', sentence, freq, interval, weekdays, monthly, yearly);
}

function buildEditor(draft, { isNew, recurring }) {
  const ed = el('form',
    `editor${isNew ? ' is-new' : ''}${recurring ? ' is-recurring' : ''} scope-${recurring ? 'one' : 'all'}`);
  ed.addEventListener('submit', (e) => e.preventDefault());

  const scope = el('div', 'editor__scope',
    el('p', 'editor__scope-what', ''),   // styled as the "Editing" label
    el('div', 'editor__scope-opts',
      btn('editor__scope-opt is-on', 'This occurrence', { scope: 'one' }),
      btn('editor__scope-opt', 'All occurrences', { scope: 'all' })));

  const title = Object.assign(el('input', 'editor__title'), {
    type: 'text', placeholder: 'Title', value: draft.title || '',
  });
  title.dataset.k = 'title';

  /* Completion is per-occurrence by definition — there is no such thing as
   * completing a whole series — so this ignores the scope switch entirely
   * and always means "this one". That is also why it sits with the title
   * rather than among the fields: it is a fact about today, not a property
   * of the task. */
  const check = el('button', 'editor__done', el('span', 'editor__done-mark', CheckIcon()));
  check.type = 'button';
  check.dataset.action = 'toggle-done';
  check.setAttribute('aria-label', 'Complete');

  const titleRow = el('div', 'editor__title-row', check, title);

  const when = el('div', 'editor__when',
    el('div', 'editor__when-row',
      btn('editor__chip editor__chip--date', draft.date || 'No date', { panel: 'date' }),
      btn('editor__chip editor__chip--time', draft.time || 'Any time', { panel: 'time' })),
    el('div', 'editor__panel editor__panel--date', DatePanel(draft)),
    el('div', 'editor__panel editor__panel--time', TimePanel(draft)));

  const more = btn('editor__more', 'More');

  const fields = el('div', 'editor__fields',
    field('length', 'Length', LengthControl(draft)),
    field('repeat', 'Repeat', RepeatControl(draft)),
    field('tags', 'Tags', el('div', 'editor__opts editor__opts--tags',
      ...TAG_LIST.map((t) => {
        const on = (draft.tagIds || []).includes(t.id);
        const b = btn(`editor__tag${on ? ' is-on' : ''}`, '', { tag: t.id });
        const real = el('button', `editor__tag${on ? ' is-on' : ''}`,
          el('span', 'editor__tag-icon', TagIcon(t.icon)),
          el('span', 'editor__tag-name', t.name));
        real.type = 'button';
        real.dataset.tag = t.id;
        real.style.setProperty('--tag-color', t.color);
        return real;
      }))),
    /* The streak is the reason the toggle exists, so it is shown beside
      * it rather than left to be discovered on Home. It also gives the
      * editor's tickbox something to visibly move. */
    field('streak', 'Track streak',
      (() => {
        const b = el('button', `editor__toggle${draft.streakOn ? ' is-on' : ''}`, el('span', 'editor__knob'));
        b.type = 'button'; b.dataset.k = 'streakOn';
        return b;
      })(),
      StreakBadge({ count: draft.streakCount })),
    field('location', 'Location', Object.assign(el('input', 'editor__input'), {
      type: 'text', placeholder: 'Where', value: draft.location || '',
    })),
    field('notes', 'Notes', Object.assign(el('textarea', 'editor__notes'), {
      placeholder: 'Anything worth remembering', value: draft.notes || '',
    })));

  /* Delete now takes its cue from the scope switch rather than offering its
   * own fork — with scope visible at all times, a second this-or-all choice
   * is just the same question asked twice. */
  const confirm = el('div', 'editor__confirm',
    el('p', 'editor__confirm-q', ''),
    el('div', 'editor__confirm-opts',
      btn('editor__confirm-opt is-danger', 'Delete', { action: 'confirm-delete' }),
      btn('editor__confirm-opt is-quiet', 'Keep it', { action: 'cancel' })));

  const actions = el('div', 'editor__actions',
    btn('editor__action editor__action--delete', isNew ? '' : 'Delete', { action: 'delete' }),
    btn('editor__action editor__action--cancel', 'Cancel', { action: 'cancel' }),
    btn('editor__action editor__action--save', isNew ? 'Add' : 'Save', { action: 'save' }));

  ed.append(
    el('div', 'editor__grab'),
    el('h2', 'editor__heading', isNew ? 'New' : 'Edit'),
    scope, titleRow, when, more, fields, confirm, actions
  );
  if (draft.title) ed.classList.add('has-title');
  if (draft.done) ed.classList.add('is-done');
  if (draft.streakOn) ed.classList.add('is-tracking');
  if (draft.repeat && draft.repeat !== 'none') ed.classList.add('is-repeating');
  ed.dataset.freq = draft.repeat || 'none';
  return ed;
}

/* --------------------------------------------------------- controller ---- */

const draftFrom = (task, prefill) => ({
  title: task?.title || '',
  // A backlog task carries date: null explicitly — it is unscheduled, which
  // is a fact about it, not an absence to be filled in with today.
  date: prefill?.date ?? (task && 'date' in task ? task.date : task ? 'Wed 16 Dec' : ''),
  time: prefill?.time ?? task?.time ?? '',
  notes: task?.notes || '',
  location: task?.location || '',
  lengthMin: task?.lengthMin ?? null,
  tagIds: (task?.tags || []).map((t) => t.id),
  repeat: task?.streak != null ? 'daily' : 'none',
  interval: 1,
  byWeekday: [],
  streakOn: task?.streak != null,
  streakCount: task?.streak ?? 0,
  done: task?.state === 'done',
});

export function openEditor({ task = null, prefill = null, mode = 'page', onClose } = {}) {
  closeEditor(true);
  onCloseCb = onClose || null;

  const isNew = !task;
  const recurring = !isNew && task.streak != null;
  const draft = draftFrom(task, prefill);
  current = { task, draft, changed: new Set(), isNew, recurring, mode };

  host = el('div', `editor-host editor-host--${mode}`);
  host.append(el('div', 'editor-host__scrim'), buildEditor(draft, { isNew, recurring }));
  document.getElementById('proto-root').append(host);

  requestAnimationFrame(() => host.classList.add('is-open'));

  /* Only a NEW task takes focus. Opening an existing one threw the keyboard
   * up over the content you came to read, which is the opposite of helpful. */
  if (isNew) {
    setTimeout(() => host?.querySelector('.editor__title')?.focus({ preventScroll: true }), 240);
  }

  host.addEventListener('click', onClick);
  host.addEventListener('input', onInput);

  // The length readout shows "1.5h" at rest and "90" while being edited.
  host.addEventListener('focusin', (e) => {
    if (!e.target.classList.contains('length__value')) return;
    e.target.value = current.draft.lengthMin ? String(current.draft.lengthMin) : '';
    e.target.select();
  });
  host.addEventListener('focusout', (e) => {
    if (!e.target.classList.contains('length__value')) return;
    e.target.value = current.draft.lengthMin ? formatDuration(current.draft.lengthMin) : 'No length';
  });

  return host;
}

export function closeEditor(immediate = false) {
  if (!host) return;
  const h = host;
  host = null; current = null;
  h.classList.remove('is-open');
  const done = () => { h.remove(); onCloseCb?.(); onCloseCb = null; };
  immediate ? done() : setTimeout(done, 200);
}

/* No save-time scope prompt. The This occurrence / All occurrences switch is
 * permanently on screen, so asking again on save is asking the same question
 * twice — the same reason delete reads the switch rather than offering its
 * own fork. */

const setScope = (ed, v) => {
  ed.classList.toggle('scope-one', v === 'one');
  ed.classList.toggle('scope-all', v === 'all');
  ed.querySelectorAll('.editor__scope-opt').forEach((o) =>
    o.classList.toggle('is-on', o.dataset.scope === v));
};

function syncLength(ed, value, { fromReadout = false } = {}) {
  const n = value === '' || value == null ? null : Number(value);
  current.draft.lengthMin = Number.isFinite(n) ? n : null;
  current.changed.add('lengthMin');

  const readout = ed.querySelector('.length__value');
  // Leave it alone while it is being typed into, or the caret jumps.
  if (!fromReadout) {
    readout.value = current.draft.lengthMin
      ? (document.activeElement === readout
          ? String(current.draft.lengthMin)
          : formatDuration(current.draft.lengthMin))
      : (document.activeElement === readout ? '' : 'No length');
  }

  ed.querySelector('.length__range').value = String(current.draft.lengthMin ?? 0);
  ed.querySelectorAll('.editor__field--length .editor__opt').forEach((o) =>
    o.classList.toggle('is-on', (o.dataset.v === '' ? null : Number(o.dataset.v)) === current.draft.lengthMin));
}

function onInput(e) {
  const ed = host.querySelector('.editor');
  const k = e.target.dataset.k;
  if (e.target.classList.contains('length__range')) return syncLength(ed, e.target.value);
  if (e.target.classList.contains('length__value')) {
    const digits = e.target.value.replace(/[^0-9]/g, '');
    return syncLength(ed, digits, { fromReadout: true });
  }
  if (k) current.changed.add(k);
  if (e.target.classList.contains('editor__notes')) current.changed.add('notes');
  ed.classList.toggle('has-title', !!ed.querySelector('.editor__title').value.trim());
}

function onClick(e) {
  const ed = host.querySelector('.editor');
  const t = e.target;

  if (t.closest('.editor-host__scrim')) return closeEditor();

  if (t.closest('.editor__more')) { ed.classList.toggle('is-expanded'); return; }

  // Date / time panels
  const panelBtn = t.closest('button[data-panel]');
  if (panelBtn) {
    const which = panelBtn.dataset.panel;
    ed.dataset.open = ed.dataset.open === which ? '' : which;
    return;
  }

  const day = t.closest('[data-day]');
  if (day) {
    ed.querySelectorAll('.picker__day').forEach((d) => d.classList.remove('is-on'));
    day.classList.add('is-on');
    ed.querySelector('.editor__chip--date').textContent = `${day.dataset.day} Dec`;
    ed.querySelector('.editor__chip--date').classList.add('is-set');
    current.changed.add('date');
    ed.dataset.open = '';
    return;
  }

  const quick = t.closest('[data-quick]');
  if (quick) {
    const map = { today: 'Wed 16 Dec', tomorrow: 'Thu 17 Dec', nextweek: 'Wed 23 Dec', none: 'No date' };
    const chipEl = ed.querySelector('.editor__chip--date');
    chipEl.textContent = map[quick.dataset.quick];
    chipEl.classList.toggle('is-set', quick.dataset.quick !== 'none');
    current.changed.add('date');
    ed.dataset.open = '';
    return;
  }

  const setTime = t.closest('[data-settime]');
  if (setTime) {
    const v = setTime.dataset.settime;
    const chipEl = ed.querySelector('.editor__chip--time');
    chipEl.textContent = v || 'Any time';
    chipEl.classList.toggle('is-set', !!v);
    current.draft.time = v;
    current.changed.add('time');
    ed.dataset.open = '';
    return;
  }

  const hour = t.closest('[data-hour]');
  const min = t.closest('[data-min]');
  if (hour || min) {
    const col = (hour || min).parentElement;
    col.querySelectorAll('.picker__t').forEach((x) => x.classList.remove('is-on'));
    (hour || min).classList.add('is-on');
    const h = ed.querySelector('.picker__col--h .is-on')?.dataset.hour ?? '7';
    const m = ed.querySelector('.picker__col--m .is-on')?.dataset.min ?? '00';
    const v = `${String(h).padStart(2, '0')}:${m}`;
    const chipEl = ed.querySelector('.editor__chip--time');
    chipEl.textContent = v;
    chipEl.classList.add('is-set');
    current.draft.time = v;
    current.changed.add('time');
    return;
  }

  // Clock
  const clock = ed.querySelector('.clock');
  const setTimeChip = (v) => {
    const chipEl = ed.querySelector('.editor__chip--time');
    chipEl.textContent = v || 'Any time';
    chipEl.classList.toggle('is-set', !!v);
    current.draft.time = v;
    current.changed.add('time');
  };

  const part = t.closest('[data-part]');
  if (part) {
    clock.dataset.mode = part.dataset.part;
    ed.querySelectorAll('.clock__part').forEach((p) =>
      p.classList.toggle('is-on', p === part));
    const v = part.dataset.part === 'h'
      ? (Number(ed.querySelector('.clock__part--h').textContent) % 12) * 30
      : Number(ed.querySelector('.clock__part--m').textContent) * 6;
    clock.style.setProperty('--hand', v + 'deg');
    return;
  }

  const ch = t.closest('[data-h]');
  if (ch) {
    ed.querySelector('.clock__part--h').textContent = String(ch.dataset.h).padStart(2, '0');
    clock.style.setProperty('--hand', (Number(ch.dataset.h) % 12) * 30 + 'deg');
    // Picking the hour hands you straight to the minutes — two taps, no
    // third one to say "now the minutes".
    clock.dataset.mode = 'm';
    ed.querySelectorAll('.clock__part').forEach((p) =>
      p.classList.toggle('is-on', p.classList.contains('clock__part--m')));
    setTimeChip(ed.querySelector('.clock__part--h').textContent + ':' +
      ed.querySelector('.clock__part--m').textContent);
    return;
  }

  const cm = t.closest('[data-m]');
  if (cm) {
    ed.querySelector('.clock__part--m').textContent = String(cm.dataset.m).padStart(2, '0');
    clock.style.setProperty('--hand', Number(cm.dataset.m) * 6 + 'deg');
    setTimeChip(ed.querySelector('.clock__part--h').textContent + ':' +
      ed.querySelector('.clock__part--m').textContent);

    // The minute is the last thing the clock has to ask, so it closes itself
    // rather than waiting to be dismissed. Reset to hours for the next open.
    ed.dataset.open = '';
    clock.dataset.mode = 'h';
    ed.querySelectorAll('.clock__part').forEach((p) =>
      p.classList.toggle('is-on', p.classList.contains('clock__part--h')));
    return;
  }

  // Keypad
  const key = t.closest('[data-digit]');
  if (key) {
    const out = ed.querySelector('.keypad__value');
    let digits = (current.draft.typed || '');
    const d = key.dataset.digit;
    if (d === 'clear') digits = '';
    else if (d === 'back') digits = digits.slice(0, -1);
    else if (digits.length < 4) digits += d;
    current.draft.typed = digits;

    const padded = digits.padEnd(4, '-');
    const v = padded.slice(0, 2) + ':' + padded.slice(2);
    out.textContent = v;
    if (digits.length === 4) {
      const hh = Math.min(23, Number(digits.slice(0, 2)));
      const mm = Math.min(59, Number(digits.slice(2)));
      const clean = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
      out.textContent = clean;
      setTimeChip(clean);
    }
    return;
  }

  // Length presets
  const lenOpt = t.closest('.editor__field--length .editor__opt');
  if (lenOpt) return syncLength(ed, lenOpt.dataset.v);

  // Repeat
  const freqOpt = t.closest('.repeat__freq .editor__opt');
  if (freqOpt) {
    // Weekly with no day selected is not a rule, it is a half-finished one.
    // Rather than validate on save, the common case is simply pre-filled.
    if (freqOpt.dataset.v === 'weekly' && !ed.querySelector('.repeat__wd.is-on')) {
      ed.querySelectorAll('.repeat__wd')[2].classList.add('is-on');   // today
      current.changed.add('byWeekday');
    }
    ed.querySelectorAll('.repeat__freq .editor__opt').forEach((o) => o.classList.remove('is-on'));
    freqOpt.classList.add('is-on');
    const v = freqOpt.dataset.v;
    current.draft.repeat = v;
    current.changed.add('repeat');
    ed.dataset.freq = v;
    ed.classList.toggle('is-repeating', v !== 'none');
    ed.querySelector('.repeat__unit').textContent = UNIT[v] || '';
    return;
  }

  const step = t.closest('[data-step]');
  if (step) {
    const n = Math.max(1, (current.draft.interval || 1) + Number(step.dataset.step));
    current.draft.interval = n;
    current.changed.add('interval');
    ed.querySelector('.repeat__n').textContent = String(n);
    return;
  }

  const wd = t.closest('[data-wd]');
  if (wd) {
    // The last remaining day cannot be turned off — there is no such thing as
    // a weekly rule that happens on no days.
    const on = ed.querySelectorAll('.repeat__wd.is-on');
    if (wd.classList.contains('is-on') && on.length === 1) {
      wd.classList.add('is-locked');
      setTimeout(() => wd.classList.remove('is-locked'), 320);
      return;
    }
    wd.classList.toggle('is-on');
    current.changed.add('byWeekday');
    return;
  }

  const mmode = t.closest('[data-mmode]');
  if (mmode) {
    ed.querySelectorAll('[data-mmode]').forEach((m) => m.classList.remove('is-on'));
    mmode.classList.add('is-on');
    current.changed.add('repeat');
    return;
  }

  const tag = t.closest('[data-tag]');
  if (tag) { tag.classList.toggle('is-on'); current.changed.add('tagIds'); return; }

  const toggle = t.closest('.editor__toggle');
  if (toggle) {
    toggle.classList.toggle('is-on');
    ed.classList.toggle('is-tracking', toggle.classList.contains('is-on'));
    current.changed.add('streakOn');
    return;
  }

  const scopeOpt = t.closest('.editor__scope-opt');
  if (scopeOpt) return setScope(ed, scopeOpt.dataset.scope);

  const action = t.closest('[data-action]')?.dataset.action;
  if (!action) return;

  if (action === 'toggle-done') {
    current.draft.done = !current.draft.done;
    current.changed.add('done');
    ed.classList.toggle('is-done', current.draft.done);
    const badge = ed.querySelector('.editor__field--streak .streak');
    const count = ed.querySelector('.editor__field--streak .streak__count');

    if (current.draft.done) {
      ed.classList.remove('just-done');
      void ed.offsetWidth;
      ed.classList.add('just-done');
      if (count) count.textContent = String(current.draft.streakCount + 1);
      badge?.classList.add('just-up');
      setTimeout(() => {
        ed.classList.remove('just-done');
        badge?.classList.remove('just-up');
      }, 900);
      cue(document.documentElement.dataset.cue || 'quiet');
    } else if (count) {
      count.textContent = String(current.draft.streakCount);
    }
    return;
  }

  if (action === 'cancel') {
    if (ed.classList.contains('is-confirming')) { ed.classList.remove('is-confirming'); return; }
    return closeEditor();
  }

  if (action === 'delete') {
    // The wording follows the scope switch — the question is already answered.
    const one = ed.classList.contains('scope-one') && current.recurring;
    ed.querySelector('.editor__confirm-q').textContent = one
      ? 'Skip this occurrence? The rest of the series stays.'
      : current.recurring
        ? 'Delete the whole series? All 47 occurrences go.'
        : 'Delete this task?';
    ed.querySelector('[data-action="confirm-delete"]').textContent = one ? 'Skip it' : 'Delete';
    ed.classList.add('is-confirming');
    return;
  }

  if (action === 'confirm-delete') return closeEditor();

  if (action === 'save') return closeEditor();
}
