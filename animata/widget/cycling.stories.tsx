import Cycling from "@/animata/widget/cycling";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Cycling",
  component: Cycling,
  argTypes: {},
} satisfies Meta<typeof Cycling>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    title: "Cycling",
  },
};
