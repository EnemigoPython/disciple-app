# Change 8 — Export and import are separate, and bare

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Type** | Design change |
| **Priority** | Medium |
| **Affects** | `SPEC.md` §6.5 (Settings), §10 (Import and export) |

## Change

Two screens instead of one, reached from two Settings rows.

**Export** — an "Include history" toggle and a button carrying the filename.

**Import** — "Choose a file", then the file's name and "Replace everything".

Removed from both: the explanation of what the export file is, the note that
history can be excluded, the warning that importing replaces everything, the
summary of the file's contents, the summary of what is about to be lost, and
the note that a malformed file is refused.

## Rationale

They are two buttons doing two unrelated things — one writes a file, the
other destroys what is on the device — so they are two screens.

On the copy: this app has one user, who wrote the spec. Text explaining a
button that user pressed on purpose is read once and skipped every time
after, and a screen of warnings makes a rare action feel more dangerous
rather than more understood.

## Risk accepted

**Import now has no confirmation of any kind.** It is the only irreversible
action in the app: a mis-tap on "Replace everything" destroys every task and
every completion, with the most recent export file as the only recovery.

The two-step shape — choose, then replace — is retained, but as the *shape of
the task* rather than as a safety gate: you cannot import before picking
something. It happens to mean the destructive button is never the first thing
under your thumb.

This is recorded as a decision, not an oversight. The cheapest reversal, if
it is ever wanted, is a single confirm on that one button.
