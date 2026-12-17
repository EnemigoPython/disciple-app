# The window — feature brief

A stylised, pixelated rendering of the view out of the window, behind the
app, changing with the time of day and the season. Cute, pretty,
heartwarming. No screen or feature changes; this is entirely about what the
app sits on.

**Status: brainstorming.** Nothing here is decided and nothing is built.

---

## 1. The framing, and why it matters

`test-example.jpeg` is not just a reference for the scene. It contains the
design solution.

It is **taken from inside a dim room, looking out at a bright day.** The top
half is sky, trees, a park and the city; the bottom 40% is a windowsill, a
dark monitor and a desk. Almost the whole lower half of the frame is already
dark, quiet, and uncluttered.

That gives us a reading of the whole feature that costs almost nothing:

> **The app is the room. The window is what changes.**

Under that reading:

- Every existing design decision survives untouched — the dark ground, the
  frosted cards, the serif figures, nine rounds of reviewed prototypes.
- The legibility problem largely dissolves: content sits over the dark
  interior, not over a bright sky.
- The feature is **additive**, not an overhaul. It can be built behind a
  setting and turned off.
- And it is the warmer idea anyway. A lit room competing with a lit window
  is a photograph; a dark room with a bright window in it is a *place to
  be*.

The alternative reading — the whole UI brightens at midday and darkens at
night — is a far bigger piece of work. See §6; it is the one fork worth
deciding before anything else.

---

## 2. What the scene is made of

The photograph is already banded, which is lucky: bands are the easiest
thing to render, to parallax, and to lay a UI over. Approximate proportions
of the 899 × 1599 source:

| Band | Of the frame | Changes with | Notes |
|---|---|---|---|
| **Sky** | 0 – 27% | Time, heavily | Clouds. Does nearly all the emotional work |
| **City** | ~27% | Time | Distant towers on the horizon. Windows light up at dusk |
| **Treeline** | 27 – 39% | Season, heavily | Green / turning / bare / blossom. Some evergreen stays |
| **Field** | 39 – 56% | Season, time | Grass colour; long shadows at a low sun; snow |
| **Sill & frame** | 56 – 60% | Nothing | The anchor. The one constant, and it reads as "indoors" |
| **Interior** | 60 – 100% | Nothing | Dark. Where the UI lives |

The app is 360 × 780 — taller than the photo's 9:16 — so the scene needs
either more sky or more interior. **More interior**, almost certainly: more
room to be in, and more dark ground for content.

### Against the app's own layout

| Screen element | Sits over |
|---|---|
| Greeting, quotation | Sky — the brightest, busiest band |
| Task rows | Sill and interior — dark, quiet |
| Bottom bar | Deep interior |
| Calendar grids | Everything, edge to edge — see §5 |

The greeting over the sky is the one genuine collision, and it is also the
most beautiful bit of the idea. It needs real care, not a scrim slapped over
it.

---

## 3. What drives it

Everything computable on the device. The app has never made a network
request and should not start.

### Time of day

Not clock buckets. **Real solar position**, from a latitude and longitude.
The difference matters: sunset at 16:00 in December and 21:30 in June is the
thing that makes it feel true rather than themed. A December evening *should*
be dark at teatime — that is what the window actually shows.

Sunrise/sunset from lat/long is forty lines of arithmetic (NOAA / Meeus), no
dependency, pure, and exactly the kind of module this codebase already tests
with `node --test`.

Phases, interpolated rather than switched:

```
night · astronomical dawn · sunrise · morning · midday
      · afternoon · golden hour · sunset · dusk · night
```

The sun and moon can take real positions in the sky rather than decorative
ones.

### Season

From the date, for the trees and the field. Worth noting the seasons we care
about are **visual**, not astronomical: bare trees last well past the spring
equinox. Probably hand-tuned transition dates rather than a formula.

Four scenes, or six? Bare-winter, early-spring blossom, full-green summer,
turning-autumn, late-autumn-bare, and snow as a special case.

### Weather

**Out of scope.** It needs the network, and the app's whole proposition is
that nothing leaves the device. Rain on the glass as a *seasonal* flourish
is a different thing and is in scope.

---

## 4. Animation

Subtle, slow, and never the point. Candidates, roughly in order of
value-per-effort:

- **Clouds drifting.** Minutes to cross. The single most alive-making thing.
- **Tower windows lighting up** through dusk, a few at a time.
- **Stars**, faint, with the slowest possible twinkle.
- **Rain on the glass** — the source photo has droplets on the pane, and it
  is the detail that makes it *this* window rather than a window.
- **Falling leaves** in autumn, **snow** in winter. A handful of particles,
  not a blizzard.
- **Sun and moon** crossing by real position.
- **A bird**, rarely. Once every few minutes, crossing in eight seconds. The
  kind of thing you notice on the fourth day and smile at.

All of it on `transform` and `opacity` only, paused when the document is
hidden, and off under `prefers-reduced-motion` **and** the existing Settings
toggle — both already wired up.

---

## 5. The problem to solve

**Text over a picture.** This is the risk that decides whether the feature
ships.

What is already in our favour:

- Cards are `color-mix(--surface 84%, transparent)` over
  `backdrop-filter: blur(14px) saturate(1.1)` — they already cope with a
  textured ground.
- Content mostly lands on the dark bands (§2).
- The background already moves with `--scroll`, which is published and
  working — parallax is nearly free.

What is not:

- `--dim` (#a9a39c) and `--faint` (#746e68) are secondary greys. Over a
  bright sky they will fail, and they carry the quotation attribution, the
  dates, and the task metadata.
- The **calendar grids** are edge-to-edge rules and dense blocks. A detailed
  scene behind a week grid may simply be noise. The honest answer may be
  that the window appears on Home and Statistics and fades to near-nothing
  on the calendar — which is also how a room works: you look out of the
  window, or you look at your desk.
- Pixel art is *high frequency by nature*. Hard edges everywhere is the
  opposite of what you want behind text.

Mitigations to try, in prototype:

1. A **scrim** between scene and content, strength driven by the same state
   machine — heavier at midday than at midnight.
2. A **contrast floor**: pick the scene palettes so no sky colour exceeds a
   measured luminance, and verify it rather than eyeball it.
3. **Blur by distance** — the far bands softly blurred, the near bands sharp.
   Reads as depth and kills high-frequency noise where text sits.
4. **Scene opacity as a setting** — one knob, like `--cloud-strength` today.

---

## 6. The fork worth deciding first

**Does the UI itself change with the time of day, or only the window?**

| | Window only | Whole UI |
|---|---|---|
| Work | Additive. New layer, new state module, no screen touched | Every screen re-reviewed in a light theme; nine rounds revisited |
| Risk | Low. Can ship behind a toggle | High. Light-mode contrast, every card, every icon |
| Feel | A dark room with a bright window | An app that follows the day |
| Honest view | The photo is literally this. The room stays dark | Lovely in principle; a different project |

**The recommendation is window-only**, with the possibility of warming the
*accent* with the time of day as a cheap nod to the second option — a teal
accent at midday, something warmer at golden hour. That alone might give
most of the feeling for almost none of the cost.

---

## 7. Open questions

1. **Window-only, or the whole UI?** §6. Everything else depends on it.
2. **Literal or archetypal?** Is this *your* view — the park, those towers,
   that path — or a generic pretty window? Literal is far more heartwarming
   and is the whole point of the idea. It also means the scene is a
   one-time hand-drawn asset rather than something procedural.
3. **Who draws it?** The conversion from photo to pixel art gets you 70% and
   a mush; the last 30% is hand work and decides whether it is charming or
   cheap. Options: I iterate on it, you draw it in Pixelorama, or we trade
   passes. See `TECHNIQUES.md` §1.
4. **Where does lat/long come from?** Hardcoded for one user is honest and
   simplest. A Settings field is more work and more screen.
5. **Asset budget?** The whole app is ~130KB today and every file is
   precached for offline. A scene that doubles it is probably fine; one that
   is 3MB is not.
6. **Every screen, or some?** §5.
7. **Does it need a way back?** A Settings toggle to return to the plain
   ground. Probably yes, if only to compare them.
8. **Is 1.0.3 the right vehicle,** or does this want its own branch? It is
   big enough to want a branch.
