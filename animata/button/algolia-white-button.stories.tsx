import AlgoliaWhiteButton from "@/animata/button/algolia-white-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Algolia White Button",
  component: AlgoliaWhiteButton,
  argTypes: {},
} satisfies Meta<typeof AlgoliaWhiteButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
