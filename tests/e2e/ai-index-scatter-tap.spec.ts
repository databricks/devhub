import { expect, test, type Page } from "@playwright/test";

// Every visible point of the cost-vs-quality chart, tapped at its center,
// opens its own tooltip, at a phone's width and on desktop, under All and each
// vendor filter (devhub#247 review: on a phone, tapping a point opened the
// overlapping point next to it). Read from the page, so it holds for any data.

const POINT = "#scatterChart ~ div button[aria-label*=', cost $']";

/** The visible points' labels and centers, in page coordinates. */
async function points(page: Page) {
  return page.$$eval(POINT, (buttons) =>
    buttons
      .filter((b) => (b as HTMLElement).style.display !== "none")
      .map((b) => {
        const r = b.getBoundingClientRect();
        const label = b.getAttribute("aria-label") ?? "";
        return {
          name: label
            .slice(label.indexOf(": ") + 2, label.indexOf(", cost $"))
            .replace(/^New: /, ""),
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
        };
      }),
  );
}

async function filters(page: Page): Promise<string[]> {
  const group = page
    .getByRole("group")
    .filter({ has: page.getByRole("button", { name: "OpenAI", exact: true }) });
  return group.getByRole("button").allTextContents();
}

for (const view of [
  { name: "phone", width: 390, height: 844, touch: true },
  { name: "desktop", width: 1280, height: 900, touch: false },
]) {
  test.describe(`AI Index scatter, ${view.name}`, () => {
    test.use({
      viewport: { width: view.width, height: view.height },
      hasTouch: view.touch,
      isMobile: view.touch,
    });

    test("a tap or click at each point's center opens that point", async ({
      page,
    }) => {
      await page.goto("/ai-index");
      const canvas = page.locator("#scatterChart");
      await canvas.scrollIntoViewIfNeeded();
      await expect(page.locator(POINT).first()).toBeAttached();
      const chips = (await filters(page)).map((t) => t.trim());
      expect(chips.length).toBeGreaterThan(1);
      const tooltip = page
        .locator("#scatterChart ~ [role=tooltip] div")
        .first();
      const press = async (name: string) => {
        const chip = page
          .getByRole("group")
          .filter({
            has: page.getByRole("button", { name: "OpenAI", exact: true }),
          })
          .getByRole("button", { name, exact: true });
        if (!view.touch) return chip.click();
        const box = await chip.boundingBox();
        if (!box) throw new Error(`no ${name} chip`);
        await page.touchscreen.tap(
          box.x + box.width / 2,
          box.y + box.height / 2,
        );
      };
      for (const chip of chips) {
        await press("All"); // chips toggle, so one vendor at a time
        if (chip !== "All") await press(chip);
        await canvas.scrollIntoViewIfNeeded();
        const pts = await points(page);
        expect(pts.length, chip).toBeGreaterThan(0);
        for (const p of pts) {
          if (view.touch) await page.touchscreen.tap(p.x, p.y);
          else await page.mouse.click(p.x, p.y);
          await expect(tooltip, `${chip}: ${p.name}`).toHaveText(p.name);
        }
      }
    });
  });
}
