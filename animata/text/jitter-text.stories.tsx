import JitterText from "@/animata/text/jitter-text";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Jitter Text",
  component: JitterText,
  argTypes: {},
} satisfies Meta<typeof JitterText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Jitter Text",
    duration: 0.6,
    className: "text-6xl font-black",
  },
};
