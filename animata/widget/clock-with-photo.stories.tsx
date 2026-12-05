import ClockWithPhoto from "@/animata/widget/clock-with-photo";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Clock With Photo",
  component: ClockWithPhoto,
  argTypes: {},
} satisfies Meta<typeof ClockWithPhoto>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
