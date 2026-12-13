/* version.js — the one number the app shows about itself.
 *
 * Shown in the Settings footer, and it is the whole update mechanism: the
 * service worker names its cache after this, so bumping it here and in sw.js
 * is what makes a deploy land (change-11).
 *
 * test/version.test.js asserts this and sw.js agree, because two copies of a
 * version string drift the first time one is forgotten.
 */

export const VERSION = '1.0.1';
