// Post detail page — dynamic route resolved by id from the API. Michael Teixeira.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import { getPostById } from "@/lib/posts";

// Rendered on demand rather than pre-generated: posts now live in a database
// that changes at runtime, so the set of valid ids isn't known at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await getPostById(id);
  return { title: post?.title ?? "Post not found" };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post = await getPostById(id);
  if (!post) notFound();

  return (
    <>
      <Breadcrumbs override={post.title} />
      <article className="mx-auto w-full max-w-3xl px-4 py-10">
        {post.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.imageUrl}
            alt=""
            className="mb-6 h-64 w-full rounded-lg object-cover"
          />
        )}
        {post.category && (
          <p className="text-xs font-medium uppercase tracking-wide text-accent">
            {post.category}
          </p>
        )}
        <h1 className="mt-1 text-3xl font-bold text-foreground">{post.title}</h1>
        <p className="mt-2 text-sm text-muted">
          By {post.author.name} ·{" "}
          <time dateTime={post.publishedAt}>
            {new Date(post.publishedAt).toLocaleDateString("en-AU", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </time>
        </p>

        <div className="mt-6 max-w-none">
          <p className="mb-4 leading-relaxed text-muted">{post.description}</p>
          {post.content && (
            <p className="mb-4 leading-relaxed text-muted">{post.content}</p>
          )}
        </div>

        <div className="mt-8 rounded-lg border border-border bg-surface p-4 text-xs text-muted">
          <p>
            Served from the database via{" "}
            <code className="rounded bg-accent-soft px-1 py-0.5 text-accent">
              GET /api/posts?id={post.id}
            </code>
          </p>
          <p className="mt-1">
            Feed: {post.feed?.title ?? post.feedId} · guid: {post.guid}
          </p>
        </div>

        <Link
          href="/feeds"
          className="mt-8 inline-block rounded text-sm font-medium text-accent hover:underline focus-ring"
        >
          ← Back to all feeds
        </Link>
      </article>
    </>
  );
}
