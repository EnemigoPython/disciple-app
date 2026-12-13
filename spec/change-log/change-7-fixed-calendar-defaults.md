# Change 7 — Week start, time format and default view are fixed, not settings

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Type** | Design change |
| **Priority** | Low |
| **Affects** | `SPEC.md` §3.1 (settings), §6.5 (Settings screen) |

## Change

Three settings are removed from the Settings screen and become fixed
defaults:

| Setting | Fixed at |
|---|---|
| `weekStart` | Monday |
| `timeFormat` | 24h |
| `defaultCalendarView` | Day |

Settings keeps Feedback (sound, reduce motion), Manage (tags, quotations)
and Data (export, import, check for updates) — seven rows across three
groups, down from ten across four.

## Rationale

This app has one user, and that user will not move any of them. A setting
nobody changes is not flexibility, it is a longer screen between you and the
two things you actually came for.

They stay in the data model and in the export, so nothing is lost: if a
preference ever turns out to be wanted, the value is already there and only
the row needs adding back.

## Note

`change-3` added sound to the settings object; the Feedback group is the
only part of the original Settings design that survives unchanged.
