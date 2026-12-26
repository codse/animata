import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DOCS_DIR = path.join(ROOT, "content/docs");

const CATEGORY_META = {
  cursor: {
    title: "Cursor overview",
    description:
      "Pointer effects, such as image trails that follow the mouse and wrappers that react to where it moves.",
  },
  faq: {
    title: "FAQ overview",
    description: "Frequently asked question sections with expandable answers.",
  },
  features: {
    title: "Features overview",
    description:
      "Feature sections and cards that present what a product does, with animated reveals and interactive states.",
  },
  inputs: {
    title: "Inputs overview",
    description: "Toggles, swipe-to-confirm controls, and other animated form inputs.",
  },
  loading: {
    title: "Loading overview",
    description: "Preloaders, spinners, and skeleton placeholders for content that is on its way.",
  },
  motion: {
    title: "Motion overview",
    description:
      "Marquees, ribbons, border trails, and other looping motion you wrap around content.",
  },
  navigation: {
    title: "Navigation overview",
    description: "Tabs, docks, floating action menus, and focus navigation with fluid transitions.",
  },
  pricing: {
    title: "Pricing overview",
    description: "Pricing sections and plan tables for landing pages.",
  },
  background: {
    title: "Background overview",
    description:
      "Animated backgrounds and ambient canvas effects for hero sections and landing pages.",
  },
  card: {
    title: "Cards overview",
    description:
      "Animated card layouts for features, notifications, integrations, and social proof.",
  },
  carousel: {
    title: "Carousel overview",
    description: "Sliders and carousels with motion-rich transitions for React UIs.",
  },
  hero: {
    title: "Hero overview",
    description: "Hero sections and above-the-fold layouts with motion and expressive typography.",
  },
  image: {
    title: "Image overview",
    description:
      "Image reveals, magnifiers, skew effects, and photo treatments for marketing pages.",
  },
  list: {
    title: "List overview",
    description: "Animated lists, menus, and orbiting item layouts for dashboards and nav.",
  },
  overlay: {
    title: "Overlay overview",
    description: "Modals and overlay patterns with polished entrance animations.",
  },
  scheduling: {
    title: "Scheduling overview",
    description:
      "Calendars, booking forms and team schedules for barbers, clinics, tutors and anyone who takes appointments.",
  },
  scroll: {
    title: "Scroll overview",
    description: "Scroll-driven sections, pinned tours, and stacked narrative reveals.",
  },
  graphs: {
    title: "Graphs overview",
    description:
      "Lightweight charts and graphs for widgets, dashboards, and product presentations.",
  },
};

function renderIndex(category, meta, extra = "") {
  return `---
title: ${meta.title}
description: ${meta.description}
author: sudhashrestha
---
${extra}
<CategoryIndex category="${category}" />
`;
}

for (const [category, meta] of Object.entries(CATEGORY_META)) {
  const target = path.join(DOCS_DIR, category, "index.mdx");
  const extra =
    category === "graphs"
      ? `
<Callout>
This is not a full-fledged chart library. It's a collection of simple graphs that can be used in feature presentations or widgets.

For more complex use cases, consider using libraries like [Recharts](https://recharts.org/en-US/) or [Chart.js](https://www.chartjs.org/).

</Callout>
`
      : "";

  try {
    fs.writeFileSync(target, renderIndex(category, meta, extra));
    console.log(`synced ${category}/index.mdx`);
  } catch (error) {
    console.error(`failed to sync ${category}/index.mdx`, error);
    process.exitCode = 1;
  }
}
