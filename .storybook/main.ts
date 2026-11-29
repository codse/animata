import type { StorybookConfig } from "@storybook/nextjs";
import { publishedStories } from "../scripts/published-stories.js";

const config: StorybookConfig = {
  stories: publishedStories(),
  addons: ["@storybook/addon-themes", "@storybook/addon-docs"],
  framework: {
    name: "@storybook/nextjs",
    options: {},
  },
  tags: {},
};
export default config;
