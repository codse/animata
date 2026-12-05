import SleepTracker, { testSleepTrackerProps } from "@/animata/widget/sleep-tracker";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Sleep Tracker",
  component: SleepTracker,
  argTypes: {},
} satisfies Meta<typeof SleepTracker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: testSleepTrackerProps,
};
