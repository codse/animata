import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  browseViews,
  categoryAtPath,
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

test("every old URL has a permanent redirect to a live page", () => {
  const redirects = readFileSync(new URL("../public/_redirects", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split(/\s+/));
  const pages = new Set(
    docs.filter((doc) => doc.published && doc.slugAsParams.includes("/")).map((doc) => doc.slug),
  );
  const liveCategories = Object.keys(componentCategories).filter((slug) =>
    items.some((item) => item.section === slug),
  );
  const browsePaths = new Set([
    "/effects",
    "/sections",
    ...liveCategories.map((slug) => getCollectionHref(componentCategories[slug].group, slug)),
  ]);
  for (const [from, to, status] of redirects) {
    assert.equal(status, "301", `${from} is permanent`);
    assert.ok(!pages.has(from), `${from} no longer has a page of its own`);
    // A redirect to a missing page would send search engines from one 404 to another.
    const page = to.replace(/^\/r\//, "/docs/").replace(/\.(md|json)$/, "");
    assert.ok(pages.has(page) || browsePaths.has(page), `${to} is a live page`);
  }
  const sources = new Set(redirects.map(([from]) => from));
  for (const slug of liveCategories)
    assert.ok(sources.has(`/docs/${slug}`), `/docs/${slug} redirects`);
  for (const [old, slug] of Object.entries(renamedCategories)) {
    if (liveCategories.includes(slug))
      assert.ok(sources.has(`/docs/${old}`), `/docs/${old} redirects`);
  }
});

test("each group and category browses at its own path", () => {
  assert.equal(getCollectionHref(), "/components");
  assert.equal(getCollectionHref("components"), "/components");
  assert.equal(getCollectionHref("effects"), "/effects");
  assert.equal(getCollectionHref("components", "button"), "/components/buttons");
  assert.equal(getCollectionHref("effects", "background"), "/effects/backgrounds");
  assert.equal(getCollectionHref(undefined, "hero"), "/sections/heroes");
  assert.deepEqual(browseViews["/effects/backgrounds"], {
    collection: "effects",
    section: "background",
  });
  assert.deepEqual(browseViews["/sections"], { collection: "sections" });
  assert.equal(browseViews["/components"], undefined);
  assert.equal(categoryAtPath("sections", "bento-grids"), "bento-grid");
  const paths = Object.values(componentCategories).map((c) => `${c.group}/${c.path}`);
  assert.equal(new Set(paths).size, paths.length);
});
