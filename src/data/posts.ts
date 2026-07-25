export interface Post {
  id: number;
  title: string;
  date: string; // ISO date
  author: string;
  category: string;
  summary: string;
  content: string[]; // paragraphs
  tags: string[];
  imageUrl: string;
}

/**
 * PLACEHOLDER CONTENT.
 * Assessment 1 is frontend-only — there is no live RSS ingestion yet, so this
 * file stands in for the RSS Server's output using the blog-based structure
 * from Module 4 Part 2 (numeric `id`, `imageUrl` on every item — the same
 * fields the Workshop 4 Part 2 blog lab's `Blog` type uses). Swap this array
 * for the actual Module 4 Part 2 dataset (or your own sample set) before
 * submitting; every component reads through the `Post` type above, so the
 * UI needs no changes when you do.
 */
export const posts: Post[] = [
  {
    id: 1,
    title: "Welcome to RSS Hub",
    date: "2026-07-20",
    author: "Michael Teixeira",
    category: "Announcement",
    summary:
      "An introduction to the RSS Server & LMS project, and what to expect as it grows across the next two assessments.",
    content: [
      "RSS Hub is the frontend for a small system that will eventually pull articles from real RSS feeds and surface them inside La Trobe's LMS. This first stage is deliberately frontend-only: every post on this site is local sample content standing in for what a live feed will provide later.",
      "The goal for Assessment 1 was to get the interface right first — navigation, theming, responsiveness and accessibility — before any backend complexity is introduced. That ordering mirrors how a lot of real product teams work: agree on the shape of the data and the experience around it, then wire up the plumbing.",
      "Assessment 2 will introduce an actual RSS-parsing server. Because the frontend already treats every article as a typed Post object, connecting to real data should mean swapping the source of that array, not rebuilding the pages.",
    ],
    tags: ["announcement", "project"],
    imageUrl: "https://picsum.photos/seed/rss-hub-welcome/800/450",
  },
  {
    id: 2,
    title: "Designing for Quick Scanning",
    date: "2026-07-19",
    author: "Michael Teixeira",
    category: "Design",
    summary:
      "Why the feed page defaults to a card layout, and what changes when you switch to the compact list view.",
    content: [
      "Most people don't read a feed top to bottom — they scan titles, dates and a short summary, then commit to the two or three items worth opening. The card layout on the Feeds page is built around that behaviour: a category label, a bold title, one summary line, and a clear 'Read more' affordance.",
      "The list view trades summaries for density — useful once you already know roughly what you're looking for, or on a smaller screen where cards start to feel tall. Both views read from the same PostCard component with a layout prop, so there's one source of truth for how a post is rendered, not two diverging implementations.",
      "The view choice itself is saved to local storage, alongside theme and motion preferences, so returning visitors land back on whichever mode they left the site in.",
    ],
    tags: ["design", "ux"],
    imageUrl: "https://picsum.photos/seed/rss-hub-scanning/800/450",
  },
  {
    id: 3,
    title: "Theming Without the Flash",
    date: "2026-07-18",
    author: "Michael Teixeira",
    category: "Engineering",
    summary:
      "The small inline script that stops the page flashing light-then-dark on every reload.",
    content: [
      "A common dark-mode bug: the page renders once in the default theme, React hydrates, and only then does a useEffect flip the page to the user's actual saved theme — producing a visible flash on every reload.",
      "RSS Hub avoids this with a tiny script placed directly in <body>, ahead of the rest of the page. Because browsers execute <script> tags as they're parsed, it runs and sets the correct theme attribute on <html> before anything is painted, and before React ever hydrates.",
      "The same script also seeds the reduced-motion preference from the OS setting on a first visit, so a user who has already told their operating system they prefer less motion gets that respected immediately, without having to find the setting again on this site.",
    ],
    tags: ["engineering", "accessibility"],
    imageUrl: "https://picsum.photos/seed/rss-hub-theming/800/450",
  },
  {
    id: 4,
    title: "The Accessibility Checklist Behind This Build",
    date: "2026-07-17",
    author: "Michael Teixeira",
    category: "Accessibility",
    summary:
      "Colour contrast, keyboard navigation and ARIA choices made while building the interface — and why.",
    content: [
      "Every interactive control here is a real <button> or <a>, never a <div> with an onClick — that alone covers most default keyboard and screen-reader behaviour for free. The hamburger and kebab menus additionally expose aria-expanded and aria-haspopup so assistive tech announces their state.",
      "Colour choices were checked against WCAG AA contrast ratios in both themes — body text sits well above the 4.5:1 minimum, and the accent colour used for links and active states was picked specifically because it holds contrast on both a near-white and a near-black background rather than needing two unrelated colours per theme.",
      "The hide/show sections on the Home page use the native <details>/<summary> elements rather than a hand-rolled accordion — they get keyboard toggling, screen-reader state announcements and sensible default styling from the browser itself, which is one less place for an accessibility bug to hide.",
    ],
    tags: ["accessibility", "engineering"],
    imageUrl: "https://picsum.photos/seed/rss-hub-a11y/800/450",
  },
  {
    id: 5,
    title: "From RSS to LMS: The Bigger Picture",
    date: "2026-07-16",
    author: "Michael Teixeira",
    category: "Architecture",
    summary:
      "A walk through the three-stage pipeline this frontend is designed to sit in front of.",
    content: [
      "The end-to-end system has three stages. First, source feeds — the external blogs and news sites publishing RSS/Atom. Second, the RSS Server, arriving in Assessment 2, which will poll those feeds, parse and de-duplicate items, and normalise them into a consistent shape. Third, this frontend, displaying whatever the server hands it inside the LMS.",
      "Designing the frontend against a fixed Post shape now — rather than waiting for the real server — means the interface can be fully built, tested and polished before the riskiest, most backend-heavy part of the project even starts.",
      "It also makes the eventual integration a much smaller step: connect a fetch call where the sample array currently sits, and the cards, list view, breadcrumbs and detail pages should all continue working unchanged.",
    ],
    tags: ["architecture", "rss"],
    imageUrl: "https://picsum.photos/seed/rss-hub-pipeline/800/450",
  },
  {
    id: 6,
    title: "Notes on the Responsive Navigation",
    date: "2026-07-15",
    author: "Michael Teixeira",
    category: "Design",
    summary:
      "Why there are two menus — a hamburger and a kebab — instead of one, and what each is for.",
    content: [
      "On small screens the hamburger button collapses the entire navigation bar into a single control, because there isn't room to show every link at once. The three bars animate into an X via a CSS transform, which gives immediate visual feedback that the menu state changed.",
      "On larger screens, Home and Feeds — the two pages someone is likely to want constantly — stay visible as plain links. About and Settings, used far less often, live behind a small kebab menu instead of taking up permanent space in the bar. That split is a deliberate information-architecture choice: keep frequent actions one click away, keep infrequent ones reachable but out of the way.",
      "Both menus close on outside click and on Escape, and neither traps focus in a way that would strand a keyboard user — tabbing through either one lands back on the surrounding page once it closes.",
    ],
    tags: ["design", "navigation"],
    imageUrl: "https://picsum.photos/seed/rss-hub-navigation/800/450",
  },
];
