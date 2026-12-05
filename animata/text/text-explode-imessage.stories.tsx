import TextExplodeIMessage from "@/animata/text/text-explode-imessage";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Text Explode Imessage",
  component: TextExplodeIMessage,
  argTypes: {
    mode: {
      control: { type: "select" },
      options: ["loop", "hover"],
    },
  },
} satisfies Meta<typeof TextExplodeIMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Boom 🧨 🎉",
    mode: "loop",
    className: "text-6xl font-semibold text-red-500",
  },
};
