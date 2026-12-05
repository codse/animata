import TextBorderAnimation from "@/animata/text/text-border-animation";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Text Border Animation",
  component: TextBorderAnimation,
  argTypes: {},
} satisfies Meta<typeof TextBorderAnimation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Programming",
  },
};
