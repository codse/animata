import LiveScore from "@/animata/widget/live-score";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Live Score",
  component: LiveScore,
  argTypes: {},
} satisfies Meta<typeof LiveScore>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
