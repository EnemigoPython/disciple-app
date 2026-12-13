# Disciple — Visual Prototypes

Step three of `spec/PLAN.md`. Five visual directions, viewed side by side on a
real phone, to settle the visual design and screen layouts before the v1 build.

Built **one screen at a time across all five directions** — not five whole
apps. Each round's decisions are recorded and carried forward (§3, §10).

**These are throwaway.** They carry no store, no recurrence engine, no
persistence, and no real dates. They exist to be looked at and argued with.

---

## 1. What we are deciding

The prototypes are not five skins of a settled design — they are five positions
on a real design axis, built so the choice between them is informative. Each
one should make a reader able to answer:

- Does today's agenda read **instantly**, at arm's length, on a phone?
- How much belongs on one screen before it stops feeling minimalist?
- How does tag colour behave against a greyscale UI — does it carry meaning or
  just add noise?
- How is a streak expressed without turning the app into a game?
- Does the calendar read as a **planner**, or as a list with times on it?
- Where does the floating `D | W | M` pill sit without fighting content?

The output of this step is one chosen direction plus adjustments, folded into
`SPEC.md` §8, with a change-log entry if it deviates from what is written there.

---

## 2. The five directions

All five are dark, mobile-first, and minimalist — those are settled. They
differ in **density, structure, and how much the type does versus the
surfaces**.

### P1 — Austere

Typography does all the work. No cards, no fills, no elevation. Hairline
dividers, generous line height, a single restrained accent used almost nowhere.
Tag colour appears as a small dot and nothing else.

*The question it asks:* how far can chrome be removed before the screen stops
being scannable?

### P2 — Elevated

The conventional modern app. Tasks are cards on a raised surface with radius
and a soft border, clear padding, obvious tap targets. Sections are grouped
visually rather than by whitespace alone.

*The question it asks:* does familiar structure make the app faster to use, or
just heavier?

### P3 — Timeline

A vertical time rail down the left edge with tasks hung off it. Untimed tasks
collect below the rail. The day is a shape you can see, not a list you read.
Leans hardest into the "planner" half of the brief.

*The question it asks:* should Home look like a schedule rather than a to-do
list?

### P4 — Dense

Compact rows, smaller type, tabular alignment, more on screen at once. Streaks,
lengths, and tag names are always visible rather than revealed. Built for
someone with thirty tasks, not six.

*The question it asks:* at what point does information density beat calm?

### P5 — Editorial

Large display type for the greeting and quotation, big tabular numerals for
times, strong vertical rhythm, and tag colour used boldly — full-bleed accent
edges rather than dots. The quote is a feature, not a footnote.

*The question it asks:* is there room for personality in a discipline app?

---

## 3. Rounds — one screen at a time

We do **not** build five whole apps. We build **one screen across all five
directions**, review it, record what is settled, and carry those decisions
forward into the next screen. Four rounds:

| Round | Screen | Why it is in the set |
|---|---|---|
| **1** | **Home** | The screen you live in. Carries greeting, quote, overdue, timed and untimed rows, streak badges, tag colour. Most of the component vocabulary — and nearly every token decision — is settled here. |
| **2** | **Calendar — Day** | The hour grid, time blocks scaled by length, all-day strip, now-line, and the floating pill over scrolling content. |
| **3** | **Calendar — Month** | The grid, pips, and overflow. Mostly tests whether the direction survives being compressed. |
| **4** | **Task editor sheet** | Form controls, the "More" expander, and how a layered surface reads against the settled base. |

Backlog, Settings, Tags, and Quotes are **out of scope** for this step. They
introduce no new visual vocabulary, and building them five times over buys
nothing.

### What carrying forward means

Each round ends with entries in the decision log (§10). Those decisions are
**binding on every later round** — no prototype re-opens a locked question, and
no later round re-litigates the type scale because one direction fancies a
different one.

The consequence is that the five directions **converge**. Round 1 is five
genuinely different design languages. By round 2 they share whatever round 1
locked, and differ only on that screen's open questions — how a time block is
shaped, how overlap is resolved, where the now-line sits. This is intended: the
point is to narrow, and a round where all five look nearly identical is a
finished decision, not a wasted round.

It also means **round 1 is the expensive one**. Colour, type scale, spacing,
and row design are mostly decided there, and rounds 2–4 get progressively
cheaper.

### Why this way round

Reviewing one screen five ways is a real comparison — the same content, the
same problem, five answers side by side. Reviewing five whole apps is five
separate impressions, and the differences that matter get lost among the
differences that do not.

---

## 4. Placeholder data

One fixed dataset in `proto/data.js`, shared by all five. No prototype may
alter it — identical content is what makes the comparison honest.

**Frozen clock:** `Wednesday 16 December 2026, 18:42`. Hard-coded, never
`new Date()`. This keeps the prototypes rendering identically today, next week,
and in the screenshots we end up comparing. Evening was chosen deliberately: it
shows completed morning tasks and pending evening ones on the same screen, so
both row states are visible at once.

**Tags** — six, chosen to test colour against the dark base:

| Name | Icon | Colour |
|---|---|---|
| Health | `heart` | `#f0a04b` |
| Work | `briefcase` | `#5b8def` |
| Home | `house` | `#46a758` |
| Study | `book` | `#a66ddb` |
| Admin | `file` | `#8a8a8a` |
| Social | `people` | `#e5484d` |

**Tasks** — the set must between them cover every state the components have to
render, because a prototype that is never shown a hard case is not evidence:

- a timed task, completed this morning, with a long streak (`Morning pages`, 07:00, 🔥 142)
- a timed task, pending, with a length (`Gym`, 18:30, 45m, 🔥 11)
- an untimed task, pending (`Water plants`)
- an untimed task, completed (`Read 20 pages`, 🔥 4)
- an **overdue** one-off from two days ago (`Call the dentist`)
- a task with **two tags** (`Budget review`, Work + Admin)
- a task with a **very long title** that must wrap or truncate — the case every
  design gets wrong first
- a task with location and notes, to show the editor populated
- a **skipped** recurring occurrence, struck through in Day view
- two timed tasks that **overlap**, to force the Day view to deal with collision
- a **long block** (`Deep work`, 14:00, 120m) — added in round 2b. Without one,
  no block on the Day grid is tall enough to earn its second line of detail,
  and the progressive-disclosure tiers cannot be judged at all. Real days
  contain two-hour blocks; the set must contain the cases the design handles.
- three backlog items, for the Home affordance's count only
- one quotation — the seeded Marcus Aurelius line from `change-2`

**Month view** needs a sparser spread across the month: a few days with one
pip, two days with the `+N` overflow, and today marked.

---

## 5. Shared components

The component vocabulary is a **contract**. A prototype may style a component
however it likes, and may override its markup where the direction genuinely
demands different structure — P3's rail cannot share P1's flat row — but it
must still render the same named set. That is what keeps five directions
comparable rather than five unrelated pages.

`proto/shared/components.js` holds plain functions returning DOM. They take
data and emit structure with predictable class hooks; they contain **no
styling decisions**.

| Component | Notes |
|---|---|
| `AppShell` | Bottom bar, view outlet, sheet host, safe-area insets |
| `BottomBar` | Home / Calendar / Settings |
| `Greeting` | Time-of-day string from the frozen clock |
| `QuoteBlock` | Text and optional author |
| `SectionHeader` | `OVERDUE`, `TODAY` |
| `TaskRow` | Checkbox, title, time, length, tag indicator, streak badge. States: pending, completed, overdue, skipped |
| `TagDot` / `TagChip` | Two densities of the same idea |
| `StreakBadge` | Count plus whatever mark the direction chooses |
| `BacklogLink` | The quiet count line |
| `HourGrid` | Scrolling 00:00–24:00 column with now-line |
| `AllDayStrip` | Pinned, non-scrolling |
| `TimeBlock` | Scaled by length; must handle overlap |
| `MonthGrid` | Cells, pips, `+N` overflow, today marker |
| `FloatingPill` | `D \| W \| M`, pinned above the bottom bar |
| `Sheet` | Layered surface, drag handle, backdrop |
| `Field` | Editor rows: text, date, time, duration, tag picker |

### One markup, many reveals

Components render a **superset** of the markup — a `TaskRow` always emits its
tag dot, tag name, time, length, and streak badge. Each direction's CSS decides
what is shown: P4 reveals tag names, P1 hides them and keeps the dot, P5 turns
the dot into a full-bleed edge.

This is why genuine markup overrides are rare. It keeps one structure to lift
into v1, and it keeps the comparison honest — every direction is given the same
information and judged on what it chooses to do with it.

### Promotion — at the end of each round

Components start inside the prototype that needs them. At the **end of a
round**, anything the decision log has settled is **promoted**: its CSS moves
into `proto/shared/components.css`, expressed in tokens, and every later round
builds on it rather than redefining it.

Promotion is the mechanism that makes carrying forward real — a locked decision
is not a note in a document, it is a stylesheet every CURRENT-round variant
already loads. Earlier rounds keep their own stylesheets and deliberately do
not load it: promoting must not retroactively rewrite the thing we compared
against.

By the end of step three the shared stylesheet should be most of
`css/components.css` for v1, already proven on a phone.

### What is *not* shared

`proto/shared/base.css` carries only the reset, safe-area handling, and layout
primitives. **No colour, no type scale, no spacing scale** — each prototype
defines its own complete token set, because those are exactly the variables
under test. Sharing them would flatten the five directions into one.

---

## 6. The switcher

Temporary chrome. It must be obviously *not product UI* — monospace, outlined,
slightly utilitarian — so it is never mistaken for part of a design under
review.

**Placement:** a small chip pinned **top-right**, inside the safe-area inset.
Top-right is clear of the bottom bar, the floating pill, and the left-aligned
greeting that opens every Home screen.

**Collapsed:** reads `P3` plus a dot row showing position in the set. After
three seconds without interaction it fades to roughly 30% opacity so it stops
competing with the design; any touch brings it back.

**Expanded** (tap): drops a short panel listing all five by name, plus the
screens built so far, so switching does not mean cycling through everything in
between. The screen list grows a row per round; screens from unbuilt rounds are
not listed at all rather than shown disabled.
Prototype and screen are independent — changing direction keeps you on the
screen you were judging.

**Also:**

- `#p=3&s=day` in the hash, so an exact view can be linked. Useful the moment
  feedback becomes "P3's home with P5's rows".
- Selection persisted in `sessionStorage`, so a reload during review does not
  throw you back to P1.
- Desktop keys: `1`–`5` for prototypes, `←`/`→` to page screens.

The whole thing lives in `proto/harness.js` and `proto/harness.css` and is
deleted wholesale before v1 — nothing else may import from it.

---

## 7. Scope

**Build:**

- Static rendering of the current round's screen across all five directions,
  from the frozen dataset
- Prototype and screen switching
- **The bottom bar navigating between screens that have been built.** Moving
  between Home and Day is how the two get reviewed as one app rather than as
  two separate pictures. Tabs with no prototype screen behind them do nothing
  rather than pretending.
- Opening and closing the editor sheet — it is a visual state we must see
- Toggling a row's checked appearance, as pure CSS state with no model behind it
- Swipe-revealed row actions shown as a **pinned static state**, so the look can
  be judged without building a gesture engine — **deferred past round 1**, see
  below

**Do not build:**

- The store, persistence, migrations, or import/export
- The recurrence engine or streak computation — streak numbers are literals
- Real dates, real time, or a live now-line
- Sound or haptics
- Actual gesture handling, paging, or scroll-linked animation
- Backlog, Settings, Tags, or Quotes screens
- Service worker changes — `proto/` is **excluded from the precache list** and
  must not be cached

Prototype JavaScript is disposable and held to no architectural standard. The
**markup and CSS are not** — those are the deliverable, and they should be
clean enough to lift into v1 directly.

### On the pinned swipe state

Built, tried on a phone-width viewport, and pulled back out of round 1.

A revealed row shown statically has two options and both read as a bug. Slide
the row far enough to expose two buttons and it clips its own title off the
left edge. Reserve the space with padding instead and the title is squeezed to
a sliver — at 376 px there is not room for a title, a time, and 170 px of
actions. Either way the single overdue row looks broken in four of the five
directions, which pulls attention away from the hierarchy, density, and colour
questions round 1 exists to answer.

`TaskRow` still takes `{ revealActions: true }` and `base.css` still carries
the slide, so this costs nothing to bring back. It returns in a later round,
judged on its own rather than smuggled into a screen review.

---

## 8. Layout

Only the **current round** lives in the tree. Once a round's decisions are
locked and promoted, its variant directories are deleted — they would
otherwise accumulate into a museum of settled arguments, and the promoted CSS
already carries everything that survived. Git history keeps them if we ever
need to look back.

```
proto/
├── index.html            loads the harness; the only entry point
├── harness.js            switching, temp chrome, hash and session state
├── harness.css           temp chrome only
├── serve.js              dev server — `node proto/serve.js`
├── data.js               the frozen dataset + frozen clock
├── shared/
│   ├── components.js     structural builders, no styling
│   ├── components.css    PROMOTED — the settled design, grows each round
│   ├── day-base.css      current round's shared screen structure
│   ├── screens.js        screen assembly
│   └── base.css          reset, safe-area, layout primitives only
├── r1-blocks/style.css
├── r2-cards/style.css
├── r3-rail/style.css
├── r4-compact/style.css
└── r5-agenda/style.css
```

A variant needing its own markup for a component adds `overrides.js` alongside
its stylesheet and exports only the components it replaces.

### The review device

A **Galaxy S25 FE** — 1080×2340 at DPR 3, so **360 × 780 CSS pixels**. Every
screenshot and every width judgement in these notes uses that frame, so what
is described here is what is seen on the phone.

Earlier rounds were shot at 376px, which is close but not the same; 360 is
the tighter case and the one that matters.

Served at `/disciple-app/proto/` once pushed — and **that is the point**. These
are judged on a phone, held at normal distance, not in a desktop browser window
resized to look narrow. Contrast, tap target size, and whether 13px is legible
are not questions a laptop can answer.

---

## 9. The loop

Per round, in order:

1. **Build** the round's one screen across all five directions, honouring every
   decision locked so far.
2. **Review** on a phone. Feedback is expected to be a mix — "P2's structure,
   P5's quote treatment, P1's row" — rather than a single pick.
3. **Resolve.** A mix gets built as a sixth variant for that screen rather than
   argued about abstractly; it is faster to look at than to describe.
4. **Record** the outcome as decision-log entries (§10). Anything not settled
   is written down as still open, explicitly, so the next round knows what it
   may still vary.
5. **Promote** the settled CSS into `shared/components.css`.
6. **Next round** starts from the promoted base.

After round 4:

- The settled direction replaces the placeholder token table in `SPEC.md` §8 —
  including the `#f0a04b` accent, which was always a stand-in.
- Any decision that contradicts what `SPEC.md` already says gets a change-log
  entry, per `PLAN.md`.
- `proto/` is deleted once v1 begins, its CSS having already moved.

---

## 9b. Round 4 brief — the task editor

Agreed before building, because the editor is not one screen but a cluster,
and five variants of a misunderstood flow would be five wasted builds.

### Entry points

| Action | Result |
|---|---|
| Tap a task row (Home) or block (Day / Week) | Editor, populated, for **that occurrence** |
| Tap the checkbox | Completes. No editor — settled in round 1 |
| Tap **+** in the bottom bar | Editor, empty, no date |
| Tap empty space in Day or Week | Editor, empty, **date and time prefilled** from the slot |
| Tap a date in Month | Day view, not the editor (round 3) |

Two creation paths rather than one, deliberately: the bottom-bar **+** is the
deliberate, discoverable route, and tapping an empty slot is the shortcut for
when the calendar already knows the date and time — which is most of what you
would otherwise type.

### The sheet

**One layer**, growing to near-full height. Date, recurrence and tags expand
**in place**; no sub-sheets, no stacking, one dismiss gesture — which matters
because the sheet sits over the calendar you came from.

- Always visible: **title, date, time**
- Behind *More*: notes, location, length, tags, recurrence, streak toggle
- Dismiss by drag-down or Cancel; Save commits

Because there is no separate quick-add, **the editor itself has to make the
trivial case fast**: title focused on open, Save live as soon as a title
exists, everything else optional. A task with no date goes to the Backlog.

### Editing a recurring task

Scope is asked **on Save**, with the likely answer already selected:

| What changed | Default |
|---|---|
| Date or time only | This occurrence |
| Title, notes, tags, length, location | All occurrences |
| The recurrence rule itself | All — no prompt, it can only mean all |

The prompt states what changed, so the default is checkable rather than
mysterious.

### Deleting

Deleting one occurrence of a series **is not a delete, it is a skip** — and
we already render a skipped state. So the two options are genuinely different
actions and get genuinely different words:

- **Skip this one** — writes a skipped override
- **Delete all N occurrences** — removes the series

A one-off just deletes, with a confirm.

### Conversions — not covered by SPEC.md

- **One-off → recurring**: becomes a series starting on its own date.
- **Recurring → one-off**: becomes a one-off on the occurrence you are
  looking at; future occurrences stop; past completions stay in history.

### Out of scope for the round

Drag-to-reschedule, the swipe-revealed row actions (still deferred from round
1), notifications, and the Backlog screen itself.

### Open

How the **+** sits in a three-tab bar. Taken as a fourth slot styled
distinctly rather than a raised centre button, since three tabs have no true
centre — but it is a variant axis, not a settled decision.

---

## 10. Decision log

Appended at the end of each round. Entries are binding on all later rounds.

Format — one line per decision, terse on purpose:

```
### Round N — <screen>            <date>

**Locked**
- `<area>` — <decision>. <one line of why, and which direction it came from.>

**Still open**
- <question> — <what would settle it.>
```

An entry moves from *Still open* to *Locked* only by being decided in a later
round, never by being quietly built a particular way.

### Round 1 — Home            2026-12-12

Ran as four passes: five directions (P), a merge (M), a background study (C),
and an orbital rebuild (D).

**Locked**

- `cards` — P2's elevated cards. Surface fill, 14px radius, soft border,
  generous tap target. Chosen over P1's hairlines and P4's density.
- `tags` — P2's chips: dot replaced by an icon and a name in a tinted pill,
  tinted from the tag's own colour.
- `masthead` — P5's. Serif greeting at 36px, uppercase letterspaced date,
  serif italic quote with hanging quote marks and a rule above the author.
- `type` — M4. Sans for titles and labels, **serif for figures only** —
  times, lengths, streak counts, the backlog count. M3's serif titles were
  the alternative and lost; the editorial voice stays in the header and the
  numbers.
- `ground` — not flat black. A vertical gradient from a lighter top to a
  deeper base, around 9–13% luminance with a warm cast. Flat dark "felt a
  bit depressing", and the control (M1) confirmed it.
- `background motion` — **D3**: soft colour fields on circular orbits,
  three clockwise and three anti, driven by scroll position rather than
  running on their own. `screen` blending makes a crossing flare, and the
  collisions are the point of the effect.
- `motion is scroll-driven` — the background moves when you move and holds
  when you stop. M5's autonomous drift was invisible: slow *and* translating,
  and a field blurred past having an edge has nothing for displacement to
  read against.
- `card frosting` — cards carry a backdrop blur and a part-opaque fill, so
  text never sits directly on moving colour. Non-negotiable while the
  background moves.
- `masthead scrim` — a soft scrim above the clouds and below the content,
  strongest at the top, gone by the first task. The C round established that
  cards survive a loud background and the masthead does not, being the only
  text with nothing behind it.
- `theme` — dark only, as specified. Nothing in four passes argued otherwise.

**Still open**

- Exact strength and travel of the D3 background — `--cloud-strength` and
  per-layer `--r`. Deliberately left hot; deferred rather than undecided.
  Settle it on a phone, in daylight and in the dark.
- The scrim costs colour in the top third. If we want colour up there, the
  alternative is a lighter scrim plus a small frosted plate behind the text
  block. Would need building to judge.
- `--accent` is teal `#2dd4bf`. It has survived three passes unchallenged,
  which is not the same as having been chosen. Worth one deliberate look.
- The pinned swipe-revealed row state, deferred out of round 1 (§7). Returns
  in a later round, judged on its own.

**Promoted** to `shared/components.css`: everything under Locked.

### Round 2 — Calendar Day            2026-12-12

Ran as three passes: five block treatments (R), a title-floor pass (S), and a
refinement of the spine idea (T). Settled on **T5**.

**Locked**

- `duration` — a **spine** beside the content, true to scale and never
  floored. This is the round's whole result. It separates two jobs that were
  fighting: a box must be tall enough to hold text, and a mark must be
  accurate about time. One element cannot do both, which is why R4 cropped
  titles and R5 had to abandon scale.
- `content box` — sized by its content, not by duration. Once the spine tells
  the time, the box has no reason to encode it.
- `second line` — always shown. It was only ever conditional because the box
  used to be too short; that constraint is gone.
- `box style` — neutral frosted surface, essentially Home's card. Colour
  appears **only** in the spine, so the one mark that carries meaning is the
  one with colour. A tinted fill spread the same colour over a large area and
  competed with it.
- `start time` — **not** shown on a block. Its position in the hour grid
  already states when it starts; repeating it spends the first line on the one
  fact the layout already conveys. It stays on Home, where there is no grid.
- `hour height` — 46px.
- `durations` — `2h` / `2.5h` past an hour when they land on a half hour,
  otherwise minutes (`125m`). Under an hour, always minutes.
- `untagged` — a neutral grey (`--tag-default`), not the accent. Grey reads as
  "no category"; the accent would imply a category you cannot name.
- `past midnight` — the spine stops at midnight with a faded end, so it reads
  as continuing rather than ending there. The duration label carries the truth.
  Not repeated on the following day.
- `paging` — horizontal swipe moves a day, committing on **either** a long
  drag or a fast flick. Distance alone made short swipes fail: a flick covers
  little ground but is unmistakable, while a slow 40px drag is often someone
  changing their mind.
- `scroll position` — held as a **minute of the day**, not a pixel offset, so
  paging and switching variant keep their place. Arriving at the screen from
  elsewhere goes to today at the current hour; paging does not.

**Still open**

- Clustering uses *scheduled* extent, not *displayed* extent. Two short tasks
  minutes apart get a column each, but once their boxes are content-sized they
  can collide visually. No such pair exists in the dataset, so it does not
  show. **The v1 build must cluster on displayed extent.**
- "Scroll to now" is clamped at 46px hours — the day is barely taller than the
  viewport, so now lands mid-screen rather than a third down. Harmless, and it
  resolves at denser hour heights, but the intent is not literally met.

**Promoted** to `shared/day.css`.

### Round 3 — Week and Month            2026-12-12

Two screens at once, deliberately diverging rather than converging: the
question was what a week and a month should even BE on a phone. Four of the
five rejected the convention; the convention won.

**Locked**

- `week` — seven hour-columns, the conventional layout, at 34px to the hour.
  Beaten candidates: spines-only (the shape of the week, no text), a
  seven-section agenda, horizontal day-rows with time running left to right,
  and load bars. Worth recording that the convention won on a screen where it
  has the worst aspect ratio in the app.
- `month` — the 7×6 grid with pips. Counts, mini-timelines and a load heat
  field all lost.
- `week blocks speak Day's language` — neutral frosted surface, coloured
  spine, serif figures, same radius and hairlines. A week should look like
  seven of the screen you just left.
- `month marks` — wrap to a full **3×3** before an overflow count appears.
- `weekday row` — ONE sticky band, pinned to `--cal-head-h`. Seven separately
  stuck column heads against a hardcoded offset was why the dates appeared to
  drift while scrolling.
- `tap a date` — a weekday header in Week, or any cell in Month, opens that
  day. The date is the affordance; there is nothing else to tap.
- `one anchor` — all three calendar views read a single anchor date. Day shows
  that day, Week the week containing it, Month the month containing it, so the
  views are inherently in sync. Switching to a **coarser** view keeps the
  anchor; switching to a **finer** one snaps to the period's start — unless
  the period you are leaving is the *current* one, in which case it lands on
  today.
- `arriving` — entering the calendar from another tab resets to today.

**Still open**

- The `+N` overflow on a month cell is now effectively unreachable: the
  busiest day in the dataset has eight tasks against a cap of nine. The code
  path is correct but unverified by eye.
- The week's dead zone is accepted rather than solved. Cropping to 06:00–24:00
  and fitting the whole day without scrolling were both tried and both lost,
  but the empty night hours remain the weakest part of the screen.

**Promoted** to `shared/week-month.css`. `proto/settled/` now carries the
whole locked design — Home, Day, Week and Month — as a single baseline for
the next round to diverge from.

### Rounds 4–6 — the task editor            2026-12-13

Three rounds, because the editor is a cluster rather than a screen: the
surface, then the controls, then the time control.

**Locked**

- `surface` — a full **page**, not a sheet. Beaten: a bottom sheet with
  inline expansion, the row growing in place, a tiny sheet with pushed
  panels, and a text-compose line.
- `scope decided first` — editing a recurring task shows a permanent
  **This occurrence / All occurrences** switch under the title, rather than
  prompting on save. A prompt at the end asks you to reconstruct your own
  intent after the fact, and the stakes are lopsided: *all occurrences* can
  rewrite a year of a habit.
- `delete reads the scope` — one question, asked once. "Skip this
  occurrence? The rest of the series stays." versus "Delete the whole
  series?" A second this-or-all fork was the same question twice.
- `repeat is hidden on a single occurrence` — it belongs to the series, so
  offering it there invites an edit that cannot be made.
- `fields are always open` — it is a page, there is room, and the *More*
  expander is gone. (See the bug note below.)
- `field order` — notes · location · tags · length · repeat · streak. What a
  task **is** comes before how it is scheduled. Order B, with length and
  repeat straight after date/time, was built on three of five and lost.
- `date` — a month grid with Today / Tomorrow / Next week shortcuts.
- `length` — one value driven interchangeably by a slider, six presets and
  the readout itself, which **is** the input: `1.5h` at rest, plain minutes
  while typed into. A separate number box underneath was a second way to set
  the same thing, directly below a display of it.
- `repeat` — each frequency shows only the control it needs; the interval is
  typed rather than nudged. Monthly offers **by date** or **by weekday
  position**, which the first version could not express at all.
- `weekly keeps a day` — switching to Weekly pre-selects today, and the last
  remaining day cannot be cleared. Pre-filling the common case beats
  validating on save.
- `time` — an **analogue clock**. Two rings so 24 hours need no AM/PM
  toggle; picking the hour advances to minutes; picking the minute closes
  the panel and resets to hours. Beaten: the column grid, scrolling wheels,
  a four-digit keypad, and a clock paired with preset times.
- `no quick times beside the clock` — two answers to one question is worse
  than either.
- `heading` — "New" / "Edit"; placeholder "Title"; the create tab is a plain
  bar slot with no accent, so it cannot compete with the active-tab
  highlight.

**Still open**

- The clock rounds to five minutes. Only the keypad reached 07:23, and it
  lost. If exact minutes turn out to matter, that is unfinished business.
- Sound, haptics and the completion moment are specified in `SPEC.md` §9 and
  have never been prototyped.

**Bugs worth remembering**, both self-inflicted and both invisible until
something was actually driven:

- `data-panel` was used as *state on the form* and as a *trigger on buttons*,
  so `closest('[data-panel]')` matched the form from every click inside it
  and silently swallowed every picker interaction.
- A collapse rule carried over from the sheet era hid the fields behind
  `.is-expanded` while the expander that would set that class was hidden —
  making every field unreachable.
- The harness's digit shortcuts listened on the document with no focus
  check, so typing "6" into a field selected the sixth variant. **Harness
  chrome must never outrank the prototype it is hosting.**

**Added after the round, from review:**

- `the editor has a tickbox` — inline with the title. It was missing
  entirely: you could open a task from Home, change anything about it, and
  not be able to tick it off.
- `completion is always this occurrence` — the tickbox **ignores the scope
  switch above it**. There is no such thing as completing a whole series, so
  the question has no meaning here. It is also why the box sits with the
  title rather than among the fields: it is a fact about today, not a
  property of the task. Ticking alone never raises the scope prompt, and
  "done" is filtered out of the prompt's list of what changed.
- `no undo toast` — `SPEC.md` §7 calls for one; dropped. A completed task is
  still on screen with a filled checkbox, so undo is already one tap away.
  A toast would be a second affordance for something that needs none.

**Promoted** to `shared/editor.css`. `proto/settled/` now carries Home, Day,
Week, Month and the editor.

### Rounds 7–9 — completion, tags, and the last screens            2026-12-13

**Locked**

- `completion` — H2's checkbox married to H4's streak, at J3's restrained
  sizes: a small overshoot on the box, the streak following **90ms** later
  so it reads as a consequence rather than a coincidence. The sound is a
  warm two-note chime, synthesised at runtime per §9.
- `no undo toast` — change-5.
- `tags live in Settings only` — no inline creation from the editor. Inline
  creation can only ever make half-configured tags (a name, a guessed colour,
  a default icon) that you then have to go and finish, which is worse than
  going to the manager in the first place.
- `icon set` — forty monochrome glyphs in four groups, tinted by the tag's
  colour; a 5-across grid, which read best at 360px.
- `settings` — seven rows, three groups. Week start, time format and default
  view are fixed, not settings (change-7). The footer carries a version.
- `backlog` — a row is just a row; tapping it opens the editor. Quick chips,
  swipe actions and a drag-to-day strip were each a second way to do what the
  editor already does, justified only by saving taps on a rarely-visited
  screen.
- `export and import are separate screens` — two buttons doing two unrelated
  things, one of which writes a file and the other destroys what is here.
- `no explanatory copy on either` — the labels state what the buttons do.
  Warnings, the file summary and "there is no merge" are all gone. On a
  single-user app, text explaining a button you pressed on purpose is read
  once and skipped forever after.
- `quotations` — list, edit, delete, add; the last one cannot be deleted
  (change-2), and its control reads as unavailable rather than failing.
- `bottom bar` — Home · Calendar · + · Settings, unchanged. The backlog is
  reached from Home's count line, not a tab.

**Still open**

- Import has **no confirmation of any kind**. It is the only irreversible
  action in the app and a mis-tap on "Replace everything" destroys
  everything, with the export file as the only recovery. This is a
  deliberate choice, recorded here so it is a choice rather than an
  oversight.
- Haptics and the day's-last-task moment (`SPEC.md` §6.1, §9) were put out of
  scope and have never been built.

**Promoted** to `shared/feel.css`, `shared/settings-tags.css` and
`shared/last-screens.css`. **`proto/settled/` is now the whole app and
nothing in `proto/` is still a question** — step three is complete.
