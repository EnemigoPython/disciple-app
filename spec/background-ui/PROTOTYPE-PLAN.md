# The view — how we would prototype it

The same process as the original nine rounds, because it worked: build the
look **separately from the app**, five variants at a time, review on the
phone at 360 × 780, write down what won and why, carry it forward. Then lift
the settled thing in, as `proto/shared` was lifted into `css/`.

See `spec/PROTOTYPES.md` §5 for how that was run, and `spec/BUILD.md` §9 for
the rules on changing the app afterwards.

---

## The one tool to build first

**A time scrubber.**

Before any art, the lab needs a slider from `00:00` to `23:59` and a date
picker, driving the scene. Without it we are waiting for dusk to find out
whether dusk looks good, and a seasonal feature cannot be reviewed at all
inside one week.

It also doubles as the demo: dragging a day past in two seconds
is how you find out whether the whole idea is charming.

Everything else depends on this existing. It is an afternoon's work and it
pays for itself immediately.

### And a worst case switch

One control beside the scrubber: **jump to the hardest combination** —
brightest sky, densest screen, smallest text. Readability is decided by the
worst moment, not the average one, and the worst moment is easy to never
look at. One button makes it the default thing to check.

---

## Where it lives

A new `proto-view/` alongside `proto/`, not inside the app. Same shape as
the old harness: an index page, a variant switcher, shared files that
accumulate the settled decisions.

```
proto-view/
  index.html        the lab: variant switcher, time scrubber, date picker
  scene/            the art, by layer and season
  variants/         a.css, b.css … one per direction under test
  shared/           promoted decisions, as they settle
```

The app is not touched until a round is locked. The old process's single
best property was that a prototype could be abandoned without a revert.

---

## The rounds

### Round 1 — Does it look good at all? *(static, one moment in time)*

Five takes on the same scene at the same hour — late afternoon, matching the
source photo, since that is the moment we have a reference for.

Variants span the real question, which is **how stylised** — and the brief
is explicit that the scene must be *recognisable, not faithful* (§1a), so
every one of these is allowed to depart from the photograph:

1. Faithful — the photo, pixelated. Recognisably that park
2. Simplified — fewer, bigger shapes; the same view read quickly
3. Storybook — warm, saturated, outlined, unmistakably *cute*
4. Minimal — the view as three or four bands of colour, almost abstract
5. Silhouette — dark shapes against a bright sky, the `TECHNIQUES.md` (d)
   approach taken to its conclusion

Each variant also has to answer **where the horizon goes**. With the whole
frame given over to the view, the band proportions are a design decision
rather than a crop, and they decide whether there is calm ground under the
greeting. Test at least a high horizon (lots of sky), a central one, and a
low one.

**Done when:** one is obviously nicer than the rest at 360 × 780 on the
phone. Nothing moves, nothing changes with time, no UI over it yet.

This round is almost entirely about art direction, and it is the round most
likely to kill or confirm the idea. Worth doing before anything technical is
decided.

### Round 2 — Does it survive the UI on top of it? *(the one that decides it)*

The winner from round 1, with **the real Home screen over it**, and then the
real Day grid.

`BRIEF.md` §5 lists twelve tactics, now split into scene-side and UI-side —
the second group only became available once the UI's ergonomics were given
equal weight to the view's fidelity (§1a). They do not all fit in one round
of five, so run it as two passes:

**2a, scene-side.** Compose around the UI · paint the quiet zone into the
art · graded scrim · flattened internal contrast · blur by distance.

**2b, UI-side.** A container for the greeting · a soft text shadow · lifted
secondary greys · more opaque cards · and a control: no change at all.

Run 2b even if 2a succeeds. Knowing which UI concessions are *unnecessary*
is worth as much as knowing which are needed, and the minimalist masthead is
not a thing to give up without finding out.

Two things to hold on to while running it:

- **The at-rest screen is not the only case.** The background is fixed and
  content scrolls over it, so test scrolled as well as at rest (§5).
- **Judge the worst moment**, not a representative one. That is what the
  worst-case switch is for.

The hardest target is the **greeting and the quotation**: unlike everything
else they are bare text on the ground with no frosted card to sit in, and
they are the first thing seen on opening the app.

**Done when:** the quotation attribution — `--faint`, the smallest, dimmest
text in the app, and not in a card — is comfortably readable over the
brightest part of the sky. Measured, not eyeballed: compute the contrast ratio against the actual
rendered pixels behind it, the way the clustering fix was measured rather
than judged.

If nothing passes this round, the feature is Home-only, or it is off.

### Round 2c — How much, on which screen?

Only worth running once 2a and 2b have settled what full strength looks
like. The subject is `BRIEF.md` §2a: the intensity scale, and the motif
that holds it together.

Variants are not five treatments of one screen but **five assignments across
the app** — everything at full; full on Home and gradient everywhere else;
a three-step ramp; horizon-line-only throughout; and a control with no
variation at all.

Then the part that actually decides it: **press the tabs.** Home to
Calendar, Calendar to Settings, back to Home, quickly and repeatedly. The
levels can each be lovely and the movement between them still feel like a
fault.

**Done when:** the app reads as one place at every level, and moving between
two screens does not look like something failed to load. If a crossfade is
needed, that is a finding, not a fix.

### Round 3 — Does the day feel right?

Now the state machine. Real solar times, palettes per phase, interpolation
between them.

Variants: number of phases (4 / 6 / 10 / continuous), and whether the
transition is stepped or interpolated.

**Done when:** scrubbing a full day looks like a day rather than a slideshow
of themes, and 16:42 in December is dark while 16:42 in June is not.

Readability does not stop being a question here. A palette that reads
beautifully at dusk can be the one that breaks the attribution at noon, so
every phase gets checked against the text, not just the pretty ones.

### Round 4 — Seasons

The treeline and field, four or six ways. Much more drawing than code.

**Done when:** scrubbing a year reads as a year, and no transition between
two adjacent seasons is jarring.

### Round 5 — Movement

Clouds, then one or two of the smaller ideas from `BRIEF.md` §4. Deliberately
last, because motion is the easiest thing to overdo and the hardest to judge
next to a still.

Round 7 of the original build is the precedent: the winning animation was
the *most restrained* one, and the lesson was to juice everything up first
so the right level is obvious by comparison. Worth repeating here — build a
version with far too much drifting and twinkling, then dial back.

**Done when:** you stop noticing it, and miss it when it is off.

### Round 6 — The lift

Promote into `css/` and `js/` the way `proto/shared` was promoted: files
move across whole, comments intact, with a change-log entry for every
deviation from `SPEC.md`. New version, new precache list, browser pass at
360 × 780, tests for the solar module.

---

## What gets written down

A `DECISIONS.md` in this directory, in the shape of `spec/PROTOTYPES.md`:
what each round tried, what won, what lost, and the reasoning. The value of
that file during the first build was not the decisions — it was being able
to answer "why isn't it X?" six weeks later without re-litigating it.

---

## Honest risks

- **The art is the whole feature.** No amount of good engineering saves a
  scene that is not charming. Round 1 is the one that matters, and it is the
  round that is hardest to iterate on with an agent — I can convert, compose
  and recolour, but "cute" is a judgement call that will need several passes
  and your eye.
- **Scope creep is almost guaranteed.** Weather, a second scene, the view
  changing as the streak grows, a cat wandering across the field. All good
  ideas and all of them are a different project. The brief should stay
  "the view, by time and season" until that ships.
- **It may make the app worse at its job.** The app is for looking at a list
  and ticking something off. A background you want to look at is in tension
  with that. Round 2 is where this shows up — and the answer is no longer
  all-or-nothing: the view can be full on Home and a bare gradient on the
  calendar, carried across by the hour's palette (`BRIEF.md` §2a). The risk
  that remains is that differing screens read as *broken* rather than as
  *composed*, which is why the transition between them is worth a round of
  its own.
- **Performance on a real phone** is unknown until measured, especially a 9×
  upscale on a high-DPI screen.
