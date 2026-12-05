import Battery from "@/animata/widget/battery";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Battery",
  component: Battery,
  argTypes: {},
} satisfies Meta<typeof Battery>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
