/* present.js — store data to the shape the markup expects.
 *
 * The prototype's components took a flat object with its tags already
 * resolved, a `state` string and a literal streak count. The store holds
 * tagIds, an overrides map and no counts at all. Rather than rewrite every
 * markup function — the class names are a contract with nine reviewed
 * stylesheets — this module does the translation in one place.
 *
 * It is the only module that knows both shapes, which means the views never
 * reach into the document and the store never knows what a view wants.
 */

import { daysBetween } from './format.js';
import { streaksFor } from './streaks.js';

/** Tag objects for a list of ids, in the order the task holds them.
 *  A missing tag is dropped rather than drawn as a blank — the store removes
 *  ids when a tag is deleted, so this only fires on a hand-edited file. */
function resolveTags(tagIds, tagsById) {
  const out = [];
  for (const id of tagIds ?? []) {
    const tag = tagsById.get(id);
    if (tag) out.push(tag);
  }
  return out;
}

/** "2 days ago". Only ever shown on an overdue one-off. */
function overdueLabel(date, todayIso) {
  const days = daysBetween(date, todayIso);
  if (days <= 0) return null;
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  return `${weeks} weeks ago`;
}

/** One occurrence, ready to render.
 *
 *  `anchorDate` rides along because every action on a row needs it: ticking,
 *  skipping and editing all key off the original date, never the displayed
 *  one (SPEC 3.4). */
export function present(occurrence, { tagsById, task, todayIso }) {
  const streak = task?.streakEnabled && task.rule
    ? streaksFor(task, todayIso).currentStreak
    : null;

  return {
    id: `${occurrence.taskId}@${occurrence.anchorDate}`,
    taskId: occurrence.taskId,
    anchorDate: occurrence.anchorDate,
    date: occurrence.date,
    title: occurrence.title,
    time: occurrence.time,
    lengthMin: occurrence.lengthMin,
    location: occurrence.location,
    tags: resolveTags(occurrence.tagIds, tagsById),
    state: occurrence.skipped ? 'skipped' : (occurrence.done ? 'done' : 'pending'),
    streak,
    overdueBy: occurrence.isOverdue ? overdueLabel(occurrence.date, todayIso) : null,
    moved: occurrence.moved,
  };
}

/** A backlog row. No date, so no occurrence — the task itself is the row. */
export function presentBacklog(task, { tagsById, todayIso, age }) {
  return {
    id: task.id,
    taskId: task.id,
    anchorDate: null,
    date: null,
    title: task.title,
    time: null,
    lengthMin: task.lengthMin,
    location: task.location,
    tags: resolveTags(task.tagIds, tagsById),
    state: task.done ? 'done' : 'pending',
    streak: null,
    overdueBy: null,
    age,
    moved: false,
  };
}

/** An id lookup for the tag list. Built once per render. */
export const tagIndex = (tags) => new Map(tags.map((t) => [t.id, t]));
