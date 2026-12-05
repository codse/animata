import AiButton from "@/animata/button/ai-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Ai Button",
  component: AiButton,
  argTypes: {},
} satisfies Meta<typeof AiButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
