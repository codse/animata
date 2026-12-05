import Profile from "@/animata/widget/profile";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Profile",
  component: Profile,
  argTypes: {},
} satisfies Meta<typeof Profile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
