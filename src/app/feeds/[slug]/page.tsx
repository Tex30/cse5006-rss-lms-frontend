import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import { getAllPosts, getPostBySlug } from "@/lib/posts";

// Pre-renders every sample post at build time.
export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  return { title: post?.title ?? "Post not found" };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  return (
    <>
      <Breadcrumbs override={post.title} />
      <article className="mx-auto w-full max-w-3xl px-4 py-10">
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
