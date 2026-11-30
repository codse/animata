import type { Meta, StoryObj } from "@storybook/react";
import TiltedCard from "@/animata/features/tilted-card";

const meta = {
  title: "Features/Tilted Card",
  component: TiltedCard,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof TiltedCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    title: "Lorem ipsum.",
    className: "hover:bg-blue-400 hover:border-blue-400 hover:text-white",
  },
};
