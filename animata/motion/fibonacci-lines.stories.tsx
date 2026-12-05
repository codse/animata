import FibonacciLines from "@/animata/motion/fibonacci-lines";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Motion/Fibonacci Lines",
  component: FibonacciLines,
  argTypes: {},
} satisfies Meta<typeof FibonacciLines>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    reverse: false,
    className: "w-full",
  },
};
