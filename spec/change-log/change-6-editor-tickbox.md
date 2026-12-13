# Change 6 — The editor has a tickbox, and completion is never scoped

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Type** | Bug |
| **Priority** | Medium |
| **Affects** | `SPEC.md` §6.4 (Task editor) |

## Problem

`SPEC.md` §6.4 lists the editor's fields and never mentions completion. The
editor was built to match and had no tickbox — so a task opened from Home
could have its title, time, length, tags, recurrence and notes all changed,
but could not be ticked off from the one screen dedicated to it.

## Change

A tickbox sits inline with the title.

It **ignores the This occurrence / All occurrences switch** and always means
this occurrence. Ticking on its own never raises the scope prompt, and
`done` is excluded from the prompt's summary of what changed.

## Rationale

There is no such thing as completing a whole series — "I did this every
Monday for the next year" is not a statement anyone makes. Offering the
choice would be offering a meaningless one.

That is also why the box belongs beside the title rather than among the
fields: everything below is a property of the task, and completion is a fact
about today.
