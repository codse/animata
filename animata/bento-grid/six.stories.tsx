import Six from "@/animata/bento-grid/six";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Bento Grid/Six",
  component: Six,
  argTypes: {},
} satisfies Meta<typeof Six>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
