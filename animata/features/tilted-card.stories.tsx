import TiltedCard from "@/animata/features/tilted-card";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Features/Tilted Card",
  component: TiltedCard,
  argTypes: {},
} satisfies Meta<typeof TiltedCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    title: "Lorem ipsum.",
    className: "hover:bg-blue-400 hover:border-blue-400 hover:text-white",
  },
};
