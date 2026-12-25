import assert from "node:assert/strict";
import { test } from "node:test";
import {
  linkTimeLeft,
  mailboxesFor,
  readSentLink,
  sentLinkCookie,
} from "../src/account/sent-link.ts";
import { slotsFrom, tokenSlots } from "../src/account/ui/slots.ts";

test("a sent link survives the trip through its cookie", () => {
  const link = { email: "a+b;c@example.com", at: 1_700_000_000_000, sends: 2 };
  const pair = sentLinkCookie(link, true).split("; ")[0];
  assert.deepEqual(readSentLink(`other=1; ${pair}; last=2`), link);
  assert.match(sentLinkCookie(link, true), /HttpOnly.*Secure/);
  assert.doesNotMatch(sentLinkCookie(link, false), /Secure/);
  assert.match(sentLinkCookie(null, true), /^animata_link=; .*Max-Age=0/);
});

test("a cookie that was tampered with is ignored", () => {
  for (const value of ["", "x", "1.1.nobody", "1.1.%E0%A4%A", "a.1.a%40b.co", "1..a%40b.co"])
    assert.equal(readSentLink(`animata_link=${value}`), null, value);
  assert.equal(readSentLink(null), null);
});

test("a link has ten minutes, whatever time the cookie claims", () => {
  assert.equal(linkTimeLeft(1000, 1000), 600_000);
  assert.equal(linkTimeLeft(1000, 541_000), 60_000);
  assert.equal(linkTimeLeft(1000, 9_000_000), 0);
  assert.equal(linkTimeLeft(9_000_000, 1000), 600_000);
});

test("the inbox an address belongs to is offered first", () => {
  const names = (email: string) => mailboxesFor(email).map((mailbox) => mailbox.name);
  assert.deepEqual(names("a@gmail.com"), ["Gmail", "Outlook", "iCloud"]);
  assert.deepEqual(names("a@Hotmail.com"), ["Outlook", "Gmail", "iCloud"]);
  assert.deepEqual(names("a@yahoo.com"), ["Yahoo", "Gmail", "Outlook"]);
  assert.deepEqual(names("a@yahoo.com.example.com"), ["Gmail", "Outlook", "iCloud"]);
});

test("every token takes its own slat, whatever order the list is in", () => {
  const tokens = Array.from({ length: 10 }, (_, i) => ({
    id: `${(i % 3).toString(16).padStart(8, "0")}-${i}`,
    created_at: new Date(i * 1000).toISOString(),
  }));
  const slots = tokenSlots(tokens, 10);
  assert.equal(new Set(slots.values()).size, 10);
  assert.deepEqual(tokenSlots([...tokens].reverse(), 10), slots);
  // A new token never moves the ones before it.
  for (const [id, slot] of tokenSlots(tokens.slice(0, 6), 10)) assert.equal(slots.get(id), slot);
  // With a lower limit, tokens stay within the slats that stand for it.
  assert.deepEqual([...tokenSlots(tokens.slice(0, 5), 5).values()].sort(), [0, 1, 2, 3, 4]);
  // More tokens than pictures still ends.
  assert.equal(tokenSlots([...tokens, { id: "ffffffff", created_at: "9" }], 10).size, 11);
});

test("the row keeps as many slats as there are minutes", () => {
  assert.deepEqual([...slotsFrom(8, 10)], [8, 9]);
  assert.equal(slotsFrom(10, 10).size, 0);
  assert.equal(slotsFrom(0, 10).size, 10);
});
