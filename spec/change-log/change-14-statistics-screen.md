# Change 14 — A Statistics screen, and the opens list behind it

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Type** | Addition |
| **Priority** | Medium |
| **Affects** | `SPEC.md` §2 (navigation), §3.1 (document), §6 (screens), §3.8 (migrations) |

## Change

A twelfth screen, **Statistics**, reached from a fifth tab in the bottom bar:

```
Home · Calendar · + · Stats · Settings
```

It holds exactly one figure — the **opened streak**, how many days in a row
the app has been opened — as a flame, a display-size serif number and a
label. Nothing else. No placeholder tiles for statistics that do not exist
yet.

The tab reads **Stats** rather than Statistics: at a fifth of 360px the
longer word has nowhere to go, and the screen it opens says Statistics at
the top.

### The data

`schemaVersion` goes to **2**, adding one field to the document:

```jsonc
"opens": ["2026-12-11", "2026-12-12", "2026-12-13"]
```

Local civil dates, oldest first, one per day the app was opened. Recorded on
launch and when the app is brought back after midnight; writing only when the
day is new, so it costs nothing on the second launch of a day.

`MIGRATIONS[1]` brings a version 1 document forward by adding the empty list.
It is the first real entry in that array, which until now had never run.

## Rationale

**A list, not a count.** A counter cannot answer "is the streak still
running", and a list can answer anything a later screen asks of it — days
opened this month, the longest run ever, the gaps. It costs about four
kilobytes a year.

**One figure.** A dashboard of empty cards is a promise; a screen with a
single true number on it is a statement. The screen can grow when there is a
second number worth showing.

**It breaks at period end**, like every other streak in the app: a run ending
yesterday still stands this morning. Opening the app is what records today,
so in practice today is always there — but a statistic that reads zero
between midnight and the first launch would be worse than no statistic.
