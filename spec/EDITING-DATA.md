# Editing a Disciple file for import

How to add or change data in an exported document and get it back into the
app without losing anything. Written for someone — or something — that has
never seen this schema before.

`SPEC.md` §3 is the full schema. This is the working subset plus the traps.

---

## 1. The rule that matters most

**Import replaces everything.** There is no merge, and no undo. The only
copy of what was in the app is whatever you exported.

So the safe shape of this job is always:

1. **Export** from the app — Settings → Export, with *Include history* on.
2. Edit **that file**.
3. Validate it: `node tools/validate.mjs your-file.json`
4. Import it back — Settings → Import → Choose a file → Replace everything.

Never hand-build a document from scratch to add a few quotations. You would
be replacing every task and every completion with your blank page, and the
app will let you.

---

## 2. The document

One JSON object. This shape **is** the export format — there is no
conversion on either side.

```jsonc
{
  "schemaVersion": 2,
  "updatedAt": "2026-12-13T12:00:00.000Z",
  "settings": { ... },
  "tags":   [ ... ],
  "tasks":  [ ... ],
  "quotes": [ ... ],
  "opens":  ["2026-12-12", "2026-12-13"]
}
```

| Field | Notes |
|---|---|
| `schemaVersion` | Leave it alone. A lower number is migrated on import; a higher one is refused outright. |
| `updatedAt` | Overwritten on import. Ignore it. |
| `settings` | Leave it alone unless you mean to change a setting. |
| `opens` | Days the app was opened, for the Statistics streak. Harmless to leave as it is. |

---

## 3. Identifiers

Every tag, task and quotation needs an `id`: **any non-empty string, unique
within its own collection.** Nothing parses it. It does not have to look
like the app's own ids, it does not need a prefix, and it may collide with
an id in a *different* collection without complaint.

The app generates `q_8f3kd91x`; `q_seneca01` is just as valid and far easier
to read in a diff. Use a prefix for legibility and keep them unique:

```jsonc
{ "id": "q_seneca01", "text": "We suffer more in imagination than in reality.", "author": "Seneca" }
```

**Ids are preserved verbatim on import, and that is the point.** A task's
`tagIds` are cross-references; if you renumber a tag's id without renumbering
every reference to it, the import is refused — which is the good outcome.
Renumbering both would silently work, so simply do not renumber.

---

## 4. Dates and times

Three different formats live in this file. Mixing them up is the commonest
mistake.

| Kind | Format | Where |
|---|---|---|
| **Civil date** | `"2026-12-16"` | `task.date`, `rule.start`, `rule.until`, every `overrides` key, `opens` entries |
| **Civil time** | `"18:30"`, 24-hour | `task.time`, `override.movedTime` |
| **Instant** | `"2026-12-16T19:14:02.000Z"` | `createdAt`, `updatedAt`, `done` |

A civil date is a **local** calendar date and never passes through UTC.
`"2026-12-16"` means the 16th wherever you are. Do not write an instant
where a date belongs — `"2026-12-16T00:00:00Z"` is not a valid date here and
will be refused.

A date must be real. `"2026-02-31"` and `"2026-13-01"` are rejected; so is
`"2026-2-1"`, which is missing its leading zeros.

---

## 5. The three collections

### Quotations

The easiest thing to add, and the usual reason to be editing this file.

```jsonc
{ "id": "q_marcus01", "text": "The obstacle is the way.", "author": "Marcus Aurelius" }
```

- `text` is required and must not be blank.
- `author` may be `null`, or left out entirely.
- At least one quotation must exist. If the list ends up empty, the app
  silently puts the seed one back.
- Home shows one a day, the same one all day, cycling through the list.

### Tags

```jsonc
{ "id": "tag_health", "name": "Health", "icon": "heart", "color": "#f0a04b",
  "createdAt": "2026-12-01T09:00:00.000Z" }
```

- `icon` is a key from the built-in set — `heart`, `briefcase`, `dumbbell`,
  `book`, `star` and so on. The full list is `ICON_GROUPS` in `js/icons.js`.
  An unknown name falls back to a sheet of paper rather than breaking.
- `color` is any hex string. The ten the editor offers are in
  `js/palette.js`; one outside that list works but will show no swatch
  selected when you open the tag.

### Tasks

```jsonc
{
  "id": "t_gym0001",
  "title": "Gym",
  "notes": null,
  "location": null,
  "lengthMin": 45,              // minutes, or null for untimed
  "tagIds": ["tag_health"],     // every one MUST exist in tags

  "date": "2026-12-16",         // null => backlog, for a one-off
  "time": "18:30",              // null => untimed

  "rule": null,                 // null => one-off. See below.
  "streakEnabled": false,
  "done": null,                 // one-off only: an instant, or null
  "overrides": {},              // recurring only

  "createdAt": "2026-12-01T09:00:00.000Z",
  "updatedAt": "2026-12-01T09:00:00.000Z"
}
```

A task is **either** a one-off (`rule: null`, with a `date`, or `date: null`
to put it in the backlog) **or** a series (`rule` set, `date: null` — the
series takes its start from `rule.start`).

---

## 6. Repeat rules

```jsonc
"rule": {
  "freq": "weekly",          // daily | weekly | monthly | yearly
  "interval": 1,             // every N of those — 2 = every other week
  "byWeekday": [1, 3, 5],    // weekly: 0 = Sunday … 6 = Saturday
  "byMonthDay": null,        // monthly: 1-31, or -1 for the last day
  "byWeekdayPos": null,      // monthly: 1-5, or -1 — "the third Wednesday"
  "start": "2026-12-14",     // required
  "until": null,             // inclusive last date, or null
  "count": null              // or a fixed number of occurrences
}
```

- **Weekly needs at least one day** in `byWeekday`. An empty list generates
  nothing, which is indistinguishable from a broken import.
- **Monthly has two modes.** `byMonthDay: 16` is "the 16th".
  `byWeekday: [3], byWeekdayPos: 3` is "the third Wednesday". If
  `byWeekdayPos` is set it wins and `byMonthDay` is ignored.
- **Intervals count from `start`**, not from the calendar. Every other week
  from a Monday means that Monday's week, then the week after next.

### Skipping, not clamping

A rule never fires on a date you did not ask for:

- Monthly on the **31st** produces nothing in February, April, June,
  September or November.
- Yearly on **29 February** produces nothing in a non-leap year.
- The **fifth Friday** is skipped in months that have four.
- `byMonthDay: -1` always means the real last day, so it is the right way to
  say "the end of every month".

---

## 7. Occurrences and history

A series stores no list of its occurrences — they are computed from the
rule. What it stores is a sparse map of the ones that differ:

```jsonc
"overrides": {
  "2026-12-15": { "done": "2026-12-15T19:14:02.000Z" },
  "2026-12-17": { "movedDate": "2026-12-18", "movedTime": "07:00" },
  "2026-12-19": { "skipped": true },
  "2026-12-22": { "title": "Gym — deload week", "lengthMin": 25 }
}
```

**The key is always the date the rule generated, never where the occurrence
ended up.** An occurrence moved from the 17th to the 18th stays keyed under
`"2026-12-17"` forever, including when it is moved a second time. Re-keying
it under the moved date creates a duplicate occurrence and loses the
original.

A key that the rule does not generate is ignored, so a stale override is
harmless but does nothing.

**An override holding only `done` is the completion record.** That is the
whole of the completion history — there is no separate store — which is why
`Include history` on export is just "keep the `done` stamps".

Completion for a **one-off** goes in its own `done` field, not in
`overrides`.

---

## 8. What is checked, and what is not

The import refuses the whole file, naming the reason, if:

- it is not valid JSON, or `schemaVersion` is missing or from a newer version
- `tags`, `tasks` or `quotes` is not an array, or `settings` is not an object
- any id is missing, empty, or duplicated **within its collection**
- any `tagIds` entry does not match a tag **in the same file**
- a `task.date` or an `overrides` key is not a real `YYYY-MM-DD` date
- a quotation's `text` is missing or blank
- `opens` contains anything that is not a real date

It does **not** check, and these will be accepted and then misbehave:

| Not checked | What happens |
|---|---|
| `time` format | `"7pm"` is accepted; the day grid cannot place it |
| `rule` contents | A bad `freq` or a missing `start` generates nothing at all, which looks exactly like a failed import |
| `lengthMin` type | A string where a number belongs breaks the day grid's geometry |
| `movedDate` / `movedTime` | Not validated; a bad one moves the occurrence somewhere strange |
| `createdAt` | Missing is tolerated — the backlog shows no age and sorts unpredictably — but include it |

`node tools/validate.mjs <file>` runs the app's own validator **and** all of
the above, and tells you if a rule generates nothing in the next year. Run it
before every import.

---

## 9. A worked example

Adding three quotations to an export, which is the common case:

```sh
# 1. Export from the app, then check what you started with.
node tools/validate.mjs disciple-2026-12-13.json
```

Open the file, find `"quotes"`, and add to the array — minding the comma on
the line above:

```jsonc
  "quotes": [
    { "id": "q_18ztb7cw", "text": "The obstacle is the way.", "author": "Marcus Aurelius" },
    { "id": "q_seneca01", "text": "We suffer more in imagination than in reality.", "author": "Seneca" },
    { "id": "q_epict01",  "text": "No man is free who is not master of himself.",  "author": "Epictetus" },
    { "id": "q_durant01", "text": "We are what we repeatedly do.", "author": "Will Durant" }
  ],
```

```sh
# 2. Check it before it goes anywhere near the app.
node tools/validate.mjs disciple-2026-12-13.json
```

Then Settings → Import → Choose a file → Replace everything.

**Checklist for anything larger:**

- [ ] Started from an export, not from scratch
- [ ] Every new id unique within its collection
- [ ] Every `tagIds` entry matches a tag in the same file
- [ ] Dates `YYYY-MM-DD`, times `HH:MM`, timestamps full ISO instants
- [ ] Every recurring task has `date: null` and a valid `rule.start`
- [ ] Weekly rules have at least one `byWeekday`
- [ ] Override keys are original rule dates, not moved ones
- [ ] `node tools/validate.mjs` passes
- [ ] The export you started from is still on disk, in case it is not
