// Author as a relation, and the shared validation layer. Michael Teixeira.
//
// Covers the two things Assessment 2 was marked down for: an author that was
// only ever a string on a post, and validation that checked a field was
// present and nothing more.
import { test, expect } from "@playwright/test";
import { API_URL } from "../playwright.config";

const FEED_ID = "00000000-0000-0000-0000-000000000001";
const AUTHOR_NAME = `E2E Author ${Date.now()}`;

/**
 * Deleting a post no longer removes its author, so test authors would
 * otherwise accumulate as empty rows in the database the demo runs against.
 *
 * Declared at file level rather than inside a describe block: a describe's
 * afterAll fires when that block finishes, which is *before* the later blocks
 * have created their authors. This runs once, last.
 *
 * Only zero-post authors are touched, and the API refuses to delete an author
 * who still has posts — so this cannot remove real data even if a name
 * collided.
 */
test.afterAll(async ({ request }) => {
  const response = await request.get(`${API_URL}/api/authors`);
  if (!response.ok()) return;

  const authors: { id: string; name: string; _count: { posts: number } }[] =
    await response.json();

  for (const author of authors) {
    const isTestAuthor =
      author.name === "Tester" ||
      author.name === "Playwright" ||
      author.name.startsWith("E2E Author");
    if (isTestAuthor && author._count.posts === 0) {
      await request.delete(`${API_URL}/api/authors?id=${author.id}`).catch(() => {});
    }
  }
});

test.describe("Authors", () => {
  const createdPosts: string[] = [];
  let authorId: string | null = null;

  test.afterAll(async ({ request }) => {
    for (const id of createdPosts) {
      await request.delete(`${API_URL}/api/posts?id=${id}`).catch(() => {});
    }
    if (authorId) {
      await request.delete(`${API_URL}/api/authors?id=${authorId}`).catch(() => {});
    }
  });

  test("two posts by the same name share one author record", async ({ request }) => {
    // This is the whole point of the relation: the name is stored once and
    // referenced, rather than copied onto every post.
    for (const suffix of ["first", "second"]) {
      const response = await request.post(`${API_URL}/api/posts`, {
        data: {
          title: `${AUTHOR_NAME} ${suffix}`,
          author: AUTHOR_NAME,
          description: "Created by an end-to-end test.",
          link: "http://localhost:3000/e2e",
          feedId: FEED_ID,
        },
      });
      expect(response.status()).toBe(201);
      const post = await response.json();
      createdPosts.push(post.id);
      // The response carries the related record, not the submitted string.
      expect(post.author.name).toBe(AUTHOR_NAME);
      expect(post.author.id).toBeTruthy();
      authorId = post.author.id;
    }

    const posts = await Promise.all(
      createdPosts.map(async (id) =>
        (await request.get(`${API_URL}/api/posts?id=${id}`)).json()
      )
    );
    expect(posts[0].author.id).toBe(posts[1].author.id);

    // And the author appears once in the collection, with both posts counted.
    const authors = await (await request.get(`${API_URL}/api/authors`)).json();
    const matching = authors.filter(
      (row: { name: string }) => row.name === AUTHOR_NAME
    );
    expect(matching).toHaveLength(1);
    expect(matching[0]._count.posts).toBe(2);
  });

  test("an author with published posts cannot be deleted", async ({ request }) => {
    // onDelete: Restrict in the schema — deleting a person must not quietly
    // delete their work.
    const response = await request.delete(`${API_URL}/api/authors?id=${authorId}`);
    expect(response.status()).toBe(409);
    expect((await response.json()).error).toContain("published posts");
  });

  test("author names are unique", async ({ request }) => {
    const response = await request.post(`${API_URL}/api/authors`, {
      data: { name: AUTHOR_NAME },
    });
    expect(response.status()).toBe(409);
  });
});

test.describe("Validation", () => {
  test("reports every invalid field at once", async ({ request }) => {
    // The Assessment 2 version returned a single message for the first
    // problem, so a caller with four mistakes needed four round trips.
    const response = await request.post(`${API_URL}/api/posts`, {
      data: {
        title: "",
        author: 123,
        description: "fine",
        link: "not-a-url",
        feedId: "not-a-uuid",
      },
    });
    expect(response.status()).toBe(400);

    const body = await response.json();
    expect(body.error).toBe("Validation failed");
    const fields = body.details.map((d: { field: string }) => d.field);
    expect(fields).toEqual(
      expect.arrayContaining(["title", "author", "link", "feedId"])
    );
  });

  test("rejects a javascript: URL", async ({ request }) => {
    // new URL() accepts this happily. Left unchecked it would be published
    // into the feed and rendered as a link by every subscriber.
    const response = await request.post(`${API_URL}/api/posts`, {
      data: {
        title: "Malicious link",
        author: "Tester",
        description: "Should never be stored.",
        link: "javascript:alert(1)",
        feedId: FEED_ID,
      },
    });
    expect(response.status()).toBe(400);
    expect((await response.json()).details[0].field).toBe("link");
  });

  test("enforces maximum lengths", async ({ request }) => {
    const response = await request.post(`${API_URL}/api/posts`, {
      data: {
        title: "x".repeat(201),
        author: "Tester",
        description: "Too long a title.",
        link: "http://localhost:3000",
        feedId: FEED_ID,
      },
    });
    expect(response.status()).toBe(400);
    expect((await response.json()).details[0].message).toContain("200 characters");
  });

  test("a partial update validates the fields it is given", async ({ request }) => {
    // PATCH must not become the soft way in: absent fields are skipped, but a
    // supplied one is checked exactly as strictly as on create.
    const created = await request.post(`${API_URL}/api/posts`, {
      data: {
        title: `Patch target ${Date.now()}`,
        author: "Tester",
        description: "Created to be patched.",
        link: "http://localhost:3000",
        feedId: FEED_ID,
      },
    });
    const post = await created.json();

    const bad = await request.patch(`${API_URL}/api/posts?id=${post.id}`, {
      data: { link: "javascript:alert(1)" },
    });
    expect(bad.status()).toBe(400);

    const good = await request.patch(`${API_URL}/api/posts?id=${post.id}`, {
      data: { title: "Patched title" },
    });
    expect(good.status()).toBe(200);
    expect((await good.json()).title).toBe("Patched title");

    await request.delete(`${API_URL}/api/posts?id=${post.id}`);
  });
});
