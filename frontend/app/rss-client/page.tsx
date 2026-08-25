// RSS Client — subscribes to the feeds published by the RSS Server. Michael Teixeira.
"use client";

import { useCallback, useEffect, useState } from "react";
import Breadcrumbs from "@/components/Breadcrumbs";
import { apiBaseUrl, browserBaseUrl } from "@/lib/api-url";

const API_URL = apiBaseUrl();
const ROTATE_SECONDS = 8;

interface FeedSummary {
  id: string;
  title: string;
}

interface RssItem {
  title: string;
  link: string;
  description: string;
  author: string;
  pubDate: string;
  category: string | null;
  imageUrl: string | null;
}

interface RssChannel {
  title: string;
  description: string;
  lastBuildDate: string;
  items: RssItem[];
}

/**
 * Parses the RSS document with the browser's own DOMParser — the same way any
 * standard feed reader would. Consuming the published XML rather than the JSON
 * API is the point: it proves the feed is genuinely valid, not just readable by
 * this project's own frontend.
 */
function parseRss(xml: string): RssChannel {
  const doc = new DOMParser().parseFromString(xml, "application/xml");

  if (doc.querySelector("parsererror")) {
    throw new Error("The server returned malformed XML");
  }

  const text = (parent: Element | Document, tag: string) =>
    parent.querySelector(tag)?.textContent?.trim() ?? "";

  const channel = doc.querySelector("channel");
  if (!channel) throw new Error("No <channel> element in the feed");

  const items = Array.from(doc.querySelectorAll("item")).map((node) => ({
    title: text(node, "title"),
    link: text(node, "link"),
    description: text(node, "description"),
    author: text(node, "author"),
    pubDate: text(node, "pubDate"),
    category: node.querySelector("category")?.textContent ?? null,
    imageUrl: node.querySelector("enclosure")?.getAttribute("url") ?? null,
  }));

  return {
    title: text(channel, "title"),
    description: text(channel, "description"),
    lastBuildDate: text(channel, "lastBuildDate"),
    items,
  };
}

export default function RssClientPage() {
  const [feeds, setFeeds] = useState<FeedSummary[]>([]);
  const [feedId, setFeedId] = useState<string | null>(null);
  const [channel, setChannel] = useState<RssChannel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);

  // Discovers which feeds the server publishes, then subscribes to one.
  // No state is set before the first await, so this is safe to call from
  // an effect without triggering a cascading render.
  const loadFeeds = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/feeds`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      const data: FeedSummary[] = await res.json();
      setFeeds(data);
      setFeedId((current) => current ?? data[0]?.id ?? null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach the server");
      setLoading(false);
    }
  }, []);

  const loadChannel = useCallback(async (id: string | null) => {
    try {
      const url = id ? `${API_URL}/api/rss?feedId=${id}` : `${API_URL}/api/rss`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      setChannel(parseRss(await res.text()));
      setFetchedAt(new Date().toLocaleTimeString("en-AU"));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load the feed");
      setChannel(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Discovering the server's feeds is a subscription to an external system,
    // which is what Effects are for. The lint rule flags any effect that
    // transitively sets state; here that's unavoidable and intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFeeds();
  }, [loadFeeds]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (feedId) loadChannel(feedId);
  }, [feedId, loadChannel]);

  // Cycles to the next published feed on a timer — the "rotate through feeds"
  // behaviour a reader subscribed to several channels would show. The updater
  // form reads the current feed without needing a ref.
  useEffect(() => {
    if (!rotating || feeds.length < 2) return;
    const timer = setInterval(() => {
      setFeedId((current) => {
        const index = feeds.findIndex((feed) => feed.id === current);
        return feeds[(index + 1) % feeds.length].id;
      });
    }, ROTATE_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [rotating, feeds]);

  const activeFeed = feeds.find((f) => f.id === feedId);

  return (
    <>
      <Breadcrumbs override="RSS Client" />
      <div className="mx-auto w-full max-w-5xl px-4 py-10">
        <h1 className="text-3xl font-bold text-foreground">RSS Client</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Subscribes to the feeds published by the RSS Server, fetching{" "}
          <code className="rounded bg-accent-soft px-1 py-0.5 text-sm text-accent">
            /api/rss
          </code>{" "}
          and parsing the XML in the browser — the same way any external reader
          would.
        </p>

        {feeds.length > 0 && (
          <div className="mt-6">
            <p id="feed-picker-label" className="text-xs font-medium text-muted">
              Subscribed feed
            </p>
            <div
              role="group"
              aria-labelledby="feed-picker-label"
              className="mt-2 flex flex-wrap gap-2"
            >
              {feeds.map((feed) => (
                <button
                  key={feed.id}
                  type="button"
                  aria-pressed={feed.id === feedId}
                  onClick={() => setFeedId(feed.id)}
                  className={`rounded-md border px-3 py-1.5 text-sm font-medium focus-ring ${
                    feed.id === feedId
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border text-muted hover:text-foreground"
                  }`}
                >
                  {feed.title}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => loadChannel(feedId)}
            disabled={loading}
            className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:opacity-50 focus-ring"
          >
            {loading ? "Fetching…" : "Refresh feed"}
          </button>

          {feeds.length > 1 && (
            <button
              type="button"
              aria-pressed={rotating}
              onClick={() => setRotating((on) => !on)}
              className={`rounded-md border px-4 py-2 text-sm font-medium focus-ring ${
                rotating
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border text-muted hover:text-foreground"
              }`}
            >
              {rotating ? `Rotating every ${ROTATE_SECONDS}s` : "Auto-rotate feeds"}
            </button>
          )}

          <a
            href={
              feedId
                ? `${browserBaseUrl()}/api/rss?feedId=${feedId}`
                : `${browserBaseUrl()}/api/rss`
            }
            target="_blank"
            rel="noopener noreferrer"
            className="rounded text-sm font-medium text-accent hover:underline focus-ring"
          >
            View raw XML →
          </a>

          {fetchedAt && (
            <span className="text-xs text-muted">Last fetched {fetchedAt}</span>
          )}
        </div>

        {loading && !channel && (
          <p className="mt-8 text-muted">Connecting to the RSS Server…</p>
        )}

        {error && (
          <div
            role="alert"
            className="mt-8 rounded-lg border border-red-500/40 bg-red-500/10 p-4"
          >
            <p className="font-semibold text-foreground">
              Could not reach the RSS Server
            </p>
            <p className="mt-1 text-sm text-muted">{error}</p>
            <p className="mt-2 text-xs text-muted">
              Check the API container is running: <code>docker compose ps</code>
            </p>
          </div>
        )}

        {channel && (
          <>
            <div className="mt-8 rounded-lg border border-border bg-surface p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-accent">
                Channel {activeFeed && `· ${feeds.indexOf(activeFeed) + 1} of ${feeds.length}`}
              </p>
              <h2 className="mt-1 text-xl font-semibold text-foreground">
                {channel.title}
              </h2>
              <p className="mt-1 text-sm text-muted">{channel.description}</p>
              <p className="mt-2 text-xs text-muted">
                {channel.items.length} items · last built {channel.lastBuildDate}
              </p>
            </div>

            <ul className="mt-6 space-y-4">
              {channel.items.map((item) => (
                <li
                  key={item.title + item.pubDate}
                  className="overflow-hidden rounded-lg border border-border bg-surface"
                >
                  <div className="flex gap-4 p-4">
                    {item.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt=""
                        className="hidden h-24 w-32 shrink-0 rounded object-cover sm:block"
                      />
                    )}
                    <div>
                      {item.category && (
                        <p className="text-xs font-medium uppercase tracking-wide text-accent">
                          {item.category}
                        </p>
                      )}
                      <h3 className="mt-1 text-lg font-semibold text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted">{item.description}</p>
                      <p className="mt-2 text-xs text-muted">
                        By {item.author} · {item.pubDate}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
