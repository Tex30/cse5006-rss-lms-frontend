import { posts, type Post } from "@/data/posts";

/** Newest-first, matching how a real RSS feed would typically be ordered. */
export function getAllPosts(): Post[] {
  return [...posts].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPostBySlug(slug: string): Post | undefined {
  return posts.find((p) => p.slug === slug);
}
