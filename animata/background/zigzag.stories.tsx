import Zigzag from "@/animata/background/zigzag";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Background/Zigzag",
  component: Zigzag,
  argTypes: {
    size: {
      control: {
        type: "range",
        min: 5,
        max: 100,
        step: 5,
      },
    },
    children: {
      table: {
        disable: true,
      },
    },
  },
} satisfies Meta<typeof Zigzag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    color: "#cacaca",
    size: 10,
  },
};
