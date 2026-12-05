import RippleButton from "@/animata/button/ripple-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Ripple Button",
  component: RippleButton,
  argTypes: {
    children: { control: "text" },
  },
} satisfies Meta<typeof RippleButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    children: "Homepage",
  },
};
