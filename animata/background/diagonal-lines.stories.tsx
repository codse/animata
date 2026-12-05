import DiagonalLines from "@/animata/background/diagonal-lines";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Background/Diagonal Lines",
  component: DiagonalLines,
  argTypes: {
    spacing: {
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
} satisfies Meta<typeof DiagonalLines>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    color: "#cacaca",
    spacing: 10,
  },
};
