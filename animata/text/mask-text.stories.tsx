import MaskText from "@/animata/text/mask-text";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Mask Text",
  component: MaskText,
  argTypes: {},
} satisfies Meta<typeof MaskText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    className: "h-[30rem]",
    revealText: "I find joy in PHP.",
    originalText: <p>I am a Javascript developer.</p>,
  },
};
