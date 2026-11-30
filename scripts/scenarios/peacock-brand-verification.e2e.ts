import { expect } from "e2e";

import { test, WEB } from "./t3.ts";

test("Peacock appears in the workspace header", WEB, async ({ t3, app, screen }) => {
  await t3.project("Demo");
  await t3.open();

  await expect(screen.getByRole("link", "Peacock home")).toBeVisible();
  await app.screenshot("peacock-workspace");
});
