# Disciple — Visual Prototypes

Step three of `spec/PLAN.md`. Five visual directions, viewed side by side on a
real phone, to settle the visual design and screen layouts before the v1 build.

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

## 3. Screens per prototype

Each prototype renders the **same four screens** with the **same data**, so
differences are purely visual.

| Screen | Weight | Why it is in the set |
|---|---|---|
| **Home** | Primary | The screen you live in. Carries greeting, quote, overdue, timed and untimed rows, streak badges, tag colour. Most of the component vocabulary is here. |
| **Calendar — Day** | Primary | The hour grid, time blocks scaled by length, all-day strip, now-line, and the floating pill over scrolling content. |
| **Calendar — Month** | Secondary | The grid, pips, and overflow. Lighter build; it mostly tests whether the direction survives being compressed. |
| **Task editor sheet** | Secondary | Form controls, the "More" expander, and how a layered surface reads against each direction's base. |

Backlog, Settings, Tags, and Quotes are **out of scope** for this step. They
introduce no new visual vocabulary, and building them five times over buys
nothing.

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

### Promotion

Components start inside the prototype that needs them. When a component's
design settles — either because a direction wins or because all five converged
on the same answer — it is **promoted**: its CSS moves into
`proto/shared/components.css`, expressed in tokens, and becomes the starting
point for the v1 build.

This is the build-up the brief asks for. By the end of step three the shared
stylesheet should be most of `css/components.css` for v1, already proven on a
phone.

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

**Expanded** (tap): drops a short panel listing all five by name and the four
screens, so switching does not mean cycling through everything in between.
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

- Static rendering of four screens per prototype from the frozen dataset
- Prototype and screen switching
- Opening and closing the editor sheet — it is a visual state we must see
- Toggling a row's checked appearance, as pure CSS state with no model behind it
- Swipe-revealed row actions shown as a **pinned static state**, so the look can
  be judged without building a gesture engine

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

---

## 8. Layout

```
proto/
├── index.html            loads the harness; the only entry point
├── harness.js            switching, temp chrome, hash and session state
├── harness.css           temp chrome only
├── data.js               the frozen dataset + frozen clock
├── shared/
│   ├── components.js     structural builders, no styling
│   ├── components.css    promoted styles, grows through the step
│   └── base.css          reset, safe-area, layout primitives only
├── p1-austere/style.css
├── p2-elevated/style.css
├── p3-timeline/style.css
├── p4-dense/style.css
└── p5-editorial/style.css
```

A prototype needing its own markup for a component adds `overrides.js`
alongside its stylesheet and exports only the components it replaces.

Served at `/disciple-app/proto/` once pushed — and **that is the point**. These
are judged on a phone, held at normal distance, not in a desktop browser window
resized to look narrow. Contrast, tap target size, and whether 13px is legible
are not questions a laptop can answer.

---

## 9. How we iterate

1. All five built to the same four screens.
2. Reviewed on a phone; feedback is expected to be a mix — "P2's structure,
   P5's quote treatment, P1's row".
3. The mix is built as a sixth direction rather than argued about abstractly.
4. Converged components are promoted into `shared/components.css`.
5. The settled direction is written into `SPEC.md` §8, replacing the placeholder
   token table — including the `#f0a04b` accent, which was always a stand-in.
6. `proto/` is deleted once v1 begins, its CSS having already moved.
