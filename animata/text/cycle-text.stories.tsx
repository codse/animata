import CycleText from "@/animata/text/cycle-text";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Cycle Text",
  component: CycleText,
  argTypes: {},
} satisfies Meta<typeof CycleText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
