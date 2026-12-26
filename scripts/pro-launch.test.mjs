import assert from "node:assert/strict";
import { test } from "node:test";
import { launchToday, proLaunch } from "../lib/pro-launch.ts";

const at = (time) => launchToday(Date.parse(time));

test("before checkout opens there is no date and no day has passed", () => {
  assert.deepEqual(proLaunch("", at("2027-01-20T15:00Z")), { phase: "soon", daysLeft: 30 });
});

test("the opening day is the first of 30", () => {
  const launch = { phase: "launch", daysLeft: 30, lastDay: "February 3", nextDay: "February 4" };
  assert.deepEqual(proLaunch("2027-01-05", at("2027-01-05T00:00Z")), launch);
  assert.deepEqual(proLaunch("2027-01-05", at("2027-01-05T12:00Z")), launch);
  assert.deepEqual(proLaunch("2027-01-05", at("2027-01-06T11:59Z")), launch);
});

test("a strip goes empty at 12:00 UTC", () => {
  assert.equal(proLaunch("2027-01-05", at("2027-01-23T11:59Z")).daysLeft, 13);
  assert.equal(proLaunch("2027-01-05", at("2027-01-23T12:00Z")).daysLeft, 12);
});

test("the launch price lasts until February 3 has ended in every time zone", () => {
  assert.equal(proLaunch("2027-01-05", at("2027-02-03T23:59-12:00")).daysLeft, 1);
  assert.deepEqual(proLaunch("2027-01-05", at("2027-02-04T00:00-12:00")), {
    phase: "after",
    daysLeft: 0,
  });
});
