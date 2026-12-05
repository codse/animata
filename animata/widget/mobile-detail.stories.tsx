import MobileDetail from "@/animata/widget/mobile-detail";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Mobile Detail",
  component: MobileDetail,
  argTypes: {},
} satisfies Meta<typeof MobileDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
