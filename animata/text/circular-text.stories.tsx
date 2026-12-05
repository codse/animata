import CircularText from "@/animata/text/circular-text";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Circular Text",
  component: CircularText,
  argTypes: {},
} satisfies Meta<typeof CircularText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "CIRCULAR•TEXT•COMPONENT•",
    spinDuration: 30,
    radius: 5,
  },
};
