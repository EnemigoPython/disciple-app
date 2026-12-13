# Change 5 — No undo toast on completion

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Type** | Design change |
| **Priority** | Low |
| **Affects** | `SPEC.md` §7 (Interaction and gestures) |

## Problem

`SPEC.md` §7 says completion is "undoable through a brief toast rather than
a confirmation dialog". That was written before Home and the Day grid
existed, when it was not obvious what a completed task looked like
afterwards.

It turns out it stays on screen, with a filled checkbox, exactly where it
was. Undo is already one tap on that checkbox.

## Change

No toast. Completion is undone by tapping the task again, wherever it is.

## Rationale

A toast would be a second affordance for something that already has one, and
it would cover the bottom of the screen — including the task you just
completed — to tell you about an action you can see the result of.

The reason to keep a toast would be if completing something made it vanish.
It does not: a completed task stays in place, dimmed and struck through, and
that persistence is itself the undo.
