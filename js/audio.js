// Completion cues, synthesised at runtime — no audio files, per SPEC §9.
//
// Round 7 varies the FEEL of completing something, and feel is not only
// visual, so each variant gets its own cue. They are built from oscillators
// and gain envelopes: a few hundred bytes of code for the whole set, nothing
// to precache, and every parameter is in the open where it can be tuned.
//
// The rules from §9, kept honest here:
//   - nothing over 400ms
//   - peak gain ~0.15, so these sit under whatever else is playing
//   - never layered: a new cue cancels the one in flight rather than stacking
//   - only on genuine user action, never on load or render
//   - one AudioContext, created lazily on the first interaction, because
//     mobile browsers refuse to start one without a user gesture

let ctx = null;
let master = null;
let voices = [];

export let enabled = true;
export const setEnabled = (v) => { enabled = v; if (!v) cancel(); };

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.15;          // the ceiling for everything below
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function cancel() {
  for (const v of voices) { try { v.stop(); } catch {} }
  voices = [];
}

/* One note. `at` and `dur` are seconds; `peak` is relative to the master
 * ceiling, so 1 means "as loud as this app ever gets". */
function note(freq, { at = 0, dur = 0.12, peak = 1, type = 'sine', slideTo = null } = {}) {
  const c = ensure();
  if (!c) return;
  const t0 = c.currentTime + at;

  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);

  // Soft attack and a real decay — a square-edged envelope clicks.
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.02, dur / 3));
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
  voices.push(osc);
  osc.onended = () => { voices = voices.filter((v) => v !== osc); };
}

/* The five cues, one per variant. Each is a different answer to "what should
 * finishing something sound like". */
const CUES = {
  // Barely there: a single low tick you would not notice unless it stopped.
  quiet: () => note(420, { dur: 0.06, peak: 0.5, type: 'triangle' }),

  // Two notes up, quick and bright — the conventional "done".
  spring: () => { note(660, { dur: 0.07, peak: 0.9 }); note(990, { at: 0.06, dur: 0.1, peak: 0.8 }); },

  // One note that swells and slides up, matching a sweep across the row.
  sweep: () => note(440, { dur: 0.26, peak: 0.75, type: 'sine', slideTo: 680 }),

  // Warmer and rounder, for the variant where the streak is the star.
  streak: () => { note(523, { dur: 0.09, peak: 0.8, type: 'triangle' });
                  note(784, { at: 0.07, dur: 0.16, peak: 0.7, type: 'triangle' }); },

  // Low and resonant: weight rather than brightness.
  deep: () => { note(196, { dur: 0.3, peak: 1, type: 'sine' });
                note(294, { at: 0.02, dur: 0.22, peak: 0.45, type: 'sine' }); },
};

export function cue(name) {
  if (!enabled) return;
  cancel();                 // never layered
  (CUES[name] || CUES.quiet)();
}

export const CUE_NAMES = Object.keys(CUES);
