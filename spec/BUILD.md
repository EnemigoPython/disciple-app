# Disciple — v1 Build Plan

How version 1 gets built, per `BUILD-PREP.md`. Written before any v1 code so
the process is agreed rather than improvised.

**References:** `SPEC.md` (architecture, schema), `DESIGN-REFERENCE.md` (what
to build), `PROTOTYPES.md` §10 (why), `change-log/` (eight amendments to
SPEC).

---

## 1. Architecture

`SPEC.md` §2.1's layout, with one deviation logged as **change-9**: CSS is
split by screen rather than into three files, because the promoted
stylesheets already divide that way and splicing them into `components.css`
would destroy the provenance comments.

```
index.html  manifest.json  sw.js  icons/
css/   tokens · base · home · day · week-month · editor · settings · feel · misc
js/
  main.js        boot
  store.js       state, persistence, migrations     ← pure
  model.js       factories, validation, stat cache  ← pure
  recurrence.js  rule expansion, overrides          ← pure
  streaks.js     current and best                   ← pure
  format.js      dates, durations, greeting         ← pure
  router.js      hash routing, the shared anchor
  dom.js         element helper, keyed reconciler
  gestures.js    from proto/shared/swipe.js
  audio.js       from proto/shared/audio.js
  icons.js       the 40 glyphs + UI icons
  views/         home · day · week · month · backlog · editor
                 settings · tags · tagedit · export · import · quotes
test/            *.test.js, run by `node --test`
```

### The rule that makes TDD possible

**The five pure modules must not touch the DOM, `window`, or `Date.now()`.**
They take data and a clock, and return data. That is what lets `node --test`
run them with no browser, no jsdom and no dependencies — which matters
because `PLAN.md` forbids dependencies that can be written from scratch, and
Node has shipped a test runner since v18.

Time is injected: every function that needs "now" takes it as an argument.
The prototype's frozen clock becomes a test fixture rather than a hack.

---

## 2. Test strategy

TDD on logic: **a failing test, then the code that passes it.** Views are
verified in a browser instead (§4) — asserting on CSS through a DOM shim
proves nothing about whether a screen is right.

### What gets tested first, and why

| Module | Tests | The cases that actually matter |
|---|---|---|
| `recurrence` | ~35 | Monthly on the 31st **skips** 30-day months; yearly on 29 Feb skips non-leap years; `byMonthDay: -1` is the real last day; a moved occurrence is keyed by its **original** date; moving twice still resolves; expansion over-scans and filters on the **resolved** date |
| `streaks` | ~20 | Breaks at **period end**, not at the due moment; `skipped` is neutral — neither breaks nor counts; today incomplete does not break yesterday's run; weekly counts occurrences, not days; best over full history |
| `model` | ~15 | `timeSpentMin` sums **resolved** per-occurrence lengths (change-1); `null` vs `0` for no length; ids generated once, preserved on import; `tagIds` resolve |
| `store` | ~15 | Migration by version; a higher version is **refused**; `quotes.length >= 1` re-seeds; debounced save flushes on hide |
| `format` | ~12 | `2h` / `2.5h` / `125m`; local civil dates never pass through UTC; greeting boundaries at 12:00 and 18:00 |
| `layout` | ~10 | Overlap clusters on **displayed** extent (the known prototype bug) |

Roughly 110 tests before a single view is written.

### The three bugs that will be regression tests on day one

From the prototype, because each cost real time and would return:

1. **A state attribute shared with a trigger** (`data-panel` on both the form
   and its buttons) swallowed every click inside the editor.
2. **A stale collapse rule** hid fields behind a class nothing could set.
3. **Document-level shortcuts with no focus check** hijacked typing.

---

## 3. Build order

Each phase ends green and leaves the app runnable.

| Phase | Delivers | Done when |
|---|---|---|
| **0** | Scaffold, `node --test` running, one failing test | `npm test` is a real command |
| **1** | `format`, `model`, `store` | Data round-trips localStorage; export = the in-memory shape |
| **2** | `recurrence`, `streaks` | All engine tests green |
| **3** | `dom`, `router`, `icons`, CSS lifted from `proto/` | A styled empty shell routes between 11 hashes |
| **4** | **Home** + task rows + completion + `audio` | Ticking works against the real store and survives reload |
| **5** | **Editor** — the biggest view | Create, edit, scope, delete, every control real |
| **6** | **Day**, then **Week**, **Month** | The anchor and paging behave per §3 of the reference |
| **7** | Backlog, Settings, Tags, Tag editor, Quotations | Tag delete confirms with a real count |
| **8** | Export / Import, service worker, `sw.js` file list | A file round-trips; a bumped `CACHE` lands on the next launch |
| **9** | Full browser pass (§4) | Every flow matches the prototype |

Editor before calendar because every other screen opens it; getting it wrong
late would be expensive.

---

## 4. How I will drive the app myself

Per `BUILD-PREP.md`, documented ahead of the build.

**Rhythm:** a browser pass at the end of every phase from 3 onward, never
only at the end. The prototype rounds proved that a render is not a working
screen — three bugs got through static checks and were only caught by
clicking.

**Every pass, in this order:**

1. **Console first.** `read_console_messages` with `onlyErrors`. A bad import
   takes the whole app down and the page looks merely empty — this exact
   failure happened twice in the prototype.
2. **Drive the flow** with `javascript_tool`: real clicks on real selectors,
   asserting on resulting state, not on my own expectations. Report what the
   DOM says.
3. **Measure, do not eyeball.** Overflow against `documentElement.clientWidth`
   at **360px**; fit against the *parent* box, not a shrink-wrapped flex
   container; cascade winners computed where a rule is contested.
4. **Screenshot at 360 × 780**, in an iframe, with the real data.
5. **Compare against the prototype** — same screen, same state, side by side.

**Specific traps, carried forward:**

- Check **Home** after touching anything shared — a Day-only rule once
  stripped Home's margins.
- Check the **page does not widen** when anything scrolls horizontally;
  `min-width: auto` on flex children is the usual cause.
- Verify **what a selector actually matched**: a `grep -c` once matched
  `BACKLOG_COUNT` and I reported a failed edit as successful.
- After any `localStorage` change, **reload** and confirm it persisted.

**Definition of done for a view:** no console errors; every interactive
element does what the reference says; no horizontal overflow at 360; state
survives a reload; it looks like the prototype side by side.

---

## 5. Risks I am carrying

- **Recurrence is the hard part.** Rule expansion plus a sparse override map
  plus "this occurrence vs all" is where the real bugs live. It gets the most
  tests and is built before anything depends on it.
- **The prototype's clustering bug is inherited** unless fixed deliberately
  (§6 of the reference). It is in the phase-1 test list for that reason.
- **Import is unguarded by choice** (change-8). I will not quietly add a
  confirmation.
- **`proto/` stays.** Phase 9 originally said to delete it. I have not, and
  it is not my call to make: `BUILD-PREP.md` calls the prototype the bible
  for how the app should look, feel and work, and v1 has had exactly one
  review. Deleting the thing v1 is checked against, the same week it is
  first checked, is a trade with no upside — it costs nothing to keep and
  `/proto/` still runs. Say the word and it goes.
  The review build that was served at `/` is gone: `index.html` and the
  old root `app.js` are now v1.

---

## 6. Questions asked before the build

`BUILD-PREP.md` required these to be asked and documented before autonomous
work began. Asked 2026-12-13; answers below are the brief.

### 1. Backlog order — the prototype and SPEC disagreed

**Oldest first.** The prototype was right and `SPEC.md` §6.2 is amended by
**change-10**. The age column is the only thing on that screen arguing for
action, so the item that has been avoided longest sits at the top.

### 2. What a fresh install starts with

**One tag — `General`, grey** — plus the seeded quotation that change-2
already requires. Not the prototype's six placeholder tags. Logged as
**change-12**. `General` is an ordinary tag: deletable, renameable.

### 3. Best streak

**Derive it, show it nowhere.** `bestStreak` is computed and exported per
`SPEC.md` §3.6, but no screen surfaces it in v1 — where it goes is a later
build's decision. It must be derived now because a streak that has already
passed cannot be recovered later.

### 4. Updates

**Dropped as a feature.** `Check for updates` is removed from Settings; the
service worker activates a new version immediately, so bumping `CACHE` *is*
the update. The footer version number stays and is the only version UI. Logged
as **change-11**, which closes the question `SPEC.md` §11 left open.

### Nothing else is blocking

Everything else the build needs is settled in `SPEC.md`, the twelve change-log
entries, `PROTOTYPES.md` and the promoted stylesheets. Where those are silent
on something small — how a tag's task count treats completed occurrences, how
far back an overdue one-off keeps showing — I will decide it, implement it, and
note it here rather than stop.

---

## 7. What the browser pass found

The full §4 pass, at 360 × 780 against a seeded store. Flows driven with real
clicks: completion, the editor's every control, create, edit, scope, skip,
delete, move, all three calendar views, switching, swipe paging, tapping a
date, tapping empty grid, backlog, settings, tags, tag delete, quotations,
export and import.

**Five real defects, none of which the tests could have caught:**

1. **`addTag` took a built tag; `addQuote` took fields.** `main.js` called the
   first with `id: undefined`, so every tag the app created had no id, every
   one collided on that missing id in the view's lookup, and every task
   rendered whichever tag was added last. Visible immediately as six
   differently-coloured tags all reading "Admin". `addTag` now builds the tag.
2. **Editing a whole series showed "No date"** — true of the record, useless
   to the reader, since a series keeps its date on the rule. The chip is now
   the rule's start, and moving it moves the series.
3. **The clustering floor was two pixels short.** Derived from `day.css` as
   38px; measured in the browser it is 40. The constants are now measured
   values, labelled as such.
4. **Skipped occurrences were still on Home.** `SPEC.md` §4.1 says they are
   filtered out of it. They were not, so a skip left the row sitting there.
5. **Three things had no styling because the prototype never rendered them**:
   a skipped block on the day and week grids, an empty Today, and the
   in-app reduce-motion override, which set an attribute no stylesheet read.
   All three are now in the stylesheets, marked `ADDED IN v1` with the
   reasoning.

**Verified by measurement rather than by eye**, per §4: now-line 0px drift
from its true minute, block positions exact, a 30-minute spine exactly 23px
on a 46px hour, the week header band 0px drift under scroll, no horizontal
overflow at 360 on any screen, paging holding the time of day to the minute
across a date change.

**One trap worth recording**: the service worker served stale modules twice
during the pass, each time looking exactly like a fix that had not worked.
Unregister it and clear `caches` before judging any change in a browser.

## 8. Decisions taken under §6's last paragraph

Small things the spec was silent on, decided rather than asked:

| Decision | Why |
|---|---|
| Home shows **one quotation per day**, the same one all day | Random per render meant the quote changed every time you ticked something off, which reads as the app losing its place |
| "Include history" off strips **completion stamps only** | Moves, skips and per-occurrence edits are structure, not history; without them the exported series would not describe the same task |
| Overdue looks back **one year** | Far enough that nothing real is missed, bounded so the expansion is not unbounded |
| A tag's count is **tasks, not occurrences** | It is the number that matters when deleting the tag |
| Tag and quotation deletes **ask by becoming the question** | "Remove from 5 tasks?" in the button itself: a confirmation with no dialog, in keeping with the rest |
| An **untitled** task or tag simply does not save | There is nothing to warn about; Add has nothing to add |

---

## 9. Iterating after v1

**Every change from here follows the same process as the build.** Not because
the process is sacred, but because both halves of it caught things the other
half could not:

1. **Tests first, for anything with logic.** A failing test, then the code
   that passes it. The pure modules stay pure — no DOM, no `window`, no
   `Date.now()` — which is the whole reason they can be tested at all.
2. **Then drive it in Chrome**, at 360 × 780, per §4. Console first, real
   clicks, measure rather than eyeball, compare against the prototype.
3. **Bump the version** in `sw.js` and `js/version.js` together. That is the
   update mechanism (change-11); forgetting it makes the deploy invisible.

Neither step substitutes for the other. The build's five browser-pass defects
were all invisible to 186 passing tests, and the engine's correctness is
invisible to a browser.

### One trap, learned the hard way

**Drive with real clicks, not `element.click()`.** A synthetic `.click()`
ignores `pointer-events`, `visibility` and anything covering the element, so a
button that no user can press will pass a scripted test happily. That is
exactly how the v1 tag and quotation Save buttons shipped unusable. Either
dispatch a real click at coordinates, or assert on hit-testing
(`getComputedStyle(el).pointerEvents`, `elementFromPoint`) before trusting a
scripted pass.
