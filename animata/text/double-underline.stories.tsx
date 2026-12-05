import DoubleUnderline from "@/animata/text/double-underline";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Double Underline",
  component: DoubleUnderline,
  argTypes: {},
} satisfies Meta<typeof DoubleUnderline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    children: "Built using",
    className: "text-2xl font-bold",
  },
};
