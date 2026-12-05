import ShapeShifter from "@/animata/hero/shape-shifter";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Hero/Shape Shifter",
  component: ShapeShifter,
  argTypes: {},
} satisfies Meta<typeof ShapeShifter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
