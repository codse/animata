import Ticker from "@/animata/text/ticker";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Ticker",
  component: Ticker,
  argTypes: {},
} satisfies Meta<typeof Ticker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    value: "456.78",
    delay: 250,
    className: "text-4xl md:text-7xl font-black",
  },
};
