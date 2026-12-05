import Eleven from "@/animata/bento-grid/eleven";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Bento Grid/Eleven",
  component: Eleven,
  argTypes: {},
} satisfies Meta<typeof Eleven>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
