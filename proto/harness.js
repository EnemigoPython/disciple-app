// Prototype harness — temporary. Deleted wholesale before v1; nothing outside
// proto/ may import from it. See spec/PROTOTYPES.md §6.

import { SCREENS } from './shared/screens.js';

const GROUPS = [
  {
    label: '2 · calendar day — on the promoted base',
    screens: ['home', 'day'],
    items: [
      { id: 'r1', dir: 'r1-blocks',  name: 'Blocks',  note: 'Convention: split columns' },
      { id: 'r2', dir: 'r2-cards',   name: 'Cards',   note: "Home's cards, staggered" },
      { id: 'r3', dir: 'r3-rail',    name: 'Rail',    note: 'Spines on a hairline' },
      { id: 'r4', dir: 'r4-compact', name: 'Compact', note: '34px hours, whole day' },
      { id: 'r5', dir: 'r5-agenda',  name: 'Agenda',  note: 'Sized to content, not time' },
    ],
  },
  {
    label: 'D · orbital, scroll-driven — from C4',
    screens: ['home'],
    items: [
      { id: 'd1', dir: 'd1-wide',    name: 'Wide',    note: 'Four big slow orbits' },
      { id: 'd2', dir: 'd2-tight',   name: 'Tight',   note: 'Six small, 2.5 turns' },
      { id: 'd3', dir: 'd3-counter', name: 'Counter', note: 'Opposite directions, max collisions' },
      { id: 'd4', dir: 'd4-spiral',  name: 'Spiral',  note: 'Clustered up top, opens out' },
      { id: 'd5', dir: 'd5-idle',    name: 'Idle',    note: 'Tight + slow idle turn' },
    ],
  },
  {
    label: '1c · background — M4 type + frosted cards',
    screens: ['home'],
    items: [
      { id: 'c1', dir: 'c1-scrollzoom', name: 'Scroll zoom', note: 'Swells as you scroll' },
      { id: 'c2', dir: 'c2-parallax',   name: 'Parallax',    note: 'Three layers, three rates' },
      { id: 'c3', dir: 'c3-ribbons',    name: 'Ribbons',     note: 'Diagonal bands, not blobs' },
      { id: 'c4', dir: 'c4-mesh',       name: 'Mesh',        note: 'Six small fields churning' },
      { id: 'c5', dir: 'c5-breathe',    name: 'Breathe',     note: 'Pulses in scale, 14s' },
    ],
  },
  {
    label: '1b · merge — P2 cards + P5 masthead',
    screens: ['home'],
    items: [
      { id: 'm1', dir: 'm1-flat',     name: 'Flat',     note: 'Control — one flat ground' },
      { id: 'm2', dir: 'm2-gradient', name: 'Gradient', note: 'Lit top, warm glow' },
      { id: 'm3', dir: 'm3-serif',    name: 'Serif',    note: 'Serif task titles' },
      { id: 'm4', dir: 'm4-numerals', name: 'Numerals', note: 'Serif figures only' },
      { id: 'm5', dir: 'm5-clouds',   name: 'Clouds',   note: 'Drifting background' },
    ],
  },
  {
    label: '1 · originals',
    screens: ['home'],
    items: [
      { id: 'p1', dir: 'p1-austere',   name: 'Austere',   note: 'Type does the work' },
      { id: 'p2', dir: 'p2-elevated',  name: 'Elevated',  note: 'Cards and structure' },
      { id: 'p3', dir: 'p3-timeline',  name: 'Timeline',  note: 'The day as a shape' },
      { id: 'p4', dir: 'p4-dense',     name: 'Dense',     note: 'Thirty tasks, not six' },
      { id: 'p5', dir: 'p5-editorial', name: 'Editorial', note: 'Room for personality' },
    ],
  },
];

const PROTOTYPES = GROUPS.flatMap((g) => g.items);

// A variant only supports the screens its round built. Selecting Day on a
// round-1 variant would render an unstyled grid, so the switcher offers only
// what the active group supports and clamps if you cross groups.
const groupOf = (proto) => GROUPS.find((g) => g.items.includes(proto));
const screensFor = (proto) => groupOf(proto).screens;

const SCREEN_KEYS = Object.keys(SCREENS);
const IDLE_MS = 3000;

const state = { p: 0, s: SCREEN_KEYS[0] };
let idleTimer;

/* ------------------------------------------------------------- state io --- */

function readState() {
  const hash = new URLSearchParams(location.hash.slice(1));
  const stored = {
    p: sessionStorage.getItem('proto.p'),
    s: sessionStorage.getItem('proto.s'),
  };
  const pRaw = hash.get('p') ?? stored.p;
  const sRaw = hash.get('s') ?? stored.s;

  // Accepts an id ("m2", "p4") or a bare digit, which still means the
  // original set so older links keep working.
  const pIndex = PROTOTYPES.findIndex((x) => x.id === pRaw || x.id === `p${pRaw}`);
  state.p = pIndex >= 0 ? pIndex : 0;
  state.s = SCREEN_KEYS.includes(sRaw) ? sRaw : SCREEN_KEYS[0];
}

function writeState() {
  const id = PROTOTYPES[state.p].id;
  sessionStorage.setItem('proto.p', id);
  sessionStorage.setItem('proto.s', state.s);
  const next = `#p=${id}&s=${state.s}`;
  if (location.hash !== next) history.replaceState(null, '', next);
}

/* -------------------------------------------------------------- render --- */

const styleLink = document.getElementById('proto-style');
const root = document.getElementById('proto-root');

function render() {
  const proto = PROTOTYPES[state.p];
  styleLink.href = `${proto.dir}/style.css`;
  document.documentElement.dataset.proto = proto.id;

  if (!screensFor(proto).includes(state.s)) state.s = screensFor(proto)[0];

  root.replaceChildren(SCREENS[state.s].build());
  trackScroll();

  // A screen may need to measure itself (the Day grid's height depends on the
  // variant's --hour-h). Stylesheet swaps are async, so run the hook now AND
  // once the new stylesheet has actually applied.
  const after = SCREENS[state.s].afterMount;
  if (after) {
    requestAnimationFrame(() => after(root));
    styleLink.addEventListener('load', () => after(root), { once: true });
  }

  renderChrome();
  writeState();
}

/* -------------------------------------------------------- scroll signal --- */
// Publishes the scroller's position as CSS variables so a stylesheet can
// react to scrolling without any JS of its own:
//   --scroll     0 → 1 across the scrollable range (unitless)
//   --scroll-px  raw offset in px
// Re-bound on every render because the outlet element is rebuilt.

function trackScroll() {
  const outlet = root.querySelector('.app-outlet');
  if (!outlet) return;

  const rootStyle = document.documentElement.style;
  let queued = false;

  const publish = () => {
    queued = false;
    const max = outlet.scrollHeight - outlet.clientHeight;
    const px = outlet.scrollTop;
    rootStyle.setProperty('--scroll', max > 0 ? (px / max).toFixed(4) : '0');
    rootStyle.setProperty('--scroll-px', `${px.toFixed(1)}px`);
  };

  outlet.addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(publish);
    },
    { passive: true }
  );

  publish();
}

/* -------------------------------------------------------------- chrome --- */

const chrome = document.getElementById('proto-chrome');
let expanded = false;

function renderChrome() {
  const proto = PROTOTYPES[state.p];
  chrome.replaceChildren();
  chrome.classList.toggle('is-expanded', expanded);

  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'chrome__chip';
  chip.innerHTML =
    `<span class="chrome__id">${proto.id.toUpperCase()}</span>` +
    `<span class="chrome__dots">${PROTOTYPES.map((x, i) =>
      `<i class="${i === state.p ? 'on' : ''}"></i>`).join('')}</span>`;
  chip.addEventListener('click', () => { expanded = !expanded; renderChrome(); nudge(); });
  chrome.append(chip);

  if (!expanded) return;

  const panel = document.createElement('div');
  panel.className = 'chrome__panel';

  const list = document.createElement('div');
  list.className = 'chrome__list';
  GROUPS.forEach((group) => {
    const head = document.createElement('div');
    head.className = 'chrome__group';
    head.textContent = group.label;
    list.append(head);

    group.items.forEach((x) => {
      const i = PROTOTYPES.indexOf(x);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `chrome__row${i === state.p ? ' is-on' : ''}`;
      b.innerHTML =
        `<span class="chrome__key">${x.id.toUpperCase()}</span>` +
        `<span class="chrome__name">${x.name}</span>` +
        `<span class="chrome__note">${x.note}</span>`;
      b.addEventListener('click', () => { state.p = i; render(); nudge(); });
      list.append(b);
    });
  });
  panel.append(list);

  // Screens from unbuilt rounds are not listed at all, rather than disabled.
  const avail = screensFor(proto);
  if (avail.length > 1) {
    const screens = document.createElement('div');
    screens.className = 'chrome__screens';
    avail.forEach((key) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `chrome__screen${key === state.s ? ' is-on' : ''}`;
      b.textContent = SCREENS[key].label;
      b.addEventListener('click', () => { state.s = key; render(); nudge(); });
      screens.append(b);
    });
    panel.append(screens);
  } else {
    const only = document.createElement('div');
    only.className = 'chrome__only';
    only.textContent = `Round ${SCREENS[state.s].round} · ${SCREENS[state.s].label}`;
    panel.append(only);
  }

  chrome.append(panel);
}

/* ----------------------------------------------------------- idle fade --- */

function nudge() {
  chrome.classList.remove('is-idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (!expanded) chrome.classList.add('is-idle');
  }, IDLE_MS);
}

/* ---------------------------------------------------------------- init --- */

readState();
render();
nudge();

addEventListener('keydown', (e) => {
  // digits 1-9,0 index the list from the top (round 1c first)
  if (/^[0-9]$/.test(e.key)) {
    const i = e.key === '0' ? 9 : Number(e.key) - 1;
    if (i < PROTOTYPES.length) { state.p = i; render(); nudge(); return; }
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const avail = screensFor(PROTOTYPES[state.p]);
    const i = avail.indexOf(state.s);
    state.s = avail[(i + dir + avail.length) % avail.length];
    render();
    nudge();
  }
});

['pointerdown', 'touchstart'].forEach((ev) =>
  addEventListener(ev, nudge, { passive: true })
);
