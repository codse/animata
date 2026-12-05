import BlurStackCard from "@/animata/card/blur-stack-card";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Blur Stack Card",
  component: BlurStackCard,
  argTypes: {},
} satisfies Meta<typeof BlurStackCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
