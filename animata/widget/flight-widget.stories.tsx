import Flightwidget from "@/animata/widget/flight-widget";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Flight widget",
  component: Flightwidget,
  argTypes: {},
} satisfies Meta<typeof Flightwidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
