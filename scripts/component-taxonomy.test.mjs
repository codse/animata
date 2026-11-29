import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  getCollectionHref,
  getComponentPlacement,
  getLibraryCollections,
} from "../lib/component-taxonomy.ts";

const docs = JSON.parse(readFileSync(new URL("../.velite/docs.json", import.meta.url), "utf8"));
const published = docs.filter((doc) => doc.published && /<ComponentPreview\b/.test(doc.body));
const items = published.map((doc) => {
  const { collection, section } = getComponentPlacement(doc);
  return { href: doc.slug, title: doc.title, collection: collection.slug, section: section.slug };
});

test("every shipped component is placed in its source category", () => {
  assert.ok(items.length > 0);
  const typing = items.find((item) => item.href === "/docs/text/typing-text");
  assert.equal(typing?.section, "text");
  assert.throws(() => getComponentPlacement({ slug: "/docs/test" }), /Missing or invalid/);
});

test("navigation covers each published component once and hides empty categories", () => {
  const groups = getLibraryCollections(items);
  assert.deepEqual(
    groups.map((group) => group.slug),
    ["components"],
  );
  assert.equal(groups[0].count, items.length);
  const links = groups[0].sections.flatMap((section) => {
    assert.ok(section.count > 0);
    assert.equal(section.count, section.items.length);
    return section.items.map((item) => item.href);
  });
  assert.deepEqual([...links].sort(), items.map((item) => item.href).sort());
  assert.equal(new Set(links).size, links.length);
  assert.deepEqual(getLibraryCollections([]), []);
});

test("browse links distinguish the collection and its category", () => {
  assert.equal(getCollectionHref(), "/components");
  assert.equal(
    getCollectionHref("components", "text"),
    "/components?collection=components&section=text",
  );
  assert.equal(getCollectionHref(undefined, "text"), "/components");
});
