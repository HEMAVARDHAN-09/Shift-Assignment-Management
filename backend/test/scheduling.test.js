const assert = require("node:assert/strict");
const test = require("node:test");
const { shiftsOverlap } = require("../src/services/scheduling");

test("overlapping time ranges are detected", () => {
  assert.equal(
    shiftsOverlap("2026-12-07T09:00:00Z", "2026-12-07T13:00:00Z", "2026-12-07T12:00:00Z", "2026-12-07T16:00:00Z"),
    true,
  );
});

test("adjacent shifts do not overlap", () => {
  assert.equal(
    shiftsOverlap("2026-12-07T09:00:00Z", "2026-12-07T13:00:00Z", "2026-12-07T13:00:00Z", "2026-12-07T16:00:00Z"),
    false,
  );
});

test("a shift fully inside another shift is rejected", () => {
  assert.equal(
    shiftsOverlap("2026-12-07T09:00:00Z", "2026-12-07T17:00:00Z", "2026-12-07T11:00:00Z", "2026-12-07T12:00:00Z"),
    true,
  );
});
