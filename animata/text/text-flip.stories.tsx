import TextFlip from "@/animata/text/text-flip";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Text Flip",
  component: TextFlip,
  argTypes: {},
} satisfies Meta<typeof TextFlip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
