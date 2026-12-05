import Duolingo from "@/animata/button/duolingo";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/Duolingo",
  component: Duolingo,
  argTypes: {},
} satisfies Meta<typeof Duolingo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
