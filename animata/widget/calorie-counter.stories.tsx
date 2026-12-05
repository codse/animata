import CalorieCounter from "@/animata/widget/calorie-counter";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Calorie Counter",
  component: CalorieCounter,
} satisfies Meta<typeof CalorieCounter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    goal: 4000,
    fulfilled: 120,
  },
};
