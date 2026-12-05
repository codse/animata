import AlgoliaBlueButton from "@/animata/button/algolia-blue-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Algolia Blue Button",
  component: AlgoliaBlueButton,
  argTypes: {},
} satisfies Meta<typeof AlgoliaBlueButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
