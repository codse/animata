import Five from "@/animata/bento-grid/five";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Bento Grid/Five",
  component: Five,
  argTypes: {},
} satisfies Meta<typeof Five>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
