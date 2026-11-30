import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  componentCategories,
  getCollectionHref,
  getComponentPlacement,
  getLibraryCollections,
  renamedCategories,
  resolveBrowseFilters,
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
    ["components", "effects", "sections"],
  );
  assert.equal(
    groups.reduce((sum, group) => sum + group.count, 0),
    items.length,
  );
  const links = groups
    .flatMap((group) => group.sections)
    .flatMap((section) => {
      assert.ok(section.count > 0);
      assert.equal(section.count, section.items.length);
      return section.items.map((item) => item.href);
    });
  assert.deepEqual([...links].sort(), items.map((item) => item.href).sort());
  assert.equal(new Set(links).size, links.length);
  assert.deepEqual(getLibraryCollections([]), []);
});

test("each category belongs to the group it is listed under", () => {
  const typing = getComponentPlacement({ slug: "/docs/text/typing-text" });
  assert.equal(typing.collection.slug, "effects");
  const hero = getComponentPlacement({ slug: "/docs/hero/slack-intro" });
  assert.equal(hero.collection.slug, "sections");
  const tabs = getComponentPlacement({ slug: "/docs/navigation/fluid-tabs" });
  assert.equal(tabs.collection.slug, "components");
});

test("old gallery links open the category that replaced theirs", () => {
  assert.deepEqual(resolveBrowseFilters("components", "tabs"), {
    collection: "components",
    section: "navigation",
  });
  assert.deepEqual(resolveBrowseFilters("components", "text"), {
    collection: "effects",
    section: "text",
  });
  assert.deepEqual(resolveBrowseFilters("sections", ""), { collection: "sections", section: "" });
  for (const [from, to] of Object.entries(renamedCategories)) {
    assert.ok(componentCategories[to], `${from} points at a category that exists`);
    assert.ok(!componentCategories[from], `${from} is no longer a category`);
  }
});

test("every moved page has a permanent redirect to a published page", () => {
  const redirects = readFileSync(new URL("../public/_redirects", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split(/\s+/));
  const slugs = new Set(docs.map((doc) => doc.slug));
  const live = new Set(docs.filter((doc) => doc.published).map((doc) => doc.slug));
  for (const [from, to, status] of redirects) {
    assert.equal(status, "301", `${from} is permanent`);
    assert.ok(!slugs.has(from), `${from} no longer has a page of its own`);
    // A redirect to a hidden page would send search engines from one missing page to another.
    const page = to.replace(/^\/r\//, "/docs/").replace(/\.(md|json)$/, "");
    assert.ok(live.has(page), `${to} is a published page`);
  }
  for (const old of Object.keys(renamedCategories)) {
    assert.ok(
      redirects.some(([from]) => from === `/docs/${old}`),
      `/docs/${old} redirects`,
    );
  }
});

test("browse links distinguish the collection and its category", () => {
  assert.equal(getCollectionHref(), "/components");
  assert.equal(
    getCollectionHref("components", "text"),
    "/components?collection=components&section=text",
  );
  assert.equal(getCollectionHref(undefined, "text"), "/components");
});
