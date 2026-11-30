import type { Meta, StoryObj } from "@storybook/react";
import WideCard from "@/animata/loading/wide-card";

const meta = {
  title: "Loading/Wide Card",
  component: WideCard,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof WideCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
