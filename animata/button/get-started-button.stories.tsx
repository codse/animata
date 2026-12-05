import GetStartedButton from "@/animata/button/get-started-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Get Started Button",
  component: GetStartedButton,
  argTypes: {},
} satisfies Meta<typeof GetStartedButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Get Started",
  },
};
