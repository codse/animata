import { Mic } from "lucide-react";
import IconRipple from "@/animata/button/icon-ripple";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Icon Ripple",
  component: IconRipple,
  argTypes: {
    icon: { control: false },
  },
} satisfies Meta<typeof IconRipple>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    icon: Mic,
    iconSize: 24,
    iconColor: "hsl(var(--muted-foreground))",
    borderColor: "hsl(var(--border))",
    inset: "10px",
  },
};
