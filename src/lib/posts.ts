// posts — data-access functions over the sample posts array. Michael Teixeira.
import { posts, type Post } from "@/data/posts";

export function getAllPosts(): Post[] {
  return [...posts].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPostById(id: number): Post | undefined {
  return posts.find((p) => p.id === id);
}
