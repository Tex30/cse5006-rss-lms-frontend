// Admin portal — create, edit and delete posts against the RSS Server. Michael Teixeira.
//
// This is the write side of the application. Every action here maps to one of
// the API's CRUD endpoints, and anything published becomes part of the RSS
// feed the client consumes.
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import PostForm from "@/components/PostForm";
import {
  createPost,
  deletePost,
  getAllFeeds,
  getAllPosts,
  updatePost,
  type Feed,
  type Post,
  type PostInput,
} from "@/lib/posts";

type Notice = { kind: "success" | "error"; message: string };

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [editing, setEditing] = useState<Post | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [nextPosts, nextFeeds] = await Promise.all([
        getAllPosts(),
        getAllFeeds(),
      ]);
      setPosts(nextPosts);
      setFeeds(nextFeeds);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (input: PostInput) => {
    setBusy(true);
    setNotice(null);
    try {
      if (editing) {
        await updatePost(editing.id, input);
        setNotice({ kind: "success", message: `Updated "${input.title}"` });
        setEditing(null);
      } else {
        await createPost(input);
        setNotice({ kind: "success", message: `Published "${input.title}"` });
      }
      await load();
    } catch (error) {
      setNotice({
        kind: "error",
        message: error instanceof Error ? error.message : "Something went wrong",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (post: Post) => {
    setBusy(true);
    setNotice(null);
    try {
      await deletePost(post.id);
      setNotice({ kind: "success", message: `Deleted "${post.title}"` });
      if (editing?.id === post.id) setEditing(null);
      await load();
    } catch (error) {
      setNotice({
        kind: "error",
        message: error instanceof Error ? error.message : "Something went wrong",
      });
    } finally {
      setBusy(false);
      setConfirmingDelete(null);
    }
  };

  return (
    <>
      <Breadcrumbs />
      <div className="mx-auto w-full max-w-5xl px-4 py-10">
        <h1 className="text-3xl font-bold text-foreground">Admin</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Manage the content the RSS Server publishes. Anything created here is
          stored in the database, appears on{" "}
          <Link href="/feeds" className="rounded text-accent hover:underline focus-ring">
            Feeds
          </Link>
          , and is included in the feed the{" "}
          <Link href="/rss-client" className="rounded text-accent hover:underline focus-ring">
            RSS Client
          </Link>{" "}
          subscribes to.
        </p>

        {/* Announced to screen readers as results come back, not just shown. */}
        <div aria-live="polite">
          {notice && (
            <div
              className={`mt-6 rounded-lg border p-4 text-sm ${
                notice.kind === "success"
                  ? "border-green-500/40 bg-green-500/10"
                  : "border-red-500/40 bg-red-500/10"
              }`}
            >
              <span className="font-medium text-foreground">
                {notice.kind === "success" ? "Success" : "Error"}
              </span>
              <span className="text-muted"> — {notice.message}</span>
            </div>
          )}
        </div>

        <div className="mt-6">
          {/* Keying on the post being edited remounts the form, which resets
              its fields to the right values without an Effect. */}
          <PostForm
            key={editing?.id ?? "new"}
            feeds={feeds}
            editing={editing}
            busy={busy}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(null)}
          />
        </div>

        <h2 className="mt-10 text-lg font-semibold text-foreground">
          Published posts{" "}
          <span className="font-normal text-muted">({posts.length})</span>
        </h2>

        {loading && <p className="mt-4 text-muted">Loading…</p>}

        {!loading && posts.length === 0 && (
          <div className="mt-4 rounded-lg border border-border bg-surface p-8 text-center">
            <p className="font-medium text-foreground">No posts yet</p>
            <p className="mt-1 text-sm text-muted">
              Publish one above, or check the RSS Server is running.
            </p>
          </div>
        )}

        {posts.length > 0 && (
          <div className="mt-4 overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface">
                <tr>
                  <th className="px-4 py-3 font-semibold text-foreground">Title</th>
                  <th className="px-4 py-3 font-semibold text-foreground">Author</th>
                  <th className="px-4 py-3 font-semibold text-foreground">Published</th>
                  <th className="px-4 py-3 text-right font-semibold text-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.id} className="border-t border-border">
                    <td className="px-4 py-3 text-foreground">
                      {post.title}
                      {post.category && (
                        <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">
                          {post.category}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted">{post.author}</td>
                    <td className="px-4 py-3 text-muted">
                      {formatDate(post.publishedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {confirmingDelete === post.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDelete(post)}
                              disabled={busy}
                              className="rounded-md bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 focus-ring"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmingDelete(null)}
                              className="rounded-md border border-border px-3 py-1 text-xs font-medium text-muted hover:text-foreground focus-ring"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(post);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              disabled={busy}
                              className="rounded-md border border-border px-3 py-1 text-xs font-medium text-muted hover:text-foreground disabled:opacity-50 focus-ring"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmingDelete(post.id)}
                              disabled={busy}
                              className="rounded-md border border-border px-3 py-1 text-xs font-medium text-red-500 hover:text-red-400 disabled:opacity-50 focus-ring"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
