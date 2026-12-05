import WorkButton from "@/animata/button/work-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Work Button",
  component: WorkButton,
  argTypes: {},
} satisfies Meta<typeof WorkButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
