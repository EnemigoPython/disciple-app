# Change 4 — Calendar scrolls vertically; a floating pill switches views

| | |
|---|---|
| **Date** | 2026-12-12 |
| **Type** | Design change |
| **Priority** | Medium |
| **Affects** | `SPEC.md` §1 (Decisions), §6.3 (Calendar), §7 (Interaction and gestures) |

## Problem

The original gesture table assigned three jobs to swiping:

- horizontal on the main surface — switch between Home / Calendar / Settings
- horizontal in the calendar — previous / next period
- **vertical in the calendar — zoom day → week → month**

The third conflicts directly with the calendar's need to scroll. A day does not
fit on a phone screen, so the hour grid must scroll vertically — leaving no
vertical axis for a zoom gesture. The first two also contend: inside the
calendar, horizontal is taken by paging, so tab-switching by swipe would have
worked everywhere except the screen people use most.

## Change

- **Vertical is scrolling.** The hour grid scrolls the full 00:00–24:00 range,
  opening scrolled to the current hour, with the all-day strip pinned.
- **Horizontal is paging.** Previous / next day, week, or month.
- **View switching becomes a floating `D | W | M` pill**, pinned above the
  bottom bar and clear of the safe-area inset, floating over the scrolling grid
  so it is reachable without scrolling back. It dims while a scroll or page
  animation is in flight. Switching preserves the anchor date.
- **Tab switching by swipe is dropped** — the bottom bar handles it.
- Month view does not scroll; its grid is sized to fit.

## Rationale

Each axis now has exactly one meaning, everywhere in the app. A gesture that
sometimes pages and sometimes zooms, depending on how far you have scrolled, is
worse than a button — and the pill costs one small piece of persistent chrome
in exchange for removing the ambiguity entirely.
