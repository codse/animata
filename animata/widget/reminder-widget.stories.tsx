import ReminderWidget from "@/animata/widget/reminder-widget";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Reminder Widget",
  component: ReminderWidget,
} satisfies Meta<typeof ReminderWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TripPacking: Story = {
  name: "Trip packing",
  args: {
    title: "Packing",
  },
};

export const Primary = TripPacking;
