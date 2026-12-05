import JumpingTextInstagram from "@/animata/text/jumping-text-instagram";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Jumping Text Instagram",
  component: JumpingTextInstagram,
  argTypes: {
    mode: {
      control: { type: "select" },
      options: ["word", "character"],
    },
  },
} satisfies Meta<typeof JumpingTextInstagram>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "This is a jumping text effect",
    mode: "word",
  },
};
