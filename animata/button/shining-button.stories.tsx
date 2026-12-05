import ShiningButton from "@/animata/button/shining-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Shining Button",
  component: ShiningButton,
  argTypes: {},
} satisfies Meta<typeof ShiningButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
