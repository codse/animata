import SwapTextCard from "@/animata/card/swap-text-card";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Swap Text Card",
  component: SwapTextCard,
  argTypes: {},
} satisfies Meta<typeof SwapTextCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    initialText: "Hand-crafted ✍️ interaction animation on internet",
    finalText:
      "Animata is developed by a passionate team of developers who love animations. We study the best interactions from top websites and bring them to you, saving you hours of development time.",
  },
};
