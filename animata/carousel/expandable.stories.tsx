import Expandable from "@/animata/carousel/expandable";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Carousel/Expandable",
  component: Expandable,
  argTypes: {},
} satisfies Meta<typeof Expandable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    autoPlay: true,
    className: "w-full min-w-72",
  },
};
