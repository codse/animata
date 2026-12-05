import Code from "@/animata/loading/code";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Loading/Code",
  component: Code,
  argTypes: {},
} satisfies Meta<typeof Code>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
