// Prototype harness — temporary. Deleted wholesale before v1; nothing outside
// proto/ may import from it. See spec/PROTOTYPES.md §6.

import { SCREENS, readDayMinute, scrollDayTo } from './shared/screens.js';
import { enablePaging, animateIn } from './shared/swipe.js';

const GROUPS = [
  {
    label: '2c · spine — how free is the content box?',
    screens: ['home', 'day'],
    items: [
      { id: 't1', dir: 't1-earned',  name: 'Earned',   note: 'Box = duration, line earned' },
      { id: 't2', dir: 't2-atleast', name: 'At least', note: 'Box = max(content, duration)' },
      { id: 't3', dir: 't3-content', name: 'Content',  note: 'Box = content, spine = time' },
      { id: 't4', dir: 't4-dense',   name: 'Dense',    note: 'T3 at 34px hours' },
      { id: 't5', dir: 't5-neutral', name: 'Neutral',  note: 'Colour only in the spine' },
    ],
  },
  {
    label: '2b · reference',
    screens: ['home', 'day'],
    items: [
      { id: 's3', dir: 's3-spine', name: 'S3 Spine', note: 'Where the idea came from' },
    ],
  },
];

const PROTOTYPES = GROUPS.flatMap((g) => g.items);

// A variant only supports the screens its round built, so the switcher offers
// only what the active group supports and clamps if you cross groups.
const groupOf = (proto) => GROUPS.find((g) => g.items.includes(proto));
const screensFor = (proto) => groupOf(proto).screens;

const SCREEN_KEYS = Object.keys(SCREENS);
const IDLE_MS = 3000;

const state = { p: 0, s: SCREEN_KEYS[0], day: 0 };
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

  const pIndex = PROTOTYPES.findIndex((x) => x.id === pRaw);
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

/* `keepTime` holds the day grid at the same time of day across the render,
 * instead of jumping back to now. Paging between days and switching variant
 * both keep their place; ARRIVING at the screen does not, because landing on
 * the current hour is the point of arriving. */
function render({ keepTime = false } = {}) {
  const keepMin = keepTime ? readDayMinute(root) : null;

  const proto = PROTOTYPES[state.p];
  styleLink.href = `${proto.dir}/style.css`;
  document.documentElement.dataset.proto = proto.id;

  if (!screensFor(proto).includes(state.s)) state.s = screensFor(proto)[0];

  const screen = SCREENS[state.s];
  root.replaceChildren(screen.build(screen.paged ? state.day : undefined));
  trackScroll();

  const applyScroll = () => {
    if (keepMin != null) scrollDayTo(root, keepMin);
    else if (screen.afterMount) screen.afterMount(root);
  };

  // Immediately, so the new page never flashes at scroll 0; again on the next
  // frame and once the stylesheet has applied, because the grid's height
  // depends on the variant's --hour-h and stylesheet swaps are async.
  applyScroll();
  requestAnimationFrame(applyScroll);
  styleLink.addEventListener('load', applyScroll, { once: true });

  if (screen.paged) setUpPaging();

  renderChrome();
  writeState();
}

/* ------------------------------------------------------------- paging --- */
// Swipe left/right on the Day screen to move a day. Data alternates between
// two days for as long as you keep going, while the date label keeps
// counting, so the gesture can be judged over many repeats.

let pageDir = 0;   // direction of the swipe that produced this render

function setUpPaging() {
  const pager = root.querySelector('.day__pager');
  if (!pager) return;

  if (pageDir) {
    animateIn(pager, pageDir);
    pageDir = 0;
  }

  enablePaging(pager, {
    onPage: (dir) => {
      state.day += dir;
      pageDir = dir;
      render({ keepTime: true });
    },
  });
}

/* ---------------------------------------------------------- bottom nav --- */
// The bottom bar is live: tapping Calendar goes to the Day screen and Home
// comes back. Delegated once on the root, so it survives every re-render.
//
// Navigation between screens we have actually built is not "functionality
// beyond what is necessary" (§7) — moving between them IS how the screens get
// reviewed together. Settings has no prototype screen, so its tab does
// nothing rather than pretending.

const NAV_TO_SCREEN = { home: 'home', calendar: 'day' };

// The header's Today button, which only appears when you have paged away.
root.addEventListener('click', (e) => {
  if (!e.target.closest('.cal-head__today')) return;
  state.day = 0;
  render();
  nudge();
});

root.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-nav]');
  if (!tab) return;

  const screen = NAV_TO_SCREEN[tab.dataset.nav];
  if (!screen || screen === state.s) return;
  if (!screensFor(PROTOTYPES[state.p]).includes(screen)) return;

  state.s = screen;
  state.day = 0;   // arriving at the calendar means today...
  render();        // ...at the current hour
  nudge();
});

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
      b.addEventListener('click', () => { state.p = i; render({ keepTime: true }); nudge(); });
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
      b.addEventListener('click', () => { state.s = key; state.day = 0; render(); nudge(); });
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
  // digits select a variant from the top of the list
  if (/^[0-9]$/.test(e.key)) {
    const i = e.key === '0' ? 9 : Number(e.key) - 1;
    if (i < PROTOTYPES.length) { state.p = i; render({ keepTime: true }); nudge(); return; }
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
