// Data access for posts. Michael Teixeira.
//
// In Assessment 1 these functions read a local array. They now fetch from the
// RSS Server API instead — every page still calls the same two functions, so
// nothing downstream had to change.

export interface Post {
  id: string;
  title: string;
  author: string;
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
