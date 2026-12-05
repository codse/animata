import BatteryLevel from "@/animata/widget/battery-level";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Battery Level",
  component: BatteryLevel,
  argTypes: {},
} satisfies Meta<typeof BatteryLevel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
