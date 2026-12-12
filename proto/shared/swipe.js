// Horizontal paging by swipe. Written to be lifted into v1 — this is the
// gesture SPEC §7 specifies for the calendar, so it is worth getting the feel
// right here rather than discovering it later.
//
// The whole problem is coexisting with vertical scrolling. The rule:
//   - watch the first ~12px of movement and decide, once, which axis this
//     gesture belongs to;
//   - if it is vertical, never touch it again — the browser scrolls natively;
//   - if it is horizontal, claim it and preventDefault so the page does not
//     scroll underneath the drag.
// Deciding once and never revisiting is what stops a diagonal drag from
// stuttering between the two behaviours.

const LOCK_SLOP = 12;   // px before the axis is decided
const COMMIT = 60;      // px before a release counts as a page turn
const DAMP = 0.92;      // slight resistance, so the drag feels attached
const OUT_MS = 180;
const IN_MS = 200;
const EASE = 'cubic-bezier(.2,.8,.2,1)';

export function enablePaging(el, { onPage }) {
  let startX = 0, startY = 0, dx = 0;
  let axis = null;       // null | 'x' | 'y'
  let dragging = false;

  const begin = (x, y) => {
    startX = x; startY = y; dx = 0; axis = null; dragging = true;
    el.style.transition = 'none';
  };

  const drag = (x, y, e) => {
    if (!dragging) return;
    const ax = x - startX;
    const ay = y - startY;

    if (axis === null) {
      if (Math.abs(ax) < LOCK_SLOP && Math.abs(ay) < LOCK_SLOP) return;
      axis = Math.abs(ax) > Math.abs(ay) ? 'x' : 'y';
      if (axis === 'y') dragging = false;   // hand it back to the scroller
    }
    if (axis !== 'x') return;

    if (e.cancelable) e.preventDefault();
    dx = ax;
    el.style.transform = `translateX(${dx * DAMP}px)`;
  };

  const release = () => {
    if (!dragging) return;
    dragging = false;
    el.style.transition = `transform ${OUT_MS}ms ${EASE}`;

    if (axis === 'x' && Math.abs(dx) > COMMIT) {
      const dir = dx < 0 ? 1 : -1;          // drag left -> next day
      el.style.transform = `translateX(${dir === 1 ? '-100%' : '100%'})`;
      setTimeout(() => onPage(dir), OUT_MS - 10);
    } else {
      el.style.transform = '';              // spring back
    }
  };

  // Touch is the real target; pointer events cover desktop testing.
  el.addEventListener('touchstart', (e) => begin(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  el.addEventListener('touchmove', (e) => drag(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  el.addEventListener('touchend', release, { passive: true });
  el.addEventListener('touchcancel', release, { passive: true });

  el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') begin(e.clientX, e.clientY); });
  el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') drag(e.clientX, e.clientY, e); });
  el.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') release(); });
  el.addEventListener('pointercancel', release);
}

/* The incoming page starts off-screen on the side you dragged from and
 * settles in, so a committed swipe reads as one continuous movement rather
 * than as a redraw. */
export function animateIn(el, dir) {
  el.style.transition = 'none';
  el.style.transform = `translateX(${dir === 1 ? '100%' : '-100%'})`;
  requestAnimationFrame(() => {
    el.style.transition = `transform ${IN_MS}ms ${EASE}`;
    el.style.transform = 'translateX(0)';
  });
}
