# Disciple — Specification v1

Architecture, screens, and data schema for the v1 build.
Derived from `spec/PLAN.md`. Deviations from this document are recorded in
`spec/change-log/` per the plan's build process.

---

## 1. Decisions

Settled during step one of the build process:

| Area | Decision |
|---|---|
| Recurrence | One rule per task; occurrences computed on the fly. A sparse `overrides` map keyed by original occurrence date holds moves, skips, completions, and single-instance edits. |
| Edit scope | Editing an occurrence offers **This occurrence** or **All occurrences**. No series splitting — one task is always one series. |
| Streaks | Break at period end, not at the due moment. An incomplete task today never breaks a streak until the day has fully elapsed. |
| Overdue | Incomplete one-offs persist on their own date and surface in Home's OVERDUE section. Missed recurring occurrences do **not** accumulate — they are recorded as missed and left behind. |
| Time spent | Derived: `lengthMin × completions`. No timers. |
| Storage | `localStorage`, one versioned JSON document, debounced writes, behind a thin storage interface. |
| Code | Native ES modules, no build step, no runtime dependencies. |
| Navigation | Bottom bar (Home / Calendar / Settings) plus swipe gestures. Editor opens as a bottom sheet. |
| Tag icons | Built-in monochrome SVG set, tinted by the tag's colour. |
| Undated tasks | Allowed. They collect in a Backlog reached from Home. |
| Quotations | User-supplied only; empty by default. Home omits the quote block until one exists. |
| Theme | Dark only. |
| Reminders | Out of scope for v1. |

---

## 2. Architecture

### 2.1 File layout

```
disciple-app/
├── index.html            app shell: bottom bar, view outlet, sheet host
├── manifest.json
├── sw.js
├── icons/                PWA launcher icons
├── css/
│   ├── tokens.css        design tokens (colour, type, space, motion)
│   ├── base.css          reset, layout primitives, app shell
│   └── components.css    task row, sheet, chips, calendar grids
└── js/
    ├── main.js           boot: load store, mount router, register SW
    ├── store.js          state container + persistence + migrations
    ├── model.js          factories, validation, derived-stat cache
    ├── recurrence.js     rule expansion and override resolution
    ├── streaks.js        streak and completion metadata
    ├── router.js         hash routing, view lifecycle, transitions
    ├── dom.js            element helper + keyed list reconciler
    ├── gestures.js       swipe / drag detection
    ├── icons.js          SVG glyph set (tags + UI)
    ├── format.js         dates, durations, greeting, relative labels
    └── views/
        ├── home.js
        ├── backlog.js
        ├── calendar.js       shared chrome + period paging
        ├── calendar-day.js
        ├── calendar-week.js
        ├── calendar-month.js
        ├── task-editor.js    create / edit sheet
        ├── tags.js
        ├── quotes.js
        └── settings.js
```

No bundler. `index.html` loads `js/main.js` with `type="module"`; the browser
resolves the rest. Every path stays relative so the app works under
`/disciple-app/`.

### 2.2 State and rendering

A single store module owns all app state and is the only thing that writes to
persistence.

```js
store.getState()            // -> the whole document (read-only by convention)
store.dispatch(fn)          // fn(draft) mutates, then notify + schedule save
store.subscribe(listener)   // -> unsubscribe
```

- **Mutation** goes through `dispatch` so nothing can change state without a
  render and a save being scheduled.
- **Persistence** is debounced at 250 ms and flushed on `visibilitychange`
  (`hidden`) and `pagehide`, so a backgrounded phone never loses the last edit.
- **Rendering** is plain DOM, no virtual DOM. Each view exports
  `mount(outlet, params) -> { update(), destroy() }`. On a store change the
  router calls `update()` on the live view only.
- **Lists** use `dom.js`'s keyed reconciler rather than `innerHTML`, so rows
  keep their identity for enter/exit animations and never lose focus mid-edit.

### 2.3 Routing

Hash-based, so GitHub Pages needs no rewrite rules.

```
#/                       Home
#/backlog                Backlog
#/calendar/day/<date>    Day view     (date = YYYY-MM-DD)
#/calendar/week/<date>   Week view    (date = any day in the week)
#/calendar/month/<date>  Month view   (date = any day in the month)
#/settings               Settings
#/settings/tags          Tag manager
#/settings/quotes        Quotations
```

The task editor is **not** a route — it is a sheet layered over the current
view, so dismissing it always returns you exactly where you were.

### 2.4 Dates and time

All scheduling is **local civil time**. Dates are `"YYYY-MM-DD"` strings and
times are `"HH:MM"` strings; neither is ever converted through UTC. This is
deliberate — it means a task at 08:00 stays at 08:00 across DST boundaries and
across timezones, and it removes the entire class of off-by-one-day bugs that
`Date.toISOString()` causes.

Only *completion timestamps* are absolute: full ISO 8601 with offset, because
they record a real moment rather than a plan.

---

## 3. Data schema

### 3.1 Document

The whole app state is one JSON document. This shape **is** the export format.

```jsonc
{
  "schemaVersion": 1,
  "updatedAt": "2026-12-12T13:40:00+00:00",
  "settings": {
    "weekStart": 1,            // 0 = Sunday, 1 = Monday
    "timeFormat": "24h",       // "24h" | "12h"
    "defaultCalendarView": "day",
    "reduceMotion": false      // user override; OS preference also respected
  },
  "tags":   [ /* Tag */ ],
  "tasks":  [ /* Task */ ],
  "quotes": [ /* Quote */ ]
}
```

### 3.2 Tag

```jsonc
{
  "id": "tag_k3f9",
  "name": "Health",
  "icon": "heart",           // key into the built-in SVG set
  "color": "#f0a04b",        // one of the preset swatches, or custom hex
  "createdAt": "2026-12-12T13:40:00+00:00"
}
```

Deleting a tag removes its id from every task; tasks themselves survive.

### 3.3 Task

One object covers both one-off and recurring tasks. `rule === null` means
one-off.

```jsonc
{
  "id": "t_9bq2",
  "title": "Gym",
  "notes": null,
  "location": null,
  "lengthMin": 45,              // timebox, null if untimed
  "tagIds": ["tag_k3f9"],

  "date": "2026-12-15",         // null => Backlog (one-off only)
  "time": "18:30",              // null => untimed, sorts after timed items

  "rule": {                     // null for a one-off
    "freq": "weekly",           // daily | weekly | monthly | yearly
    "interval": 1,              // every N freq units — covers "every 10 days"
    "byWeekday": [1, 3, 5],     // weekly only: 0=Sun … 6=Sat
    "byMonthDay": null,         // monthly: 1..31, or -1 for last day
    "start": "2026-12-01",
    "until": null,              // inclusive end date, or null
    "count": null               // or a fixed number of occurrences
  },

  "streakEnabled": true,        // defaults true for daily, false otherwise
  "done": null,                 // one-off only: completion timestamp or null
  "overrides": {                // recurring only, keyed by ORIGINAL date
    "2026-12-15": { "done": "2026-12-15T19:14:02+00:00" },
    "2026-12-17": { "movedDate": "2026-12-18", "movedTime": "07:00" },
    "2026-12-19": { "skipped": true },
    "2026-12-22": { "title": "Gym — deload week", "lengthMin": 25 }
  },

  "createdAt": "2026-12-01T09:00:00+00:00",
  "updatedAt": "2026-12-12T13:40:00+00:00"
}
```

### 3.4 Override

Keyed by the occurrence's **original** rule-generated date, never its moved
date. That anchor is what makes moves non-destructive: the rule is untouched,
and moving an instance twice still resolves correctly.

| Field | Meaning |
|---|---|
| `movedDate` | Instance appears on this date instead |
| `movedTime` | Instance time, `null` to clear |
| `skipped` | Deliberately skipped — neutral for streaks |
| `done` | Completion timestamp |
| `title`, `notes`, `location`, `lengthMin`, `tagIds` | Single-instance field overrides, written by "This occurrence" edits |

An override holding only `done` is a plain completion record — which is why
completion history needs no separate store.

### 3.5 Quote

```jsonc
{ "id": "q_18zt", "text": "The obstacle is the way.", "author": "Marcus Aurelius" }
```

`author` may be null. The list starts empty.

### 3.6 Derived data (never persisted as truth)

Per-task stats are computed from `overrides`, cached in memory, and invalidated
on `updatedAt` change. They are rebuilt from scratch on load and on import, so
a corrupted or absent cache can never produce wrong numbers.

```js
{ completedCount, lastCompleted, missedCount, timeSpentMin, currentStreak, bestStreak }
```

`timeSpentMin = lengthMin × completedCount`, or `null` when the task has no
length.

### 3.7 Migrations

`store.js` holds an ordered migration list. A document with
`schemaVersion < CURRENT` is piped through each migration in turn on load and
on import. A document with a *higher* version is refused with a clear message
rather than being partially read.

---

## 4. Recurrence engine

`recurrence.js` exposes one primary function:

```js
occurrences(task, fromDate, toDate) -> Occurrence[]
```

An `Occurrence` is a resolved, renderable instance:

```js
{ taskId, anchorDate, date, time, title, lengthMin, tagIds,
  done, skipped, moved, isOverdue }
```

### 4.1 Expansion

1. Walk the rule from `rule.start` forward by `interval` units, stopping at
   `until`, `count`, or `toDate` — whichever comes first.
2. For each generated `anchorDate`, apply `overrides[anchorDate]` to produce
   the resolved occurrence.
3. A moved occurrence is emitted on its `movedDate`. Because moves can push an
   instance outside the requested window in either direction, expansion
   over-scans by a padding margin and then filters on the resolved date — a
   detail worth stating, since it is the easy bug to write here.
4. Skipped occurrences are emitted with `skipped: true` so the day view can
   show them struck through, and are filtered out of Home.

### 4.2 Calendar edge cases

Both follow the iCal convention of **skipping** rather than clamping, so a rule
never silently fires on a date the user did not ask for:

- Monthly on day 31 produces nothing in 30-day months or February.
- Yearly on 29 February produces nothing in non-leap years.
- `byMonthDay: -1` always means the real last day of that month.

### 4.3 Overdue

`isOverdue` is true when the resolved date is before today and the occurrence
is neither done nor skipped — **and the task is a one-off**. Recurring
occurrences are never overdue by design; a missed one is simply missed.

---

## 5. Streaks

`streaks.js` computes streaks only for recurring tasks with
`streakEnabled: true`. Default is on for `freq: "daily"`, off otherwise, and
toggleable per task.

A streak counts **consecutive occurrences**, not days — so a Mon/Wed/Fri task
at streak 6 has hit two full weeks.

**Current streak**

1. Take the occurrence series up to and including today.
2. Walk backwards from the most recent *elapsed* occurrence — one whose period
   has fully passed (for daily, a date before today; for weekly, a week that
   has ended; and so on).
3. Count consecutive completions. `skipped` occurrences are **neutral**: they
   neither break the run nor add to it, which makes "skip" a deliberate,
   honest action rather than a streak-saving cheat.
4. If today's occurrence is already done, add one.

This is what "breaks at period end" means in practice: an untouched task today
leaves yesterday's streak standing until midnight passes.

**Best streak** is the longest run over the whole history, recomputed with the
same walk. Both are cached per §3.6; the walk is bounded by `rule.start`, and
for long-lived dailies the cache means it runs once per task per change rather
than once per render.

---

## 6. Screens

### 6.1 Home — `#/`

Top to bottom:

1. **Greeting** — "Good morning / afternoon / evening" by local hour
   (< 12 / < 18 / else).
2. **Quotation** — chosen from `quotes` by a deterministic hash of the current
   date, so it is stable all day and changes at midnight. Omitted entirely
   while the list is empty; no placeholder, no prompt.
3. **OVERDUE** — incomplete one-offs from before today, each labelled with how
   late it is. Section hidden when empty.
4. **TODAY** — timed occurrences in time order, then a rule, then untimed ones.
   Each row shows title, time, length, tag dots, and a streak badge where the
   task has one.
5. **Backlog affordance** — a single quiet line with the undated count,
   linking to `#/backlog`.

Completing the last task of the day plays a brief, restrained confirmation —
one of the few moments worth an animation.

### 6.2 Backlog — `#/backlog`

Undated tasks, newest first. Swipe or open to schedule one; giving it a date
moves it out of the backlog.

### 6.3 Calendar — `#/calendar/<view>/<date>`

Shared chrome: period title, a today button when off-today, and a view switch.

- **Day** — hour grid from 06:00 to 23:00 with out-of-range items pinned at the
  edges. Timed tasks are blocks scaled by `lengthMin`; untimed tasks sit in an
  all-day strip at the top.
- **Week** — seven columns, condensed blocks, `settings.weekStart` respected.
  The most gesture-driven view: swipe moves a week at a time.
- **Month** — day cells with up to three task pips plus a "+N" overflow;
  tapping a day drops into Day view for it.

### 6.4 Task editor — sheet

Opens over whatever is beneath it. Progressive disclosure: title, date, and
time are always visible; **notes, location, length, tags, recurrence, and
streak** sit behind a "More" expander so the common case stays one field and a
date.

Editing an occurrence of a recurring task asks **This occurrence** or **All
occurrences** before saving — "this" writes an override, "all" edits the rule.
Deleting asks the same way.

### 6.5 Settings — `#/settings`

Week start, time format, default calendar view, reduce-motion override, and
import/export. Links out to the tag manager and quotations.

### 6.6 Tag manager — `#/settings/tags`

List, create, edit, reorder, delete. Editing gives name, the SVG glyph picker,
and a swatch row of preset colours tuned for the dark background plus a custom
hex field. Deleting warns with the count of affected tasks.

### 6.7 Quotations — `#/settings/quotes`

List, add, edit, delete. Text and optional author.

---

## 7. Interaction and gestures

| Gesture | Result |
|---|---|
| Swipe horizontally on the main surface | Move between Home / Calendar / Settings |
| Swipe horizontally in the calendar | Previous / next day, week, or month |
| Swipe vertically in the calendar | Zoom out day → week → month, and back in |
| Swipe a task row right | Complete |
| Swipe a task row left | Reveal reschedule and delete |
| Tap a row's checkbox | Complete without opening anything |
| Tap a row | Open the editor sheet |
| Drag the sheet down | Dismiss |
| Long-press a calendar block | Pick up and drag to reschedule *(stretch)* |

Every gesture has a tappable equivalent — gestures are the fast path, never the
only path. Touch targets are at least 44 px. Completion is undoable through a
brief toast rather than a confirmation dialog; destructive deletes confirm.

---

## 8. Visual design

Starting point for step three's prototypes, not a final answer — the
prototypes exist precisely to settle this.

**Colour**

| Token | Value | Use |
|---|---|---|
| `--bg` | `#111111` | App background, matches the stub |
| `--surface` | `#1a1a1a` | Cards, sheet |
| `--surface-raised` | `#222222` | Pressed and elevated states |
| `--border` | `#2e2e2e` | Hairlines |
| `--text` | `#eeeeee` | Primary |
| `--text-dim` | `#9a9a9a` | Secondary, metadata |
| `--text-faint` | `#6a6a6a` | Tertiary, disabled |
| `--accent` | `#f0a04b` | Today, active tab, streaks |
| `--danger` | `#e5484d` | Destructive |
| `--success` | `#46a758` | Completion |

Tag colours are the only other colour on screen. The UI stays greyscale plus
one accent so user colour carries real meaning.

**Type** — `system-ui`. Scale 13 / 15 / 17 / 20 / 28 px, body 16 px minimum on
mobile. Tabular numerals for times.

**Space** — 4 px base; 4 / 8 / 12 / 16 / 24 / 32. Safe-area insets respected
top and bottom.

**Motion** — 150 ms ease-out for fades, 250 ms `cubic-bezier(.2,.8,.2,1)` for
the sheet and view transitions, 200 ms for row enter/exit. All of it behind
`prefers-reduced-motion` and the settings override.

---

## 9. Import and export

**Export** writes the document from §3.1 to a Blob and downloads it as
`disciple-YYYY-MM-DD.json`. A toggle controls history:

- *With history* — the document verbatim.
- *Config only* — `done` keys stripped from every override, one-off `done`
  cleared, derived stats omitted. Rules, moves, skips, tags, quotes, and
  settings are kept, so the file reconstructs the setup without the record.

**Import** takes a file, validates `schemaVersion` and shape, runs migrations,
then **replaces** everything behind a confirmation naming what will be lost.
Merge is deliberately out of scope for v1 — reconciling two divergent override
maps needs rules we have no reason to guess at yet.

A malformed file fails before anything is written; a failed import can never
leave the store half-replaced.

---

## 10. Service worker and deploy

`sw.js` keeps the explicit precache list from `spec/DISCIPLE.md`, extended to
every CSS and JS file above. `CACHE` is bumped on each deploy.

The one open question is the update strategy. The stub's cache-first fetch
means a new version appears only on the *second* launch. Changing that — a
network-first pass for navigations, or `skipWaiting` plus `clients.claim` with
an in-app "update ready" prompt — is a real deviation from `DISCIPLE.md` and
will be written up as a change-log entry when we implement it rather than
decided here.

Deploy is unchanged: push to `main`, Pages serves `/` from the branch root.

---

## 11. Out of scope for v1

Carried here so they are recorded rather than forgotten. Each is a candidate
change-log entry later.

- Reminders and notifications — not reliably deliverable in an Android PWA
  without a push server.
- Sync, accounts, multi-device. Data is local; export is the transfer story.
- Light theme.
- "This and future" edit scope.
- Subtasks, checklists, attachments.
- Merge-on-import.
- Search and filtering by tag — likely the first thing to add once there is
  enough data for it to matter.
