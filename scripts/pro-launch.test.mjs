import assert from "node:assert/strict";
import { test } from "node:test";
import { proLaunch } from "../lib/pro-launch.ts";

const at = (month, day, hour = 12) => new Date(2027, month - 1, day, hour);

test("before checkout opens there is no date and no day has passed", () => {
  assert.deepEqual(proLaunch("", at(1, 20)), { phase: "soon", daysLeft: 30 });
});

test("the opening day is the first of 30", () => {
  const launch = { phase: "launch", daysLeft: 30, lastDay: "February 3", nextDay: "February 4" };
  assert.deepEqual(proLaunch("2027-01-05", at(1, 5, 0)), launch);
  assert.deepEqual(proLaunch("2027-01-05", at(1, 5, 23)), launch);
  assert.deepEqual(proLaunch("2027-01-05"), launch);
});

test("a visitor whose calendar is a day behind still sees 30 days", () => {
  assert.equal(proLaunch("2027-01-05", at(1, 4)).daysLeft, 30);
});

test("the last day still has the launch price, and the next one does not", () => {
  assert.equal(proLaunch("2027-01-05", at(1, 23)).daysLeft, 12);
  assert.equal(proLaunch("2027-01-05", at(2, 3, 23)).daysLeft, 1);
  assert.deepEqual(proLaunch("2027-01-05", at(2, 4, 0)), { phase: "after", daysLeft: 0 });
});

test("a clock change inside the 30 days does not move the end", () => {
  assert.equal(proLaunch("2027-03-01", at(3, 30, 0)).daysLeft, 1);
  assert.equal(proLaunch("2027-03-01", at(3, 31, 0)).phase, "after");
});
