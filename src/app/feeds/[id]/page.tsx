import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import { getAllPosts, getPostById } from "@/lib/posts";

// Pre-renders every sample post at build time.
export function generateStaticParams() {
  return getAllPosts().map((p) => ({ id: String(p.id) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  // useParams()/route params always arrive as strings, even for a numeric
  // route segment — parseInt before comparing against the numeric `id` on
  // each Post (the exact gotcha the Module 4 Part 2 blog lab flags).
  const post = getPostById(parseInt(id, 10));
  return { title: post?.title ?? "Post not found" };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post = getPostById(parseInt(id, 10));
  if (!post) notFound();

  return (
    <>
      <Breadcrumbs override={post.title} />
      <article className="mx-auto w-full max-w-3xl px-4 py-10">
        {/* eslint-disable-next-line @next/next/no-img-element -- placeholder sample content from an external seed URL, not a local optimisable asset */}
        <img
          src={post.imageUrl}
          alt=""
          className="mb-6 h-64 w-full rounded-lg object-cover"
        />
        <p className="text-xs font-medium uppercase tracking-wide text-accent">
          {post.category}
        </p>
        <h1 className="mt-1 text-3xl font-bold text-foreground">{post.title}</h1>
        <p className="mt-2 text-sm text-muted">
          By {post.author} ·{" "}
          <time dateTime={post.date}>
            {new Date(post.date).toLocaleDateString("en-AU", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </time>
        </p>

        <div className="mt-6 max-w-none">
          {post.content.map((para, i) => (
            <p key={i} className="mb-4 leading-relaxed text-muted">
              {para}
            </p>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent"
            >
              #{tag}
            </span>
          ))}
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
