import CardSpread from "@/animata/card/card-spread";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Card Spread",
  component: CardSpread,
  argTypes: {},
} satisfies Meta<typeof CardSpread>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
