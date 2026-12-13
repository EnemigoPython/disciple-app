/* Check a document before importing it.
 *
 *   node tools/validate.mjs my-export.json
 *
 * Runs the app's own validateDocument — the same function the Import screen
 * runs — so a file that passes here will not be refused there. Then adds the
 * checks the app does not make but a reader would want: fields that are
 * optional to the validator and still wrong, times that are not times,
 * repeat rules that would silently generate nothing.
 *
 * Exit code 0 if the file is safe to import, 1 if it is not.
 */

import { readFileSync } from 'node:fs';
import { validateDocument, SCHEMA_VERSION } from '../js/model.js';
import { isISODate } from '../js/format.js';
import { occurrences } from '../js/recurrence.js';

const file = process.argv[2];
if (!file) {
  console.error('usage: node tools/validate.mjs <file.json>');
  process.exit(1);
}

const errors = [];
const warnings = [];

let doc;
try {
  doc = JSON.parse(readFileSync(file, 'utf8'));
} catch (e) {
  console.error(`REFUSED  not valid JSON: ${e.message}`);
  process.exit(1);
}

/* --- what the app itself enforces ------------------------------------- */

const verdict = validateDocument(doc);
if (!verdict.ok) errors.push(verdict.error);

/* A document below the current version is migrated on the way in, but one
 * below 1 has no migration to run and is refused. */
if (typeof doc.schemaVersion === 'number' && doc.schemaVersion < 1) {
  errors.push(`schemaVersion ${doc.schemaVersion} is older than anything that can be read.`);
}

/* --- what it does not, and should ------------------------------------- */

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const FREQS = ['daily', 'weekly', 'monthly', 'yearly'];

for (const task of Array.isArray(doc.tasks) ? doc.tasks : []) {
  const who = `task ${task.id ?? '(no id)'} "${task.title ?? ''}"`;

  if (task.time != null && !TIME.test(task.time)) {
    errors.push(`${who}: time "${task.time}" is not HH:MM in 24-hour form.`);
  }
  if (task.lengthMin != null && (!Number.isFinite(task.lengthMin) || task.lengthMin < 0)) {
    errors.push(`${who}: lengthMin must be a positive number or null.`);
  }
  if (typeof task.createdAt !== 'string') {
    warnings.push(`${who}: no createdAt. It will sort unpredictably in the backlog and show no age.`);
  }

  const rule = task.rule;
  if (rule != null) {
    if (!FREQS.includes(rule.freq)) {
      errors.push(`${who}: rule.freq "${rule.freq}" is not one of ${FREQS.join(', ')}.`);
    }
    if (!isISODate(rule.start)) {
      errors.push(`${who}: rule.start "${rule.start}" is not a YYYY-MM-DD date.`);
    }
    if (rule.until != null && !isISODate(rule.until)) {
      errors.push(`${who}: rule.until "${rule.until}" is not a YYYY-MM-DD date.`);
    }
    if (rule.freq === 'weekly' && !(rule.byWeekday ?? []).length) {
      errors.push(`${who}: a weekly rule needs at least one day in byWeekday (0 = Sunday).`);
    }
    for (const d of rule.byWeekday ?? []) {
      if (!Number.isInteger(d) || d < 0 || d > 6) {
        errors.push(`${who}: byWeekday ${d} is not 0-6.`);
      }
    }
    if (rule.byMonthDay != null
      && !(Number.isInteger(rule.byMonthDay)
        && ((rule.byMonthDay >= 1 && rule.byMonthDay <= 31) || rule.byMonthDay === -1))) {
      errors.push(`${who}: byMonthDay must be 1-31, or -1 for the last day.`);
    }
    if (rule.byWeekdayPos != null
      && ![1, 2, 3, 4, 5, -1].includes(rule.byWeekdayPos)) {
      errors.push(`${who}: byWeekdayPos must be 1-5, or -1 for the last.`);
    }
    if (task.date != null) {
      warnings.push(`${who}: has both a rule and a date. A recurring task takes its start from rule.start; date should be null.`);
    }
  }

  for (const [key, o] of Object.entries(task.overrides ?? {})) {
    if (rule == null) {
      warnings.push(`${who}: has an override for ${key} but no rule. A one-off records completion in its own done field, so this will be ignored.`);
    }
    if (o.movedDate != null && !isISODate(o.movedDate)) {
      errors.push(`${who}: override ${key} has an invalid movedDate "${o.movedDate}".`);
    }
    if (o.movedTime != null && !TIME.test(o.movedTime)) {
      errors.push(`${who}: override ${key} has an invalid movedTime "${o.movedTime}".`);
    }
  }
}

/* --- does it actually produce anything? -------------------------------- */

/* A rule can be perfectly well-formed and still generate nothing, which
 * looks exactly like the import having failed. Worth knowing first. */
if (!errors.length) {
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const year = `${today.getFullYear() + 1}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  for (const task of doc.tasks ?? []) {
    if (!task.rule) continue;
    if (occurrences(task, iso, year, iso).length === 0) {
      warnings.push(`task ${task.id} "${task.title}": the rule generates nothing in the next year. Check freq, start and until.`);
    }
  }
}

/* ----------------------------------------------------------- the verdict */

for (const w of warnings) console.log(`WARN     ${w}`);
for (const e of errors) console.log(`ERROR    ${e}`);

if (errors.length) {
  console.log(`\nREFUSED  ${file} would be rejected by the Import screen.`);
  process.exit(1);
}

const counts = {
  tasks: doc.tasks?.length ?? 0,
  tags: doc.tags?.length ?? 0,
  quotes: doc.quotes?.length ?? 0,
};
console.log(`\nOK       ${file} is safe to import.`);
console.log(`         schemaVersion ${doc.schemaVersion} (current is ${SCHEMA_VERSION}), `
  + `${counts.tasks} tasks, ${counts.tags} tags, ${counts.quotes} quotations.`);
console.log('         Remember: importing REPLACES everything already in the app.');
