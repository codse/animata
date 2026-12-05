import LedBoard from "@/animata/card/led-board";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Led Board",
  component: LedBoard,
  argTypes: {},
} satisfies Meta<typeof LedBoard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    word: "copy",
  },
};
