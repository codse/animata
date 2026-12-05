import Gradient from "@/animata/bento-grid/gradient";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Bento Grid/Gradient",
  component: Gradient,
  argTypes: {},
} satisfies Meta<typeof Gradient>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
