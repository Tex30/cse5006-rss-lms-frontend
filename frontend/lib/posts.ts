// Data access for posts and feeds. Michael Teixeira.
//
// In Assessment 1 the read functions returned a local array. They now fetch
// from the RSS Server API instead — every page still calls the same functions,
// so nothing downstream had to change. The write functions below back the
// admin page.

export interface Feed {
  id: string;
  title: string;
  description: string;
  link: string;
  language: string;
  _count?: { posts: number };
}

/** A person who publishes posts — a record in its own right, not a string. */
export interface Author {
  id: string;
  name: string;
  email: string | null;
  _count?: { posts: number };
}

/**
 * Fields the admin form submits. `author` is the person's *name*: the API
 * resolves it to an Author record, so the form never has to know internal ids.
 */
export interface PostInput {
  title: string;
  author: string;
  description: string;
  content?: string;
  link: string;
  imageUrl?: string;
  category?: string;
  feedId: string;
}

export interface Post {
  id: string;
  title: string;
  /** Read back as the related record, not the name that was submitted. */
  author: Author;
  description: string;
  content: string | null;
  link: string;
  imageUrl: string | null;
  category: string | null;
  guid: string;
  publishedAt: string;
  feedId: string;
  feed?: { id: string; title: string };
}

/**
 * Server-rendered pages reach the API over the Docker network; the browser
 * reaches it through the published port on localhost. Falls back to the
 * public URL when running outside Docker.
 */
function apiBaseUrl(): string {
  if (typeof window === "undefined") {
    return (
      process.env.INTERNAL_API_URL ??
      process.env.NEXT_PUBLIC_API_URL ??
      "http://localhost:4080"
    );
  }
  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4080";
}

export async function getAllPosts(): Promise<Post[]> {
  try {
    const res = await fetch(`${apiBaseUrl()}/api/posts`, { cache: "no-store" });
    if (!res.ok) throw new Error(`API responded ${res.status}`);
    return (await res.json()) as Post[];
  } catch (error) {
    // A page with no posts is a better outcome than a crashed page, so the
    // caller renders an empty state instead of a 500.
    console.error("Failed to fetch posts:", error);
    return [];
  }
}

export async function getPostById(id: string): Promise<Post | null> {
  try {
    const res = await fetch(`${apiBaseUrl()}/api/posts?id=${encodeURIComponent(id)}`, {
      cache: "no-store",
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`API responded ${res.status}`);
    return (await res.json()) as Post;
  } catch (error) {
    console.error(`Failed to fetch post ${id}:`, error);
    return null;
  }
}

export async function getAllFeeds(): Promise<Feed[]> {
  try {
    const res = await fetch(`${apiBaseUrl()}/api/feeds`, { cache: "no-store" });
    if (!res.ok) throw new Error(`API responded ${res.status}`);
    return (await res.json()) as Feed[];
  } catch (error) {
    console.error("Failed to fetch feeds:", error);
    return [];
  }
}

/**
 * Write operations backing the admin page.
 *
 * Unlike the read functions, these deliberately throw on failure rather than
 * swallowing the error: a create or delete that silently does nothing is worse
 * than one that reports why, so the admin page catches and displays the
 * message the API actually returned.
 */
async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json();
    return body?.error ?? fallback;
  } catch {
    return fallback;
  }
}

export async function createPost(input: PostInput): Promise<Post> {
  const res = await fetch(`${apiBaseUrl()}/api/posts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await readError(res, "Could not create the post"));
  return (await res.json()) as Post;
}

export async function updatePost(
  id: string,
  input: Partial<PostInput>
): Promise<Post> {
  const res = await fetch(
    `${apiBaseUrl()}/api/posts?id=${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  );
  if (!res.ok) throw new Error(await readError(res, "Could not update the post"));
  return (await res.json()) as Post;
}

export async function deletePost(id: string): Promise<void> {
  const res = await fetch(
    `${apiBaseUrl()}/api/posts?id=${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  if (!res.ok) throw new Error(await readError(res, "Could not delete the post"));
}

/** Server status, surfaced in the UI so the frontend shows operational output. */
export async function getServerHealth(): Promise<{
  status: string;
  database: string;
  uptimeSeconds: number;
} | null> {
  try {
    const res = await fetch(`${apiBaseUrl()}/health`, { cache: "no-store" });
    return await res.json();
  } catch {
    return null;
  }
}

export async function getServerStats(): Promise<{
  totalRequests: number;
  feedStatistics: { feeds: number; posts: number };
} | null> {
  try {
    const res = await fetch(`${apiBaseUrl()}/count`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
