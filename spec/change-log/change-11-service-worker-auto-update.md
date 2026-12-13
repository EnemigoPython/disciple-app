# Change 11 — The service worker updates itself; the update row is removed

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Type** | Design change |
| **Priority** | Medium |
| **Affects** | `SPEC.md` §11 (service worker and deploy), §6.5 (Settings screen) |

## Change

`SPEC.md` §11 left the update strategy open and said it would be written up
when implemented. This is that entry.

1. **The new version activates immediately.** `install` calls `skipWaiting()`;
   `activate` calls `clients.claim()` and deletes every cache that is not the
   current `CACHE`. Bumping `CACHE` is the whole update mechanism.
2. **No in-app prompt.** Nothing announces an update and nothing asks
   permission.
3. **`Check for updates` is removed from Settings.** The Data group is Export
   and Import — six rows across three groups, down from seven.
4. **The version number stays** in the Settings footer, where it already is
   (round 9). It is the only place a version is visible.

## Rationale

The app has one developer and one user, and they are the same person. "Check
for updates" would be a button that reports a fact that person already knows,
and an "update ready" prompt would interrupt them to ask permission for their
own deploy.

Pushing to `main` with a bumped `CACHE` should simply mean the next launch is
the new version. `skipWaiting` plus `clients.claim` is what makes the *next*
launch enough rather than the second one.

## Risk accepted

`skipWaiting` can swap the worker under an open tab, so a long-lived session
could end up running new code against an old page. In this app that window is
a single user who just deployed, and the state that matters is in
localStorage rather than in memory. Not worth a prompt.

Forgetting to bump `CACHE` means the deploy is invisible. That replaces the
old failure mode (the deploy arrives one launch late) with one that is
noticeable.
