import Receipt from "@/animata/loading/receipt";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Loading/Receipt",
  component: Receipt,
  argTypes: {},
} satisfies Meta<typeof Receipt>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
