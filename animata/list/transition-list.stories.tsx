import TransitionList from "@/animata/list/transition-list";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "List/Transition List",
  component: TransitionList,
  argTypes: {},
} satisfies Meta<typeof TransitionList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
