/* icons.js - the icon set, lifted verbatim from the prototype.
 *
 * Monochrome, single-weight, 24-box, drawn to take the tag's colour as a
 * tint (SPEC 1). Grouped because a flat grid of forty glyphs is a worse thing
 * to search than four groups of ten.
 *
 * One change from the prototype: TagIcon resolves against the whole set
 * rather than against the six glyphs components.js happened to have inline.
 * The tag editor offers all forty, so a tag row has to be able to draw all
 * forty - in the prototype, picking 'dumbbell' and going back to the list
 * silently drew a sheet of paper.
 */

function svg(path) {
  const wrap = document.createElement('span');
  wrap.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  return wrap.firstChild;
}

const NAV_PATHS = {
  create: '<path d="M12 5v14M5 12h14"/>',
  home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  stats: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M20 20H3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
};

export const ICON_GROUPS = [
  ['Everyday', {
    heart:     '<path d="M12 20s-7-4.6-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.6C19 15.4 12 20 12 20Z"/>',
    house:     '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/>',
    bed:       '<path d="M3 18v-7h18v7"/><path d="M3 14h18"/><circle cx="7.5" cy="9.5" r="2"/>',
    cup:       '<path d="M4 8h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z"/><path d="M16 9h2a2 2 0 0 1 0 4h-2"/>',
    cart:      '<circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/><path d="M3 4h2l2.6 10h10l2-7H6"/>',
    basket:    '<path d="M4 9h16l-1.6 9H5.6Z"/><path d="M9 9 12 4l3 5"/>',
    broom:     '<path d="M14 4 8 10"/><path d="M6 12h8l2 8H8Z"/>',
    plant:     '<path d="M12 20v-7"/><path d="M12 13c-4 0-5-3-5-6 3 0 5 2 5 6Z"/><path d="M12 13c4 0 5-3 5-6-3 0-5 2-5 6Z"/>',
    pet:       '<circle cx="8" cy="9" r="1.6"/><circle cx="16" cy="9" r="1.6"/><circle cx="12" cy="15" r="3.4"/>',
    bin:       '<path d="M5 7h14"/><path d="M7 7v12h10V7"/><path d="M10 4h4"/>',
  }],
  ['Work', {
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2"/>',
    laptop:    '<rect x="4" y="6" width="16" height="10" rx="1.5"/><path d="M2 19h20"/>',
    file:      '<path d="M7 3h7l4 4v14H7Z"/><path d="M14 3v4h4"/>',
    mail:      '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m3 8 9 6 9-6"/>',
    phone:     '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    chart:     '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/>',
    clock:     '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    target:    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    flag:      '<path d="M6 21V4"/><path d="M6 5h11l-2 4 2 4H6"/>',
    key:       '<circle cx="8" cy="12" r="3.4"/><path d="M11.4 12H20"/><path d="M17 12v3"/>',
  }],
  ['Body', {
    dumbbell:  '<path d="M3 10v4"/><path d="M6 8v8"/><path d="M18 8v8"/><path d="M21 10v4"/><path d="M6 12h12"/>',
    run:       '<circle cx="14" cy="5" r="1.8"/><path d="m8 21 3-6 3 2 1 4"/><path d="m6 12 4-3 4 3 3 1"/>',
    bike:      '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="m6 17 4-8h5l3 8"/>',
    swim:      '<path d="M3 17c2-1.4 3-1.4 5 0s3 1.4 5 0 3-1.4 5 0"/><circle cx="8" cy="8" r="1.8"/><path d="m10 10 5 2"/>',
    yoga:      '<circle cx="12" cy="5" r="1.8"/><path d="M12 8v6"/><path d="m8 20 4-6 4 6"/><path d="M7 11h10"/>',
    apple:     '<path d="M12 8c-4 0-6 3-6 6s3 6 6 6 6-2.5 6-6-2-6-6-6Z"/><path d="M12 8V5"/>',
    pill:      '<rect x="4" y="9" width="16" height="7" rx="3.5" transform="rotate(-30 12 12)"/>',
    sleep:     '<path d="M19 14a7 7 0 1 1-8.6-9 6 6 0 0 0 8.6 9Z"/>',
    water:     '<path d="M12 4c4 5 6 7.4 6 10a6 6 0 0 1-12 0c0-2.6 2-5 6-10Z"/>',
    tooth:     '<path d="M8 4c2 0 2 1 4 1s2-1 4-1 2 3 1 7-1 9-3 9-1-5-2-5-0 5-2 5-2-5-3-9S6 4 8 4Z"/>',
  }],
  ['Mind', {
    book:      '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Z"/><path d="M8 20a3 3 0 0 1 0-6h10"/>',
    pen:       '<path d="m5 19 2-5L17 4l3 3L10 17Z"/><path d="m15 6 3 3"/>',
    music:     '<circle cx="7" cy="18" r="2.4"/><circle cx="17" cy="16" r="2.4"/><path d="M9.4 18V7l10-2v11"/>',
    camera:    '<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M9 7l1.5-3h3L15 7"/>',
    paint:     '<path d="M5 20c0-3 2-4 4-4s3 1 3 2-1 2-3 2Z"/><path d="M12 16 20 6l-2-2-10 8"/>',
    people:    '<circle cx="9" cy="9" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 7a3 3 0 0 1 0 6"/>',
    chat:      '<path d="M4 5h16v10H9l-5 4Z"/>',
    gift:      '<rect x="3" y="9" width="18" height="11" rx="1.5"/><path d="M3 13h18"/><path d="M12 9v11"/><path d="M12 9S9 4 7 6s5 3 5 3Z"/>',
    globe:     '<circle cx="12" cy="12" r="8"/><path d="M4 12h16"/><path d="M12 4c2.5 2.5 2.5 13 0 16"/>',
    star:      '<path d="m12 4 2.4 5 5.6.6-4 3.8 1 5.6L12 16l-5 3 1-5.6-4-3.8L9.6 9Z"/>',
  }],
];

export const ALL_ICONS = Object.assign({}, ...ICON_GROUPS.map(([, g]) => g));

/* The fallback. A tag whose glyph went missing draws a sheet of paper rather
 * than an empty box. */
const FALLBACK = ALL_ICONS.file;

export const AnyIcon = (name) => svg(ALL_ICONS[name] || FALLBACK);
export const TagIcon = AnyIcon;
export const NavIcon = (name) => svg(NAV_PATHS[name]);
export const CheckIcon = () => svg('<path d="M5 12.5 10 17 19 7"/>');
export const FlameIcon = () =>
  svg('<path d="M12 21c3.3 0 6-2.4 6-5.6 0-4-4-5.2-3.2-9.4C12.4 7 9 9 9 12c0-1-.6-1.9-1.4-2.5C7 10.7 6 12.4 6 15.4 6 18.6 8.7 21 12 21Z"/>');
export const ICON_NAMES = Object.keys(ALL_ICONS);
