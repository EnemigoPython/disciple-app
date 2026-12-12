# Change 2 — Seed one quotation and require at least one

| | |
|---|---|
| **Date** | 2026-12-12 |
| **Type** | Design change |
| **Priority** | Low |
| **Affects** | `SPEC.md` §1 (Decisions), §3.5 (Quote), §6.1 (Home), §6.7 (Quotations) |

## Problem

Quotations were specified as user-supplied only, starting empty. That forced an
empty state onto the home screen — the first thing seen on first run — and an
extra conditional branch in Home's render for a case that exists only until the
user adds one quote.

## Change

- A fresh store is seeded with one quotation: *"The obstacle is the way."* —
  Marcus Aurelius.
- `quotes.length >= 1` becomes a **store invariant**. The delete control is
  disabled on the last remaining quotation, and a document arriving with none
  (an old export, a hand-edited file, a future migration) has the seed
  reinserted on load.

The user remains free to edit or delete the seeded quote — only to zero
quotations is disallowed.

## Rationale

Holding the invariant in the store rather than in the Settings screen is the
substance of this change. It means Home renders the quote block
unconditionally and no view needs an empty-state branch for it, which is one
less path to design, build, and forget to test.
