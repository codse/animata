import BoldCopy from "@/animata/text/bold-copy";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Bold Copy",
  component: BoldCopy,
  argTypes: {
    size: {
      options: ["sm", "md", "xl"],
    },
  },
} satisfies Meta<typeof BoldCopy>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Animata",
    size: "md",
    backgroundTextClassName: "",
    textClassName: "",
  },
};
