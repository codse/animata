import WideCard from "@/animata/loading/wide-card";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Loading/Wide Card",
  component: WideCard,
  argTypes: {},
} satisfies Meta<typeof WideCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
