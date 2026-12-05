import StatusButton from "@/animata/button/status-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Status Button",
  component: StatusButton,
  argTypes: {},
} satisfies Meta<typeof StatusButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
