# Disciple — Design Reference

The implementation-facing distillation of the prototype. `PROTOTYPES.md`
records *why* each decision was made; this records *what* to build.

**The promoted stylesheets are the source of truth, not this document.** Where
the two disagree, the CSS wins — it is what was actually reviewed on a phone.
This file exists so the build does not have to re-derive intent from
selectors.

---

## 1. Where the truth lives

| Prototype file | Lines | Carries |
|---|---|---|
| `proto/shared/components.css` | 432 | Tokens, the orbital background, masthead, task rows, tags, streaks, bottom bar |
| `proto/shared/day.css` | 287 | Day: hour grid, spines, now-line, the D\|W\|M pill |
| `proto/shared/week-month.css` | 311 | Week columns and the month grid |
| `proto/shared/editor.css` | 846 | The task editor, clock, length, repeat |
| `proto/shared/settings-tags.css` | 228 | Settings, tag manager, tag editor, completion base |
| `proto/shared/feel.css` | 103 | How completing a task looks |
| `proto/shared/last-screens.css` | 210 | Backlog, export, import, quotations |
| `proto/shared/components.js` | 846 | All markup. **The class names are a contract** |
| `proto/shared/editor.js` | 677 | Editor markup and controller |
| `proto/shared/audio.js` | 93 | The five synthesised cues |
| `proto/shared/swipe.js` | 111 | Axis-locking gesture handling |

**Lift the CSS; rewrite the JS.** The stylesheets are reviewed, settled work
and should be moved across with their comments intact. The JavaScript is
prototype scaffolding over frozen data and gets rebuilt against a real store.

---

## 2. Tokens

```
--ground-top   #1e1c24     --text    #f2efe9     --pad     18px
--ground-mid   #17161b     --dim     #a9a39c     --radius  14px
--ground-bot   #121116     --faint   #746e68
--surface      #282534     --accent  #2dd4bf     --hour-h      46px   (day)
--raised       #322e3f     --streak  #f0a04b     --wk-hour     34px   (week)
--border       #3a3645     --danger  #e5705f     --gutter      48px   (day)
--tag-default  #8b8490                           --wm-gutter   26px   (week)
                                                 --cal-head-h  62px
```

`--serif`: `'Iowan Old Style', Charter, 'Bitstream Charter', 'Palatino
Linotype', Palatino, 'Noto Serif', Georgia, serif` — resolves to **Noto Serif
on Android**, which is the target.

**Serif is for figures and display only**: times, lengths, streak counts, day
numbers, screen titles, the greeting, quotations. Everything else is
`system-ui`. (Round 1, M4.)

Background: six fields on circular orbits driven by `--scroll`, three
clockwise and three anti, `mix-blend-mode: screen`. One knob,
`--cloud-strength: 0.9`.

Review width: **360 × 780 CSS px** (Galaxy S25 FE). Judge fit at 360.

---

## 3. Screens

Twelve. All reachable from the bottom bar — **Home · Calendar · + · Stats ·
Settings** — except Backlog (from Home's count line) and the four under
Settings.

### Home
Greeting → quotation → `OVERDUE` → `TODAY` (timed, rule, untimed) → backlog
count line. Overdue shows only incomplete **one-offs**; missed recurring
occurrences never accumulate.

### Day / Week / Month
All three read **one anchor date**. Day shows that day, Week the week
containing it, Month the month containing it.

- **Switching coarser** keeps the anchor. **Switching finer** snaps to the
  period's start — *unless that period is the current one*, in which case it
  lands on today.
- **Arriving** from another tab resets to today, at the current hour.
- **Paging** holds the time of day, as a *minute*, never a pixel offset.
- Day: a **spine** carries true duration, clamped at midnight with a faded
  end when the task runs over. The content box is sized by its content. Start
  time is **not** shown on a block — the grid position already says it.
- Week: one sticky header band pinned to `--cal-head-h`; tapping a date opens
  that day.
- Month: marks wrap to a full **3×3** before a `+N` count; tapping a cell
  opens that day.

### Task editor — a full page
- `New` / `Edit` heading; placeholder `Title`.
- A **tickbox inline with the title**. Completion is always *this occurrence*
  and ignores the scope switch.
- For a recurring task, a permanent **This occurrence / All occurrences**
  switch under the title. **No save-time prompt** — save just saves.
- Delete reads the scope: *"Skip this occurrence?"* vs *"Delete the whole
  series?"*
- `Repeat` is hidden while editing a single occurrence.
- Field order: date/time → **notes · location · tags · length · repeat ·
  streak**. Fields are always open; there is no "More".
- **Length**: slider + six presets (15/30/45/1h/1.5h/2h) + the readout, which
  *is* the input — `1.5h` at rest, plain minutes when focused.
- **Repeat**: each frequency shows only what it needs. Monthly offers *by
  date* or *by weekday position*. Weekly always keeps ≥1 day; the last one
  cannot be cleared.
- **Time**: an analogue clock, two rings (1–12 outer, 13–00 inner), no AM/PM.
  Hour → advances to minutes → closes and resets to hours.
- The streak shows beside its toggle when tracking is on, and moves when the
  tickbox is ticked.

### Statistics
One figure: the opened streak, as a flame, a display-size serif number and a
label (change-14). Nothing else — no placeholder tiles.

### Backlog · Settings · Tags · Tag editor · Export · Import · Quotations
- Backlog: **oldest first** (change-10) — the age is the argument. A row is a
  row; tapping opens the editor. No chips, swipe or drag.
- Settings: 6 rows, 3 groups (Feedback / Manage / Data). No update row; the
  footer version is the only version UI (change-11). Week start, time
  format and default view are **fixed**, not settings.
- Tag editor: name, 10 colours, 40 glyphs in 4 groups, 5-across grid.
- Export / Import: two screens, **no explanatory copy at all**.
- Quotations: the last one cannot be deleted; its control reads as
  unavailable rather than failing.

---

## 4. Interaction rules

| Rule | Why it matters |
|---|---|
| Tapping a **checkbox** completes; it must never also open the editor | Round 1 |
| Tapping a **row** opens the editor | Everywhere |
| Tapping **empty grid space** creates a task at that time | Round 4 |
| Tapping a **date** (week header, month cell) opens that day | Round 3 |
| Horizontal **swipe** pages the calendar; vertical scrolls | Round 2 |
| Swipe commits on **distance OR velocity** | A flick covers little ground |
| **No undo toast** — a completed task stays on screen | change-5 |
| An **untagged** task takes `--tag-default`, never the accent | Round 2 |

**Durations**: `45m` under an hour; `2h` / `2.5h` past it when they land on a
half hour; otherwise minutes (`125m`).

---

## 5. Motion and sound

```
--feel-pop    300ms    checkbox overshoot
--feel-streak 380ms    streak badge swell
--feel-delay   90ms    the streak FOLLOWS the box
--feel-scale   1.12    overshoot
--feel-swell   1.16    swell
```

The 90ms delay is the point: it reads as *you did something, and then it
counted*. Everything is behind `prefers-reduced-motion` and the Settings
toggle.

**Sound** — synthesised, no files. The locked cue is `streak`: 523Hz then
784Hz at +70ms, triangle, ~160ms. Master gain **0.15**. Never layered — a new
cue cancels the one in flight. One `AudioContext`, created lazily on the first
gesture. Only on genuine user action.

The web cannot detect a silent switch; the Settings toggle is the only
mitigation.

---

## 6. What the prototype fakes

These are **not** design decisions. v1 must do them properly.

| Faked | v1 must |
|---|---|
| Frozen clock (Wed 16 Dec 2026, 18:42) | Use the real date and time |
| Two alternating days of data | Real store, real occurrences |
| Date picker is December-only, `‹ ›` inert | Navigate months |
| Streak values are literals | Derive from history. `bestStreak` is derived but shown nowhere yet |
| Tag "3 tasks" counts are `name.length % 5` | Count real usage |
| Import file summary | Read a real file (or stay bare — change-8) |
| `47 occurrences` in the delete copy | Count real occurrences |
| Overlap clustering uses **scheduled** extent | Cluster on **displayed** extent |
| Tag editor Delete has no confirm | Confirm, naming affected task count (§6.6) |
| Quotation Edit/Add open nothing | A real form |
| Six placeholder tags | Seed exactly one, `General`, grey (change-12) |

---

## 6a. What the prototype never showed

Three states its fixtures could not produce, so there is no reviewed design
for them. All three are now in the stylesheets, marked `ADDED IN v1`:

| State | v1 |
|---|---|
| A **skipped** occurrence on the day or week grid | Faded, struck through, dashed spine — the treatment the all-day strip already used |
| An **empty Today** | "Nothing today", italic serif, no illustration and no advice |
| **Reduce motion** turned on in Settings | `:root[data-reduce-motion]`, landing on the same declarations as the OS media query |

---

## 7. Accepted risks

- **Import has no confirmation.** The only irreversible action in the app.
  change-8.
- **The clock rounds to five minutes.** The keypad reached any minute and
  lost.
- The `+N` month overflow needs >9 tasks in a day to appear.
- `--accent` teal survived three rounds unchallenged, which is not the same as
  having been chosen.
