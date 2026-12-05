import WeeklyProgress from "@/animata/widget/weekly-progress";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Weekly Progress",
  component: WeeklyProgress,
  argTypes: {},
} satisfies Meta<typeof WeeklyProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
