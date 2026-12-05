import Spinner from "@/animata/loading/spinner";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Loading/Spinner",
  component: Spinner,
  argTypes: {},
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    className: "bg-linear-to-bl from-foreground to-accent",
    outerSize: "h-8 w-8",
    childSize: "h-6 w-6",
  },
};
