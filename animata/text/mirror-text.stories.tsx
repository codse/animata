import MirrorText from "@/animata/text/mirror-text";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Mirror Text",
  component: MirrorText,
  argTypes: {
    direction: {
      control: { type: "select" },
      options: ["up", "down", "left", "right"],
    },
  },
} satisfies Meta<typeof MirrorText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "ANIMATA",
    direction: "up",
  },
};
