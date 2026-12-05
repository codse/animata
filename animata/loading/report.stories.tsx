import Report from "@/animata/loading/report";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Loading/Report",
  component: Report,
  argTypes: {},
} satisfies Meta<typeof Report>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
