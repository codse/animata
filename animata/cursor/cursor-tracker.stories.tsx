import type { Meta, StoryObj } from "@storybook/react";
import CursorTracker from "@/animata/cursor/cursor-tracker";

const meta = {
  title: "Cursor/Cursor Tracker",
  component: CursorTracker,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof CursorTracker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
