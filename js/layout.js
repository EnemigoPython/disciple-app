/* layout.js — who sits beside whom on the day grid.
 *
 * Pure. Takes occurrences and the hour height, returns column assignments.
 * The result is published on each element as --col / --cols rather than as
 * pixel geometry, exactly as the prototype did, so the stylesheet decides
 * what an overlap LOOKS like without the arithmetic being rewritten.
 *
 * THE FIX THIS MODULE EXISTS FOR. The prototype clustered on scheduled
 * extent: start, and start plus length. On a 46px hour that is 0.77px per
 * minute, so a fifteen-minute task is worth 11px of grid — and its content
 * box is 40px tall, because a title and a meta line cannot be drawn in 11px.
 * Two fifteen-minute tasks twenty minutes apart therefore do not overlap in
 * time while overlapping completely on screen, and the prototype drew them
 * one on top of the other, both full width, the lower one unreadable.
 *
 * So clustering here is on DISPLAYED extent: the later of where the task
 * actually ends and where its box has to end to be legible. The spine still
 * carries true duration — that was the whole point of round 3 — and only the
 * overlap question uses the drawn height.
 */

/* MEASURED IN THE BROWSER at 360px, not derived from day.css by arithmetic:
 * a two-line block comes out at 40px and a title-only block at 25px. The
 * derivation said 38 and 25, and being two pixels optimistic is exactly the
 * kind of error that lets two boxes touch.
 *
 * THESE MUST TRACK day.css. They are the one place in the app where a JS
 * constant restates a rendered CSS value, and the alternative is worse:
 * measuring boxes after a render means laying out twice and re-flowing the
 * grid on every paint. If the block's padding, font sizes or line count
 * change, measure again and change these. */
export const BOX_TWO_LINE_PX = 40;
export const BOX_ONE_LINE_PX = 25;

/* What a block with no length is worth. The prototype's value, kept: long
 * enough to be visible on the grid, short enough not to imply a commitment
 * the task never made. */
export const DEFAULT_DUR_MIN = 30;

const DAY_END_MIN = 24 * 60;

const toMin = (hhmm) => (Number(hhmm.slice(0, 2)) * 60) + Number(hhmm.slice(3, 5));

/* The second line carries the length and the location; with neither, the box
 * is one line shorter. (The start time is deliberately not on a block — the
 * grid position already says it.) */
const boxHeightPx = (o) =>
  (o.lengthMin != null || o.location ? BOX_TWO_LINE_PX : BOX_ONE_LINE_PX);

/** Where this occurrence's box has to end, in minutes from midnight. */
export function displayedEndMin(o, hourHeight) {
  const start = toMin(o.time);
  const scheduledEnd = start + (o.lengthMin ?? DEFAULT_DUR_MIN);
  const minutesPerPx = 60 / hourHeight;
  const boxMin = Math.ceil(boxHeightPx(o) * minutesPerPx);
  return Math.max(scheduledEnd, start + boxMin);
}

/** Timed occurrences, clustered and given columns.
 *
 *  Each item carries the scheduled start and end — what the spine draws —
 *  plus the column it was assigned. `overnight` marks a task running past
 *  midnight so its spine can fade out rather than stop flat. */
export function layoutDay(occurrences, { hourHeight = 46 } = {}) {
  const items = occurrences
    .filter((o) => o.time)
    .map((o) => {
      const start = toMin(o.time);
      return {
        occurrence: o,
        start,
        end: start + (o.lengthMin ?? DEFAULT_DUR_MIN),
        drawnEnd: displayedEndMin(o, hourHeight),
        col: 0,
        cols: 1,
        overnight: start + (o.lengthMin ?? DEFAULT_DUR_MIN) > DAY_END_MIN,
      };
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);

  let cluster = [];
  let clusterEnd = -1;

  const settle = () => {
    if (!cluster.length) return;
    /* Greedy: take the first column whose occupant has finished drawing. */
    const columnEnds = [];
    for (const item of cluster) {
      let c = columnEnds.findIndex((endAt) => endAt <= item.start);
      if (c === -1) { c = columnEnds.length; columnEnds.push(0); }
      columnEnds[c] = item.drawnEnd;
      item.col = c;
    }
    for (const item of cluster) item.cols = columnEnds.length;
    cluster = [];
    clusterEnd = -1;
  };

  for (const item of items) {
    if (cluster.length && item.start >= clusterEnd) settle();
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.drawnEnd);
  }
  settle();

  return items;
}
