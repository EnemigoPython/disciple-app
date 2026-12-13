/* Day-grid overlap resolution.
 *
 * The prototype clustered on SCHEDULED extent, which is wrong on a phone:
 * the content box has a floor of about 38px, so two 15-minute tasks twenty
 * minutes apart do not overlap in time but their boxes certainly do. They
 * rendered one on top of the other, both at full width, with the lower one
 * unreadable. DESIGN-REFERENCE section 6 lists it as a thing v1 must fix
 * rather than inherit. */
process.env.TZ = 'America/New_York';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { layoutDay, displayedEndMin, BOX_TWO_LINE_PX, BOX_ONE_LINE_PX } from '../js/layout.js';

/** A minimal occurrence, as recurrence.js emits them. */
const occ = (time, lengthMin, extra = {}) => ({
  taskId: `t_${time}`, anchorDate: '2026-12-16', date: '2026-12-16',
  time, lengthMin, title: 'T', tagIds: [], done: null, skipped: false,
  moved: false, isOverdue: false, ...extra,
});

const cols = (items) => items.map((i) => [i.col, i.cols]);

/* ------------------------------------------------------- no overlap ------ */

test('tasks that do not meet each other each get the full width', () => {
  const laid = layoutDay([occ('09:00', 60), occ('13:00', 60)]);
  assert.deepEqual(cols(laid), [[0, 1], [0, 1]]);
});

test('untimed tasks are not on the grid at all', () => {
  const laid = layoutDay([occ(null, 60), occ('09:00', 60)]);
  assert.equal(laid.length, 1);
  assert.equal(laid[0].occurrence.time, '09:00');
});

test('whatever order they arrive in, they come out by start time', () => {
  const laid = layoutDay([occ('13:00', 60), occ('07:30', 30), occ('09:00', 60)]);
  assert.deepEqual(laid.map((i) => i.occurrence.time), ['07:30', '09:00', '13:00']);
});

/* --------------------------------------------------- genuine overlap ----- */

test('two tasks over the same hour split it', () => {
  const laid = layoutDay([occ('09:00', 60), occ('09:30', 60)]);
  assert.deepEqual(cols(laid), [[0, 2], [1, 2]]);
});

test('three at once split three ways', () => {
  const laid = layoutDay([occ('09:00', 120), occ('09:30', 60), occ('10:00', 30)]);
  assert.deepEqual(laid.map((i) => i.cols), [3, 3, 3]);
  assert.deepEqual(laid.map((i) => i.col), [0, 1, 2]);
});

test('a column is reused once its occupant has finished', () => {
  /* A 09:00-11:00, B 10:00-12:00, C 11:00-13:00. A and C never meet, so C
   * takes A's column back and the cluster is two wide, not three. */
  const laid = layoutDay([occ('09:00', 120), occ('10:00', 120), occ('11:00', 120)]);
  assert.deepEqual(cols(laid), [[0, 2], [1, 2], [0, 2]]);
});

test('a long task and a short one starting together still split', () => {
  const laid = layoutDay([occ('09:00', 120), occ('09:00', 15)]);
  assert.deepEqual(laid.map((i) => i.cols), [2, 2]);
});

/* ------------------------------------------- the bug being fixed --------- */

test('two short tasks that only overlap once DRAWN are still split', () => {
  /* 09:00-09:15 and 09:20-09:35: fifteen minutes apart on the clock, and
   * about 23px apart on a 46px hour. The boxes are 38px tall. */
  const laid = layoutDay([occ('09:00', 15), occ('09:20', 15)]);
  assert.deepEqual(cols(laid), [[0, 2], [1, 2]]);
});

test('clustering on scheduled extent alone would have called that no overlap', () => {
  /* Guards the fix: on the scheduled numbers the first ends at 555 and the
   * second starts at 560. */
  const a = occ('09:00', 15);
  const b = occ('09:20', 15);
  assert.ok((9 * 60) + 15 < (9 * 60) + 20, 'the clock says they do not touch');
  assert.equal(layoutDay([a, b])[0].cols, 2, 'the pixels say they do');
});

test('once they are genuinely far enough apart they go back to full width', () => {
  /* A 38px box on a 46px hour is just under 50 minutes of grid. */
  const laid = layoutDay([occ('09:00', 15), occ('10:00', 15)]);
  assert.deepEqual(cols(laid), [[0, 1], [0, 1]]);
});

test('a taller hour means fewer forced overlaps', () => {
  /* The same two tasks on a 120px hour: the box is now worth 19 minutes, so
   * the twenty-minute gap clears it. */
  assert.equal(layoutDay([occ('09:00', 15), occ('09:20', 15)], { hourHeight: 120 })[0].cols, 1);
});

/* ------------------------------------------- the displayed extent -------- */

test('the displayed end is the later of the scheduled end and the box floor', () => {
  /* A two-hour task is taller than its box, so its own length governs. */
  assert.equal(displayedEndMin(occ('09:00', 120), 46), (9 * 60) + 120);
  /* A fifteen-minute task is governed by the box. */
  assert.ok(displayedEndMin(occ('09:00', 15), 46) > (9 * 60) + 15);
});

test('a task with nothing in its second line needs less room', () => {
  const withMeta = occ('09:00', 5, { lengthMin: 5, location: 'Gym' });
  const bare = occ('09:00', null, { lengthMin: null, location: null });
  assert.ok(BOX_ONE_LINE_PX < BOX_TWO_LINE_PX);
  assert.ok(displayedEndMin(bare, 46) < displayedEndMin(withMeta, 46));
});

test('a task with no length still takes up room on the grid', () => {
  const laid = layoutDay([occ('09:00', null), occ('09:10', null)]);
  assert.deepEqual(laid.map((i) => i.cols), [2, 2]);
  assert.ok(laid[0].end > laid[0].start, 'a block with no length is not zero high');
});

/* ------------------------------------------------------------ midnight --- */

test('a task running past midnight is flagged so its spine can fade', () => {
  const laid = layoutDay([occ('23:00', 180)]);
  assert.equal(laid[0].overnight, true);
  assert.equal(laid[0].end, (23 * 60) + 180);
});

test('a task that ends exactly at midnight is not overnight', () => {
  const laid = layoutDay([occ('23:00', 60)]);
  assert.equal(laid[0].overnight, false);
});

test('an empty day lays out to nothing without complaining', () => {
  assert.deepEqual(layoutDay([]), []);
});
