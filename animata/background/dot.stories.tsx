import Dot from "@/animata/background/dot";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Background/Dot",
  component: Dot,
  argTypes: {
    children: {
      table: {
        disable: true,
      },
    },
  },
} satisfies Meta<typeof Dot>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    color: "#cacaca",
    size: 1,
    spacing: 10,
  },
};
