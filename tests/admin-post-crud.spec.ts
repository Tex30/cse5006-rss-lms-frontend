// Server-side E2E: publishing through the admin UI. Michael Teixeira.
//
// The write path a person actually uses: browser → admin form → frontend →
// API → Postgres, and back out again. Unlike feed-crud.spec.ts this goes
// through the interface, so it also proves the form is wired up, the success
// notice appears, and the table re-reads from the server afterwards.
import { test, expect } from "@playwright/test";
import { API_URL } from "../playwright.config";

// Unique per run, so a failed run that skips its own cleanup cannot collide
// with the next one.
const TITLE = `E2E Post ${Date.now()}`;
const EDITED_TITLE = `${TITLE} (edited)`;

/**
 * Titles go into row locators as regular expressions, so anything the title
 * contains must be matched literally. Without this, the brackets in "(edited)"
 * are read as a capture group and the pattern silently matches the wrong text.
 */
function rowMatching(title: string): RegExp {
  return new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
}

// The test deletes its own post as its final assertion, but an earlier failure
// would skip that and leave a row behind. This sweeps up anything this run
// created, so a failed test never pollutes the database the demo runs against.
test.afterAll(async ({ request }) => {
  const response = await request.get(`${API_URL}/api/posts`);
  if (!response.ok()) return;

  const posts: { id: string; title: string }[] = await response.json();
  for (const post of posts.filter((row) => row.title.startsWith(TITLE))) {
    await request.delete(`${API_URL}/api/posts?id=${post.id}`).catch(() => {});
  }
});

test("creates, edits and deletes a post through the admin page", async ({
  page,
}) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Admin", level: 1 })).toBeVisible();

  // Wait for the feed list to arrive — the submit button stays disabled until
  // there is a feed to publish into.
  const publish = page.getByRole("button", { name: "Publish post" });
  await expect(publish).toBeEnabled();

  // CREATE
  await page.getByLabel("Title").fill(TITLE);
  await page.getByLabel("Author").fill("Playwright");
  await page.getByLabel("Description").fill("Created by an end-to-end test.");
  await page.getByLabel("Link").fill("http://localhost:3000/e2e");
  await publish.click();

  await expect(page.getByText(`Published "${TITLE}"`)).toBeVisible();
  // The row appearing proves the page re-read the list from the API rather
  // than optimistically adding it to local state.
  const row = page.getByRole("row", { name: rowMatching(TITLE) });
  await expect(row).toBeVisible();

  // UPDATE
  await row.getByRole("button", { name: "Edit" }).click();
  await expect(page.getByRole("heading", { name: "Edit post" })).toBeVisible();
  // The form must be populated with the existing values, not blank.
  await expect(page.getByLabel("Title")).toHaveValue(TITLE);

  await page.getByLabel("Title").fill(EDITED_TITLE);
  await page.getByRole("button", { name: "Save changes" }).click();

  await expect(page.getByText(`Updated "${EDITED_TITLE}"`)).toBeVisible();
  await expect(
    page.getByRole("row", { name: rowMatching(EDITED_TITLE) })
  ).toBeVisible();

  // DELETE — two steps, because the UI asks for confirmation first
  const editedRow = page.getByRole("row", { name: rowMatching(EDITED_TITLE) });
  await editedRow.getByRole("button", { name: "Delete" }).click();
  await editedRow.getByRole("button", { name: "Confirm" }).click();

  await expect(page.getByText(`Deleted "${EDITED_TITLE}"`)).toBeVisible();
  await expect(
    page.getByRole("row", { name: rowMatching(EDITED_TITLE) })
  ).toHaveCount(0);

  // And it must still be gone after a full reload — proving the delete reached
  // the database rather than only the page's state.
  await page.reload();
  await expect(
    page.getByRole("row", { name: rowMatching(EDITED_TITLE) })
  ).toHaveCount(0);
});
