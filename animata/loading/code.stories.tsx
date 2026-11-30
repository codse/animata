import type { Meta, StoryObj } from "@storybook/react";
import Code from "@/animata/loading/code";

const meta = {
  title: "Loading/Code",
  component: Code,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof Code>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
