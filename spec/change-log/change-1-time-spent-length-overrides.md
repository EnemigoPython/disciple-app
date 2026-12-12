# Change 1 — Time spent must account for length overrides

| | |
|---|---|
| **Date** | 2026-12-12 |
| **Type** | Bug |
| **Priority** | Medium |
| **Affects** | `SPEC.md` §1 (Decisions), §3.6 (Derived data) |

## Problem

`SPEC.md` defined time spent as `lengthMin × completedCount`. That reads the
length off the task, so it uses the *series default* for every occurrence.

Single-instance edits can change `lengthMin` on one occurrence (§3.4). The two
definitions diverge the moment that happens: a 45-minute series containing one
25-minute deload week would report 45 minutes for that week. The number is
silently wrong, and wrong in a way nothing surfaces — no error, just an
inflated total that quietly compounds over months.

## Change

Time spent is the **sum of each completed occurrence's resolved length**,
taking any per-occurrence override into account.

- Occurrences with no length contribute nothing.
- A task with no length anywhere yields `null`, not `0` — "untimed" and "zero
  minutes recorded" are different facts and should not render identically.

Cost is unchanged in practice: the walk already visits every completed
occurrence to compute streaks, and the result is cached per §3.6.

## Rationale

Metadata that is quietly wrong is worse than metadata that is absent, because
nothing prompts you to distrust it.
