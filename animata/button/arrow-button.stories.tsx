import ArrowButton from "@/animata/button/arrow-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Arrow Button",
  component: ArrowButton,
  argTypes: {},
} satisfies Meta<typeof ArrowButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Hello",
    textColor: "black",
    buttonOverlayColor: "#bf49ff",
    borderColor: "#c284f9",
    iconColor: "white",
  },
};
