import { expect, expectNoConsoleErrors, test } from "./support/fixtures";
import { openVerse } from "./support/reader";

// Chrome's own pretend microphone, which beeps.
test.use({ permissions: ["microphone"], launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] } });

test("somebody records a verse and hears it back", async ({ page, consoleErrors }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener("playing", () => (document.documentElement.dataset.heard = this.currentSrc.split(":")[0]));
      return play.call(this);
    };
  });
  await page.goto("/mushaf/page/1");
  const panel = await openVerse(page, "1:2");
  await panel.getByRole("button", { name: "Record", exact: true }).click();
  await page.waitForTimeout(500);
  await panel.getByRole("button", { name: /^Recording/ }).click();
  await panel.getByRole("button", { name: "Play your take" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-heard", "blob");
  await panel.getByRole("button", { name: "Play the reciter" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-heard", "https");
  expectNoConsoleErrors(consoleErrors);
});
