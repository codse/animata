import AlarmClock from "@/animata/widget/alarm-clock";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Alarm Clock",
  component: AlarmClock,
} satisfies Meta<typeof AlarmClock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WeekdayRoutine: Story = {
  name: "Weekday routine",
  args: {
    alarms: [
      { id: "weekday", time: "6:45 AM", schedule: "Weekdays" },
      { id: "gym", time: "7:15 AM", schedule: "Mon, Wed, Fri" },
    ],
    defaultEnabledIds: ["weekday"],
  },
};

export const WeekendSleepIn: Story = {
  name: "Weekend sleep in",
  args: {
    alarms: [{ id: "weekend", time: "9:30 AM", schedule: "Sat & Sun" }],
    defaultEnabledIds: [],
  },
};
