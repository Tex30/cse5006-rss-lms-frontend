// PostForm — controlled form used for both creating and editing posts. Michael Teixeira.
//
// One form serving two modes, following the pattern from the Module 4 lab:
// a null `editing` prop means "create", anything else means "update that post".
"use client";

import { useState } from "react";
import type { Feed, Post, PostInput } from "@/lib/posts";

const EMPTY: PostInput = {
  title: "",
  author: "",
  description: "",
  content: "",
  link: "",
  imageUrl: "",
  category: "",
  feedId: "",
};

function initialValues(editing: Post | null): PostInput {
  if (!editing) return EMPTY;
  return {
    title: editing.title,
    author: editing.author.name,
    description: editing.description,
    content: editing.content ?? "",
    link: editing.link,
    imageUrl: editing.imageUrl ?? "",
    category: editing.category ?? "",
    feedId: editing.feedId,
  };
}

export default function PostForm({
  feeds,
  editing,
  busy,
  onSubmit,
  onCancel,
}: {
  feeds: Feed[];
  editing: Post | null;
  busy: boolean;
  onSubmit: (input: PostInput) => void;
  onCancel: () => void;
}) {
  // Seeded once per mount. The parent remounts this form (via a changing key)
  // when switching between create and edit, which is React's recommended way
  // to reset state on a prop change — no Effect needed.
  const [values, setValues] = useState<PostInput>(() => initialValues(editing));

  // Feeds arrive asynchronously, so rather than storing a default once they
  // load, the effective feed is derived at render time.
  const selectedFeedId = values.feedId || feeds[0]?.id || "";

  const set = (field: keyof PostInput) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  const inputClass =
    "mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-ring";

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ ...values, feedId: selectedFeedId });
      }}
      className="rounded-lg border border-border bg-surface p-5"
    >
      <h2 className="text-lg font-semibold text-foreground">
        {editing ? "Edit post" : "New post"}
      </h2>
      <p className="mt-1 text-sm text-muted">
        {editing
          ? "Saving sends a PATCH request to the RSS Server."
          : "Publishing sends a POST request to the RSS Server."}
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium text-foreground">Title</span>
          <input
            required
            value={values.title}
            onChange={(e) => set("title")(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-foreground">Author</span>
          <input
            required
            value={values.author}
            onChange={(e) => set("author")(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block text-sm sm:col-span-2">
          <span className="font-medium text-foreground">Description</span>
          <textarea
            required
            rows={2}
            value={values.description}
            onChange={(e) => set("description")(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block text-sm sm:col-span-2">
          <span className="font-medium text-foreground">
            Content <span className="font-normal text-muted">(optional)</span>
          </span>
          <textarea
            rows={3}
            value={values.content}
            onChange={(e) => set("content")(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-foreground">Link</span>
          <input
            required
            type="url"
            value={values.link}
            onChange={(e) => set("link")(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-foreground">
            Image URL <span className="font-normal text-muted">(optional)</span>
          </span>
          <input
            type="url"
            value={values.imageUrl}
            onChange={(e) => set("imageUrl")(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-foreground">
            Category <span className="font-normal text-muted">(optional)</span>
          </span>
          <input
            value={values.category}
            onChange={(e) => set("category")(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-foreground">Feed</span>
          <select
            required
            value={selectedFeedId}
            onChange={(e) => set("feedId")(e.target.value)}
            className={inputClass}
          >
            {feeds.length === 0 && <option value="">No feeds available</option>}
            {feeds.map((feed) => (
              <option key={feed.id} value={feed.id}>
                {feed.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={busy || feeds.length === 0}
          className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:opacity-50 focus-ring"
        >
          {busy ? "Saving…" : editing ? "Save changes" : "Publish post"}
        </button>
        {editing && (
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-md border border-border px-4 py-2 text-sm font-medium text-muted hover:text-foreground disabled:opacity-50 focus-ring"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
