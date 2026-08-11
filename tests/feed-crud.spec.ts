// Server-side E2E: the full CRUD lifecycle of a feed. Michael Teixeira.
//
// Drives the API directly rather than through a browser, because a feed's
// create/update/delete lifecycle is a server concern — there is no feed
// management screen, and inventing one just to have something to click would
// be testing a fiction.
//
// Each step asserts the *state that resulted*, not merely that the call
// returned 200. A delete that responds 200 but leaves the row behind is a bug
// this test would still catch, because the read afterwards expects a 404.
import { test, expect } from "@playwright/test";
import { API_URL } from "../playwright.config";

test.describe("Feed CRUD through the API", () => {
  // Held between steps so the delete at the end can clean up after itself even
  // if an assertion in the middle fails.
  let feedId: string | null = null;

  test.afterAll(async ({ request }) => {
    if (feedId) {
      await request.delete(`${API_URL}/api/feeds?id=${feedId}`).catch(() => {});
    }
  });

  test("creates, reads, updates and deletes a feed", async ({ request }) => {
    // CREATE
    const created = await request.post(`${API_URL}/api/feeds`, {
      data: {
        title: "Playwright Test Feed",
        description: "Created by an automated end-to-end test.",
        link: "http://localhost:3000",
      },
    });
    expect(created.status()).toBe(201);

    const feed = await created.json();
    feedId = feed.id;
    expect(feed.title).toBe("Playwright Test Feed");
    // The API assigns these, not the caller.
    expect(feed.id).toBeTruthy();
    expect(feed.language).toBe("en-au");

    // READ — the feed must actually be in the collection, not just echoed back
    const list = await request.get(`${API_URL}/api/feeds`);
    expect(list.status()).toBe(200);
    const feeds = await list.json();
    expect(feeds.some((row: { id: string }) => row.id === feedId)).toBe(true);

    // UPDATE
    const updated = await request.patch(`${API_URL}/api/feeds?id=${feedId}`, {
      data: { description: "Updated by the same test." },
    });
    expect(updated.status()).toBe(200);
    expect((await updated.json()).description).toBe("Updated by the same test.");

    // The change must have persisted, not just been returned
    const reread = await request.get(`${API_URL}/api/feeds`);
    const persisted = (await reread.json()).find(
      (row: { id: string }) => row.id === feedId
    );
    expect(persisted.description).toBe("Updated by the same test.");

    // DELETE
    const deleted = await request.delete(`${API_URL}/api/feeds?id=${feedId}`);
    expect(deleted.status()).toBe(200);

    // And it must be gone
    const after = await request.get(`${API_URL}/api/feeds`);
    const remaining = await after.json();
    expect(remaining.some((row: { id: string }) => row.id === feedId)).toBe(false);

    feedId = null;
  });

  test("rejects a feed with no title", async ({ request }) => {
    // The failure path matters as much as the happy one: a validation error
    // must be a 400, not a 500 and not a silently-created row.
    const response = await request.post(`${API_URL}/api/feeds`, {
      data: { description: "No title supplied." },
    });
    expect(response.status()).toBe(400);
  });
});
