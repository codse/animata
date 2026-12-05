import Ten from "@/animata/bento-grid/ten";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Bento Grid/Ten",
  component: Ten,
  argTypes: {},
} satisfies Meta<typeof Ten>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
