// Client-side E2E: retrieving and viewing a feed. Michael Teixeira.
//
// The read path from a subscriber's point of view. The RSS Client fetches
// /api/rss and parses the XML in the browser exactly as an external reader
// would, so this test covers the thing that makes the project an RSS server
// rather than just a website with an API.
import { test, expect } from "@playwright/test";
import { API_URL } from "../playwright.config";

test("loads a feed, renders its items, and switches between feeds", async ({
  page,
}) => {
  await page.goto("/rss-client");
  await expect(
    page.getByRole("heading", { name: "RSS Client", level: 1 })
  ).toBeVisible();

  // The channel heading only appears once the XML has been fetched and parsed.
  const channelHeading = page.locator("h2").first();
  await expect(channelHeading).toBeVisible();
  const firstChannel = await channelHeading.textContent();

  // Items render as headings within the channel; a feed that parsed but
  // produced nothing would pass a "page loaded" check and fail here.
  await expect(page.locator("h3").first()).toBeVisible();
  const firstItemCount = await page.locator("h3").count();
  expect(firstItemCount).toBeGreaterThan(0);

  // SWITCH FEEDS — pick the feed button that is not currently selected
  const feedButtons = page.getByRole("group", { name: "Subscribed feed" }).getByRole("button");
  await expect(feedButtons.first()).toBeVisible();

  const unselected = feedButtons.and(page.locator('[aria-pressed="false"]')).first();
  // Resolved to a fixed name *before* clicking. A locator defined by
  // aria-pressed="false" stops matching the moment the button is pressed, so
  // asserting on it afterwards silently re-resolves to a different button.
  const targetName = ((await unselected.textContent()) ?? "").trim();
  await unselected.click();

  // The selected button must now be the one just clicked, and the channel
  // heading must have changed to match.
  const target = page
    .getByRole("group", { name: "Subscribed feed" })
    .getByRole("button", { name: targetName });
  await expect(target).toHaveAttribute("aria-pressed", "true");
  await expect(channelHeading).not.toHaveText(firstChannel ?? "");
  await expect(page.locator("h3").first()).toBeVisible();
});

test("the underlying feed is valid RSS 2.0", async ({ request }) => {
  // What the client parses has to be a real feed, not merely something the
  // browser tolerated. Checked against the served XML directly.
  const response = await request.get(`${API_URL}/api/rss`);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("xml");

  const xml = await response.text();
  expect(xml).toContain('<rss version="2.0"');
  expect(xml).toContain("<channel>");
  expect(xml).toContain("<item>");
  // Every item needs a guid, or subscribers cannot tell a new entry from one
  // they have already seen.
  expect(xml).toContain("<guid");
});
