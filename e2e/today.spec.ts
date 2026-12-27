import { day, expect, expectNoConsoleErrors, review, seedProgress, test } from "./support/fixtures";

// A verse that's known and was never gone over is new and due. One that comes back within 21 days was learned
// lately, and after that it has been known for long.
const lately = () => review(-1, { every: 7 });
const long = () => review(-1, { every: 30 });
const all = (keys: string[], one: () => object) => Object.fromEntries(keys.map((key) => [key, one()]));

test("what's due says how much of it is new, and the first page says it too", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "2:3", "2:4"], memorizationReviews: { "2:3": lately(), "2:4": long() } });
  await page.goto("/memorize");
  await expect(page.getByText("3 verses to go over today: 1 new or forgotten, 1 you learned lately and 1 you’ve known for long.")).toBeVisible();
  await page.goto("/progress");
  await expect(page.getByText("To go over today: 3.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("3 verses to go over today.")).toBeVisible();
  await page.getByRole("link", { name: "Go over them" }).click();
  await expect(page.getByText("1 of 3")).toBeVisible();
  expectNoConsoleErrors(consoleErrors);
});

test("verses that aren't new all come, however many there are", async ({ page, context }) => {
  // More than the five new verses allowed a day, but none of these are new.
  const recent = ["2:3", "2:4", "2:5", "2:6"];
  const old = ["2:8", "2:14", "2:27"];
  await seedProgress(context, { memorizedVerses: [...recent, ...old], memorizationReviews: { ...all(recent, lately), ...all(old, long) } });
  await page.goto("/memorize");
  await expect(page.getByText("7 verses to go over today: 4 you learned lately and 3 you’ve known for long.")).toBeVisible();
});

test("new verses come five a day", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:2", "1:3", "1:4", "1:5", "1:6", "1:7"] });
  await page.goto("/memorize");
  await expect(page.getByText("5 verses to go over today: 5 new or forgotten.")).toBeVisible();
  await expect(page.getByText("Another 2 verses are new or forgotten, and you take on 5 of those a day.")).toBeVisible();

  // Five verses and it's over, though seven are due.
  await page.getByRole("link", { name: "Start" }).click();
  for (let i = 0; i < 5; i++) {
    await page.getByRole("button", { name: "Show the verse" }).click();
    await page.keyboard.press("3");
  }
  await expect(page.getByText("You went over 5 verses.")).toBeVisible();
  expectNoConsoleErrors(consoleErrors);
});

test("once the day's new verses are done there's no way into an empty round", async ({ page, context, consoleErrors }) => {
  const verses = ["1:1", "1:2", "1:3", "1:4", "1:5", "1:6", "1:7", "2:2"];
  await seedProgress(context, { memorizedVerses: verses, dailyNewVersesTracking: { date: day(), count: 5 } });
  await page.goto("/memorize");
  await expect(page.getByText("You’ve gone over today’s new verses. Another 8 verses wait for the next days.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Start" })).toHaveCount(0);

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "The nine lessons" })).toBeVisible();
  await expect(page.getByText(/to go over today/)).toHaveCount(0);

  await page.goto("/memorize/revise");
  await expect(page.getByText("There’s nothing to go over today.")).toBeVisible();
  expectNoConsoleErrors(consoleErrors);
});

test("none of this needs permission for notifications, and only the installed app offers a reminder", async ({ page, context }) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:2", "1:3"] });
  await page.goto("/memorize");
  expect(await page.evaluate(() => (typeof Notification === "undefined" ? "none" : Notification.permission))).not.toBe("granted");
  await expect(page.getByText(/^3 verses to go over today/)).toBeVisible();

  await page.goto("/settings");
  await expect(page.getByRole("checkbox", { name: /vowel marks/ })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Remind me when verses are due" })).toHaveCount(0);
});

test("the days in a row of going over verses aren't those of the quizzes", async ({ page, context }) => {
  await seedProgress(context, {
    memorizedVerses: ["1:1"],
    memorizationStreak: { currentStreak: 4, longestStreak: 9, lastRevisionDate: day() },
    streaks: { currentStreak: 2, longestStreak: 2, lastPracticeDate: day() },
  });
  await page.goto("/memorize");
  await expect(page.getByText("You’ve gone over something for 4 days without a break. Your longest run is 9 days.")).toBeVisible();
  await page.goto("/progress");
  await expect(page.getByText("You’ve practised for 2 days without a break.")).toBeVisible();
});
