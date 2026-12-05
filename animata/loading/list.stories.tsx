import List from "@/animata/loading/list";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Loading/List",
  component: List,
  argTypes: {},
} satisfies Meta<typeof List>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
