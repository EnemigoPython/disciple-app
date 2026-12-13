# Change 10 — The backlog is ordered oldest first

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Type** | Design change |
| **Priority** | Medium |
| **Affects** | `SPEC.md` §6.2 (Backlog) |

## Change

`SPEC.md` §6.2 says "Undated tasks, **newest first**". v1 orders them
**oldest first**, by `createdAt` ascending — the item that has sat longest is
the first thing on the screen.

This is what the round-8 prototype actually showed, and what was reviewed:
ages ran `3 weeks` at the top down to `yesterday` at the bottom.

## Rationale

Every backlog row carries its age, and the age is the only thing on that
screen arguing for doing something. Newest-first puts the freshest capture —
the one still in your head, that needs no reminding — at the top, and buries
the three-week-old dentist appointment at the bottom where the screen stops
being read.

The backlog is not a feed. It is a list of things that have been avoided, and
it should be ordered by how long they have been avoided for.

## Note

`createdAt` is already in the schema (§3.2), so this is an ordering change
only — no new field.
