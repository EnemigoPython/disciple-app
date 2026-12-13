/* Two copies of a version string drift the first time one is forgotten, and
 * the symptom - a deploy that does not appear - looks like a caching bug
 * rather than a typo. So they are checked against each other.
 *
 * Bumping the version IS the update mechanism (change-11): the service worker
 * names its cache after it, so a new cache name is what makes the browser
 * fetch the new files. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { VERSION } from '../js/version.js';

test('sw.js and version.js agree on the version', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const found = sw.match(/const VERSION = '([^']+)'/);
  assert.ok(found, 'sw.js must declare const VERSION');
  assert.equal(found[1], VERSION);
});

test('the version looks like a version', () => {
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
});

test('every file the app loads is in the precache list', () => {
  /* A file missing from the list works online and vanishes offline, which is
   * the worst possible way to find out about it. */
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

  for (const [, href] of html.matchAll(/(?:href|src)="((?:css|js)\/[^"]+)"/g)) {
    assert.ok(sw.includes(`'${href}'`), `${href} is not precached`);
  }
});

test('every module the app imports is in the precache list', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const roots = ['js/main.js'];
  const seen = new Set();
  const queue = [...roots];

  while (queue.length) {
    const path = queue.pop();
    if (seen.has(path)) continue;
    seen.add(path);
    const src = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
    const dir = path.slice(0, path.lastIndexOf('/'));
    for (const [, spec] of src.matchAll(/from '(\.[^']+)'/g)) {
      const parts = `${dir}/${spec}`.split('/');
      const out = [];
      for (const p of parts) {
        if (p === '.' || p === '') continue;
        if (p === '..') out.pop();
        else out.push(p);
      }
      queue.push(out.join('/'));
    }
  }

  for (const path of seen) {
    assert.ok(sw.includes(`'${path}'`), `${path} is imported but not precached`);
  }
});
