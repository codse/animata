import SwapText from "@/animata/text/swap-text";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Swap Text",
  component: SwapText,
  argTypes: {},
} satisfies Meta<typeof SwapText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    initialText: "Open",
    finalText: "Close",
    supportsHover: true,
    disableClick: false,
  },
};

export const ClickOnly: Story = {
  args: {
    initialText: "Menu",
    finalText: "Close",
    supportsHover: false,
    className: "text-blue-500",
  },
};
