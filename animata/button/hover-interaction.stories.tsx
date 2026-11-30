import type { Meta, StoryObj } from "@storybook/react";
import HoverInteraction from "@/animata/button/hover-interaction";

const meta = {
  title: "Button/Hover Interaction",
  component: HoverInteraction,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof HoverInteraction>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    title: "instagram",
    size: "4",
  },
};
