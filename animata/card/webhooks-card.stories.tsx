import { WebHooks } from "@/animata/card/WebHooks-card";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Web Hooks",
  component: WebHooks,
  argTypes: {},
} satisfies Meta<typeof WebHooks>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    leftBoxElem: "Button Down ",
    rightBoxElem: "Your app",
  },
};
