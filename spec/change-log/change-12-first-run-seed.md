# Change 12 — A fresh store is seeded with one tag, General

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Type** | Addition |
| **Priority** | Low |
| **Affects** | `SPEC.md` §3.3 (tags), §4 (first run) |

## Change

`SPEC.md` specifies the seeded quotation (§3.5, change-2) but says nothing
about tags, and the prototype showed six — Health, Work, Home, Study, Admin,
Social. Those were placeholder data for the tag manager, not a decision.

A fresh store is seeded with **exactly one** tag:

| | |
|---|---|
| `name` | `General` |
| `color` | `#8a8a8a` — the grey swatch from the ten-colour palette |
| `icon` | `star` — the prototype's own default for a new tag |

Unlike the quotation, it is **not protected**: it can be renamed, recoloured
or deleted like any other tag.

## Rationale

Tags are only useful once they mean something, and six invented categories
mean nothing until the tasks exist to sort. But an empty tag list makes the
first task editor show a field with nothing in it and no way to fix that
without leaving for Settings.

One neutral tag solves both: the first task can be saved with a tag, and
the first real category gets made by renaming it rather than by filling in
an empty screen.

Grey rather than a colour because `General` is the absence of a category, and
colouring it would imply it was a choice. It is the palette's own grey rather
than `--tag-default`, so opening the tag editor shows a swatch selected
instead of none.
