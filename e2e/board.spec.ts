import { expect, test, type Locator, type Page } from "@playwright/test";

async function dragCardToTarget(
  page: Page,
  card: Locator,
  target: Locator
) {
  const sourceBox = await card.boundingBox();
  const targetBox = await target.boundingBox();
  if (!sourceBox || !targetBox) {
    throw new Error("Missing bounding box for drag operation");
  }

  const startX = sourceBox.x + sourceBox.width / 2;
  const startY = sourceBox.y + sourceBox.height / 2;
  const endX = targetBox.x + targetBox.width / 2;
  const endY = targetBox.y + Math.min(targetBox.height / 2, 120);

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  // Exceed PointerSensor distance threshold (6px) cleanly
  await page.mouse.move(startX + 12, startY + 8, { steps: 4 });
  await page.mouse.move(endX, endY, { steps: 14 });
  await page.mouse.up();
}

test.describe("Meridian Kanban MVP", () => {
  test("renders five columns with dummy data and no extra search/archive chrome", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "Meridian" })).toBeVisible();
    for (const title of [
      "Backlog",
      "Ready",
      "In Progress",
      "In Review",
      "Done",
    ]) {
      await expect(page.getByRole("region", { name: title })).toBeVisible();
    }

    await expect(
      page.getByText("Audit mobile navigation touch targets")
    ).toBeVisible();
    await expect(page.getByText("Nadia Rahman").first()).toBeVisible();
    await expect(page.getByPlaceholder(/search/i)).toHaveCount(0);
    await expect(page.getByText(/archive/i)).toHaveCount(0);
  });

  test("switches cleanly between Day and Night modes", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("data-theme", "day");

    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
    // Verify night theme label flipped to "Day" (the switch-back label)
    await expect(page.getByTestId("theme-toggle")).toContainText("Day");

    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "day");
    await expect(page.getByTestId("theme-toggle")).toContainText("Night");
  });

  test("renames a fixed column inline and reverts blank input", async ({
    page,
  }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Rename Backlog" }).click();
    const input = page.getByLabel("Column name for Backlog");
    await input.fill("Incoming");
    await input.press("Enter");

    await expect(page.getByRole("region", { name: "Incoming" })).toBeVisible();

    await page.getByRole("button", { name: "Rename Incoming" }).click();
    const blankInput = page.getByLabel("Column name for Incoming");
    await blankInput.fill("   ");
    await blankInput.press("Enter");

    await expect(page.getByRole("region", { name: "Incoming" })).toBeVisible();
  });

  test("adds and deletes a card with title, details, and responsible person", async ({
    page,
  }) => {
    await page.goto("/");

    const readyCount = page.getByTestId("count-col-ready");
    await expect(readyCount).toHaveText("2");

    await page.getByRole("button", { name: "Add card to Ready" }).click();
    await page.getByLabel("Title").fill("Deploy telemetry exporter");
    await page
      .getByLabel("Details")
      .fill("Stream OpenTelemetry traces to staging collector.");
    await page.getByLabel("Responsible person").fill("Hamza Tariq");
    await page.getByRole("button", { name: "Create card" }).click();

    const readyCol = page.getByRole("region", { name: "Ready" });
    await expect(readyCol.getByText("Deploy telemetry exporter")).toBeVisible();
    await expect(
      readyCol.getByText("Stream OpenTelemetry traces to staging collector.")
    ).toBeVisible();
    await expect(readyCol.getByText("Hamza Tariq")).toBeVisible();
    await expect(readyCount).toHaveText("3");

    await page
      .getByRole("button", { name: "Delete Deploy telemetry exporter" })
      .click();
    await expect(
      readyCol.getByText("Deploy telemetry exporter")
    ).toHaveCount(0);
    await expect(readyCount).toHaveText("2");
  });

  test("drags a card between columns including into an empty column", async ({
    page,
  }) => {
    await page.goto("/");

    // Empty out "In Review" first so we also test dropping onto an empty column
    await page
      .getByRole("button", { name: "Delete Verify contrast ratios for night theme" })
      .click();
    await expect(page.getByTestId("count-col-review")).toHaveText("0");
    await expect(page.getByText("Drop card here")).toBeVisible();

    // Use .first() to avoid strict-mode violation when DragOverlay renders a second copy
    const cardToMove = page.getByTestId("card-card-1").first();
    const reviewDropzone = page.getByTestId("dropzone-col-review");

    await dragCardToTarget(page, cardToMove, reviewDropzone);

    await expect(page.getByTestId("count-col-backlog")).toHaveText("1");
    await expect(page.getByTestId("count-col-review")).toHaveText("1");
    await expect(
      page
        .getByRole("region", { name: "In Review" })
        .getByText("Audit mobile navigation touch targets")
    ).toBeVisible();

    // Wait for React to settle after the first drop before starting the second drag
    await expect(page.getByTestId("count-col-review")).toHaveText("1");
    await page.waitForTimeout(400);

    // Drag the card from In Review to Done (populated column)
    const movedCard = page.getByTestId("card-card-1").first();
    const doneDropzone = page.getByTestId("dropzone-col-done");
    await dragCardToTarget(page, movedCard, doneDropzone);

    await expect(page.getByTestId("count-col-review")).toHaveText("0");
    await expect(page.getByTestId("count-col-done")).toHaveText("3");
    await expect(
      page
        .getByRole("region", { name: "Done" })
        .getByText("Audit mobile navigation touch targets")
    ).toBeVisible();
  });

  test("resets in-memory state on page reload", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Rename Backlog" }).click();
    const input = page.getByLabel("Column name for Backlog");
    await input.fill("Temporary");
    await input.press("Enter");
    await expect(page.getByRole("region", { name: "Temporary" })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("region", { name: "Backlog" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Temporary" })).toHaveCount(0);
  });
});
