import Seven from "@/animata/bento-grid/seven";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Bento Grid/Seven",
  component: Seven,
  argTypes: {},
} satisfies Meta<typeof Seven>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
