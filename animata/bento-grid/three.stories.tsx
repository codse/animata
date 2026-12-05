import Three from "@/animata/bento-grid/three";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Bento Grid/Three",
  component: Three,
  argTypes: {},
} satisfies Meta<typeof Three>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
