import SwipeButton from "@/animata/inputs/swipe-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Inputs/Swipe Button",
  component: SwipeButton,
  argTypes: {},
} satisfies Meta<typeof SwipeButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    className: "",
    secondText: "Get access",
    firstText: "Get access",
    firstClass: "bg-orange-500 text-white",
    secondClass: "bg-red-500 text-white",
  },
};
