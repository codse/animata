import Four from "@/animata/bento-grid/four";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Bento Grid/Four",
  component: Four,
  argTypes: {},
} satisfies Meta<typeof Four>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
