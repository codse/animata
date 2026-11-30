import type { Meta, StoryObj } from "@storybook/react";
import List from "@/animata/loading/list";

const meta = {
  title: "Loading/List",
  component: List,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof List>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
