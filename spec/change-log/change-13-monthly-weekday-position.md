# Change 13 — `rule.byWeekdayPos`, for "the third Wednesday"

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Type** | Addition |
| **Priority** | Medium |
| **Affects** | `SPEC.md` §3.3 (task schema), §4.1 (expansion), §4.2 (edge cases) |

## Change

The round-6 editor gives monthly two modes, derived from the start date:

```
On the 16th            On the third Wednesday
```

The rule schema in `SPEC.md` §3.3 can only express the first. One new field
closes that:

```jsonc
"byWeekdayPos": null    // monthly: 1..5 = first..fifth, -1 = last
```

It is read **only** when `freq === "monthly"` and `byWeekdayPos` is not null,
in which case `byWeekday` holds exactly one weekday and `byMonthDay` is
ignored. The two monthly modes are therefore mutually exclusive in the data as
well as in the UI:

| Mode | Fields |
|---|---|
| By date | `byMonthDay: 16`, `byWeekdayPos: null` |
| By weekday position | `byWeekday: [3]`, `byWeekdayPos: 3` |

Both values are derived from the start date when the mode is chosen, so the
editor never asks for them separately — picking a date is picking both.

## Edge case

A fifth weekday does not exist in every month. Following §4.2, the rule
**skips** that month rather than falling back to the fourth — the same
convention as monthly on the 31st. `-1` always means the real last one, so
"the last Monday" is the way to say "near the end of every month".

## Rationale

"The 16th" and "the third Wednesday" are different rules, and a rent payment
and a team meeting want different ones. Without the field the editor's second
button would have to lie — either silently writing a by-date rule, or offering
a mode that does not survive a reload.

A single integer is the smallest thing that expresses it. The alternative,
iCal's general `BYSETPOS` over a weekday list, buys combinations
("the first and third Wednesday") the editor has no controls for.
