import SlideArrowButton from "@/animata/button/slide-arrow-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Slide Arrow Button",
  component: SlideArrowButton,
  argTypes: {},
} satisfies Meta<typeof SlideArrowButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Get Started",
    primaryColor: "#6f3cff",
  },
};
