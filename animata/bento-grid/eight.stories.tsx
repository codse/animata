import Eight from "@/animata/bento-grid/eight";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Bento Grid/Eight",
  component: Eight,
  argTypes: {},
} satisfies Meta<typeof Eight>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
