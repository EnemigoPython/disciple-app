# Change 3 — Synthesised sound cues and haptics

| | |
|---|---|
| **Date** | 2026-12-12 |
| **Type** | Feature |
| **Priority** | Low |
| **Affects** | `SPEC.md` §1 (Decisions), §2.1 (File layout), §3.1 (Settings), §9 (new section) |
| **Note** | Not present in `PLAN.md`'s feature list — an addition, not a reinterpretation. |

## Change

Short sound cues on completion and related moments, plus matching haptics.
New module `js/audio.js`; new settings `sound` and `haptics`, both default on
and independently toggleable.

Sounds are **synthesised at runtime** with Web Audio oscillators and gain
envelopes. No audio files: nothing to precache, nothing to add to the service
worker's file list, a few hundred bytes of code for the whole set. This sits
squarely inside `PLAN.md`'s "no dependencies that can be created from scratch
fairly easily".

Cues, constraints, and the full set are specified in `SPEC.md` §9.

## Risks accepted

- **Sound in apps goes from pleasant to irritating quickly.** Mitigated by
  hard rules in the spec: nothing over 400 ms, peak gain ~0.15, cues never
  layer, and nothing fires on load, navigation, or render — only on genuine
  user action.
- **The web cannot detect a device's silent switch or ringer state.** A phone
  on silent will still play these through the media channel. There is no
  workaround; the settings toggle is the only mitigation, which is itself a
  reason to keep the defaults quiet and short.
- Haptics are Android Chrome only, feature-detected rather than assumed.

## Rationale

Completion is the one moment in a task app worth marking, and it is already a
user gesture — which conveniently satisfies the mobile browser requirement that
an `AudioContext` start from one.
