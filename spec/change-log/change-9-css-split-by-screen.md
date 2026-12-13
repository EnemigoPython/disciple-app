# Change 9 — CSS is split by screen, not into three files

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Type** | Implementation change |
| **Priority** | Low |
| **Affects** | `SPEC.md` §2.1 (file layout) |

## Change

`SPEC.md` §2.1 lists three stylesheets — `tokens.css`, `base.css`,
`components.css`. v1 ships nine, one per area:

```
css/ tokens · base · home · day · week-month · editor · settings · feel · misc
```

## Rationale

The prototype's promoted stylesheets already divide exactly this way, and
each one carries comments recording why a value is what it is — the 46px
hour, the 62px header, the 90ms streak delay. Splicing seven reviewed files
into one `components.css` would mean renumbering every selector's context and
losing that provenance, in exchange for six fewer `<link>` tags on a page
that is served from a precache.

No build step means no concatenation either way, so the file count is the
only difference.
