import HoverInteraction from "@/animata/button/hover-interaction";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Hover Interaction",
  component: HoverInteraction,
  argTypes: {},
} satisfies Meta<typeof HoverInteraction>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    title: "instagram",
    size: "4",
  },
};
