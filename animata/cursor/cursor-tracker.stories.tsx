import CursorTracker from "@/animata/cursor/cursor-tracker";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Cursor/Cursor Tracker",
  component: CursorTracker,
  argTypes: {},
} satisfies Meta<typeof CursorTracker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
