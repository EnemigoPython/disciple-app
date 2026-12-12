// The task editor — markup and controller.
//
// Round 4 goes WIDE, so this emits a superset of everything any of the five
// approaches might want and lets each stylesheet decide what a given piece
// is: the scope control can sit at the top as a persistent segmented switch
// or in the footer as a save-time prompt; the "More" fields can expand in
// place or cover the sheet like a pushed panel. Same markup either way.
//
// The one real structural fork is WHERE the editor mounts — over everything,
// or inline in the list where the task sits — so that is declared per variant
// (`editorMode`) rather than faked in CSS.

import { el, TagIcon, formatDuration } from './components.js';
import { TAGS } from '../data.js';

const TAG_LIST = Object.values(TAGS);
const LENGTHS = [null, 15, 20, 30, 45, 60, 90, 120];
const REPEATS = [
  ['none', 'Never'],
  ['daily', 'Daily'],
  ['weekly', 'Weekly'],
  ['monthly', 'Monthly'],
  ['yearly', 'Yearly'],
];
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/* ------------------------------------------------------------- state ----- */

let host = null;       // the overlay element
let current = null;    // { task, draft, changed:Set, isNew, mode }
let onCloseCb = null;

const field = (name, label, control, mod = '') =>
  el('div', `editor__field editor__field--${name} ${mod}`.trim(),
    el('span', 'editor__label', label),
    el('div', 'editor__control', control));

/* ------------------------------------------------------------ markup ----- */

function buildEditor(draft, { isNew, recurring }) {
  const ed = el('form', `editor${isNew ? ' is-new' : ''}${recurring ? ' is-recurring' : ''}`);
  ed.addEventListener('submit', (e) => e.preventDefault());

  /* Scope. Rendered always; CSS decides whether it is a persistent switch at
   * the top (decide first) or a prompt revealed on save (decide last). */
  const scope = el('div', 'editor__scope',
    el('p', 'editor__scope-what', ''),
    el('div', 'editor__scope-opts',
      ...[['one', 'This occurrence'], ['all', 'All occurrences']].map(([v, label]) => {
        const b = el('button', `editor__scope-opt${v === 'one' ? ' is-on' : ''}`, label);
        b.type = 'button';
        b.dataset.scope = v;
        return b;
      })));

  /* Compose line — a text-first capture row with parsed chips under it.
   * Only one variant surfaces this; the rest hide it. */
  const compose = el('div', 'editor__compose',
    Object.assign(el('input', 'editor__compose-input'), {
      type: 'text',
      placeholder: 'Gym 6pm 45m #health every mon wed fri',
      value: '',
    }),
    el('div', 'editor__chips'));

  const title = Object.assign(el('input', 'editor__title'), {
    type: 'text',
    placeholder: 'What needs doing?',
    value: draft.title || '',
  });
  title.dataset.k = 'title';

  const when = el('div', 'editor__when',
    chip('date', draft.date || 'No date'),
    chip('time', draft.time || 'Any time'));

  const more = el('button', 'editor__more', el('span', 'editor__more-label', 'More'));
  more.type = 'button';

  const fields = el('div', 'editor__fields',
    field('notes', 'Notes', Object.assign(el('textarea', 'editor__notes'), {
      placeholder: 'Anything worth remembering', value: draft.notes || '',
    })),
    field('location', 'Location', Object.assign(el('input', 'editor__input'), {
      type: 'text', placeholder: 'Where', value: draft.location || '',
    })),
    field('length', 'Length', el('div', 'editor__opts',
      ...LENGTHS.map((m) => {
        const b = el('button', `editor__opt${draft.lengthMin === m ? ' is-on' : ''}`,
          m ? formatDuration(m) : 'None');
        b.type = 'button'; b.dataset.k = 'lengthMin'; b.dataset.v = m ?? '';
        return b;
      }))),
    field('tags', 'Tags', el('div', 'editor__opts editor__opts--tags',
      ...TAG_LIST.map((t) => {
        const on = (draft.tagIds || []).includes(t.id);
        const b = el('button', `editor__tag${on ? ' is-on' : ''}`,
          el('span', 'editor__tag-icon', TagIcon(t.icon)),
          el('span', 'editor__tag-name', t.name));
        b.type = 'button'; b.dataset.tag = t.id;
        b.style.setProperty('--tag-color', t.color);
        return b;
      }))),
    field('repeat', 'Repeat', el('div', 'editor__repeat',
      el('div', 'editor__opts',
        ...REPEATS.map(([v, label]) => {
          const b = el('button', `editor__opt${draft.repeat === v ? ' is-on' : ''}`, label);
          b.type = 'button'; b.dataset.k = 'repeat'; b.dataset.v = v;
          return b;
        })),
      el('div', 'editor__weekdays',
        ...WEEKDAYS.map((d, i) => {
          const on = (draft.byWeekday || []).includes(i);
          const b = el('button', `editor__wd${on ? ' is-on' : ''}`, d);
          b.type = 'button'; b.dataset.wd = i;
          return b;
        })))),
    field('streak', 'Track streak', (() => {
      const b = el('button', `editor__toggle${draft.streakOn ? ' is-on' : ''}`,
        el('span', 'editor__knob'));
      b.type = 'button'; b.dataset.k = 'streakOn';
      return b;
    })()));

  /* Delete / skip. A recurring occurrence is SKIPPED, not deleted — a
   * genuinely different action, so it gets genuinely different words. */
  const confirm = el('div', 'editor__confirm',
    el('p', 'editor__confirm-q', 'Remove this task?'),
    el('div', 'editor__confirm-opts',
      btn('editor__confirm-opt', recurring ? 'Skip this one' : 'Delete', 'skip'),
      recurring ? btn('editor__confirm-opt is-danger', 'Delete all 47', 'all') : '',
      btn('editor__confirm-opt is-quiet', 'Keep it', 'cancel')));

  const actions = el('div', 'editor__actions',
    btn('editor__action editor__action--delete', isNew ? '' : 'Delete', 'delete'),
    btn('editor__action editor__action--cancel', 'Cancel', 'cancel'),
    btn('editor__action editor__action--save', isNew ? 'Add' : 'Save', 'save'));

  ed.append(
    el('div', 'editor__grab'),
    el('h2', 'editor__heading', isNew ? 'New task' : 'Edit task'),
    scope, compose, title, when, more, fields, confirm, actions
  );
  return ed;
}

const chip = (k, text) => {
  const b = el('button', `editor__chip editor__chip--${k}`, text);
  b.type = 'button'; b.dataset.chip = k;
  return b;
};

const btn = (cls, text, action) => {
  if (!text) return '';
  const b = el('button', cls, text);
  b.type = 'button'; b.dataset.action = action;
  return b;
};

/* --------------------------------------------------------- controller ---- */

const draftFrom = (task, prefill) => ({
  title: task?.title || '',
  date: prefill?.date || (task ? 'Wed 16 Dec' : ''),
  time: prefill?.time ?? task?.time ?? '',
  notes: task?.notes || '',
  location: task?.location || '',
  lengthMin: task?.lengthMin ?? null,
  tagIds: (task?.tags || []).map((t) => t.id),
  repeat: task?.streak != null ? 'daily' : 'none',
  byWeekday: [],
  streakOn: task?.streak != null,
});

export function openEditor({ task = null, prefill = null, mode = 'sheet', onClose } = {}) {
  closeEditor(true);
  onCloseCb = onClose || null;

  const isNew = !task;
  // In the prototype a task counts as recurring if it carries a streak —
  // enough to exercise the scope flow without a recurrence engine.
  const recurring = !isNew && task.streak != null;
  const draft = draftFrom(task, prefill);

  current = { task, draft, changed: new Set(), isNew, recurring, mode };

  host = el('div', `editor-host editor-host--${mode}`);
  host.append(el('div', 'editor-host__scrim'), buildEditor(draft, { isNew, recurring }));
  document.getElementById('proto-root').append(host);

  requestAnimationFrame(() => host.classList.add('is-open'));
  host.querySelector('.editor__title')?.focus({ preventScroll: true });

  host.addEventListener('click', onClick);
  host.addEventListener('input', onInput);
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

/* Which default the scope prompt should land on. The whole point: most edits
 * are not ambiguous, so the user should be confirming an answer rather than
 * producing one from scratch.
 *   moved in time        -> this occurrence
 *   changed what it is   -> all occurrences
 *   changed the rule     -> all, and do not ask at all */
function scopeDefault(changed) {
  if (changed.has('repeat') || changed.has('byWeekday')) return null;   // no prompt
  const timeOnly = [...changed].every((k) => k === 'date' || k === 'time');
  return changed.size && timeOnly ? 'one' : 'all';
}

const CHANGE_LABEL = {
  title: 'title', date: 'date', time: 'time', lengthMin: 'length',
  location: 'location', notes: 'notes', tagIds: 'tags', streakOn: 'streak',
};

function onInput(e) {
  const k = e.target.dataset.k;
  if (k) current.changed.add(k);
  if (e.target.classList.contains('editor__notes')) current.changed.add('notes');
  host.querySelector('.editor')?.classList.toggle(
    'has-title', !!host.querySelector('.editor__title').value.trim()
  );
}

function onClick(e) {
  const ed = host.querySelector('.editor');
  const t = e.target;

  if (t.closest('.editor-host__scrim')) return closeEditor();

  const more = t.closest('.editor__more');
  if (more) { ed.classList.toggle('is-expanded'); return; }

  const sect = t.closest('.editor__field');
  if (sect && t.closest('.editor__label')) { sect.classList.toggle('is-open'); return; }

  const opt = t.closest('.editor__opt, .editor__toggle, .editor__tag, .editor__wd');
  if (opt) {
    if (opt.dataset.k) {
      current.changed.add(opt.dataset.k);
      if (opt.classList.contains('editor__toggle')) opt.classList.toggle('is-on');
      else {
        opt.parentElement.querySelectorAll('.editor__opt').forEach((o) => o.classList.remove('is-on'));
        opt.classList.add('is-on');
        if (opt.dataset.k === 'repeat') ed.classList.toggle('is-repeating', opt.dataset.v !== 'none');
      }
    } else {
      opt.classList.toggle('is-on');
      current.changed.add(opt.dataset.tag ? 'tagIds' : 'byWeekday');
    }
    return;
  }

  const chipEl = t.closest('.editor__chip');
  if (chipEl) { current.changed.add(chipEl.dataset.chip); chipEl.classList.add('is-set'); return; }

  const scopeOpt = t.closest('.editor__scope-opt');
  if (scopeOpt) {
    ed.querySelectorAll('.editor__scope-opt').forEach((o) => o.classList.remove('is-on'));
    scopeOpt.classList.add('is-on');
    return;
  }

  const action = t.closest('[data-action]')?.dataset.action;
  if (!action) return;

  if (action === 'cancel') {
    if (ed.classList.contains('is-confirming')) { ed.classList.remove('is-confirming'); return; }
    return closeEditor();
  }
  if (action === 'delete') { ed.classList.add('is-confirming'); return; }
  if (action === 'skip' || action === 'all') return closeEditor();

  if (action === 'save') {
    // A recurring task with an ambiguous edit asks before committing.
    if (current.recurring && !ed.classList.contains('is-asking')) {
      const def = scopeDefault(current.changed);
      if (def) {
        const what = [...current.changed].map((k) => CHANGE_LABEL[k] || k).join(', ');
        ed.querySelector('.editor__scope-what').textContent =
          what ? `You changed: ${what}` : 'Nothing changed yet';
        ed.querySelectorAll('.editor__scope-opt').forEach((o) =>
          o.classList.toggle('is-on', o.dataset.scope === def));
        ed.classList.add('is-asking');
        return;
      }
    }
    return closeEditor();
  }
}
