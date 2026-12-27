import { expect, it } from "vitest";
import { daysInARow } from "./streak";

const now = new Date(2026, 2, 1, 9);

it("counts up to today or yesterday", () => {
  expect(daysInARow(4, "2026-03-01", now)).toBe(4);
  expect(daysInARow(4, "2026-02-28", now)).toBe(4);
});

it("is over after a day without anything", () => {
  expect(daysInARow(4, "2026-02-27", now)).toBe(0);
  expect(daysInARow(0, "", now)).toBe(0);
});
