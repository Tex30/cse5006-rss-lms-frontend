# Accessibility audit

Lighthouse 13.4.1, accessibility category only, run headless against the
running Docker stack.

Full reports: [before](lighthouse-dashboard-before.report.html) ·
[after](lighthouse-dashboard-after.report.html)

## Result

**`/dashboard`: 91 → 100.** Every page in the application now scores 100 with
no failing audits.

| Page | Score |
|---|---:|
| `/` | 100 |
| `/dashboard` | 100 |
| `/reports` | 100 |
| `/admin` | 100 |
| `/about` | 100 |
| `/feeds` | 100 |
| `/rss-client` | 100 |
| `/status` | 100 |
| `/settings` | 100 |

## What was wrong, and what changed

### 1. `aria-prohibited-attr` — the chart labels were being discarded

**Found on:** every column of the hourly requests chart (24 elements).

The columns were plain `<div>` elements carrying `tabindex="0"` and an
`aria-label` describing the hour and its figures. A `<div>` has no role, and
ARIA forbids putting an accessible name on a generic element — so the labels I
had written for screen-reader users **were not being announced at all**. The
chart looked accessible and was not.

**Fix:** each column now carries `role="img"`. A column is a graphic standing
in for a value, which is what the `img` role means, and it is a role that
legitimately accepts a name. The columns stay keyboard-focusable, so tabbing
through them reads out each hour exactly as hovering does.

*Alternative considered:* removing `tabindex` entirely, which would also have
cleared the violation. Rejected because it would have made the per-hour figures
mouse-only. The table view exists as the full alternative, but keyboard parity
with hover is worth keeping.

### 2. `heading-order` — levels were being skipped

**Found on:** `/dashboard` (and later `/feeds`).

The dashboard went from `<h1>Dashboard</h1>` straight to `<h3>` on every card,
skipping `<h2>`. Screen-reader users navigate by heading level; a skipped level
makes the page structure read as though a section is missing.

**Fix:** card headings on the dashboard and report are now `<h2>`, which is what
they are — top-level sections of the page. `/feeds` had the same problem for a
different reason: the post cards are `<h3>` and there was nothing between them
and the page title, so it gained a real `<h2>All posts (n)</h2>` section
heading rather than a hidden one.

### 3. `link-in-text-block` — links identified by colour alone

**Found on:** `/dashboard`, and on further audit `/admin`, `/about`, `/feeds`.

Links sitting inside paragraphs were distinguished from the surrounding text
only by being indigo. Anyone who cannot separate that colour from the body text
cannot see that the text is a link.

**Fix:** links embedded in text are now underlined. Standalone links — card
titles, "View raw XML →", "Back to feeds" — were left alone: they are not
inside a text block, so nothing is competing to identify them, and underlining
every one of them would be visually heavy for no benefit.

This is the same principle the charts already follow: **colour is never the
only carrier of meaning.** Alert severity is an icon, a word and a colour; feed
status is a dot plus a label; and the error series on the hourly chart is named
in the legend, not just coloured.

## What the audit does not cover

Lighthouse's accessibility category is automated checking, and axe-core — the
engine behind it — catches roughly a third of WCAG issues in practice. A score
of 100 means no *detectable* failures, not that the application is fully
accessible.

Ten audits are marked "manual" and were not run, including keyboard focus
order, focus visibility and logical tab sequence. Those were checked by hand
while building: every interactive element carries the shared `focus-ring`
utility, the chart columns and bar rows are reachable by keyboard, and the
hover readouts also fire on focus. That is a claim I can demonstrate rather
than a number I can cite.

## Reproducing

The stack must be running (`docker compose up -d`), then:

```powershell
npx lighthouse http://localhost:3000/dashboard `
  --only-categories=accessibility `
  --chrome-flags="--headless=new" `
  --output=html --output-path=./audits/lighthouse-dashboard-after
```

On a machine without Google Chrome, point Lighthouse at Edge first:
`$env:CHROME_PATH = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"`
