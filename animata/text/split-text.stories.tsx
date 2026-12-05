import SplitText from "@/animata/text/split-text";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Split Text",
  component: SplitText,
  argTypes: {},
} satisfies Meta<typeof SplitText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "ANIMATA",
  },
};
