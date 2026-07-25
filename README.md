# RSS Hub — CSE5006 Assessment 1

A usability-focused React/Next.js frontend for an RSS Server feeding into an
LMS. This repository covers **Assessment 1 only**: the interface, navigation,
theming and accessibility layer. There is no backend or live RSS ingestion
yet — that arrives in Assessment 2.

- **Name:** Michael Daniel Teixeira
- **Student number:** `[YOUR STUDENT NUMBER]`
- **Subject:** CSE5006 — Cloud-Based Web Application, La Trobe University

## Stack

- [Next.js 16](https://nextjs.org) (App Router)
- React 19 + TypeScript
- Tailwind CSS v4

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts:

```bash
npm run build   # production build
npm run lint    # ESLint
```

## Pages

| Route            | Purpose                                                            |
| ----------------- | ------------------------------------------------------------------ |
| `/`               | Home — introduction, latest posts, RSS→LMS workflow explainer      |
| `/about`           | Project explanation, student details, video walkthrough            |
| `/feeds`           | All posts, switchable card/list view                               |
| `/feeds/[id]`      | Individual post detail page                                        |
| `/settings`        | Theme, feed layout and reduced-motion preferences                  |

## Architecture

```
src/
├── app/                 Next.js App Router pages
├── components/          Reusable UI: NavBar, Header, Footer, PostCard, ...
├── context/              PreferencesContext — theme/layout/motion state
├── data/                 posts.ts — sample content standing in for RSS
└── lib/                  posts.ts (data access) + theme-script.ts (no-flash theming)
```

**State management:** a single `PreferencesContext` (React Context +
`useState`) holds theme, feed layout and reduced-motion preferences, backed
by `localStorage`. An inline script (`lib/theme-script.ts`) runs before
hydration to apply the saved theme immediately, avoiding a flash of the
wrong theme on load.

**Content:** `data/posts.ts` is placeholder content in the blog-based
structure introduced in Module 4 Part 2 — the `Post` type shares Module 4
Part 2's `id`/`title`/`author`/`date`/`imageUrl` fields (plus `category`,
`summary`, `tags` for richer scanning/detail than the workshop's minimal
`Blog` type), and posts are addressed by numeric `id` the same way the
Workshop 4 Part 2 blog lab's `/blog/[id]` route does. Every page reads
through the typed `Post` interface, so Assessment 2 should only need to
swap the data source, not the UI.

> ⚠️ Before submitting: replace `data/posts.ts` with the actual Module 4
> Part 2 content (or your own finalised sample set), and fill in the real
> student number in `components/Footer.tsx` and `app/about/page.tsx`.

## Accessibility

- Semantic landmarks (`header`, `nav`, `main`, `footer`) and a skip-to-content link
- All interactive controls are real `<button>`/`<a>` elements — full keyboard support by default
- `aria-expanded`/`aria-haspopup`/`aria-current` on the hamburger, kebab menu and nav links
- Visible focus ring on `:focus-visible` only (no ring on mouse clicks)
- Hide/show sections use native `<details>`/`<summary>` for built-in keyboard + screen-reader support
- Theme colours checked for WCAG AA contrast in both light and dark mode
- User-controlled "reduce motion" setting, seeded from the OS-level `prefers-reduced-motion` on first visit

## Branches

- `main` — stable, always buildable
- `feature/theming` — theme system + dark mode
- `feature/navigation` — header, footer, hamburger/kebab nav, breadcrumbs
- `feature/feeds` — feed list, post detail pages, card/list layout
- `feature/settings` — settings page + preferences persistence
