# Design Justification — RSS Hub (CSE5006 Assessment 1)

> **Note on AI use:** this draft was produced with AI assistance (permitted
> under this assessment's "Full AI" policy) and is written to be read aloud
> or adapted as narration for the video walkthrough. Read it critically,
> rewrite anything that doesn't sound like you, and cut/expand sections to
> land close to 1,200 words once you've added your own voice. Submit the AI
> acknowledgement alongside it.

## Design decisions

RSS Hub's job in this assessment is narrow on purpose: give an RSS-to-LMS
pipeline a frontend before the pipeline itself exists. That constraint drove
almost every decision. Rather than building generic "blog theme" pages, I
designed around a single question — what will this interface need to do
once real RSS items start arriving in Assessment 2? — and then built the
simplest version of that today, using local sample content shaped like the
blog data from Module 4 Part 2.

The four required pages map onto four distinct jobs: Home orients a new
visitor and previews the feed, About explains scope and links the video
walkthrough, Feeds is the actual content surface, and Settings exposes the
handful of preferences a returning user would want remembered. I resisted
the temptation to add more pages than the brief asked for — a fifth "search"
or "categories" page would have diluted the interface this assessment is
meant to demonstrate, without any real content behind it yet to justify the
extra surface area.

The colour and type system is a single accent colour (indigo) layered over
neutral greys, defined once as CSS custom properties and re-used for every
themed element — links, active nav states, badges, focus rings. Using one
accent rather than a small palette keeps the interface visually calm and
makes "what's interactive" instantly scannable: if it's indigo, you can
click it. Both the light and dark variants of that accent were chosen
specifically to clear WCAG AA contrast against their respective
backgrounds, rather than picking a colour that looked right and hoping.

## Component structure and scalability

Every page is a thin composition of shared components rather than
page-specific markup: `PostCard` renders a post whether it's on the Home
page's "latest three" preview or the full Feeds list; `Breadcrumbs` derives
its trail from the current URL automatically, so a new page under `/feeds`
or elsewhere gets working breadcrumbs for free; `HideShowSection` is generic
enough that it's used for the RSS→LMS workflow explainer today but could
just as easily hold FAQ content or settings help text later without a new
component.

State lives in one place: `PreferencesContext`, a React Context wrapping the
whole app, holds theme, feed layout and reduced-motion preferences. Centralising
these avoids prop-drilling a theme value through five layers of components,
and — more importantly for scalability — it's the one place Assessment 2
or 3 would extend if new preferences show up (a "posts per page" setting,
a saved-articles list, a notification toggle) without touching every
consumer.

The data layer is intentionally decoupled from the pages that render it.
`data/posts.ts` exports an array of typed `Post` objects; `lib/posts.ts`
exposes `getAllPosts()` and `getPostBySlug()`. No page imports the raw array
directly. That indirection is the whole point: when Assessment 2 replaces
local sample data with a real RSS Server response, only `lib/posts.ts`
needs to change — from returning a static array to calling an API route —
and every page, component and type stays untouched. That's the difference
between a demo that happens to work and a frontend built to be extended.

## UX considerations and improvements

The interface is built for scanning, not reading top-to-bottom. Feed cards
lead with a category label and bold title, one summary line, and a clear
"Read more" affordance — enough to decide whether an item is worth opening
without committing to it. A card/list toggle on the Feeds page lets a
returning user trade that summary line for density once they already know
roughly what they're looking for; the choice persists across visits via
`localStorage`, so it's a decision made once, not every session.

Navigation follows a frequency-of-use split rather than treating every link
as equally important. Home and Feeds — the pages someone actually returns to
— stay visible as plain links on desktop. About and Settings, used rarely,
live behind a compact kebab menu instead of permanently occupying bar space.
On mobile, where there's no room for two separate affordances, everything
collapses into one hamburger menu whose three bars animate into an X on
open — a small but deliberate piece of feedback that the tap registered,
which matters more on touch devices where there's no hover state to lean on.

Theming avoids the common flash-of-wrong-theme bug by running a small inline
script before React hydrates, reading the saved theme (or the OS preference,
on a first visit) and applying it immediately. It's a detail a user would
only notice by its absence — but a page that flickers from light to dark on
every reload reads as unpolished in a way that undermines trust in the rest
of the interface.

## Trade-offs

Everything here optimises for a small, well-defined content set — six
sample posts, four pages, no pagination, no search. That's the right choice
for this assessment, but it's a real trade-off: `getAllPosts()` returns and
sorts the entire array in memory, which would need to become a paginated or
server-side query once a real feed could hold hundreds of items. I chose not
to build that infrastructure now, since building it against fake data risks
designing it wrong for whatever shape the real RSS Server ends up returning
in Assessment 2 — better to get the pagination contract right once, against
real constraints, than to guess twice.

Similarly, the "reduce motion" and card/list settings are deliberately
simple booleans and enums rather than a fuller preferences system with
per-device sync or account storage — `localStorage` is the right amount of
persistence for a single-browser, no-login frontend, and adding a backend
just to store three settings would have been solving a problem this
assessment doesn't have yet.

## Supporting the RSS Server and LMS use case

Every structural decision above points at the same target: an interface
that a real RSS Server can be plugged into with minimal disruption. The
`Post` type is deliberately generic — title, date, author, category,
summary, body, tags — because that's roughly what any RSS/Atom item
normalises to, not just what Module 4 Part 2's sample data happens to
contain. The card and list views, the detail page, and the breadcrumb trail
were all built against that type rather than against the specific sample
content, so when Assessment 2's server starts returning real feed items in
the same shape, the frontend built here should need no redesign — only a
data source swap. That was the brief for this stage, and it's what this
submission is built to deliver.
