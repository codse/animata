import Nine from "@/animata/bento-grid/nine";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Bento Grid/Nine",
  component: Nine,
  argTypes: {},
} satisfies Meta<typeof Nine>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
