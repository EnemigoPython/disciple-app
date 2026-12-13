<p align="center">
  <img src="icons/icon-512-v2.png" alt="Disciple" width="104" height="104">
</p>

<h1 align="center">Disciple</h1>

<p align="center">
  A todo app crossed with a planner. Dark, quiet, and entirely yours —<br>
  no accounts, no network, no analytics. The data never leaves the device.
</p>

---

## What it is

A personal planner built around one idea: **a streak should be honest.** It
counts consecutive occurrences rather than days, so a Mon/Wed/Fri habit at
six has hit two full weeks. It breaks at the end of a period rather than at
the due moment, so an untouched task this morning does not wipe out
yesterday's run. And skipping is neutral — it neither breaks a streak nor
extends one, which makes "not today" an honest thing to say rather than a
cheat or a failure.

It is a progressive web app: one page, no build step, no runtime
dependencies, installable to a home screen and fully usable with the plane
in flight mode.

## Features

**Home** — a greeting, a quotation for the day, anything overdue, then
today. Overdue holds incomplete one-offs only; a missed recurring occurrence
is simply missed and never piles up.

**Calendar** — day, week and month over one shared anchor date. Swipe to
page; a floating pill switches view. On the day grid a **spine** carries the
task's true duration while the content box is sized by its content, so a
fifteen-minute task stays readable without lying about its length.

**Tasks** — title, notes, location, tags, length and repeat. Repeat covers
daily, weekly, monthly and yearly with intervals, and monthly does both "the
16th" and "the third Wednesday". Calendar edge cases follow the iCal
convention of **skipping** rather than clamping: monthly on the 31st produces
nothing in February, rather than quietly firing on a date you never asked
for.

**Occurrences** — any single occurrence can be moved, skipped, completed or
edited without touching the series. Each is recorded against its *original*
date, so moving the same one twice still resolves.

**Streaks** — per task, opt-in, on by default for daily ones.

**Backlog** — undated tasks, oldest first, because the age of a thing is the
only argument on that screen for doing something about it.

**Statistics** — how many days in a row the app has been opened.

**Tags** — ten colours, forty glyphs. **Quotations** — user-managed, with at
least one always present. **Export / import** — the whole document as JSON,
with completion history optional on the way out.

## How to use it

**On the web:** <https://enemigopython.github.io/disciple-app/>

**On a phone** (this is the intended way — it was designed at 360 × 780):

1. Open that URL in Chrome on Android, or Safari on iOS.
2. Chrome: menu → **Add to Home screen**. Safari: share → **Add to Home
   Screen**.
3. Launch it from the home screen. It runs full-screen with no browser
   chrome, and works offline from then on.

Updates arrive on their own: the service worker takes over as soon as a new
version is deployed, so the next launch is the new app.

## How it was made

Four steps, in order, each finished before the next began.

1. **Discussion.** What it is for and what it is not.
2. **A written specification** — `spec/SPEC.md`: architecture, screens, data
   schema. Every later deviation from it is recorded in
   `spec/change-log/`, with the reasoning, rather than being quietly made.
3. **Visual prototypes** — nine rounds, one screen at a time, five variants
   per round, reviewed on a phone and narrowed to one. `spec/PROTOTYPES.md`
   is the decision log: what won, what lost, and why. The day view's spine,
   the editor's analogue clock and the 90ms delay before a streak reacts to
   a tick all come from those rounds.
4. **The build**, test-first. The engine — dates, recurrence, streaks, the
   store, the day-grid layout — is pure: no DOM, no `window`, no
   `Date.now()`. Every function that needs the time takes it as an argument,
   so the whole of it runs under `node --test` with no browser and no
   dependencies. Then every screen was driven in a real browser at the
   target size, because a passing test says nothing about whether a screen
   is right.

`spec/BUILD.md` records the plan, what the browser pass found that the tests
could not, and the rules for changing it since.

## Running it locally

No install step; there is nothing to install.

```sh
npm test     # the engine: dates, recurrence, streaks, store, layout
npm run serve # http://localhost:4173
```

Node 18 or newer, for the built-in test runner.

## Layout

```
index.html  manifest.json  sw.js  icons/
css/     one stylesheet per area, lifted from the settled prototypes
js/      format · model · recurrence · streaks · layout · store · select
         components · views/
test/    *.test.js, run by node --test
spec/    the specification, the prototype decisions, the change log,
         and EDITING-DATA.md: how to edit an export and import it back
design/  logo exploration
proto/   the visual prototypes, kept as the reference for how it should look
```

## Deploying

Push to `main`; GitHub Pages serves the branch root. Bump `VERSION` in
`sw.js` and `js/version.js` together — they must agree, and a test fails if
they do not. That bump is the whole update mechanism.
