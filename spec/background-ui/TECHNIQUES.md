# The view — tools and techniques

What we could build it with, and what each would cost. Researched December
2026. Nothing here is chosen.

The hard constraints are the project's existing ones: **no runtime
dependencies, no build step, every file precached for offline, and it has to
be smooth on a phone.** Several otherwise-obvious answers die on those.

---

## 1. Drawing the thing

### Photo to pixel art is not a converter

The standard workflow is: **averaging downscale → quantise to a small
palette → upscale with nearest-neighbour**. Both scales must be
nearest-neighbour on the way back up or the pixel edges smear into gradients
and the whole look is gone.

Run end to end automatically, that reliably produces mush. A photograph has
texture everywhere; pixel art is deliberate flat shapes with chosen edges. A
tree in a photo is ten thousand leaves, and a tree in pixel art is six
blocks that read as a tree. Converters cannot make that decision.

So the realistic pipeline is:

1. Auto-convert the photo as a **reference underlay** — gets the
   composition, the horizon line, the mass of the treeline, the path across
   the field.
2. Hand-draw over it. This is where it becomes charming or stays cheap.
3. Dithering is probably unnecessary — it earns its keep on gradients, and
   this is flat-shape work. The sky may be the exception.

### Editors

| Tool | Cost | Notes |
|---|---|---|
| **Pixelorama** | Free, MIT | The strong default. Windows/Mac/Linux **and in the browser**. Stable release April 2026 with tilemaps and animation. Built on Godot |
| **LibreSprite** | Free, GPL | Fork of Aseprite's last open-source commit. Aseprite's muscle memory, a decade behind on features |
| **Aseprite** | ~$20 | The industry default. Worth it if this becomes a habit |
| **GIMP / Photoshop** | Free / paid | Fine for the auto-convert step; poor for hand pixel work |

Pixelorama running in a browser means no install to try it, which matters if
this stalls at "I don't want to set up a tool to find out if I like it".

### Resolution

The app is 360 CSS px wide. Sensible options:

- **180 × 390**, upscaled 2× — chunky, obviously pixel art, 70k pixels
- **120 × 260**, upscaled 3× — chunkier, cuter, much less to draw
- **360 × 780**, 1× — not really pixel art, just a small picture

**120 × 260 is probably the sweet spot**: small enough to hand-draw in an
evening, chunky enough to read as deliberate, and the dot-pitch of a modern
phone makes 3× blocks look crisp rather than crude.

Note a trap: on a device at `devicePixelRatio: 3`, a 3× CSS upscale is a 9×
device upscale. `image-rendering: pixelated` handles it, but the blocks will
be *large*. Worth checking on the real phone early.

---

## 2. Rendering it

Four candidates. The interesting question is **how a scene gets recoloured
for twenty different times of day without shipping twenty copies of it.**

### (a) Pre-rendered images, one per state

Phases × seasons × layers. Even at 8 phases and 4 seasons that is 32 full
scenes, and layering multiplies it. Hundreds of files, all precached.

**Dead on arrival** — but worth stating, because it is the obvious first
idea and the reason the others exist.

### (b) Indexed scene + runtime palettes ⭐

The classic game technique, and day/night tilesets are its textbook use.
Each pixel stores a *palette slot*, not a colour. Ship one scene and one
small palette per phase; recolour on the fly.

In a browser without shaders: draw the PNG to a canvas once, read the
`ImageData`, build a slot map, then write a new `ImageData` per state. At
120 × 260 that is 31,200 pixels — well under a millisecond, and it only runs
when the phase changes.

- **Assets:** one scene per season, plus ~10 palettes of ~24 colours as JSON.
  Kilobytes.
- **Wins:** unlimited states for free. Palettes can be **interpolated**, so
  the scene moves continuously through the evening rather than stepping.
- **Costs:** canvas, a little JS, and the palette becomes a thing to author
  and maintain. Authoring discipline required — the scene must genuinely be
  indexed, with no stray anti-aliased pixels.

### (c) SVG with CSS custom properties

Every shape fills from `var(--sky-1)`. Swapping phase is swapping variables,
and **CSS transitions then interpolate the whole scene for free** — no JS,
no canvas, no interpolation code.

Gorgeous for theming. The problem is that true pixel art is thousands of
`<rect>`s, which is a lot of DOM.

Viable **if the scene is stylised blocky shapes rather than literal pixels**
— a few hundred rects, not ten thousand. Given "stylised" is in the brief,
this is more plausible than it first sounds, and it is the only option where
smooth palette transitions are free.

### (d) CSS gradients for the sky, silhouettes for the rest ⭐

The observation that makes this strong: **at every hour, the trees and
towers are essentially dark shapes against a changing sky.** Look at the
reference photo at golden hour — the treeline is nearly a silhouette
already.

This got *more* attractive when the window frame went away. A scene that is
"a sky plus some dark shapes" is exactly a view with nothing in the
foreground, and the sky — now most of the frame — is the part CSS does best
and most cheaply.

So:

- **Sky** — a CSS `linear-gradient` from palette variables. Interpolates for
  free, animates for free, weighs nothing. *The app's background is already
  exactly this.*
- **Silhouettes** — one two-colour shape per season. Barely needs recolouring
  at all, because a silhouette's colour is "dark".
- **Field and foreground** — flat bands of colour, darkening towards the
  bottom of the frame.

Fewest assets, least code, plugs directly into the existing token system,
and degrades gracefully. The risk is that it ends up *tasteful* rather than
*cute* — closer to today's gradient than to a picture of your view.

### Recommendation for the prototype

Not a decision — a shortlist. **(b) and (d) both get built**, because they
fail differently and the failure is the information. (d) is a day's work and
might be enough. (b) is the one that can be genuinely charming. (c) is worth
one variant purely to see whether free CSS transitions are as nice as they
sound.

They also **combine**: sky as CSS gradient (d), everything else as an
indexed layer (b). That hybrid may well be the answer.

---

## 3. Layers, depth and parallax

Whatever renders them, the scene wants to be **separate layers**: sky, city,
treeline, field, foreground. That buys:

- **Parallax on scroll** — and `--scroll` and `--scroll-px` are already
  published to the document by `main.js` for the current orbital background.
  The plumbing exists.
- **Independent animation** — clouds drift without the trees moving.
- **Selective recolouring** — only the sky changes at dusk; only the trees
  change in October.
- **Blur by distance** — soften the far bands, which is both depth and a
  legibility tactic (`BRIEF.md` §5).
- **UI between layers** — content could sit *in front of* the field but
  *behind* a foreground element, so a branch or a railing crosses in front
  of a card. Probably too clever; worth one try, and it is the only idea
  that would bring back some of the depth the window frame gave for free.

---

## 4. Time, offline

`sunrise`, `sunset`, `solarNoon` and the sun's altitude from lat/long and a
date. Standard NOAA / Meeus arithmetic: mean anomaly, solar longitude,
declination, hour angle, with sun altitude at **-0.833°** to account for
refraction. Around forty lines, no dependency.

It fits this codebase exactly: a pure module that takes a date and returns
numbers, testable against published times for a known city, and a natural
companion to `format.js` — which already refuses to let a date near UTC.

Phase then comes from the sun's altitude rather than the clock, which is
what makes December feel like December.

Worth testing: the day either side of a DST change, the shortest and longest
days, and a date where sunset lands after midnight UTC.

---

## 5. Performance and power

A background that is always animating is a background that is always
draining. Rules worth writing down now:

- `transform` and `opacity` only. No `filter` animation, no layout.
- **Stop everything on `visibilitychange`.** The app already listens for it
  to flush the store.
- Recompute the phase on a timer measured in **minutes**, not frames — and
  on visibility regained, since the app is usually opened, used and closed.
- Canvas work happens on phase change, not per frame.
- Respect `prefers-reduced-motion` and the Settings toggle. Both exist.
- Measure on the actual phone. A 9× upscaled canvas repainting is not free.

---

## 6. Things that are tempting and probably wrong

| Idea | Why not |
|---|---|
| WebGL / shaders | Correct tool for palette swapping, wrong project. A dependency-shaped hole in a codebase with none |
| A video or animated GIF loop | Enormous, and cannot respond to time or season |
| Live weather | Needs the network. The app has never made a request |
| Procedural generation | The charm here is that it is *your specific view*. Procedural is the opposite |
| `box-shadow` pixel art | A famous party trick. Thousands of shadows, miserable performance |
| Generating the art at runtime | Slower, worse, and unfixable by hand |

---

## Sources

- [Aseprite Alternatives in 2026: Four Pixel Art Editors Compared](https://www.strayspark.studio/blog/aseprite-alternatives-2026)
- [Best Free Pixel Art Tools in 2026](https://gamestruction.com/best/best-free-pixel-art-tools/)
- [Photo to Pixel Art: Why Converters Give You Mush, and the Cleanup That Works](https://the-pixel.art/articles/photo-to-pixel-art/)
- [Aseprite Palette Tutorial: Indexed Color, Swaps, and Importing .pal Files](https://the-pixel.art/articles/aseprite-palette-tutorial/)
- [How to make palette swaps of pixel-art sprites](https://dev.to/atelier10e/how-to-make-palette-swaps-colour-variants-of-pixel-art-sprites-aseprite-gimp-krita-and-godot-3mn6)
- [Pixel art rendering in web games](https://app.cinevva.com/tutorials/pixel-art-rendering)
- [Calculate sunrise/sunset times from latitude/longitude in JavaScript](https://gist.github.com/ruiokada/b28076d4911820ddcbbc)
- [MeeusSunMoon — sunrise, solar noon, sunset from Astronomical Algorithms](https://github.com/janrg/MeeusSunMoon)
