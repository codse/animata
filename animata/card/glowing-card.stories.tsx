import GlowingCard from "@/animata/card/glowing-card";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Glowing Card",
  component: GlowingCard,
  argTypes: {},
} satisfies Meta<typeof GlowingCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    fromColor: "#4158D0",
    viaColor: "#C850C0",
    toColor: "#FFCC70",
  },
};
