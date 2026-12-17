import { expect, test } from "@playwright/test";

test("loads ShelterGraph placeholder page with visible map container", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "ShelterGraph" })).toBeVisible();

  const mapContainer = page.getByTestId("map-container");
  await expect(mapContainer).toBeVisible();
  const box = await mapContainer.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThan(200);
  expect(box!.height).toBeGreaterThan(200);
});
