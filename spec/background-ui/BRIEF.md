# The view — feature brief

A stylised, pixelated rendering of the view from the balcony, behind the
app, changing with the time of day and the season. Cute, pretty,
heartwarming. No screen or feature changes; this is entirely about what the
app sits on.

**Status: brainstorming.** Nothing here is decided and nothing is built.

> **Corrected.** The first draft of this document was written against
> `test-example.jpeg` and assumed the final scene would keep that photo's
> shape: a window seen from inside a dim room, with a sill, a monitor and a
> desk filling the bottom 40%. It built the whole case on that dark lower
> half. **That is wrong.** The real scene will be shot from the balcony,
> pointing the same way, with **the park filling the entire frame** — no
> frame, no sill, no interior. §1 and §5 are rewritten; the consequence is
> material and is set out below.

---

## 1. The framing

There is no window in the picture. You are on the balcony, and the view is
all there is. The app floats on it.

That is a better feeling — the view unobstructed, nothing between you and it
— and a harder problem, because it takes away the thing the first draft was
leaning on.

### What it costs

The earlier reading ("the app is the room, the window is what changes") made
the legibility problem mostly go away: text sat over a dark interior, and the
bright part of the picture was a band near the top that nothing competed
with. **None of that holds now.** Every word in the app sits over the view.

So, plainly: **legibility is no longer a detail to handle in passing. It is
the central risk of the feature**, and §5 is the section that decides whether
this ships.

### What replaces it

One thing, and it is real: **we are drawing this scene, not cropping a
photograph.** The composition is ours.

That means the view can be composed *around the UI* rather than the UI being
fitted to whatever the camera happened to frame:

- The horizon can go where it helps, not where it fell.
- The **treeline is the high-frequency band** — the busiest, most detailed,
  worst-to-read-over part of the picture. It can be placed deliberately in
  the gap between the quotation and the first task row.
- The **sky and the field are the two calm expanses.** They are where text
  can live. Both can be made larger, flatter and quieter than life.
- Foreground at the very bottom can be darkened and simplified to give the
  bottom bar something to sit on.

This is weaker than a guaranteed dark half. It is also only available because
the art is stylised and hand-drawn, and it is probably enough.

### What it gains

- **More sky.** The band that changes most with the hour now gets far more
  of the frame. The feature's whole effect is stronger.
- **No fixed anchor.** Nothing has to stay pinned to a window frame, so
  parallax and layer movement are freer.
- **It is more personal.** A view with no window in it is just *your view*.

---

## 1a. The licence

Two things, stated plainly because they govern everything after them.

**Recognisable, not faithful.** The scene has to read as *that park, from
that balcony* — the shape of the treeline, the path, the towers on the
horizon. It does not have to be a frame-by-frame reconstruction of the
photograph. Where the photo and the picture disagree, the picture wins.

**The UI's ergonomics carry equal weight to the view's fidelity.** Not
lesser weight, to be traded away when it is inconvenient. If a tree has to
move fifteen pixels left so a date is readable, the tree moves.

That second one is a bigger unlock than it looks, because it cuts both ways:

- **The scene can bend for the UI.** Flatten a band, move the horizon, mute
  a colour, paint a calmer patch exactly where text lands.
- **The UI can bend for the scene.** This is new. The hardest spot in the
  app — the greeting and quotation, bare text with no card under them (§5) —
  has an obvious fix if the UI is allowed to change: give them a container.
  The reason not to is the minimalist language the app settled into over
  nine rounds, and that is a real reason. But it is now a *choice* rather
  than a constraint, and it should be one of the variants rather than
  assumed away.

What this does **not** licence is redesigning screens. Layout, flow and
behaviour are settled. This is about what sits behind them and how the two
are made to live together.

---

## 2. What the scene is made of

Provisional — the real proportions come from the new photograph. Noting
that, since the scene is drawn rather than cropped, **the proportions are a
design decision we control**, not something the photo dictates. Round 1
should test two or three horizon placements against the real UI.

| Band | Changes with | Notes |
|---|---|---|
| **Sky** | Time, heavily | The largest calm expanse. Does nearly all the emotional work, and is the best ground for text |
| **City** | Time | Distant towers on the horizon. Windows light up at dusk. A thin, detailed band |
| **Treeline** | Season, heavily | Green / turning / bare / blossom. **The high-frequency band — the one to keep out from under text** |
| **Field** | Season, time | The second calm expanse. Grass colour, the path, long shadows at a low sun, snow |
| **Foreground** | Season | Nearest ground. Can be darkened and simplified to carry the bottom bar |

The app is 360 × 780 — taller than a phone photo's 9:16 — so the scene needs
stretching somewhere. **More sky at the top and more foreground at the
bottom**: the first is the part that changes most, the second is the part
that has to be quietest.

### Against the app's own layout

| Screen element | Wants to sit over | Why |
|---|---|---|
| Greeting, quotation | Sky | Large, flat, and the greeting is display-size serif that can carry it |
| Task rows | Field | The other calm expanse, and the rows are frosted cards anyway |
| Bottom bar | Foreground | Already a blurred band at 86% opacity; it will cope with almost anything |
| Treeline, city | *Between* content | The detailed bands belong in the gaps |

That last row is the composition brief in one line.

---

## 2a. Intensity, by screen

**Open idea, not a decision.** The scene does not have to be the same
everywhere. A screen could take the full view, or a simplified version of
it, or almost none — provided something carries the theme across all of
them, so it reads as one app rather than as a background that broke.

This is a better shape than the all-or-nothing it replaces. The earlier
draft treated "it does not work on the calendar" as a failure that would
force the feature back to Home-only; as a **scale**, it is just a design
decision per screen.

### What the constant motif should be

The honest answer is **the palette**. Every screen is lit by the same hour:
the same dusk orange, the same flat December grey. A calendar whose only
background is the current sky gradient is unmistakably the same world as a
Home screen with the full park on it — simpler, not different.

That has a property nothing else does: it is **free**. The palette already
has to exist and already has to be computed for the hour; using it at every
intensity costs nothing and cannot drift out of step.

Candidates for carrying alongside it, in rough order of strength:

| Motif | Carries the theme? | Cost |
|---|---|---|
| **The hour's palette** | Strongly. Same light everywhere | None — it already exists |
| **The horizon line**, at one constant height | Strongly. One line says "the view" | Trivial |
| **Pixel texture** — a dithered rather than smooth gradient | Quietly, and says "pixel art" with no scene at all | Low |
| **A silhouette band**, small, at one edge | Clearly, but it is still a picture | Medium |
| **Season particles** only — snow, leaves | Seasonal but not hourly | Medium, and it is motion over dense screens |

### A possible scale

| Level | What is drawn | Might suit |
|---|---|---|
| **3 — full** | Sky, city, treeline, field, foreground | Home, Statistics |
| **2 — horizon** | Sky gradient, horizon line, silhouette | Backlog, Settings, Quotations |
| **1 — light only** | The hour's sky gradient, dithered | Calendar, Tag editor |
| **0 — ground** | Today's flat background | The task editor, maybe |

The app already has the mechanism: `--cloud-strength` is a single knob that
scales the whole current background, and screens already differ structurally
(the Day grid turns off the outlet padding). This would be the same idea,
one level further.

### The question it raises

**What happens between screens?** Home at level 3 to Calendar at level 1 is
a visible change on every tab press. Does it crossfade, cut, or settle? Done
well it reads as turning away from the view to look at your desk. Done badly
it reads as the app losing its background.

That transition is the part to prototype, more than the levels themselves.

---

## 3. What drives it

Everything computable on the device. The app has never made a network
request and should not start.

### Time of day

Not clock buckets. **Real solar position**, from a latitude and longitude.
The difference matters: sunset at 16:00 in December and 21:30 in June is the
thing that makes it feel true rather than themed. A December evening *should*
be dark at teatime — that is what the view actually looks like.

Sunrise/sunset from lat/long is forty lines of arithmetic (NOAA / Meeus), no
dependency, pure, and exactly the kind of module this codebase already tests
with `node --test`.

Phases, interpolated rather than switched:

```
night · astronomical dawn · sunrise · morning · midday
      · afternoon · golden hour · sunset · dusk · night
```

The sun and moon can take real positions in the sky rather than decorative
ones — and with the frame now mostly sky, there is room for them to matter.

### Season

From the date, for the trees and the field. Worth noting the seasons we care
about are **visual**, not astronomical: bare trees last well past the spring
equinox. Probably hand-tuned transition dates rather than a formula.

Four scenes, or six? Bare-winter, early-spring blossom, full-green summer,
turning-autumn, late-autumn-bare, and snow as a special case.

### Weather

**Out of scope.** It needs the network, and the app's whole proposition is
that nothing leaves the device. Rain as a *seasonal* flourish — falling in
the scene, not beading on a pane, since there is no longer a pane — is a
different thing and is in scope.

---

## 4. Animation

Subtle, slow, and never the point. Candidates, roughly in order of
value-per-effort:

- **Clouds drifting.** Minutes to cross. The single most alive-making thing,
  and now that the sky is most of the frame, the most valuable.
- **Tower windows lighting up** through dusk, a few at a time.
- **Stars**, faint, with the slowest possible twinkle.
- **Falling leaves** in autumn, **snow** in winter, **rain** across the
  scene. A handful of particles, not a blizzard.
- **Sun and moon** crossing by real position.
- **A bird**, rarely. Once every few minutes, crossing in eight seconds. The
  kind of thing you notice on the fourth day and smile at.

All of it on `transform` and `opacity` only, paused when the document is
hidden, and off under `prefers-reduced-motion` **and** the existing Settings
toggle — both already wired up.

A caution that matters more now than it did: motion directly under text is
much worse than motion beside it. If the clouds drift behind the greeting,
that is movement under the one piece of text that cannot be missed.

---

## 5. The problem that decides the feature

**Text over a picture, everywhere, with no dark half to retreat to.**

What is in our favour:

- Cards are `color-mix(--surface 84%, transparent)` over
  `backdrop-filter: blur(14px) saturate(1.1)`. A dark frosted panel over a
  bright image is a known-good pattern — it is what every music player over
  album art does.
- The bottom bar is already a blurred 86% band.
- We compose the scene around the UI (§1).
- The background already moves with `--scroll`, which is published and
  working — parallax is nearly free.

What is not:

- `--dim` (#a9a39c) and `--faint` (#746e68) are secondary greys carrying the
  quotation attribution, the dates and the task metadata. Over a bright sky
  they will fail. They are the acceptance test.
- **The greeting and quotation are not in cards.** They are bare text on the
  ground — the one place the frosted-panel defence does not apply, and the
  first thing you see. This is the single hardest spot in the app.
- The **calendar grids** are edge-to-edge rules and dense blocks. A detailed
  scene behind a week grid may simply be noise.
- Pixel art is *high frequency by nature*. Hard edges everywhere is the
  opposite of what belongs behind text.

### A limitation worth knowing before round 2

The background is `position: fixed`; content scrolls over it. So "put the
treeline in the gap between the quotation and the first task row" **holds
only at rest.** Scroll down and the task rows pass over the treeline anyway.

That does not kill the tactic — the at-rest view is what you see when you
open the app, and it is the moment that matters most — but it bounds it:

- **Composing around the UI** reliably helps the at-rest screen and the
  permanently-fixed bottom bar.
- **Everything else has to be tolerable under anything**, because scrolling
  will eventually put every kind of content over every band.

Home is short enough that the at-rest composition may cover most of it. The
calendar is not.

### Scene-side tactics

1. **Compose around the UI** — keep the treeline out from under the text.
   Cheapest, most likely to work, bounded as above.
2. **Paint the quiet zone into the art.** Not a scrim on top: a bank of
   cloud behind the greeting, a shadowed patch of field under the task list,
   authored as part of the picture. A scrim that is *drawn* can be beautiful;
   a scrim that is *applied* is a grey rectangle.
3. A **scrim**, strength driven by the same state machine — heavier at
   midday than at midnight.
4. A **contrast floor**: choose palettes so no sky colour exceeds a measured
   luminance, and verify rather than eyeball.
5. **Flatten internal contrast rather than dropping opacity.** A scene can
   stay colourful and full-strength while its *internal* range is squeezed.
   Keeps the mood; kills the fight with the text.
6. **Blur by distance** — far bands softly blurred, near bands sharp. Depth
   and legibility at once, and it attacks the high-frequency problem
   directly.
7. **Dim on scroll.** `--scroll` is already published. The scene is at full
   strength when you open the app and settles back as you start reading:
   glance and it is pretty, read and it is calm.
8. **Scene opacity as a setting** — one knob, like `--cloud-strength` today.

### UI-side tactics

Now in scope under §1a. Each costs something from the design language, which
is exactly what the variants are for.

9. **A container for the greeting and quotation.** Solves the hardest spot
   outright. Costs the most: that open, uncontained masthead is the first
   thing the app says about itself.
10. **A text shadow on bare text only** — a soft dark halo at low alpha, the
    way every map labels places over imagery. Nearly invisible done well,
    cheap-looking done badly.
11. **Lift the secondary greys while the scene is on.** `--faint` carries the
    attribution and the metadata and is the first thing to fail; it could
    move towards `--dim` when a bright scene is behind it. A token swap, not
    a redesign.
12. **More opaque cards.** 84% surface to 90% is a small change that buys a
    lot, at the cost of seeing less of the view through them.

If none of this carries the greeting over a midday sky, the fallbacks are
the scene staying muted at all times, or dropping screens down the intensity
scale (§2a) until they are comfortable — which is a design decision rather
than a defeat. Only if the full scene fails on *Home* is the feature itself
in question.

---

## 6. The fork worth deciding first

**Does the UI itself change with the time of day, or only the scene?**

| | Scene only | Whole UI |
|---|---|---|
| Work | Additive. New layer, new state module, no screen touched | Every screen re-reviewed in a light theme; nine rounds revisited |
| Risk | Low. Can ship behind a toggle | High. Light-mode contrast, every card, every icon |
| Contrast | Dark frosted panels over a bright scene — the reliable pattern | Light UI over a bright midday scene is the *hard* case, not the easy one |
| Feel | The view, with the app floating on it | An app that follows the day |

**Still scene-only**, and losing the dark interior strengthens the argument
rather than weakening it: with the whole frame now potentially bright, a dark
UI is the one that can be made to work. Light-on-light is where legibility
goes to die.

A cheap nod to the other option: warm the **accent** with the hour — teal at
midday, something warmer at golden hour. That may give most of the feeling
for almost none of the cost.

---

## 7. Open questions

1. **Scene-only, or the whole UI?** §6. Everything else depends on it.
2. **How much sky?** Now a real design decision rather than a crop. More sky
   means more time-of-day effect and more calm ground for the greeting; more
   field means more season. Round 1 should test it.
3. **Who draws it?** The conversion from photo to pixel art gets you 70% and
   a mush; the last 30% is hand work and decides whether it is charming or
   cheap. Options: I iterate on it, you draw it in Pixelorama, or we trade
   passes. See `TECHNIQUES.md` §1.
4. **Where does lat/long come from?** Hardcoded for one user is honest and
   simplest. A Settings field is more work and more screen.
5. **Asset budget?** The whole app is ~130KB today and every file is
   precached for offline. A scene that doubles it is probably fine; one that
   is 3MB is not.
6. **What intensity on which screen,** and what carries the theme between
   them? §2a. The calendar is the doubtful one, and the transition between
   levels is the part most likely to feel wrong.
7. **Does it need a way back?** A Settings toggle to return to the plain
   ground. Probably yes, if only to compare them.
8. **Is 1.0.3 the right vehicle,** or does this want its own branch? It is
   big enough to want a branch.
